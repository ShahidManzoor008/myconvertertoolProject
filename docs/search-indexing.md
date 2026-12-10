# Search indexing checks

The December 10, 2026 live audit found 35 sitemap URLs returning HTTP 200 with
self-referencing canonical URLs, indexable robots directives and initial HTML
content. These signals establish eligibility, not Google's indexing decision.
Search Console's exclusion reasons, last crawl and Google-selected canonical
are still required to explain why its report shows only three indexed pages.

## Discovery changes

- Tool cards link their headings directly to each tool's canonical route, while
  preserving links that open a particular mode. Previously, the QR generator and
  code formatter were linked mainly through query-string variants.
- The blog has ordinary previous/next archive links instead of a button that
  required JavaScript interaction to reveal older articles.
- `/blog?page=2` and subsequent archives return their own initial HTML, use
  self-referencing canonicals and appear in the dynamic sitemap. The HTML route
  and JSON API share publication filters and deterministic pagination ordering.
- Search and category results match their API results and carry `noindex, follow`.
  Invalid page numbers return 400; nonexistent archives return 404 with noindex.
- Draft and archived posts remain excluded from public listings and the sitemap.

## Verification

Run the read-only live audit:

```sh
python3 scripts/check-indexability.py --output /tmp/indexability.json
```

The audit checks every sitemap page, follows the blog archive links, checks
reachability from the homepage, and verifies robots rules, HTTP responses,
canonicals, initial headings and same-origin scripts/stylesheets. It does not
query Google's index or authenticate as a real Googlebot request.

Focused regression checks:

```sh
node --test server/tests/seo.node-test.mjs server/tests/frontend-serving.node-test.mjs server/tests/blog-indexing.node-test.mjs
npm test --workspace client -- src/pages/Home.test.jsx src/pages/Blog.test.jsx src/utils/SEO.test.jsx --testTimeout=30000
npm run lint --workspace client
npm run build --workspace client
node scripts/check-prerender.mjs
```

The archive integration suite uses its own temporary MongoDB instance and never
reads production database credentials. On hosts with a small tmpfs, set TMPDIR
to a private directory on a disk with room for MongoDB's temporary files. An
installed binary can be selected with MONGOMS_SYSTEM_BINARY.

## Search Console follow-up

Confirm the domain property's sitemap submission is successful. Inspect a few
important tool URLs and an older article, run the live URL test, and request
indexing after verifying the rendered content. Record the exclusion reason,
last crawl date, declared canonical and Google-selected canonical. Repeatedly
submitting unchanged URLs does not speed up crawling. A successful live test or
sitemap submission cannot guarantee indexing or rankings.
