'use strict';

const s = require('./users.service');

module.exports = {
  list: async (req, res) => res.json(await s.list(req.user, req.valid.query)),
  get: async (req, res) => res.json({ data: await s.get(req.user, req.valid.params.id) }),
  create: async (req, res) => res.status(201).json({ data: await s.create(req.user, req.body, req.auditCtx) }),
  update: async (req, res) => res.json({ data: await s.update(req.user, req.valid.params.id, req.body, req.auditCtx) }),
  setRoles: async (req, res) =>
    res.json({ data: await s.setRoles(req.user, req.valid.params.id, req.body.role_ids, req.auditCtx) }),
  scrumTeams: async (req, res) => res.json({ data: await s.scrumTeams(req.valid.params.id) }),
  setScrumTeams: async (req, res) => res.json({ data: await s.setScrumTeams(req.user, req.valid.params.id, req.body.team_ids, req.auditCtx) }),
  setPassword: async (req, res) => {
    await s.setPassword(req.user, req.valid.params.id, req.body.newPassword, req.auditCtx);
    res.status(204).end();
  },
  remove: async (req, res) => {
    await s.remove(req.user, req.valid.params.id, req.auditCtx);
    res.status(204).end();
  },
  listRoles: async (req, res) => res.json({ data: await s.listRoles() }),
};
