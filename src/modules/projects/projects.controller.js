'use strict';

const s = require('./projects.service');

module.exports = {
  list: async (req, res) => res.json(await s.list(req.valid.query)),
  get: async (req, res) => res.json({ data: await s.get(req.valid.params.id) }),
  create: async (req, res) => res.status(201).json({ data: await s.create(req.body, req.auditCtx) }),
  update: async (req, res) => res.json({ data: await s.update(req.user, req.valid.params.id, req.body, req.auditCtx) }),
  remove: async (req, res) => {
    await s.remove(req.valid.params.id, req.auditCtx);
    res.status(204).end();
  },
  createMilestone: async (req, res) =>
    res.status(201).json({ data: await s.createMilestone(req.user, req.valid.params.id, req.body, req.auditCtx) }),
  updateMilestone: async (req, res) =>
    res.json({
      data: await s.updateMilestone(req.user, req.valid.params.id, req.valid.params.milestoneId, req.body, req.auditCtx),
    }),
  removeMilestone: async (req, res) => {
    await s.removeMilestone(req.user, req.valid.params.id, req.valid.params.milestoneId, req.auditCtx);
    res.status(204).end();
  },
};
