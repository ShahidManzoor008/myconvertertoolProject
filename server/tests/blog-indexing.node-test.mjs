import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';

// This suite owns a temporary database; it never reads production credentials.
let database, directory, app, Blog;
before(async () => {
  database = await MongoMemoryServer.create({ instance: { launchTimeout: 60000 } });
  await mongoose.connect(database.getUri());
  ({ default: Blog } = await import('../models/Blog.js'));
  const timestamp = new Date('2026-12-01T00:00:00Z');
  await Blog.insertMany(Array.from({ length: 22 }, (_, i) => ({ title: `Guide ${i}`, slug: `guide-${i}`, excerpt: 'A useful guide.', author: 'Test author', content: 'A useful paragraph.', status: i === 21 ? 'draft' : 'published', category: i % 2 ? 'PDF' : 'Developer', createdAt: timestamp })));
  directory = await mkdtemp(path.join(tmpdir(), 'mct-indexing-'));
  await writeFile(path.join(directory, 'index.html'), '<html><head><title>Home</title></head><body><!--route-content-->Home<!--/route-content--></body></html>');
  await writeFile(path.join(directory, '404.html'), '<h1>Page not found</h1>');
  process.env.NODE_ENV = 'test';
  process.env.LOG_LEVEL = 'fatal';
  process.env.FRONTEND_BUILD_DIR = directory;
  ({ default: app } = await import('../index.js'));
});
after(async () => {
  await mongoose.disconnect();
  await database?.stop();
  if (directory) await rm(directory, { recursive: true, force: true });
});
test('HTML archives match API pagination and link every published article without JavaScript', async () => {
  const slugs = new Set();
  for (let page = 1; page <= 3; page++) {
    const html = (await request(app).get(`/blog?page=${page}`).expect(200)).text;
    const api = (await request(app).get(`/api/blog/posts?page=${page}&limit=9`).expect(200)).body;
    const links = [...html.matchAll(/href="\/blog\/([^"]+)"/g)].map(match => match[1]);
    assert.deepEqual(links, api.posts.map(post => post.slug));
    assert.equal(links.length, page === 3 ? 3 : 9);
    links.forEach(slug => { assert.ok(!slugs.has(slug), 'No duplicate articles across pages'); slugs.add(slug); });
    assert.match(html, new RegExp(`rel="canonical" href="https://myconvertertool.com/blog${page === 1 ? '' : '\\?page=' + page}"`));
    assert.equal(html.includes('rel="next"'), page < 3);
    assert.equal(html.includes('rel="prev"'), page > 1);
  }
  assert.equal(slugs.size, 21);
  assert.ok(!slugs.has('guide-21'), 'Draft remains private');
});
test('filtered archives match the API and remain noindex; nonexistent archives return errors', async () => {
  const html = (await request(app).get('/blog?category=PDF&page=2').expect(200)).text;
  const api = (await request(app).get('/api/blog/posts?category=PDF&page=2&limit=9').expect(200)).body;
  assert.deepEqual([...html.matchAll(/href="\/blog\/([^"]+)"/g)].map(match => match[1]), api.posts.map(post => post.slug));
  assert.match(html, /name="robots" content="noindex, follow"/);
  assert.match(html, /href="\/blog\?category=PDF" rel="prev"/);
  for (const query of ['page=4', 'page=10000']) {
    const response = await request(app).get('/blog?' + query).expect(404);
    assert.match(response.headers['x-robots-tag'], /noindex/);
  }
  for (const query of ['page=-1', 'page=wat', 'page=1.5', 'page=10001']) await request(app).get('/blog?' + query).expect(400);
});
