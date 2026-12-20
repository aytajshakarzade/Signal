import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = name => readFileSync(new URL('../public/' + name, import.meta.url), 'utf8');
const html = read('index.html');
test('public pages defer dashboard resources in dependency order', () => {
  const modules = Array.from(html.matchAll(/data-workspace-script="\/assets\/([^?"]+)/g), m => m[1]);
  assert.deepEqual(modules.slice(0, 2), ['v3.js', 'v3-mimo.js']);
  assert.doesNotMatch(html, /<script[^>]+src="\/assets\/(?:v3|i18n)/);
  assert.match(html, /data-workspace-style="\/assets\/v3.css/);
  assert.doesNotMatch(read('assets/styles.css'), /@import.*fonts.googleapis/);
});

test('default language needs no dictionaries and the first switch loads them in order', () => {
  const scripts = [];
  const sources = [...html.matchAll(/data-language-script="([^"]+)"/g)].map(m => ({dataset:{languageScript:m[1]}}));
  const button = {
    dataset: {language: 'en'}, classList: {toggle() {}}, setAttribute() {},
    addEventListener(_, fn) {this.select = fn;}, removeEventListener() {}
  };
  const document = {
    querySelectorAll: selector => selector === '[data-language]' ? [button] : sources,
    head: {append: node => scripts.push(node)}, createElement: () => ({})
  };
  const window = {};
  runInNewContext(read('assets/languages.js'), {window, document, URLSearchParams, location:{search:''}, localStorage:{getItem: () => 'az'}});
  assert.equal(scripts.length, 0);
  button.select({currentTarget:button});
  assert.match(scripts[0].src, /i18n-v3\.js/);
  scripts[0].onload();
  assert.match(scripts[1].src, /i18n\.js/);
  let selected;
  window.SignalI18n = {getLanguage: () => 'az', setLanguage: lang => {selected = lang;}};
  scripts[1].onload();
  assert.equal(selected, 'en');
});
