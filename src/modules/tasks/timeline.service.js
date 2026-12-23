'use strict';

/**
 * One chronological timeline per task, built from the tables that already hold each fact
 * (nothing is copied). Every entry has the same shape:
 *   { id, type, event, at, actor, title, text, data }
 * GET /tasks/:id/history keeps returning the raw rows for existing screens.
 */
const prisma = require('../../config/prisma');
const { employeeMini, teamMini } = require('../../utils/sanitize');
const { label } = require('../../utils/enums');
const { ymd } = require('../../utils/dates');
const tasks = require('./tasks.service');

const who = { select: employeeMini };
const name = (e) => e?.employee_name || 'Someone';
const n = (v) => (v == null ? null : Number(v));

function statusEvent(s) {
  const first = !s.previous_status;
  const to = s.new_status;
  let type = first ? 'created' : 'status';
  let event = first ? 'task_created' : 'status_changed';
  let title = first ? `${name(s.changer)} created the task` : `${name(s.changer)} moved the task from ${label(s.previous_status)} to ${label(to)}`;
  if (!first && to === 'Ready_for_Testing') [type, event, title] = ['verification', 'sent_for_verification', `${name(s.changer)} handed the task back for verification`];
  if (!first && to === 'Testing') [type, event, title] = ['verification', 'testing_started', `${name(s.changer)} started verification`];
  if (to === 'Completed') [type, event, title] = ['verification', 'closed', `${name(s.changer)} verified and closed the task`];
  if (!first && ['Completed', 'Cancelled'].includes(s.previous_status)) [type, event, title] = ['verification', 'reopened', `${name(s.changer)} reopened the task`];
  return {
    id: s.status_history_id, type, event, at: s.changed_at, actor: s.changer, title,
    text: s.change_reason && !['Task created', 'Status changed through task record update'].includes(s.change_reason) ? s.change_reason : null,
    data: { from_status: s.previous_status, to_status: to },
  };
}

const DEP_TITLES = { DEPENDENCY_ACCEPT: 'accepted and assigned the dependency', DEPENDENCY_ALLOCATE: 'assigned the dependency', DEPENDENCY_UPDATE: 'edited the dependency' };

