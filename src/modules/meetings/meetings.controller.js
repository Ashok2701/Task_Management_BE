'use strict';

const s = require('./meetings.service');

module.exports = {
  list: async (req, res) => res.json(await s.list(req.user, req.valid.query)),
  get: async (req, res) => res.json({ data: await s.get(req.user, req.valid.params.id) }),
  create: async (req, res) => res.status(201).json({ data: await s.create(req.user, req.body, req.auditCtx) }),
  update: async (req, res) => res.json({ data: await s.update(req.user, req.valid.params.id, req.body, req.auditCtx) }),
  remove: async (req, res) => {
    await s.remove(req.user, req.valid.params.id, req.auditCtx);
    res.status(204).end();
  },
  setMinutes: async (req, res) => res.json({ data: await s.setMinutes(req.user, req.valid.params.id, req.body, req.auditCtx) }),
  attendance: async (req, res) => res.json({ data: await s.attendance(req.user, req.valid.params.id, req.body, req.auditCtx) }),
  addActionItem: async (req, res) =>
    res.status(201).json({ data: await s.addActionItem(req.user, req.valid.params.id, req.body, req.auditCtx) }),
  updateActionItem: async (req, res) =>
    res.json({ data: await s.updateActionItem(req.user, req.valid.params.id, req.body, req.auditCtx) }),
  convertToTask: async (req, res) =>
    res.status(201).json({ data: await s.convertToTask(req.user, req.valid.params.id, req.body, req.auditCtx) }),
  myActionItems: async (req, res) => res.json(await s.myActionItems(req.user, req.valid.query)),
};
