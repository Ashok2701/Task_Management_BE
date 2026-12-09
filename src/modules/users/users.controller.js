'use strict';

const s = require('./users.service');

module.exports = {
  list: async (req, res) => res.json(await s.list(req.user, req.valid.query)),
  get: async (req, res) => res.json({ data: await s.get(req.user, req.valid.params.id) }),
  create: async (req, res) => res.status(201).json({ data: await s.create(req.body, req.auditCtx) }),
  update: async (req, res) => res.json({ data: await s.update(req.user, req.valid.params.id, req.body, req.auditCtx) }),
  deactivate: async (req, res) =>
    res.json({ data: await s.setStatus(req.user, req.valid.params.id, 'INACTIVE', req.auditCtx) }),
  activate: async (req, res) =>
    res.json({ data: await s.setStatus(req.user, req.valid.params.id, 'ACTIVE', req.auditCtx) }),
  resetPassword: async (req, res) => {
    await s.resetPassword(req.valid.params.id, req.body.newPassword, req.auditCtx);
    res.status(204).end();
  },
};
