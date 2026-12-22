import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../public/assets/measurement.js', import.meta.url), 'utf8');
function visit(search = '', saved = null, origin = 'https://signalstudio.social') {
  const tags = [];
  function button(value) {
    return { value, addEventListener(_, handler) { this.click = handler; } };
  }
  const yes = button('yes'), no = button('no');
  const panel = { querySelector: () => ({}), querySelectorAll: () => [yes, no] };
  const document = {
    documentElement: { lang: 'az' }, head: { append: node => tags.push(node.src) },
    referrer: 'https://example.com/private?id=123',
    getElementById: () => panel, createElement: () => ({}),
    querySelector: () => ({ href: origin + '/', content: 'Signal Studio' }),
    querySelectorAll: () => []
  };
  const window = { addEventListener() {} };
  const localStorage = { getItem: () => saved, setItem: (_, value) => { saved = value; } };
  runInNewContext(source, { window, document, location: { origin, search, hash: '' }, URL, URLSearchParams, localStorage });
  return { window, tags, yes, no, panel };
}

test('GA4 requires consent, limits event data and honors withdrawal', () => {
  const { window, tags, yes, no } = visit('?utm_source=test');
  no.click();
  assert.equal(tags.length, 0);
  yes.click();
  assert.deepEqual(tags, ['https://www.googletagmanager.com/gtag/js?id=G-Z8L7GVKBZ8']);
  const config = window.dataLayer[2][2];
  assert.equal(config.page_location, 'https://signalstudio.social/');
  assert.equal(config.page_referrer, 'https://example.com/');
  for (const event of ['sign_up', 'login', 'mimo_use', 'review_helpful', 'mimo_unhelpful', 'private']) window.signalMeasure(event);
  no.click();
  window.signalMeasure('login');
  assert.deepEqual(Array.from(window.dataLayer).filter(a => a[0] === 'event').map(a => a[1]), ['sign_up', 'login', 'mimo_use', 'review_helpful', 'mimo_unhelpful']);
  assert.ok(window['ga-disable-G-Z8L7GVKBZ8']);
  yes.click();
  assert.equal(tags.length, 1);
});

test('GA4 skips sensitive links and development environments', () => {
  assert.equal(visit('', 'yes').tags.length, 1);
  assert.equal(visit('', 'no').tags.length, 0);
  for (const query of ['?reset=x', '?session_id=123', '?verifyRecovery=x', '?ref=x']) {
    assert.equal(visit(query, 'yes').tags.length, 0);
  }
  assert.equal(visit('', 'yes', 'http://localhost:3000').tags.length, 0);
});
