'use strict';

const s = require('./intake.service');

module.exports = {
  listMessages: async (req, res) => res.json(await s.listMessages(req.user, req.valid.query)),
  manualMessage: async (req, res) => {
    const r = await s.manualMessage(req.user, req.body, req.auditCtx);
    res.status(201).json({ data: { message: r.message, draft: r.draft || null, duplicate: !!r.duplicateDelivery } });
  },
  getMessage: async (req, res) => res.json({ data: await s.getMessage(req.user, req.valid.params.id) }),
  draftFromMessage: async (req, res) =>
    res.status(201).json({ data: await s.draftFromMessage(req.user, req.valid.params.id, req.auditCtx) }),
  ignoreMessage: async (req, res) => {
    await s.ignoreMessage(req.user, req.valid.params.id, req.body, req.auditCtx);
    res.status(204).end();
  },
  listDrafts: async (req, res) => res.json(await s.listDrafts(req.user, req.valid.query)),
  getDraft: async (req, res) => res.json({ data: await s.getDraft(req.user, req.valid.params.id) }),
  updateDraft: async (req, res) => res.json({ data: await s.updateDraft(req.user, req.valid.params.id, req.body, req.auditCtx) }),
  confirm: async (req, res) =>
    res.status(201).json({ data: await s.confirm(req.user, req.valid.params.id, req.body, req.auditCtx) }),
  merge: async (req, res) => res.json({ data: await s.merge(req.user, req.valid.params.id, req.body, req.auditCtx) }),
  reject: async (req, res) => {
    await s.reject(req.user, req.valid.params.id, req.body, req.auditCtx);
    res.status(204).end();
  },
};
