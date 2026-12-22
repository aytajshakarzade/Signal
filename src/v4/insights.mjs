// Signal Studio 4.0 — deterministic insight layer.
// Everything here is computed from the user's own synced/imported records, so
// it costs no AI tokens and can be cached by a data fingerprint. Each result
// carries its source, date range and a data-sufficiency level; when the data is
// too thin the result says so instead of presenting a generic tip as a
// personalised statistic.
import { local, titleOf, metricLine, groupName, baselineLine } from './evidence.mjs';
import { createHash } from 'node:crypto';
import { computeContentAnalytics, medianOf, metricValue, engagementRateOf, formatOf, classifyCategory, classifyHook, captionOf } from '../v3/analytics.mjs';

const DAY = 86400000;
const r2 = v => (v === null || v === undefined || !Number.isFinite(v) ? null : Math.round(v * 100) / 100);
const ts = iso => { const t = Date.parse(iso || ''); return Number.isFinite(t) ? t : null; };

export function sufficiency(n) {
  if (n >= 30) return { level: 'high', sample: n };
  if (n >= 10) return { level: 'medium', sample: n };
  if (n >= 3) return { level: 'low', sample: n };
  return { level: 'insufficient', sample: n };
}

export function dateRangeOf(items) {
  const dates = items.map(i => i.publishedAt).filter(d => ts(d) !== null).sort();
  return dates.length ? { from: dates[0], to: dates.at(-1) } : null;
}

// Changes whenever the inputs that drive recommendations change (new sync,
// new import, edited calendar), so caches are invalidated exactly then.
export function fingerprint({ items = [], connections = [], calendar = [], extra = '' }) {
  const h = createHash('sha256');
  h.update('evidence-v2');
  for (const i of items) h.update(JSON.stringify([i.id, i.updatedAt, i.createdAt, i.platform, i.publishedAt, i.timeKnown,
    i.title, i.source, i.profileTarget, i.metricAvailability, i.views, i.interactions, i.likes, i.comments, i.shares,
    i.saves, i.format, i.details?.type, i.details?.durationSeconds, i.details?.caption, i.details?.hashtags, i.details?.transcript]));
  for (const c of connections) h.update(JSON.stringify([c.id, c.name, c.status, c.lastSyncAt, c.lastSyncStatus]));
  for (const c of calendar) h.update(JSON.stringify([c.id, c.title, c.platform, c.status, c.scheduledAt]));
  h.update(extra);
  return h.digest('hex').slice(0, 24);
}

function stats(list) {
  const er = list.map(engagementRateOf).filter(v => v !== null);
  const views = list.map(i => metricValue(i, 'views')).filter(v => v !== null);
  return { posts: list.length, medianEngagementRate: r2(medianOf(er)), totalViews: views.length ? views.reduce((a, b) => a + b, 0) : null, viewsAvailable: views.length, erAvailable: er.length };
}
const pctChange = (a, b) => (a === null || b === null || !b ? null : r2(((a - b) / Math.abs(b)) * 100));

// Current period vs the one before it, per platform. Metrics are never summed
// across platforms because their definitions differ.
export function periodComparison(items, { period = 'week', at = Date.now(), from } = {}) {
  const defaultSpan = (period === 'year' ? 365 : period === 'month' ? 30 : 7) * DAY;
  const curFrom = Number.isFinite(from) ? from : at - defaultSpan;
  const prevFrom = curFrom - Math.max(0, at - curFrom);
  const byPlatform = Object.create(null);
  for (const i of items) { const t = ts(i.publishedAt); if (t === null || t < prevFrom || t > at) continue; (byPlatform[i.platform || 'Other'] ||= { current: [], previous: [] })[t >= curFrom ? 'current' : 'previous'].push(i); }
  const platforms = Object.keys(byPlatform).sort();
  return {
    period, current: { from: new Date(curFrom).toISOString(), to: new Date(at).toISOString() }, previous: { from: new Date(prevFrom).toISOString(), to: new Date(curFrom).toISOString() },
    platforms: platforms.map(p => {
      const cur = stats(byPlatform[p].current), prev = stats(byPlatform[p].previous);
      return { platform: p, current: cur, previous: prev, change: { posts: cur.posts - prev.posts, medianEngagementRate: pctChange(cur.medianEngagementRate, prev.medianEngagementRate), totalViews: pctChange(cur.totalViews, prev.totalViews) }, sufficiency: sufficiency(cur.posts + prev.posts) };
    })
  };
}

