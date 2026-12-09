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
    expect(await prisma.inboundMessage.count()).toBe(0);
  });

  test('task-like message → stored with reference → draft with client/priority/deadline/team → X3 lead notified', async () => {
    const res = await postWa(
      waPayload('wamid.2', '15550001', 'Urgent: invoice posting is failing in X3, please fix by tomorrow')
    );
    expect(res.status).toBe(200);
    expect(res.body.results[0].draftId).toBeTruthy();
    const msg = await prisma.inboundMessage.findUnique({
      where: { source_externalId: { source: 'WHATSAPP', externalId: 'wamid.2' } },
    });
    expect(msg).toMatchObject({ sender: '15550001', senderName: 'Coke Buyer', status: 'DRAFTED', isTaskLikely: true });
    const draft = await prisma.taskDraft.findUnique({ where: { id: res.body.results[0].draftId } });
    expect(draft.clientId).toBe(org.client.id); // matched by sender phone
    expect(draft.teamId).toBe(org.teams.x3.id);
    expect(draft.priority).toBe('HIGH');
    expect(draft.dueDate).not.toBeNull();
    const n = await prisma.notification.findFirst({ where: { type: 'DRAFT_PENDING_REVIEW', userId: org.users.x3Lead.id } });
    expect(n).not.toBeNull();
    // no task is created automatically
    expect(await prisma.task.count()).toBe(0);
  });

  test('webhook retries are idempotent', async () => {
    const res = await postWa(waPayload('wamid.2', '15550001', 'Urgent: invoice posting is failing in X3, please fix by tomorrow'));
    expect(res.body.results[0].duplicate).toBe(true);
    expect(await prisma.taskDraft.count()).toBe(1);
  });

  test('chit-chat is stored but not drafted', async () => {
    const res = await postWa(waPayload('wamid.3', '15550001', 'Thanks!'));
    expect(res.body.results[0].draftId).toBeNull();
    const m = await prisma.inboundMessage.findFirst({ where: { externalId: 'wamid.3' } });
    expect(m.status).toBe('RECEIVED');
    expect(m.isTaskLikely).toBe(false);
  });
});

describe('Email intake', () => {
  test('signed email becomes a draft; quoted reply text stripped; stale timestamp rejected', async () => {
    const body = {
      messageId: '<abc@coke.example>',
      from: 'ops@coke.example',
      fromName: 'Coke Ops',
      subject: 'Re: Pricing upload error',
      text: 'Hi team,\nThe price list upload is failing with an error. Please check before Friday.\n\nOn Mon, someone wrote:\n> old stuff',
    };
    const stale = await postEmail(body, { ts: Math.floor(Date.now() / 1000) - 3600 });
    expect(stale.status).toBe(401);
    const res = await postEmail(body);
    expect(res.status).toBe(202);
    const draft = await prisma.taskDraft.findUnique({ where: { id: res.body.draftId }, include: { inboundMessage: true } });
    expect(draft.title).toBe('Pricing upload error');
    expect(draft.clientId).toBe(org.client.id); // matched by sender domain
    expect(draft.inboundMessage.body).not.toMatch(/old stuff/);
  });
});

