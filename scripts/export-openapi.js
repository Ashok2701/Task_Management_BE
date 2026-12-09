'use strict';

/* Writes docs/openapi.json from the live route table. Usage: npm run docs:export */
process.env.JWT_ACCESS_SECRET ||= 'x'.repeat(32);
process.env.JWT_REFRESH_SECRET ||= 'y'.repeat(32);
process.env.DATABASE_URL ||= 'postgresql://unused';
const fs = require('fs');
const path = require('path');
const { build } = require('../src/docs/openapi');

const out = path.join(__dirname, '..', 'docs', 'openapi.json');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, `${JSON.stringify(build(), null, 2)}\n`);
// eslint-disable-next-line no-console
console.log(`Wrote ${out}`);
