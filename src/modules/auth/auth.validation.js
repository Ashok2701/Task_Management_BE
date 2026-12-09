'use strict';

const { z } = require('../../middleware/validate');

const password = z
  .string()
  .min(10, 'Password must be at least 10 characters')
  .max(128)
  .regex(/[a-z]/, 'Password must contain a lowercase letter')
  .regex(/[A-Z]/, 'Password must contain an uppercase letter')
  .regex(/[0-9]/, 'Password must contain a digit');

module.exports = {
  password,
  login: { body: z.object({ email: z.email().toLowerCase(), password: z.string().min(1).max(128) }) },
  refresh: { body: z.object({ refreshToken: z.string().min(20).max(256) }) },
  logout: { body: z.object({ refreshToken: z.string().min(20).max(256).optional() }) },
  changePassword: {
    body: z
      .object({ currentPassword: z.string().min(1).max(128), newPassword: password })
      .refine((v) => v.currentPassword !== v.newPassword, {
        message: 'New password must differ from current password',
        path: ['newPassword'],
      }),
  },
};
