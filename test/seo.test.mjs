import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pages, renderPage } from '../src/seo.mjs';

const read = file => readFileSync(new URL('../public/' + file, import.meta.url), 'utf8');
test('sitemap and metadata cover all public routes exactly once', () => {
  const origin = 'https://signalstudio.social';
  const urls = [...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);
  assert.deepEqual(urls.sort(), [...pages.keys()].map(path => origin + path).sort());
  assert.ok(read('robots.txt').includes('Sitemap: ' + origin + '/sitemap.xml'));
  const titles = new Set();
  for (const path of pages.keys()) {
    const html = renderPage(read('index.html'), path);
    assert.ok(html.includes('rel="canonical" href="' + origin + path + '"'));
    assert.ok(html.includes('property="og:url" content="' + origin + path + '"'));
    const graph = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1])['@graph'];
    assert.equal(graph.find(node => node['@type'] === 'WebPage').url, origin + path);
    titles.add(html.match(/<title>(.*?)<\/title>/)[1]);
  }
  assert.equal(titles.size, pages.size);
});
