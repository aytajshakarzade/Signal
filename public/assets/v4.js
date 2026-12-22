/* Signal Studio 4.0 — Next Best Content, Daily Brief, notifications, onboarding,
   Studio hand-off, publishing, smart analytics, sync history and the
   super-admin view. Uses the 3.0 helpers (window.SignalV3) and the shared app
   surface (window.SignalApp); no second Mimo or navigation is created. */
(() => {
  'use strict';
  const App = window.SignalApp; const V3 = window.SignalV3;
  if (!App || !V3) return;
  const { h, put, t, fmt, pct, dtStr, dateStr, label, friendly, stateBox, errorBox, skeleton, LABELS } = V3;
  const $ = (s, b = document) => b.querySelector(s);
  const $$ = (s, b = document) => [...b.querySelectorAll(s)];
  const lang = () => window.SignalI18n?.getLanguage?.() || 'az';
  const LEVEL = { high: 'Data: yüksək', medium: 'Data: orta', low: 'Data: az', insufficient: 'Data: kifayət deyil' };
  const PLATFORM_KEY = { Instagram: 'instagram', TikTok: 'tiktok', YouTube: 'youtube', Facebook: 'facebook', LinkedIn: 'linkedin' };
  const range = r => (r?.from ? `${dateStr(r.from)} → ${dateStr(r.to)}` : '');
  const signed = v => (v === null || v === undefined ? '—' : `${v > 0 ? '+' : ''}${v}%`);
  const fmtLabel = (kind, key) => { if (!key) return '—'; const v = label(kind, key); return v === key.replace(/_/g, ' ') ? v.charAt(0).toUpperCase() + v.slice(1) : v; };
  const prettyTime = hint => String(hint || '').replace(/\b(mon|tue|wed|thu|fri|sat|sun)\b/gi, d => label('weekday', d.toLowerCase())).replace(/(\d{2})-(\d{2})/, '$1:00–$2:00');

  // Next posting slot from a "thu · 18-24" style hint (best weekday/hour bucket).
  function nextSlot(hint) {
    const days = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
    const m = String(hint || '').toLowerCase();
    const day = Object.keys(days).find(d => m.includes(d)); const hour = (m.match(/(\d{2})-(\d{2})/) || [])[1];
    const d = new Date(); d.setSeconds(0, 0);
    if (m.includes('utc') && hour !== undefined) {
      const daysAhead = day === undefined ? 1 : (days[day] - d.getUTCDay() + 7) % 7 || 7;
      d.setUTCDate(d.getUTCDate() + daysAhead);
      d.setUTCHours(Number(hour) + 1, 0);
      return d.toISOString();
    }
    if (day !== undefined) { const diff = (days[day] - d.getDay() + 7) % 7 || 7; d.setDate(d.getDate() + diff); } else d.setDate(d.getDate() + 1);
    d.setHours(hour !== undefined ? Math.min(21, Number(hour) + 1) : 18, 0);
    return d.toISOString();
  }

  // ------------------------------------------------- Next Best Content
  const next = { rec: null };
  let nextRequest = 0, briefRequest = 0;
  async function renderNext() {
    const root = $('#v4-next'); if (!root || !App.state.user) return;
    const request = ++nextRequest;
    root.setAttribute('aria-busy', 'true');
    let r;
    try { r = await App.api(`/api/v3/recommendations/next?language=${lang()}`); }
    catch (e) { if (request === nextRequest) { put(root, errorBox(e, renderNext)); root.removeAttribute('aria-busy'); } return; }
    if (request !== nextRequest || !App.state.user) return;
    next.rec = r.recommendation;
    const head = (extra) => h('div', { class: 'card-heading v4-next-head' }, h('div', {}, h('span', { class: 'v4-kicker' }, h('span', { class: 'v4-spark', 'aria-hidden': 'true' }, '✦'), t('Mimo tövsiyəsi')), h('h2', { id: 'v4-next-title' }, t('Növbəti kontentin'))), extra || null);
    if (r.dataStatus !== 'ok' && !r.recommendation) {
      put(root, head(), stateBox('info', 'Tövsiyə üçün data lazımdır', 'Profilini analiz et və ya ən azı 3 kontent əlavə et. Mimo sonra növbəti paylaşımı təklif edəcək.', ['Profil analizi', () => App.showView('connections')]));
      root.removeAttribute('aria-busy'); return;
    }
    if (!r.recommendation) {
      const btn = h('button', { type: 'button', class: 'btn btn-primary' }, t('Tövsiyə hazırla'));
      btn.addEventListener('click', () => generateNext(btn));
      put(root, head(), h('div', { class: 'v4-next-empty' }, h('p', {'data-no-translate':r.evidence?'':null}, r.evidence || t('Mimo datanı analiz edib növbəti paylaşım üçün konkret təklif hazırlayacaq.')), h('small', { class: 'quiet-note' }, `${t(LEVEL[r.sufficiency.level])} · ${r.sufficiency.sample} ${t('kontent')}${r.aiAvailable ? '' : ` · ${t('AI əlçatan deyil — şablon istifadə olunacaq')}`}`), btn));
      root.removeAttribute('aria-busy'); return;
    }
    const rec = r.recommendation; const c = rec.content; const b = rec.basis || {};
    const refresh = h('button', { type: 'button', class: 'btn btn-outline btn-small' }, t('Yenilə'));
    refresh.addEventListener('click', () => generateNext(refresh, true));
    const meta = h('div', { class: 'v4-next-meta' },
      h('span', { class: 'pill' }, c.platform), c.format ? h('span', { class: 'pill' }, fmtLabel('format', c.format)) : null,
      c.durationSeconds ? h('span', { class: 'pill' }, `${c.durationSeconds} ${t('san.')}`) : null,
      c.postingTime ? h('span', { class: 'pill' }, `${t('Vaxt')}: ${prettyTime(c.postingTime)}`) : null,
      h('span', { class: `pill v4-level v4-level-${b.sufficiency?.level || 'low'}` }, t(LEVEL[b.sufficiency?.level] || 'Data')));
    const details = h('details', { class: 'v3-advanced v4-next-details' }, h('summary', {}, t('Ssenari, vizual və hashtag-lər')),
      h('div', { class: 'v3-advanced-body' },
        c.caption ? h('div', { class: 'v4-field' }, h('span', { class: 'mini-label' }, t('Caption')), h('p', { 'data-no-translate': '' }, c.caption)) : null,
        c.script?.length ? h('div', { class: 'v4-field' }, h('span', { class: 'mini-label' }, t('Video ssenarisi')), h('ol', { class: 'v4-script', 'data-no-translate': '' }, c.script.map(s => h('li', {}, h('b', {}, s.scene), ` ${s.visual}`, s.voiceover ? h('small', {}, s.voiceover) : null)))) : null,
        c.visualConcept ? h('div', { class: 'v4-field' }, h('span', { class: 'mini-label' }, t('Vizual konsept')), h('p', { 'data-no-translate': '' }, c.visualConcept)) : null,
        c.cta ? h('div', { class: 'v4-field' }, h('span', { class: 'mini-label' }, 'CTA'), h('p', { 'data-no-translate': '' }, c.cta)) : null,
        c.hashtags?.length ? h('p', { class: 'hashtags', 'data-no-translate': '' }, c.hashtags.join(' ')) : null,
        c.goal ? h('p', { class: 'quiet-note' }, `${t('Məqsəd')}: ${c.goal}`) : null));
    const why = h('details', { class: 'v3-advanced v4-next-why' }, h('summary', {}, t('Niyə bu tövsiyə?')),
      h('div', { class: 'v3-advanced-body' },
        h('p', { class: 'quiet-note' }, `${t('Mənbə')}: ${b.platform || c.platform} · ${b.sampleSize || 0} ${t('kontent')}${b.dateRange ? ` · ${range(b.dateRange)}` : ''} · ${t(LEVEL[b.sufficiency?.level] || '')}`),
        b.examples?.length ? h('div', {}, h('span', { class: 'mini-label' }, t('Əsaslandığı paylaşımlar')), h('ul', { class: 'v4-examples' }, b.examples.map(x => h('li', {}, x.url ? h('a', { href: x.url, target: '_blank', rel: 'noopener noreferrer', 'data-no-translate': '' }, x.title) : h('span', { 'data-no-translate': '' }, x.title), h('small', {}, `ER ${pct(x.engagementRate)}${x.views !== null && x.views !== undefined ? ` · ${fmt(x.views)} ${t('baxış')}` : ''}`))))) : null,
        rec.source === 'template' ? h('p', { class: 'quiet-note' }, t('AI əlçatan olmadığı üçün bu tövsiyə şablon əsasında hazırlanıb; statistik əsaslandırma sənin datandandır.')) : null));
    const create = h('button', { type: 'button', class: 'btn btn-primary' }, t('Kontent yarat'));
    create.addEventListener('click', () => toStudio(rec));
    const plan = h('button', { type: 'button', class: 'btn btn-outline' }, t('Plana əlavə et'));
    plan.addEventListener('click', () => V3.openPlanDialog({ title: c.topic || c.hook, caption: [c.hook, c.caption, (c.hashtags || []).join(' '), c.cta].filter(Boolean).join('\n\n'), platform: c.platform, format: fmtLabel('format', c.format), origin: 'next_best_content', recommendationId: rec.id, when: nextSlot(c.postingTime), onDone: () => accept(rec.id) }));
    const discuss = h('button', { type: 'button', class: 'btn btn-outline' }, t('Mimo ilə müzakirə et'));
    discuss.addEventListener('click', () => { window.SignalMimo?.open(); const input = $('#assistant-input'); if (input) { input.value = `${t('Bu tövsiyəni necə gücləndirək?')} “${c.hook || c.topic}”`; input.dispatchEvent(new Event('input')); input.focus(); } });
    const menu = V3.menu(t('Digər'), [[t('Başqa tövsiyə'), () => generateNext(refresh, true)], [t('Göstərmə'), () => dismiss(rec.id)]]);
    put(root, head(h('div', { class: 'v4-next-tools' }, r.fresh ? null : h('span', { class: 'quiet-note' }, t('Yeni data var')), r.fresh ? null : refresh)),
      h('div', { class: 'v4-next-body' },
        h('div', { class: 'v4-next-main' }, h('h3', { class: 'v4-next-topic', 'data-no-translate': LABELS.category[c.topic] ? null : '' }, LABELS.category[c.topic] ? label('category', c.topic) : (c.topic || '')), c.hook ? h('p', { class: 'v4-next-hook', 'data-no-translate': '' }, `“${c.hook}”`) : null, meta, c.reason ? h('p', { class:'quiet-note', 'data-no-translate':'' }, c.reason) : null),
        h('div', { class: 'v4-next-side' }, details, why)),
      h('div', { class: 'v4-next-actions' }, create, plan, discuss, menu));
    root.removeAttribute('aria-busy');
  }
  async function generateNext(btn, refresh = false) {
    btn.disabled = true; btn.setAttribute('aria-busy', 'true'); const old = btn.textContent; btn.textContent = t('Hazırlanır…');
    try { await App.api('/api/v3/recommendations/next', { method: 'POST', body: JSON.stringify({ refresh, language: lang() }) }); await renderNext(); }
    catch (e) { App.toast(friendly(e).text); btn.disabled = false; btn.textContent = old; btn.removeAttribute('aria-busy'); }
  }
  async function accept(id) { try { await App.api(`/api/v3/recommendations/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify({ status: 'accepted' }) }); } catch { /* status is informative only */ } }
  async function dismiss(id) { try { await App.api(`/api/v3/recommendations/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify({ status: 'dismissed' }) }); App.toast('Tövsiyə gizlədildi.'); void renderNext(); } catch (e) { App.toast(friendly(e).text); } }

  // Recommendation → Content Studio (no second AI call: the recommendation is the draft).
  function toStudio(rec) {
    const c = rec.content;
    App.showView('studio');
    const set = (sel, v) => { const el = $(sel); if (el && v) el.value = v; };
    set('#studio-brief', [c.topic, c.hook].filter(Boolean).join(': '));
    const platformSel = $('#studio-platform'); if (platformSel && [...platformSel.options].some(o => o.value === c.platform || o.textContent === c.platform)) platformSel.value = c.platform;
    const formatSel = $('#studio-format'); if (formatSel) formatSel.value = /video|reel|short/.test(c.format || '') ? 'reel' : /carousel/.test(c.format || '') ? 'carousel' : c.platform === 'LinkedIn' ? 'linkedin' : 'caption';
    App.renderStudioResult({ generated: { title: c.topic || c.hook || 'Kontent', hook: c.hook, caption: c.caption, script: c.script || [], carouselSlides: [], hashtags: c.hashtags || [], cta: c.cta, notes: [c.visualConcept, c.durationSeconds ? `${c.durationSeconds} ${t('san.')}` : '', c.reason].filter(Boolean).join(' · ') }, source: 'recommendation', disclaimer: t('Mimo tövsiyəsi əsasında. Redaktə et, qaralamalarda saxla və plana əlavə et.') });
    Object.assign(App.state.currentStudio, { recommendationId: rec.id, when: nextSlot(c.postingTime) });
    void accept(rec.id);
    $('#studio-output')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // ------------------------------------------------------------- Daily Brief
  const BRIEF_ICON = { performance: '↗', today: '✦', upcoming: '▦', overdue: '!', weak_format: '↘', opportunity: '◎', sync_problem: '⟲', no_data: '○' };
  function briefText(x) {
    const d = x.data || {};
    switch (x.type) {
      case 'performance': return [`${x.platform}: ${d.posts} ${t('paylaşım son 7 gündə')}`, d.medianEngagementRate !== null ? `median ER ${pct(d.medianEngagementRate)}${d.changeER !== null && d.changeER !== undefined ? ` (${signed(d.changeER)})` : ''}` : t('ER əlçatan deyil')].join(' · ');
      case 'history': return [x.platform, `${d.posts} ${t('kontent')}`, d.baseline.erCount ? `Median ER ${pct(d.baseline.medianEngagementRate)}` : t('ER əlçatan deyil'), d.example?.title].filter(Boolean).join(' · ');
      case 'today': return `${x.platform} · ${t('Bu gün üçün')}: ${[d.format && d.category && fmtLabel('category', d.category), d.hook && `${t('hook')}: ${fmtLabel('hook', d.hook)}`, d.group && `${fmtLabel(d.format ? 'format' : 'category',d.group.key)} · median ER ${pct(d.group.medianEngagementRate)} (n=${d.group.erCount})`].filter(Boolean).join(' · ')}`;
      case 'upcoming': return `${window.SignalI18n?.t('Qarşıdakı 3 gün') || 'Qarşıdakı 3 gün'}: ${d.items.map(i => `${dtStr(i.scheduledAt)} — ${i.title}`).join('; ')}`;
      case 'overdue': return `${d.count} ${t('planlanmış paylaşımın vaxtı keçib')}`;
      case 'weak_format': return `${t('Zəif nəticə')}: ${fmtLabel('format', d.key) !== d.key ? fmtLabel('format', d.key) : fmtLabel('category', d.key)} — median ER ${pct(d.medianEngagementRate)} (${t('baza')} ${pct(d.baseline)})`;
      case 'opportunity': return `${t('Az istifadə olunan imkan')}: ${fmtLabel(d.kind, d.key)} — median ER ${pct(d.medianEngagementRate)}`;
      case 'sync_problem': return `${LABELS.platform[x.platform] || x.platform}: ${t(d.status === 'expired' ? 'bağlantının müddəti bitib' : 'son sinxronizasiya alınmadı')}`;
      default: return t('Hələ data yoxdur. Profilini analiz et və ya CSV yüklə.');
    }
  }
  function briefAction(x) {
    if (x.type === 'sync_problem') return [t('Bağlantılar'), () => App.showView('connections')];
    if (x.type === 'upcoming' || x.type === 'overdue') return [t('Plana bax'), () => App.showView('calendar')];
    if (x.type === 'no_data') return [t('Profil analizi'), () => App.showView('connections')];
    if (x.type === 'today') return [t('Kontent yarat'), () => (next.rec ? toStudio(next.rec) : App.showView('studio'))];
    if (x.type === 'performance' || x.type === 'history' || x.type === 'weak_format' || x.type === 'opportunity') return [t('Ətraflı'), () => App.showView('reports')];
    return null;
  }
  async function renderBrief() {
    const root = $('#v4-brief'); if (!root || !App.state.user) return;
    if (!root.children.length) put(root, skeleton(3));
    const request = ++briefRequest;
    let b; try { b = await App.api('/api/v3/brief'); } catch (e) { if (request === briefRequest) put(root, errorBox(e, renderBrief)); return; }
    if (request !== briefRequest || !App.state.user) return;
    const meta = $('#v4-brief-meta'); if (meta) meta.textContent = `${t(LEVEL[b.sufficiency.level])}`;
    put(root, h('ul', { class: 'v4-brief-list' }, b.items.slice(0, 6).map(x => {
      const act = briefAction(x);
      return h('li', { class: `v4-brief-item v4-brief-${x.type}` }, h('span', { class: 'v4-brief-icon', 'aria-hidden': 'true' }, x.type === 'performance' && (x.data?.changeER || 0) < 0 ? '↘' : (BRIEF_ICON[x.type] || '•')),
        h('div', {}, h('p', { 'data-no-translate': x.type === 'upcoming' ? '' : null }, briefText(x)), x.range ? h('small', {}, `${range(x.range)}${x.sufficiency ? ` · ${t(LEVEL[x.sufficiency.level])}` : ''}`) : null),
        act ? h('button', { type: 'button', class: 'text-button', onclick: act[1] }, act[0]) : null);
    })), h('small', { class: 'quiet-note v4-brief-note' }, `${t('Real datadan hesablanıb')} · ${t('AI tokeni istifadə olunmayıb')}`));
  }

  // ---------------------------------------------------------- notifications
  const notif = { open: false, timer: null };
  async function loadNotifications() {
    if (!App.state.user) return;
    try {
      const r = await App.api('/api/v3/notifications');
      const count = $('#notif-count'); if (count) { count.textContent = r.unread > 9 ? '9+' : String(r.unread); count.classList.toggle('hidden', !r.unread); }
      $('#notif-button')?.setAttribute('aria-label', r.unread ? `${t('Bildirişlər')}: ${r.unread}` : t('Bildirişlər'));
      if (notif.open) renderNotifications(r.items);
      return r;
    } catch { return null; }
  }
  function renderNotifications(items) {
    const panel = $('#notif-panel'); if (!panel) return;
    put(panel, h('div', { class: 'notif-head' }, h('b', {}, t('Bildirişlər'))),
      items.length ? h('ul', { class: 'notif-list' }, items.map(n => h('li', { class: n.read ? '' : 'is-unread' }, h('button', { type: 'button', class: 'notif-item', onclick: () => followNotification(n) }, h('b', {}, t(n.title)), n.body ? h('span', {}, t(n.body)) : null, h('small', {}, dtStr(n.createdAt)))))) : h('p', { class: 'quiet-note notif-empty' }, t('Yeni bildiriş yoxdur.')));
  }
  function followNotification(n) {
    toggleNotifications(false);
    if (n.link?.mimoConversation) window.SignalMimo?.openConversation?.(n.link.mimoConversation);
    else if (n.link?.view) App.showView(n.link.view);
    else if (n.link?.url) window.open(n.link.url, '_blank', 'noopener');
  }
  async function toggleNotifications(force) {
    const panel = $('#notif-panel'), btn = $('#notif-button'); if (!panel || !btn) return;
    notif.open = force === undefined ? !notif.open : force;
    panel.classList.toggle('hidden', !notif.open); btn.setAttribute('aria-expanded', String(notif.open));
    if (notif.open) {
      put(panel, skeleton(3));
      const r = await loadNotifications(); if (r) renderNotifications(r.items);
      if (r?.unread) { try { await App.api('/api/v3/notifications/read', { method: 'POST', body: '{}' }); } catch { /* keep badge */ } $('#notif-count')?.classList.add('hidden'); }
    }
  }
  $('#notif-button')?.addEventListener('click', e => { e.stopPropagation(); void toggleNotifications(); });
  document.addEventListener('click', e => { if (notif.open && !e.target.closest('.notif-wrap')) void toggleNotifications(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && notif.open) { void toggleNotifications(false); $('#notif-button')?.focus(); } });

  // Account menu (topbar avatar): settings, admin (super admin only), sign out.
  document.addEventListener('click', e => {
    const item = e.target.closest('.account-menu .v3-menu-item'); if (!item) return;
    item.closest('details')?.removeAttribute('open');
    if (item.hasAttribute('data-signout')) $('#sign-out')?.click();
  });

  // Follow an automatic initial sync after OAuth returns.
  async function watchSyncJob(id, label) {
    for (let i = 0; i < 90; i++) {
      await new Promise(r => setTimeout(r, i < 5 ? 1500 : 3000));
      try {
        const { job } = await App.api(`/api/v3/sync-jobs/${encodeURIComponent(id)}`);
        if (job.status === 'done') { App.toast(`${label}: ${job.fetched} ${t('kontent sinxronlaşdı')}. ${t('Mimo ilkin analizi hazırladı.')}`); window.dispatchEvent(new CustomEvent('signal:scope')); void V3.renderConnections?.(); void loadNotifications(); return; }
        if (job.status === 'failed') { App.toast(`${label}: ${t('sinxronizasiya alınmadı')}`); void V3.renderConnections?.(); return; }
      } catch { return; }
    }
  }

  // ------------------------------------------------------------ sync history
  const REASON = { initial: 'İlk', manual: 'Əl ilə', scheduled: 'Avtomatik', recovery: 'Bərpa' };
  const JOB_STATUS = { done: 'Tamamlandı', failed: 'Alınmadı', running: 'Gedir', queued: 'Növbədə', retrying: 'Təkrar cəhd', interrupted: 'Dayandı' };
  async function openSyncHistory(c, p) {
    const dlg = h('dialog', { class: 'v3-dialog', 'aria-labelledby': 'hist-title' });
    const body = h('div', { class: 'v3-dialog-body' }, h('h3', { id: 'hist-title' }, `${p.label}: ${t('Sinxronizasiya tarixçəsi')}`), skeleton(4));
    dlg.append(body); dlg.addEventListener('close', () => dlg.remove()); document.body.append(dlg); dlg.showModal();
    try {
      const r = await App.api(`/api/v3/connections/${encodeURIComponent(c.id)}/sync-jobs`);
      const auto = h('input', { type: 'checkbox', checked: r.autoSync, id: 'hist-auto' });
      auto.addEventListener('change', async () => { try { await App.api(`/api/v3/connections/${encodeURIComponent(c.id)}/settings`, { method: 'PATCH', body: JSON.stringify({ autoSync: auto.checked }) }); App.toast(auto.checked ? 'Avtomatik sinxronizasiya açıqdır.' : 'Avtomatik sinxronizasiya söndürüldü.'); } catch (e) { auto.checked = !auto.checked; App.toast(friendly(e).text); } });
      put(body, h('h3', { id: 'hist-title' }, `${p.label}: ${t('Sinxronizasiya tarixçəsi')}`),
        h('label', { class: 'v4-toggle', for: 'hist-auto' }, auto, h('span', {}, `${t('Avtomatik sinxronizasiya')} · ${t('hər')} ${r.intervalHours} ${t('saatdan bir')}`)),
        r.items.length ? h('div', { class: 'table-wrap' }, h('table', { class: 'mini-table' }, h('thead', {}, h('tr', {}, [t('Tarix'), t('Növ'), t('Status'), t('Yeni'), t('Yenilənən')].map(x => h('th', {}, x)))),
          h('tbody', {}, r.items.map(j => h('tr', {}, h('td', {}, dtStr(j.createdAt)), h('td', {}, t(REASON[j.reason] || j.reason)), h('td', {}, `${t(JOB_STATUS[j.status] || j.status)}${j.attempts > 1 ? ` · ${j.attempts} ${t('cəhd')}` : ''}`), h('td', {}, fmt(j.imported)), h('td', {}, fmt(j.updated))))))) : stateBox('empty', 'Hələ sinxronizasiya yoxdur', ''),
        r.snapshots.length ? h('p', { class: 'quiet-note' }, `${t('İzləyici')}: ${r.snapshots.filter(s => s.followers !== null).map(s => `${dateStr(s.capturedAt)} — ${fmt(s.followers)}`).slice(-4).join(' · ') || t('platforma bu göstəricini vermir')}`) : null,
        h('div', { class: 'v3-dialog-actions' }, h('button', { type: 'button', class: 'btn btn-primary', onclick: () => dlg.close() }, t('Bağla'))));
    } catch (e) { put(body, errorBox(e)); }
  }

  // -------------------------------------------------------------- publishing
  const REASON_TEXT = { video_upload_only: 'YouTube API yalnız video faylı yükləməyi dəstəkləyir. Mətni kopyala və YouTube Studio-da paylaş.', content_posting_api_audit: 'TikTok Content Posting API audit tələb edir. Mətni kopyala və TikTok-da paylaş.', publishing_not_enabled: 'Bu platforma üçün paylaşım icazəsi serverdə aktiv deyil.', scope_missing: 'Hesab paylaşım icazəsi olmadan qoşulub. Hesabı yenidən qoş.', reconnect_required: 'Hesabı yenidən qoşmaq lazımdır.', not_supported: 'Bu platforma üçün API ilə paylaşım mümkün deyil.' };
  async function openPublish(item) {
    const dlg = h('dialog', { class: 'v3-dialog v4-publish', 'aria-labelledby': 'pub-title' });
    const body = h('div', { class: 'v3-dialog-body' }, h('h3', { id: 'pub-title' }, t('Yayımla və ya ixrac et')), skeleton(3));
    dlg.append(body); dlg.addEventListener('close', () => dlg.remove()); document.body.append(dlg); dlg.showModal();
    let caps; try { caps = await App.api('/api/v3/publishing/capabilities'); } catch (e) { put(body, errorBox(e)); return; }
    const key = PLATFORM_KEY[item.platform] || String(item.platform || '').toLowerCase();
    const accounts = caps.connections.filter(c => c.platform === key);
    const status = h('p', { class: 'quiet-note', role: 'status' });
    const text = [item.title, '', item.caption || ''].join('\n').trim();
    const copy = h('button', { type: 'button', class: 'btn btn-outline btn-small' }, t('Mətni kopyala'));
    copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(text); App.toast('Kopyalandı.'); await App.api('/api/v3/publishing/export', { method: 'POST', body: JSON.stringify({ calendarItemId: item.id }) }); } catch { App.toast('Kopyalama mümkün olmadı.'); } });
    const download = h('button', { type: 'button', class: 'btn btn-outline btn-small' }, t('.txt yüklə'));
    download.addEventListener('click', async () => { try { const r = await App.api('/api/v3/publishing/export', { method: 'POST', body: JSON.stringify({ calendarItemId: item.id }) }); const a = h('a', { href: URL.createObjectURL(new Blob([r.text], { type: 'text/plain' })), download: r.filename }); document.body.append(a); a.click(); a.remove(); } catch (e) { App.toast(friendly(e).text); } });
    const urlInput = h('input', { type: 'url', id: 'pub-url', placeholder: 'https://…', inputmode: 'url', value: item.publishedUrl || '' });
    const markBtn = h('button', { type: 'button', class: 'btn btn-outline btn-small' }, t('Yayımlandı kimi qeyd et'));
    markBtn.addEventListener('click', async () => { try { await App.api('/api/v3/publishing/manual', { method: 'POST', body: JSON.stringify({ calendarItemId: item.id, url: urlInput.value.trim() }) }); App.toast('Yayımlandı kimi qeyd edildi.'); dlg.close(); window.dispatchEvent(new CustomEvent('signal:calendar-changed')); } catch (e) { status.textContent = friendly(e).text; } });
    const apiSection = [];
    for (const acc of accounts) {
      if (!acc.canPublish) { apiSection.push(h('div', { class: 'v4-pub-account is-disabled' }, h('b', {}, `${LABELS.platform[acc.platform]} · ${acc.handle ? `@${acc.handle}` : acc.name}`), h('small', {}, t(REASON_TEXT[acc.reason] || 'API ilə paylaşım əlçatan deyil.')))); continue; }
      const media = acc.needs === 'image_url' ? h('input', { type: 'url', placeholder: 'https://… (şəkil linki)', 'aria-label': t('Şəkil linki') }) : null;
      const previewBtn = h('button', { type: 'button', class: 'btn btn-primary btn-small' }, t('Önizlə'));
      const holder = h('div', { class: 'v4-pub-preview' });
      previewBtn.addEventListener('click', async () => {
        previewBtn.disabled = true;
        try {
          const r = await App.api('/api/v3/publishing/preview', { method: 'POST', body: JSON.stringify({ calendarItemId: item.id, connectionId: acc.connectionId, mediaUrl: media?.value.trim() || '' }) });
          if (!r.job) { holder.replaceChildren(h('p', { class: 'quiet-note' }, t(r.capability.missing === 'media_url' ? 'Instagram üçün şəkil linki lazımdır.' : (REASON_TEXT[r.capability.reason] || 'API ilə paylaşım əlçatan deyil.')))); previewBtn.disabled = false; return; }
          const agree = h('input', { type: 'checkbox', id: `pub-agree-${acc.connectionId}` });
          const go = h('button', { type: 'button', class: 'btn btn-primary btn-small', disabled: true }, t('İndi paylaş'));
          agree.addEventListener('change', () => { go.disabled = !agree.checked; });
          go.addEventListener('click', async () => {
            go.disabled = true; go.setAttribute('aria-busy', 'true');
            try { const done = await App.api(`/api/v3/publishing/${encodeURIComponent(r.job.id)}/confirm`, { method: 'POST', body: JSON.stringify({ confirm: true }) }); App.toast('Paylaşıldı.'); status.textContent = done.job.url || ''; dlg.close(); window.dispatchEvent(new CustomEvent('signal:calendar-changed')); }
            catch (e) { status.textContent = friendly(e).text; go.disabled = false; go.removeAttribute('aria-busy'); }
          });
          holder.replaceChildren(h('div', { class: 'v4-pub-card' }, h('span', { class: 'mini-label' }, `${t('Önizləmə')} · ${r.preview.account}`), h('p', { 'data-no-translate': '' }, r.preview.caption), r.preview.mediaUrl ? h('small', {}, r.preview.mediaUrl) : null),
            h('label', { class: 'v4-toggle', for: `pub-agree-${acc.connectionId}` }, agree, h('span', {}, `${t('Təsdiq edirəm: bu paylaşım')} ${r.preview.account} ${t('hesabında dərc olunacaq.')}`)), go);
        } catch (e) { status.textContent = friendly(e).text; previewBtn.disabled = false; }
      });
      apiSection.push(h('div', { class: 'v4-pub-account' }, h('b', {}, `${LABELS.platform[acc.platform]} · ${acc.handle ? `@${acc.handle}` : acc.name}`), media, previewBtn, holder));
    }
    put(body, h('h3', { id: 'pub-title' }, t('Yayımla və ya ixrac et')),
      h('p', { class: 'quiet-note' }, `${item.platform} · ${dtStr(item.scheduledAt)} · ${t('Heç nə sənin təsdiqin olmadan paylaşılmır.')}`),
      h('section', { class: 'v4-pub-section' }, h('h4', {}, t('Rəsmi API ilə')), apiSection.length ? apiSection : h('p', { class: 'quiet-note' }, t('Bu platforma üçün qoşulmuş hesab yoxdur.'))),
      h('section', { class: 'v4-pub-section' }, h('h4', {}, t('Əl ilə paylaşım')), h('div', { class: 'v4-pub-row' }, copy, download),
        h('div', { class: 'field' }, h('label', { for: 'pub-url' }, t('Paylaşım linki (istəyə görə)')), urlInput), markBtn),
      status, h('div', { class: 'v3-dialog-actions' }, h('button', { type: 'button', class: 'btn btn-outline', onclick: () => dlg.close() }, t('Bağla'))));
  }
  async function decorateCalendar() {
    if (!App.state.user || !$('#calendar-list .agenda-item')) return;
    try {
      const { items } = await App.api('/api/v3/calendar/performance');
      for (const [id, m] of Object.entries(items)) {
        const card = $(`#calendar-list .agenda-item[data-id="${CSS.escape(id)}"] .agenda-main`); if (!card || card.querySelector('.agenda-perf')) continue;
        card.append(h('small', { class: 'agenda-perf' }, [m.views !== null ? `${fmt(m.views)} ${t('baxış')}` : null, m.likes !== null ? `${fmt(m.likes)} ${t('bəyənmə')}` : null, m.comments !== null ? `${fmt(m.comments)} ${t('şərh')}` : null].filter(Boolean).join(' · ') || t('Nəticə sinxronlaşıb')));
      }
    } catch { /* performance is optional decoration */ }
  }
  window.addEventListener('signal:calendar-rendered', () => { void decorateCalendar(); });

  // -------------------------------------------------------- smart analytics
  let analyticsRequest = 0, paintId = 0;
  function trendChart(series, platform) {
    const W = 560, H = 140, P = 24; const n = series.length; if (!n) return null;
    const maxPosts = Math.max(1, ...series.map(s => s.posts)); const ers = series.map(s => s.medianEngagementRate).filter(v => v !== null); const maxEr = Math.max(1, ...ers);
    const bw = (W - P * 2) / n;
    const paint='volume-'+(++paintId);
    const bars = series.map((s,i)=>{
      const width=Math.min(68,bw*.7), left=P+i*bw+(bw-width)/2, right=left+width;
      const top=H-P-s.posts/maxPosts*(H-P*2), bottom=H-P;
      const z=Math.min(6,bw*.12);
      if(!s.posts) return '';
      return `<g class="prism"><rect x="${left}" y="${top}" width="${right-left}" height="${bottom-top}" fill="url(#${paint})"/>
        <path fill="#b795ff" d="M${left} ${top}h${right-left}l${z} ${-z}h${left-right}Z"/>
        <path fill="#5220b0" d="M${right} ${top}l${z} ${-z}v${bottom-top}l${-z} ${z}Z"/></g>`;
    }).join('');
    const pts = series.map((s, i) => (s.medianEngagementRate === null ? null : `${(P + i * bw + bw / 2).toFixed(1)},${(H - P - (s.medianEngagementRate / maxEr) * (H - P * 2)).toFixed(1)}`)).filter(Boolean);
    const line = pts.length > 1 ? `<polyline points="${pts.join(' ')}" class="v4-line" fill="none"/>` : '';
    const dots = pts.map(p => `<circle cx="${p.split(',')[0]}" cy="${p.split(',')[1]}" r="3" class="v4-dot"/>`).join('');
    const svg = h('div', { class: 'v4-chart', role: 'img', 'aria-label': `${platform}: ${t('həftəlik paylaşım sayı (sütun) və median ER (xətt)')}` });
    svg.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${paint}"><stop stop-color="#aa80ff"/><stop offset="1" stop-color="#7133ee"/></linearGradient></defs><line x1="${P}" y1="${H - P}" x2="${W - P}" y2="${H - P}" class="v4-axis"/>${bars}${line}${dots}<text x="${P}" y="${H - 6}" class="v4-tick">${series[0].weekStart}</text><text x="${W - P}" y="${H - 6}" text-anchor="end" class="v4-tick">${series.at(-1).weekStart}</text></svg>`;
    svg.dataset.levels=JSON.stringify(series.map(s=>s.posts/maxPosts*(H-P*2)));
    const chart = svg.querySelector('svg');
    chart.removeAttribute('aria-hidden');
    svg.setAttribute('role','group');
    const info=h('output',{class:'chart-readout','aria-live':'polite'});
    svg.prepend(info);
    const zones = series.map((s,i)=>{
      const zone=document.createElementNS('http://www.w3.org/2000/svg','rect');
      const value=s.weekStart+' · '+s.posts+' '+t('paylaşım')+' · ER '+(s.medianEngagementRate===null?'—':pct(s.medianEngagementRate));
      for(const [key,val] of Object.entries({x:P+i*bw,y:4,width:bw,height:H-P-4,tabindex:0,role:'button','aria-label':value,class:'chart-zone'})) zone.setAttribute(key,val);
      function select(){
        chart.querySelector('.picked')?.classList.remove('picked');
        zone.classList.add('picked');
        info.textContent=value;
      }
      zone.onpointerenter=zone.onclick=zone.onfocus=select;
      zone.onkeydown=e=>{
        if(['Enter',' '].includes(e.key)){ e.preventDefault();select(); }
        if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
          e.preventDefault();
          zones[i+(e.key==='ArrowRight'?1:-1)]?.focus();
        }
      };
      chart.append(zone);
      return zone;
    });
    zones.at(-1).onclick();
    return svg;
  }
  const bars = (groups, kind) => h('ul', { class: 'bar-list' }, groups.slice(0, 5).map(g => { const max = Math.max(...groups.map(x => x.medianEngagementRate || 0), 1); return h('li', {}, h('span', { class: 'bar-label', title: label(kind, g.key) }, label(kind, g.key)), h('span', { class: 'bar-track' }, h('i', { style: `width:${((g.medianEngagementRate || 0) / max) * 100}%` })), h('span', { class: 'bar-value' }, pct(g.medianEngagementRate), h('small', {}, ` · ${g.erCount}/${g.count}`))); }));
  async function renderAnalytics() {
    const root = $('#v4-analytics'); if (!root || !App.state.user) return;
    put(root, h('section', { class: 'workspace-card' }, skeleton(5)));
    const request = ++analyticsRequest;
    const { reportPeriod: period, reportPlatform: platform, reportFrom: from, reportTo: to } = App.state;
    const query = new URLSearchParams({ period, platform, from, to });
    let d;
    try { d = await App.api(`/api/v3/analytics/smart?${query}`); }
    catch (e) { if (request === analyticsRequest) put(root, h('section', { class: 'workspace-card' }, errorBox(e, renderAnalytics))); return; }
    if (request !== analyticsRequest || !App.state.user) return;
    const seg = h('div', { class: 'segmented', role: 'group', 'aria-label': t('Dövr') }, [['week', 'Həftə'], ['month', 'Ay'], ['year', 'İllik · 365 gün']].map(([key, label]) => h('button', { type: 'button', class: period === key && !from && !to ? 'is-selected' : '', 'aria-pressed': String(period === key && !from && !to), onclick: () => App.setReportFilters({ period: key, from: '', to: '' }) }, t(label))));
    const platforms = Object.keys(d.byPlatform);
    const available = d.availablePlatforms || platforms;
    const pf = available.length || platform ? h('select', { 'aria-label': t('Platforma'), onchange: event => App.setReportFilters({ platform: event.target.value }) }, h('option', { value: '' }, t('Bütün platformalar')), [...new Set([...available, ...(platform ? [platform] : [])])].map(p => h('option', { value: p, selected: p === platform }, p))) : null;
    const explainOut = h('div', { class: 'v4-explain', 'aria-live': 'polite' });
    const explain = h('button', { type: 'button', class: 'btn btn-outline btn-small' }, t('Mimo ilə izah et'));
    explain.addEventListener('click', async () => { explain.disabled = true; put(explainOut, skeleton(3)); try { const r = await App.api('/api/v3/analytics/explain', { method: 'POST', body: JSON.stringify({ period, language: lang(), platform, from, to }) }); const box = h('div', { class: 'assistant-rich', 'data-no-translate': '' }); box.innerHTML = App.renderMarkdownLite(r.explanation); put(explainOut, h('span', { class: 'mini-label' }, `Mimo · ${t('Real datadan hesablanıb')}${r.cached ? ` · ${t('yaddaşdan')}` : ''}`), box); } catch (e) { put(explainOut, errorBox(e)); } finally { explain.disabled = false; } });
    if (!platforms.length) { put(root, h('section', { class: 'workspace-card' }, h('div', { class: 'card-heading' }, h('h2', {}, t('Performans')), seg, pf), stateBox('empty', 'Analiz üçün data yoxdur', 'Profilini analiz et və ya CSV yüklə.', ['Profil analizi', () => App.showView('connections')]))); return; }
    const cards = d.comparison.platforms.map(r => h('article', { class: 'v4-cmp' }, h('b', {}, r.platform),
      h('div', { class: 'v4-cmp-row' }, h('span', {}, t('Paylaşım')), h('strong', {}, fmt(r.current.posts)), h('small', { class: r.change.posts >= 0 ? 'is-up' : 'is-down' }, `${r.change.posts >= 0 ? '+' : ''}${r.change.posts}`)),
      h('div', { class: 'v4-cmp-row' }, h('span', {}, 'Median ER'), h('strong', {}, pct(r.current.medianEngagementRate)), h('small', { class: (r.change.medianEngagementRate || 0) >= 0 ? 'is-up' : 'is-down' }, signed(r.change.medianEngagementRate))),
      h('div', { class: 'v4-cmp-row' }, h('span', {}, t('Baxış')), h('strong', {}, r.current.totalViews === null ? t('əlçatan deyil') : fmt(r.current.totalViews)), h('small', { class: (r.change.totalViews || 0) >= 0 ? 'is-up' : 'is-down' }, signed(r.change.totalViews))),
      h('small', { class: 'quiet-note' }, `${t('əvvəlki dövr')}: ${r.previous.posts} ${t('paylaşım')} · ${t(LEVEL[r.sufficiency.level])}`)));
    const perPlatform = Object.entries(d.byPlatform).map(([p, v]) => h('section', { class: 'ana-card v4-platform' },
      h('h3', {}, p, h('small', {}, ` · ${v.sampleSize} ${t('kontent')} · ${range(v.dateRange)}`)),
      d.weekly[p] ? trendChart(d.weekly[p], p) : null,
      h('div', { class: 'ana-grid ana-grid-2' },
        v.formats.length ? h('div', {}, h('h4', {}, t('Formatlar')), bars(v.formats, 'format')) : null,
        v.categories.length ? h('div', {}, h('h4', {}, t('Mövzular')), bars(v.categories, 'category')) : null),
      h('p', { class: 'quiet-note' }, [d.frequency[p] ? `${t('Tezlik')}: ${d.frequency[p].perWeek} ${t('paylaşım/həftə')} (${fmt(d.frequency[p].weeks)} ${t('həftə')})` : '', v.notes.includes('views_unavailable') ? t('Bu mənbədə baxış sayı yoxdur.') : ''].filter(Boolean).join(' · '))));
    const followers = d.followers.length ? h('section', { class: 'ana-card' }, h('h3', {}, t('İzləyici artımı')), h('ul', { class: 'plain-list' }, d.followers.map(f => h('li', {}, `${LABELS.platform[f.platform] || f.platform}: ${fmt(f.current)}${f.change !== null ? ` (${f.change >= 0 ? '+' : ''}${fmt(f.change)} · ${dateStr(f.since)} ${t('tarixindən')})` : ` · ${t('artım üçün ən azı iki ölçü lazımdır')}`}`)))) : null;
    const audience = d.audience.length ? h('section', { class: 'ana-card' }, h('h3', {}, t('Auditoriya (ölkələr)')), d.audience.map(a => h('p', { class: 'quiet-note' }, `${LABELS.platform[a.platform] || a.platform}: ${a.audience.rows.slice(0, 5).map(r => `${r.key} ${fmt(r.value)}`).join(' · ')}`))) : null;
    put(root, h('section', { class: 'workspace-card v4-analytics' },
      h('div', { class: 'card-heading' }, h('div', {}, h('h2', {}, t('Performans')), h('p', { class: 'page-description' }, `${t('Əvvəlki dövrlə müqayisə. Platformalar ayrıca hesablanır.')} ${range(d.dateRange)}`)), h('div', { class: 'v4-analytics-tools' }, seg, pf, explain)),
      explainOut, h('div', { class: 'v4-cmp-grid' }, cards), ...perPlatform, h('div', { class: 'ana-grid ana-grid-2' }, followers, audience)));
  }

  // ------------------------------------------------------------- onboarding
  const ACCOUNT_TYPES = [['individual', 'Kontent yaradıcısı', 'Şəxsi brend, bloq'], ['business', 'Biznes', 'Öz brendin üçün'], ['agency', 'Agentlik', 'Müştəri hesabları']];
  const GOALS = [['engagement', 'Engagement'], ['awareness', 'Tanınma'], ['leads', 'Müraciətlər'], ['sales', 'Satış'], ['community', 'İcma']];
  async function maybeOnboard() {
    if (!App.state.user || document.querySelector('.v4-onboarding') || document.body.classList.contains('tour-is-open')) return;
    let r; try { r = await App.api('/api/v3/onboarding/profile'); } catch (error) { App.toast(friendly(error).text); return; }
    if (!App.state.user || document.querySelector('.v4-onboarding')) return;
    const profile = r.profile || {};
    const data = { accountType: profile.accountType || V3.boot?.workspace?.accountType || 'individual', sector: profile.sector || '', audience: profile.audience || '', goal: profile.goal || 'engagement', voice: profile.voice || '', platforms: profile.platforms || [] };
    const dlg = h('dialog', { class: 'v3-dialog v4-onboarding', 'aria-labelledby': 'onb-title' });
    let step = 1;
    const save = async (extra) => { try { await App.api('/api/v3/onboarding/profile', { method: 'PUT', body: JSON.stringify({ ...data, ...extra }) }); await V3.loadBoot?.(); return true; } catch (e) { App.toast(friendly(e).text); return false; } };
    const skip = h('button', { type: 'button', class: 'text-button', onclick: () => dlg.close() }, t('Keç'));
    function render() {
      const progress = h('div', { class: 'v4-onb-progress', 'aria-label': `${step} / 2` }, h('i', { class: step >= 1 ? 'is-on' : '' }), h('i', { class: step >= 2 ? 'is-on' : '' }));
      let content;
      if (step === 1) {
        const choices = h('div', { class: 'v4-choice-grid', role: 'radiogroup', 'aria-label': t('Hesab növü') }, ACCOUNT_TYPES.map(([k, l, s]) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(data.accountType === k), class: `v4-choice${data.accountType === k ? ' is-selected' : ''}`, onclick: () => { data.accountType = k; render(); } }, h('b', {}, t(l)), h('small', {}, t(s)))));
        const sector = h('input', { id: 'onb-sector', maxlength: 100, value: data.sector, placeholder: t('Məs. təhsil, texnologiya, gözəllik') }); sector.addEventListener('input', () => { data.sector = sector.value; });
        const audience = h('input', { id: 'onb-audience', maxlength: 300, value: data.audience, placeholder: t('Məs. 18–25 yaş tələbələr') }); audience.addEventListener('input', () => { data.audience = audience.value; });
        content = [h('h3', { id: 'onb-title' }, t('Səni tanıyaq')), h('p', { class: 'quiet-note' }, t('Mimo tövsiyələri bu məlumatlara görə fərdiləşdirir. Hamısı istəyə görədir.')), choices,
          h('div', { class: 'field' }, h('label', { for: 'onb-sector' }, t('Fəaliyyət sahəsi')), sector), h('div', { class: 'field' }, h('label', { for: 'onb-audience' }, t('Hədəf auditoriya')), audience)];
      } else {
        const goals = h('div', { class: 'chip-row', role: 'radiogroup', 'aria-label': t('Əsas məqsəd') }, GOALS.map(([k, l]) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(data.goal === k), class: `chip${data.goal === k ? ' is-selected' : ''}`, onclick: () => { data.goal = k; render(); } }, t(l))));
        const voice = h('input', { id: 'onb-voice', maxlength: 300, value: data.voice, placeholder: t('Məs. səmimi, ekspert, qısa') }); voice.addEventListener('input', () => { data.voice = voice.value; });
        const plats = h('div', { class: 'chip-row', role: 'group', 'aria-label': t('Platformalar') }, ['instagram', 'tiktok', 'youtube', 'facebook', 'linkedin', 'pinterest'].map(k => h('button', { type: 'button', 'aria-pressed': String(data.platforms.includes(k)), class: `chip${data.platforms.includes(k) ? ' is-selected' : ''}`, onclick: () => { data.platforms = data.platforms.includes(k) ? data.platforms.filter(x => x !== k) : [...data.platforms, k]; render(); } }, LABELS.platform[k])));
        content = [h('h3', { id: 'onb-title' }, t('Məqsəd və üslub')), h('span', { class: 'field-label' }, t('Əsas məqsəd')), goals, h('div', { class: 'field' }, h('label', { for: 'onb-voice' }, t('Brend dili və üslubu')), voice), h('span', { class: 'field-label' }, t('İstifadə etdiyin platformalar')), plats];
      }
      const nextBtn = h('button', { type: 'button', class: 'btn btn-primary' }, t(step === 1 ? 'Davam et' : 'Hazırdır'));
      nextBtn.addEventListener('click', async () => {
        if (step === 1) { step = 2; render(); return; }
        nextBtn.disabled = true; if (!await save({ complete: true })) { nextBtn.disabled = false; return; } dlg.close();
        App.toast('Profil yadda saxlanıldı. İndi profilini analiz et.'); App.showView('connections');
      });
      const back = step === 2 ? h('button', { type: 'button', class: 'btn btn-outline', onclick: () => { step = 1; render(); } }, t('Geri')) : null;
      put(dlg, h('div', { class: 'v3-dialog-body' }, h('div', { class: 'v4-onb-top' }, progress, skip), ...content, h('div', { class: 'v3-dialog-actions' }, back, nextBtn)));
      dlg.querySelector('h3')?.focus?.();
    }
    render(); dlg.addEventListener('close', () => dlg.remove()); dlg.addEventListener('cancel', event => { event.preventDefault(); void save({ skip: true }).then(ok => { if (ok && dlg.open) dlg.close(); }); });
    document.body.append(dlg); dlg.showModal();
  }

  // ------------------------------------------------------------ admin view
  async function renderAdmin() {
    if(window.SignalAdmin)return window.SignalAdmin.render();
    const root = $('#v4-admin'); if (!root) return;
    put(root, h('section', { class: 'workspace-card' }, skeleton(6)));
    let d; try { d = await App.api('/api/v3/admin/dashboard'); } catch (e) { put(root, h('section', { class: 'workspace-card' }, errorBox(e))); return; }
    const kpi = (k, v, note) => h('article', { class: 'kpi-card' }, h('span', {}, t(k)), h('strong', {}, v), note ? h('small', {}, note) : null);
    const table = (title, obj) => h('section', { class: 'ana-card' }, h('h4', {}, t(title)), Object.keys(obj || {}).length ? h('table', { class: 'mini-table' }, h('tbody', {}, Object.entries(obj).sort((a, b) => b[1] - a[1]).map(([k, v]) => h('tr', {}, h('td', { 'data-no-translate': '' }, k), h('td', {}, fmt(v)))))) : h('p', { class: 'quiet-note' }, '—'));
    put(root,
      h('section', { class: 'workspace-card' }, h('div', { class: 'card-heading' }, h('div', {}, h('h2', {}, t('Platforma')), h('p', { class: 'page-description' }, `${t('Yeniləndi')}: ${dtStr(d.generatedAt)} · ${t('Tokenlər və parollar burada göstərilmir.')}`)), h('button', { type: 'button', class: 'btn btn-outline btn-small', onclick: renderAdmin }, t('Yenilə'))),
        h('div', { class: 'kpi-grid' }, kpi('İstifadəçilər', fmt(d.users.total), `${fmt(d.users.verified)} ${t('təsdiqlənib')}`), kpi('Aktiv (7 gün)', fmt(d.users.active7d)), kpi('Yeni qeydiyyat', fmt(d.users.new7d), `30 ${t('gün')}: ${fmt(d.users.new30d)}`), kpi('AI sorğusu (30 gün)', fmt(d.ai.requests30d), `${fmt(d.ai.failed)} ${t('uğursuz')}`)),
        h('div', { class: 'kpi-grid' }, kpi('Input token', fmt(d.ai.inputTokens)), kpi('Output token', fmt(d.ai.outputTokens)), kpi('Bağlantılar', fmt(d.connections.total)), kpi('Sinxron (7 gün)', fmt(d.sync.last7d), `${t('hər')} ${d.sync.intervalHours} ${t('saatdan bir')}`))),
      h('div', { class: 'ana-grid' }, table('Planlar', d.users.byPlan), table('AI funksiyaları', d.ai.byFeature), table('AI xətaları', d.ai.errorsByFeature), table('Bağlantılar (platforma)', d.connections.byPlatform), table('Bağlantılar (status)', d.connections.byStatus), table('Sinxronizasiya statusları', d.sync.byStatus), table('Paylaşım statusları', d.publishing.byStatus), table('Gündəlik AI limiti', d.limits.dailyAiByPlan)),
      h('section', { class: 'workspace-card' }, h('h3', {}, t('Sistem sağlamlığı')), h('ul', { class: 'plain-list', 'data-no-translate': '' },
        h('li', {}, `Node ${d.system.node} · ${d.system.databaseDriver} · ${d.system.memoryMb} MB · uptime ${Math.round(d.system.uptimeSeconds / 60)} min`),
        h('li', {}, `AI: ${d.ai.provider ? `${d.ai.provider.primary}${d.ai.provider.primaryConfigured ? '' : ' (not configured)'}${d.ai.provider.fallback ? ` → ${d.ai.provider.fallback}` : ''}` : '—'}`),
        h('li', {}, `OAuth: ${Object.entries(d.connections.configured).map(([k, v]) => `${k} ${v ? '✓' : '—'}`).join(' · ')}`),
        h('li', {}, `Sync engine: ${d.sync.engine.active} active · ${d.sync.engine.queued} queued`),
        h('li', {}, `Migrations: ${d.system.migrations.length}`))));
  }

  // ------------------------------------------------------------- lifecycle
  function applyRole() { $('#admin-menu-item')?.classList.toggle('hidden', !V3.boot?.superAdmin); }
  $('#edit-onboarding')?.addEventListener('click', () => void maybeOnboard());
  window.addEventListener('signal:workspace', () => { applyRole(); void loadNotifications();
    clearInterval(notif.timer); notif.timer = setInterval(() => { if (document.visibilityState === 'visible') void loadNotifications(); }, 60000); });
  window.addEventListener('signal:view', ({ detail }) => {
    if (detail.name === 'overview') { void renderNext(); void renderBrief(); }
    if (detail.name === 'reports') void renderAnalytics();
    if (detail.name === 'admin') { if (V3.boot?.superAdmin) void renderAdmin(); else App.showView('overview'); }
  });
  window.addEventListener('signal-language-change', () => {
    if (!App.state.user || !document.body.classList.contains('in-workspace')) return;
    // Only refresh read-only summaries. Never submit a new AI request on a language change.
    if ($('#view-overview')?.classList.contains('is-active')) { void renderNext(); void renderBrief(); }
    if ($('#view-reports')?.classList.contains('is-active')) void renderAnalytics();
  });
  window.addEventListener('signal:scope', event => {
    if (!event.detail?.overviewAlreadyLoaded && $('#view-overview')?.classList.contains('is-active')) { void renderNext(); void renderBrief(); }
    if ($('#view-reports')?.classList.contains('is-active')) void renderAnalytics();
  });
  window.addEventListener('signal:calendar-changed', () => { if ($('#view-overview')?.classList.contains('is-active')) void renderBrief(); });
  window.addEventListener('signal:report-filters', () => { if ($('#view-reports')?.classList.contains('is-active')) void renderAnalytics(); });
  window.addEventListener('signal:logout', () => { ++analyticsRequest; ++nextRequest; ++briefRequest; clearInterval(notif.timer); next.rec = null; });
  window.SignalV4 = { renderNext, renderBrief, renderAnalytics, openPublish, openSyncHistory, watchSyncJob, toStudio, nextSlot };
})();
