'use strict';

const { z } = require('zod');
const ApiError = require('../utils/ApiError');

/**
 * Validates request parts against zod schemas.
 * Parsed (coerced, stripped) values are exposed as req.valid.{body,query,params}
 * and req.body is replaced with the parsed body.
 *
 * Usage: validate({ body: schema, query: schema, params: schema })
 */
function validate(schemas) {
  const compiled = {};
  for (const [part, s] of Object.entries(schemas)) {
    compiled[part] = s instanceof z.ZodType ? s : z.object(s);
  }
  return (req, res, next) => {
    req.valid = req.valid || {};
    const issues = [];
    for (const [part, s] of Object.entries(compiled)) {
      const result = s.safeParse(req[part] ?? {});
      if (!result.success) {
        for (const i of result.error.issues) {
          issues.push({ location: part, path: i.path.join('.'), message: i.message, code: i.code });
        }
      } else {
        req.valid[part] = result.data;
      }
    }
    if (issues.length) return next(ApiError.validation(issues));
    if (req.valid.body) req.body = req.valid.body;
    return next();
  };
}

// Shared primitives
const id = z.uuid({ message: 'Must be a valid UUID' });
const idParam = { id };
const dateLike = z.coerce.date();
const optionalText = (max = 5000) => z.string().trim().max(max).optional();

module.exports = { validate, z, id, idParam, dateLike, optionalText };
