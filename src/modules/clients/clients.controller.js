'use strict';

const s = require('./clients.service');

module.exports = {
  list: async (req, res) => res.json(await s.list(req.user, req.valid.query)),
  get: async (req, res) => res.json({ data: await s.get(req.user, req.valid.params.id) }),
  create: async (req, res) => res.status(201).json({ data: await s.create(req.body, req.auditCtx) }),
  update: async (req, res) => res.json({ data: await s.update(req.valid.params.id, req.body, req.auditCtx) }),
};
module.exports.remove = async (req, res) => {
  await require('./clients.service').remove(req.valid.params.id, req.auditCtx);
  res.status(204).end();
};
