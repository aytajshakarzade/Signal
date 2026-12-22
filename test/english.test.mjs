import test from 'node:test';
import assert from 'node:assert/strict';
import { renderPage } from '../src/seo.mjs';
import { englishPages } from '../src/english.mjs';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

test('English pages are linked, indexable and rendered without client scripts', () => {
  const home = renderPage('', '/en');
  for (const path of englishPages.keys()) {
    assert.ok(home.includes('href="' + path + '"'));
    const html = renderPage('', path);
    assert.match(html, /<html lang="en">/);
    assert.equal(html.match(/<h1>/g).length, 1);
    assert.ok(html.includes('href="https://signalstudio.social' + path + '"'));
    assert.doesNotMatch(html, /<script[^>]+src="\/assets\/app\.js/);
    if (path !== '/en') assert.match(html, /<form method="post" id="tool"/);
  }
});

test('Instagram calculator handles followers, reach, zero and missing optional counts', async () => {
  const source = readFileSync(new URL('../public/assets/tools.js', import.meta.url),'utf8');
  const form = {dataset:{mode:'rate'},querySelector:()=>({}),addEventListener(){}};
  const output = {append(node){this.nodes.push(node);},replaceChildren(){this.nodes=[];},focus(){}};
  const document = {getElementById:id=>id==='tool'?form:output,createElement:()=>({})};
  let base = 2000;
  class FormData { constructor(){return Object.entries({base, likes:80, comments:20, basis:base===1250?'Reach':'Followers'});} }
  runInNewContext(source, {document,FormData});
  for (const [size, value] of [[2000,'5.00%'],[1250,'8.00%'],[0,'Enter a positive audience size.']]) {
    base = size;
    await form.onsubmit({preventDefault(){}});
    assert.equal(output.nodes[0].textContent,value);
  }
});
