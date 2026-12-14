'use strict';

const crypto = require('crypto');
const { app, request, resetDb, seedOrg, as, clearTokens, prisma } = require('./helpers');
const { extractDeadline, scoreTaskLikelihood } = require('../src/services/integrations/extraction.service');

let org;
beforeAll(async () => {
  await resetDb();
  clearTokens();
  org = await seedOrg();
});
afterAll(() => prisma.$disconnect());

function waPayload(id, from, text, name = 'Coke Buyer') {
  return {
    object: 'whatsapp_business_account',
    entry: [
      {
        id: 'WABA',
        changes: [
          {
            field: 'messages',
            value: {
              messaging_product: 'whatsapp',
              metadata: { phone_number_id: '123' },
              contacts: [{ wa_id: from, profile: { name } }],
              messages: [{ id, from, timestamp: String(Math.floor(Date.now() / 1000)), type: 'text', text: { body: text } }],
            },
          },
        ],
      },
    ],
  };
}

function postWa(payload, secret = 'wa-app-secret') {
  const raw = JSON.stringify(payload);
  const sig = `sha256=${crypto.createHmac('sha256', secret).update(raw).digest('hex')}`;
  return request(app)
    .post('/api/v1/integrations/whatsapp/webhook')
    .set('Content-Type', 'application/json')
    .set('X-Hub-Signature-256', sig)
    .send(raw);
}

function postEmail(body, { secret = 'inbound-email-secret', ts = Math.floor(Date.now() / 1000) } = {}) {
  const raw = JSON.stringify(body);
  const sig = crypto.createHmac('sha256', secret).update(`${ts}.${raw}`).digest('hex');
  return request(app)
    .post('/api/v1/integrations/email/inbound')
    .set('Content-Type', 'application/json')
    .set('X-Timestamp', String(ts))
    .set('X-Signature', sig)
    .send(raw);
}

describe('Extraction rules', () => {
  test('greetings are not tasks; requests are', () => {
    expect(scoreTaskLikelihood('Thanks!')).toBe(0);
    expect(scoreTaskLikelihood('Good morning')).toBe(0);
    expect(scoreTaskLikelihood('Please fix the invoice error in X3 urgently, it is failing since today')).toBeGreaterThan(0.5);
  });
  test('deadline parsing', () => {
    const ref = new Date('2026-12-09T10:00:00Z'); // Wednesday
    expect(extractDeadline('need it by tomorrow', ref).value.toISOString().slice(0, 10)).toBe('2026-12-10');
    expect(extractDeadline('by friday please', ref).value.toISOString().slice(0, 10)).toBe('2026-12-11');
    expect(extractDeadline('deadline 2026-12-20', ref).value.toISOString().slice(0, 10)).toBe('2026-12-20');
    expect(extractDeadline('due 15/12/2026', ref).value.toISOString().slice(0, 10)).toBe('2026-12-15');
    expect(extractDeadline('no date here', ref).value).toBeNull();
  });
});

