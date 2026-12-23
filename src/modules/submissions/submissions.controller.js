'use strict';

const s = require('./submissions.service');

module.exports = {
  upsert: async (req, res) => res.status(201).json({ data: await s.upsert(req.user, req.body, req.auditCtx) }),
  list: async (req, res) => res.json(await s.list(req.user, req.valid.query)),
  get: async (req, res) => res.json({ data: await s.get(req.user, req.valid.params.id) }),
  day: async (req, res) => res.json({ data: await s.day(req.user, req.valid.query) }),
  status: async (req, res) => res.json(await s.status(req.user, req.valid.query)),
  missing: async (req, res) => res.json({ data: await s.missing(req.user, req.valid.query) }),
};
