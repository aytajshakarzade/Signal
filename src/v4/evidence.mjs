// Shared, server-computed evidence for reports, Mimo and the creative tools.
import { computeContentAnalytics, classifyHook, metricValue } from '../v3/analytics.mjs';
import { sanitizeUntrusted } from '../v3/context.mjs';

export const local = (lang, az, en, ru) => lang === 'en' ? en : lang === 'ru' ? ru : az;
const labels = {
  short_video: ['qısa video','short video','короткое видео'], long_video: ['uzun video','long video','длинное видео'],
  carousel: ['karusel','carousel','карусель'], image: ['foto','photo','фото'], text_post: ['mətn','text','текст'],
  question: ['sual','question','вопрос'], number_list: ['nömrəli siyahı','numbered list','список'],
  how_to: ['təlimat','how-to','инструкция'], mistake_warning: ['səhv barədə xəbərdarlıq','warning','предупреждение'],
  direct_address: ['birbaşa müraciət','direct address','обращение'], personal_story: ['şəxsi hekayə','personal story','личная история'],
  bold_statement: ['bəyanat','statement','утверждение'],
  scholarship_study_abroad: ['təqaüd və xaricdə təhsil','scholarships','стипендии'], it_technology:['texnologiya','technology','технологии'],
  business_marketing:['biznes və marketinq','business and marketing','маркетинг'], education:['təhsil','education','образование'],
  career:['karyera','career','карьера'], finance:['maliyyə','finance','финансы'], health_fitness:['sağlamlıq','fitness','здоровье'],
  food:['mətbəx','food','кулинария'], travel:['səyahət','travel','путешествия'], lifestyle:['həyat tərzi','lifestyle','образ жизни'],
  entertainment_humor:['yumor','humour','юмор'], product_promo:['məhsul tanıtımı','promotion','продвижение'],
  news_events:['xəbərlər','news','новости'], mon:['bazar ertəsi','Monday','понедельник'], tue:['çərşənbə axşamı','Tuesday','вторник'],
  wed:['çərşənbə','Wednesday','среда'], thu:['cümə axşamı','Thursday','четверг'], fri:['cümə','Friday','пятница'],
  sat:['şənbə','Saturday','суббота'], sun:['bazar','Sunday','воскресенье']
};
export const groupName = (key, lang) => Object.hasOwn(labels,key) ? local(lang,...labels[key]) : key;
export const titleOf = item => sanitizeUntrusted(item?.title, 95).replace(/[*`\[\]]/g, '') || item?.publishedAt?.slice(0,10) || '—';

export function evidenceGroups(groups) {
  return groups.filter(g => g.erCount >= 2 && !['none','unknown','other'].includes(g.key))
    .sort((a,b) => b.medianEngagementRate - a.medianEngagementRate || b.erCount - a.erCount);
}

export function metricLine(post, lang) {
  const value = post.engagementRate != null ? `ER ${post.engagementRate}%` :
    post.interactions != null ? `${post.interactions} ${local(lang,'qarşılıqlı əlaqə','interactions','взаимодействий')}` : '';
  return [`“${titleOf(post)}”`, value, post.views != null ? `${post.views} ${local(lang,'baxış','views','просмотров')}` : ''].filter(Boolean).join(' · ');
}

export function baselineLine(p, lang) {
  const er = p.engagementRate;
  const result = er.basedOn ? `Median ER ${er.median}% (${er.basedOn}/${p.sampleSize})` :
    local(lang,'ER üçün baxış və qarşılıqlı əlaqə məlumatı çatmır','Insufficient views or interactions for ER','Не хватает данных для ER');
  return [result, p.medianViews !== null ? `${local(lang,'median baxış','median views','медиана просмотров')} ${p.medianViews}` : '',
    er.basedOn < 10 ? local(lang,'nümunə azdır','small sample','малая выборка') : ''].filter(Boolean).join(' · ');
}

export function groupLine(groups, lang, { time = false } = {}) {
  const options = evidenceGroups(groups).slice(0,3);
  if (!options.length) return local(lang, 'Müqayisə üçün hər qrupda ən azı 2 ölçülə bilən paylaşım lazımdır.', 'At least 2 measurable posts per group are needed.', 'Нужно хотя бы 2 публикации с ER на группу.');
  const rows = options.map(g => `${groupName(g.key,lang)}${time ? ' UTC' : ''} · median ER ${g.medianEngagementRate}% (n=${g.erCount})`);
  if (options.length === 1) rows.push(local(lang,'Digər qruplarla müqayisə üçün data azdır.','No other group has enough data to compare.','Недостаточно данных для сравнения с другими группами.'));
  return rows.join(' / ');
}

// Draft reviews and studio prompts share the exact same (per-platform) history.
export function historyEvidence(history, platform, text, lang = 'az') {
  const p = computeContentAnalytics(history).byPlatform[history[0]?.platform];
  const hook = classifyHook(text);
  const matched = p?.hooks.find(g => g.key === hook && g.erCount >= 2);
  const bestFormat = p && evidenceGroups(p.formats)[0];
  const example = p?.top[0];
  const summary = p ? [`${platform} · ${p.sampleSize} ${local(lang,'paylaşım','posts','публикаций')}`,
    p.dateRange && `${p.dateRange.from.slice(0,10)} → ${p.dateRange.to.slice(0,10)}`, baselineLine(p,lang),
    matched && `${local(lang,'Oxşar giriş','Similar opening','Похожее начало')} (${groupName(hook,lang)}) · median ER ${matched.medianEngagementRate}% (n=${matched.erCount})`,
    bestFormat && `${groupName(bestFormat.key,lang)} · median ER ${bestFormat.medianEngagementRate}% (n=${bestFormat.erCount})`,
    example && metricLine(example,lang)].filter(Boolean).join(' · ') :
    local(lang,`${platform} üzrə tarixçə yoxdur. Profilini analiz et və ya CSV yüklə.`,`No history for ${platform}. Analyse a profile or import CSV.`,`Нет истории для ${platform}. Добавьте профиль или CSV.`);
  return { platform, historicalPosts: history.length, medianEngagementRate: p?.engagementRate.median ?? null, erCount: p?.engagementRate.basedOn ?? 0,
    averageViews: p?.availability.views ? Math.round(p.totals.views / p.availability.views) : null, dateRange: p?.dateRange ?? null,
    draftHook: hook, matchedHook: matched ?? null, formats: p ? evidenceGroups(p.formats).slice(0,3) : [],
    examples: p?.top.slice(0,2).map(i => ({ title: titleOf(i), format: i.format, engagementRate: i.engagementRate, interactions:i.interactions, views:i.views })) || [],
    summary };
}

export function describeAnalytics(analytics, lang, { dimension, comparison } = {}) {
  const t = (...values) => local(lang, ...values);
  const lines = [];
  for (const [name,p] of Object.entries(analytics.byPlatform)) {
    const prev = comparison?.platforms.find(r => r.platform === name)?.previous;
    lines.push(`**${name}** · ${p.sampleSize} ${t('paylaşım','posts','публикаций')} · ${baselineLine(p,lang)}`);
    if (prev?.posts) lines.push(`- ${t('Əvvəlki dövr','Previous period','Предыдущий период')} · ${prev.posts} ${t('paylaşım','posts','публикаций')}${prev.erAvailable ? ` · median ER ${prev.medianEngagementRate}%` : ''}`);
    const keys = dimension === 'time' ? ['hours','weekdays'] : dimension ? [dimension] :
      ['formats','hooks','categories'].filter(k => evidenceGroups(p[k]).length >= 2).slice(0,2);
    for (const key of keys) {
      const heading = { formats:t('Formatlar','Formats','Форматы'), hooks:t('Girişlər','Openings','Начало'), categories:t('Mövzular','Topics','Темы'),
        hours:t('Saat aralığı','Time window','Время'), weekdays:t('Günlər','Weekdays','Дни недели') }[key];
      lines.push(`- ${heading} — ${groupLine(p[key],lang,{time:key==='hours'})}`);
    }
    if (p.top.length) lines.push(`- ${t('Nümunə','Example','Пример')} — ${metricLine(p.top[0],lang)}`);
    if (!dimension && p.bottom.length) lines.push(`- ${t('Müqayisə üçün','For comparison','Для сравнения')} — ${metricLine(p.bottom[0],lang)}`);
    const base = p.engagementRate.median;
    const options = keys.length === 1 ? evidenceGroups(p[keys[0]]) : [];
    if (options.length >= 2 && options[0].medianEngagementRate > options[1].medianEngagementRate) {
      const first = groupName(options[0].key,lang), second = groupName(options[1].key,lang);
      const gap = Math.round((options[0].medianEngagementRate - options[1].medianEngagementRate) * 100) / 100;
      lines.push('- ' + t(`“${first}” üçün median ER “${second}” ilə müqayisədə ${gap} faiz bəndi yüksəkdir. Növbəti sınaqda digər şərtləri eyni saxlayıb bu iki variantı müqayisə et.`,
        `“${first}” leads “${second}” by ${gap} percentage points. Test both options again while keeping other factors fixed.`,
        `«${first}» опережает «${second}» на ${gap} п. п. Проверь оба варианта при одинаковых условиях.`));
    } else if (!dimension && base !== null && p.engagementRate.basedOn >= 3 && p.top[0]) {
      const title = titleOf(p.top[0]);
      lines.push('- ' + t(`“${title}” mövzusunu başqa girişlə sına. Formatı sabit saxla və ER-i ${base}% medianla müqayisə et.`,
        `Test a different opening for “${title}”. Keep the format and compare ER with the ${base}% median.`,
        `Измени начало публикации «${title}», сохрани формат и сравни ER с медианой ${base}%.`));
    } else if (!p.engagementRate.basedOn) lines.push('- ' + t('Baxış və qarşılıqlı əlaqə sayı olan CSV əlavə et.','Import a CSV with views and interactions.','Добавь CSV с просмотрами и взаимодействиями.'));
  }
  return lines.join('\n');
}

export function requestedPlatforms(message) {
  const text = String(message).toLowerCase().replaceAll('i\u0307','i');
  return ['Instagram','TikTok','LinkedIn','YouTube','Facebook','Pinterest'].filter(p => text.includes(p.toLowerCase()));
}

export function selectMetric(message) {
  if (/bax[ıi][şs]|views?|просмотр/iu.test(message)) return 'views';
  if (/saxlan|saxlama|save|сохран/iu.test(message)) return 'saves';
  if (/bəyən|beyen|likes?|лайк/iu.test(message)) return 'likes';
  if (/şərh|serh|comments?|комментар/iu.test(message)) return 'comments';
  if (/shares?|репост/iu.test(message)) return 'shares';
  return null;
}
export function metricLeaders(items, metric, weak, lang) {
  const groups = new Map();
  const names = { views:['baxış','views','просмотров'], likes:['bəyənmə','likes','лайков'], saves:['saxlama','saves','сохранений'], comments:['şərh','comments','комментариев'], shares:['yenidən paylaşım','shares','репостов'] };
  for (const i of items) {
    const value = metricValue(i,metric);
    if (value === null) continue;
    if (!groups.has(i.platform)) groups.set(i.platform,[]);
    groups.get(i.platform).push({ title:titleOf(i), value, id:i.id });
  }
  const data = Object.fromEntries([...groups].map(([p,list]) => [p,list.sort((a,b) => weak ? a.value-b.value : b.value-a.value).slice(0,3)]));
  const reply = Object.entries(data).flatMap(([p,list]) => list.map(i => `- **${p}** · “${i.title}” · ${i.value} ${local(lang,...names[metric])}`)).join('\n');
  return { data, reply: reply || local(lang,'Bu göstərici üzrə məlumat yoxdur.','This metric is unavailable.','Нет данных по этой метрике.') };
}
