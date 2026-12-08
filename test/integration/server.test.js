import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from '../../scripts/serve.js';
import { once } from 'node:events';

test('server serves modules with MIME and security headers; refuses private paths and writes', async t => {
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }));
  const base = `http://127.0.0.1:${server.address().port}`;
  const module = await fetch(`${base}/src/github/client.js`);
  assert.equal(module.status, 200);
  assert.match(module.headers.get('content-type'), /javascript/);
  assert.match(module.headers.get('content-security-policy'), /api.github.com/);
  assert.equal(module.headers.get('x-content-type-options'), 'nosniff');
  for (const path of ['/.git/config', '/package.json', '/.env', '/src/..%5c..%5c.git/config', '/src/%2ehidden', '/test/integration/client.test.js']) {
    assert.equal((await fetch(base + path)).status, 404, path);
  }
  assert.equal((await fetch(`${base}/src/main.js`, { method: 'POST' })).status, 405);
});
