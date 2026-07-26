const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createApp } = require('../src/index');

let server;
let db;
let baseUrl;
let tempDir;

async function request(pathname, options = {}, cookie = '') {
  const headers = { ...(options.headers || {}) };
  if (cookie) headers.cookie = cookie;
  const response = await fetch(`${baseUrl}${pathname}`, { ...options, headers });
  const body = await response.json();
  return { response, body, cookie: response.headers.getSetCookie?.()[0]?.split(';')[0] || '' };
}

async function signup(company, email, password = 'StrongPassword123') {
  return request('/api/auth/signup', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      company_name: company,
      name: `${company} Owner`,
      email,
      password,
      agent_type: 'maintenance',
    }),
  });
}

test.before(async () => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'propulse-test-'));
  process.env.DATABASE_PATH = path.join(tempDir, 'test.db');
  process.env.NODE_ENV = 'test';
  process.env.ADMIN_EMAILS = '';
  const created = await createApp();
  db = created.db;
  await new Promise((resolve) => {
    server = created.app.listen(0, '127.0.0.1', resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await db.close();
  fs.rmSync(tempDir, { recursive: true, force: true });
});

test('protected routes reject anonymous requests', async () => {
  const { response } = await request('/api/properties');
  assert.equal(response.status, 401);
});

test('signup validates strong passwords and rejects duplicate email', async () => {
  const weak = await signup('Weak Co', 'weak@example.com', 'short');
  assert.equal(weak.response.status, 400);

  const first = await signup('Alpha Co', 'owner@alpha.test');
  assert.equal(first.response.status, 200);
  assert.match(first.cookie, /^propulse_session=/);

  const duplicate = await signup('Duplicate Co', 'OWNER@ALPHA.TEST');
  assert.equal(duplicate.response.status, 409);
});

test('authenticated companies cannot read or write each other records', async () => {
  const alphaLogin = await request('/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'owner@alpha.test', password: 'StrongPassword123' }),
  });
  const beta = await signup('Beta Co', 'owner@beta.test');

  const alphaCreate = await request('/api/properties', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name: 'Alpha Property', company_id: 999999 }),
  }, alphaLogin.cookie);
  assert.equal(alphaCreate.response.status, 200);

  const betaCreate = await request('/api/properties', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name: 'Beta Property', company_id: 1 }),
  }, beta.cookie);
  assert.equal(betaCreate.response.status, 200);

  const alphaProperties = await request('/api/properties?company_id=999999', {}, alphaLogin.cookie);
  assert.deepEqual(alphaProperties.body.map((property) => property.name), ['Alpha Property']);

  const betaProperties = await request('/api/properties?company_id=1', {}, beta.cookie);
  assert.deepEqual(betaProperties.body.map((property) => property.name), ['Beta Property']);
});

test('company owners cannot access platform admin routes', async () => {
  const login = await request('/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'owner@alpha.test', password: 'StrongPassword123' }),
  });
  const { response } = await request('/api/admin/pilots', {}, login.cookie);
  assert.equal(response.status, 403);
});

test('unsafe integrations, outbound email, and public portals fail closed', async () => {
  const login = await request('/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'owner@alpha.test', password: 'StrongPassword123' }),
  });

  const outbound = await request('/api/outbound/send', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ to: 'tenant@example.test', subject: 'Test', body: 'Test' }),
  }, login.cookie);
  assert.equal(outbound.response.status, 503);

  const integration = await request('/api/appfolio/sync', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({}),
  }, login.cookie);
  assert.equal(integration.response.status, 503);

  const portal = await request('/api/public/pilots/1');
  assert.equal(portal.response.status, 503);
});
