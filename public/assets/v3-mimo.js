/* Signal Studio 3.0 — Mimo: data context bar, guided content creation with
   quick-reply chips, editable result card, and voice messages (MediaRecorder →
   server-side speech-to-text → editable text; never auto-sent). */
(() => {
  'use strict';
  const App = window.SignalApp; const V3 = window.SignalV3;
  if (!App || !V3) return;
  const { h, put, t, rid, friendly, label, dateStr } = V3;
  const $ = (s, b = document) => b.querySelector(s);
  const $$ = (s, b = document) => [...b.querySelectorAll(s)];
  const message = value => window.SignalI18n?.t(value) || value;
  const list = () => $('#assistant-messages');
  const mimo = V3.mimo = { context: null, guided: null };

  // ---------------------------------------------------- unified Mimo panel
  // One DOM (#mimo-core), one conversation state. States: closed · open ·
  // minimized (header only) · expanded (core moved into the assistant view).
  // On phones the open panel is full-screen and follows the visual viewport so
  // the composer stays above the on-screen keyboard.
  const core = $('#mimo-core');
  const panel = () => $('#signal-chat-panel');
  const widget = () => $('#signal-chat-widget');
  const launcher = () => $('#signal-chat-launcher');
  const mobileMq = window.matchMedia('(max-width: 640px)');
  const ui = { state: 'closed', lastView: 'overview', lastFocus: null };
  function mountInPanel() { const p = panel(); if (p && core && core.parentElement !== p) p.append(core); }
  function setState(next) {
    ui.state = next;
    const p = panel(), w = widget(), l = launcher(); if (!p || !w || !l) return;
    const open = next === 'open' || next === 'minimized';
    p.classList.toggle('hidden', !open);
    w.classList.toggle('is-open', open); w.classList.toggle('is-minimized', next === 'minimized'); w.classList.toggle('is-expanded', next === 'expanded');
    l.setAttribute('aria-expanded', String(open || next === 'expanded'));
    core?.classList.toggle('is-minimized', next === 'minimized'); core?.classList.toggle('is-expanded', next === 'expanded');
    const mobileOpen = next === 'open' && mobileMq.matches;
    document.documentElement.classList.toggle('mimo-mobile-open', mobileOpen);
    $('#mimo-minimize-btn')?.toggleAttribute('hidden', next === 'expanded' || mobileMq.matches);
    const exp = $('#mimo-expand-btn');
    if (exp) { const collapse = next === 'expanded'; exp.setAttribute('aria-label', t(collapse ? 'Panelə qaytar' : 'Genişləndir')); exp.title = exp.getAttribute('aria-label'); exp.classList.toggle('is-collapse', collapse); exp.hidden = mobileMq.matches; }
    syncViewport();
  }
  function open({ focus = true } = {}) {
    if (!App.state.user) { mountInPanel(); }
    if (ui.state === 'expanded') { $('#assistant-input')?.focus(); return; }
    ui.lastFocus = document.activeElement;
    mountInPanel(); setState('open'); renderContextBar();
    if (focus) setTimeout(() => (mobileMq.matches ? core?.querySelector('.mimo-head-actions button') : $('#assistant-input'))?.focus(), 50);
  }
  function close() {
    if (ui.state === 'expanded') { collapse(false); }
    setState('closed'); closeHistory();
    if (ui.lastFocus && document.contains(ui.lastFocus)) ui.lastFocus.focus(); else launcher()?.focus();
  }
  function minimize() { setState('minimized'); }
  function toggle() { if (ui.state === 'open') close(); else open(); }
  function expand() {
    const slot = $('#mimo-page-slot'); if (!slot || !core) return;
    ui.lastView = $('.workspace-page.is-active')?.id?.replace('view-', '') || 'overview';
    if (ui.lastView === 'assistant') ui.lastView = 'overview';
    slot.append(core); setState('expanded');
    api.expanding = true; App.showView('assistant'); api.expanding = false;
    $('#assistant-input')?.focus();
  }
  function collapse(reopen = true) {
    mountInPanel();
    if (ui.state === 'expanded') { setState(reopen ? 'open' : 'closed'); App.showView(ui.lastView || 'overview'); }
    if (reopen) $('#assistant-input')?.focus();
  }
  // Leaving the expanded page through navigation returns Mimo to its panel.
  window.addEventListener('signal:view', ({ detail }) => { if (detail.name !== 'assistant' && ui.state === 'expanded') { mountInPanel(); setState('closed'); } });
  window.addEventListener('signal:logout', () => { if (ui.state !== 'closed') { mountInPanel(); setState('closed'); } newChat({ silent: true }); });
  function syncViewport() {
    const p = panel(); if (!p) return;
    const vv = window.visualViewport;
    if (ui.state === 'open' && mobileMq.matches && vv) { p.style.setProperty('--mimo-vh', `${Math.round(vv.height)}px`); p.style.setProperty('--mimo-top', `${Math.round(vv.offsetTop)}px`); }
    else { p.style.removeProperty('--mimo-vh'); p.style.removeProperty('--mimo-top'); }
  }
  window.visualViewport?.addEventListener('resize', syncViewport);
  window.visualViewport?.addEventListener('scroll', syncViewport);
  mobileMq.addEventListener?.('change', () => setState(ui.state === 'minimized' ? 'open' : ui.state));
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || ui.state === 'closed' || document.querySelector('dialog[open]')) return;
    if (!$('#mimo-history')?.classList.contains('hidden')) { closeHistory(); $('#mimo-history-btn')?.focus(); return; }
    if (ui.state === 'expanded') collapse(true); else close();
  });
  $('#mimo-close-btn')?.addEventListener('click', close);
  $('#mimo-minimize-btn')?.addEventListener('click', minimize);
  $('#mimo-expand-btn')?.addEventListener('click', () => (ui.state === 'expanded' ? collapse(true) : expand()));
  core?.querySelector('.mimo-head')?.addEventListener('click', e => { if (ui.state === 'minimized' && !e.target.closest('button')) setState('open'); });
  $('#mimo-new-btn')?.addEventListener('click', () => newChat());
  $('#mimo-history-btn')?.addEventListener('click', () => ($('#mimo-history').classList.contains('hidden') ? openHistory() : closeHistory()));
  $$('[data-mimo-open]').forEach(b => b.addEventListener('click', () => open()));

  // ------------------------------------------------------ conversations
  function greeting() {
    const avatar = h('span', { class: 'assistant-message-avatar has-custom-avatar', 'data-buddy-avatar-display': '' });
    avatar.innerHTML = App.buddyAvatarSvg(App.getBuddyProfile().avatar);
    return h('article', { class: 'assistant-message assistant-message-ai' }, avatar, h('div', {}, h('b', { 'data-buddy-name': '' }, App.getBuddyProfile?.().name || 'Mimo'), h('p', {}, t('Salam! Nə üzərində işləyək?'))));
  }
  function newChat({ silent = false } = {}) {
    App.state.mimoConversationId = ''; App.state.mimoContextId = ''; App.state.mimoUseHistory = true; App.state.chatHistory = [];
    mimo.context = null; mimo.guided = null; mimo.result = null; mimo.refining = false;
    put(list(), greeting()); core?.classList.remove('has-messages'); renderContextBar(); closeHistory();
    if (!silent) { $('#assistant-input')?.focus(); }
  }
  function closeHistory() { $('#mimo-history')?.classList.add('hidden'); $('#mimo-history-btn')?.setAttribute('aria-expanded', 'false'); }
  async function openHistory() {
    const box = $('#mimo-history'); if (!box) return;
    box.classList.remove('hidden'); $('#mimo-history-btn')?.setAttribute('aria-expanded', 'true');
    put(box, V3.skeleton(3));
    try {
      const { items } = await App.api('/api/v3/mimo/conversations');
      put(box, h('div', { class: 'mimo-history-head' }, h('b', {}, t('Söhbətlər')), h('button', { type: 'button', class: 'btn btn-primary btn-small', onclick: () => newChat() }, t('Yeni söhbət'))),
        items.length ? h('ul', { class: 'mimo-history-list' }, items.map(c => h('li', {}, h('button', { type: 'button', class: `mimo-history-item${c.id === App.state.mimoConversationId ? ' is-current' : ''}`, onclick: () => loadConversation(c.id) }, h('b', { 'data-no-translate': '' }, c.title || t('Söhbət')), h('small', {}, `${c.kind === 'guided' ? t('Kontent hazırlığı') : t('Söhbət')} · ${V3.dtStr(c.updatedAt)}`)))))
          : V3.stateBox('empty', 'Hələ söhbət yoxdur', ''));
      box.querySelector('button')?.focus();
    } catch (e) { put(box, V3.errorBox(e, openHistory)); }
  }
  async function loadConversation(id) {
    try {
      const r = await App.api(`/api/v3/mimo/conversations/${encodeURIComponent(id)}`);
      App.state.mimoConversationId = r.conversation.id; App.state.mimoContextId = r.conversation.contextId || '';
      mimo.guided = r.conversation.kind === 'guided' ? { conversationId: r.conversation.id } : null;
      put(list(), greeting());
      for (const m of r.messages) { if (m.guidedResult) continue; const node = App.appendChatMessage(m.role, m.content, list()); if (m.sources?.context && node) node.querySelector('div')?.append(h('small', { class: 'assistant-source' }, `${t('Mənbə')}: ${m.sources.context.label}`)); }
      if (r.conversation.guided?.result) renderResult(r.conversation.guided.result);
      core?.classList.toggle('has-messages', r.messages.length > 0);
      mimo.context = null;
      if (r.conversation.contextId) { try { mimo.context = (await App.api(`/api/v3/mimo/contexts/${encodeURIComponent(r.conversation.contextId)}`)).context; } catch { mimo.context = null; } }
      renderContextBar(); closeHistory(); $('#assistant-input')?.focus();
    } catch (e) { App.toast(friendly(e).text); }
  }
  // Agent proposals: nothing is written until the user confirms the preview.
  const PROPOSAL_LABEL = { add_to_calendar: 'Təqvimə əlavə et', save_draft: 'Qaralamalarda saxla', create_campaign: 'Kampaniya yarat' };
  const CREATED_VIEW = { calendar: ['calendar', 'Plana bax'], draft: ['library', 'Qaralamalara bax'], campaign: ['campaigns', 'Kampaniyaya bax'] };
  function renderProposal(node, proposal) {
    const host = node?.querySelector('div'); if (!host) return;
    const preview = proposal.type === 'add_to_calendar'
      ? h('ul', { class: 'proposal-list' }, (proposal.preview.items || []).map(x => h('li', {}, h('time', {}, V3.dtStr(x.scheduledAt)), h('b', { 'data-no-translate': '' }, x.title), h('small', {}, `${x.platform} · ${x.format}`))))
      : proposal.type === 'save_draft' ? h('p', { class: 'proposal-text', 'data-no-translate': '' }, String(proposal.preview.title || ''))
        : h('p', { class: 'proposal-text', 'data-no-translate': '' }, String(proposal.preview.title || ''));
    const status = h('p', { class: 'quiet-note', role: 'status' });
    const confirmBtn = h('button', { type: 'button', class: 'btn btn-primary btn-small' }, t(PROPOSAL_LABEL[proposal.type] || 'Təsdiqlə'));
    const cancelBtn = h('button', { type: 'button', class: 'btn btn-outline btn-small' }, t('Ləğv et'));
    const card = h('section', { class: 'mimo-proposal', 'aria-label': t('Təsdiq gözləyir') }, h('span', { class: 'mini-label' }, t('Önizləmə · təsdiq gözləyir')), h('b', {}, t(proposal.summary)), preview, h('div', { class: 'mimo-result-actions' }, confirmBtn, cancelBtn), status);
    confirmBtn.addEventListener('click', async () => {
      confirmBtn.disabled = true; cancelBtn.disabled = true;
      try {
        const r = await App.api(`/api/v3/mimo/actions/${encodeURIComponent(proposal.id)}/confirm`, { method: 'POST', body: '{}' });
        card.classList.add('is-done'); status.textContent = t('Hazırdır.');
        const kind = r.created?.[0]?.kind; const go = CREATED_VIEW[kind];
        if (go) card.querySelector('.mimo-result-actions').replaceChildren(h('button', { type: 'button', class: 'btn btn-outline btn-small', onclick: () => { App.showView(go[0]); if (mobileMq.matches) close(); } }, t(go[1])));
        if (kind === 'calendar') window.dispatchEvent(new CustomEvent('signal:calendar-changed'));
        App.toast(kind === 'calendar' ? 'Kontent planına əlavə edildi.' : kind === 'draft' ? 'Qaralamalarda saxlanıldı.' : 'Kampaniya saxlanıldı.');
      } catch (e) { confirmBtn.disabled = false; cancelBtn.disabled = false; status.textContent = friendly(e).text; }
    });
    cancelBtn.addEventListener('click', async () => {
      try { await App.api(`/api/v3/mimo/actions/${encodeURIComponent(proposal.id)}/cancel`, { method: 'POST', body: '{}' }); } catch { /* best effort */ }
      card.classList.add('is-cancelled'); card.querySelector('.mimo-result-actions').remove(); status.textContent = t('Ləğv edildi.');
    });
    host.append(card);
    list().scrollTop = list().scrollHeight;
  }
  async function openConversation(id) { open({ focus: false }); await loadConversation(id); }
  const api = window.SignalMimo = { open, close, toggle, minimize, expand, collapse, newChat, openHistory, renderProposal, openConversation, expanding: false, get state() { return ui.state; } };
  mountInPanel();

  // ------------------------------------------------------------ context bar
  function renderContextBar() {
    const bar = $('#mimo-context-bar'); if (!bar) return;
    const c = mimo.context;
    bar.classList.toggle('hidden', !c);
    if (!c) { put(bar); return; }
    put(bar,
      h('div', { class: 'mimo-context-text' }, h('span', { class: 'mini-label' }, t('Data')), h('b', {}, c.label), h('small', {}, [c.from || c.to ? `${c.from || '…'} → ${c.to || '…'}` : '', c.referenceIds?.length ? `${c.referenceIds.length} ${t('referans')}` : '', c.analysisIds?.length ? `${c.analysisIds.length} ${t('analiz')}` : ''].filter(Boolean).join(' · '))),
      h('button', { type: 'button', class: 'mimo-icon-btn', onclick: clearContext, 'aria-label': t('Konteksti sil'), title: t('Konteksti sil') }, h('span', { 'aria-hidden': 'true' }, '×')));
  }
  function clearContext() { App.state.mimoUseHistory = false; mimo.context = null; App.state.mimoContextId = ''; App.state.mimoConversationId = ''; renderContextBar(); App.toast('Mimo artıq bu datadan istifadə etmir.'); }

  function aiNote(text) { const node = App.appendChatMessage('assistant', text, list(), true); core?.classList.add('has-messages'); return node; }
  window.addEventListener('signal:mimo-context', ({ detail }) => {
    newChat({ silent: true });
    App.state.mimoContextId = detail.context.id;
    mimo.context = detail.context; open({ focus: false }); renderContextBar();
    if (detail.intro) {
      const node = aiNote(`${t('Data hazırdır')}: ${detail.context.label}.`);
      const chips = h('div', { class: 'quick-replies' },
        h('button', { type: 'button', class: 'chip chip-primary', onclick: () => startGuided() }, t('Kontent yarat')),
        ['Ən uğurlu kontentlərimin ortaq xüsusiyyətləri nədir?', 'Hansı hook formatı daha yaxşı nəticə göstərib?', 'Hansı mövzular üzrə yeni kontent yaratmaq olar?', 'Zəif kontentlərin mümkün səbəbləri nədir?'].map(q => h('button', { type: 'button', class: 'chip', onclick: () => App.sendAssistantMessage(message(q)) }, t(q))));
      node?.querySelector('div')?.append(chips);
    }
    if (detail.guided) startGuided();
    else setTimeout(() => $('#assistant-input')?.focus(), 60);
  });
  const scopeKey = () => [App.state.user?.id, V3.boot?.workspace?.id, V3.clientId].join('/');
  let currentScope = scopeKey();
  window.addEventListener('signal:workspace', () => { currentScope = scopeKey(); });
  window.addEventListener('signal:scope', () => {
    V3.sources = null;
    if (scopeKey() !== currentScope) newChat({ silent:true });
    currentScope = scopeKey();
  });
  window.addEventListener('signal:logout', () => newChat({silent:true}));

  // ---------------------------------------------------------- guided flow
  async function guidedCall(body, holder) {
    const pending = aiNote(t('Bir saniyə…')); pending?.classList.add('is-pending');
    try {
      const r = await App.api('/api/v3/mimo/guided', { method: 'POST', body: JSON.stringify({ ...body, language: window.SignalI18n?.getLanguage?.() || 'az' }) });
      pending?.remove(); mimo.guided = { conversationId: r.conversationId, known: r.known }; App.state.mimoConversationId = r.conversationId;
      if (r.done) renderResult(r.result); else renderQuestion(r);
    } catch (e) {
      pending?.remove();
      if (e.payload?.conversationId) mimo.guided = { conversationId: e.payload.conversationId };
      const f = friendly(e); const node = aiNote(`${t(f.title)}. ${t(f.text)}`);
      if (f.action) node?.querySelector('div')?.append(h('button', { type: 'button', class: 'btn btn-outline btn-small', onclick: f.action[1] }, t(f.action[0])));
      else if (holder) node?.querySelector('div')?.append(h('button', { type: 'button', class: 'btn btn-outline btn-small', onclick: () => guidedCall(holder) }, t('Yenidən cəhd et')));
    }
  }
  function startGuided() {
    if (!App.state.user) return;
    open({ focus: false });
    App.appendChatMessage('user', message('Videolarımdan yeni kontent yarat'), list()); core?.classList.add('has-messages');
    const body = { contextId: mimo.context?.id || App.state.mimoContextId || undefined };
    void guidedCall(body, body);
  }
  $('#mimo-guided-start')?.addEventListener('click', startGuided);

  function renderQuestion(q) {
    const node = aiNote(`${t(q.question)}`);
    const wrap = node?.querySelector('div'); if (!wrap) return;
    wrap.append(h('small', { class: 'guided-progress' }, `${t('Sual')} ${Math.min(q.progress.answered + 1, q.progress.total)} / ${q.progress.total}`));
    const answer = (value, text) => {
      $$('button, input', chipBox).forEach(x => { x.disabled = true; });
      App.appendChatMessage('user', text, list());
      const body = { conversationId: mimo.guided.conversationId, answer: { step: q.step, value }, requestId: rid() };
      void guidedCall(body, body);
    };
    const chipBox = h('div', { class: 'quick-replies', role: 'group', 'aria-label': t(q.question) },
      (q.options || []).map(o => { const text = q.step === 'topic' && V3.LABELS.category[o.value] ? label('category', o.value) : (q.step === 'account' ? o.label : t(o.label)); return h('button', { type: 'button', class: 'chip', onclick: event => answer(o.value, event.currentTarget.textContent) }, text); }));
    if (q.freeText || q.step === 'topic') {
      const input = h('input', { type: 'text', maxlength: 200, placeholder: t('Öz variantını yaz…'), 'aria-label': t('Öz variantını yaz') });
      const go = h('button', { type: 'button', class: 'btn btn-primary btn-small' }, t('Göndər'));
      const submit = () => { const v = input.value.trim(); if (v.length >= 2) answer(v, v); };
      go.addEventListener('click', submit); input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
      chipBox.append(h('div', { class: 'quick-free' }, input, go));
    }
    wrap.append(chipBox);
    list().scrollTop = list().scrollHeight;
  }

  // ----------------------------------------------------------- result card
  const FIELDS = [['idea', 'Kontent ideyası'], ['title', 'Video başlığı'], ['hook', 'Hook'], ['caption', 'Caption'], ['cta', 'CTA'], ['format', 'Tövsiyə edilən format'], ['strategy', 'Kontent strategiyası'], ['rationale', 'Tövsiyənin səbəbi']];
  const WEEKDAY = { sun: 'Bazar', mon: 'Bazar ertəsi', tue: 'Çərşənbə axşamı', wed: 'Çərşənbə', thu: 'Cümə axşamı', fri: 'Cümə', sat: 'Şənbə' };
  function plainText(r) {
    return [r.title && `${t('Başlıq')}: ${r.title}`, r.hook && `Hook: ${r.hook}`, r.script?.length && `${t('Ssenari')}:\n${r.script.map(s => `${s.scene} — ${s.visual} | ${s.voiceover}${s.onScreenText ? ` [${s.onScreenText}]` : ''}`).join('\n')}`, r.caption && `Caption:\n${r.caption}`, r.cta && `CTA: ${r.cta}`, r.hashtags?.length && r.hashtags.join(' ')].filter(Boolean).join('\n\n');
  }
  function renderResult(result) {
    mimo.result = result;
    const node = aiNote('Hazırdır:');
    const host = node?.querySelector('div'); if (!host) return;
    const editable = [];
    const field = (key, title) => {
      if (!result[key]) return null;
      const p = h('p', { class: 'result-field-text', 'data-no-translate': '', dataset: { field: key } }, result[key]); editable.push(p);
      return h('div', { class: `result-field result-${key}` }, h('span', { class: 'mini-label' }, t(title)), p);
    };
    const posting = result.postingTime?.basis === 'own_data' && result.postingTime.windows.length
      ? h('div', { class: 'result-field' }, h('span', { class: 'mini-label' }, t('Paylaşım vaxtı (öz datana əsasən)')), h('ul', {}, result.postingTime.windows.map(w => h('li', {}, `${w.platform}: ${w.weekday ? t(WEEKDAY[w.weekday]) : '—'}${w.hourBucketUTC ? `, ${w.hourBucketUTC} UTC` : ''} · ${w.basedOnPosts} ${t('paylaşıma əsasən')}`))))
      : h('div', { class: 'result-field' }, h('span', { class: 'mini-label' }, t('Paylaşım vaxtı')), h('p', {}, t('Vaxt tövsiyəsi üçün kifayət qədər data yoxdur.')));
    const card = h('article', { class: 'mimo-result', 'aria-label': t('Mimo kontent nəticəsi') },
      field('idea', 'Kontent ideyası'),
      result.alternatives?.length ? h('div', { class: 'result-field' }, h('span', { class: 'mini-label' }, t('Alternativ ideyalar')), h('ul', { 'data-no-translate': '' }, result.alternatives.map(a => h('li', {}, a)))) : null,
      field('title', 'Video başlığı'), field('hook', 'Hook'),
      result.script?.length ? h('div', { class: 'result-field' }, h('span', { class: 'mini-label' }, t('Video ssenarisi')), h('ol', { class: 'script-list', 'data-no-translate': '' }, result.script.map(s => h('li', {}, h('b', {}, s.scene || '—'), h('span', {}, s.visual), h('em', {}, s.voiceover), s.onScreenText ? h('small', {}, s.onScreenText) : null)))) : null,
      field('caption', 'Caption'), field('cta', 'CTA'),
      result.hashtags?.length ? h('div', { class: 'result-field' }, h('span', { class: 'mini-label' }, t('Hashtag-lər')), h('p', { class: 'hashtags', 'data-no-translate': '' }, result.hashtags.join(' '))) : null,
      field('format', 'Tövsiyə edilən format'), posting, field('strategy', 'Kontent strategiyası'), field('rationale', 'Tövsiyənin səbəbi'),
      h('div', { class: 'result-field result-sources' }, h('span', { class: 'mini-label' }, t('İstifadə olunan məlumatlar')), h('ul', {}, [result.sources?.label ? h('li', {}, `${result.sources.label} (${result.sources.sampleSize} ${t('kontent')})`) : h('li', {}, t('Hesab datası istifadə olunmayıb — ümumi tövsiyə.')), ...(result.dataUsed || []).map(d => h('li', { 'data-no-translate': '' }, d)), ...(result.sources?.references || []).map(u => h('li', {}, `${t('Referans')}: ${u}`))])),
      h('div', { class: 'mimo-result-actions' },
        h('button', { type: 'button', class: 'btn btn-primary btn-small', onclick: () => V3.openPlanDialog({ title: result.title || result.idea?.slice(0, 120), caption: [result.hook, result.caption, result.cta, (result.hashtags || []).join(' ')].filter(Boolean).join('\n\n'), origin: 'mimo' }) }, t('Plana əlavə et')),
        h('button', { type: 'button', class: 'btn btn-outline btn-small', onclick: () => refinePrompt() }, t('Təkmilləşdir')),
        h('button', { type: 'button', class: 'btn btn-outline btn-small', onclick: e => { const on = !card.classList.contains('is-editing'); card.classList.toggle('is-editing', on); editable.forEach(p => { p.contentEditable = on ? 'true' : 'false'; }); e.target.textContent = t(on ? 'Yadda saxla' : 'Redaktə et'); if (!on) { editable.forEach(p => { result[p.dataset.field] = p.textContent.trim(); }); App.toast('Dəyişikliklər saxlanıldı.'); } else editable[0]?.focus(); } }, t('Redaktə et')),
        V3.menu(t('Digər'), [[t('Kopyala'), async () => { try { await navigator.clipboard.writeText(plainText(result)); App.toast('Kopyalandı.'); } catch { App.toast('Kopyalama mümkün olmadı.'); } }], [t('Yenidən yarat'), () => { App.appendChatMessage('user', message('Yenidən yarat'), list()); const b = { conversationId: mimo.guided?.conversationId, action: 'regenerate', requestId: rid() }; void guidedCall(b, b); }], [t('Qaralamalarda saxla'), () => App.saveIdea(result.title || result.idea?.slice(0, 120) || 'Mimo kontenti', plainText(result), 'Instagram', result.format || 'Mimo')], [t('Kampaniyaya ötür'), () => { App.showView('campaigns'); const brief = $('#campaign-brief'); if (brief) { brief.value = `${result.idea}\n\n${result.strategy || ''}`.trim().slice(0, 1200); brief.focus(); } App.toast('Kontent kampaniya brief-inə ötürüldü.'); }]])));
    host.append(card);
    list().scrollTop = list().scrollHeight;
  }
  function refinePrompt() {
    const input = $('#assistant-input');
    mimo.refining = true; input.value = ''; input.placeholder = t('Nəyi dəyişək? Məs. “daha qısa et”'); input.focus();
    App.toast('Təkmilləşdirmə istəyini yaz və göndər.');
  }
  // Intercept the compose form while a refinement is pending.
  $('#assistant-form')?.addEventListener('submit', event => {
    if (!mimo.refining) return;
    event.preventDefault(); event.stopImmediatePropagation();
    const input = $('#assistant-input'); const instruction = input.value.trim(); if (!instruction) return;
    mimo.refining = false; input.value = ''; input.placeholder = t('Sualını yaz və ya məzmun mətnini əlavə et...');
    App.appendChatMessage('user', instruction, list());
    const b = { conversationId: mimo.guided?.conversationId, action: 'refine', instruction, requestId: rid() }; void guidedCall(b, b);
  }, true);

  // ---------------------------------------------------------- voice input
  const mic = $('#assistant-mic'); const rec = $('#assistant-recorder'); const upload = $('#assistant-audio-upload');
  const MAX_SECONDS = 120;
  const voice = { recorder: null, chunks: [], stream: null, timer: null, started: 0, cancelled: false };
  const supported = Boolean(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
  if (!supported) { mic?.setAttribute('aria-disabled', 'true'); mic?.classList.add('is-unsupported'); upload?.classList.remove('hidden'); }
  function setRecUi(on, labelText) {
    rec?.classList.toggle('hidden', !on); mic?.classList.toggle('is-recording', on); mic?.setAttribute('aria-pressed', String(on));
    if (labelText) $('#assistant-rec-label').textContent = t(labelText);
  }
  function pickMime() { for (const m of ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4']) if (window.MediaRecorder?.isTypeSupported?.(m)) return m; return ''; }
  function stopTracks() { voice.stream?.getTracks().forEach(tr => tr.stop()); voice.stream = null; clearInterval(voice.timer); }
  async function startRecording() {
    if (!supported) { App.toast('Brauzer səs yazmağı dəstəkləmir. Audio fayl yüklə və ya yaz.'); return; }
    if (voice.recorder) return;
    try { voice.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
    catch (e) { App.toast(e?.name === 'NotAllowedError' ? 'Mikrofon icazəsi verilmədi. Yazılı mesajla davam edə bilərsən.' : 'Mikrofon tapılmadı. Yazılı mesajla davam edə bilərsən.'); upload?.classList.remove('hidden'); return; }
    const mime = pickMime();
    voice.recorder = new MediaRecorder(voice.stream, mime ? { mimeType: mime, audioBitsPerSecond: 48000 } : undefined);
    voice.chunks = []; voice.cancelled = false; voice.started = Date.now();
    voice.recorder.addEventListener('dataavailable', e => { if (e.data?.size) voice.chunks.push(e.data); });
    voice.recorder.addEventListener('stop', onStop);
    voice.recorder.start(250);
    setRecUi(true, 'Səs yazılır…');
    voice.timer = setInterval(() => { const s = Math.floor((Date.now() - voice.started) / 1000); $('#assistant-rec-time').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (s >= MAX_SECONDS) { App.toast('Maksimum müddət (2 dəqiqə) doldu.'); voice.recorder?.stop(); } }, 250);
  }
  async function onStop() {
    stopTracks();
    const type = (voice.recorder?.mimeType || 'audio/webm').split(';')[0];
    const blob = new Blob(voice.chunks, { type }); voice.recorder = null; voice.chunks = [];
    if (voice.cancelled) { setRecUi(false); return; }
    await transcribe(blob, type);
  }
  async function transcribe(blob, type) {
    if (blob.size < 800) { setRecUi(false); App.toast('Səs yazısı çox qısadır.'); return; }
    if (blob.size > 8 * 1024 * 1024) { setRecUi(false); App.toast('Səs yazısı çox böyükdür (maks. 8 MB).'); return; }
    setRecUi(true, 'Mətnə çevrilir…'); $('#assistant-rec-stop').disabled = true;
    try {
      const lang = window.SignalI18n?.getLanguage?.() || 'az';
      const response = await fetch(`/api/v3/mimo/transcribe?language=${lang}`, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': type, 'X-Request-Id': rid(), ...V3.scopeHeaders() }, body: blob });
      const r = await response.json().catch(() => ({}));
      if (!response.ok || r.ok === false) throw Object.assign(new Error(r.message || 'Səs mətnə çevrilmədi.'), { status: response.status, code: r.code });
      const input = $('#assistant-input'); input.value = input.value ? `${input.value.trim()} ${r.text}` : r.text; input.focus();
      App.toast('Mətni yoxla, lazım olsa redaktə et və göndər.');
    } catch (e) { App.toast(friendly(e).text); }
    finally { setRecUi(false); $('#assistant-rec-stop').disabled = false; }
  }
  mic?.addEventListener('click', () => (voice.recorder ? voice.recorder.stop() : startRecording()));
  $('#assistant-rec-stop')?.addEventListener('click', () => voice.recorder?.stop());
  $('#assistant-rec-cancel')?.addEventListener('click', () => { voice.cancelled = true; voice.recorder?.stop(); App.toast('Səs yazısı ləğv edildi.'); });
  $('#assistant-audio-file')?.addEventListener('change', e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void transcribe(f, (f.type || 'audio/webm').split(';')[0]); });
  // Recording never continues in a closed panel.
  new MutationObserver(() => { if (ui.state === 'closed' && voice.recorder) { voice.cancelled = true; voice.recorder.stop(); } }).observe(panel() || document.body, { attributes: true, attributeFilter: ['class'] });

  V3.startGuided = startGuided;
})();
