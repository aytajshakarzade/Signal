import test from 'node:test';
import assert from 'node:assert/strict';
import { metricSnapshot, reportBounds } from '../src/v3/report-snapshot.mjs';

test('snapshots separate a small dashboard summary from report pages and CSV exports', () => {
  const records = Array.from({ length: 75 }, (_, i) => ({
    id: String(i), platform: 'Instagram', views: 100, interactions: i,
    publishedAt: new Date(Date.UTC(2025, 11, 29, 10, i)).toISOString()
  }));
  records.push({ id: 'tt', platform: 'TikTok', views: 100, interactions: 10, publishedAt: '2026-01-02T08:00:00Z' });
  const now = Date.parse('2026-01-03T12:00:00Z');
  const summary = metricSnapshot(records);
  assert.equal(summary.count, 76);
  assert.equal(summary.items.length, 0);
  assert.equal(summary.views, 7600);
  const first = metricSnapshot(records, { period: 'month', withRows: true, now });
  const second = metricSnapshot(records, { period: 'month', withRows: true, now, page: 2 });
  assert.equal(first.items.length, first.pageSize);
  assert.equal(second.items.length, first.count - first.pageSize);
  assert.equal(new Set([...first.items, ...second.items].map(item => item.id)).size, 76);
  assert.deepEqual(first.buckets.map(bucket => bucket.key), ['2025-12-29', '2026-01-02']);
  const csv = metricSnapshot(records, { period: 'month', platform: 'Instagram', exportRows: true, now });
  assert.equal(csv.items.length, 75);
  assert.equal(csv.items.find(item => item.id === '0').interactions, 0);
  assert.equal(csv.best.id, '74');
});

test('explicit date filters keep report and CSV on the same UTC day boundary', () => {
  const now = Date.parse('2026-02-01T12:00:00Z');
  const { from, to } = reportBounds('week', now, '2026-01-29', '2026-01-29');
  assert.equal(new Date(from).toISOString(), '2026-01-29T00:00:00.000Z');
  assert.equal(new Date(to).toISOString(), '2026-01-29T23:59:59.999Z');
  const records = [
    { id: 'inside', platform: 'Instagram', views: 100, likes: 4, publishedAt: new Date(to).toISOString() },
    { id: 'outside', platform: 'Instagram', views: 100, likes: 3, publishedAt: new Date(to + 1).toISOString() }
  ];
  const report = metricSnapshot(records, { period: 'week', fromDate: '2026-01-29', toDate: '2026-01-29', exportRows: true, now });
  assert.deepEqual(report.items.map(item => item.id), ['inside']);
  assert.equal(report.interactions, 4);
});
