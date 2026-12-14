'use strict';

process.env.NODE_ENV = 'test';
process.env.DOTENV_PATH = '/nonexistent/.env'; // ignore the developer .env
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/tema_nexus_test?schema=tema_nexus';
process.env.JWT_ACCESS_SECRET = 'test-access-secret-0123456789abcdef0123456789';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-0123456789abcdef0123456789';
process.env.BCRYPT_ROUNDS = '4';
process.env.JOBS_ENABLED = 'false';
process.env.UPLOAD_DIR = require('path').join(require('os').tmpdir(), 'tema-nexus-test-uploads');
process.env.WHATSAPP_VERIFY_TOKEN = 'wa-verify-token';
process.env.WHATSAPP_APP_SECRET = 'wa-app-secret';
process.env.INBOUND_EMAIL_SECRET = 'inbound-email-secret';
