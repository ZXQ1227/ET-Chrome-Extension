const test = require('node:test');
const assert = require('node:assert/strict');
const client = require('../sayden-client.js');

function jsonRes(data, status = 200) {
  return { status, ok: status >= 200 && status < 300, json: () => Promise.resolve(data) };
}

test('validateEndpoint enforces loopback hosts, valid ports, and non-empty token', () => {
  assert.equal(client.validateEndpoint({ host: 'evil.com', port: 47821, token: 'abc' }).code, 'invalid_config');
  assert.equal(client.validateEndpoint({ host: '127.0.0.1', port: 80, token: 'abc' }).code, 'invalid_config');
  assert.equal(client.validateEndpoint({ host: '127.0.0.1', port: 47821, token: '' }).code, 'missing_token');
  assert.deepEqual(client.validateEndpoint({ host: '127.0.0.1', port: 47821, token: 'tok_123' }), {
    ok: true,
    baseUrl: 'http://127.0.0.1:47821',
    token: 'tok_123'
  });
});

test('checkHealth sends Bearer token and validates Sayden response', async () => {
  let seenUrl = '';
  let seenAuth = '';
  const res = await client.checkHealth({ host: '127.0.0.1', port: 47821, token: 'secret_tok' }, (url, opts) => {
    seenUrl = url;
    seenAuth = opts.headers.Authorization;
    return Promise.resolve(jsonRes({ ok: true, app: 'sayden', version: '0.0.1', protocolVersion: 1 }));
  });
  assert.equal(seenUrl, 'http://127.0.0.1:47821/api/v1/health');
  assert.equal(seenAuth, 'Bearer secret_tok');
  assert.deepEqual(res, { ok: true, app: 'sayden', version: '0.0.1', protocolVersion: 1 });
});

test('checkHealth maps 401 to auth, refused fetch to offline, and AbortError to timeout', async () => {
  const cfg = { host: '127.0.0.1', port: 47821, token: 'bad' };
  assert.deepEqual(await client.checkHealth(cfg, () => Promise.resolve(jsonRes({}, 401))), { ok: false, code: 'auth' });
  assert.deepEqual(await client.checkHealth(cfg, () => Promise.reject(new Error('ECONNREFUSED'))), { ok: false, code: 'offline' });
  assert.deepEqual(await client.checkHealth(cfg, () => {
    const err = new Error('aborted');
    err.name = 'AbortError';
    return Promise.reject(err);
  }), { ok: false, code: 'timeout' });
});

test('syncBatch posts schemaVersion 1 payload and returns per-item results', async () => {
  let method = '';
  let body = null;
  const payload = {
    schemaVersion: 1,
    sourceApp: 'et-chrome-extension',
    batchId: 'b1',
    items: [{ etId: 'note_1', sourceText: 'hello' }]
  };
  const res = await client.syncBatch({ host: '127.0.0.1', port: 47821, token: 'tok' }, payload, (_url, opts) => {
    method = opts.method;
    body = JSON.parse(opts.body);
    return Promise.resolve(jsonRes({
      ok: true,
      batchId: 'b1',
      results: [{ etId: 'note_1', status: 'created', saydenId: 'sd_1' }]
    }));
  });
  assert.equal(method, 'POST');
  assert.equal(body.batchId, 'b1');
  assert.equal(res.ok, true);
  assert.equal(res.results[0].saydenId, 'sd_1');
});