describe('Draft review workflow', () => {
  let draftId;

  beforeAll(async () => {
    draftId = (await prisma.taskDraft.findFirst({ where: { teamId: org.teams.x3.id } })).id;
  });

  test('employees and other teams’ leads cannot see or act on the draft', async () => {
    expect((await as(org.users.john).get(`/api/v1/intake/drafts/${draftId}`)).status).toBe(404);
    expect((await as(org.users.fsLead).get(`/api/v1/intake/drafts/${draftId}`)).status).toBe(404);
    expect((await as(org.users.john).get('/api/v1/intake/messages')).status).toBe(403);
    const lead = await as(org.users.x3Lead).get('/api/v1/intake/drafts');
    expect(lead.body.data.map((d) => d.id)).toContain(draftId);
  });

  test('reviewer corrects the draft, then confirms and assigns → main task with source reference & audit', async () => {
    const corr = await as(org.users.x3Lead).patch(`/api/v1/intake/drafts/${draftId}`, {
      title: 'Coke: X3 invoice posting failure',
      priority: 'CRITICAL',
    });
    expect(corr.status).toBe(200);
    const res = await as(org.users.x3Lead).post(`/api/v1/intake/drafts/${draftId}/confirm`, {
      assignedToId: org.users.paul.id,
    });
    expect(res.status).toBe(201);
    const task = res.body.data;
    expect(task.source).toBe('WHATSAPP');
    expect(task.sourceReference).toMatch(/^inbound:/);
    expect(task.priority).toBe('CRITICAL');
    expect(task.assignedTo.id).toBe(org.users.paul.id);
    const act = await prisma.taskActivity.findFirst({ where: { taskId: task.id, action: 'CREATED_FROM_INTAKE' } });
    expect(act.meta.externalId).toBe('wamid.2');
    const msg = await prisma.inboundMessage.findFirst({ where: { externalId: 'wamid.2' } });
    expect(msg.status).toBe('CONVERTED');
    expect(await prisma.auditLog.count({ where: { action: 'DRAFT_CONFIRM', entityId: draftId } })).toBe(1);
    // cannot confirm twice
    expect((await as(org.users.x3Lead).post(`/api/v1/intake/drafts/${draftId}/confirm`, {})).status).toBe(409);
  });

  test('a follow-up message about the same issue is flagged as duplicate and can be merged', async () => {
    const res = await postWa(waPayload('wamid.4', '15550001', 'Coke X3 invoice posting failure still happening, please fix asap'));
    const newDraft = res.body.results[0].draftId;
    expect(newDraft).toBeTruthy();
    const d = await as(org.users.x3Lead).get(`/api/v1/intake/drafts/${newDraft}`);
    expect(d.body.data.duplicateCandidates.length).toBeGreaterThan(0);
    const existing = d.body.data.duplicateCandidates[0].taskId;

    const blocked = await as(org.users.x3Lead).post(`/api/v1/intake/drafts/${newDraft}/confirm`, {});
    expect(blocked.status).toBe(409);
    expect(blocked.body.error.code).toBe('DUPLICATE_SUSPECTED');

    const merged = await as(org.users.x3Lead).post(`/api/v1/intake/drafts/${newDraft}/merge`, { taskId: existing });
    expect(merged.status).toBe(200);
    const upd = await prisma.taskUpdate.findFirst({ where: { taskId: existing, type: 'NOTE' } });
    expect(upd.message).toMatch(/WHATSAPP from Coke Buyer/);
    expect(await prisma.task.count()).toBe(1); // still one main task
  });

  test('manual review: a non-detected message can be turned into a draft or ignored', async () => {
    await postWa(waPayload('wamid.5', '15550009', 'Coke wants the dashboard colours changed', 'Unknown'));
    const m = await prisma.inboundMessage.findFirst({ where: { externalId: 'wamid.5' } });
    // threshold may or may not draft this – force the manual path on a fresh low-score message
    await postWa(waPayload('wamid.6', '15550009', 'ok see you at 5', 'Unknown'));
    const low = await prisma.inboundMessage.findFirst({ where: { externalId: 'wamid.6' } });
    expect(low.status).toBe('RECEIVED');
    const d = await as(org.users.admin).post(`/api/v1/intake/messages/${low.id}/draft`);
    expect(d.status).toBe(201);
    const rej = await as(org.users.admin).post(`/api/v1/intake/drafts/${d.body.data.id}/reject`, { reason: 'Not work' });
    expect(rej.status).toBe(204);
    const ign = await as(org.users.admin).post(`/api/v1/intake/messages/${m.id}/ignore`, { reason: 'duplicate chat' });
    expect(ign.status).toBe(204);
  });

  test('manual message entry by a reviewer', async () => {
    const res = await as(org.users.fsLead).post('/api/v1/intake/messages', {
      source: 'EMAIL',
      sender: 'it@coke.example',
      subject: 'Portal login error',
      body: 'Users cannot log in to the Coke portal, please investigate today',
    });
    expect(res.status).toBe(201);
    expect(res.body.data.draft).not.toBeNull();
  });
});
