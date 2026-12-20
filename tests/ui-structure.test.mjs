// Signal Studio 3.1 — static UI structure checks. These run without a browser
// and guard the 3.1 UX contract: one Mimo entry point, one conversation DOM,
// preserved DOM IDs, translation table integrity and the CSS cleanup.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const html = await read('public/index.html');
const appJs = await read('public/assets/app.js');
const mimoJs = await read('public/assets/v3-mimo.js');
const shared = await read('public/assets/shared.css');
const v3css = shared + '\n' + await read('public/assets/v3.css');
const styles = await read('public/assets/styles.css');

test('Mimo has exactly one entry point and one conversation DOM', () => {
  assert.doesNotMatch(html, /side-link-mimo/);
  assert.doesNotMatch(html, /class="side-link[^"]*"[^>]*data-view="assistant"/);
  assert.equal((html.match(/id="assistant-messages"/g) || []).length, 1);
  assert.equal((html.match(/id="assistant-form"/g) || []).length, 1);
  for (const id of ['mimo-core', 'mimo-page-slot', 'mimo-history-btn', 'mimo-new-btn', 'mimo-expand-btn', 'mimo-minimize-btn', 'mimo-close-btn', 'mimo-history', 'mimo-context-bar', 'assistant-mic', 'assistant-send', 'mimo-guided-start']) {
    assert.match(html, new RegExp(`id="${id}"`), `missing #${id}`);
  }
  // The floating widget only renders the launcher + an empty panel; the core is moved in by v3-mimo.js.
  assert.match(appJs, /id="signal-chat-launcher"/);
  assert.match(appJs, /id="signal-chat-panel"/);
  assert.doesNotMatch(appJs, /id="signal-chat-messages"|id="signal-chat-form"/);
  for (const fn of ['open', 'close', 'toggle', 'minimize', 'expand', 'collapse', 'newChat', 'openHistory']) assert.match(mimoJs, new RegExp(`\\b${fn}\\b`));
  assert.match(mimoJs, /window\.SignalMimo\s*=/);
  assert.match(mimoJs, /visualViewport/, 'mobile panel must follow the visual viewport (keyboard-safe)');
});

test('navigation is grouped into Workspace and Management', () => {
  const groups = html.match(/<nav class="side-section[^"]*"[^>]*aria-label="([^"]+)"/g) || [];
  assert.ok(groups.some(g => g.includes('İş sahəsi')));
  assert.ok(groups.some(g => g.includes('İdarəetmə')));
  for (const view of ['overview', 'lab', 'calendar', 'trends', 'connections', 'reports', 'workspace', 'settings', 'billing']) assert.match(html, new RegExp(`data-view="${view}"`));
  assert.match(html, /id="sidebar-backdrop"/);
  assert.match(appJs, /function setMobileNav/);
});

test('every DOM id referenced by the scripts exists in the page or is created by a script', async () => {
  const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]));
  const scripts = (await Promise.all(['app.js', 'v3.js', 'v3-mimo.js', 'v3-insights.js', 'interactions.js'].map(f => read(`public/assets/${f}`)))).join('\n');
  const created = new Set([...scripts.matchAll(/\bid\s*[:=]\s*['"`]([\w-]+)/g), ...scripts.matchAll(/id="([\w-]+)"/g)].map(m => m[1]));
  const refs = new Set([...scripts.matchAll(/\$\(['"]#([\w-]+)/g), ...scripts.matchAll(/getElementById\(['"]([\w-]+)/g)].map(m => m[1]));
  const missing = [...refs].filter(id => !ids.has(id) && !created.has(id));
  assert.deepEqual(missing, []);
});

test('translation table rows are well-formed', async () => {
  const src = await read('public/assets/i18n-v3.js');
  const sandbox = { window: {} }; vm.runInNewContext(src, sandbox);
  const rows = sandbox.window.SignalI18nExtra;
  assert.ok(Array.isArray(rows) && rows.length > 400);
  for (const row of rows) {
    assert.equal(row.length, 3, JSON.stringify(row));
    for (const cell of row) assert.ok(typeof cell === 'string' && cell.trim().length > 0, JSON.stringify(row));
  }
  const keys = new Map(rows.map(r => [r[0], r]));
  for (const phrase of ['Datadan strategiyaya', 'Mimo ilə sənə uyğun kontent yarat.', 'Strategiya yarat', 'Referansdan kontent yarat', 'Videolarından yeni kontent yarat', 'Yeni söhbət', 'Əvvəlki söhbətlər', 'Genişləndir', 'Kiçilt', 'Bağla']) {
    assert.ok(keys.has(phrase), `missing translation: ${phrase}`);
  }
});

test('CSS: token layer, no label-pill root cause, minimal !important in the component layer', () => {
  for (const token of ['--s-1', '--s-4', '--s-7', '--r-md', '--fs-base', '--shadow-2', '--z-mimo', '--side-w', '--touch']) assert.match(shared, new RegExp(`${token}:`));
  assert.ok((v3css.match(/!important/g) || []).length <= 5, 'v3.css should win by specificity, not !important');
  assert.doesNotMatch(styles, /\.side-link\s*>\s*span\b/);
  assert.doesNotMatch(styles, /\.side-link span\b/);
  // The grid column and the fixed sidebar width come from one token, so they cannot drift apart.
  assert.doesNotMatch(styles, /\.workspace-view\s*\{[^}]*grid-template-columns:\s*\d+px minmax/);
  assert.match(v3css, /prefers-reduced-motion/);
  assert.match(v3css, /safe-area-inset-bottom/);
});

test('4.0: user data is never phrase-translated', async () => {
  const { readFile } = await import('node:fs/promises');
  const app = await readFile(new URL('../public/assets/app.js', import.meta.url), 'utf8');
  const i18n = await readFile(new URL('../public/assets/i18n.js', import.meta.url), 'utf8');
  // Regression: makeElement() translates its text, so "5 sual" in a plan title became "5 Question".
  assert.match(app, /function dataElement\(/);
  for (const site of ["dataElement('b', '', item.title)", "dataElement('p', 'agenda-caption', item.caption)", "dataElement('h3', '', item.title)", "dataElement('p', '', text)"]) assert.ok(app.includes(site), site);
  assert.doesNotMatch(app, /makeElement\('b', '', item\.title\)/);
  assert.match(i18n, /protectedSelector = '[^']*\.agenda-caption/);
  assert.match(i18n, /protectedSelector = '[^']*\.client-list li > b/);
});