describe('WhatsApp webhook', () => {
  test('verification handshake', async () => {
    const ok = await request(app).get(
      '/api/v1/integrations/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=wa-verify-token&hub.challenge=42'
    );
    expect(ok.status).toBe(200);
    expect(ok.text).toBe('42');
    const bad = await request(app).get(
      '/api/v1/integrations/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=42'
    );
    expect(bad.status).toBe(403);
  });

  test('rejects unsigned / wrongly signed deliveries', async () => {
    const res = await postWa(waPayload('wamid.1', '15550001', 'Please fix X3 invoices'), 'bad-secret');
    expect(res.status).toBe(401);
    expect(await prisma.incoming_whatsapp_messages.count()).toBe(0);
  });

  test('task-like message → raw event + message row → draft with client/priority/deadline/team → X3 lead notified', async () => {
    const res = await postWa(waPayload('wamid.2', '15550001', 'Urgent: invoice posting is failing in X3, please fix by tomorrow'));
    expect(res.status).toBe(200);
    expect(res.body.results[0].drafted).toBe(true);
    const ev = await prisma.integration_events.findFirst({ where: { external_event_id: 'wamid.2' } });
    expect(ev).toMatchObject({ source_type: 'WhatsApp', processing_status: 'Draft_Created' });
    const msg = await prisma.incoming_whatsapp_messages.findUnique({ where: { external_message_id: 'wamid.2' } });
    expect(msg).toMatchObject({ sender: '15550001', recipient: '123', processing_status: 'Draft_Created', client_id: org.client.client_id });
    const d = msg.draft_payload;
    expect(d).toMatchObject({ client_id: org.client.client_id, team_id: org.teams.x3.team_id, priority: 'High', sender_name: 'Coke Buyer', suggested_assignee_id: org.users.x3Lead.id });
    expect(d.due_date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const n = await prisma.notifications.findFirst({ where: { related_entity_type: 'incoming_whatsapp_messages', employee_id: org.users.x3Lead.id } });
    expect(n).not.toBeNull();
    expect(await prisma.tasks.count()).toBe(0); // never automatic
  });

  test('webhook retries are idempotent', async () => {
    const res = await postWa(waPayload('wamid.2', '15550001', 'Urgent: invoice posting is failing in X3, please fix by tomorrow'));
    expect(res.body.results[0].duplicate).toBe(true);
    expect(await prisma.incoming_whatsapp_messages.count()).toBe(1);
    expect(await prisma.integration_events.count()).toBe(1);
  });

  test('chit-chat is stored but not drafted', async () => {
    const res = await postWa(waPayload('wamid.3', '15550001', 'Thanks!'));
    expect(res.body.results[0].drafted).toBe(false);
    const m = await prisma.incoming_whatsapp_messages.findUnique({ where: { external_message_id: 'wamid.3' } });
    expect(m.processing_status).toBe('Received');
  });

  test('the same text re-sent within 24h is marked Duplicate of the first message', async () => {
    await postWa(waPayload('wamid.2b', '15550001', 'Urgent: invoice posting is failing in X3, please fix by tomorrow'));
    const m = await prisma.incoming_whatsapp_messages.findUnique({ where: { external_message_id: 'wamid.2b' } });
    const first = await prisma.incoming_whatsapp_messages.findUnique({ where: { external_message_id: 'wamid.2' } });
    expect(m).toMatchObject({ processing_status: 'Duplicate', duplicate_of: first.incoming_whatsapp_id });
  });
});

describe('Email intake', () => {
  test('signed email becomes a draft; quoted reply text stripped; stale timestamp rejected', async () => {
    const body = {
      messageId: '<abc@coke.example>',
      from: 'ops@coke.example',
      fromName: 'Coke Ops',
      to: 'support@tema.example',
      subject: 'Re: Pricing upload error',
      text: 'Hi team,\nThe price list upload is failing with an error. Please check before Friday.\n\nOn Mon, someone wrote:\n> old stuff',
    };
    const stale = await postEmail(body, { ts: Math.floor(Date.now() / 1000) - 3600 });
    expect(stale.status).toBe(401);
    const res = await postEmail(body);
    expect(res.status).toBe(202);
    expect(res.body.drafted).toBe(true);
    const m = await prisma.incoming_emails.findUnique({ where: { external_message_id: '<abc@coke.example>' } });
    expect(m.draft_payload.task_title).toBe('Pricing upload error');
    expect(m).toMatchObject({ client_id: org.client.client_id, recipient: 'support@tema.example', subject: 'Re: Pricing upload error' });
    expect(m.message_content).not.toMatch(/old stuff/);
  });
});

describe('Draft review workflow', () => {
  let msgId;
  const url = (id, suffix = '') => `/api/v1/intake/messages/whatsapp/${id}${suffix}`;

  beforeAll(async () => {
    msgId = (await prisma.incoming_whatsapp_messages.findUnique({ where: { external_message_id: 'wamid.2' } })).incoming_whatsapp_id;
  });

  test('employees and other teams’ leads cannot see or act on the draft', async () => {
    expect((await as(org.users.fsLead).get(url(msgId))).status).toBe(404);
    expect((await as(org.users.john).get(url(msgId))).status).toBe(404);
    const lead = await as(org.users.x3Lead).get('/api/v1/intake/messages?source=whatsapp');
    expect(lead.body.data.map((d) => d.message_id)).toEqual([msgId]);
    const all = await as(org.users.management).get('/api/v1/intake/messages');
    expect(all.body.data.length).toBeGreaterThanOrEqual(3); // both sources merged
  });

  test('reviewer corrects the draft, then confirms and assigns → main task (source WhatsApp) & audit', async () => {
    const corr = await as(org.users.x3Lead).patch(url(msgId, '/draft'), { task_title: 'Coke: X3 invoice posting failure', priority: 'Critical' });
    expect(corr.status).toBe(200);
    expect(corr.body.data.processing_status).toBe('Awaiting_Confirmation');
    const res = await as(org.users.x3Lead).post(url(msgId, '/confirm'), { assigned_to: org.users.paul.id });
    expect(res.status).toBe(201);
    const task = res.body.data;
    expect(task).toMatchObject({ source: 'WhatsApp', priority: 'Critical', task_title: 'Coke: X3 invoice posting failure' });
    expect(task.assignee.employee_id).toBe(org.users.paul.id);
    expect(task.task_description).toMatch(/via WhatsApp from Coke Buyer <15550001>/);
    const msg = await prisma.incoming_whatsapp_messages.findUnique({ where: { incoming_whatsapp_id: msgId } });
    expect(msg).toMatchObject({ processing_status: 'Confirmed', linked_task_id: task.task_id, confirmed_by: org.users.x3Lead.id });
    expect(await prisma.audit_logs.count({ where: { action: 'INTAKE_CONFIRM', entity_id: msgId } })).toBe(1);
    expect((await as(org.users.x3Lead).post(url(msgId, '/confirm'), {})).status).toBe(409);
  });

  test('a follow-up message about the same issue shows duplicate candidates and can be merged', async () => {
    await postWa(waPayload('wamid.4', '15550001', 'Coke X3 invoice posting failure still happening, please fix asap'));
    const m = await prisma.incoming_whatsapp_messages.findUnique({ where: { external_message_id: 'wamid.4' } });
    const d = await as(org.users.x3Lead).get(url(m.incoming_whatsapp_id));
    expect(d.body.data.draft_payload.duplicate_candidates.length).toBeGreaterThan(0);
    const existing = d.body.data.draft_payload.duplicate_candidates[0].task_id;

    const blocked = await as(org.users.x3Lead).post(url(m.incoming_whatsapp_id, '/confirm'), {});
    expect(blocked.status).toBe(409);
    expect(blocked.body.error.code).toBe('DUPLICATE_SUSPECTED');

    const merged = await as(org.users.x3Lead).post(url(m.incoming_whatsapp_id, '/merge'), { task_id: existing });
    expect(merged.status).toBe(200);
    expect(merged.body.data.processing_status).toBe('Linked');
    const upd = await prisma.task_updates.findFirst({ where: { task_id: existing, update_source: 'WhatsApp' } });
    expect(upd.update_text).toMatch(/WhatsApp from Coke Buyer/);
    expect(await prisma.tasks.count()).toBe(1); // still one main task
  });

  test('manual review: a low-score message can be turned into a draft, or ignored', async () => {
    await postWa(waPayload('wamid.6', '15550009', 'ok see you at 5', 'Unknown'));
    const low = await prisma.incoming_whatsapp_messages.findUnique({ where: { external_message_id: 'wamid.6' } });
    expect(low.processing_status).toBe('Received');
    const d = await as(org.users.admin).post(url(low.incoming_whatsapp_id, '/draft'));
    expect(d.status).toBe(201);
    expect(d.body.data.processing_status).toBe('Draft_Created');
    const ign = await as(org.users.admin).post(url(low.incoming_whatsapp_id, '/ignore'), { reason: 'Not work' });
    expect(ign.status).toBe(204);
    const after = await prisma.incoming_whatsapp_messages.findUnique({ where: { incoming_whatsapp_id: low.incoming_whatsapp_id } });
    expect(after.processing_status).toBe('Ignored');
    expect(after.draft_payload.ignore_reason).toBe('Not work');
  });

  test('manual message entry by a reviewer', async () => {
    const res = await as(org.users.admin).post('/api/v1/intake/messages', {
      source: 'email',
      sender: 'it@coke.example',
      subject: 'Portal login error',
      message_content: 'Users cannot log in to the Coke portal, please investigate today',
    });
    expect(res.status).toBe(201);
    expect(res.body.data.drafted).toBe(true);
    expect(res.body.data.message.external_message_id).toMatch(/^manual:/);
  });
});
