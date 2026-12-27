import test from 'node:test';
import assert from 'node:assert/strict';
import { metricAvailable, metricValue, interactionsOf, engagementRateOf, computeContentAnalytics } from '../src/v3/analytics.mjs';

test('negative and non-finite imported metrics are not treated as measured data', () => {
  const invalid = { platform: 'Instagram', views: -100, likes: -4, comments: 3, shares: 0, interactions: -1 };
  assert.equal(metricAvailable(invalid, 'views'), false);
  assert.equal(metricValue(invalid, 'likes'), null);
  assert.equal(interactionsOf(invalid), 3, 'fall back to valid reported components');
  assert.equal(engagementRateOf(invalid), null);
  assert.equal(metricAvailable({ views: Infinity }, 'views'), false);
  assert.equal(metricAvailable({ views: 'not-a-number' }, 'views'), false);
});

test('reported zero remains valid, but negative zero-denominator rates remain unavailable', () => {
  const record = { platform: 'TikTok', views: 0, likes: 0, comments: 0, shares: 0, saves: 0 };
  assert.equal(metricValue(record, 'views'), 0);
  assert.equal(interactionsOf(record), 0);
  assert.equal(engagementRateOf(record), null);
});

test('negative imported metrics do not inflate reported totals or rankings', () => {
  const summary = computeContentAnalytics([
    { id: 'valid', platform: 'Instagram', views: 100, likes: 10 },
    { id: 'invalid', platform: 'Instagram', views: -200, likes: -15 }
  ]).byPlatform.Instagram;
  assert.equal(summary.totals.views, 100);
  assert.equal(summary.totals.likes, 10);
  assert.equal(summary.availability.views, 1);
  assert.equal(summary.engagementRate.basedOn, 1);
});

test('whitespace-only source metrics are missing rather than measured zeros', () => {
  const record = { platform: 'Instagram', views: '   ', likes: '\t', comments: 2, interactions: '\n ' };
  assert.equal(metricAvailable(record, 'views'), false);
  assert.equal(metricValue(record, 'likes'), null);
  assert.equal(interactionsOf(record), 2, 'blank explicit interaction total falls back to reported components');
  assert.equal(engagementRateOf(record), null);
  assert.equal(metricValue({ views: ' 120 ' }, 'views'), 120, 'valid CSV numeric strings still work');
});

test('boolean flags are not interpreted as social metric counts', () => {
  assert.equal(metricAvailable({ views: true }, 'views'), false);
  assert.equal(metricValue({ likes: false }, 'likes'), null);
  assert.equal(interactionsOf({ interactions: true, likes: 4, comments: 1 }), 5);
  assert.equal(interactionsOf({ interactions: false, likes: 2 }), 2);
  assert.equal(engagementRateOf({ views: true, likes: 4 }), null);
});
