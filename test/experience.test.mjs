import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { renderPage } from '../src/seo.mjs';

const file = path => new URL('../public/' + path, import.meta.url);
const index = readFileSync(file('index.html'), 'utf8');

test('both homepages have a static introduction, local 3D enhancement and a working demo target', () => {
  for(const [route,lang] of [['/', 'az'],['/en','en']]){
    const html = renderPage(index,route);
    assert.match(html, /class="ss-poster" src="\/assets\/mimo-0.webp"/);
    assert.match(html, /data-art="\/assets\/signal-3d.js\?v=/);
    assert.match(html, /id="demo"/);
    assert.ok(html.includes('https://signalstudio.social/assets/mimo-'+lang+'.jpg'));
    assert.equal((html.match(/<h1>/g)||[]).length,1);
    assert.ok(statSync(file('assets/mimo-'+lang+'.jpg')).size > 0);
  }
  for(const name of ['signal-3d.js','mimo-0.webp','mimo-1.webp','mimo-2.webp','experience.js','experience.css']){
    assert.ok(statSync(file('assets/'+name)).size>0,name);
  }
  for(const tab of ['perf','plan']) assert.ok(index.includes('data-lp-tab="'+tab+'"'));
});

test('standalone tools and blog do not initialize the WebGL tour', () => {
  for(const path of ['/blog','/en/blog','/en/ai-caption-generator']){
    assert.doesNotMatch(renderPage(index,path), /signal-3d\.js|experience\.js/);
  }
});
