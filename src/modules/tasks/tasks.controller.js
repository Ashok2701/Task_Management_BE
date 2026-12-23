'use strict';

const s = require('./tasks.service');
const own = require('./ownership.service');

module.exports = {
  list: async (req, res) => res.json(await s.list(req.user, req.valid.query)),
  create: async (req, res) => res.status(201).json({ data: await s.create(req.user, req.body, req.auditCtx) }),
  checkDuplicates: async (req, res) => res.json({ data: await s.findDuplicateCandidates(req.user, req.body) }),
  get: async (req, res) => res.json({ data: await s.get(req.user, req.valid.params.id) }),
  update: async (req, res) => res.json({ data: await s.update(req.user, req.valid.params.id, req.body, req.auditCtx) }),
  changeStatus: async (req, res) =>
    res.json({ data: await s.changeStatus(req.user, req.valid.params.id, req.body, req.auditCtx) }),
  history: async (req, res) => res.json({ data: await s.history(req.user, req.valid.params.id) }),
  setPlanning: async (req, res) => res.json({ data: await s.setPlanning(req.user, req.valid.params.id, req.body, req.auditCtx) }),
  transfer: async (req, res) => res.json({ data: await own.transfer(req.user, req.valid.params.id, req.body, req.auditCtx) }),
  listTransfers: async (req, res) => res.json({ data: await own.listTransfers(req.user, req.valid.params.id) }),
  claim: async (req, res) => res.json({ data: await own.claim(req.user, req.valid.params.id, req.auditCtx) }),
  assign: async (req, res) =>
    res.status(201).json({ data: await s.assign(req.user, req.valid.params.id, req.body, req.auditCtx) }),
  listAssignments: async (req, res) => res.json({ data: await s.listAssignments(req.user, req.valid.params.id) }),
  endAssignment: async (req, res) => {
    await s.endAssignment(req.user, req.valid.params.id, req.valid.params.assignmentId, req.auditCtx);
    res.status(204).end();
  },
  remove: async (req, res) => {
    await s.remove(req.user, req.valid.params.id, req.auditCtx);
    res.status(204).end();
  },
};
module.exports.statusHistory = async (req, res) => {
  const s = require('./tasks.service');
  const prisma = require('../../config/prisma');
  const { employeeMini } = require('../../utils/sanitize');
  await s.getVisibleTask(req.user, req.valid.params.id);
  res.json({
    data: await prisma.task_status_history.findMany({
      where: { task_id: req.valid.params.id },
      include: { changer: { select: employeeMini } },
      orderBy: { changed_at: 'asc' },
    }),
  });
};
