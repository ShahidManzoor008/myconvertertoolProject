import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const temporaryRoot = await mkdtemp(path.join(tmpdir(), 'mct-frontend-'));
const buildRoot = path.join(temporaryRoot, '.deployment', 'dist');
const missingPage = '<!doctype html><title>Not found</title><h1>404</h1>';
const aboutPage = '<!doctype html><title>About</title><h1>About</h1>';
await mkdir(path.join(buildRoot, 'about'), { recursive: true });
await Promise.all([
  writeFile(path.join(buildRoot, 'index.html'), '<!doctype html><title>Home</title>'),
  writeFile(path.join(buildRoot, '404.html'), missingPage),
  writeFile(path.join(buildRoot, 'about', 'index.html'), aboutPage),
  writeFile(path.join(buildRoot, 'routes-manifest.json'), JSON.stringify([{ path: '/about' }])),
  writeFile(path.join(buildRoot, '.private'), 'private fixture'),
]);

// Exercise production middleware without starting a database or scheduler.
process.env.NODE_ENV = 'production';
process.env.JEST_WORKER_ID = 'frontend-serving-regression';
process.env.FRONTEND_BUILD_DIR = buildRoot;
const { default: app } = await import('../index.js');

test('frontend files work beneath a hidden deployment directory', async context => {
  context.after(() => rm(temporaryRoot, { recursive: true, force: true }));
  const server = await new Promise(resolve => {
    const instance = app.listen(0, '127.0.0.1', () => resolve(instance));
  });
  context.after(() => { server.closeAllConnections(); server.close(); });
  const base = `http://127.0.0.1:${server.address().port}`;
  for (const method of ['GET', 'HEAD']) {
    const response = await fetch(base + '/healthcheck-missing-page', { method });
    assert.equal(response.status, 404);
    assert.match(response.headers.get('content-type'), /text\/html/);
    assert.match(response.headers.get('x-robots-tag'), /noindex/);
    assert.equal(await response.text(), method === 'GET' ? missingPage : '');
  }
  const page = await fetch(base + '/about');
  assert.equal(page.status, 200);
  assert.equal(await page.text(), aboutPage);
  const api = await fetch(base + '/api/healthcheck-missing');
  assert.equal(api.status, 404);
  assert.equal((await api.json()).status, 'fail');
  const hiddenFile = await fetch(base + '/.private');
  assert.equal(hiddenFile.status, 404);
  assert.equal(await hiddenFile.text(), missingPage);
});
