'use strict';

const config = require('./index');

const LEVELS = { error: 0, warn: 1, info: 2, debug: 3 };
const threshold = LEVELS[config.logLevel] ?? 2;

function log(level, message, meta) {
  if (LEVELS[level] > threshold) return;
  if (config.isTest && level !== 'error') return;
  const entry = { ts: new Date().toISOString(), level, message, ...(meta || {}) };
  const line = JSON.stringify(entry);
  // eslint-disable-next-line no-console
  (level === 'error' ? console.error : console.log)(line);
}

module.exports = {
  error: (m, meta) => log('error', m, meta),
  warn: (m, meta) => log('warn', m, meta),
  info: (m, meta) => log('info', m, meta),
  debug: (m, meta) => log('debug', m, meta),
};
