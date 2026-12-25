'use strict';

const fs = require('fs');
const path = require('path');

// The backend folder (where package.json is). IIS/iisnode starts the API from src/, so the
// current folder is not reliable: .env and relative paths are looked up here.
const ROOT = path.resolve(__dirname, '../..');
const envFile =
  process.env.DOTENV_PATH ||
  [path.resolve(process.cwd(), '.env'), path.join(ROOT, '.env')].find((f) => fs.existsSync(f)) ||
  path.join(ROOT, '.env');
require('dotenv').config({ path: envFile, quiet: true });
const { z } = require('zod');

const bool = (def) =>
  z
    .enum(['true', 'false', '1', '0'])
    .optional()
    .transform((v) => (v === undefined ? def : v === 'true' || v === '1'));

// A TCP port, or the named pipe (\\.\pipe\…) or socket path that a host such as iisnode passes in PORT
const isPipe = (v) => typeof v === 'string' && /^(\\\\[.?]\\pipe\\|\/)./i.test(v);
const port = z.string().default('4000').transform((v, ctx) => {
  if (isPipe(v)) return v;
  const n = Number(v);
  if (/^\d+$/.test(v) && n > 0 && n < 65536) return n;
  ctx.addIssue({ code: 'custom', message: 'must be a port number (1-65535) or a named pipe' });
  return z.NEVER;
});

/** Express "trust proxy": false, a number of proxies, or a list of addresses/subnets. */
function trustProxy(value, listenOn) {
  if (value === 'true') return 1;
  if (/^\d+$/.test(value)) return Number(value) || false;
  // on a named pipe every request comes through the web server on this machine
  if (value === 'false') return isPipe(listenOn) ? 1 : false;
  return value;
}

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: port,
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),

  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 chars'),
  JWT_REFRESH_SECRET: z.string().min(32, 'JWT_REFRESH_SECRET must be at least 32 chars'),
  JWT_ACCESS_TTL: z.string().default('15m'),
  JWT_REFRESH_TTL_DAYS: z.coerce.number().int().positive().default(7),
  JWT_ISSUER: z.string().default('tema-nexus'),
  JWT_AUDIENCE: z.string().default('tema-nexus-web'),
  BCRYPT_ROUNDS: z.coerce.number().int().min(4).max(15).default(12),
  LOGIN_MAX_FAILED: z.coerce.number().int().positive().default(5),
  LOGIN_LOCK_MINUTES: z.coerce.number().int().positive().default(15),

  // Public address of this API, e.g. https://tmsemx3.tema-systems.com:8012 (shown as the server in Swagger)
  PUBLIC_URL: z.string().url().optional().or(z.literal('')),

  // Business time zone: decides which day "today" is for work dates, submissions and reminders
  APP_TIMEZONE: z.string().default('UTC').refine((tz) => {
    try {
      new Intl.DateTimeFormat('en', { timeZone: tz });
      return true;
    } catch {
      return false;
    }
  }, 'Unknown time zone, use a name such as Asia/Kolkata'),

  CORS_ORIGINS: z.string().default('http://localhost:3000,http://localhost:5173'),
  TRUST_PROXY: z.string().default('false'),

  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(15 * 60 * 1000),
  USER_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(2000), // per signed-in employee
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(500), // per address, requests without a valid sign-in
  AUTH_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(20), // failed sign-ins and password changes per account and address
  AUTH_ADDRESS_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(300), // the same per address, all accounts together
  REFRESH_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(1000), // failed session renewals per address

  UPLOAD_DIR: z.string().default('./uploads'),
  UPLOAD_MAX_BYTES: z.coerce.number().int().positive().default(10 * 1024 * 1024),
  UPLOAD_ALLOWED_MIME: z
    .string()
    .default(
      'application/pdf,image/png,image/jpeg,image/gif,text/plain,text/csv,' +
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document,' +
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,' +
        'application/vnd.openxmlformats-officedocument.presentationml.presentation,' +
        'application/zip'
    ),

  // Notifications / integrations (all optional, disabled by default)
  EMAIL_ENABLED: bool(false),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  EMAIL_FROM: z.string().default('TEMA NEXUS <no-reply@tema-systems.com>'),

  WHATSAPP_ENABLED: bool(false),
  WHATSAPP_API_URL: z.string().default('https://graph.facebook.com/v21.0'),
  WHATSAPP_PHONE_NUMBER_ID: z.string().optional(),
  WHATSAPP_ACCESS_TOKEN: z.string().optional(),
  WHATSAPP_VERIFY_TOKEN: z.string().optional(),
  WHATSAPP_APP_SECRET: z.string().optional(),

  INBOUND_EMAIL_SECRET: z.string().optional(),

  JOBS_ENABLED: bool(true),
  OVERDUE_CHECK_INTERVAL_MS: z.coerce.number().int().positive().default(15 * 60 * 1000),
  OVERDUE_RENOTIFY_HOURS: z.coerce.number().int().positive().default(24),

  DOCS_ENABLED: bool(true),
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'debug']).default('info'),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  const issues = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
  // eslint-disable-next-line no-console
  console.error(`Invalid environment configuration:\n${issues}\nSettings file: ${envFile} (${fs.existsSync(envFile) ? 'found' : 'NOT FOUND'})`);
  process.exit(1);
}

