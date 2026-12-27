// Signal Studio 3.0 — deterministic content analytics.
// Every number shown to users or passed to Mimo is computed here from stored
// records. The AI layer only interprets these results; it never produces metrics.

const METRICS = ['views', 'likes', 'comments', 'shares', 'saves'];

export function medianOf(values) {
  const a = values.filter(v => Number.isFinite(v)).sort((x, y) => x - y);
  if (!a.length) return null;
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}
export function quantile(values, q) {
  const a = values.filter(v => Number.isFinite(v)).sort((x, y) => x - y);
  if (!a.length) return null;
  const pos = (a.length - 1) * q; const lo = Math.floor(pos); const hi = Math.ceil(pos);
  return lo === hi ? a[lo] : a[lo] + (a[hi] - a[lo]) * (pos - lo);
}
const r2 = v => (v === null || v === undefined || !Number.isFinite(Number(v)) ? null : Math.round(Number(v) * 100) / 100);

// A metric is "available" only when the source actually reported it. Legacy
// records without the availability map are treated as available when the
// value is a finite number (CSV/Apify 2.0 behaviour), except shares/saves=0
// from Apify where the actor commonly omits them.
export function metricAvailable(item, metric) {
  const map = item?.metricAvailability;
  if (map && Object.hasOwn(map, metric) && !map[metric]) return false;
  const value = item?.[metric];
  if (value === null || value === undefined || (typeof value === 'string' && !value.trim())) return false;
  if (!map && String(item?.source || '').startsWith('apify:') && ['shares', 'saves'].includes(metric) && Number(value) === 0) return false;
  return typeof value !== 'boolean' && Number.isFinite(Number(value)) && Number(value) >= 0;
}
export function metricValue(item, metric) { return metricAvailable(item, metric) ? Number(item[metric]) : null; }

export function interactionsOf(item) {
  if (item?.interactions !== undefined && item?.interactions !== null && typeof item.interactions !== 'boolean' && !(typeof item.interactions === 'string' && !item.interactions.trim()) && Number.isFinite(Number(item.interactions)) && Number(item.interactions) >= 0) return Number(item.interactions);
  const parts = ['likes', 'comments', 'shares', 'saves'].map(m => metricValue(item, m)).filter(v => v !== null);
  return parts.length ? parts.reduce((s, v) => s + v, 0) : null;
}
export function engagementRateOf(item) {
  const views = metricValue(item, 'views'); const inter = interactionsOf(item);
  if (!(views > 0) || inter === null) return null;
  return inter / views * 100;
}

