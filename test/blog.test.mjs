import test from 'node:test';
import assert from 'node:assert/strict';
import { pages, renderPage } from '../src/seo.mjs';
import { blog } from '../src/blog.mjs';

test('blog translations, links, article schema and downloads', () => {
  for (const [path,p] of blog) {
    const html = renderPage('',path);
    for (const code of ['az','en','ru']) {
      const alt = blog.get(p.routes[code]);
      assert.equal(alt.lang,code);
      assert.equal(alt.routes[p.lang],path);
      assert.ok(html.includes('hreflang="'+code+'" href="https://signalstudio.social'+p.routes[code]+'"'));
    }
    assert.equal(html.match(/<h1>/g)?.length,1);
    for (const [,link] of html.matchAll(/href="(\/[^"]*)"/g)) {
      if (!link.startsWith('/assets/')) assert.ok(pages.has(link.split('#')[0]),link);
    }
    if (p.list) {
      for (const item of p.list) assert.ok(html.includes('href="'+item.path+'"'));
    } else {
      const data = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
      assert.equal(data['@graph'].find(n=>n['@type']==='BlogPosting').headline,p.title);
      if (!p.index) {
        const csv = decodeURIComponent(html.match(/charset=utf-8,([^"]+)/)[1]);
        assert.equal(csv.split('\r\n').length,8);
      }
    }
  }
});
