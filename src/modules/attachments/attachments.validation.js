'use strict';

const { z, id, idParam } = require('../../middleware/validate');

// Files live on tema_nexus.task_attachments; dependency/issue uploads roll up to their task.
const entityType = z.preprocess((x) => (typeof x === 'string' ? x.toLowerCase() : x), z.enum(['task', 'dependency', 'issue']));

module.exports = {
  entityType,
  target: { params: z.object({ entityType, entityId: id }) },
  byId: { params: idParam },
};
