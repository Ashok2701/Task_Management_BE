'use strict';

const service = require('./auth.service');

module.exports = {
  login: async (req, res) => res.json(await service.login(req.body, req.auditCtx)),
  refresh: async (req, res) => res.json(await service.refresh(req.body, req.auditCtx)),
  logout: async (req, res) => {
    await service.logout(req.user.id, req.body?.refreshToken, req.auditCtx);
    res.status(204).end();
  },
  me: async (req, res) => res.json(await service.me(req.user.id)),
  changePassword: async (req, res) => {
    await service.changePassword(req.user.id, req.body, req.auditCtx);
    res.status(204).end();
  },
};