// Weekly series per platform (posts + median ER) for the trend chart.
export function weeklySeries(items, { weeks = 12, at = Date.now() } = {}) {
  const start = at - weeks * 7 * DAY;
  const out = Object.create(null);
  for (const i of items) {
    const t = ts(i.publishedAt); if (t === null || t < start || t > at) continue;
    const w = Math.min(weeks - 1, Math.floor((t - start) / (7 * DAY)));
    const p = i.platform || 'Other';
    (out[p] ||= Array.from({ length: weeks }, (_, k) => ({ weekStart: new Date(start + k * 7 * DAY).toISOString().slice(0, 10), items: [] })))[w].items.push(i);
  }
  return Object.fromEntries(Object.entries(out).map(([p, buckets]) => [p, buckets.map(b => ({ weekStart: b.weekStart, posts: b.items.length, medianEngagementRate: r2(medianOf(b.items.map(engagementRateOf).filter(v => v !== null))) }))]));
}

export function postingFrequency(items, { weeks = 8, at = Date.now() } = {}) {
  const from = at - weeks * 7 * DAY;
  const out = Object.create(null);
  for (const i of items) { const t = ts(i.publishedAt); if (t === null || t < from || t > at) continue; out[i.platform || 'Other'] = (out[i.platform || 'Other'] || 0) + 1; }
  return Object.fromEntries(Object.entries(out).map(([p, n]) => [p, { posts: n, perWeek: r2(n / weeks), weeks }]));
}

// Follower growth from account snapshots taken after each sync. Only shown
// when the platform returned a follower count at least twice.
export function followerGrowth(snapshots, { days = 30, at = Date.now() } = {}) {
  const from = at - days * DAY;
  const byConn = {};
  for (const s of snapshots) { if (s.followers === null || s.followers === undefined) continue; const t = ts(s.capturedAt); if (t === null || t > at) continue; (byConn[s.connectionId] ||= []).push(s); }
  return Object.entries(byConn).map(([connectionId, list]) => {
    list.sort((a, b) => a.capturedAt.localeCompare(b.capturedAt));
    const inWindow = list.filter(s => ts(s.capturedAt) >= from);
    const first = inWindow[0] || null, last = list.at(-1);
    return { connectionId, platform: last.platform, current: last.followers, change: first && first !== last ? last.followers - first.followers : null, since: first?.capturedAt || null, points: inWindow.map(s => ({ at: s.capturedAt, followers: s.followers })) };
  });
}

function bestGroup(groups, { minCount = 2 } = {}) {
  return groups.filter(g => g.erCount >= minCount && g.medianEngagementRate !== null && !['other', 'unknown', 'none'].includes(g.key))
    .sort((a, b) => b.medianEngagementRate - a.medianEngagementRate)[0] || null;
}
function worstGroup(groups, baseline, { minCount = 3 } = {}) {
  if (!baseline) return null;
  return groups.filter(g => g.erCount >= minCount && g.medianEngagementRate !== null && g.medianEngagementRate <= baseline * 0.8 && !['other', 'unknown', 'none'].includes(g.key))
    .sort((a, b) => a.medianEngagementRate - b.medianEngagementRate)[0] || null;
}
const WEEKDAY_ORDER = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

// The data basis for "Next best content": which platform, format, topic, hook,
// duration and posting window performed best, plus the examples behind it.
export function recommendationBasis(items) {
  const analytics = computeContentAnalytics(items);
  const candidates = Object.entries(analytics.byPlatform).map(([platform, p]) => ({ platform, p }))
    .sort((a, b) => (b.p.sampleSize >= 3 && b.p.top.length > 0) - (a.p.sampleSize >= 3 && a.p.top.length > 0) ||
      (b.p.sampleSize >= 3) - (a.p.sampleSize >= 3) ||
      b.p.engagementRate.basedOn - a.p.engagementRate.basedOn || b.p.sampleSize - a.p.sampleSize);
  const pick = candidates[0];
  if (!pick) return { status: 'insufficient', sufficiency: sufficiency(0), analytics: null };
  const p = pick.p;
  const format = bestGroup(p.formats), category = bestGroup(p.categories), hook = bestGroup(p.hooks), duration = bestGroup(p.durations);
  // One observed time bucket is not a comparison against alternative slots.
  const window = groups => groups.filter(g => g.erCount >= 2).length > 1 ? bestGroup(groups) : null;
  const weekday = window(p.weekdays), hour = window(p.hours);
  const weak = worstGroup(p.formats, p.engagementRate.median) || worstGroup(p.categories, p.engagementRate.median);
  const examples = p.top.slice(0, 3).map(t => ({ id: t.id, title: t.title, url: t.url, engagementRate: t.engagementRate, views: t.views, interactions: t.interactions, format: t.format, hook: t.hookType, publishedAt: t.publishedAt }));
  return {
    status: p.sampleSize >= 3 && p.top.length ? 'ok' : 'insufficient',
    platform: pick.platform, sampleSize: p.sampleSize, sufficiency: sufficiency(p.sampleSize), dateRange: p.dateRange,
    baseline: { medianEngagementRate: p.engagementRate.median, erCount: p.engagementRate.basedOn, medianViews: p.medianViews },
    best: { format, category, hook, duration, weekday, hour },
    weak, traits: p.traits.slice(0, 3), gaps: p.gaps.slice(0, 3), examples,
    otherPlatforms: candidates.slice(1).map(c => ({ platform: c.platform, sampleSize: c.p.sampleSize, medianEngagementRate: c.p.engagementRate.median })),
    notes: p.notes, analytics
  };
}

