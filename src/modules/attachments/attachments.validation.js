'use strict';

const { z, id, idParam } = require('../../middleware/validate');

const entityType = z.enum(['TASK', 'DEPENDENCY', 'BLOCKER', 'MEETING', 'CLIENT', 'PROJECT', 'TASK_UPDATE']);

module.exports = {
  entityType,
  target: { params: z.object({ entityType, entityId: id }) },
  byId: { params: idParam },
};
