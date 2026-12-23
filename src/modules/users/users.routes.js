'use strict';

const { Router } = require('express');
const c = require('./users.controller');
const v = require('./users.validation');
const { validate } = require('../../middleware/validate');
const { requirePermission } = require('../../middleware/rbac');
const { PERMISSIONS: P } = require('../../config/permissions');

const employees = Router();
employees.get('/', requirePermission(P.USER_READ), validate(v.list), c.list);
employees.post('/', requirePermission(P.USER_CREATE), validate(v.create), c.create);
employees.get('/:id', requirePermission(P.USER_READ), validate(v.byId), c.get);
employees.patch('/:id', validate(v.update), c.update); // admin, or self (name only) – enforced in service
employees.delete('/:id', requirePermission(P.USER_DEACTIVATE), validate(v.byId), c.remove);
employees.put('/:id/roles', requirePermission(P.USER_CHANGE_ROLE), validate(v.setRoles), c.setRoles);
employees.get('/:id/scrum-teams', requirePermission(P.USER_CHANGE_ROLE), validate(v.byId), c.scrumTeams);
employees.put('/:id/scrum-teams', requirePermission(P.USER_CHANGE_ROLE), validate(v.setScrumTeams), c.setScrumTeams);
employees.post('/:id/password', requirePermission(P.USER_UPDATE), validate(v.setPassword), c.setPassword);

const roles = Router();
roles.get('/', requirePermission(P.USER_READ), c.listRoles);

module.exports = { employees, roles };
