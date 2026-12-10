#!/usr/bin/env python3
"""Check public indexing signals and crawlable links. This does not query Google's index."""
import argparse
import concurrent.futures
import datetime
import json
from html.parser import HTMLParser
import urllib.error
import urllib.parse
import urllib.request
import urllib.robotparser
import xml.etree.ElementTree as ET


class Page(HTMLParser):
    def __init__(self, body):
        super().__init__(convert_charrefs=True)
        self.canonical, self.robots, self.links, self.next, self.resources = [], [], [], [], []
        self.h1 = 0
        self.feed(body)

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        if tag == 'h1':
            self.h1 += 1
        if tag == 'meta' and attrs.get('name', '').lower() in ('robots', 'googlebot'):
            self.robots.append(attrs.get('content', ''))
        if tag == 'link' and 'canonical' in attrs.get('rel', '').split():
            self.canonical.append(attrs.get('href', ''))
        if tag == 'a' and attrs.get('href'):
            self.links.append(attrs['href'])
            if 'next' in attrs.get('rel', '').split():
                self.next.append(attrs['href'])
        if tag == 'script' and attrs.get('src'):
            self.resources.append(attrs['src'])
        if tag == 'link' and 'stylesheet' in attrs.get('rel', '').split() and attrs.get('href'):
            self.resources.append(attrs['href'])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('origin', nargs='?', default='https://myconvertertool.com')
    parser.add_argument('--output', help='Save a JSON report')
    args = parser.parse_args()
    origin = args.origin.rstrip('/')
    errors, results, pages = [], [], {}

    def get(url):
        request = urllib.request.Request(url, headers={'User-Agent': 'MyConverterTool-Indexability-Audit/1.0'})
        with urllib.request.urlopen(request, timeout=30) as response:
            return response.status, response.url, response.headers, response.read().decode('utf-8')

    def check(url):
        try:
            status, final, headers, body = get(url)
            page = Page(body)
            failures = []
            if status != 200 or final != url:
                failures.append('URL must return 200 without redirecting')
            if 'text/html' not in headers.get('Content-Type', ''):
                failures.append('Expected HTML')
            if page.canonical != [url]:
                failures.append('Expected exactly one self-referencing canonical')
            directives = ','.join(page.robots + [headers.get('X-Robots-Tag', '')]).lower()
            if 'noindex' in directives or 'none' in directives.split(','):
                failures.append('Page blocks indexing')
            if page.h1 != 1:
                failures.append('Expected one H1 in initial HTML')
            return url, page, failures
        except Exception as error:
            return url, None, [str(error)]

    _, _, _, sitemap = get(origin + '/sitemap.xml')
    urls = [element.text for element in ET.fromstring(sitemap).iter('{http://www.sitemaps.org/schemas/sitemap/0.9}loc')]
    if not urls or len(urls) != len(set(urls)):
        errors.append('Sitemap is empty or contains duplicate URLs')
    if any(urllib.parse.urlsplit(url).netloc != urllib.parse.urlsplit(origin).netloc for url in urls):
        raise ValueError('Sitemap contains URLs outside the selected origin')
    _, _, _, robots_text = get(origin + '/robots.txt')
    robots = urllib.robotparser.RobotFileParser()
    robots.parse(robots_text.splitlines())

    def record(result):
        url, page, failures = result
        if not robots.can_fetch('Googlebot', url):
            failures.append('robots.txt blocks Googlebot')
        if page:
            pages[url] = page
        results.append({'url': url, 'issues': failures})
        errors.extend(url + ': ' + failure for failure in failures)

    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        for result in pool.map(check, urls):
            record(result)
    # Follow ordinary archive anchors, as a crawler without JavaScript would.
    pending = [origin + '/blog']
    visited = set()
    while pending:
        url = pending.pop(0)
        if url in visited:
            continue
        visited.add(url)
        if len(visited) > 1000:
            errors.append('Archive exceeds audit limit of 1000 pages')
            break
        if url not in pages:
            record(check(url))
        if url in pages:
            for href in pages[url].next:
                target = urllib.parse.urljoin(url, href)
                if urllib.parse.urlsplit(target).netloc == urllib.parse.urlsplit(origin).netloc:
                    pending.append(target)
    # Check reachability from the homepage, not merely whether a URL has any incoming link.
    reachable, pending = set(), [origin + '/']
    while pending:
        url = pending.pop()
        if url in reachable:
            continue
        reachable.add(url)
        if url in pages:
            pending.extend(urllib.parse.urldefrag(urllib.parse.urljoin(url, href))[0] for href in pages[url].links)
    for url in urls:
        if url not in reachable:
            errors.append(url + ': No crawlable path from the homepage through public pages')
    resources = {urllib.parse.urljoin(url, resource) for url, page in pages.items() for resource in page.resources}
    for url in sorted(resources):
        if urllib.parse.urlsplit(url).netloc != urllib.parse.urlsplit(origin).netloc:
            continue
        try:
            status, _, headers, _ = get(url)
            if status != 200 or 'text/html' in headers.get('Content-Type', ''):
                errors.append(url + ': Script or stylesheet unavailable')
            if not robots.can_fetch('Googlebot', url):
                errors.append(url + ': robots.txt blocks a rendering resource')
        except Exception as error:
            errors.append(url + ': ' + str(error))
    report = {'checkedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(), 'origin': origin,
              'sitemapUrls': len(urls), 'archivePages': len(visited), 'renderingResources': len(resources),
              'pages': results, 'issues': errors, 'passed': not errors}
    output = json.dumps(report, indent=2)
    if args.output:
        with open(args.output, 'w') as destination:
            destination.write(output + '\n')
    print(output)
    return 1 if errors else 0


if __name__ == '__main__':
    raise SystemExit(main())
