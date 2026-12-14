'use strict';

const { z, id, idParam } = require('../../middleware/validate');
const { paginationQuery } = require('../../utils/pagination');
const { zEnum, zEnumList } = require('../../utils/enums');

const fields = {
  title: z.string().trim().min(3).max(300),
  description: z.string().trim().max(20000).optional().nullable(),
  priority: zEnum('task_priority').optional(),
  assigned_to: id.optional().nullable(),
  due_date: z.coerce.date().optional().nullable(),
  client_id: id.optional().nullable(),
  project_id: id.optional().nullable(),
};

module.exports = {
  byId: { params: idParam },
  create: { body: z.object({ ...fields, task_id: id.optional().nullable(), block_task: z.boolean().optional() }) },
  createForTask: { params: idParam, body: z.object({ ...fields, block_task: z.boolean().optional() }) },
  update: {
    params: idParam,
    body: z.object(fields).partial().refine((v) => Object.keys(v).length > 0, 'At least one field is required'),
  },
  changeStatus: {
    params: idParam,
    body: z.object({ status: zEnum('issue_status'), note: z.string().trim().max(5000).optional() }),
  },
  addUpdate: { params: idParam, body: z.object({ update_text: z.string().trim().min(1).max(10000) }) },
  list: {
    query: z.object({
      ...paginationQuery,
      q: z.string().trim().max(200).optional(),
      status: zEnumList('issue_status').optional(),
      priority: zEnumList('task_priority').optional(),
      task_id: id.optional(),
      client_id: id.optional(),
      project_id: id.optional(),
      assigned_to: id.optional(),
      reported_by: id.optional(),
      open: z.enum(['true', 'false']).optional(),
      mine: z.enum(['true', 'false']).optional(),
    }),
  },
};
