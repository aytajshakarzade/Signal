import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const origin = 'https://signalstudio.social';
const key = '6820a3b5f384cc11e41958aeac20bb92';
const keyLocation = origin + '/' + key + '.txt';

// Ignore cache-busting asset hashes, which differ between production and source.
export const normalize = html => html.replace(/(\/assets\/[\w.-]+\.(?:js|css))\?v=[\w.-]+/g, '$1').trim();

export async function snapshot(root) {
  const read = file => readFileSync(join(root, 'public', file), 'utf8');
  const { pages, renderPage } = await import(pathToFileURL(join(root, 'src/seo.mjs')).href);
  const template = read('index.html');
  const result = new Map();
  for (const [, url] of read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)) {
    const parsed = new URL(url);
    if (url !== origin + parsed.pathname || !pages.has(parsed.pathname) || parsed.pathname.startsWith('/api/')) {
      throw new Error('Unexpected URL in sitemap');
    }
    const html = renderPage(template, parsed.pathname);
    if (!html.includes('rel="canonical" href="' + url + '"')) throw new Error('Canonical mismatch: ' + url);
    result.set(url, normalize(html));
  }
  if (!result.size || result.size !== pages.size) throw new Error('Incomplete sitemap');
  return result;
}

export function changes(before, after) {
  return [...new Set([...before.keys(), ...after.keys()])].filter(url => before.get(url) !== after.get(url));
}

async function request(url, options = {}) {
  return fetch(url, { redirect: 'error', signal: AbortSignal.timeout(20000), ...options });
}
export async function ready(urls, after, get = request) {
  const file = await get(keyLocation);
  if (file.status !== 200 || (await file.text()).trim() !== key) return false;
  for (const url of urls) {
    const res = await get(url);
    if (!after.has(url)) {
      if (![404, 410].includes(res.status)) return false;
    } else if (res.status !== 200 || normalize(await res.text()) !== after.get(url)) return false;
  }
  return true;
}

async function main(arg) {
  if (!arg || process.env.GITHUB_ACTIONS !== 'true' || process.env.GITHUB_REF !== 'refs/heads/main') {
    throw new Error('Run via the IndexNow workflow on main');
  }
  const before = arg === '--initial' ? new Map() : await snapshot(resolve(arg));
  const after = await snapshot(process.cwd());
  const urlList = changes(before, after);
  if (!urlList.length) return console.log('No public page changes.');
  console.log('Changed URLs:', urlList);
  const deadline = Date.now() + 20 * 60000;
  while (true) {
    try {
      if (await ready(urlList, after)) break;
    } catch (err) { console.log('Deployment check:', err.message); }
    if (Date.now() > deadline) throw new Error('Deployment not verified. No submission made.');
    console.log('Waiting for the public key and live pages…');
    await delay(20000);
  }
  const response = await request('https://api.indexnow.org/indexnow', {
    method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: new URL(origin).host, key, keyLocation, urlList })
  });
  console.log('IndexNow HTTP', response.status, 'URLs:', urlList.length);
  if (![200, 202].includes(response.status)) throw new Error('IndexNow rejected the batch');
  if (response.status === 202) console.log('Key validation pending.');
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main(process.argv[2]);
