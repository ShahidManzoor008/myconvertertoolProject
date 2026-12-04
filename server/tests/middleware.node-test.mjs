import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { setupMiddleware } from '../middleware/index.js';
import { errorHandler } from '../utils/errorHandler.js';

test('production rate limits API requests while allowing assets, fonts, and approved origins', async context => {
  process.env.NODE_ENV = 'production';
  const app = express();
  setupMiddleware(app, ['https://myconvertertool.com']);
  app.get('/asset', (_req, res) => res.send('asset'));
  app.get('/api/check', (_req, res) => res.json({ ok: true }));
  app.use(errorHandler);
  const server = await new Promise(resolve => { const instance = app.listen(0, '127.0.0.1', () => resolve(instance)); });
  context.after(() => { server.closeAllConnections(); server.close(); });
  const base = `http://127.0.0.1:${server.address().port}`;
  for (let i = 0; i < 35; i++) {
    const response = await fetch(base + '/asset');
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-security-policy'), /fonts.googleapis.com/);
    assert.equal(response.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
    assert.match(response.headers.get('content-security-policy'), /fonts.gstatic.com/);
    assert.match(response.headers.get('content-security-policy'), /https:\/\/accounts.google.com\/gsi\/style/);
    await response.text();
  }
  for (let i = 0; i < 30; i++) {
    const response = await fetch(base + '/api/check', { headers: { Origin: 'https://myconvertertool.com' } });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('access-control-allow-origin'), 'https://myconvertertool.com');
    await response.text();
  }
  const limited = await fetch(base + '/api/check');
  assert.equal(limited.status, 429); await limited.text();
  const rejected = await fetch(base + '/asset', { headers: { Origin: 'https://untrusted.example' } });
  assert.equal(rejected.status, 403); await rejected.text();
});

test('public auth configuration does not consume credential attempt limits', async context => {
  process.env.NODE_ENV = 'production';
  const app = express();
  setupMiddleware(app, []);
  app.get('/api/auth/config', (_req, res) => res.json({ googleClientId: 'public-client-id' }));
  app.post('/api/auth/login', (_req, res) => res.json({ ok: true }));
  const server = await new Promise(resolve => { const instance = app.listen(0, '127.0.0.1', () => resolve(instance)); });
  context.after(() => { server.closeAllConnections(); server.close(); });
  const base = `http://127.0.0.1:${server.address().port}`;
  for (let i = 0; i < 7; i++) {
    const response = await fetch(base + '/api/auth/config');
    assert.equal(response.status, 200); await response.text();
  }
  for (let i = 0; i < 5; i++) {
    const response = await fetch(base + '/api/auth/login', { method: 'POST' });
    assert.equal(response.status, 200); await response.text();
  }
  const limited = await fetch(base + '/api/auth/login', { method: 'POST' });
  assert.equal(limited.status, 429); await limited.text();
});

test('public rendering reads have a separate bounded budget and do not weaken login or write limits', async context => {
  process.env.NODE_ENV = 'production';
  const app = express();
  setupMiddleware(app, []);
  app.get('/api/blog/posts', (_req, res) => res.json({ posts: [] }));
  app.get('/api/blog/images/card.webp', (_req, res) => res.send('image'));
  app.get('/api/auth/verify', (_req, res) => res.sendStatus(401));
  app.post('/api/blog/posts', (_req, res) => res.sendStatus(201));
  app.post('/api/auth/login', (_req, res) => res.sendStatus(401));
  const server = await new Promise(resolve => { const instance = app.listen(0, '127.0.0.1', () => resolve(instance)); });
  context.after(() => { server.closeAllConnections(); server.close(); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const request = async (path, status, options) => {
    const response = await fetch(base + path, options);
    assert.equal(response.status, status, path);
    await response.text();
  };
  for (let i = 0; i < 40; i++) {
    await request('/api/blog/posts', 200);
    await request('/api/blog/images/card.webp', 200);
    await request('/api/auth/verify', 401);
  }
  for (let i = 0; i < 5; i++) await request('/api/auth/login', 401, { method: 'POST' });
  await request('/api/auth/login', 429, { method: 'POST' });
  // Login requests still consume the global write budget, including rejected attempts.
  for (let i = 0; i < 24; i++) await request('/api/blog/posts', 201, { method: 'POST' });
  await request('/api/blog/posts', 429, { method: 'POST', headers: { 'User-Agent': 'Googlebot' } });
  // Exhaust the separate read allowance; it is not an unlimited crawler bypass.
  for (let i = 0; i < 180; i++) await request('/api/blog/posts', 200);
  await request('/api/blog/posts', 429);
});