// Answers to the eight questions of the automatic first analysis.
export function initialAnalysis(items) {
  const basis = recommendationBasis(items);
  if (basis.status !== 'ok') return { status: 'insufficient', sufficiency: basis.sufficiency, answers: [] };
  const p = basis.analytics.byPlatform[basis.platform];
  const label = g => g?.erCount ? `${g.key} (${g.erCount}, median ER ${g.medianEngagementRate}%)` : null;
  const example = t => `${t.title} — ${t.engagementRate !== null ? `ER ${t.engagementRate}%` : `${t.interactions} qarşılıqlı əlaqə`}`;
  const answers = [
    ['top_content', p.top.slice(0, 3).map(example)],
    ['topics', p.categories.slice(0, 3).map(label)],
    ['formats', p.formats.slice(0, 3).map(label)],
    ['weak_content', p.bottom.slice(0, 3).map(example)],
    ['improve', [basis.best.hook && `hook:${basis.best.hook.key}`, basis.best.duration && `duration:${basis.best.duration.key}`, ...basis.gaps.map(g => `${g.kind}:${g.key}`)].filter(Boolean)],
    ['next_topic', [basis.best.category?.key, basis.gaps[0]?.key].filter(Boolean)],
    ['platform_priority', [basis.platform, ...basis.otherPlatforms.map(o => o.platform)]],
    ['posting_time', [basis.best.weekday?.key, basis.best.hour?.key].filter(Boolean)]
  ].map(([key, value]) => ({ key, value: (value || []).filter(Boolean) }));
  return { status: 'ok', platform: basis.platform, sufficiency: basis.sufficiency, dateRange: basis.dateRange, answers, basis };
}

// The Daily Brief: short, data-backed items for today. No AI call.
export function dailyBrief({ items = [], calendar = [], connections = [], syncJobs = [], at = Date.now() }) {
  const out = [];
  const week = periodComparison(items, { period: 'week', at });
  for (const row of week.platforms) {
    if (!row.current.posts) continue;
    out.push({ type: 'performance', platform: row.platform, data: { posts: row.current.posts, medianEngagementRate: row.current.medianEngagementRate, changeER: row.change.medianEngagementRate, previousPosts: row.previous.posts }, range: week.current, sufficiency: row.sufficiency });
  }
  const basis = recommendationBasis(items);
  if (basis.status === 'ok') {
    if (basis.best.format || basis.best.category) out.push({ type: 'today', platform: basis.platform, data: { example: basis.examples[0], baseline: basis.baseline, group: basis.best.format || basis.best.category, format: basis.best.format?.key || null, category: basis.best.category?.key || null, hook: basis.best.hook?.key || null }, range: basis.dateRange, sufficiency: basis.sufficiency });
    if (basis.weak) out.push({ type: 'weak_format', platform: basis.platform, data: { key: basis.weak.key, medianEngagementRate: basis.weak.medianEngagementRate, baseline: basis.baseline.medianEngagementRate, count: basis.weak.count }, range: basis.dateRange, sufficiency: basis.sufficiency });
    for (const g of basis.gaps.slice(0, 1)) out.push({ type: 'opportunity', platform: basis.platform, data: g, range: basis.dateRange, sufficiency: basis.sufficiency });
  }
  if (items.length && !out.length) {
    out.push({ type: 'history', platform: basis.platform, range: basis.dateRange, sufficiency: basis.sufficiency,
      data: { posts: basis.sampleSize, example: basis.examples[0], baseline: basis.baseline } });
  }
  const upcoming = calendar.filter(c => c.status !== 'published' && ts(c.scheduledAt) !== null && ts(c.scheduledAt) >= at && ts(c.scheduledAt) <= at + 3 * DAY)
    .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt)).slice(0, 3);
  if (upcoming.length) out.push({ type: 'upcoming', data: { items: upcoming.map(c => ({ id: c.id, title: c.title, platform: c.platform, scheduledAt: c.scheduledAt, status: c.status })) } });
  const overdue = calendar.filter(c => ['draft', 'review', 'scheduled'].includes(c.status) && ts(c.scheduledAt) !== null && ts(c.scheduledAt) < at - 3600000).length;
  if (overdue) out.push({ type: 'overdue', data: { count: overdue } });
  for (const c of connections) {
    const failedJob = syncJobs.filter(j => j.connectionId === c.id).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))[0];
    if (c.status === 'expired' || c.lastSyncStatus === 'failed' || failedJob?.status === 'failed') out.push({ type: 'sync_problem', platform: c.platform, data: { connectionId: c.id, name: c.name, status: c.status, error: c.lastError || failedJob?.error || '' } });
  }
  if (!items.length) out.push({ type: 'no_data' });
  return { generatedAt: new Date(at).toISOString(), items: out, sources: [...new Set(items.map(i => i.source || 'unknown'))], sufficiency: sufficiency(items.length) };
}

