'use strict';

const s = require('./org.service');

module.exports = {
  listTeams: async (req, res) => res.json({ data: await s.listTeams(req.valid.query) }),
  getTeam: async (req, res) => res.json({ data: await s.getTeam(req.valid.params.id) }),
  createTeam: async (req, res) => res.status(201).json({ data: await s.createTeam(req.body, req.auditCtx) }),
  updateTeam: async (req, res) => res.json({ data: await s.updateTeam(req.valid.params.id, req.body, req.auditCtx) }),
  addMembers: async (req, res) =>
    res.json({ data: await s.addMembers(req.valid.params.id, req.body.employee_ids, req.auditCtx) }),
  listDepartments: async (req, res) => res.json({ data: await s.listDepartments(req.valid.query) }),
  createDepartment: async (req, res) => res.status(201).json({ data: await s.createDepartment(req.body, req.auditCtx) }),
  updateDepartment: async (req, res) =>
    res.json({ data: await s.updateDepartment(req.valid.params.id, req.body, req.auditCtx) }),
};
