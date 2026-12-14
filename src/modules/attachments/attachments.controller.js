'use strict';

const s = require('./attachments.service');
const { discard } = require('../../middleware/upload');

module.exports = {
  async upload(req, res) {
    try {
      const data = await s.create(req.user, req.valid.params, req.files, req.auditCtx);
      res.status(201).json({ data });
    } catch (err) {
      await discard(req.files);
      throw err;
    }
  },
  list: async (req, res) => res.json({ data: await s.list(req.user, req.valid.params) }),
  async download(req, res) {
    const { attachment, path } = await s.download(req.user, req.valid.params.id, req.auditCtx);
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Content-Security-Policy', "default-src 'none'; sandbox");
    res.set('Cache-Control', 'private, no-store');
    // Always force download – never render user-supplied content inline
    res.download(path, attachment.file_name, { headers: { 'Content-Type': attachment.mime_type || 'application/octet-stream' } });
  },
  remove: async (req, res) => {
    await s.remove(req.user, req.valid.params.id, req.auditCtx);
    res.status(204).end();
  },
};