async function collect(taskId) {
  const deps = await prisma.task_dependencies.findMany({
    where: { main_task_id: taskId },
    include: { assigner: who, allocated_employee: who, dependency_team: { select: teamMini } },
  });
  const depById = new Map(deps.map((d) => [d.dependency_id, d]));
  const [statuses, assignments, transfers, updates, comments, files, audits, depAudits] = await prisma.$transaction([
    prisma.task_status_history.findMany({ where: { task_id: taskId }, include: { changer: who } }),
    prisma.task_assignments.findMany({ where: { task_id: taskId }, include: { employee: who, assigner: who } }),
    prisma.task_team_transfers.findMany({ where: { task_id: taskId }, include: tasks.transferInclude }),
    prisma.task_updates.findMany({ where: { task_id: taskId, entry_type: 'WorkLog', deleted_at: null }, include: { employee: who } }),
    prisma.task_comments.findMany({ where: { task_id: taskId, deleted_at: null }, include: { author: who, mentions: { select: { employee: who } } } }),
    prisma.task_attachments.findMany({ where: { task_id: taskId }, include: { uploader: who } }),
    prisma.audit_logs.findMany({
      where: { entity_type: 'task', entity_id: taskId, action: { in: ['TASK_UPDATE', 'TASK_ESCALATE', 'ATTACHMENT_DELETE'] } },
      include: { actor: who },
    }),
    prisma.audit_logs.findMany({
      where: {
        entity_type: 'task_dependency',
        entity_id: { in: [...depById.keys()] },
        action: { in: ['DEPENDENCY_STATUS', ...Object.keys(DEP_TITLES)] },
      },
      include: { actor: who },
    }),
  ]);
  const out = statuses.map(statusEvent);

  for (const a of assignments) {
    const self = a.assigned_by === a.employee_id;
    out.push({
      id: a.task_assignment_id, type: 'assignment', event: 'assigned', at: a.assigned_at, actor: a.assigner,
      title: self ? `${name(a.employee)} took the task` : `${name(a.assigner)} assigned ${name(a.employee)}`,
      text: a.assignment_note, data: { employee: a.employee },
    });
    if (a.unassigned_at) {
      out.push({
        id: `${a.task_assignment_id}:end`, type: 'assignment', event: 'unassigned', at: a.unassigned_at, actor: null,
        title: `${name(a.employee)} is no longer assigned`, text: null, data: { employee: a.employee },
      });
    }
  }
  for (const t of transfers) {
    out.push({
      id: t.transfer_id, type: 'transfer', event: 'transferred', at: t.transferred_at, actor: t.transferrer,
      title: `${name(t.transferrer)} transferred the task from ${t.from_team?.team_name || 'no team'} to ${t.to_team?.team_name || 'no team'}`,
      text: t.reason, data: { from_team: t.from_team, to_team: t.to_team, from_employee: t.from_employee, to_employee: t.to_employee },
    });
  }
  const depData = (d) => ({ dependency_id: d.dependency_id, team: d.dependency_team, allocated_employee: d.allocated_employee, status: d.status });
  for (const d of deps) {
    out.push({
      id: d.dependency_id, type: 'dependency', event: 'dependency_raised', at: d.created_at, actor: d.assigner,
      title: `${name(d.assigner)} asked ${d.dependency_team.team_name} for help`,
      text: [d.dependency_description, d.reason && `Reason: ${d.reason}`].filter(Boolean).join('\n'), data: depData(d),
    });
  }
  for (const a of depAudits) {
    const d = depById.get(a.entity_id);
    const to = a.new_values?.status;
    out.push({
      id: a.audit_log_id, type: 'dependency', event: a.action === 'DEPENDENCY_STATUS' ? 'dependency_status_changed' : 'dependency_changed', at: a.occurred_at, actor: a.actor,
      title: a.action === 'DEPENDENCY_STATUS'
        ? `${name(a.actor)} moved the ${d.dependency_team.team_name} dependency to ${label(to)}`
        : `${name(a.actor)} ${DEP_TITLES[a.action]} on ${d.dependency_team.team_name}`,
      text: a.new_values?.note || null, data: { ...depData(d), from_status: a.old_values?.status, to_status: to },
    });
  }
  for (const u of updates) {
    out.push({
      id: u.task_update_id, type: 'work_log', event: 'work_logged', at: u.created_at, actor: u.employee,
      title: `${name(u.employee)} logged work${u.hours_spent != null ? ` (${n(u.hours_spent)} h)` : ''}`,
      text: u.update_text,
      data: {
        work_date: u.work_date && ymd(u.work_date), hours_spent: n(u.hours_spent), progress_percentage: n(u.progress_percentage),
        blockers: u.blockers, next_action: u.next_action, corrected_at: u.updated_at, source: u.update_source,
      },
    });
  }
  for (const c of comments) {
    out.push({
      id: c.comment_id, type: 'comment', event: c.parent_comment_id ? 'replied' : 'commented', at: c.created_at, actor: c.author,
      title: `${name(c.author)} ${c.parent_comment_id ? 'replied' : 'commented'}`, text: c.comment_text,
      data: { parent_comment_id: c.parent_comment_id, mentions: c.mentions.map((m) => m.employee), edited_at: c.edited_at },
    });
  }
  for (const f of files) {
    out.push({
      id: f.attachment_id, type: 'attachment', event: 'attachment_added', at: f.created_at, actor: f.uploader,
      title: `${name(f.uploader)} attached ${f.file_name}`, text: null,
      data: { attachment_id: f.attachment_id, file_name: f.file_name, mime_type: f.mime_type, file_size_bytes: n(f.file_size_bytes), download: `/attachments/${f.attachment_id}/download` },
    });
  }
  for (const a of audits) {
    const base = { id: a.audit_log_id, at: a.occurred_at, actor: a.actor };
    if (a.action === 'ATTACHMENT_DELETE') {
      out.push({ ...base, type: 'attachment', event: 'attachment_removed', title: `${name(a.actor)} removed ${a.old_values?.file_name || 'a file'}`, text: null, data: {} });
    } else if (a.action === 'TASK_ESCALATE') {
      out.push({ ...base, type: 'escalation', event: 'escalated', title: `${name(a.actor)} escalated the task`, text: a.new_values?.reason || null, data: { notified: a.new_values?.notified } });
    } else {
      const fields = Object.keys(a.new_values || {});
      out.push({
        ...base, type: 'edit', event: 'edited', title: `${name(a.actor)} changed ${fields.map((f) => f.replace(/_/g, ' ')).join(', ')}`, text: null,
        data: { changes: fields.map((field) => ({ field, from: a.old_values?.[field] ?? null, to: a.new_values[field] })) },
      });
    }
  }
  return out;
}

// Entries written in one transaction share a timestamp; keep them in the order they make sense
const RANK = { created: 0, transfer: 1, status: 2, assignment: 3 };

async function timeline(user, taskId, q) {
  await tasks.getVisibleTask(user, taskId);
  let rows = await collect(taskId);
  const counts = {};
  for (const r of rows) counts[r.type] = (counts[r.type] || 0) + 1;
  if (q.types) rows = rows.filter((r) => q.types.includes(r.type));
  rows.sort((a, b) => new Date(a.at) - new Date(b.at) || (RANK[a.type] ?? 9) - (RANK[b.type] ?? 9));
  if (q.order === 'desc') rows.reverse();
  const start = (q.page - 1) * q.pageSize;
  return {
    data: rows.slice(start, start + q.pageSize),
    meta: { page: q.page, pageSize: q.pageSize, total: rows.length, totalPages: Math.max(1, Math.ceil(rows.length / q.pageSize)), counts },
  };
}

module.exports = { timeline };
