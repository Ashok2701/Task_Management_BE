'use strict';

const comments = require('./comments.service');
const { timeline } = require('./timeline.service');

module.exports = {
  timeline: async (req, res) => res.json(await timeline(req.user, req.valid.params.id, req.valid.query)),
  list: async (req, res) => res.json(await comments.list(req.user, req.valid.params.id, req.valid.query)),
  create: async (req, res) => res.status(201).json({ data: await comments.create(req.user, req.valid.params.id, req.body, req.auditCtx) }),
  update: async (req, res) => res.json({ data: await comments.update(req.user, req.valid.params.id, req.valid.params.commentId, req.body, req.auditCtx) }),
  remove: async (req, res) => {
    await comments.remove(req.user, req.valid.params.id, req.valid.params.commentId, req.auditCtx);
    res.status(204).end();
  },
  mentionable: async (req, res) => res.json({ data: await comments.mentionable(req.user, req.valid.params.id, req.valid.query) }),
};
