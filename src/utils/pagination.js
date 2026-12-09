'use strict';

const { z } = require('zod');

const paginationQuery = {
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
};

function toPrisma({ page = 1, pageSize = 20 }) {
  return { skip: (page - 1) * pageSize, take: pageSize };
}

function envelope(items, total, { page = 1, pageSize = 20 }) {
  return {
    data: items,
    meta: { page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) },
  };
}

module.exports = { paginationQuery, toPrisma, envelope };
