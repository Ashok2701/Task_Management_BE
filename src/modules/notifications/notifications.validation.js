'use strict';

const { z, id } = require('../../middleware/validate');
const { paginationQuery } = require('../../utils/pagination');

module.exports = {
  list: { query: z.object({ ...paginationQuery, unreadOnly: z.enum(['true', 'false']).optional().transform((v) => v === 'true') }) },
  markRead: { body: z.object({ ids: z.array(id).min(1).max(500) }) },
};
