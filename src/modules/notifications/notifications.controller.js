'use strict';

const s = require('../../services/notifications/notification.service');

module.exports = {
  list: async (req, res) => res.json(await s.list(req.user.id, req.valid.query)),
  unreadCount: async (req, res) => res.json({ data: { unread: await s.unreadCount(req.user.id) } }),
  markRead: async (req, res) => res.json({ data: { updated: await s.setStatus(req.user.id, req.body.ids, 'Read') } }),
  archive: async (req, res) => res.json({ data: { updated: await s.setStatus(req.user.id, req.body.ids, 'Archived') } }),
  markAllRead: async (req, res) => res.json({ data: { updated: await s.markAllRead(req.user.id) } }),
  preferences: async (req, res) => {
    const saved = await s.getPreferences(req.user.id);
    const byKey = new Map(saved.map((p) => [p.event_key, p]));
    res.json({
      data: Object.values(s.EVENTS).map((event_key) => ({
        event_key,
        in_app_enabled: byKey.get(event_key)?.in_app_enabled ?? true,
        email_enabled: byKey.get(event_key)?.email_enabled ?? false,
        whatsapp_enabled: byKey.get(event_key)?.whatsapp_enabled ?? false,
      })),
    });
  },
  setPreference: async (req, res) =>
    res.json({ data: await s.setPreference(req.user.id, req.valid.params.eventKey, req.body) }),
};
