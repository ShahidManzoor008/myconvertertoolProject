import test from 'node:test';
import assert from 'node:assert/strict';
import { renderArticleHtml, renderPageHtml, renderBlogListingHtml, makeSitemap } from '../utils/pageSeo.js';
const template='<!doctype html><html><head><title>Home</title><meta data-rh="true" name="description" content="Old"><script data-rh="true" type="application/ld+json">{"old":true}</script></head><body><main><!--route-content-->Home<!--/route-content--></main></body></html>';
test('article HTML replaces homepage metadata and sanitizes untrusted content', async () => {
  const html=await renderArticleHtml(template,{title:'Guide </title><script>alert(1)</script>',slug:'safe-guide',excerpt:'A useful guide & reference.',author:'Author',createdAt:'2026-11-01',updatedAt:'2026-11-06',coverImage:'javascript:alert(1)',content:'<h1>Subheading</h1><p>Content</p><img src="x" onerror="alert(1)"><script>bad()</script>'});
  assert.equal((html.match(/<title\b/g)||[]).length,1);
  assert.equal((html.match(/name="description"/g)||[]).length,1);
  assert.equal((html.match(/<h1\b/g)||[]).length,1);
  assert.ok(html.includes('>Subheading</h2>'));
  assert.ok(!html.includes('onerror=')); assert.ok(!html.includes('<script>alert'));
  assert.ok(html.includes('https://myconvertertool.com/blog/safe-guide'));
  const schema=JSON.parse(html.match(/type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.equal(schema['@type'],'Article');assert.equal(schema.image,'https://myconvertertool.com/assets/og-default.png');
});
test('protected page HTML carries noindex without stale homepage content', async () => {
  const html=renderPageHtml(template,{title:'Sign in',description:'Account',pathname:'/login',robots:'noindex, follow',content:'<h1>Sign in</h1>'});
  assert.ok(html.includes('content="noindex, follow"'));assert.ok(!html.includes('>Home<'));
});
test('sitemap includes canonical public routes and new article modification dates', () => {
  const xml=makeSitemap([{path:'/'},{path:'/tools'}],[{slug:'new-guide',updatedAt:'2026-11-06T00:00:00Z'}]);
  assert.ok(xml.includes('/blog/new-guide</loc><lastmod>2026-11-06</lastmod>'));
  assert.ok(!xml.includes('/login'));
});

test('blog archives have crawlable next/previous links and a distinct canonical', () => {
  const posts = [{ title: 'Older guide', slug: 'older-guide', excerpt: 'Helpful instructions.' }];
  const first = renderBlogListingHtml(template, posts, { hasNextPage: true });
  assert.match(first, /href="\/blog\?page=2" rel="next"/);
  const second = renderBlogListingHtml(template, posts, { page: 2, hasNextPage: true });
  assert.match(second, /rel="canonical" href="https:\/\/myconvertertool.com\/blog\?page=2"/);
  assert.match(second, /href="\/blog" rel="prev"/);
  assert.match(second, /href="\/blog\?page=3" rel="next"/);
  assert.match(second, /href="\/blog\/older-guide"/);
  const last = renderBlogListingHtml(template, posts, { page: 3 });
  assert.doesNotMatch(last, /rel="next"/);
  const filtered = renderBlogListingHtml(template, posts, { page: 2, search: '<script>&', category: 'PDF', hasNextPage: true });
  assert.match(filtered, /content="noindex, follow"/);
  assert.match(filtered, /search=%3Cscript%3E%26&amp;category=PDF&amp;page=3/);
});

test('sitemap includes archive pages so older articles remain discoverable', () => {
  const xml = makeSitemap([{ path: '/blog' }], Array.from({ length: 19 }, (_, i) => ({ slug: `guide-${i}` })));
  assert.match(xml, /<loc>https:\/\/myconvertertool.com\/blog\?page=2<\/loc>/);
  assert.match(xml, /<loc>https:\/\/myconvertertool.com\/blog\?page=3<\/loc>/);
  assert.doesNotMatch(xml, /page=4/);
});
