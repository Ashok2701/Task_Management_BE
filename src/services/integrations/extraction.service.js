'use strict';

/**
 * Rule-based task extraction for inbound WhatsApp / email messages.
 *
 * Deliberately conservative: it scores how likely a message is a work request,
 * and only pre-fills fields it can find. Every draft goes to a human reviewer.
 * The interface (analyse(message) → result) is stable, so this can be swapped
 * for an NLP/LLM-based extractor later without touching the intake workflow.
 */
const prisma = require('../../config/prisma');

const REQUEST_PATTERNS = [
  [/\b(please|pls|kindly|can you|could you|request(ing)?|need(ed)?|require[sd]?)\b/i, 0.2],
  [/\b(issue|error|bug|fail(ed|ing|ure)?|not working|broken|down|unable|cannot|can't|problem|incident)\b/i, 0.3],
  [/\b(fix|resolve|update|deploy|configure|setup|set up|create|prepare|send|share|check|investigate|review)\b/i, 0.15],
  [/\b(urgent|asap|immediately|critical|priority|deadline|eod|by (today|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday))\b/i, 0.2],
  [/\?/, 0.05],
];
const NOISE = /^(hi|hello|hey|thanks|thank you|ok|okay|noted|sure|good (morning|evening|night)|👍|🙏)[\s!.]*$/i;

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

function scoreTaskLikelihood(text) {
  const t = text.trim();
  if (t.length < 12 || NOISE.test(t)) return 0;
  let score = 0;
  for (const [re, w] of REQUEST_PATTERNS) if (re.test(t)) score += w;
  if (t.length > 60) score += 0.1;
  return Math.min(1, Math.round(score * 100) / 100);
}

function extractPriority(text) {
  if (/\b(critical|p1|sev ?1|production (is )?down|outage)\b/i.test(text)) return { value: 'Critical', confidence: 0.8 };
  if (/\b(urgent|asap|immediately|high priority|top priority)\b/i.test(text)) return { value: 'High', confidence: 0.7 };
  if (/\b(low priority|no rush|whenever|not urgent)\b/i.test(text)) return { value: 'Low', confidence: 0.7 };
  return { value: 'Medium', confidence: 0.3 };
}

function endOfDay(d) {
  const x = new Date(d);
  x.setUTCHours(17, 30, 0, 0);
  return x;
}

function extractDeadline(text, ref = new Date()) {
  const t = text.toLowerCase();
  let m;
  if ((m = t.match(/\b(\d{4})-(\d{2})-(\d{2})\b/))) return { value: endOfDay(`${m[1]}-${m[2]}-${m[3]}`), confidence: 0.9 };
  if ((m = t.match(/\b(\d{1,2})[/.](\d{1,2})[/.](\d{4})\b/))) {
    const d = new Date(Date.UTC(Number(m[3]), Number(m[2]) - 1, Number(m[1]))); // dd/mm/yyyy
    if (!Number.isNaN(d.getTime())) return { value: endOfDay(d), confidence: 0.7 };
  }
  if (/\b(today|eod|end of (the )?day|tonight)\b/.test(t)) return { value: endOfDay(ref), confidence: 0.7 };
  if (/\btomorrow\b/.test(t)) return { value: endOfDay(new Date(ref.getTime() + 86400000)), confidence: 0.75 };
  if ((m = t.match(/\bwithin (\d{1,2}) (day|days)\b/))) {
    return { value: endOfDay(new Date(ref.getTime() + Number(m[1]) * 86400000)), confidence: 0.7 };
  }
  if ((m = t.match(/\b(by|before|on|this|next) (sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/))) {
    const target = WEEKDAYS.indexOf(m[2]);
    let diff = (target - ref.getUTCDay() + 7) % 7 || 7;
    if (m[1] === 'next' && diff < 7) diff += 7;
    return { value: endOfDay(new Date(ref.getTime() + diff * 86400000)), confidence: 0.6 };
  }
  if (/\b(eow|end of (the )?week)\b/.test(t)) {
    const diff = (5 - ref.getUTCDay() + 7) % 7;
    return { value: endOfDay(new Date(ref.getTime() + diff * 86400000)), confidence: 0.6 };
  }
  return { value: null, confidence: 0 };
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const digits = (s) => (s || '').replace(/\D/g, '');

async function matchClient(text, { sender, source }) {
  const clients = await prisma.clients.findMany({
    where: { is_active: true, deleted_at: null },
    select: { client_id: true, client_name: true, client_code: true, email: true, phone: true },
  });
  // 1) sender identity (strongest signal)
  for (const c of clients) {
    if (source === 'email' && c.email && sender) {
      const dom = c.email.split('@')[1]?.toLowerCase();
      if (dom && sender.toLowerCase().endsWith(`@${dom}`)) return { value: c.client_id, label: c.client_name, confidence: 0.85, via: 'sender-domain' };
    }
    if (source === 'whatsapp' && c.phone && digits(sender).length >= 7 && digits(c.phone).endsWith(digits(sender).slice(-10))) {
      return { value: c.client_id, label: c.client_name, confidence: 0.85, via: 'sender-phone' };
    }
  }
  // 2) name / code mention in the text
  for (const c of clients) {
    const names = [c.client_name, c.client_code].filter(Boolean).map(escapeRe).join('|');
    if (names && new RegExp(`\\b(${names})\\b`, 'i').test(text)) return { value: c.client_id, label: c.client_name, confidence: 0.65, via: 'mention' };
  }
  return { value: null, confidence: 0 };
}

async function matchTeam(text) {
  const teams = await prisma.teams.findMany({ where: { is_active: true }, select: { team_id: true, team_name: true, team_lead_employee_id: true } });
  for (const t of teams) {
    const base = t.team_name.replace(/\s*team$/i, '');
    const re = new RegExp(`\\b(${escapeRe(t.team_name)}|${escapeRe(base)}( team)?)\\b`, 'i');
    if (re.test(text)) return { value: t.team_id, label: t.team_name, leadId: t.team_lead_employee_id, confidence: 0.6 };
  }
  return { value: null, confidence: 0 };
}

function guessCategory(text) {
  if (/\b(bug|error|fail(ed|ing|ure)?|not working|broken|crash)\b/i.test(text)) return 'Bug_Fix';
  if (/\b(deploy|release|go[- ]live|rollout)\b/i.test(text)) return 'Deployment';
  if (/\b(document|documentation|manual|sop)\b/i.test(text)) return 'Documentation';
  if (/\b(test|testing|uat|qa)\b/i.test(text)) return 'Testing';
  if (/\b(support|help|unable|cannot|can't|access|password|login)\b/i.test(text)) return 'Support';
  if (/\b(develop|build|implement|feature|enhancement|new screen|report)\b/i.test(text)) return 'Development';
  return 'Other';
}

function makeTitle(subject, body) {
  const s = (subject || '').replace(/^(re|fw|fwd):\s*/gi, '').trim();
  if (s.length >= 5) return s.slice(0, 300);
  const first = body.trim().split(/(?<=[.!?])\s|\n/)[0] || body;
  return first.length > 120 ? `${first.slice(0, 117)}...` : first;
}

/**
 * @param {{source:'whatsapp'|'email', sender:string, subject?:string, body:string, receivedAt?:Date}} msg
 */
async function analyse(msg) {
  const text = `${msg.subject || ''}\n${msg.body}`;
  const [client, team] = await Promise.all([matchClient(text, msg), matchTeam(text)]);
  const priority = extractPriority(text);
  const deadline = extractDeadline(text, msg.receivedAt || new Date());
  const score = scoreTaskLikelihood(text);
  return {
    score,
    task_title: makeTitle(msg.subject, msg.body),
    task_description: msg.body.trim().slice(0, 20000),
    task_category: guessCategory(text),
    client_id: client.value,
    team_id: team.value,
    team_lead_id: team.leadId || null,
    priority: priority.value,
    due_date: deadline.value ? deadline.value.toISOString().slice(0, 10) : null,
    fields: {
      client: { label: client.label, confidence: client.confidence, via: client.via },
      team: { label: team.label, confidence: team.confidence },
      priority: { value: priority.value, confidence: priority.confidence },
      deadline: { value: deadline.value, confidence: deadline.confidence },
    },
  };
}

module.exports = { analyse, scoreTaskLikelihood, extractDeadline, extractPriority, guessCategory };
