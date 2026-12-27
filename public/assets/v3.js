/* Signal Studio 3.0 — core UI: workspace bootstrap, navigation, onboarding,
   Content Lab (forecast + optimisation), Platform connections hub and the
   account analytics dashboard. All numbers rendered here come from the API;
   nothing is generated or estimated in the browser. */
(() => {
  'use strict';
  const App = window.SignalApp;
  if (!App) return;
  const $ = (s, b = document) => b.querySelector(s);
  const $$ = (s, b = document) => [...b.querySelectorAll(s)];
  // Leave the source on each node. The shared renderer can then switch
  // previously mounted controls again, including those added after login.
  const t = v => String(v ?? '');
  const locale = () => window.SignalLocale?.numberLocale?.() || document.documentElement.lang;
  const LS = { get(k, d = '') { try { return localStorage.getItem(k) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* storage unavailable */ } } };

  // h('div', {class:'x', onclick}, 'text', child) — safe DOM builder (text via textContent).
  function h(tag, props = {}, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'dataset') Object.assign(el.dataset, v);
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'html') el.innerHTML = v; // only used with renderMarkdownLite (escaped)
      else if (v === true) el.setAttribute(k, '');
      else el.setAttribute(k, String(v));
    }
    for (const c of children.flat(Infinity)) { if (c === null || c === undefined || c === false) continue; el.append(c instanceof Node ? c : document.createTextNode(String(c))); }
    return el;
  }
  // replaceChildren() that skips null/false from conditional rendering.
  const put = (el, ...children) => { if (el) el.replaceChildren(...children.flat(Infinity).filter(c => c !== null && c !== undefined && c !== false)); };
  const fmt = n => (n === null || n === undefined || !Number.isFinite(Number(n)) ? '—' : new Intl.NumberFormat(locale(), { maximumFractionDigits: 1 }).format(Number(n)));
  const pct = n => (n === null || n === undefined || !Number.isFinite(Number(n)) ? '—' : `${Number(n).toLocaleString(locale(), { maximumFractionDigits: 2 })}%`);
  const pad = n => String(n).padStart(2, '0');
  const dateStr = v => { const d = new Date(v); return !v || Number.isNaN(d.getTime()) ? '—' : `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`; };
  const dtStr = v => { const d = new Date(v); return !v || Number.isNaN(d.getTime()) ? '—' : `${dateStr(v)} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const rid = () => (window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`);

  const LABELS = {
    platform: { instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube', facebook: 'Facebook', linkedin: 'LinkedIn', pinterest: 'Pinterest' },
    glyph: { instagram: '◎', tiktok: '♪', youtube: '▶', facebook: 'f', linkedin: 'in', Instagram: '◎', TikTok: '♪', YouTube: '▶', Facebook: 'f', LinkedIn: 'in', pinterest: 'P', Pinterest: 'P' },
    hook: { question: 'Sual', number_list: 'Rəqəm / siyahı', how_to: 'Necə etməli', mistake_warning: 'Səhv / xəbərdarlıq', direct_address: 'Birbaşa müraciət', personal_story: 'Şəxsi hekayə', bold_statement: 'Cəsur iddia', none: 'Hook yoxdur' },
    format: { short_video: 'Qısa video', long_video: 'Uzun video', carousel: 'Karusel', image: 'Şəkil', text_post: 'Mətn paylaşımı', unknown: 'Naməlum format', single_post: 'Tək post' },
    category: { scholarship_study_abroad: 'Təqaüd və xaricdə təhsil', it_technology: 'IT və texnologiya', education: 'Təhsil', business_marketing: 'Biznes və marketinq', career: 'Karyera', finance: 'Maliyyə', health_fitness: 'Sağlamlıq və idman', food: 'Yemək', travel: 'Səyahət', lifestyle: 'Həyat tərzi', entertainment_humor: 'Əyləncə və yumor', product_promo: 'Məhsul və kampaniya', news_events: 'Xəbər və tədbirlər', other: 'Digər' },
    weekday: { mon: 'Bazar ertəsi', tue: 'Çərşənbə axşamı', wed: 'Çərşənbə', thu: 'Cümə axşamı', fri: 'Cümə', sat: 'Şənbə', sun: 'Bazar' },
    metric: { views: 'Baxış', likes: 'Bəyənmə', comments: 'Şərh', shares: 'Paylaşım', saves: 'Saxlama' },
    note: { small_sample: 'Seçim kiçikdir (10-dan az kontent) — nəticələri ehtiyatla şərh et.', dates_unavailable: 'Paylaşım tarixləri yoxdur — vaxt analizi aparılmadı.', transcripts_unavailable: 'Transkript yoxdur — danışıq analizi yalnız caption-lara əsaslanır.' },
    role: { owner: 'Sahib', admin: 'Admin', manager: 'Menecer', editor: 'Redaktor', content_creator: 'Kontent yaradıcı', viewer: 'İzləyici' },
    accountType: { individual: 'Şəxsi bloq / fərdi yaradıcı', agency: 'Marketinq agentliyi', business: 'Biznes komandası' }
  };
  const label = (group, key) => t(LABELS[group]?.[key] || String(key || '—').replace(/_/g, ' '));

  // Friendly error presentation (no raw technical messages).
  function friendly(error) {
    const code = error?.code || '';
    if (code === 'plan_ai_limit') return { title: 'Gündəlik AI limitin dolub', text: 'Sabah yenidən istifadə edə və ya planını yeniləyərək limiti artıra bilərsən.', action: ['Planlara bax', () => App.showView('billing')] };
    if (code === 'permission_denied' || error?.status === 403) return { title: 'İcazən yoxdur', text: 'Bu əməliyyat üçün iş məkanında icazən yoxdur. İş məkanının sahibi və ya admini ilə əlaqə saxla.' };
    if (error?.status === 429) return { title: 'Bir az gözlə', text: error.message || 'Sorğu limitinə çatdın. Bir neçə dəqiqə sonra yenidən cəhd et.' };
    if (!error?.status) return { title: 'Bağlantı yoxdur', text: 'İnternet bağlantını yoxla və yenidən cəhd et.' };
    return { title: 'Alınmadı', text: error?.message || 'Əməliyyat tamamlanmadı. Yenidən cəhd et.' };
  }
  function stateBox(kind, title, text, action) {
    return h('div', { class: `v3-state v3-state-${kind}`, role: kind === 'error' ? 'alert' : 'status' },
      h('span', { class: 'v3-state-icon', 'aria-hidden': 'true' }, { empty: '○', error: '!', loading: '', locked: '⌁', info: 'i' }[kind] || 'i'),
      h('div', {}, h('b', {}, t(title)), text ? h('p', {}, t(text)) : null),
      action ? h('button', { type: 'button', class: 'btn btn-outline btn-small', onclick: action[1] }, t(action[0])) : null);
  }
  const errorBox = (error, retry) => { const f = friendly(error); return stateBox('error', f.title, f.text, f.action || (retry ? ['Yenidən cəhd et', retry] : null)); };
  const skeleton = (rows = 3) => h('div', { class: 'v3-skeleton', 'aria-busy': 'true', 'aria-label': t('Yüklənir…') }, Array.from({ length: rows }, () => h('i')));

  // Confirm dialog for destructive actions (native <dialog>: focus trap + Escape).
  function confirmDialog({ title, text = '', confirmLabel = 'Təsdiqlə', danger = false } = {}) {
    return new Promise(resolve => {
      const dlg = h('dialog', { class: 'v3-dialog v3-confirm', 'aria-labelledby': 'v3-confirm-title' });
      let result = false;
      dlg.append(h('form', { method: 'dialog', class: 'v3-dialog-body' }, h('h3', { id: 'v3-confirm-title' }, t(title)), text ? h('p', {}, t(text)) : null,
        h('div', { class: 'v3-dialog-actions' }, h('button', { type: 'submit', class: 'btn btn-outline', value: 'cancel', autofocus: true }, t('Ləğv et')), h('button', { type: 'submit', class: danger ? 'btn btn-danger' : 'btn btn-primary', value: 'ok', onclick: () => { result = true; } }, t(confirmLabel)))));
      dlg.addEventListener('close', () => { dlg.remove(); resolve(result); });
      document.body.append(dlg); dlg.showModal();
    });
  }
  // Overflow menu built on <details>: closes on outside click, Escape and selection.
  function menu(label, items) {
    const d = h('details', { class: 'v3-menu' }, h('summary', { class: 'v3-menu-trigger', 'aria-label': label, title: label }, h('span', { 'aria-hidden': 'true' }, '⋯')),
      h('div', { class: 'v3-menu-panel', role: 'menu' }, items.filter(Boolean).map(([text, fn, opts = {}]) => h('button', { type: 'button', role: 'menuitem', class: `v3-menu-item${opts.danger ? ' is-danger' : ''}`, disabled: opts.disabled, onclick: () => { d.open = false; fn(); } }, t(text)))));
    return d;
  }
  document.addEventListener('click', e => { $$('details.v3-menu[open]').forEach(d => { if (!d.contains(e.target)) d.open = false; }); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') $$('details.v3-menu[open]').forEach(d => { d.open = false; d.querySelector('summary')?.focus(); }); });
  // Keep an opened menu inside the viewport (flip left/up when needed).
  document.addEventListener('toggle', e => { const d = e.target; if (!(d instanceof HTMLDetailsElement) || !d.classList.contains('v3-menu') || !d.open) return; const panel = d.querySelector('.v3-menu-panel'); panel.classList.remove('flip-x', 'flip-y'); const r = panel.getBoundingClientRect(); if (r.right > innerWidth - 8) panel.classList.add('flip-x'); if (r.bottom > innerHeight - 8) panel.classList.add('flip-y'); }, true);

  // ------------------------------------------------------------------ core
  const V3 = window.SignalV3 = {
    h, put, t, fmt, pct, confirm: confirmDialog, menu, dateStr, dtStr, rid, label, LABELS, friendly, stateBox, errorBox, skeleton,
    boot: null, clientId: LS.get('signalV3Client', ''), sources: null,
    can(p) { return Boolean(this.boot?.permissions?.includes(p)); },
    scopeHeaders() { return this.clientId && this.boot?.workspace?.isTeam ? { 'X-Client-Id': this.clientId } : {}; },
    async loadBoot() {
      try { this.boot = await App.api('/api/v3/bootstrap'); }
      catch { this.boot = null; }
      applyBoot(); return this.boot;
    },
    async loadSources(force = false) {
      if (this.sources && !force) return this.sources;
      try { this.sources = (await App.api('/api/v3/content/sources')).items || []; } catch { this.sources = []; }
      return this.sources;
    },
    // Hand selected data to Mimo and open a new conversation with that context.
    async openMimoWithContext(body, { intro = true, guided = false } = {}) {
      const result = await App.api('/api/v3/mimo/contexts', { method: 'POST', body: JSON.stringify(body) });
      App.state.mimoContextId = result.context.id; App.state.mimoConversationId = '';
      // The unified Mimo panel opens in place — no page navigation.
      window.dispatchEvent(new CustomEvent('signal:mimo-context', { detail: { context: result.context, intro, guided } }));
      return result.context;
    }
  };

  function applyBoot() {
    const b = V3.boot;
    const team = Boolean(b?.workspace?.isTeam);
    $$('.v3-team-only').forEach(el => el.classList.toggle('hidden', !team));
    const typeSelect = $('#account-type-select');
    if (typeSelect && b) { typeSelect.value = b.workspace.accountType; typeSelect.disabled = !V3.can('workspace.manage'); }
    // Agency-only management stays out of personal accounts and vice versa.
    $$('.v3-personal-only').forEach(el => el.classList.toggle('hidden', team));
    renderScopeBar();
  }

  // Workspace + client switcher in the sidebar (only when there is a choice).
  function renderScopeBar() {
    const b = V3.boot; const host = $('.sidebar-bottom'); if (!host) return;
    let bar = $('#v3-scope'); if (!bar) { bar = h('div', { id: 'v3-scope', class: 'v3-scope' }); host.prepend(bar); }
    put(bar);
    if (!b) return;
    if (b.workspaces.length > 1) {
      const sel = h('select', { id: 'v3-workspace-switch', 'aria-label': t('İş məkanı') }, b.workspaces.map(w => h('option', { value: w.id, selected: w.id === b.workspace.id, 'data-no-translate': '' }, `${w.name} · ${t(LABELS.role[w.role] || w.role)}`)));
      sel.addEventListener('change', async () => { try { await App.api(`/api/v3/workspaces/${encodeURIComponent(sel.value)}/activate`, { method: 'POST', body: '{}' }); V3.clientId = ''; LS.set('signalV3Client', ''); V3.sources = null; await V3.loadBoot(); App.toast('İş məkanı dəyişdirildi.'); App.showView('overview'); window.dispatchEvent(new CustomEvent('signal:scope', { detail: { overviewAlreadyLoaded: true } })); } catch (e) { App.toast(friendly(e).text); } });
      bar.append(h('label', { class: 'mini-label', for: 'v3-workspace-switch' }, t('İş məkanı')), sel);
    }
    if (b.workspace.isTeam && b.clients.length) {
      if (V3.clientId && !b.clients.some(c => c.id === V3.clientId)) { V3.clientId = ''; LS.set('signalV3Client', ''); }
      const sel = h('select', { id: 'v3-client-switch', 'aria-label': t('Müştəri') }, h('option', { value: '' }, t('Bütün müştərilər')), b.clients.map(c => h('option', { 'data-no-translate': '', value: c.id, selected: c.id === V3.clientId }, c.name)));
      sel.addEventListener('change', () => { V3.clientId = sel.value; LS.set('signalV3Client', sel.value); V3.sources = null; App.toast(sel.value ? 'Yeni kontentlər seçilmiş müştəriyə aid ediləcək.' : 'Müştəri filtri götürüldü.'); window.dispatchEvent(new CustomEvent('signal:scope')); });
      bar.append(h('label', { class: 'mini-label', for: 'v3-client-switch' }, t('Aktiv müştəri')), sel);
    }
  }

  // Sidebar progressive disclosure
  const moreToggle = $('#side-more-toggle'); const more = $('#side-more');
  function setMore(open) { more?.classList.toggle('is-open', open); moreToggle?.setAttribute('aria-expanded', String(open)); LS.set('signalV3SideMore', open ? '1' : '0'); }
  moreToggle?.addEventListener('click', () => setMore(!more.classList.contains('is-open')));
  setMore(LS.get('signalV3SideMore') === '1');

  window.addEventListener('signal:workspace', () => { void renderOnboarding(); void renderOverviewWidgets(); handleConnectionReturn(); });
  window.addEventListener('signal:logout', () => { V3.boot = null; V3.sources = null; });
  window.addEventListener('signal:view', ({ detail }) => {
    if ($('#side-more-items')?.querySelector(`.side-link[data-view="${detail.name}"]`)) setMore(true);
    $('.workspace-main')?.setAttribute('data-active-view', detail.name);
    if (detail.name === 'lab') { activateLabTab(detail.labTab || currentLabTab); void populateForecastSources(); }
    if (detail.name === 'connections') void renderConnections();
    if (detail.name === 'overview') { void renderOnboarding(); void renderOverviewWidgets(); }
  });

  // Settings: account type (drives dashboards and team features)
  $('#account-type-select')?.addEventListener('change', async event => {
    const status = $('#account-type-status');
    try { const r = await App.api('/api/v3/workspace', { method: 'PATCH', body: JSON.stringify({ accountType: event.target.value }) }); if (r.user) Object.assign(App.state.user, r.user); await V3.loadBoot(); if (status) status.textContent = t('Yadda saxlanıldı.'); }
    catch (e) { if (status) status.textContent = friendly(e).text; event.target.value = V3.boot?.workspace?.accountType || 'individual'; }
  });

  // ------------------------------------------------------------- onboarding
  const ONBOARDING = {
    account_type: 'Hesab tipi', connect: 'Hesab qoş', sync: 'Datanı yüklə', analyze: 'Kontenti analiz et', mimo: 'Mimo ilə strategiya', plan: 'Plana əlavə et'
  };
  // Short checklist shown only until every step is done.
  async function renderOnboarding() {
    const box = $('#v3-onboarding'); if (!box || !App.state.user) return;
    let data; try { data = await App.api('/api/v3/onboarding'); } catch { box.classList.add('hidden'); return; }
    if (data.completed === data.total) { box.classList.add('hidden'); return; }
    box.classList.remove('hidden');
    const next = data.steps.find(s => !s.done);
    put(box,
      h('div', { class: 'card-heading' }, h('h2', { id: 'onboarding-title' }, t('Başlanğıc')), h('span', { class: 'onboarding-count', 'aria-label': `${data.completed} / ${data.total}` }, `${data.completed}/${data.total}`)),
      h('ol', { class: 'onboarding-steps' }, data.steps.map(step => h('li', { class: step.done ? 'is-done' : step === next ? 'is-next' : '' },
        h('span', { class: 'onboarding-check', 'aria-hidden': 'true' }, step.done ? '✓' : ''),
        step.done ? h('span', {}, t(ONBOARDING[step.key] || step.key), h('span', { class: 'sr-only' }, ` — ${t('tamamlanıb')}`))
          : h('button', { type: 'button', class: 'text-button', onclick: () => App.showView(step.view) }, t(ONBOARDING[step.key] || step.key)))))
    );
  }

  // Overview: next scheduled posts + one data-backed Mimo insight (never invented).
  async function renderOverviewWidgets() {
    const up = $('#v3-upcoming'); if (!up || !App.state.user) return;
    try {
      const items = ((await App.api('/api/calendar')).items || []).filter(i => i.status !== 'published' && Date.parse(i.scheduledAt) >= Date.now() - 3600000).sort((a, b) => String(a.scheduledAt).localeCompare(String(b.scheduledAt))).slice(0, 3);
      put(up, items.length ? h('ul', { class: 'upcoming-list' }, items.map(i => h('li', {}, h('time', { datetime: i.scheduledAt }, dtStr(i.scheduledAt)), h('b', { 'data-no-translate': '' }, i.title), h('small', {}, `${i.platform} · ${t(i.status === 'scheduled' ? 'Planlaşdırılıb' : 'Qaralama')}`))))
        : stateBox('empty', 'Plan boşdur', '', ['Paylaşım planla', () => App.showView('calendar')]));
    } catch (e) { put(up, errorBox(e, renderOverviewWidgets)); }
    // 4.0: the single-insight card was replaced by the Daily Brief (v4.js), which
    // covers the same trait/gap insights plus performance, schedule and sync health.
  }

  // ------------------------------------------------------------ Content Lab
  let currentLabTab = 'text';
  const lab = window.SignalV3.lab = { active: null, lastForecast: null, lastOptimize: null };
  let lastSource = 'text';
  function activateLabTab(tab) {
    if (!['text', 'video', 'forecast', 'optimize'].includes(tab)) tab = 'text';
    if (tab === 'text' || tab === 'video') lastSource = tab;
    currentLabTab = tab;
    const step = tab === 'forecast' ? '2' : tab === 'optimize' ? '3' : '1';
    $$('#lab-tabs [data-lab-tab]').forEach(b => { const on = b.dataset.labStep === step; b.classList.toggle('is-selected', on); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
    $$('#lab-source-switch [data-lab-tab]').forEach(b => { const on = b.dataset.labTab === lastSource; b.classList.toggle('is-selected', on); b.setAttribute('aria-pressed', String(on)); });
    $('#lab-source-switch')?.toggleAttribute('hidden', step !== '1');
    $$('#view-lab [data-lab-panel]').forEach(p => { p.hidden = p.dataset.labPanel !== tab; });
  }
  $('#lab-tabs')?.addEventListener('click', e => { const b = e.target.closest('[data-lab-tab]'); if (b) activateLabTab(b.dataset.labStep === '1' ? lastSource : b.dataset.labTab); });
  $('#lab-source-switch')?.addEventListener('click', e => { const b = e.target.closest('[data-lab-tab]'); if (b) activateLabTab(b.dataset.labTab); });
  $('#lab-tabs')?.addEventListener('keydown', e => {
    if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
    const tabs = $$('#lab-tabs [data-lab-tab]'); const i = tabs.findIndex(b => b.classList.contains('is-selected'));
    const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length]; activateLabTab(next.dataset.labStep === '1' ? lastSource : next.dataset.labTab); next.focus();
  });
  function setActive(content) {
    lab.active = content;
    $('#lab-active-label').textContent = content ? (content.kind === 'video' ? `${t('Video')}: ${content.fileName || ''}` : t('Mətn')) : t('Seçilməyib');
    $('#lab-active-meta').textContent = content ? [content.platform, content.durationSeconds ? `${Math.round(content.durationSeconds)} ${t('san.')}` : '', content.analysis ? t('analiz edilib') : ''].filter(Boolean).join(' · ') : '';
    $('#lab-active-content')?.classList.toggle('has-content', Boolean(content));
  }
  const textArea = $('#workspace-content-text');
  let draftVersion=0;
  function updateSource() {
    draftVersion++;
    lab.lastForecast=lab.lastOptimize=null;
    $('#lab-optimize-result')?.replaceChildren();
    $('#lab-forecast-result')?.replaceChildren();
    const text=textArea?.value.trim();
    setActive(text?.length>=8 ? {kind:'text',text,platform:$('#workspace-platform')?.value,analysis:null}:null);
  }
  window.addEventListener('signal:draft-change',updateSource);
  $('#workspace-analyzer')?.addEventListener('input',updateSource);
  window.addEventListener('signal:analysis', ({ detail }) => {
    draftVersion++; lab.lastForecast=lab.lastOptimize=null; $('#lab-optimize-result')?.replaceChildren(); $('#lab-forecast-result')?.replaceChildren();
    if (detail.kind === 'text') setActive({ kind: 'text', text: detail.request.text, platform: detail.request.platform, analysis: detail.result, analysisId: detail.result.analysisId });
    if (detail.kind === 'video') setActive({ kind: 'video', fileName: detail.request.fileName, platform: detail.result.platform || detail.request.platform, transcript: detail.result.transcript || '', text: detail.result.transcript || '', durationSeconds: detail.result.durationSeconds, analysis: detail.result, analysisId: detail.result.analysisId });
    renderLabNextSteps();
  });
  // After an analysis, offer the next steps inline instead of re-uploading.
  function renderLabNextSteps() {
    const target = lab.active?.kind === 'video' ? $('#video-analysis-results') : $('#view-predictor .workspace-result');
    if (!target) return; $('.lab-next', target)?.remove();
    target.append(h('div', { class: 'lab-next' },
      h('button', { type: 'button', class: 'btn btn-primary btn-small', onclick: () => activateLabTab('optimize') }, t('Təkmilləşdir')),
      h('button', { type: 'button', class: 'btn btn-outline btn-small', onclick: () => activateLabTab('forecast') }, t('Proqnoz')),
      h('button', { type: 'button', class: 'btn btn-outline btn-small', onclick: discussWithMimo }, t('Mimo ilə müzakirə et'))));
  }

  async function populateForecastSources() {
    const sel = $('#forecast-source'); if (!sel || !App.state.user) return;
    const platform = $('#forecast-platform').value;
    const sources = (await V3.loadSources()).filter(s => s.platform === platform && ['oauth','import'].includes(s.kind));
    const current = sel.value;
    put(sel, h('option', { value: '' }, ({az:'Öz məlumatlarım · CSV və bağlı hesablar',en:'My data · CSV and connected accounts',ru:'Мои данные · CSV и подключённые аккаунты'})[document.documentElement.lang] || 'CSV'), sources.map(s => h('option', { value: s.key, selected: s.key === current }, `${s.label} (${s.itemCount})`)));
  }
  $('#forecast-platform')?.addEventListener('change', populateForecastSources);
  $('#lab-forecast-form')?.addEventListener('submit', async event => {
    event.preventDefault();
    const version=draftVersion;
    const out = $('#lab-forecast-result'); const btn = $('#lab-forecast-run');
    const text = lab.active?.text || textArea?.value.trim() || '';
    if (!text) { put(out, stateBox('info', 'Aktiv kontent yoxdur', 'Əvvəlcə 1-ci addımda mətn yaz və ya video yüklə.', ['1-ci addım', () => activateLabTab('text')])); return; }
    btn.disabled = true; put(out, skeleton(4));
    try {
      const r = await App.api('/api/v3/lab/forecast', { method: 'POST', body: JSON.stringify({ platform: $('#forecast-platform').value, source: $('#forecast-source').value, text, durationSeconds: Number($('#forecast-duration').value) || lab.active?.durationSeconds || null, weekday: $('#forecast-weekday').value, format: lab.active?.kind === 'video' ? ((lab.active.durationSeconds || 0) > 90 ? 'long_video' : 'short_video') : '' }) });
      if(version!==draftVersion)return;
      lab.lastForecast = r; renderForecast(r);
    } catch (e) { put(out, errorBox(e)); }
    finally { btn.disabled = false; }
  });
  const CONF = { medium: ['Orta etibarlılıq', 'medium'], low: ['Aşağı etibarlılıq', 'low'], very_low: ['Çox aşağı etibarlılıq', 'low'], none: ['Hesablanmadı', 'none'] };
  const EFFECT = { positive: ['Müsbət təsir', 'pos'], negative: ['Mənfi təsir', 'neg'], neutral: ['Neytral', 'neu'], not_enough_evidence: ['Kifayət qədər data yoxdur', 'na'] };
  const GAP = { no_platform_history: 'Bu platformada tarixçən yoxdur.', views_unavailable: 'Baxış sayları mənbədə yoxdur.', no_text: 'Mətn yoxdur.', duration_unknown: 'Video müddəti bilinmir.', history_below_minimum: 'Ən azı 5 paylaşım lazımdır.', history_below_30: '30-dan az paylaşım — nəticə zəif əsaslanır.' };
  const FACTOR = { hook_type: 'Hook növü', category: 'Mövzu', duration: 'Müddət', format: 'Format', weekday: 'Gün', hashtag: 'Hashtag' };
  function renderForecast(r) {
    const f = r.forecast; const out = $('#lab-forecast-result');
    const conf = CONF[f.confidence] || CONF.none;
    const meta = h('p', { class: 'result-subtitle' }, `${f.platform} · ${fmt(f.sampleSize)} ${t('paylaşım')}${f.dateRange?.from ? ` · ${dateStr(f.dateRange.from)} → ${dateStr(f.dateRange.to)}` : ''} · ${t('mənbə')}: ${(f.sources || []).join(', ') || '—'}`);
    const body = [h('div', { class: 'forecast-head' }, h('h3', {}, t(f.status === 'estimated' ? 'Öz tarixçənə əsaslanan təxmin' : 'Proqnoz üçün data kifayət deyil')), h('span', { class: `conf-pill conf-${conf[1]}` }, t(conf[0]))), meta];
    if (f.status === 'estimated') {
      const range = (x, unit = '') => x ? h('div', { class: 'forecast-range' }, h('small', {}, t('aralıq')), h('b', {}, `${fmt(x.low)}${unit} – ${fmt(x.high)}${unit}`), h('span', {}, `${t('gözlənilən')}: ${fmt(x.expected)}${unit} · ${t('median')}: ${fmt(x.baselineMedian)}${unit}`)) : h('div', { class: 'forecast-range is-empty' }, h('b', {}, t('Əlçatan deyil')));
      body.push(h('div', { class: 'forecast-grid' }, h('div', {}, h('span', { class: 'mini-label' }, t('BAXIŞ')), range(f.estimate.views)), h('div', {}, h('span', { class: 'mini-label' }, t('ENGAGEMENT RATE')), range(f.estimate.engagementRate, '%'))));
    } else {
      const [title,hint,action]=({
        az:['Rəqəm göstərilmir','CSV və ya bağlı hesabdan bu platforma üçün ən azı 5 paylaşım lazımdır. Açıq profil məlumatları nəzərə alınmır.','CSV yüklə'],
        en:['No estimate','Add at least 5 posts from a CSV or connected account. Public profiles are excluded.','Import CSV'],
        ru:['Нет прогноза','Добавь хотя бы 5 публикаций из CSV или подключённого аккаунта. Открытые профили не учитываются.','Загрузить CSV']
      })[document.documentElement.lang]||['—','CSV','CSV'];
      body.push(stateBox('info',title,hint,[action,()=>{
        App.showView('reports');
        const section=$('#report-periodic');
        if(section){section.open=true;section.scrollIntoView({block:'start'});}
      }]));
    }
    if (f.factors?.length) body.push(h('h4', { class: 'v3-subhead' }, t('Əsaslandırma')), h('ul', { class: 'factor-list' }, f.factors.map(x => h('li', {}, h('span', {}, `${t(FACTOR[x.factor] || x.factor)}: `, h('b', {}, x.factor === 'hook_type' ? label('hook', x.value) : x.factor === 'category' ? label('category', x.value) : x.factor === 'format' ? label('format', x.value) : String(x.value))), h('span', { class: `effect effect-${(EFFECT[x.effect] || EFFECT.neutral)[1]}` }, t((EFFECT[x.effect] || EFFECT.neutral)[0])), h('small', {}, `${x.matchedPosts} ${t('oxşar paylaşım')}${x.engagementRatio ? ` · ER ×${x.engagementRatio}` : ''}${x.viewsRatio ? ` · ${t('baxış')} ×${x.viewsRatio}` : ''}`)))));
    if (f.gaps?.length) body.push(h('h4', { class: 'v3-subhead' }, t('Data çatışmazlığı')), h('ul', { class: 'gap-list' }, f.gaps.map(g => h('li', {}, t(GAP[g] || g)))));
    body.push(h('p', { class: 'disclaimer' }, t(r.disclaimer)));
    put(out, ...body);
  }

  $('#optimize-actions')?.addEventListener('click', async event => {
    const btn = event.target.closest('[data-optimize]'); if (!btn) return;
    const out = $('#lab-optimize-result');
    const version=draftVersion;
    const text = lab.active?.kind === 'video' ? '' : (textArea?.value.trim() || '');
    const transcript = lab.active?.kind === 'video' ? lab.active.transcript : '';
    if ((text + transcript).length < 8) { put(out, stateBox('info', 'Aktiv kontent yoxdur', 'Əvvəlcə mətn yaz və ya video analiz et.', ['Mətnə keç', () => activateLabTab('text')])); return; }
    $$('#optimize-actions [data-optimize]').forEach(b => { b.disabled = true; b.classList.toggle('is-busy', b === btn); });
    put(out, skeleton(3));
    const requestId = rid();
    try {
      const r = await App.api('/api/v3/lab/optimize', { method: 'POST', body: JSON.stringify({ action: btn.dataset.optimize, text, transcript, platform: lab.active?.platform || $('#workspace-platform')?.value, goal: $('#workspace-goal')?.value, sector:$('#workspace-sector')?.value, audience:$('#workspace-audience')?.value, requestId, language: window.SignalI18n?.getLanguage?.() || 'az' }) });
      if(version!==draftVersion)return;
      lab.lastOptimize = r;
      put(out, h('h4', { class: 'v3-subhead' }, `${btn.querySelector('b').textContent} · ${r.variants.length} ${t('variant')}`), ...r.variants.map((v, i) => h('article', { class: 'variant-card' },
        h('span', { class: 'variant-index' }, String(i + 1).padStart(2, '0')),
        h('div', {}, h('p', { class: 'variant-text', 'data-no-translate': '' }, v.text), v.rationale ? h('small', {'data-no-translate':''}, v.rationale) : null),
        h('div', { class: 'variant-actions' },
          h('button', { type: 'button', class: 'btn btn-outline btn-small', onclick: async () => { try { await navigator.clipboard.writeText(v.text); App.toast('Kopyalandı.'); } catch { App.toast('Kopyalama mümkün olmadı.'); } } }, t('Kopyala')),
          ['hook', 'caption', 'cta', 'script'].includes(btn.dataset.optimize) && lab.active?.kind === 'text' ? h('button', { type: 'button', class: 'btn btn-outline btn-small', onclick: () => { const kind=btn.dataset.optimize;
            const current=textArea.value.trim();
            if(current!==text||version!==draftVersion)return;
            const updated=kind==='hook' ? (current.startsWith(v.text)?current:v.text+'\n\n'+current)
              : kind==='cta' ? (current.endsWith(v.text)?current:current+'\n\n'+v.text) : v.text;
            if(updated.length>textArea.maxLength){App.toast('Mətn çox uzundur.');return;}
            textArea.value=updated; textArea.dispatchEvent(new Event('input')); activateLabTab('text'); App.toast('Mətnə tətbiq edildi.'); } }, t('Mətnə tətbiq et')) : null,
          h('button', { type: 'button', class: 'btn btn-outline btn-small', onclick: () => App.saveIdea(v.text.split('\n')[0].slice(0, 120) || 'Optimallaşdırılmış kontent', v.text, lab.active?.platform || 'Instagram', 'Kontent Laboratoriyası') }, t('Kitabxanada saxla'))))),
      r.notes ? h('p', { class: 'quiet-note','data-no-translate':'' }, r.notes) : null);
    } catch (e) { put(out, errorBox(e)); }
    finally { $$('#optimize-actions [data-optimize]').forEach(b => { b.disabled = false; b.classList.remove('is-busy'); }); }
  });
  async function discussWithMimo() {
    const ids = [lab.active?.analysisId, lab.lastForecast?.analysisId].filter(Boolean);
    if (!ids.length) { App.toast('Əvvəlcə kontenti analiz et və ya proqnoz hesabla.'); return; }
    try { await V3.openMimoWithContext({ analysisIds: ids, origin: 'content_lab' }); }
    catch (e) { App.toast(friendly(e).text); }
  }
  $('#lab-discuss-mimo')?.addEventListener('click', discussWithMimo);
  $('#lab-add-plan')?.addEventListener('click', () => {
    const v = lab.lastOptimize?.variants?.[0]?.text || lab.active?.text || '';
    if (!v) { App.toast('Plana əlavə ediləcək kontent yoxdur.'); return; }
    V3.openPlanDialog({ title: v.split('\n')[0].slice(0, 120), caption: v, platform: lab.active?.platform || 'Instagram', origin: 'content_lab' });
  });

  // Shared "add to content plan" dialog (writes to the existing calendar API).
  V3.openPlanDialog = function ({ title, caption, platform = 'Instagram', format = 'Post', origin = 'v3', draftId = '', recommendationId = '', when = null, onDone = null }) {
    const dlg = h('dialog', { class: 'v3-dialog', 'aria-labelledby': 'plan-dialog-title' });
    const tomorrow = when ? new Date(when) : new Date(Date.now() + 86400000); if (!when) tomorrow.setHours(10, 0, 0, 0);
    const local = new Date(tomorrow.getTime() - tomorrow.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    const form = h('form', { method: 'dialog', class: 'v3-dialog-body' },
      h('h3', { id: 'plan-dialog-title' }, t('Kontent planına əlavə et')),
      h('div', { class: 'field' }, h('label', { for: 'plan-title' }, t('Başlıq')), h('input', { id: 'plan-title', value: title || '', maxlength: 180, required: true })),
      h('div', { class: 'settings-grid' },
        h('div', { class: 'field' }, h('label', { for: 'plan-date' }, t('Paylaşım tarixi')), h('input', { id: 'plan-date', type: 'datetime-local', value: local, required: true })),
        h('div', { class: 'field' }, h('label', { for: 'plan-platform' }, t('Platforma')), h('select', { id: 'plan-platform' }, ['Instagram', 'TikTok', 'YouTube', 'Facebook', 'LinkedIn', 'Pinterest'].map(p => h('option', { selected: p === platform }, p))))),
      h('div', { class: 'field' }, h('label', { for: 'plan-caption' }, t('Mətn')), h('textarea', { id: 'plan-caption', rows: 5, maxlength: 5000 }, caption || '')),
      h('p', { class: 'quiet-note', id: 'plan-status', role: 'status' }),
      h('div', { class: 'v3-dialog-actions' }, h('button', { type: 'button', class: 'btn btn-outline', onclick: () => dlg.close() }, t('Ləğv et')), h('button', { type: 'submit', class: 'btn btn-primary' }, t('Plana əlavə et'))));
    form.addEventListener('submit', async e => {
      e.preventDefault();
      try {
        await App.api('/api/calendar', { method: 'POST', body: JSON.stringify({ title: $('#plan-title', dlg).value, caption: $('#plan-caption', dlg).value, platform: $('#plan-platform', dlg).value, format, status: 'draft', scheduledAt: new Date($('#plan-date', dlg).value).toISOString(), origin, draftId, recommendationId }) });
        dlg.close(); App.toast('Kontent planına əlavə edildi.'); window.dispatchEvent(new CustomEvent('signal:calendar-changed')); onDone?.();
      } catch (err) { $('#plan-status', dlg).textContent = friendly(err).text; }
    });
    dlg.append(form); dlg.addEventListener('close', () => dlg.remove()); document.body.append(dlg); dlg.showModal();
  };

  // ------------------------------------------------- Platform connections hub
  const conn = { data: null, polling: new Map(), analytics: null, selection: { source: '', limit: 20, from: '', to: '' } };
  const STATUS = {
    connected: ['Qoşulub', 'ok'], expired: ['Müddəti bitib', 'warn'], error: ['Xəta', 'warn'],
    not_configured: ['Qurulmayıb', 'muted'], approval: ['Təsdiq gözlənilir', 'muted'], available: ['Qoşulmayıb', 'idle']
  };
  async function renderConnections() {
    const root = $('#v3-connections'); if (!root || !App.state.user) return;
    const sources = await V3.loadSources(true);
    conn.sources = sources.filter(s => s.kind !== 'oauth');
    put(root, renderSelector());
    if (conn.analytics) renderAnalytics(conn.analytics);
    updateMimoCta();
  }
  V3.refreshPublicProfiles = async (source) => { conn.analytics = null; if (source) conn.selection.source = source; await renderConnections(); };
  function permissionList(p) { return h('ul', { class: 'perm-list' }, p.scopeLabels.map(s => h('li', {}, h('span', { 'aria-hidden': 'true' }, '✓'), t(s)))); }
  function openPermissions(p, c) {
    const dlg = h('dialog', { class: 'v3-dialog', 'aria-labelledby': 'perm-title' });
    dlg.append(h('div', { class: 'v3-dialog-body' }, h('h3', { id: 'perm-title' }, `${p.label} · ${t('icazələr')}`),
      h('p', {}, t('Signal Studio yalnız oxuma (read-only) icazələri istəyir:')), permissionList(p),
      c ? h('p', { class: 'quiet-note' }, `${t('Verilmiş icazələr')}: ${(c.scopes || []).join(', ') || '—'}`) : null,
      h('p', { class: 'quiet-note' }, t(p.reviewNote)),
      p.requiredEnv && !p.configured ? h('details', { class: 'v3-tech', open: true }, h('summary', {}, t('Administrator üçün konfiqurasiya')), h('p', {}, t('Serverdə bu dəyişənləri təyin et:')), h('code', {}, p.requiredEnv.join(', ')), h('p', {}, t('Redirect URI:')), h('code', {}, p.redirectUri), h('a', { href: ({youtube:'https://console.cloud.google.com/',instagram:'https://developers.facebook.com/',facebook:'https://developers.facebook.com/',tiktok:'https://developers.tiktok.com/',linkedin:'https://www.linkedin.com/developers/',pinterest:'https://developers.pinterest.com/'})[p.platform], target:'_blank', rel:'noopener noreferrer', class:'text-button' }, t('Developer portal ↗'))) : null,
      h('p', { class: 'quiet-note' }, t('İcazəni istənilən vaxt “Bağlantını kəs” ilə ləğv edə bilərsən.')),
      h('div', { class: 'v3-dialog-actions' }, h('button', { type: 'button', class: 'btn btn-primary', onclick: () => dlg.close() }, t('Bağla')))));
    dlg.addEventListener('close', () => dlg.remove()); document.body.append(dlg); dlg.showModal();
  }
  function startConnect(p) {
    const dlg = h('dialog', { class: 'v3-dialog', 'aria-labelledby': 'connect-title' });
    const clients = V3.boot?.workspace?.isTeam ? V3.boot.clients : [];
    const clientSel = clients.length ? h('select', { id: 'connect-client' }, h('option', { value: '' }, t('Müştəriyə bağlama')), clients.map(c => h('option', { 'data-no-translate': '', value: c.id, selected: c.id === V3.clientId }, c.name))) : null;
    const status = h('p', { class: 'quiet-note', role: 'status' });
    dlg.append(h('div', { class: 'v3-dialog-body' }, h('h3', { id: 'connect-title' }, `${p.label} ${t('hesabını qoş')}`),
      h('p', {}, t('Davam etdikdə platformanın rəsmi səhifəsinə yönləndiriləcəksən. Orada aşağıdakı icazələri görüb təsdiqləyəcəksən:')), permissionList(p),
      clientSel ? h('div', { class: 'field' }, h('label', { for: 'connect-client' }, t('Müştəri')), clientSel) : null,
      h('p', { class: 'quiet-note' }, t(p.reviewNote)), status,
      h('div', { class: 'v3-dialog-actions' }, h('button', { type: 'button', class: 'btn btn-outline', onclick: () => dlg.close() }, t('Ləğv et')),
        h('button', { type: 'button', class: 'btn btn-primary', onclick: async e => { e.target.disabled = true; try { const r = await App.api(`/api/v3/connections/${p.platform}/start`, { method: 'POST', body: JSON.stringify({ clientId: clientSel?.value || '' }) }); location.assign(r.authorizeUrl); } catch (err) { status.textContent = friendly(err).text; e.target.disabled = false; } } }, t('İcazə ver və davam et ↗')))));
    dlg.addEventListener('close', () => dlg.remove()); document.body.append(dlg); dlg.showModal();
  }
  function openSyncDialog(c) {
    const dlg = h('dialog', { class: 'v3-dialog', 'aria-labelledby': 'sync-title' });
    let limit = 20;
    const chips = h('div', { class: 'chip-row', role: 'radiogroup', 'aria-label': t('Kontent sayı') }, (conn.data.countPresets || [10, 15, 20, 30, 50]).map(n => h('button', { type: 'button', class: `chip${n === limit ? ' is-selected' : ''}`, role: 'radio', 'aria-checked': String(n === limit), onclick: e => { limit = n; $$('.chip', chips).forEach(x => { x.classList.toggle('is-selected', x === e.currentTarget); x.setAttribute('aria-checked', String(x === e.currentTarget)); }); custom.value = ''; } }, `${t('Son')} ${n}`)));
    const custom = h('input', { type: 'number', min: 1, max: conn.data.maxItems || 100, placeholder: `1–${conn.data.maxItems || 100}`, id: 'sync-custom', inputmode: 'numeric' });
    const from = h('input', { type: 'date', id: 'sync-from' }), to = h('input', { type: 'date', id: 'sync-to' });
    const status = h('p', { class: 'quiet-note', role: 'status' });
    dlg.append(h('div', { class: 'v3-dialog-body' }, h('h3', { id: 'sync-title' }, `${t('Sinxronizasiya')} · ${c.handle ? `@${c.handle}` : c.name}`),
      h('p', {}, t('Neçə son kontenti yükləyək?')), chips,
      h('div', { class: 'settings-grid' }, h('div', { class: 'field' }, h('label', { for: 'sync-custom' }, t('Xüsusi say')), custom), h('div', { class: 'field' }, h('label', { for: 'sync-from' }, t('Başlanğıc tarixi')), from), h('div', { class: 'field' }, h('label', { for: 'sync-to' }, t('Son tarix')), to)),
      h('p', { class: 'quiet-note' }, t('Təkrar kontent yaranmır. Yeniləmə arxa planda gedir.')), status,
      h('div', { class: 'v3-dialog-actions' }, h('button', { type: 'button', class: 'btn btn-outline', onclick: () => dlg.close() }, t('Ləğv et')),
        h('button', { type: 'button', class: 'btn btn-primary', onclick: async e => { e.target.disabled = true; try { const r = await App.api(`/api/v3/connections/${encodeURIComponent(c.id)}/sync`, { method: 'POST', body: JSON.stringify({ limit: Number(custom.value) || limit, from: from.value, to: to.value }) }); dlg.close(); conn.polling.set(r.job.id, c.id); pollJob(r.job.id, c.id); App.toast('Sinxronizasiya başladı.'); } catch (err) { status.textContent = friendly(err).text; e.target.disabled = false; } } }, t('Sinxronizasiyanı başlat')))));
    dlg.addEventListener('close', () => dlg.remove()); document.body.append(dlg); dlg.showModal();
  }
  async function pollJob(jobId, connectionId) {
    if (conn.pollTimer?.[jobId]) return;
    (conn.pollTimer ||= {})[jobId] = true;
    const tick = async () => {
      let job; try { job = (await App.api(`/api/v3/sync-jobs/${encodeURIComponent(jobId)}`)).job; } catch { delete conn.pollTimer[jobId]; return; }
      const bar = $(`#sync-${connectionId}`);
      if (bar) { bar.classList.remove('hidden'); bar.setAttribute('aria-valuenow', String(job.progress || 0)); $('i', bar).style.width = `${job.progress || 0}%`; $('span', bar).textContent = job.status === 'failed' ? t(job.message || 'Sinxronizasiya alınmadı.') : `${t('Yüklənir')}: ${job.fetched || 0}/${job.requested}`; }
      if (['done', 'failed'].includes(job.status)) {
        delete conn.pollTimer[jobId]; conn.polling.delete(jobId);
        App.toast(job.status === 'done' ? `${t('Sinxronizasiya tamamlandı')}: ${job.imported} ${t('yeni')}, ${job.updated} ${t('yeniləndi')}` : t(job.message || 'Sinxronizasiya alınmadı.'));
        V3.sources = null; if ($('#view-connections')?.classList.contains('is-active')) void renderConnections();
        return;
      }
      setTimeout(tick, 1500);
    };
    tick();
  }
  async function disconnect(c, p) {
    const dlg = h('dialog', { class: 'v3-dialog', 'aria-labelledby': 'disc-title' });
    const purge = h('input', { type: 'checkbox', id: 'disc-purge' });
    dlg.append(h('div', { class: 'v3-dialog-body' }, h('h3', { id: 'disc-title' }, `${p.label} ${t('bağlantısını kəs')}`),
      h('p', {}, t('Giriş tokenləri silinəcək və platformada mümkün olduqda icazə ləğv ediləcək.')),
      h('label', { class: 'scrape-consent' }, purge, h('span', {}, t('Bu hesabdan sinxronizasiya olunmuş kontent datasını da sil'))),
      h('div', { class: 'v3-dialog-actions' }, h('button', { type: 'button', class: 'btn btn-outline', onclick: () => dlg.close() }, t('Ləğv et')),
        h('button', { type: 'button', class: 'btn btn-danger', onclick: async () => { try { const r = await App.api(`/api/v3/connections/${encodeURIComponent(c.id)}${purge.checked ? '?purge=1' : ''}`, { method: 'DELETE' }); dlg.close(); App.toast(purge.checked ? `${t('Bağlantı kəsildi')} · ${r.removedItems} ${t('kontent silindi')}` : t('Bağlantı kəsildi.')); conn.analytics = null; V3.sources = null; void renderConnections(); } catch (err) { App.toast(friendly(err).text); } } }, t('Bağlantını kəs')))));
    dlg.addEventListener('close', () => dlg.remove()); document.body.append(dlg); dlg.showModal();
  }

  function renderSelector() {
    const sources = (conn.sources || []).filter(s => s.itemCount > 0);
    const sel = conn.selection;
    if (!sel.source || !sources.some(s => s.key === sel.source)) sel.source = sources.find(s => s.kind === 'public')?.key || sources.find(s => s.kind !== 'platform')?.key || sources[0]?.key || '';
    const card = h('section', { class: 'workspace-card conn-selector', id: 'conn-selector' },
      h('div', { class: 'card-heading' }, h('h2', {}, t('Kontent analizi'))));
    if (!sources.length) {
      card.append(stateBox('empty', 'Hələ data yoxdur', 'İstifadəçi adı ilə açıq profil datası gətir və ya CSV yüklə.', ['CSV yüklə', () => { App.showView('reports'); const d = document.querySelector('#report-periodic'); if (d) { d.open = true; d.scrollIntoView({ block: 'start' }); } }]));
      return card;
    }
    const chipRow = h('div', { class: 'chip-row', role: 'radiogroup', 'aria-label': t('Kontent sayı') }, [10, 15, 20, 30, 50].map(n => h('button', { type: 'button', role: 'radio', 'aria-checked': String(sel.limit === n), class: `chip${sel.limit === n ? ' is-selected' : ''}`, onclick: () => { sel.limit = n; customInput.value = ''; $$('.chip', chipRow).forEach(x => { const on = x.textContent.endsWith(` ${n}`); x.classList.toggle('is-selected', on); x.setAttribute('aria-checked', String(on)); }); } }, `${t('Son')} ${n}`)));
    const customInput = h('input', { type: 'number', min: 1, max: 200, id: 'sel-custom', placeholder: t('Xüsusi'), inputmode: 'numeric', value: [10, 15, 20, 30, 50].includes(sel.limit) ? '' : sel.limit });
    customInput.addEventListener('input', () => { const n = Number(customInput.value); if (n > 0) { sel.limit = Math.min(200, n); $$('.chip', chipRow).forEach(x => { x.classList.remove('is-selected'); x.setAttribute('aria-checked', 'false'); }); } });
    const sourceSel = h('select', { id: 'sel-source' }, sources.map(s => h('option', { value: s.key, selected: s.key === sel.source }, `${s.label} · ${s.itemCount}`)));
    sourceSel.addEventListener('change', () => { sel.source = sourceSel.value; updateMimoCta(); });
    const from = h('input', { type: 'date', id: 'sel-from', value: sel.from }); const to = h('input', { type: 'date', id: 'sel-to', value: sel.to });
    from.addEventListener('change', () => { sel.from = from.value; updateMimoCta(); }); to.addEventListener('change', () => { sel.to = to.value; updateMimoCta(); });
    card.append(h('div', { class: 'selector-grid' },
      h('div', { class: 'field' }, h('label', { for: 'sel-source' }, t('Hesab')), sourceSel),
      h('div', { class: 'field selector-count' }, h('span', { class: 'field-label', id: 'sel-count-label' }, t('Kontent sayı')), h('div', { class: 'chip-line' }, chipRow, customInput))),
      h('details', { class: 'v3-advanced', open: Boolean(sel.from || sel.to) }, h('summary', {}, t('Tarix aralığı')), h('div', { class: 'settings-grid v3-advanced-body' },
        h('div', { class: 'field' }, h('label', { for: 'sel-from' }, t('Başlanğıc')), from),
        h('div', { class: 'field' }, h('label', { for: 'sel-to' }, t('Son')), to))),
      h('div', { class: 'selector-actions' }, h('button', { type: 'button', class: 'btn btn-primary', id: 'run-account-analysis', onclick: runAnalytics }, t('Analiz et')), h('button', { type:'button', class:'btn btn-outline', onclick:()=>{if(sel.source.startsWith('public:')){void window.SignalProfileRecommendation?.(sel.source);$('#profile-next')?.scrollIntoView({behavior:'smooth',block:'start'});}else App.toast('Profil analizi mənbəyini seç.');} }, t('Növbəti kontent üçün tövsiyə'))),
      h('div', { id: 'account-analytics', class: 'account-analytics', 'aria-live': 'polite' }));
    return card;
  }
  async function runAnalytics() {
    const out = $('#account-analytics'); const s = conn.selection; if (!s.source) return;
    put(out, skeleton(6));
    try {
      const r = await App.api(`/api/v3/analytics/content?source=${encodeURIComponent(s.source)}&limit=${s.limit}&from=${s.from}&to=${s.to}`);
      conn.analytics = r; renderAnalytics(r); updateMimoCta();
    } catch (e) { put(out, errorBox(e, runAnalytics)); }
  }

  // Simple horizontal bar list. `value` is median ER (preferred) else count.
  function barList(title, groups, kind, { metric = 'er' } = {}) {
    const rows = (groups || []).filter(g => g.key !== null).slice(0, 8);
    if (!rows.length) return null;
    const val = g => (metric === 'er' ? g.medianEngagementRate : metric === 'views' ? g.medianViews : g.count);
    const max = Math.max(...rows.map(g => Number(val(g)) || 0), 1);
    return h('section', { class: 'ana-card' }, h('h4', {}, t(title)), h('p', { class: 'ana-hint' }, t(metric === 'er' ? 'Median engagement rate · kontent sayı' : 'Kontent sayı')),
      h('ul', { class: 'bar-list' }, rows.map(g => h('li', {},
        h('span', { class: 'bar-label', title: kind === 'tag' ? `#${g.key}` : kind && kind !== 'raw' ? label(kind, g.key) : g.key }, kind === 'tag' ? `#${g.key}` : kind && kind !== 'raw' ? label(kind, g.key) : g.key),
        h('span', { class: 'bar-track', 'aria-hidden': 'true' }, h('i', { style: `width:${Math.max(3, (Number(val(g)) || 0) / max * 100)}%` })),
        h('span', { class: 'bar-value' }, metric === 'er' ? pct(g.medianEngagementRate) : fmt(val(g)), h('small', {}, ` · ${g.count}`))))));
  }
  function contentRow(item) {
    return h('li', { class: 'content-row' },
      h('div', { class: 'content-row-main' }, h('b', { 'data-no-translate': '' }, item.title || '—'), h('small', {}, [dateStr(item.publishedAt), label('hook', item.hookType), item.format !== 'unknown' ? label('format', item.format) : ''].filter(Boolean).join(' · '))),
      h('div', { class: 'content-row-stats' }, h('span', {}, `${t('baxış')} ${fmt(item.views)}`), h('span', {}, `ER ${pct(item.engagementRate)}`)),
      item.url ? h('a', { href: item.url, target: '_blank', rel: 'noopener noreferrer', class: 'text-button', 'aria-label': t('Paylaşımı aç') }, '↗') : null);
  }
  function renderAnalytics(r) {
    const out = $('#account-analytics'); if (!out) return;
    if (r.empty || !r.analytics) { put(out, stateBox('empty', 'Seçimə uyğun kontent tapılmadı', `${t('Bu mənbədə')} ${r.selection?.available || 0} ${t('kontent var, amma seçilmiş tarix intervalına düşmür.')}`)); return; }
    const a = r.analytics;
    const tabs = a.platforms.length > 1 ? h('div', { class: 'segmented', role: 'tablist' }, a.platforms.map((p, i) => h('button', { type: 'button', role: 'tab', class: i === 0 ? 'is-selected' : '', 'aria-selected': String(i === 0), onclick: e => { $$('button', e.currentTarget.parentElement).forEach(b => { b.classList.toggle('is-selected', b === e.currentTarget); b.setAttribute('aria-selected', String(b === e.currentTarget)); }); paint(p); } }, p))) : null;
    const host = h('div', { class: 'v3-stack' });
    const paint = platform => {
      const p = a.byPlatform[platform];
      const kpi = (k, v, note) => h('article', { class: 'kpi-card' }, h('span', {}, t(k)), h('strong', {}, v), note ? h('small', {}, t(note)) : null);
      const avail = m => p.availability[m] > 0;
      const unavailable = ['views', 'likes', 'comments', 'shares', 'saves'].filter(m => !avail(m)).map(m => label('metric', m));
      put(host, 
        h('div', { class: 'kpi-grid ana-kpis' },
          kpi('Kontent', fmt(p.sampleSize), r.selection.available > p.sampleSize ? `${r.selection.available} ${t('mövcuddan')}` : ''),
          kpi('Ümumi baxış', avail('views') ? fmt(p.totals.views) : t('Əlçatan deyil'), avail('views') && p.availability.views < p.sampleSize ? `${p.availability.views} ${t('kontentdə mövcuddur')}` : ''),
          kpi('Median engagement', pct(p.engagementRate.median), p.engagementRate.basedOn ? `P25–P75: ${pct(p.engagementRate.p25)} – ${pct(p.engagementRate.p75)}` : 'Baxış datası lazımdır'),
          kpi('Median baxış', avail('views') ? fmt(p.medianViews) : t('Əlçatan deyil'))),
        h('p', { class: 'ana-source' }, `${t('Mənbə')}: ${r.source.label} · ${p.dateRange ? `${dateStr(p.dateRange.from)} → ${dateStr(p.dateRange.to)}` : t('tarix yoxdur')} · ${t('saat zonası')}: UTC`),
        unavailable.length ? h('p', { class: 'ana-missing' }, `${t('Platforma tərəfindən təqdim edilmir və ya mənbədə yoxdur')}: ${unavailable.join(', ')}`) : null,
        h('div', { class: 'ana-grid ana-grid-2' },
          h('section', { class: 'ana-card' }, h('h4', {}, t('Ən uğurlu kontentlər')), p.top.length ? h('ol', { class: 'content-list' }, p.top.map(contentRow)) : h('p', { class: 'ana-hint' }, t('Sıralama üçün göstərici yoxdur.'))),
          h('section', { class: 'ana-card' }, h('h4', {}, t('Ən zəif nəticə göstərənlər')), p.bottom.length ? h('ol', { class: 'content-list' }, p.bottom.map(contentRow)) : h('p', { class: 'ana-hint' }, t('Müqayisə üçün kontent azdır.')))),
        h('details', { class: 'v3-advanced ana-more' }, h('summary', {}, t('Ətraflı statistika')), h('div', { class: 'ana-grid v3-advanced-body' }, barList('Mövzular', p.categories, 'category'), barList('Hook növləri', p.hooks, 'hook'), barList('Formatlar', p.formats, 'format'), barList('Video müddəti', p.durations, 'raw'), barList('Paylaşım günləri', p.weekdays, 'weekday'), barList('Paylaşım saatları (UTC)', p.hours, 'raw'), barList('Hashtag-lər', p.hashtags, 'tag'))),
        (p.traits.length || p.gaps.length) ? h('div', { class: 'ana-grid ana-grid-2' },
          p.traits.length ? h('section', { class: 'ana-card ana-insight' }, h('h4', {}, t('Uğurlu kontentlərdə təkrarlanan xüsusiyyətlər')), h('ul', {}, p.traits.map(x => h('li', {}, x.type === 'hook' ? `${t('Hook')}: ${label('hook', x.value)} — ${t('uğurlu kontentlərin')} ${pct(x.topShare)}, ${t('digərlərinin')} ${pct(x.restShare)}` : x.type === 'hashtag' ? `#${x.value} — ${t('uğurlu kontentlərin')} ${pct(x.topShare)}, ${t('digərlərinin')} ${pct(x.restShare)}` : `${t('Müddət')}: ${t(x.value === 'shorter' ? 'daha qısa' : 'daha uzun')} (${fmt(x.topMedianSeconds)} ${t('san.')} vs ${fmt(x.restMedianSeconds)} ${t('san.')})`)))) : null,
          p.gaps.length ? h('section', { class: 'ana-card ana-insight' }, h('h4', {}, t('Kontent boşluqları və imkanlar')), h('ul', {}, p.gaps.map(g => h('li', {}, `${g.kind === 'category' ? label('category', g.key) : g.kind === 'format' ? label('format', g.key) : label('hook', g.key)} — ${t('yalnız')} ${g.count} ${t('kontent, amma median ER')} ${pct(g.medianEngagementRate)} (${t('ümumi')} ${pct(g.baselineEngagementRate)})`)))) : null) : null,
        p.notes.filter(n => LABELS.note[n]).length ? h('ul', { class: 'gap-list' }, p.notes.filter(n => LABELS.note[n]).map(n => h('li', {}, t(LABELS.note[n])))) : null
      );
    };
    put(out, ...[tabs, host].filter(Boolean));
    paint(a.platforms[0]);
  }

  // Mimo CTA at the bottom of Platform connections: passes the current
  // selection (account, count, date range, computed analysis) to Mimo.
  function updateMimoCta() {
    const note = $('#mimo-cta-context'); if (!note) return;
    const s = conn.selection; const src = (conn.sources || []).find(x => x.key === s.source);
    note.textContent = src ? `${src.label} · ${t('son')} ${s.limit}${s.from || s.to ? ` · ${s.from || '…'} → ${s.to || '…'}` : ''}` : t('Əvvəlcə profilini analiz et və ya data əlavə et.');
  }
  $('#mimo-cta-button')?.addEventListener('click', async () => {
    const s = conn.selection;
    if (!s.source) {
      App.toast('Əvvəlcə profilini analiz et və ya kontent datası əlavə et.');
      $('#v3-connections')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); return;
    }
    const btn = $('#mimo-cta-button'); btn.disabled = true;
    try { await V3.openMimoWithContext({ source: s.source, limit: s.limit, from: s.from, to: s.to, origin: 'connections' }); }
    catch (e) { App.toast(friendly(e).text); }
    finally { btn.disabled = false; }
  });

  // OAuth return (?connection=platform&status=...)
  function handleConnectionReturn() {
    const url = new URL(location.href); const platform = url.searchParams.get('connection'); if (!platform) return;
    const status = url.searchParams.get('status');
    const job = url.searchParams.get('job');
    url.searchParams.delete('connection'); url.searchParams.delete('status'); url.searchParams.delete('id'); url.searchParams.delete('job'); history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
    const msg = { connected: job ? 'Hesab qoşuldu. Kontentlər avtomatik sinxronlaşır.' : 'Hesab uğurla qoşuldu.', denied: 'İcazə verilmədi. Hesab qoşulmadı.', invalid_state: 'Bağlantı sessiyasının vaxtı bitib. Yenidən cəhd et.', session_mismatch: 'Bağlantı başqa hesabla başladılıb. Yenidən cəhd et.', exchange_failed: 'Platforma bağlantını təsdiqləmədi. Bir az sonra yenidən cəhd et.', youtube_channel_missing: 'Bu Google hesabında YouTube kanalı tapılmadı.', facebook_page_missing: 'İdarə etdiyin Facebook Səhifəsi tapılmadı.', permission_denied: 'Bu iş məkanında hesab qoşmaq icazən yoxdur.' }[status] || 'Bağlantı tamamlanmadı.';
    App.showView('connections'); App.toast(`${LABELS.platform[platform] || platform}: ${t(msg)}`);
    if (job && status === 'connected') window.SignalV4?.watchSyncJob?.(job, LABELS.platform[platform] || platform);
  }

  V3.renderConnections = renderConnections; V3.activateLabTab = activateLabTab; V3.renderOnboarding = renderOnboarding;
})();