const env = parsed.data;

if (!/[?&]schema=tema_nexus\b/.test(env.DATABASE_URL)) {
  // eslint-disable-next-line no-console
  console.warn('WARNING: DATABASE_URL should end with ?schema=tema_nexus so queries target the tema_nexus schema.');
}

module.exports = {
  env: env.NODE_ENV,
  isProd: env.NODE_ENV === 'production',
  isTest: env.NODE_ENV === 'test',
  port: env.PORT,
  publicUrl: (env.PUBLIC_URL || '').replace(/\/+$/, ''),
  databaseUrl: env.DATABASE_URL,
  timezone: env.APP_TIMEZONE,
  jwt: {
    accessSecret: env.JWT_ACCESS_SECRET,
    refreshSecret: env.JWT_REFRESH_SECRET,
    accessTtl: env.JWT_ACCESS_TTL,
    refreshTtlDays: env.JWT_REFRESH_TTL_DAYS,
    issuer: env.JWT_ISSUER,
    audience: env.JWT_AUDIENCE,
  },
  bcryptRounds: env.BCRYPT_ROUNDS,
  login: { maxFailed: env.LOGIN_MAX_FAILED, lockMinutes: env.LOGIN_LOCK_MINUTES },
  corsOrigins: env.CORS_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean),
  trustProxy: trustProxy(env.TRUST_PROXY, env.PORT),
  rateLimit: {
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    userMax: env.USER_RATE_LIMIT_MAX,
    max: env.RATE_LIMIT_MAX,
    authMax: env.AUTH_RATE_LIMIT_MAX,
    authAddressMax: env.AUTH_ADDRESS_RATE_LIMIT_MAX,
    refreshMax: env.REFRESH_RATE_LIMIT_MAX,
  },
  upload: {
    dir: path.resolve(ROOT, env.UPLOAD_DIR),
    maxBytes: env.UPLOAD_MAX_BYTES,
    allowedMime: env.UPLOAD_ALLOWED_MIME.split(',').map((s) => s.trim()),
  },
  email: {
    enabled: env.EMAIL_ENABLED,
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    user: env.SMTP_USER,
    pass: env.SMTP_PASS,
    from: env.EMAIL_FROM,
    inboundSecret: env.INBOUND_EMAIL_SECRET,
  },
  whatsapp: {
    enabled: env.WHATSAPP_ENABLED,
    apiUrl: env.WHATSAPP_API_URL,
    phoneNumberId: env.WHATSAPP_PHONE_NUMBER_ID,
    accessToken: env.WHATSAPP_ACCESS_TOKEN,
    verifyToken: env.WHATSAPP_VERIFY_TOKEN,
    appSecret: env.WHATSAPP_APP_SECRET,
  },
  jobs: {
    enabled: env.JOBS_ENABLED,
    overdueIntervalMs: env.OVERDUE_CHECK_INTERVAL_MS,
    overdueRenotifyHours: env.OVERDUE_RENOTIFY_HOURS,
  },
  logLevel: env.LOG_LEVEL,
  docsEnabled: env.DOCS_ENABLED,
};
