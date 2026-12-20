import test from 'node:test';
import assert from 'node:assert/strict';
import { snapshot, changes, normalize, ready } from '../scripts/indexnow.mjs';

test('IndexNow detects additions, updates and removals without asset-only noise', async () => {
  const map = await snapshot(process.cwd());
  assert.deepEqual(changes(map, map), []);
  const [a,b] = [...map.keys()];
  const next = new Map(map);
  next.delete(a);
  next.set(b,'updated');
  next.set('new','new');
  assert.deepEqual(changes(map,next),[a,b,'new']);
  assert.equal(normalize('/assets/app.js?v=abc-12'), '/assets/app.js');
});
test('IndexNow waits for correct ownership, deployed content and real deletions', async () => {
  const map = await snapshot(process.cwd());
  const [url] = map.keys();
  const get = async u => new Response(map.get(u) ?? u.split('/').pop().slice(0,-4));
  assert.equal(await ready([url],map,get),true);
  assert.equal(await ready([url],map,async()=>new Response('wrong')),false);
  assert.equal(await ready([url],new Map([[url,'new']]),get),false);
  assert.equal(await ready([url],new Map(),get),false);
  assert.equal(await ready([url],new Map(),async u=>u===url?new Response('',{status:410}):get(u)),true);
});