// Deterministic fallback used when no AI provider is configured or the daily
// AI limit is reached. It is clearly labelled as a template in the UI.
export function recommendationReason(basis, language, example = basis.examples[0]) {
  const p = basis.analytics.byPlatform[basis.platform];
  const fmt = basis.best.format;
  const lines = [baselineLine(p, language)];
  if (fmt) lines.push(`${groupName(fmt.key,language)} · median ER ${fmt.medianEngagementRate}% (n=${fmt.erCount})`);
  if (example) lines.push(metricLine(example, language));
  return lines.join('. ');
}

export function templateRecommendation(basis, language = 'az', variant = 0) {
  const t = (...values) => local(language,...values);
  const matching = basis.examples.filter(x => x.format === basis.best.format?.key);
  const candidates = matching.length ? matching : basis.examples;
  const example = candidates[variant % candidates.length];
  const title = titleOf(example);
  const format = basis.best.format?.key || (example?.format !== 'unknown' && example?.format) || 'text_post';
  const video = /video|reel|short/.test(format);
  const topic = t(`“${title}” mövzusunun davamı`, `A follow-up to “${title}”`, `Продолжение «${title}»`);
  const hook = variant % 2
    ? t(`“${title}” — sən olsaydın, nəyi fərqli edərdin?`, `“${title}” — what would you change?`, `«${title}» — что бы ты изменил?`)
    : t(`“${title}” — ilk addımı necə atmaq olar?`, `“${title}” — where would you start?`, `«${title}» — с чего начать?`);
  const caption = t(`“${title}” paylaşımına bu dəfə bir nümunə üzərindən qayıdaq. Sənin üçün ən çətin hissə hansıdır?`,
    `Let’s return to “${title}” with a practical example. Which part is hardest for you?`,
    `Вернёмся к «${title}» на конкретном примере. Что кажется самым сложным?`);
  const visualConcept = t('Əvvəlki paylaşımın girişini göstər, sonra bir konkret nümunəni addım-addım izah et.',
    'Show the original opening, then walk through one example.', 'Покажи начало публикации и разбери один пример по шагам.');
  const cta = t('Sualını şərhdə yaz.', 'Leave your question in the comments.', 'Оставь вопрос в комментариях.');
  const durationSeconds = video ? ({'0-15s':15,'16-30s':30,'31-60s':60,'1-3m':120,'3m+':210}[basis.best.duration?.key] || null) : null;
  return { topic, platform: basis.platform, format, hook, caption, durationSeconds, visualConcept, cta, hashtags: [],
    script: video ? [{scene:'1', visual:title, voiceover:hook, onScreenText:title}, {scene:'2', visual:visualConcept, voiceover:caption, onScreenText:cta}] : [],
    postingTime: [basis.best.weekday?.key,basis.best.hour?.key].filter(Boolean).join(' · ') + (basis.best.hour ? ' UTC' : ''),
    goal: 'engagement', reason: recommendationReason(basis, language, example) };
}

export { formatOf, classifyCategory, classifyHook, captionOf, WEEKDAY_ORDER };
