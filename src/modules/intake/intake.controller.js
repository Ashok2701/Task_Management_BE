'use strict';

const s = require('./intake.service');

const p = (req) => [req.valid.params.source, req.valid.params.id];

module.exports = {
  listMessages: async (req, res) => res.json(await s.listMessages(req.user, req.valid.query)),
  manualMessage: async (req, res) => {
    const r = await s.manualMessage(req.user, req.body, req.auditCtx);
    res.status(r.duplicateDelivery ? 200 : 201).json({ data: { message: r.message, drafted: !!r.draft, duplicate: !!r.duplicateDelivery } });
  },
  getMessage: async (req, res) => res.json({ data: await s.getMessage(req.user, ...p(req)) }),
  draft: async (req, res) => res.status(201).json({ data: await s.draftFromMessage(req.user, ...p(req), req.auditCtx) }),
  updateDraft: async (req, res) => res.json({ data: await s.updateDraft(req.user, ...p(req), req.body, req.auditCtx) }),
  confirm: async (req, res) => res.status(201).json({ data: await s.confirm(req.user, ...p(req), req.body, req.auditCtx) }),
  merge: async (req, res) => res.json({ data: await s.merge(req.user, ...p(req), req.body, req.auditCtx) }),
  ignore: async (req, res) => {
    await s.ignore(req.user, ...p(req), req.body, req.auditCtx);
    res.status(204).end();
  },
};
