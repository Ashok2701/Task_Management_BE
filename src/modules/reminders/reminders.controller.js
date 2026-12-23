'use strict';

const s = require('./reminders.service');

module.exports = {
  send: async (req, res) => res.json({ data: await s.send(req.user, req.body, req.auditCtx) }),
  list: async (req, res) => res.json(await s.list(req.user, req.valid.query)),
  escalate: async (req, res) => res.json({ data: await s.escalate(req.user, req.valid.params.id, req.body, req.auditCtx) }),
};
