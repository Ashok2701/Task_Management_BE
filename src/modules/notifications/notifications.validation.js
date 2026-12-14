'use strict';

const { z, id } = require('../../middleware/validate');
const { paginationQuery } = require('../../utils/pagination');
const { zEnum } = require('../../utils/enums');
const { EVENTS } = require('../../services/notifications/notification.service');

module.exports = {
  list: { query: z.object({ ...paginationQuery, status: zEnum('notification_status').optional() }) },
  ids: { body: z.object({ ids: z.array(id).min(1).max(500) }) },
  preference: {
    params: z.object({ eventKey: z.enum(Object.values(EVENTS)) }),
    body: z
      .object({ in_app_enabled: z.boolean().optional(), email_enabled: z.boolean().optional(), whatsapp_enabled: z.boolean().optional() })
      .refine((v) => Object.keys(v).length > 0, 'At least one channel is required'),
  },
};
