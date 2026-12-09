'use strict';

class ApiError extends Error {
  /**
   * @param {number} status HTTP status
   * @param {string} code   stable machine-readable error code
   * @param {string} message human-readable message
   * @param {object} [details] extra data (validation issues, duplicate candidates…)
   */
  constructor(status, code, message, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }

  static badRequest(message = 'Bad request', details) {
    return new ApiError(400, 'BAD_REQUEST', message, details);
  }
  static validation(details, message = 'Validation failed') {
    return new ApiError(422, 'VALIDATION_ERROR', message, details);
  }
  static unauthorized(message = 'Authentication required', code = 'UNAUTHORIZED') {
    return new ApiError(401, code, message);
  }
  static forbidden(message = 'You do not have permission to perform this action') {
    return new ApiError(403, 'FORBIDDEN', message);
  }
  static notFound(entity = 'Resource') {
    return new ApiError(404, 'NOT_FOUND', `${entity} not found`);
  }
  static conflict(message = 'Conflict', details, code = 'CONFLICT') {
    return new ApiError(409, code, message, details);
  }
}

module.exports = ApiError;