export function captionOf(item) { return String(item?.details?.caption || item?.title || '').trim(); }
export function transcriptOf(item) { return String(item?.details?.transcript || '').trim(); }
export function hashtagsOf(item) {
  const fromDetails = Array.isArray(item?.details?.hashtags) ? item.details.hashtags : [];
  const fromText = captionOf(item).match(/#[\p{L}\p{N}_]+/gu) || [];
  const tags = [...fromDetails, ...fromText].filter(t => typeof t === 'string').map(t => t.trim().replace(/^#/, '').trim().toLocaleLowerCase('az-AZ')).filter(t => t.length > 1 && t.length < 80);
  return [...new Set(tags)];
}
export function firstSentence(text) { return String(text || '').replace(/#[\p{L}\p{N}_]+/gu, '').trim().split(/(?<=[.!?…])\s+|\n+/)[0]?.trim().slice(0, 220) || ''; }

// Hook taxonomy (rule based; documented in design.md / ARCHITECTURE.md).
export const HOOK_TYPES = ['question', 'number_list', 'how_to', 'mistake_warning', 'direct_address', 'personal_story', 'bold_statement', 'none'];
export function classifyHook(text) {
  const s = firstSentence(text).toLocaleLowerCase('az-AZ');
  if (!s) return 'none';
  if (s.includes('?')) return 'question';
  if (/^(?:top\s*\d+|bir neçə)(?!\p{L})|(?:^|\s)\d+\s*(səbəb|addım|üsul|yol|məsləhət|şey|səhv|tips?|ways?|steps?|reasons?|причин|способ|шаг)/u.test(s)) return 'number_list';
  if (/(necə\s+\S+|how to|как\s+\S+|addım-addım|step by step|bələdçi|guide)/u.test(s)) return 'how_to';
  if (/(səhv|xəta|etmə|diqqət|yox!|mistake|stop|never|don't|avoid|ошибк|не делай|осторожно)/u.test(s)) return 'mistake_warning';
  if (/^(sən|siz|sizin|sənin|əgər sən|you|your|if you|ты|вы|если ты)(?!\p{L})/u.test(s)) return 'direct_address';
  if (/^(mən|biz|bir gün|keçən|il əvvəl|i |my |when i|я |мы |однажды)/u.test(s)) return 'personal_story';
  return 'bold_statement';
}

const CATEGORY_RULES = [
  ['scholarship_study_abroad', /(təqaüd|scholarship|xaricdə təhsil|study abroad|грант|стипенди|magistratura|master|bakalavr|universitet|university|qəbul|admission|ielts|toefl|(?<!\p{L})sat(?!\p{L})|chevening|erasmus|daad|fulbright)/u],
  ['it_technology', /(proqramla|kod|coding|developer|python|javascript|frontend|backend|(?<!\p{L})(?:it|ai)(?!\p{L})|texnologiya|technology|tech|süni intellekt|data|kiber|cyber|программ|айти)/u],
  ['education', /(dərs|kurs|course|öyrən|learn|tədris|təlim|training|müəllim|teacher|tələbə|student|imtahan|exam|обучен|курс|урок)/u],
  ['business_marketing', /(biznes|business|marketing|marketinq|satış|sales|brend|brand|startap|startup|sahibkar|entrepreneur|smm|reklam|бизнес|маркетинг|продаж)/u],
  ['career', /(karyera|career|iş elan|vakansiya|job|cv\b|resume|müsahibə|interview|maaş|salary|карьер|вакансия|собеседован)/u],
  ['finance', /(maliyyə|finance|pul|money|invest|kredit|bank|qənaət|saving|budget|büdcə|финанс|деньг|инвест)/u],
  ['health_fitness', /(sağlam|health|fitness|idman|gym|workout|qidalanma|nutrition|diet|yoga|здоров|фитнес|спорт)/u],
  ['food', /(yemək|food|resept|recipe|mətbəx|kitchen|restoran|restaurant|şirniyyat|dessert|еда|рецепт)/u],
  ['travel', /(səyahət|travel|tur\b|trip|otel|hotel|viza|visa|путешеств|отель)/u],
  ['lifestyle', /(gündəlik|daily|vlog|həyat tərzi|lifestyle|routine|rutin|moda|fashion|gözəllik|beauty|стиль|красот)/u],
  ['entertainment_humor', /(yumor|humor|funny|gülməli|meme|prank|challenge|əyləncə|entertainment|смешно|юмор)/u],
  ['product_promo', /(endirim|discount|kampaniya|sale|aksiya|sifariş|order|qiymət|price|yeni məhsul|new product|скидк|акция|заказ)/u],
  ['news_events', /(xəbər|news|tədbir|event|konfrans|conference|elan|announcement|новост|событи)/u]
];
export const CATEGORY_KEYS = [...CATEGORY_RULES.map(([k]) => k), 'other'];
export function classifyCategory(item) {
  const text = `${captionOf(item)} ${hashtagsOf(item).join(' ')} ${transcriptOf(item).slice(0, 1500)}`.toLowerCase().replaceAll('i\u0307','i');
  for (const [key, re] of CATEGORY_RULES) if (re.test(text)) return key;
  return 'other';
}

export function formatOf(item) {
  const t = String(item?.details?.type || item?.format || '').toLowerCase();
  const d = Number(item?.details?.durationSeconds) || 0;
  if (/carousel|karusel|sidecar|album/.test(t)) return 'carousel';
  if (/image|photo|picture|foto|şəkil/.test(t)) return 'image';
  if (t === 'long_video') return 'long_video';
  if (/short/.test(t) || (/video|reel|clip/.test(t) && d > 0 && d <= 90)) return 'short_video';
  if (/video|reel|igtv|clip/.test(t)) return d > 90 ? 'long_video' : 'short_video';
  if (d > 0) return d <= 90 ? 'short_video' : 'long_video';
  if (/text|article|status|post/.test(t)) return 'text_post';
  if (['TikTok'].includes(item?.platform)) return 'short_video';
  return 'unknown';
}
export function durationBucket(seconds) {
  const s = Number(seconds);
  if (!Number.isFinite(s) || s <= 0) return null;
  if (s <= 15) return '0-15s'; if (s <= 30) return '16-30s'; if (s <= 60) return '31-60s'; if (s <= 180) return '1-3m'; return '3m+';
}

function groupStats(items, keyFn, minCount = 1) {
  const groups = new Map();
  for (const item of items) {
    const keys = [].concat(keyFn(item)).filter(k => k !== null && k !== undefined && k !== '');
    for (const key of keys) { if (!groups.has(key)) groups.set(key, []); groups.get(key).push(item); }
  }
  return [...groups.entries()].filter(([, list]) => list.length >= minCount).map(([key, list]) => ({
    key, count: list.length, erCount: list.filter(i => engagementRateOf(i) !== null).length,
    medianViews: r2(medianOf(list.map(i => metricValue(i, 'views')).filter(v => v !== null))),
    medianEngagementRate: r2(medianOf(list.map(engagementRateOf).filter(v => v !== null)))
  })).sort((a, b) => b.count - a.count || (b.medianEngagementRate ?? -1) - (a.medianEngagementRate ?? -1));
}

function itemSummary(item) {
  return {
    id: item.id, platform: item.platform, publishedAt: item.publishedAt || null,
    title: String(item.title || captionOf(item)).slice(0, 160), interactions: interactionsOf(item), url: item.details?.url || '',
    thumbnailUrl: item.details?.thumbnailUrl || '',
    views: metricValue(item, 'views'), likes: metricValue(item, 'likes'), comments: metricValue(item, 'comments'),
    shares: metricValue(item, 'shares'), saves: metricValue(item, 'saves'),
    engagementRate: r2(engagementRateOf(item)), hookType: classifyHook(captionOf(item) || transcriptOf(item)),
    category: classifyCategory(item), format: formatOf(item), durationSeconds: Number(item.details?.durationSeconds) || null
  };
}

// Never order a single list by a mix of raw interactions and percentages.
function analyzePlatform(items) {
  const n = items.length;
  const availability = Object.fromEntries(METRICS.map(m => [m, items.filter(i => metricAvailable(i, m)).length]));
  const sumOf = m => availability[m] ? items.reduce((s, i) => s + (metricValue(i, m) || 0), 0) : null;
  const totals = Object.fromEntries(METRICS.map(m => [m, sumOf(m)]));
  const ratedItems = items.filter(i => engagementRateOf(i) !== null);
  const erValues = ratedItems.map(engagementRateOf);
  const rankingMetric = ratedItems.length ? 'engagementRate' : 'interactions';
  const score = ratedItems.length ? engagementRateOf : interactionsOf;
  const ranked = items.filter(i => score(i) !== null).sort((a, b) => score(b) - score(a));
  const topN = Math.min(5, Math.ceil(ranked.length / 2));
  const top = ranked.slice(0, topN).map(itemSummary);
  const bottom = ranked.length > topN ? ranked.slice(-Math.min(5, ranked.length - topN)).reverse().map(itemSummary) : [];
  const weekdayNames = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  const dated = items.filter(i => i.publishedAt && !Number.isNaN(Date.parse(i.publishedAt)));
  const hourBucket = h => (h < 6 ? '00-06' : h < 12 ? '06-12' : h < 18 ? '12-18' : '18-24');
  const hashtags = groupStats(items, hashtagsOf, 1).slice(0, 20);
  const categories = groupStats(items, classifyCategory);
  const formats = groupStats(items, formatOf);
  const hooks = groupStats(items, i => classifyHook(captionOf(i) || transcriptOf(i)));
  const durations = groupStats(items, i => durationBucket(i.details?.durationSeconds));
  const weekdays = groupStats(dated, i => weekdayNames[new Date(i.publishedAt).getUTCDay()]);
  const hours = groupStats(dated.filter(i => i.timeKnown !== false), i => hourBucket(new Date(i.publishedAt).getUTCHours()));

  // Recurring traits of the top quartile compared with the rest (data-backed only).
  const traits = [];
  if (ranked.length >= 8) {
    const cut = Math.max(2, Math.floor(ranked.length / 4));
    const topQ = ranked.slice(0, cut); const rest = ranked.slice(cut);
    const share = (list, fn) => list.filter(fn).length / list.length;
    for (const hook of HOOK_TYPES) {
      const a = share(topQ, i => classifyHook(captionOf(i) || transcriptOf(i)) === hook); const b = share(rest, i => classifyHook(captionOf(i) || transcriptOf(i)) === hook);
      if (a >= 0.4 && a - b >= 0.2) traits.push({ type: 'hook', value: hook, topShare: r2(a * 100), restShare: r2(b * 100) });
    }
    const tagCounts = new Map();
    for (const i of topQ) for (const t of hashtagsOf(i)) tagCounts.set(t, (tagCounts.get(t) || 0) + 1);
    for (const [tag, count] of tagCounts) { const a = count / topQ.length; const b = share(rest, i => hashtagsOf(i).includes(tag)); if (a >= 0.5 && a - b >= 0.25) traits.push({ type: 'hashtag', value: tag, topShare: r2(a * 100), restShare: r2(b * 100) }); }
    const durTop = medianOf(topQ.map(i => Number(i.details?.durationSeconds)).filter(v => v > 0)); const durRest = medianOf(rest.map(i => Number(i.details?.durationSeconds)).filter(v => v > 0));
    if (durTop && durRest && Math.abs(durTop - durRest) / durRest >= 0.3) traits.push({ type: 'duration', value: durTop < durRest ? 'shorter' : 'longer', topMedianSeconds: r2(durTop), restMedianSeconds: r2(durRest) });
  }

  // Opportunity gaps: well-performing groups that are under-used.
  const gaps = [];
  const baselineER = medianOf(erValues);
  for (const group of [...categories.map(g => ({ ...g, kind: 'category' })), ...formats.map(g => ({ ...g, kind: 'format' })), ...hooks.map(g => ({ ...g, kind: 'hook' }))]) {
    if (baselineER && group.medianEngagementRate !== null && group.erCount >= 2 && group.count <= Math.max(2, n * 0.2) && group.medianEngagementRate >= baselineER * 1.2 && group.key !== 'other' && group.key !== 'unknown' && group.key !== 'none') {
      gaps.push({ kind: group.kind, key: group.key, count: group.count, medianEngagementRate: group.medianEngagementRate, baselineEngagementRate: r2(baselineER) });
    }
  }

  const notes = [];
  if (n < 10) notes.push('small_sample');
  for (const m of METRICS) if (availability[m] === 0) notes.push(`${m}_unavailable`); else if (availability[m] < n) notes.push(`${m}_partial`);
  if (!dated.length) notes.push('dates_unavailable');
  if (!items.some(i => transcriptOf(i))) notes.push('transcripts_unavailable');

  return {
    sampleSize: n, availability, totals, rankingMetric,
    engagementRate: { median: r2(medianOf(erValues)), p25: r2(quantile(erValues, 0.25)), p75: r2(quantile(erValues, 0.75)), basedOn: erValues.length },
    medianViews: r2(medianOf(items.map(i => metricValue(i, 'views')).filter(v => v !== null))),
    top, bottom, hashtags, categories, formats, hooks, durations, weekdays, hours, traits, gaps: gaps.slice(0, 8), notes,
    dateRange: dated.length ? { from: dated.map(i => i.publishedAt).sort()[0], to: dated.map(i => i.publishedAt).sort().at(-1) } : null,
    timezoneNote: 'UTC'
  };
}

// Metrics of different platforms are not comparable (a TikTok "view" and a
// LinkedIn impression are different things), so analytics are computed per
// platform and never summed into a single cross-platform metric.
export function computeContentAnalytics(items) {
  const byPlatform = Object.create(null);
  for (const item of items) { const p = item.platform || 'Other'; (byPlatform[p] ||= []).push(item); }
  const platforms = Object.keys(byPlatform).sort();
  return {
    sampleSize: items.length,
    platforms,
    byPlatform: Object.fromEntries(platforms.map(p => [p, analyzePlatform(byPlatform[p])])),
    computedAt: new Date().toISOString(),
    method: 'deterministic-v1'
  };
}

// Select items: date window first, then the newest `limit` items.
export function selectItems(items, { limit = 20, from = '', to = '' } = {}) {
  const fromTs = from ? Date.parse(from) : NaN; const toTs = to ? Date.parse(to) + (/^\d{4}-\d{2}-\d{2}$/.test(to) ? 86399999 : 0) : NaN;
  let list = items.filter(i => {
    const t = Date.parse(i.publishedAt || '');
    if (Number.isFinite(fromTs) && !(t >= fromTs)) return false;
    if (Number.isFinite(toTs) && !(t <= toTs)) return false;
    return true;
  });
  list.sort((a, b) => String(b.publishedAt || '').localeCompare(String(a.publishedAt || '')));
  const n = Math.max(1, Math.min(200, Math.round(Number(limit) || 20)));
  return list.slice(0, n);
}

// ---------------------------------------------------------------------------
// Performance forecast: compares a draft against the user's own history on the
// same platform. Returns ranges and the evidence behind each factor; returns
// no numeric estimate when there is not enough history.
// A public import can be used for comparisons, never as the owner's personal baseline.
export function isPersonalMetric(i) {
  return !String(i.source || '').startsWith('apify:') && (!i.profileTarget || Boolean(i.socialConnectionId));
}

export function forecastPerformance(draft, history) {
  const platformHistory = history.filter(i => isPersonalMetric(i) && String(i.platform || '').toLowerCase() === String(draft.platform || '').toLowerCase());
  const withViews = platformHistory.filter(i => metricValue(i, 'views') !== null);
  const withER = platformHistory.filter(i => engagementRateOf(i) !== null);
  const sources = [...new Set(platformHistory.map(i => i.source || 'unknown'))];
  const dateRange = platformHistory.length ? { from: platformHistory.map(i => i.publishedAt).filter(Boolean).sort()[0] || null, to: platformHistory.map(i => i.publishedAt).filter(Boolean).sort().at(-1) || null } : null;
  const draftHook = classifyHook(draft.text || '');
  const draftCategory = classifyCategory({ details: { caption: draft.text || '', hashtags: draft.hashtags || [] } });
  const draftDuration = durationBucket(draft.durationSeconds);
  const draftFormat = draft.format || (draft.durationSeconds ? (draft.durationSeconds <= 90 ? 'short_video' : 'long_video') : null);
  const draftTags = [...new Set([...(draft.hashtags || []), ...((String(draft.text || '').match(/#[\p{L}\p{N}_]+/gu)) || [])].map(t => String(t).replace(/^#/, '').toLocaleLowerCase('az-AZ')))];
  const gaps = [];
  if (!platformHistory.length) gaps.push('no_platform_history');
  if (platformHistory.length && !withViews.length) gaps.push('views_unavailable');
  if (!draft.text) gaps.push('no_text');
  if (!draft.durationSeconds) gaps.push('duration_unknown');

  const base = {
    platform: draft.platform, sampleSize: platformHistory.length, sources, dateRange,
    draftFeatures: { hookType: draftHook, category: draftCategory, durationBucket: draftDuration, format: draftFormat, hashtags: draftTags.length },
    guaranteed: false
  };
  if (withViews.length < 5 && withER.length < 5) {
    return { ...base, status: 'insufficient_data', confidence: 'none', estimate: null, factors: [], gaps: [...gaps, 'history_below_minimum'], minimumRequired: 5 };
  }
  const baseViews = medianOf(withViews.map(i => metricValue(i, 'views')));
  const baseER = medianOf(withER.map(engagementRateOf));
  const factors = [];
  const compare = (label, value, predicate) => {
    if (value === null || value === undefined || value === '') return;
    const matched = platformHistory.filter(predicate);
    const mv = matched.map(i => metricValue(i, 'views')).filter(v => v !== null);
    const me = matched.map(engagementRateOf).filter(v => v !== null);
    if (matched.length < 3) { factors.push({ factor: label, value, matchedPosts: matched.length, effect: 'not_enough_evidence' }); return; }
    const viewsRatio = baseViews && mv.length >= 3 ? medianOf(mv) / baseViews : null;
    const erRatio = baseER && me.length >= 3 ? medianOf(me) / baseER : null;
    const signal = erRatio ?? viewsRatio;
    factors.push({ factor: label, value, matchedPosts: matched.length, viewsRatio: r2(viewsRatio), engagementRatio: r2(erRatio), effect: signal === null ? 'not_enough_evidence' : signal >= 1.15 ? 'positive' : signal <= 0.85 ? 'negative' : 'neutral' });
  };
  compare('hook_type', draftHook, i => classifyHook(captionOf(i) || transcriptOf(i)) === draftHook);
  compare('category', draftCategory, i => classifyCategory(i) === draftCategory);
  compare('duration', draftDuration, i => durationBucket(i.details?.durationSeconds) === draftDuration);
  compare('format', draftFormat, i => formatOf(i) === draftFormat);
  if (draft.weekday !== undefined && draft.weekday !== null && draft.weekday !== '') compare('weekday', Number(draft.weekday), i => i.publishedAt && new Date(i.publishedAt).getUTCDay() === Number(draft.weekday));
  for (const tag of draftTags.slice(0, 5)) compare('hashtag', tag, i => hashtagsOf(i).includes(tag));

  const usable = factors.filter(f => f.effect !== 'not_enough_evidence');
  const clamp = v => Math.max(0.5, Math.min(2, v));
  const viewRatios = usable.map(f => f.viewsRatio).filter(v => v !== null && v > 0).map(clamp);
  const erRatios = usable.map(f => f.engagementRatio).filter(v => v !== null && v > 0).map(clamp);
  const geo = list => list.length ? Math.exp(list.reduce((s, v) => s + Math.log(v), 0) / list.length) : 1;
  const vAdj = geo(viewRatios); const eAdj = geo(erRatios);
  const viewsList = withViews.map(i => metricValue(i, 'views'));
  const erList = withER.map(engagementRateOf);
  const estimate = {
    views: withViews.length < 5 ? null : { low: Math.round(quantile(viewsList, 0.25) * vAdj), expected: Math.round(baseViews * vAdj), high: Math.round(quantile(viewsList, 0.75) * vAdj), baselineMedian: Math.round(baseViews) },
    engagementRate: withER.length < 5 ? null : { low: r2(quantile(erList, 0.25) * eAdj), expected: r2(baseER * eAdj), high: r2(quantile(erList, 0.75) * eAdj), baselineMedian: r2(baseER) }
  };
  const n = platformHistory.length;
  const confidence = n >= 30 && usable.length >= 2 ? 'medium' : n >= 10 ? 'low' : 'very_low';
  if (n < 30) gaps.push('history_below_30');
  return { ...base, status: 'estimated', confidence, estimate, factors, gaps, method: 'Median of own history on the same platform, adjusted by the geometric mean of matched-feature ratios (clamped 0.5–2). Not a statistical model; not calibrated.' };
}
