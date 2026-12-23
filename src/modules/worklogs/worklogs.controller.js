'use strict';

const s = require('./worklogs.service');

module.exports = {
  add: async (req, res) => res.status(201).json({ data: await s.add(req.user, req.valid.params.id, req.body, req.auditCtx) }),
  listForTask: async (req, res) => res.json(await s.listForTask(req.user, req.valid.params.id, req.valid.query)),
  correct: async (req, res) => res.json({ data: await s.correct(req.user, req.valid.params.id, req.valid.params.updateId, req.body, req.auditCtx) }),
  voidEntry: async (req, res) => {
    await s.voidEntry(req.user, req.valid.params.id, req.valid.params.updateId, req.valid.query.reason, req.auditCtx);
    res.status(204).end();
  },
  corrections: async (req, res) => res.json({ data: await s.corrections(req.user, req.valid.params.id, req.valid.params.updateId) }),
  list: async (req, res) => res.json(await s.list(req.user, req.valid.query)),
  summary: async (req, res) => res.json(await s.summary(req.user, req.valid.query)),
};
