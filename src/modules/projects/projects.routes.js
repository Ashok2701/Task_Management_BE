'use strict';

const { Router } = require('express');
const c = require('./projects.controller');
const v = require('./projects.validation');
const { validate } = require('../../middleware/validate');
const { requirePermission } = require('../../middleware/rbac');
const { PERMISSIONS: P } = require('../../config/permissions');

const r = Router();
r.get('/', requirePermission(P.PROJECT_READ), validate(v.list), c.list);
r.post('/', requirePermission(P.PROJECT_WRITE), validate(v.create), c.create);
r.get('/:id', requirePermission(P.PROJECT_READ), validate(v.byId), c.get);
r.patch('/:id', validate(v.update), c.update); // PROJECT_WRITE or project manager – enforced in service
r.delete('/:id', requirePermission(P.PROJECT_WRITE), validate(v.byId), c.remove);
r.post('/:id/milestones', validate(v.createMilestone), c.createMilestone);
r.patch('/:id/milestones/:milestoneId', validate(v.updateMilestone), c.updateMilestone);
r.delete('/:id/milestones/:milestoneId', validate(v.milestoneParams), c.removeMilestone);

module.exports = r;
