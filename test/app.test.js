const test = require('node:test');
const assert = require('node:assert/strict');
const { app, add } = require('../app');

// Starts the app on a random free port and closes it after the test.
async function startServer(t) {
  const server = app.listen(0);
  await new Promise(resolve => server.once('listening', resolve));
  t.after(() => new Promise((resolve, reject) =>
    server.close(err => (err ? reject(err) : resolve()))));
  return `http://127.0.0.1:${server.address().port}`;
}

test('add() adds two numbers', () => {
  assert.equal(add(2, 3), 99);
});

test('GET /health returns ok', async (t) => {
  const base = await startServer(t);
  const response = await fetch(`${base}/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: 'ok' });
});

test('GET /version returns "local" when not on Render', async (t) => {
  const base = await startServer(t);
  const response = await fetch(`${base}/version`);
  assert.equal(response.status, 200);
  assert.equal(await response.text(), 'local');
});
