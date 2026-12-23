'use strict';

const s = require('./submissions.service');

const { sendCsv } = require('../../utils/csv');

const STATUS_COLUMNS = ['date', 'employee_name', 'team_name', 'status', 'submitted_at', 'hours_logged', 'entry_count', 'tasks_worked'];
const csvRow = (r) => Object.fromEntries(STATUS_COLUMNS.map((c) => [c, r[c]]));

module.exports = {
  upsert: async (req, res) => res.status(201).json({ data: await s.upsert(req.user, req.body, req.auditCtx) }),
  list: async (req, res) => res.json(await s.list(req.user, req.valid.query)),
  get: async (req, res) => res.json({ data: await s.get(req.user, req.valid.params.id) }),
  day: async (req, res) => res.json({ data: await s.day(req.user, req.valid.query) }),
  status: async (req, res) => {
    const result = await s.status(req.user, req.valid.query);
    if (req.valid.query.format === 'csv') return sendCsv(res, result.data.map(csvRow), 'daily-status', STATUS_COLUMNS);
    return res.json(result);
  },
  missing: async (req, res) => res.json({ data: await s.missing(req.user, req.valid.query) }),
};
