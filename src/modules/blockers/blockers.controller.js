'use strict';

const s = require('./blockers.service');

module.exports = {
  list: async (req, res) => res.json(await s.list(req.user, req.valid.query)),
  listForTask: async (req, res) => res.json({ data: await s.listForTask(req.user, req.valid.params.id) }),
  create: async (req, res) =>
    res.status(201).json({ data: await s.create(req.user, req.valid.params.id, req.body, req.auditCtx) }),
  resolve: async (req, res) => res.json({ data: await s.resolve(req.user, req.valid.params.id, req.body, req.auditCtx) }),
};
