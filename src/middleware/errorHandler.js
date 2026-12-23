'use strict';

const { Prisma } = require('@prisma/client');
const multer = require('multer');
const ApiError = require('../utils/ApiError');
const logger = require('../config/logger');
const config = require('../config');

function notFound(req, res, next) {
  next(new ApiError(404, 'ROUTE_NOT_FOUND', `Route ${req.method} ${req.originalUrl} not found`));
}

function translate(err) {
  if (err instanceof ApiError) return err;

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    switch (err.code) {
      case 'P2002':
        return ApiError.conflict(
          `A record with this ${[].concat(err.meta?.target || 'value').join(', ')} already exists`,
          { fields: err.meta?.target },
          'UNIQUE_CONSTRAINT'
        );
      case 'P2025':
        return ApiError.notFound('Record');
      case 'P2003':
        return ApiError.badRequest('Referenced record does not exist', { field: err.meta?.field_name });
      case 'P2004':
        return new ApiError(400, 'CHECK_CONSTRAINT', 'The data violates a database rule', { constraint: err.meta?.database_error });
      case 'P2010':
        if (err.meta?.code === '23514') return new ApiError(400, 'CHECK_CONSTRAINT', 'The data violates a database rule');
        return new ApiError(500, 'DATABASE_ERROR', 'A database error occurred');
      default:
        return new ApiError(500, 'DATABASE_ERROR', 'A database error occurred');
    }
  }
  if (err instanceof Prisma.PrismaClientUnknownRequestError && /violates check constraint "([^"]+)"/.test(err.message)) {
    const constraint = err.message.match(/violates check constraint "([^"]+)"/)[1];
    return new ApiError(400, 'CHECK_CONSTRAINT', `The data violates database rule ${constraint}`, { constraint });
  }
  if (err instanceof Prisma.PrismaClientValidationError) {
    return ApiError.badRequest('Invalid data supplied');
  }
  if (err instanceof multer.MulterError) {
    const msg = err.code === 'LIMIT_FILE_SIZE' ? 'File too large' : err.message;
    return new ApiError(err.code === 'LIMIT_FILE_SIZE' ? 413 : 400, 'UPLOAD_ERROR', msg);
  }
  if (err.type === 'entity.parse.failed') return ApiError.badRequest('Malformed JSON body');
  if (err.type === 'entity.too.large') return new ApiError(413, 'PAYLOAD_TOO_LARGE', 'Request body too large');
  if (err.message === 'CORS_NOT_ALLOWED') return ApiError.forbidden('Origin not allowed');

  // client errors raised by Express itself, such as a badly encoded address or an unknown charset
  if (err.status >= 400 && err.status < 500) return new ApiError(err.status, 'BAD_REQUEST', 'The request could not be read');

  return new ApiError(500, 'INTERNAL_ERROR', 'An unexpected error occurred');
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const apiErr = translate(err);
  if (apiErr.status >= 500) {
    logger.error('Unhandled error', { requestId: req.id, err: err.message, stack: err.stack });
  }
  const body = {
    error: {
      code: apiErr.code,
      message: apiErr.message,
      ...(apiErr.details !== undefined ? { details: apiErr.details } : {}),
      requestId: req.id,
    },
  };
  if (!config.isProd && apiErr.status >= 500) body.error.debug = err.message;
  res.status(apiErr.status).json(body);
}

module.exports = { notFound, errorHandler };
