'use strict';

const { Router } = require('express');
const c = require('./org.controller');
const v = require('./org.validation');
const { validate } = require('../../middleware/validate');
const { requirePermission } = require('../../middleware/rbac');
const { PERMISSIONS: P } = require('../../config/permissions');

const teams = Router();
teams.get('/', requirePermission(P.USER_READ), validate(v.listQuery), c.listTeams);
teams.get('/:id', requirePermission(P.USER_READ), validate(v.byId), c.getTeam);
teams.post('/', requirePermission(P.ORG_MANAGE), validate(v.createTeam), c.createTeam);
teams.patch('/:id', requirePermission(P.ORG_MANAGE), validate(v.updateTeam), c.updateTeam);
teams.post('/:id/members', requirePermission(P.ORG_MANAGE), validate(v.members), c.addMembers);

const departments = Router();
departments.get('/', requirePermission(P.USER_READ), validate(v.listQuery), c.listDepartments);
departments.post('/', requirePermission(P.ORG_MANAGE), validate(v.createDepartment), c.createDepartment);
departments.patch('/:id', requirePermission(P.ORG_MANAGE), validate(v.updateDepartment), c.updateDepartment);

module.exports = { teams, departments };
