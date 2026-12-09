'use strict';

const SwaggerParser = require('@apidevtools/swagger-parser');
const { app, request, resetDb, seedOrg, as, clearTokens, prisma } = require('./helpers');
const { build, routes } = require('../src/docs/openapi');

let org;
beforeAll(async () => {
  await resetDb();
  clearTokens();
  org = await seedOrg();
});
afterAll(() => prisma.$disconnect());

describe('API documentation', () => {
  test('OpenAPI document is valid', async () => {
    const spec = build();
    await expect(SwaggerParser.validate(JSON.parse(JSON.stringify(spec)))).resolves.toBeDefined();
  });

  test('spec and Swagger UI are served', async () => {
    const json = await request(app).get('/api/docs/openapi.json');
    expect(json.status).toBe(200);
    expect(json.body.openapi).toBe('3.1.0');
    const ui = await request(app).get('/api/docs/').redirects(1);
    expect(ui.status).toBe(200);
    expect(ui.text).toMatch(/swagger-ui/i);
  });

  test('every documented operation is routed (no ROUTE_NOT_FOUND)', async () => {
    const fakeId = '00000000-0000-4000-8000-000000000000';
    const missing = [];
    for (const [method, path] of routes) {
      const url = `/api/v1${path.replace('{entityType}', 'TASK').replace('{key}', 'intake.taskScoreThreshold').replace(/\{\w+\}/g, fakeId)}`;
      const res = await as(org.users.admin).with(method === 'delete' ? 'delete' : method, url, (r) => r.send({}));
      if (res.body?.error?.code === 'ROUTE_NOT_FOUND') missing.push(`${method.toUpperCase()} ${path}`);
    }
    expect(missing).toEqual([]);
  });
});
