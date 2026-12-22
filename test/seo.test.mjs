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
    assert.equal(html.match(/<h1\b/gi)?.length, 1, path);
    const title = html.match(/<title>(.*?)<\/title>/)[1].replaceAll('&amp;', '&');
    assert.ok(title.trim() && title.length <= 60, path + ' — ' + title);
    titles.add(title);
  }
  assert.equal(titles.size, pages.size);
});

test('public features, steps and caption checker have a visible route heading',()=>{
  for (const [path,id] of [['/predictor','predictor'],['/features','features'],['/how-it-works','how']]){
    const html=renderPage(read('index.html'),path);
    const section=html.split('id="'+id+'"')[1].split('</section>')[0];
    assert.match(section,/<h1[ >]/);
  }
  for (const lang of ['/','/en']){
    const html=renderPage(read('index.html'),lang);
    for (const slug of ['privacy', 'terms']) {
      const link = (lang === '/' ? '' : lang) + '/' + slug;
      assert.ok(html.includes('href="' + link + '"'), link);
    }
    assert.equal(html.match(/id="pricing"/g).length,1);
    assert.equal(html.match(/id="faq"/g).length,1);
    assert.equal(html.match(/data-offer="(go|pro)"/g).length,2);
    if(lang==='/') assert.doesNotMatch(html,/<script[^>]+src="[^"]*\/app\.js/);
  }
});
