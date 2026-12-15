import { interactionsOf, metricValue } from './analytics.mjs';

const REPORT_DAYS = { week: 7, month: 30, year: 365 };
const DAY = 86400000;

export function reportPeriod(value) {
  return typeof value === 'string' && Object.hasOwn(REPORT_DAYS, value) ? value : 'week';
}

function calendarDay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const time = Date.parse(value);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value ? time : null;
}

export function reportBounds(period, now = Date.now(), fromDate = '', toDate = '') {
  const start = calendarDay(fromDate), end = calendarDay(toDate);
  const to = end === null ? now : Math.min(now, end + DAY - 1);
  return { from: start ?? to - REPORT_DAYS[reportPeriod(period)] * DAY, to };
}

export function metricSnapshot(records, { period, platform = '', fromDate = '', toDate = '', page = 1, withRows = false, exportRows = false, now = Date.now() } = {}) {
  const pageSize = 50;
  const range = period ? reportBounds(period, now, fromDate, toDate) : null;
  const platforms = new Map();
  const buckets = new Map();
  const rows = [];
  let count = 0, views = 0, interactions = 0, best = null, bestRate = -Infinity;
  for (const record of records) {
    if (platform && platform !== record.platform) continue;
    const published = range ? Date.parse(record.publishedAt || record.date) : null;
    if (range && (!Number.isFinite(published) || published < range.from || published > range.to)) continue;
    const name = record.platform || 'Other';
    const totals = platforms.get(name) || { platform: name, views: 0, interactions: 0 };
    const recordViews = metricValue(record, 'views') ?? 0;
    const recordInteractions = interactionsOf(record) ?? 0;
    totals.views += recordViews;
    totals.interactions += recordInteractions;
    platforms.set(name, totals);
    count++;
    views += recordViews;
    interactions += recordInteractions;
    if (!range) continue;
    const day = new Date(published).toISOString().slice(0, period === 'year' ? 7 : 10);
    buckets.set(day, (buckets.get(day) || 0) + recordViews);
    const item = {
      id: record.id, publishedAt: new Date(published).toISOString(), platform: name, title: record.title,
      views: recordViews, interactions: recordInteractions,
      likes: metricValue(record, 'likes'), comments: metricValue(record, 'comments'),
      shares: metricValue(record, 'shares'), saves: metricValue(record, 'saves')
    };
    const rate = recordViews > 0 ? recordInteractions / recordViews : -Infinity;
    if (best === null || rate > bestRate) { best = item; bestRate = rate; }
    if (withRows || exportRows) rows.push(item);
  }
  if (withRows || exportRows) rows.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || String(a.id).localeCompare(String(b.id)));
  const currentPage = Math.max(1, Math.min(Math.ceil(count / pageSize), Number.isSafeInteger(page) ? page : 1));
  return { count, views, interactions, best, platforms: [...platforms.values()],
    buckets: [...buckets].sort(([a], [b]) => a.localeCompare(b)).map(([key, value]) => ({ key, views: value })),
    page: currentPage, pageSize, items: exportRows ? rows : rows.slice((currentPage - 1) * pageSize, currentPage * pageSize) };
}
