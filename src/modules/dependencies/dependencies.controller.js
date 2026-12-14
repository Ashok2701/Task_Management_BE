'use strict';

const s = require('./dependencies.service');

module.exports = {
  list: async (req, res) => res.json(await s.list(req.user, req.valid.query)),
  get: async (req, res) => res.json({ data: await s.get(req.user, req.valid.params.id) }),
  listForTask: async (req, res) => res.json({ data: await s.listForTask(req.user, req.valid.params.id) }),
  create: async (req, res) =>
    res.status(201).json({ data: await s.create(req.user, req.valid.params.id, req.body, req.auditCtx) }),
  update: async (req, res) => res.json({ data: await s.update(req.user, req.valid.params.id, req.body, req.auditCtx) }),
  changeStatus: async (req, res) =>
    res.json({ data: await s.changeStatus(req.user, req.valid.params.id, req.body, req.auditCtx) }),
  accept: async (req, res) => res.json({ data: await s.accept(req.user, req.valid.params.id, req.body, req.auditCtx) }),
};
