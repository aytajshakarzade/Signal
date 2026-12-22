/* Signal Studio 3.0 — Reference Intelligence, account-type based reports and
   agency workspace management (members, roles, client access). */
(() => {
  'use strict';
  const App = window.SignalApp; const V3 = window.SignalV3;
  if (!App || !V3) return;
  const { h, put, t, fmt, pct, dateStr, dtStr, label, friendly, stateBox, errorBox, skeleton, LABELS } = V3;
  const $ = (s, b = document) => b.querySelector(s);
  const $$ = (s, b = document) => [...b.querySelectorAll(s)];
  const lang = () => window.SignalI18n?.getLanguage?.() || 'az';

  // ------------------------------------------------------------- trends tabs
  function showTrendsTab(tab) {
    $$('#trends-tabs [data-trends-tab]').forEach(b => { const on = b.dataset.trendsTab === tab; b.classList.toggle('is-selected', on); b.setAttribute('aria-selected', String(on)); });
    $$('#view-trends [data-trends-panel]').forEach(p => { p.hidden = p.dataset.trendsPanel !== tab; });
    if (tab === 'refs') void renderReferences();
  }
  $('#trends-tabs')?.addEventListener('click', e => { const b = e.target.closest('[data-trends-tab]'); if (b) showTrendsTab(b.dataset.trendsTab); });

  // -------------------------------------------------------------- references
  const refs = { data: null, filter: '', selected: new Set(), compare: null };
  const TYPE = { profile: 'Profil', video: 'Video', post: 'Paylaşım', channel: 'Kanal' };
  const STATUS = { saved: ['Link saxlanılıb', 'idle'], fetching: ['Yüklənir', 'idle'], ready: ['Data hazırdır', 'ok'], unavailable: ['Açıq data tapılmadı', 'warn'], error: ['Xəta', 'warn'], unsupported: ['Açıq mənbə yoxdur', 'muted'] };
  async function renderReferences() {
    const root = $('#v3-references'); if (!root || !App.state.user) return;
    if (!refs.data) put(root, skeleton(4));
    try { const [data, sources] = await Promise.all([App.api('/api/v3/references'), V3.loadSources()]); refs.data = data; refs.sources = sources.filter(s => s.itemCount > 0); }
    catch (e) { put(root, errorBox(e, renderReferences)); return; }
    const d = refs.data;
    const urlInput = h('input', { id: 'ref-url', type: 'url', inputmode: 'url', maxlength: 600, required: true, placeholder: 'https://www.instagram.com/reel/… · https://www.tiktok.com/@… · https://youtu.be/…', autocomplete: 'off' });
    const colSel = h('select', { id: 'ref-collection' }, h('option', { value: '' }, t('Kolleksiyasız')), d.collections.map(c => h('option', { value: c.id }, c.name)), h('option', { value: '__new' }, t('+ Yeni kolleksiya…')));
    const newCol = h('input', { id: 'ref-new-collection', maxlength: 80, placeholder: t('Məs. IT education, Scholarship content'), hidden: true, 'aria-label': t('Yeni kolleksiya adı') });
    colSel.addEventListener('change', () => { newCol.hidden = colSel.value !== '__new'; if (!newCol.hidden) newCol.focus(); });
    const note = h('input', { id: 'ref-note', maxlength: 500, placeholder: t('İstəyə görə') });
    const status = h('p', { class: 'quiet-note', role: 'status' });
    const form = h('form', { class: 'ref-form', novalidate: true },
      h('div', { class: 'ref-add-row' },
        h('div', { class: 'field ref-url-field' }, h('label', { for: 'ref-url' }, t('Referans linki')), urlInput),
        h('button', { type: 'submit', class: 'btn btn-primary' }, t('Əlavə et'))),
      h('small', { class: 'quiet-note' }, t('Instagram, TikTok, YouTube, LinkedIn. Yalnız açıq data.')),
      h('details', { class: 'v3-advanced' }, h('summary', {}, t('Kolleksiya və qeyd')),
        h('div', { class: 'v3-advanced-body' }, h('div', { class: 'field' }, h('label', { for: 'ref-collection' }, t('Kolleksiya')), colSel, newCol), h('div', { class: 'field' }, h('label', { for: 'ref-note' }, t('Qeyd')), note))),
      status);
    form.addEventListener('submit', async e => {
      e.preventDefault(); status.textContent = '';
      try {
        let collectionId = colSel.value === '__new' ? '' : colSel.value;
        if (colSel.value === '__new') { if (newCol.value.trim().length < 2) { status.textContent = t('Kolleksiya adını yaz.'); return; } collectionId = (await App.api('/api/v3/reference-collections', { method: 'POST', body: JSON.stringify({ name: newCol.value.trim() }) })).item.id; }
        const r = await App.api('/api/v3/references', { method: 'POST', body: JSON.stringify({ url: urlInput.value, collectionId, note: note.value }) });
        App.toast(`${t('Əlavə edildi')}: ${LABELS.platform[r.item.platform]} · ${t(TYPE[r.item.type] || r.item.type)}`);
        refs.data = null; await renderReferences();
        if (d.publicSourceAvailable && r.item.status === 'saved') void fetchRef(r.item.id);
      } catch (err) { status.textContent = friendly(err).text; urlInput.focus(); }
    });
    const filters = h('div', { class: 'chip-row', role: 'group', 'aria-label': t('Kolleksiyalar') },
      h('button', { type: 'button', class: `chip${!refs.filter ? ' is-selected' : ''}`, onclick: () => { refs.filter = ''; void renderReferences(); } }, `${t('Hamısı')} · ${d.items.length}`),
      d.collections.map(c => h('button', { type: 'button', class: `chip${refs.filter === c.id ? ' is-selected' : ''}`, onclick: () => { refs.filter = c.id; void renderReferences(); } }, `${c.name} · ${d.items.filter(i => i.collectionId === c.id).length}`)));
    const items = d.items.filter(i => !refs.filter || i.collectionId === refs.filter);
    refs.selected = new Set([...refs.selected].filter(id => d.items.some(i => i.id === id)));
    put(root, 
      h('div', { class: 'card-heading' }, h('div', {}, h('h2', {}, t('Referanslar')), h('p', {}, t('Açıq hesab və videolardan struktur öyrən.')))),
      !d.publicSourceAvailable ? stateBox('info', 'Data avtomatik yüklənmir', 'Apify qoşulmayıb. Linkləri yenə saxlaya bilərsən.') : null,
      form, d.collections.length ? filters : null,
      items.length ? h('div', { class: 'ref-grid' }, items.map(refCard)) : stateBox('empty', 'Hələ referans yoxdur', 'Yuxarıda link əlavə et.'),
      compareBox());
  }
  const AI_FIELDS = [['mainTopic', 'Əsas mövzu'], ['category', 'Kateqoriya'], ['hookStrategy', 'Hook strategiyası'], ['structure', 'Video strukturu'], ['captionApproach', 'Caption yanaşması'], ['ctaStrategy', 'CTA strategiyası'], ['transcriptInsights', 'Transkript']];
  function refCard(r) {
    const st = STATUS[r.status] || STATUS.saved;
    const checked = refs.selected.has(r.id);
    const a = r.analysis; const p = a?.stats ? Object.values(a.stats.byPlatform || {})[0] : null;
    const title = r.handle ? `@${r.handle}` : r.url.replace(/^https:\/\/(www\.)?/, '');
    const insight = a?.ai?.hookStrategy || a?.ai?.mainTopic || (p?.hooks?.[0] ? `${t('Əsas hook')}: ${label('hook', p.hooks[0].key)}` : '') || r.message || '';
    const canFetch = ['saved', 'unavailable', 'error'].includes(r.status);
    const remove = async () => {
      if (!await V3.confirm({ title: 'Referans silinsin?', confirmLabel: 'Sil', danger: true })) return;
      try { await App.api(`/api/v3/references/${encodeURIComponent(r.id)}`, { method: 'DELETE' }); refs.selected.delete(r.id); refs.data = null; void renderReferences(); } catch (e) { App.toast(friendly(e).text); }
    };
    return h('article', { class: `ref-card${checked ? ' is-selected' : ''}` },
      h('div', { class: 'ref-head' },
        h('span', { class: 'ref-thumb', 'aria-hidden': 'true' }, LABELS.glyph[r.platform]),
        h('div', { class: 'ref-title' }, h('a', { href: r.url, target: '_blank', rel: 'noopener noreferrer nofollow', class: 'ref-url', title: r.url }, title), h('small', {}, `${LABELS.platform[r.platform]} · ${t(TYPE[r.type] || r.type)}${r.itemCount ? ` · ${r.itemCount} ${t('kontent')}` : ''}`)),
        h('span', { class: `status-pill status-${st[1]}` }, t(st[0]))),
      insight ? h('p', { class: 'ref-insight', 'data-no-translate': a?.ai ? '' : null }, insight) : null,
      r.note ? h('p', { class: 'ref-note', 'data-no-translate': '' }, r.note) : null,
      a ? h('details', { class: 'v3-advanced ref-detail' }, h('summary', {}, t('Analiz')), h('div', { class: 'v3-advanced-body' },
        p ? h('div', { class: 'ref-stats' }, h('span', {}, `${t('Median ER')}: ${pct(p.engagementRate.median)}`), h('span', {}, `${t('Median baxış')}: ${fmt(p.medianViews)}`), p.hooks?.[0] ? h('span', {}, `${t('Əsas hook')}: ${label('hook', p.hooks[0].key)}`) : null, p.formats?.[0] ? h('span', {}, `${t('Format')}: ${label('format', p.formats[0].key)}`) : null) : null,
        a.ai ? h('dl', { class: 'ref-ai' }, AI_FIELDS.filter(([k]) => a.ai[k]).map(([k, l]) => [h('dt', {}, t(l)), h('dd', { 'data-no-translate': '' }, a.ai[k])])) : null,
        a.aiError ? h('p', { class: 'quiet-note' }, t(a.aiError)) : null,
        r.fetchedAt ? h('small', { class: 'quiet-note' }, `${t('Yeniləndi')}: ${dtStr(r.fetchedAt)}`) : null)) : null,
      h('div', { class: 'conn-actions' },
        h('label', { class: 'ref-check' }, h('input', { type: 'checkbox', checked, disabled: !r.itemCount, onchange: e => { e.target.checked ? refs.selected.add(r.id) : refs.selected.delete(r.id); void renderReferences(); } }), h('span', {}, t('Müqayisə'))),
        h('button', { type: 'button', class: 'btn btn-primary btn-small', onclick: () => mimoFromRefs([r.id]) }, t('Referansdan kontent yarat')),
        V3.menu(t('Əməliyyatlar'), [
          canFetch ? [t(r.status === 'saved' ? 'Datanı yüklə' : 'Yenidən yüklə'), () => fetchRef(r.id), { disabled: !refs.data.publicSourceAvailable }] : null,
          r.itemCount ? [t(a ? 'Yenidən analiz et' : 'Analiz et'), () => analyzeRef(r.id)] : null,
          [t('Sil'), remove, { danger: true }]])));
  }
  async function fetchRef(id) {
    App.toast('Açıq data yüklənir…');
    try { await App.api(`/api/v3/references/${encodeURIComponent(id)}/fetch`, { method: 'POST', body: '{}' }); App.toast('Referans datası hazırdır.'); }
    catch (e) { App.toast(friendly(e).text); }
    refs.data = null; void renderReferences();
  }
  async function analyzeRef(id) {
    App.toast('Analiz edilir…');
    try { await App.api(`/api/v3/references/${encodeURIComponent(id)}/analyze`, { method: 'POST', body: JSON.stringify({ language: lang() }) }); }
    catch (e) { App.toast(friendly(e).text); }
    refs.data = null; void renderReferences();
  }
  async function mimoFromRefs(ids) {
    const source = $('#ref-compare-source')?.value || refs.sources?.find(s => s.kind !== 'platform')?.key || '';
    try { await V3.openMimoWithContext({ referenceIds: ids, source, limit: 30, origin: 'references' }, { intro: false, guided: true }); }
    catch (e) { App.toast(friendly(e).text); }
  }
  function compareBox() {
    const box = h('section', { class: 'ref-compare' }, h('h3', {}, t('Referans və mənim kontentim')));
    if (!refs.sources?.length) { box.append(stateBox('info', 'Müqayisə üçün öz datan lazımdır', 'Profilini analiz et və ya CSV yüklə.', ['Profil analizi', () => App.showView('connections')])); return box; }
    const sel = h('select', { id: 'ref-compare-source' }, refs.sources.filter(s => s.kind !== 'platform').map(s => h('option', { value: s.key }, `${s.label} · ${s.itemCount}`)));
    const run = h('button', { type: 'button', class: 'btn btn-primary', disabled: !refs.selected.size }, `${t('Müqayisə et')} (${refs.selected.size})`);
    const out = h('div', { id: 'ref-compare-out', 'aria-live': 'polite' });
    run.addEventListener('click', async () => {
      run.disabled = true; put(out, skeleton(4));
      try { const r = await App.api('/api/v3/references/compare', { method: 'POST', body: JSON.stringify({ referenceIds: [...refs.selected], source: sel.value, language: lang() }) }); refs.compare = r.comparison; put(out, renderComparison(r.comparison, [...refs.selected])); }
      catch (e) { put(out, errorBox(e)); }
      finally { run.disabled = false; }
    });
    box.append(h('p', { class: 'quiet-note' }, t('Kartlarda “Müqayisə” seç.')), h('div', { class: 'ref-compare-row' }, h('div', { class: 'field' }, h('label', { for: 'ref-compare-source' }, t('Öz kontent mənbəyim')), sel), run), out);
    if (refs.compare) put(out, renderComparison(refs.compare, [...refs.selected]));
    return box;
  }
  function renderComparison(c, ids) {
    const d = c.deterministic;
    const shares = (title, a, b, kind) => { const keys = [...new Set([...Object.keys(a || {}), ...Object.keys(b || {})])]; return h('section', { class: 'ana-card' }, h('h4', {}, t(title)), h('table', { class: 'mini-table' }, h('thead', {}, h('tr', {}, h('th', {}, ''), h('th', {}, t('Mən')), h('th', {}, t('Referans')))), h('tbody', {}, keys.map(k => h('tr', {}, h('td', {}, label(kind, k)), h('td', {}, kind === 'hook' ? pct(a?.[k] ?? 0) : fmt(a?.[k] ?? 0)), h('td', {}, kind === 'hook' ? pct(b?.[k] ?? 0) : fmt(b?.[k] ?? 0))))))); };
    return h('div', { class: 'v3-stack' },
      h('p', { class: 'ana-source' }, `${t('Mənim nümunəm')}: ${d.ownSample} · ${t('referans nümunəsi')}: ${d.referenceSample} · ${t('median müddət')}: ${fmt(d.medianDurationOwn)} / ${fmt(d.medianDurationReference)} ${t('san.')}`),
      h('div', { class: 'ana-grid ana-grid-2' }, shares('Hook bölgüsü (%)', d.hookShareOwn, d.hookShareReference, 'hook'), shares('Mövzu bölgüsü (kontent sayı)', d.categoriesOwn, d.categoriesReference, 'category')),
      h('section', { class: 'ana-card' }, h('h4', {}, t('Hashtag yanaşmaları')), h('p', {}, `${t('Ortaq')}: ${d.hashtagOverlap.shared.map(x => `#${x}`).join(' ') || '—'}`), h('p', {}, `${t('Yalnız referansda')}: ${d.hashtagOverlap.referenceOnly.map(x => `#${x}`).join(' ') || '—'}`), h('p', { class: 'quiet-note' }, `${t('Oxşarlıq')}: ${d.hashtagOverlap.jaccard}%`)),
      c.ai ? h('section', { class: 'ana-card ana-insight' }, h('h4', {}, t('AI şərhi')), h('dl', { class: 'ref-ai' }, [['topicFit', 'Mövzu uyğunluğu'], ['hookDifferences', 'Hook fərqləri'], ['structureDifferences', 'Kontent strukturu'], ['formatDifferences', 'Formatlar'], ['hashtagApproach', 'Hashtag yanaşması'], ['brandVoiceNotes', 'Brend üslubu']].filter(([k]) => c.ai[k]).map(([k, l]) => [h('dt', {}, t(l)), h('dd', { 'data-no-translate': '' }, c.ai[k])])),
        c.ai.contentGaps?.length ? [h('h4', {}, t('Kontent boşluqları')), h('ul', {}, c.ai.contentGaps.map(x => h('li', { 'data-no-translate': '' }, x)))] : null,
        c.ai.ideas?.length ? [h('h4', {}, t('Yeni ideya imkanları')), h('ul', { class: 'idea-list' }, c.ai.ideas.map(x => h('li', { 'data-no-translate': '' }, h('b', {}, x.title), ` — ${x.angle}`, x.whyItFits ? h('small', {}, x.whyItFits) : null)))] : null) : h('p', { class: 'quiet-note' }, t(c.aiError || '')),
      h('button', { type: 'button', class: 'btn btn-primary', onclick: () => mimoFromRefs(ids) }, t('Referansdan kontent yarat')));
  }

  // ----------------------------------------------------------------- reports
  const rep = { tab: 'overview', filters: { memberId: '', campaignId: '', category: '' } };
  let reportRequest = 0;
  async function renderReports() {
    const root = $('#v3-reports'); if (!root || !App.state.user) return;
    const request = ++reportRequest;
    put(root, skeleton(6));
    const { reportPeriod: period, reportPlatform: platform, reportFrom: from, reportTo: to } = App.state;
    const qs = new URLSearchParams(Object.entries({ ...rep.filters, period, from, to, platform }).filter(([, v]) => v)).toString();
    let data, usage;
    try { [data, usage] = await Promise.all([App.api(`/api/v3/reports/overview?${qs}`), App.api(`/api/v3/usage?${new URLSearchParams({ from, to, period })}`).catch(() => null)]); }
    catch (e) { if (request === reportRequest) put(root, errorBox(e, renderReports)); return; }
    if (request !== reportRequest || !App.state.user) return;
    const team = data.team;
    const f = rep.filters;
    const input = (id, key, lbl, value) => { const el = h('input', { id, type: 'date', value }); el.addEventListener('change', () => App.setReportFilters({ [key]: el.value })); return h('div', { class: 'field' }, h('label', { for: id }, t(lbl)), el); };
    const select = (id, key, lbl, options) => { const el = h('select', { id }, h('option', { value: '' }, t('Hamısı')), options.map(([v, l]) => h('option', { value: v, selected: f[key] === v }, l))); el.addEventListener('change', () => { f[key] = el.value; void renderReports(); }); return h('div', { class: 'field' }, h('label', { for: id }, t(lbl)), el); };
    const filterBar = h('div', { class: 'report-filters' }, input('rf-from', 'from', 'Başlanğıc', from), input('rf-to', 'to', 'Son', to), select('rf-category', 'category', 'Kontent kateqoriyası', Object.keys(LABELS.category).map(k => [k, label('category', k)])),
      team && data.members ? select('rf-member', 'memberId', 'Əməkdaş', data.members.map(m => [m.userId, m.name])) : null,
      team ? select('rf-campaign', 'campaignId', 'Kampaniya', (data.campaigns || []).map(c => [c.id, c.title])) : null);
    const kpi = (k, v, note) => h('article', { class: 'kpi-card' }, h('span', {}, t(k)), h('strong', {}, v), note ? h('small', {}, t(note)) : null);
    const ana = data.content.analytics;
    const perPlatform = ana ? h('div', { class: 'table-wrap' }, h('table', {}, h('thead', {}, h('tr', {}, ['Platforma', 'Kontent', 'Ümumi baxış', 'Median ER', 'Median baxış'].map(x => h('th', {}, t(x))))), h('tbody', {}, ana.platforms.map(p => { const x = ana.byPlatform[p]; return h('tr', {}, h('td', {}, p), h('td', {}, fmt(x.sampleSize)), h('td', {}, x.availability.views ? fmt(x.totals.views) : t('Əlçatan deyil')), h('td', {}, pct(x.engagementRate.median)), h('td', {}, x.availability.views ? fmt(x.medianViews) : '—')); })))) : null;
    const top = ana ? ana.platforms.flatMap(p => ana.byPlatform[p].top.slice(0, 3)) : [];
    const cats = ana ? Object.values(ana.byPlatform).flatMap(p => p.categories) : [];
    const catAgg = Object.values(cats.reduce((acc, c) => { (acc[c.key] ||= { key: c.key, count: 0 }).count += c.count; return acc; }, {})).sort((a, b) => b.count - a.count);
    const weeks = data.activity.postsByWeek; const maxW = Math.max(1, ...weeks.map(w => w.posts));
    const recs = [];
    if (ana) for (const [p, x] of Object.entries(ana.byPlatform)) {
      for (const tr of x.traits.slice(0, 2)) recs.push(`${p}: ${tr.type === 'hook' ? `${t('uğurlu kontentlərində')} “${label('hook', tr.value)}” ${t('hook-u daha çox istifadə olunub — bu yanaşmanı davam etdir.')}` : tr.type === 'hashtag' ? `#${tr.value} ${t('uğurlu kontentlərdə daha tez-tez görünür.')}` : t(tr.value === 'shorter' ? 'uğurlu videoların daha qısadır.' : 'uğurlu videoların daha uzundur.')}`);
      for (const g of x.gaps.slice(0, 2)) recs.push(`${p}: ${g.kind === 'category' ? label('category', g.key) : g.kind === 'format' ? label('format', g.key) : label('hook', g.key)} ${t('yaxşı nəticə verir, amma az istifadə olunub — daha çox sına.')}`);
    }
    const sections = [
      h('section', { class: 'workspace-card' },
        h('div', { class: 'card-heading' }, h('div', {}, h('h2', {}, t(team ? 'Komanda nəticələri' : 'Sənin nəticələrin')), h('p', {}, t('Yalnız real data. Əlçatan olmayanlar qeyd olunur.'))), h('span', { class: 'pill' }, t(LABELS.accountType[data.accountType]))),
        filterBar,
        h('div', { class: 'kpi-grid' },
          kpi('Kontent sayı', fmt(data.content.items), data.content.platforms.length ? data.content.platforms.join(', ') : 'Data yoxdur'),
          kpi('Hazırlanmış kontentlər', fmt(data.production.ideas + data.production.scheduled), `${data.production.scheduled} ${t('planlaşdırılıb')} · ${data.production.published} ${t('dərc edilib')}`),
          kpi('İstifadə edilmiş AI krediti', fmt(data.credits.used), `${fmt(data.credits.inputTokens + data.credits.outputTokens)} ${t('token')}${data.credits.failed ? ` · ${data.credits.failed} ${t('uğursuz (pulsuz)')}` : ''}`),
          kpi('Mimo analizləri', fmt(data.mimo.analyses), `${data.mimo.conversations} ${t('söhbət')}`)),
        !data.content.items ? stateBox('empty', 'Bu filtrə uyğun data yoxdur', 'Profilini analiz et və ya CSV yüklə.', ['Profil analizi', () => App.showView('connections')]) : null,
        perPlatform ? [h('h3', { class: 'v3-subhead' }, t('Platformalar üzrə')), perPlatform] : null,
        h('div', { class: 'ana-grid ana-grid-2' },
          top.length ? h('section', { class: 'ana-card' }, h('h4', {}, t('Ən uğurlu kontentlər')), h('ol', { class: 'content-list' }, top.map(i => h('li', { class: 'content-row' }, h('div', { class: 'content-row-main' }, h('b', { 'data-no-translate': '' }, i.title), h('small', {}, `${i.platform} · ${dateStr(i.publishedAt)}`)), h('div', { class: 'content-row-stats' }, h('span', {}, `ER ${pct(i.engagementRate)}`)))))) : null,
          catAgg.length ? h('section', { class: 'ana-card' }, h('h4', {}, t('Kontent kateqoriyaları')), h('ul', { class: 'bar-list' }, catAgg.slice(0, 7).map(c => h('li', {}, h('span', { class: 'bar-label' }, label('category', c.key)), h('span', { class: 'bar-track' }, h('i', { style: `width:${c.count / catAgg[0].count * 100}%` })), h('span', { class: 'bar-value' }, fmt(c.count)))))) : null,
          weeks.length ? h('section', { class: 'ana-card' }, h('h4', {}, t('Paylaşım aktivliyi (həftəlik)')), h('div', { class: 'week-bars', role: 'img', 'aria-label': t('Həftəlik paylaşım sayı') }, weeks.map(w => h('span', { title: `${w.week}: ${w.posts}`, style: `--h:${w.posts / maxW * 100}%` }, h('i'))))) : null,
          !team ? h('section', { class: 'ana-card ana-insight' }, h('h4', {}, t('Şəxsi inkişaf tövsiyələri')), recs.length ? h('ul', {}, recs.map(r => h('li', {}, r))) : h('p', { class: 'ana-hint' }, t(ana ? 'Datanda hələ aydın model tapılmadı.' : 'Tövsiyələr üçün ən azı 8 kontentlik data lazımdır.'))) : null,
          data.connections.length ? h('section', { class: 'ana-card' }, h('h4', {}, t('Qoşulmuş sosial hesablar')), h('ul', { class: 'plain-list' }, data.connections.map(c => h('li', {}, `${LABELS.platform[c.platform]} · ${c.handle ? `@${c.handle}` : c.name} · ${c.lastSyncAt ? dtStr(c.lastSyncAt) : t('sinxronizasiya edilməyib')}`)))) : null))
    ];
    const tabOf = new Map();
    if (usage && Object.keys(usage.byFeature || {}).length) sections.push(h('section', { class: 'workspace-card' }, h('h3', {}, t('AI kredit istifadəsi')), h('p', { class: 'quiet-note' }, t(usage.creditRule)), h('div', { class: 'table-wrap' }, h('table', {}, h('thead', {}, h('tr', {}, ['Funksiya', 'Kredit', 'Sorğu', 'Uğursuz', 'Token (giriş/çıxış)'].map(x => h('th', {}, t(x))))), h('tbody', {}, Object.entries(usage.byFeature).map(([k, v]) => h('tr', {}, h('td', {}, k), h('td', {}, fmt(v.credits)), h('td', {}, fmt(v.requests)), h('td', {}, fmt(v.failed)), h('td', {}, `${fmt(v.inputTokens)} / ${fmt(v.outputTokens)}`))))))));
    if (team) {
      const names = Object.fromEntries((data.clients || []).map(c => [c.id, c.name]));
      const table = (title, heads, rows, empty) => h('section', { class: 'workspace-card' }, h('h3', {}, t(title)), rows.length ? h('div', { class: 'table-wrap' }, h('table', {}, h('thead', {}, h('tr', {}, heads.map(x => h('th', {}, t(x))))), h('tbody', {}, rows))) : stateBox('empty', empty, ''));
      const mark = tab => tabOf.set(sections[sections.length - 1], tab);
      if (sections.length > 1) tabOf.set(sections[1], 'credits');
      sections.push(table('Müştəri performansı', ['Müştəri', 'Kontent', 'Median ER', 'Ümumi baxış', 'Hazırlanmış', 'Kredit', 'Hesab'], (data.clients || []).map(c => h('tr', {}, h('td', { 'data-label': t('Müştəri') }, c.name), h('td', {}, fmt(c.posts)), h('td', {}, pct(c.medianEngagementRate)), h('td', {}, c.views === null ? t('Əlçatan deyil') : fmt(c.views)), h('td', {}, fmt(c.contentCreated)), h('td', {}, fmt(c.credits)), h('td', {}, fmt(c.accounts)))), 'Hələ müştəri yoxdur'));
      mark('clients');
      if (data.members) sections.push(table('Komanda fəaliyyəti', ['Əməkdaş', 'Rol', 'AI krediti', 'Hazırladığı kontent', 'Kampaniya', 'Müştərilər'], data.members.map(m => h('tr', {}, h('td', {}, m.name), h('td', {}, t(LABELS.role[m.role] || m.role)), h('td', {}, fmt(m.credits)), h('td', {}, fmt(m.contentCreated)), h('td', {}, fmt(m.campaigns)), h('td', {}, m.role === 'owner' || ['admin', 'manager'].includes(m.role) ? t('Hamısı') : (m.clientIds.map(id => names[id]).filter(Boolean).join(', ') || '—')))), 'Üzv yoxdur'));
      if (data.members) mark('team');
      if (data.access) sections.push(table('Sosial hesablara çıxış', ['Hesab', 'Müştəri', 'Çıxışı olanlar'], data.access.map(a => h('tr', {}, h('td', {}, `${LABELS.platform[a.platform]} · ${a.name}`), h('td', {}, names[a.clientId] || '—'), h('td', {}, a.members.map(m => `${m.name}${m.canManage ? ` (${t('idarə edir')})` : ''}`).join(', ')))), 'Qoşulmuş hesab yoxdur'));
      if (data.access) mark('access');
      sections.push(table('Kampaniyalar', ['Kampaniya', 'Müştəri', 'Status', 'Yaradan', 'Tarix', 'Plandakı kontent'], (data.campaigns || []).map(c => h('tr', {}, h('td', {}, c.title), h('td', {}, names[c.clientId] || '—'), h('td', {}, c.status), h('td', {}, c.createdBy), h('td', {}, dateStr(c.createdAt)), h('td', {}, fmt(c.contentItems)))), 'Bu dövrdə kampaniya yoxdur'));
      mark('clients');
      if (data.auditLog?.length) sections.push(h('section', { class: 'workspace-card' }, h('h3', {}, t('Fəaliyyət tarixçəsi')), h('ul', { class: 'activity-list' }, data.auditLog.map(l => h('li', {}, h('time', { datetime: l.createdAt }, dtStr(l.createdAt)), h('b', {}, l.userName), h('span', {}, t(ACTION[l.action] || l.action)))))));
      if (data.auditLog?.length) mark('activity');
    }
    if (!team) { put(root, ...sections); return; }
    // Agency/team view: the same sections, grouped into tabs (no data hidden).
    const TABS = [['overview', 'Ümumi'], ['clients', 'Müştərilər'], ['team', 'Komanda'], ['credits', 'Kredit'], ['access', 'Səlahiyyətlər'], ['activity', 'Fəaliyyət']]
      .filter(([k]) => k === 'overview' || sections.some(sec => tabOf.get(sec) === k));
    if (!TABS.some(([k]) => k === rep.tab)) rep.tab = 'overview';
    const panels = TABS.map(([k]) => h('div', { class: 'report-panel', id: `report-panel-${k}`, role: 'tabpanel', 'aria-labelledby': `report-tab-${k}`, hidden: k !== rep.tab }, sections.filter(sec => (tabOf.get(sec) || 'overview') === k)));
    const selectTab = k => { rep.tab = k; tabs.querySelectorAll('[role=tab]').forEach(b => { const on = b.dataset.tab === k; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; b.classList.toggle('is-selected', on); }); panels.forEach(pn => { pn.hidden = pn.id !== `report-panel-${k}`; }); };
    const tabs = h('div', { class: 'segmented report-tabs', role: 'tablist', 'aria-label': t('Hesabat bölmələri') }, TABS.map(([k, l]) => h('button', { type: 'button', role: 'tab', id: `report-tab-${k}`, 'data-tab': k, 'aria-controls': `report-panel-${k}`, 'aria-selected': String(k === rep.tab), tabindex: k === rep.tab ? '0' : '-1', class: k === rep.tab ? 'is-selected' : '', onclick: () => selectTab(k) }, t(l))));
    tabs.addEventListener('keydown', e => { if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return; e.preventDefault(); const keys = TABS.map(([k]) => k); let i = keys.indexOf(rep.tab); i = e.key === 'Home' ? 0 : e.key === 'End' ? keys.length - 1 : (i + (e.key === "ArrowRight" ? 1 : -1) + keys.length) % keys.length; selectTab(keys[i]); tabs.querySelector(`[data-tab="${keys[i]}"]`).focus(); });
    put(root, tabs, ...panels);
  }
  const ACTION = { 'member.added': 'komandaya üzv əlavə etdi', 'member.updated': 'üzvün rolunu/çıxışını dəyişdi', 'member.removed': 'üzvü çıxardı', 'member.left': 'iş məkanından çıxdı', 'client.created': 'müştəri yaratdı', 'client.updated': 'müştərini yenilədi', 'social.connected': 'sosial hesab qoşdu', 'social.disconnected': 'sosial hesab bağlantısını kəsdi', 'social.sync_started': 'sinxronizasiya başlatdı', 'social.assigned': 'hesabı müştəriyə bağladı', 'mimo.content_generated': 'Mimo ilə kontent hazırladı', 'reference.added': 'referans əlavə etdi', 'workspace.updated': 'iş məkanı ayarlarını dəyişdi' };

  // ---------------------------------------------- workspace / team management
  async function renderWorkspace() {
    const root = $('#v3-workspace'); if (!root || !App.state.user) return;
    const b = V3.boot || await V3.loadBoot();
    if (!b?.workspace?.isTeam) { put(root, h('section', { class: 'workspace-card' }, stateBox('locked', 'Komanda hesabları üçündür', 'Tənzimləmələrdə hesab tipini dəyiş.', ['Tənzimləmələr', () => App.showView('settings')]))); return; }
    put(root, skeleton(5));
    let members = null, clients;
    try { [members, clients] = await Promise.all([V3.can('members.view') ? App.api('/api/v3/workspace/members') : Promise.resolve(null), App.api('/api/v3/clients')]); }
    catch (e) { put(root, errorBox(e, renderWorkspace)); return; }
    const allClients = clients.items;
    const clientBoxes = (selected = [], name) => h('fieldset', { class: 'client-access' }, h('legend', {}, t('Müştəri çıxışı')), allClients.length ? allClients.map(c => h('label', {}, h('input', { type: 'checkbox', name, value: c.id, checked: selected.includes(c.id) }), c.name)) : h('small', {}, t('Hələ müştəri yoxdur.')));
    const canManage = V3.can('members.manage'), canRoles = V3.can('permissions.manage');
    const assignable = (members?.assignableRoles || []).filter(r => r !== 'admin' || b.role === 'owner');
    const sections = [h('section', { class: 'workspace-card' }, h('h2', { 'data-no-translate': '' }, b.workspace.name), h('p', { class: 'page-description' }, `${t(LABELS.accountType[b.workspace.accountType])} · ${t('sənin rolun')}: ${t(LABELS.role[b.role])}`))];
    // Clients
    const clientForm = V3.can('clients.manage') ? h('form', { class: 'inline-form' }, h('input', { name: 'name', maxlength: 120, required: true, placeholder: t('Müştəri adı (məs. IT Academy)'), 'aria-label': t('Müştəri adı') }), h('button', { type: 'submit', class: 'btn btn-primary btn-small' }, t('Müştəri əlavə et +'))) : null;
    clientForm?.addEventListener('submit', async e => { e.preventDefault(); try { await App.api('/api/v3/clients', { method: 'POST', body: JSON.stringify({ name: e.target.name.value }) }); await V3.loadBoot(); void renderWorkspace(); App.toast('Müştəri əlavə edildi.'); } catch (err) { App.toast(friendly(err).text); } });
    sections.push(h('section', { class: 'workspace-card' }, h('h3', {}, t('Müştərilər')), clientForm, allClients.length ? h('ul', { class: 'plain-list client-list' }, allClients.map(c => h('li', {}, h('b', {}, c.name), h('span', { class: `status-pill status-${c.status === 'active' ? 'ok' : 'muted'}` }, t(c.status === 'active' ? 'Aktiv' : 'Arxiv')), V3.can('clients.manage') ? h('button', { type: 'button', class: 'text-button', onclick: async () => { await App.api(`/api/v3/clients/${c.id}`, { method: 'PATCH', body: JSON.stringify({ status: c.status === 'active' ? 'archived' : 'active' }) }).catch(err => App.toast(friendly(err).text)); await V3.loadBoot(); void renderWorkspace(); } }, t(c.status === 'active' ? 'Arxivlə' : 'Aktivləşdir')) : null))) : stateBox('empty', 'Hələ müştəri yoxdur', 'Agentlik hesabında hər müştərinin datası ayrıca saxlanılır.')));
    // Members
    if (members) {
      const invite = canManage ? h('form', { class: 'invite-form' },
        h('div', { class: 'field' }, h('label', { for: 'inv-user' }, t('İstifadəçi adı')), h('input', { id: 'inv-user', name: 'username', required: true, maxlength: 33, placeholder: '@username' })),
        h('div', { class: 'field' }, h('label', { for: 'inv-role' }, t('Rol')), h('select', { id: 'inv-role', name: 'role' }, assignable.map(r => h('option', { value: r, selected: r === 'content_creator' }, t(LABELS.role[r]))))),
        clientBoxes([], 'inv-client'), h('button', { type: 'submit', class: 'btn btn-primary' }, t('Üzv əlavə et +'))) : null;
      invite?.addEventListener('submit', async e => { e.preventDefault(); const fd = new FormData(e.target); try { await App.api('/api/v3/workspace/members', { method: 'POST', body: JSON.stringify({ username: fd.get('username'), role: fd.get('role'), clientIds: fd.getAll('inv-client') }) }); App.toast('Üzv əlavə edildi.'); void renderWorkspace(); } catch (err) { App.toast(friendly(err).text); } });
      const rows = members.items.map(m => {
        const editable = canRoles && m.role !== 'owner' && m.userId !== App.state.user.id && assignable.includes(m.role);
        const roleSel = editable ? h('select', { 'aria-label': `${m.name}: ${t('Rol')}` }, assignable.map(r => h('option', { value: r, selected: r === m.role }, t(LABELS.role[r])))) : h('span', {}, t(LABELS.role[m.role]));
        const access = editable && !['admin', 'manager'].includes(m.role) ? clientBoxes(m.clientIds, `acc-${m.userId}`) : h('small', {}, ['owner', 'admin', 'manager'].includes(m.role) ? t('Bütün müştərilər') : (m.clientIds.map(id => allClients.find(c => c.id === id)?.name).filter(Boolean).join(', ') || '—'));
        const save = editable ? h('button', { type: 'button', class: 'btn btn-outline btn-small', onclick: async e => { const row = e.target.closest('tr'); try { await App.api(`/api/v3/workspace/members/${m.userId}`, { method: 'PATCH', body: JSON.stringify({ role: roleSel.value, clientIds: $$('input[type=checkbox]:checked', row).map(x => x.value) }) }); App.toast('Yadda saxlanıldı.'); void renderWorkspace(); } catch (err) { App.toast(friendly(err).text); } } }, t('Saxla')) : null;
        const remove = canManage && m.role !== 'owner' && m.userId !== App.state.user.id ? h('button', { type: 'button', class: 'btn btn-outline btn-small', onclick: async () => { if (!await V3.confirm({ title: 'Üzv çıxarılsın?', confirmLabel: 'Çıxar', danger: true })) return; try { await App.api(`/api/v3/workspace/members/${m.userId}`, { method: 'DELETE' }); void renderWorkspace(); } catch (err) { App.toast(friendly(err).text); } } }, t('Çıxar')) : null;
        return h('tr', {}, h('td', {}, h('b', {}, m.name), h('small', {}, ` @${m.username}`)), h('td', {}, roleSel), h('td', {}, access), h('td', { class: 'row-actions' }, save, remove));
      });
      sections.push(h('section', { class: 'workspace-card' }, h('h3', {}, t('Komanda üzvləri və icazələr')), h('p', { class: 'quiet-note' }, t('İcazələr serverdə yoxlanılır. Yaradıcı yalnız öz müştərilərini görür.')), invite,
        h('div', { class: 'table-wrap' }, h('table', {}, h('thead', {}, h('tr', {}, ['Üzv', 'Rol', 'Müştəri çıxışı', ''].map(x => h('th', {}, t(x))))), h('tbody', {}, rows))),
        h('details', { class: 'v3-tech' }, h('summary', {}, t('Rollar və icazələr cədvəli')), h('div', { class: 'table-wrap' }, h('table', { class: 'mini-table' }, h('thead', {}, h('tr', {}, h('th', {}, t('İcazə')), members.roles.map(r => h('th', {}, t(LABELS.role[r]))))), h('tbody', {}, [...new Set(Object.values(members.matrix).flat())].sort().map(p => h('tr', {}, h('td', {}, PERM[p] ? t(PERM[p]) : p), members.roles.map(r => h('td', { 'aria-label': members.matrix[r].includes(p) ? t('var') : t('yoxdur') }, members.matrix[r].includes(p) ? '✓' : '·'))))))))));
    }
    put(root, ...sections);
  }
  const PERM = { 'workspace.manage': 'İş məkanının idarəsi', 'members.manage': 'Komanda üzvlərinin idarəsi', 'members.view': 'Komandaya baxış', 'permissions.manage': 'İcazə dəyişiklikləri', 'clients.manage': 'Müştərilərin idarəsi', 'clients.access_all': 'Bütün müştərilərə çıxış', 'social.connect': 'Sosial hesabların qoşulması', 'social.view': 'Sosial hesablara baxış', 'content.create': 'Kontent yaratmaq', 'content.edit': 'Kontent redaktəsi', 'content.approve': 'Kontent təsdiqi', 'content.view': 'Kontentə baxış', 'ai.use': 'AI istifadəsi', 'reports.view': 'Hesabatlara baxış', 'credits.view': 'Kredit istifadəsinə baxış', 'billing.view': 'Billing məlumatları', 'activity.view': 'Fəaliyyət tarixçəsi' };

  window.addEventListener('signal:view', ({ detail }) => {
    if (detail.name === 'reports') void renderReports();
    if (detail.name === 'workspace') void renderWorkspace();
    if (detail.name === 'trends' && !$('#v3-references')?.hidden) void renderReferences();
  });
  window.addEventListener('signal:scope', () => { refs.data = null; if ($('#view-reports')?.classList.contains('is-active')) void renderReports(); });
  window.addEventListener('signal:report-filters', () => { if ($('#view-reports')?.classList.contains('is-active')) void renderReports(); });
  window.addEventListener('signal:logout', () => { ++reportRequest; refs.data = null; refs.compare = null; refs.selected.clear(); });
  Object.assign(V3, { renderReports, renderReferences, renderWorkspace, showTrendsTab });
})();
