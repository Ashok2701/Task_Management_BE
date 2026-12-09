'use strict';

/* Generates docs/API-ENDPOINTS.md (endpoint list) from the OpenAPI route table. */
process.env.JWT_ACCESS_SECRET ||= 'x'.repeat(32);
process.env.JWT_REFRESH_SECRET ||= 'y'.repeat(32);
process.env.DATABASE_URL ||= 'postgresql://unused';
const fs = require('fs');
const path = require('path');
const { routes } = require('../src/docs/openapi');

const byTag = new Map();
for (const [method, p, tag, summary, o] of routes) {
  if (!byTag.has(tag)) byTag.set(tag, []);
  byTag.get(tag).push({ method: method.toUpperCase(), p, summary, auth: o.auth === false ? 'Public*' : 'Bearer', perm: o.perm || '' });
}
let md = '# TEMA NEXUS – API endpoint list\n\nBase URL: `/api/v1`. Generated from `src/docs/openapi.js` (`npm run docs:export`).\n\n' +
  '`Bearer` = requires `Authorization: Bearer <accessToken>`. `Public*` = no JWT; webhooks are authenticated by HMAC signatures.\n\n';
for (const [tag, list] of byTag) {
  md += `## ${tag}\n\n| Method | Path | Description | Auth | Authorization rule |\n|---|---|---|---|---|\n`;
  for (const r of list) md += `| ${r.method} | \`${r.p}\` | ${r.summary} | ${r.auth} | ${r.perm.replace(/\|/g, '/')} |\n`;
  md += '\n';
}
const out = path.join(__dirname, '..', 'docs', 'API-ENDPOINTS.md');
fs.writeFileSync(out, md);
// eslint-disable-next-line no-console
console.log(`Wrote ${out}`);
