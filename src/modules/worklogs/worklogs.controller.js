'use strict';

const s = require('./worklogs.service');

const { sendCsv } = require('../../utils/csv');

const ENTRY_COLUMNS = ['work_date', 'employee_name', 'task_number', 'task_title', 'client_name', 'project_name', 'team_name', 'hours_spent', 'progress_percentage', 'update_text', 'blockers', 'next_action'];
const SUMMARY_COLUMNS = ['key', 'label', 'hours', 'entries', 'entries_without_hours', 'tasks', 'employees', 'days'];
/** format=csv holds every row of the filtered data, in the same order as the pages. */
const send = (res, q, result, name, columns) => (q.format === 'csv' ? sendCsv(res, result.data, name, columns) : res.json(result));

module.exports = {
  add: async (req, res) => res.status(201).json({ data: await s.add(req.user, req.valid.params.id, req.body, req.auditCtx) }),
  listForTask: async (req, res) => res.json(await s.listForTask(req.user, req.valid.params.id, req.valid.query)),
  correct: async (req, res) => res.json({ data: await s.correct(req.user, req.valid.params.id, req.valid.params.updateId, req.body, req.auditCtx) }),
  voidEntry: async (req, res) => {
    await s.voidEntry(req.user, req.valid.params.id, req.valid.params.updateId, req.valid.query.reason, req.auditCtx);
    res.status(204).end();
  },
  corrections: async (req, res) => res.json({ data: await s.corrections(req.user, req.valid.params.id, req.valid.params.updateId) }),
  list: async (req, res) => send(res, req.valid.query, await s.list(req.user, req.valid.query), 'work-entries', ENTRY_COLUMNS),
  summary: async (req, res) => send(res, req.valid.query, await s.summary(req.user, req.valid.query), 'hours-logged', SUMMARY_COLUMNS),
};
