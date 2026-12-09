'use strict';

const s = require('../../services/notifications/notification.service');

module.exports = {
  list: async (req, res) => res.json(await s.list(req.user.id, req.valid.query)),
  unreadCount: async (req, res) => res.json({ data: { unread: await s.unreadCount(req.user.id) } }),
  markRead: async (req, res) => res.json({ data: { updated: await s.markRead(req.user.id, req.body.ids) } }),
  markAllRead: async (req, res) => res.json({ data: { updated: await s.markAllRead(req.user.id) } }),
};
