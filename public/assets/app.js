(() => {
  'use strict';
  const $ = (selector, base = document) => base.querySelector(selector);
  const $$ = (selector, base = document) => [...base.querySelectorAll(selector)];
  const state = { user: null, authMode: 'register', platform: 'Instagram', lastAnalysis: null, lastVideoAnalysis: null, ideas: [], metricOverview: null, reportSnapshot: null, reportPlatform: '', reportFrom: '', reportTo: '', businessProfile: null, rewards: null, reportPeriod: 'week', trends: [], config: {}, scrapeItems: [], scrapeTarget: '', scrapePlatform: '', chatHistory: [], billing: null, calendar: [], competitors: [], campaigns: [], teams: [], brandKit: null, currentStudio: null, currentCampaignPlan: null, resetToken: '', busy: false };
  const authModal = $('#auth-modal');
  const authAlert = $('#auth-alert');
  const authForm = $('#auth-form');
  const profileLabels = { creator: 'Məzmun müəllifi', company: 'Özəl şirkət', agency: 'Marketinq agentliyi', personal_brand: 'Şəxsi brend', freelancer: 'Sərbəst mütəxəssis' };

  function buddyAvatarSvg(avatar) {
    if (avatar === '⭐') return '<img class="buddy-svg mimo-star" src="/assets/mimo-star.svg" alt="">';
    const themes = {
      '🦊': { base: '#ef9b4b', dark: '#60354b', inner: '#ffd2a8', muzzle: '#fff6e9', blush: '#f3a2a1', bg: '#f3eaff', accent: '#8d69c3', kind: 'fox' },
      '🐱': { base: '#ce8ebe', dark: '#503b5e', inner: '#f4c7e6', muzzle: '#fff4fb', blush: '#eca7ce', bg: '#f9eafa', accent: '#9669c7', kind: 'cat' },
      '🐼': { base: '#f8f6f2', dark: '#343040', inner: '#d8d4dc', muzzle: '#ffffff', blush: '#edb1b7', bg: '#edf0f5', accent: '#8c73bd', kind: 'panda' },
      '🐸': { base: '#9bd16a', dark: '#315c43', inner: '#c5e994', muzzle: '#efffcf', blush: '#d5e78a', bg: '#eaf5d8', accent: '#6a9f55', kind: 'frog' },
      '🦄': { base: '#d5a8ed', dark: '#65466f', inner: '#f7c8e0', muzzle: '#fff4fb', blush: '#f0a8d0', bg: '#f3e6ff', accent: '#f0b85c', kind: 'unicorn' },
      '🐙': { base: '#ee928e', dark: '#703c5b', inner: '#f7b0aa', muzzle: '#fff0e9', blush: '#f5bbb5', bg: '#ffebe8', accent: '#9d62b6', kind: 'octopus' },
      '🐻': { base: '#b98a65', dark: '#533b36', inner: '#d3a887', muzzle: '#f9e9d6', blush: '#d9918d', bg: '#f6ebdf', accent: '#a66b49', kind: 'bear' },
      '🤖': { base: '#9fc8e9', dark: '#3d4d70', inner: '#c6e5f7', muzzle: '#f2fbff', blush: '#efacb2', bg: '#e4f2fc', accent: '#5a82bc', kind: 'robot' }
    };
    const t = themes[avatar] || themes['🦊'];
    let ears = '';
    let accessory = '';
    let detail = '';
    if (t.kind === 'fox') {
      ears = `<path d="M25 45 L20 17 Q20 12 26 17 L43 31 M71 45 L76 17 Q76 12 70 17 L53 31" fill="${t.base}" stroke="${t.dark}" stroke-width="3" stroke-linejoin="round"/><path d="M25 34 L24 23 L34 32 M71 34 L72 23 L62 32" fill="${t.inner}"/>`;
      detail = `<path d="M35 63 Q48 72 61 63 Q58 78 48 78 Q38 78 35 63Z" fill="${t.muzzle}"/><path d="M43 67 Q48 71 53 67" fill="none" stroke="${t.dark}" stroke-width="2.2" stroke-linecap="round"/>`;
    } else if (t.kind === 'cat') {
      ears = `<path d="M25 42 L23 17 Q23 13 28 17 L43 31 M71 42 L73 17 Q73 13 68 17 L53 31" fill="${t.base}" stroke="${t.dark}" stroke-width="3" stroke-linejoin="round"/><path d="M28 32 L27 23 L35 31 M68 32 L69 23 L61 31" fill="${t.inner}"/>`;
      detail = `<path d="M35 65 Q48 73 61 65" fill="none" stroke="${t.dark}" stroke-width="2.2" stroke-linecap="round"/><path d="M27 60 L16 57 M27 65 L16 66 M69 60 L80 57 M69 65 L80 66" stroke="${t.dark}" stroke-width="1.7" stroke-linecap="round"/>`;
    } else if (t.kind === 'panda') {
      ears = `<circle cx="29" cy="31" r="12" fill="${t.dark}"/><circle cx="67" cy="31" r="12" fill="${t.dark}"/>`;
      detail = `<ellipse cx="37" cy="49" rx="8" ry="11" fill="${t.dark}" transform="rotate(25 37 49)"/><ellipse cx="59" cy="49" rx="8" ry="11" fill="${t.dark}" transform="rotate(-25 59 49)"/><ellipse cx="48" cy="64" rx="15" ry="10" fill="${t.muzzle}"/><path d="M44 64 Q48 69 52 64" fill="none" stroke="${t.dark}" stroke-width="2" stroke-linecap="round"/>`;
    } else if (t.kind === 'frog') {
      ears = `<circle cx="32" cy="31" r="14" fill="${t.base}" stroke="${t.dark}" stroke-width="3"/><circle cx="64" cy="31" r="14" fill="${t.base}" stroke="${t.dark}" stroke-width="3"/><circle cx="32" cy="31" r="7" fill="#fffdf8"/><circle cx="64" cy="31" r="7" fill="#fffdf8"/><circle cx="33" cy="32" r="3" fill="${t.dark}"/><circle cx="63" cy="32" r="3" fill="${t.dark}"/>`;
      detail = `<path d="M38 64 Q48 73 58 64" fill="none" stroke="${t.dark}" stroke-width="2.5" stroke-linecap="round"/>`;
    } else if (t.kind === 'unicorn') {
      ears = `<path d="M28 43 L26 22 Q26 18 31 21 L43 33 M68 43 L70 22 Q70 18 65 21 L53 33" fill="${t.base}" stroke="${t.dark}" stroke-width="3" stroke-linejoin="round"/><path d="M43 30 L48 9 L54 30Z" fill="${t.accent}" stroke="${t.dark}" stroke-width="2.2" stroke-linejoin="round"/><path d="M47 16 L50 13" stroke="#fff8dd" stroke-width="2" stroke-linecap="round"/>`;
      accessory = `<path d="M25 39 Q13 30 17 46 Q20 53 28 52" fill="#f2a6cc" stroke="${t.dark}" stroke-width="2.5"/><circle cx="19" cy="45" r="3" fill="#fff4fb"/>`;
      detail = `<path d="M37 65 Q48 73 59 65" fill="none" stroke="${t.dark}" stroke-width="2.2" stroke-linecap="round"/>`;
    } else if (t.kind === 'octopus') {
      ears = `<path d="M29 65 Q18 68 20 79 Q21 84 29 79 M39 71 Q31 84 38 87 Q43 88 45 78 M57 71 Q65 84 58 87 Q53 88 51 78 M67 65 Q78 68 76 79 Q75 84 67 79" fill="none" stroke="${t.base}" stroke-width="8" stroke-linecap="round"/><path d="M29 65 Q18 68 20 79 M67 65 Q78 68 76 79" fill="none" stroke="${t.dark}" stroke-width="2.2" stroke-linecap="round"/>`;
      detail = `<path d="M39 64 Q48 71 57 64" fill="none" stroke="${t.dark}" stroke-width="2.2" stroke-linecap="round"/>`;
    } else if (t.kind === 'bear') {
      ears = `<circle cx="29" cy="32" r="13" fill="${t.base}" stroke="${t.dark}" stroke-width="3"/><circle cx="67" cy="32" r="13" fill="${t.base}" stroke="${t.dark}" stroke-width="3"/><circle cx="29" cy="32" r="6" fill="${t.inner}"/><circle cx="67" cy="32" r="6" fill="${t.inner}"/>`;
      detail = `<ellipse cx="48" cy="62" rx="15" ry="11" fill="${t.muzzle}"/><path d="M43 62 Q48 67 53 62" fill="none" stroke="${t.dark}" stroke-width="2.2" stroke-linecap="round"/>`;
    } else if (t.kind === 'robot') {
      ears = `<path d="M25 41 H17 Q13 41 13 46 V55 Q13 59 18 59 H25 M71 41 H79 Q83 41 83 46 V55 Q83 59 78 59 H71" fill="${t.inner}" stroke="${t.dark}" stroke-width="3"/><path d="M48 21 V14" stroke="${t.dark}" stroke-width="3" stroke-linecap="round"/><circle cx="48" cy="11" r="5" fill="${t.accent}" stroke="${t.dark}" stroke-width="2"/>`;
      detail = `<rect x="35" y="58" width="26" height="13" rx="6.5" fill="${t.muzzle}" stroke="${t.dark}" stroke-width="2"/><path d="M40 64 H45 M51 64 H56" stroke="${t.dark}" stroke-width="2" stroke-linecap="round"/>`;
    }
    const eyePatch = t.kind === 'panda' ? '' : '';
    const eyes = t.kind === 'frog'
      ? ''
      : t.kind === 'robot'
        ? `<rect x="31" y="46" width="13" height="11" rx="4" fill="${t.dark}"/><rect x="52" y="46" width="13" height="11" rx="4" fill="${t.dark}"/><circle cx="37" cy="49" r="2" fill="#fff"/><circle cx="58" cy="49" r="2" fill="#fff"/>`
        : t.kind === 'panda'
          ? `<circle cx="37" cy="49" r="3.2" fill="#fff"/><circle cx="59" cy="49" r="3.2" fill="#fff"/>`
          : `<ellipse cx="37" cy="49" rx="3.2" ry="4.5" fill="${t.dark}"/><ellipse cx="59" cy="49" rx="3.2" ry="4.5" fill="${t.dark}"/><circle cx="38" cy="47.5" r="1.1" fill="#fff"/><circle cx="60" cy="47.5" r="1.1" fill="#fff"/>`;
    const muzzle = t.kind === 'fox' ? '' : (t.kind === 'panda' || t.kind === 'bear' || t.kind === 'cat' || t.kind === 'unicorn' || t.kind === 'octopus') ? '' : `<path d="M42 62 Q48 67 54 62" fill="none" stroke="${t.dark}" stroke-width="2.2" stroke-linecap="round"/>`;
    return `<svg class="buddy-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" role="img" aria-label="Köməkçi avatarı"><circle cx="48" cy="48" r="45" fill="${t.bg}"/><circle cx="17" cy="23" r="2.2" fill="${t.accent}" opacity=".65"/><path d="M75 16 l2.3 5.2 5.2 2.3-5.2 2.3-2.3 5.2-2.3-5.2-5.2-2.3 5.2-2.3Z" fill="${t.accent}" opacity=".8"/>${ears}${accessory}<path d="M24 43 Q24 30 38 30 H58 Q72 30 72 43 V57 Q72 78 48 80 Q24 78 24 57Z" fill="${t.base}" stroke="${t.dark}" stroke-width="3" stroke-linejoin="round"/><path d="M29 40 Q30 32 39 33 H57 Q66 32 67 40" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".42"/>${eyes}<ellipse cx="30" cy="59" rx="5" ry="3" fill="${t.blush}" opacity=".75"/><ellipse cx="66" cy="59" rx="5" ry="3" fill="${t.blush}" opacity=".75"/>${detail}${muzzle}<path d="M44 73 Q48 76 52 73" stroke="${t.dark}" stroke-width="2" stroke-linecap="round" fill="none" opacity=".8"/><circle cx="78" cy="69" r="3" fill="${t.accent}" opacity=".7"/></svg>`;
  }

  const BUDDY_DEFAULT = Object.freeze({ name: 'Mimo', avatar: '⭐' });
  const BUDDY_AVATARS = new Set(['⭐','🦊','🐱','🐼','🐸','🦄','🐙','🐻','🤖']);
  let selectedBuddyAvatar = BUDDY_DEFAULT.avatar;
  function buddyStorageKey() {
    const identity = String(state.user?.email || state.user?.id || 'guest').trim().toLowerCase();
    return `signalStudioBuddyV1:${identity || 'guest'}`;
  }
  function getBuddyProfile() {
    try {
      const saved = JSON.parse(localStorage.getItem(buddyStorageKey()) || '{}');
      return {
        name: typeof saved.name === 'string' && saved.name.trim() ? saved.name.trim().slice(0, 28) : BUDDY_DEFAULT.name,
        avatar: BUDDY_AVATARS.has(saved.avatar) ? saved.avatar : BUDDY_DEFAULT.avatar
      };
    } catch { return { ...BUDDY_DEFAULT }; }
  }
  function syncBuddyUI() {
    const profile = getBuddyProfile();
    selectedBuddyAvatar = profile.avatar;
    document.querySelectorAll('[data-buddy-name]').forEach(node => { node.textContent = profile.name; });
    document.querySelectorAll('[data-buddy-avatar-display]').forEach(node => { node.innerHTML = buddyAvatarSvg(profile.avatar); node.classList.add('has-custom-avatar'); });
    document.querySelectorAll('.assistant-message-ai .assistant-message-avatar').forEach(node => { node.innerHTML = buddyAvatarSvg(profile.avatar); node.classList.add('has-custom-avatar'); });
    const nameInput = $('#buddy-name-input'); if (nameInput && document.activeElement !== nameInput) nameInput.value = profile.name;
    const preview = $('#buddy-settings-avatar-preview'); if (preview) { preview.innerHTML = buddyAvatarSvg(profile.avatar); preview.classList.add('has-custom-avatar'); }
    $$('[data-buddy-avatar-choice]').forEach(button => {
      button.innerHTML = buddyAvatarSvg(button.dataset.buddyAvatarChoice);
      const active = button.dataset.buddyAvatarChoice === profile.avatar;
      button.classList.toggle('is-selected', active); button.setAttribute('aria-pressed', String(active));
    });
    const launcher = $('#signal-chat-launcher');
    if (launcher) launcher.setAttribute('aria-label', `Köməkçini aç: ${profile.name}`);
    const panel = $('#signal-chat-panel'); if (panel) panel.setAttribute('aria-label', `AI köməkçi: ${profile.name}`);
    const tourMascot = document.querySelector('.tour-mascot'); if (tourMascot) { tourMascot.innerHTML = buddyAvatarSvg(profile.avatar); tourMascot.classList.add('has-custom-avatar'); }
  }
  function saveBuddyProfile() {
    const name = ($('#buddy-name-input')?.value || '').trim().slice(0, 28) || BUDDY_DEFAULT.name;
    const avatar = BUDDY_AVATARS.has(selectedBuddyAvatar) ? selectedBuddyAvatar : BUDDY_DEFAULT.avatar;
    const profile = { name, avatar };
    try { localStorage.setItem(buddyStorageKey(), JSON.stringify(profile)); } catch { /* keep in memory for the current session */ }
    syncBuddyUI();
    const status = $('#buddy-settings-status');
    if (status) status.textContent = `${name} yeni görünüşünü bəyəndi! ✨`;
    toast(`Köməkçinin görünüşü saxlanıldı.`);
  }
  function bindBuddySettings() {
    $$('[data-buddy-avatar-choice]').forEach(button => button.addEventListener('click', () => {
      selectedBuddyAvatar = button.dataset.buddyAvatarChoice;
      const preview = $('#buddy-settings-avatar-preview'); if (preview) { preview.innerHTML = buddyAvatarSvg(selectedBuddyAvatar); preview.classList.add('has-custom-avatar'); }
      $$('[data-buddy-avatar-choice]').forEach(choice => {
        const active = choice === button; choice.classList.toggle('is-selected', active); choice.setAttribute('aria-pressed', String(active));
      });
      const status = $('#buddy-settings-status'); if (status) status.textContent = 'Bu avatar xoşuna gəldi? Görünüşü saxlamağı unutma.';
    }));
    $('#buddy-settings-save')?.addEventListener('click', saveBuddyProfile);
    $('#buddy-name-input')?.addEventListener('keydown', event => { if (event.key === 'Enter') { event.preventDefault(); saveBuddyProfile(); } });
  }

  function toast(message) {
    const el = $('#toast'); if (!el) return;
    el.textContent = message; el.classList.add('show');
    clearTimeout(toast.timer); toast.timer = setTimeout(() => el.classList.remove('show'), 3600);
  }
  function setAlert(message, type = 'error') {
    authAlert.className = `form-alert ${type}`; authAlert.textContent = message; authAlert.classList.remove('hidden');
  }
  function clearAlert() { authAlert.className = 'form-alert hidden'; authAlert.textContent = ''; }
  async function api(path, options = {}) {
    const scopeHeaders = typeof path === 'string' && path.startsWith('/api/') ? (window.SignalV3?.scopeHeaders?.() || {}) : {};
    const init = { credentials: 'same-origin', ...options, headers: { ...(options.body && !(options.body instanceof Blob) ? { 'Content-Type': 'application/json' } : {}), ...scopeHeaders, 'X-UI-Language': document.documentElement.lang, ...(options.headers || {}) } };
    let response;
    try { response = await fetch(path, init); }
    catch { throw new Error('Xidmətə qoşulmaq mümkün olmadı. İnternet bağlantını yoxla və yenidən cəhd et.'); }
    const responseText = await response.text();
    let payload;
    try { payload = responseText ? JSON.parse(responseText) : {}; }
    catch {
      const apiRequest = typeof path === 'string' && path.startsWith('/api/');
      const missingApi = response.status === 404 && apiRequest;
      payload = {
        ok: false,
        message: missingApi
          ? 'Bu əməliyyat hazırda əlçatan deyil. Səhifəni yenilə və yenidən cəhd et.'
          : 'Sorğunu tamamlamaq mümkün olmadı. Səhifəni yenilə və yenidən cəhd et.'
      };
    }
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) payload = { ok: false, message: 'Serverdən düzgün cavab alınmadı. /api/health səhifəsini yoxla.' };
    if (!response.ok || payload.ok === false) {
      const error = new Error(payload.message || 'Sorğunu tamamlamaq mümkün olmadı.');
      error.status = response.status; error.code = payload.code; error.payload = payload; throw error;
    }
    return payload;
  }
  function makeElement(tag, className = '', text = '') {
    const element = document.createElement(tag); if (className) element.className = className; if (text !== undefined && text !== null) element.textContent = String(text); return element;
  }
  // User data (titles, captions, names, AI output) must never pass through phrase translation:
  // partial matches would rewrite it ("5 sual" → "5 Question"). data-no-translate also stops later DOM passes.
  function dataElement(tag, className = '', text = '') { const element = document.createElement(tag); if (className) element.className = className; element.textContent = String(text ?? ''); element.setAttribute('data-no-translate', ''); return element; }
  function L(az, en, ru) { const lang = window.SignalI18n?.getLanguage?.() || 'az'; return lang === 'en' ? en : lang === 'ru' ? ru : az; }
  function firstInitial(value) { return (String(value || 'S').trim()[0] || 'S').toLocaleUpperCase('az-AZ'); }
  let numberFormat, percentFormat, dateFormat;
  function updateFormats() {
    const locale = L('az-AZ','en-GB','ru-RU');
    const numbers = window.SignalLocale?.numberLocale?.() || locale;
    numberFormat = new Intl.NumberFormat(numbers, {maximumFractionDigits:1});
    percentFormat = new Intl.NumberFormat(numbers, {maximumFractionDigits:2});
    dateFormat = new Intl.DateTimeFormat(locale);
  }
  updateFormats();
  window.addEventListener('signal-language-change',updateFormats);
  function formatNumber(value) { return numberFormat.format(Number(value) || 0); }
  function formatPercent(value) { return Number.isFinite(Number(value)) ? `${percentFormat.format(Number(value))}%` : '—'; }
  function safeDate(value) { const date = new Date(value); return Number.isNaN(date.getTime()) ? '—' : dateFormat.format(date); }
  function setHeaderForUser() {
    // The tour owns its localized, illustrated CTA. It is hidden in the workspace.
    $$('[data-auth="register"]').forEach(button => { if (button.querySelector('[data-copy]')) return; if (!button.dataset.label) button.dataset.label = button.textContent.trim(); button.textContent = state.user ? 'İş məkanım ↗' : button.dataset.label; });
    $$('[data-auth="login"]').forEach(button => { button.textContent = state.user ? 'Hesabım' : 'Daxil ol'; });
  }
  let workspaceModules;
  function loadWorkspaceModules() {
    if (workspaceModules) return workspaceModules;
    const domReady = document.readyState === 'loading'
      ? new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve, { once: true })) : Promise.resolve();
    workspaceModules = domReady.then(async () => {
      await Promise.all($$('meta[data-workspace-script], meta[data-workspace-style]').map(asset => {
        if (asset.dataset.loaded) return Promise.resolve();
        const script = asset.dataset.workspaceScript;
        const node = document.createElement(script ? 'script' : 'link');
        // Download together but execute in document order (V3 before its extensions).
        if (script) { node.async = false; node.src = script; }
        else { node.rel = 'stylesheet'; node.href = asset.dataset.workspaceStyle; }
        return new Promise((resolve, reject) => {
          node.onload = () => { asset.dataset.loaded = 'true'; resolve(); };
          node.onerror = () => { node.remove(); reject(new Error('Workspace asset failed to load')); };
          document.head.append(node);
        });
      }));
    }).catch(error => { workspaceModules = null; throw error; });
    return workspaceModules;
  }
  function renderAccountLanguage() {
    if (!state.user) return;
    const name = String(state.user.name || '').trim().split(/\s+/)[0];
    const greeting = $('#overview-greeting');
    if (greeting) {
      greeting.setAttribute('data-no-translate','');
      greeting.textContent = L('Salam','Hello','Привет') + (name ? ', ' + name : '') + '!';
    }
    const t = value => window.SignalI18n?.t(value) || value;
    $('#profile-status').value = t('Aktiv');
    $('#profile-type-read').value = t(profileLabels[state.user.profileType] || 'Məzmun müəllifi');
  }
  let pendingPlan='';
  function enter(mode, plan) {
    pendingPlan=['go','pro'].includes(plan)?plan:'';
    if (state.user) { if (pendingPlan) openSelectedPlan(); return; }
    openAuth(mode);
  }
  function openSelectedPlan() {
    const plan=pendingPlan;
    pendingPlan='';
    showView('billing');
    const card=document.querySelector('[data-plan-card="'+plan+'"]');
    if (!card) return;
    document.querySelectorAll('[data-plan-card]').forEach(el=>el.classList.toggle('picked-plan',el===card));
    const action=card.querySelector('button');
    if(action && !action.disabled) action.focus({preventScroll:true});
    requestAnimationFrame(()=>card.scrollIntoView({block:'center'}));
  }
  async function showWorkspace() {
    if (!state.user) return openAuth('login');
    const account = state.user.id;
    document.body.classList.add('in-workspace'); $('#landing-view').classList.add('hidden'); $('#site-header').classList.add('hidden'); $('#site-footer').classList.add('hidden'); $('#workspace-view').classList.remove('hidden');
    $('#sidebar-user-name').textContent = state.user.name; $('#sidebar-user-email').textContent = state.user.username ? `@${state.user.username}` : state.user.email;
    $('#user-avatar').textContent = firstInitial(state.user.name); if ($('#sidebar-avatar')) $('#sidebar-avatar').textContent = firstInitial(state.user.name); $('#sidebar-profile-type').textContent = profileLabels[state.user.profileType] || 'İstifadəçi';
    $('#profile-name').value = state.user.name || ''; $('#profile-email').value = state.user.username ? `@${state.user.username}` : (state.user.email || ''); renderAccountLanguage();
    syncBuddyUI();
    updateBillingIdentity();
    const workspace = $('#workspace-view');
    workspace.inert = true;
    try {
      await loadWorkspaceModules();
      if (state.user?.id !== account) return;
      document.body.classList.add('workspace-ready');
      await window.SignalV3?.loadBoot();
    } catch {
      toast(L('İş məkanının bütün alətləri yüklənmədi. Səhifəni yenilə.', 'Some workspace tools could not load. Refresh the page.', 'Не все инструменты загрузились. Обновите страницу.'));
    } finally { workspace.inert = false; }
    if (state.user?.id !== account) return;
    showView('overview'); renderRecoveryEmail();
    window.dispatchEvent(new CustomEvent('signal:workspace', { detail: { user: state.user } }));
    if (state.recoveryEmailToken) void confirmRecoveryEmail();
    void loadWorkspaceData(); window.scrollTo({ top: 0, behavior: 'instant' });
    if (pendingPlan && !state.recoveryEmailToken) openSelectedPlan();
  }
  function showLanding() {
    document.body.classList.remove('in-workspace'); $('#workspace-view').classList.add('hidden'); $('#landing-view').classList.remove('hidden'); $('#site-header').classList.remove('hidden'); $('#site-footer').classList.remove('hidden'); $('#sidebar').classList.remove('mobile-open'); setHeaderForUser(); window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function updateFeatureGates() {
    const plan = String(state.user?.plan || 'free').toLowerCase();
    const free = !['go','pro'].includes(plan);
    const limit=$('#scrape-limit');
    for (const option of limit.options) option.disabled = free && Number(option.value)>5;
    if (free) limit.value='5';
    const videoAllowed = ['go', 'pro'].includes(plan);
    const teamAllowed = plan === 'pro';
    $('#video-plan-gate')?.classList.toggle('hidden', videoAllowed);
    $('#video-lab-content')?.classList.toggle('hidden', !videoAllowed);
    $('#team-plan-gate')?.classList.toggle('hidden', teamAllowed);
    $('#team-plan-content')?.classList.toggle('hidden', !teamAllowed);
  }
  // Mobile navigation drawer (≤760px): accessible state, backdrop, focus.
  function setMobileNav(open) {
    const sidebar = $('#sidebar'); if (!sidebar) return;
    sidebar.classList.toggle('mobile-open', open);
    $('#mobile-menu')?.setAttribute('aria-expanded', String(open));
    $('#sidebar-backdrop')?.classList.toggle('is-visible', open);
    document.documentElement.classList.toggle('nav-drawer-open', open);
    if (open) setTimeout(() => sidebar.querySelector('.side-link.is-active, .side-link')?.focus(), 60);
  }
  let pendingLabTab = null;
  function showView(name) {
    // 3.1: Mimo has one entry point — the floating panel. 'assistant' opens it
    // (its expanded mode is the only thing that renders the assistant page).
    if (name === 'assistant' && !window.SignalMimo?.expanding) { if (window.SignalMimo) { window.SignalMimo.open(); return; } }
    // 3.0: Prediction and Video labs live inside the unified Content Lab.
    if (name === 'predictor' || name === 'video') { pendingLabTab = name === 'video' ? 'video' : 'text'; name = 'lab'; }
    const labTab = name === 'lab' ? (pendingLabTab || null) : null; pendingLabTab = null;
    updateFeatureGates();
    const titleMap = { overview: 'İcmal', lab: 'Kontent Laboratoriyası', studio: 'Kontent Studio', calendar: 'Kontent planı', trends: 'Aktual mövzular', connections: 'Profil analizi', reports: 'Hesabatlar', library: 'Qaralamalar', campaigns: 'Kampaniyalar', brand: 'Brend kitabçası', competitors: 'Rəqiblər', workspace: 'Komanda və müştərilər', team: 'Komanda', rewards: 'Dəvətlər', billing: 'Plan və ödəniş', settings: 'Tənzimləmələr', assistant: 'Mimo', admin: 'Admin panel' };
    $$('.workspace-page').forEach(page => page.classList.toggle('is-active', page.id === `view-${name}`));
    $$('.side-link').forEach(link => { const on = link.dataset.view === name; link.classList.toggle('is-active', on); if (on) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current'); });
    const title = titleMap[name] || titleMap.overview;
    $('#breadcrumb-label').textContent = title; $('#workspace-title').textContent = title;
    document.title = `${window.SignalI18n?.t(title) || title} · Signal Studio`;
    setMobileNav(false);
    const plan = String(state.user?.plan || 'free').toLowerCase();
    if (!firstTour.active && labTab === 'video' && ['go', 'pro'].includes(plan)) {
      setTimeout(() => $('#video-file')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 120);
    }
    if (name === 'reports' && $('#report-periodic').open) void loadReport();
    if (name === 'connections') void loadApifyStatus();
    if (name === 'team' && plan === 'pro') {
      void api('/api/business-profile').then(result => { state.businessProfile = result.profile || null; if (state.businessProfile) fillBusinessProfile(state.businessProfile); }).catch(error => { $('#business-profile-status').textContent = error.message; });
      void loadPartners();
    }
    if (name === 'rewards') void loadRewards();
    if (name === 'billing') void loadBilling();
    if (name === 'calendar') void loadCalendar();
    if (name === 'competitors') { void loadCompetitors(); void compareProfiles(); }
    if (name === 'campaigns') void loadCampaigns();
    if (name === 'brand') void loadBrandKit();
    if (name === 'team' && plan === 'pro') void loadTeams();
    window.dispatchEvent(new CustomEvent('signal:view', { detail: { name, labTab } }));
  }

  const firstTour = {
    active: false, index: 0, target: null, shell: null, spotlight: null, previousFocus: null, stepTimer: null, frame: null, inertNodes: [],
    steps: [
      { view: 'overview', target: null, title: 'Xoş gəldin! ✨', body: 'Gəl iş məkanını birlikdə tanıyaq. Bu qısa tur səni əsas səhifələrdən keçirəcək; istənilən vaxt keçə və ya əvvəlki addıma qayıda bilərsən.' },
      { view: 'overview', target: '#view-overview .overview-welcome', title: '1. İcmal paneli', body: 'Burada əsas göstəricilərini, saxladığın ideyaları və tez-tez istifadə olunan alətləri görəcəksən. Real məlumatların əlavə edilməyənə qədər rəqəmlər nümunə kimi göstərilmir.' },
      { view: 'predictor', target: '#view-lab .lab-header', title: '2. Kontent Laboratoriyası', body: 'Mətn, ssenari və video bir yerdədir. Analiz et, öz datanla proqnozlaşdır və bir kliklə təkmilləşdir. Bal viral olma zəmanəti deyil.' },
      { view: 'video', target: '#video-plan-gate:not(.hidden), #video-lab-content:not(.hidden) .video-upload-panel', title: '3. Video təhlili', body: 'Videonun ilk kadrlarını, ekrandakı yazıları və mövcud səs mətnini təhlil et. Video təhlili Go və Pro planlarında açıqdır.' },
      { view: 'trends', target: '#view-trends #trend-form', title: '4. Aktual mövzular', body: 'Mövzu, sahə və region seçərək aktual siqnalları araşdır. Mənbədən gələn faktiki nəticələrlə süni intellekt tövsiyələri bir-birindən ayrılır.' },
      { view: 'connections', target: '#public-data-panel', title: '5. Platforma məlumatları', body: 'Platformanı seç, istifadəçi adını yaz, açıq paylaşımları analiz et və nəticələrini hesabatlarda istifadə et. Bəzi mənbələr əlavə hesab və xərc tələb edə bilər.' },
      { view: "studio", target: "#view-studio .studio-hero", title: "Kontent Studio", body: "Mövzu və auditoriyanı seç, caption və ssenari hazırla. Nəticəni redaktə edə və saxlaya bilərsən." },
      { view: "calendar", target: "#calendar-new", title: "Kontent təqvimi", body: "Paylaşımlarını tarixə görə planlaşdır. Avtomatik yayım üçün rəsmi platforma icazəsi tələb olunur." },
      { view: "brand", target: "#view-brand .workspace-card h2", title: "Brend kitabçası", body: "Brend dilini və auditoriyanı müəyyən et ki, Mimo tövsiyələrini uyğunlaşdırsın." },
      { view: "campaigns", target: "#view-campaigns .workspace-card h2", title: "Kampaniyalar", body: "Məqsəd və brief əsasında kontent kampaniyasını planlaşdır." },
      { view: 'reports', target: '#v3-reports', title: '6. Hesabatlar', body: 'Həftəlik, aylıq və illik dövrləri seç. Öz statistikalarını CSV faylı ilə yüklə, qrafikləri və nəticələri nəzərdən keçir.' },
      { view: 'library', target: '#view-library .library-toolbar', title: '7. Məzmun kitabxanası', body: 'Təhlil etdiyin və sonradan istifadə etmək istədiyin ideyaları saxla, axtar və yenidən işə qaytar.' },
      { view: 'team', target: '#team-plan-gate:not(.hidden), #team-plan-content:not(.hidden) .team-manager-card', title: '8. Komanda və biznes', body: 'Şirkət, agentlik və yaradıcı profilləri ilə əməkdaşlıq məkanı qur. Komanda bölməsi Pro planında açıqdır.' },
      { view: 'rewards', target: '#view-rewards .reward-total', title: '9. Dəvətlər və mükafatlar', body: 'Şəxsi dəvət keçidini paylaş, təsdiqlənmiş dəvətlərini izlə və qaydalara uyğun xallar topla.' },
      { view: 'settings', target: '#view-settings .settings-profile-grid', title: '10. Hesab tənzimləmələri', body: 'Hesab məlumatlarına və bağlantıların vəziyyətinə bax. Məxfi giriş açarları iş məkanında göstərilmir.' },
      { view: 'billing', target: '#view-billing .billing-plan-grid', title: '11. Plan və ödəniş', body: 'Pulsuz, Go və Pro planlarının fərqini müqayisə et. Ödənişi yalnız Stripe-ın təhlükəsiz səhifəsində test rejimindən başlayaraq yoxla.' },
      { view: 'overview', target: '#signal-chat-launcher', title: '12. Köməkçi həmişə yanındadır', body: 'Mimo düyməsi ilə süni intellekt köməkçisini istənilən səhifədən aça bilərsən. Mətn, video ssenarisi, ideya və planlar barədə sual ver.' },
      { view: 'overview', target: '#view-overview .overview-welcome', title: 'Hazırsan! 🎉', body: 'Tur tamamlandı. İstənilən bölməyə soldakı menyudan keçə bilərsən. Bu tur həmin hesab üçün bir dəfə göstəriləcək.' }
    ]
  };
  function tourT(value) { return window.SignalI18n ? window.SignalI18n.t(value) : value; }
  function tourStorageKey() { return `signalStudioFirstTourV1:${String(state.user?.email || state.user?.id || 'account').toLowerCase()}`; }
  let tourWrite = Promise.resolve();
  function saveTour(progress) {
    const owner = state.user;
    owner.tourProgress = progress;
    tourWrite = tourWrite.then(() => {
      if (state.user?.id === owner.id) return api('/api/me/tour', { method: 'PUT', body: JSON.stringify({progress}) });
    }).catch(() => {});
    try { localStorage.setItem(tourStorageKey(), String(progress)); } catch {}
  }
  function makeTourShell() {
    if (firstTour.shell) return firstTour.shell;
    const shell = document.createElement('div'); shell.id = 'signal-first-tour'; shell.className = 'signal-tour hidden';
    shell.setAttribute('data-no-translate', ''); // Tour copy is rendered directly from its source on every language change.
    shell.innerHTML = `<div class="tour-spotlight" id="tour-spotlight" aria-hidden="true"></div><section class="tour-card" role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-body" tabindex="-1"><div class="tour-card-top"><span class="tour-mascot" aria-hidden="true">✳</span><span id="tour-counter" class="tour-counter" aria-live="polite"></span><button type="button" class="tour-close" id="tour-skip" aria-label="Turu keç">×</button></div><h2 id="tour-title"></h2><p id="tour-body"></p><div class="tour-progress" role="progressbar" aria-label="Tour progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i id="tour-progress-fill"></i></div><div class="tour-actions"><button type="button" class="tour-skip-link" id="tour-skip-link">Turu keç</button><div><button type="button" class="btn btn-outline btn-small" id="tour-back">Geri</button><button type="button" class="btn btn-primary btn-small" id="tour-next">Növbəti ↗</button></div></div></section></div>`;
    document.body.append(shell); firstTour.shell = shell; firstTour.spotlight = $('#tour-spotlight');
    $('#tour-next').addEventListener('click', () => { if (firstTour.index >= firstTour.steps.length - 1) endFirstLoginTour(); else renderFirstTourStep(firstTour.index + 1); });
    $('#tour-back').addEventListener('click', () => renderFirstTourStep(Math.max(0, firstTour.index - 1)));
    ['#tour-skip', '#tour-skip-link'].forEach(selector => $(selector).addEventListener('click', endFirstLoginTour));
    document.addEventListener('keydown', event => {
      if (!firstTour.active) return;
      const card = shell.querySelector('.tour-card');
      if (event.key === 'Tab') {
        const buttons = [...card.querySelectorAll('button:not(:disabled)')];
        const first = buttons[0], last = buttons.at(-1);
        if (!card.contains(document.activeElement) || (event.shiftKey && document.activeElement === first) || (!event.shiftKey && document.activeElement === last)) { event.preventDefault(); (event.shiftKey ? last : first)?.focus(); }
      } else if (['ArrowRight','ArrowLeft','Escape'].includes(event.key)) {
        event.preventDefault(); if (event.key === 'Escape') endFirstLoginTour(); else if (event.key === 'ArrowRight') $('#tour-next')?.click(); else $('#tour-back')?.click();
      }
    });
    const queuePosition = () => { if (!firstTour.active || firstTour.frame !== null) return; firstTour.frame = requestAnimationFrame(() => { firstTour.frame = null; positionTourSpotlight(); }); };
    window.addEventListener('resize', queuePosition); window.addEventListener('scroll', queuePosition, true);
    window.visualViewport?.addEventListener('resize', queuePosition); window.visualViewport?.addEventListener('scroll', queuePosition);
    return shell;
  }
  function beginFirstLoginTour() {
    if (!state.user || firstTour.active || document.querySelector('dialog[open]')) return;
    makeTourShell(); syncBuddyUI(); firstTour.previousFocus = document.activeElement; firstTour.active = true;
    firstTour.shell.classList.remove('hidden'); document.body.classList.add('tour-is-open');
    firstTour.inertNodes = [...document.body.children].filter(el => el !== firstTour.shell && !el.inert && !['SCRIPT','STYLE','LINK'].includes(el.tagName));
    firstTour.inertNodes.forEach(el => { el.inert = true; });
    let index = state.user.tourProgress;
    try { index ??= localStorage.getItem(tourStorageKey()); } catch {}
    renderFirstTourStep(Number(index) || 0); $('#tour-next').focus({preventScroll:true});
  }
  function positionTourSpotlight() {
    if (!firstTour.active || !firstTour.spotlight) return;
    const card = firstTour.shell.querySelector('.tour-card');
    const vp = window.visualViewport, w = vp?.width || innerWidth, h = vp?.height || innerHeight;
    const ox = vp?.offsetLeft || 0, oy = vp?.offsetTop || 0;
    card.style.setProperty('--tour-vh', `${h}px`);
    card.style.setProperty('--tour-vw', `${w}px`);
    card.style.setProperty('--tour-x', `${ox+w/2}px`);
    const rect = firstTour.target?.getBoundingClientRect();
    const visible = firstTour.target?.isConnected && firstTour.target.getClientRects().length && rect.bottom > oy && rect.top < oy+h && rect.right > ox && rect.left < ox+w;
    const cardH = card.offsetHeight, gap = 14;
    const below = visible ? oy+h-Math.min(oy+h,rect.bottom) : 0;
    const above = visible ? Math.max(oy,rect.top)-oy : 0;
    let top = !visible ? oy+(h-cardH)/2 : below >= cardH+gap*2 ? rect.bottom+gap : above >= cardH+gap*2 ? rect.top-cardH-gap : above > below ? oy+gap : oy+h-cardH-gap;
    // Keep touch controls stationary while the target and viewport are scrolling.
    if (w <= 480) top = oy + h - cardH - 8;
    top = Math.max(oy + 8, Math.min(oy + h - cardH - 8, top));
    card.style.top = `${top}px`;
    if (!visible) { firstTour.spotlight.classList.add('is-intro'); return; }
    const pad=7, left=Math.max(ox+4,rect.left-pad), right=Math.min(ox+w-4,rect.right+pad), y=Math.max(oy+4,rect.top-pad), bottom=Math.min(oy+h-4,rect.bottom+pad);
    firstTour.spotlight.classList.remove('is-intro');
    Object.assign(firstTour.spotlight.style,{left:`${left}px`,top:`${y}px`,width:`${Math.max(1,right-left)}px`,height:`${Math.max(1,bottom-y)}px`});
  }
  function updateFirstTourCopy() {
    if (!firstTour.active) return;
    const step = firstTour.steps[firstTour.index]; if (!step) return;
    $('#tour-title').textContent = tourT(step.title).replace(/^\d+\.\s*/, ''); $('#tour-body').textContent = tourT(step.body);
    $('#tour-counter').textContent = `${firstTour.index + 1} / ${firstTour.steps.length}`;
    $('#tour-progress-fill').style.width = `${((firstTour.index + 1) / firstTour.steps.length) * 100}%`;
    $('#tour-back').textContent = tourT('Geri'); $('#tour-skip-link').textContent = tourT('Turu keç');
    $('#tour-next').textContent = tourT(firstTour.index === firstTour.steps.length - 1 ? 'Tamamla ✓' : 'Növbəti ↗');
    $('#tour-skip').setAttribute('aria-label', tourT('Turu keç'));
    const moveFocus = firstTour.index === 0 && document.activeElement === $('#tour-back');
    $('#tour-back').disabled = firstTour.index === 0;
    if (moveFocus) $('#tour-next').focus({ preventScroll: true });
    const progress = firstTour.shell.querySelector('.tour-progress');
    progress.setAttribute('aria-label', tourT('Turun gedişi'));
    progress.setAttribute('aria-valuenow', String(Math.round((firstTour.index+1)/firstTour.steps.length*100)));
    firstTour.shell.querySelector('.tour-card').scrollTop = 0;
  }
  function renderFirstTourStep(index) {
    if (!firstTour.active) return;
    firstTour.index = Math.max(0, Math.min(firstTour.steps.length - 1, index));
    saveTour(firstTour.index);
    const step = firstTour.steps[firstTour.index];
    if (firstTour.target) firstTour.target.classList.remove('tour-highlighted');
    clearTimeout(firstTour.stepTimer);
    showView(step.view);
    firstTour.target = null;
    updateFirstTourCopy();
    positionTourSpotlight();
    if (!step.target) return;
    const expected = firstTour.index;
    firstTour.stepTimer = setTimeout(() => {
      if (!firstTour.active || firstTour.index !== expected) return;
      const target = document.querySelector(step.target);
      if (target && target.getClientRects().length) {
        firstTour.target = target;
        target.scrollIntoView({ behavior: 'instant', block: 'center', inline: 'nearest' });
        positionTourSpotlight(); setTimeout(positionTourSpotlight, 180); setTimeout(positionTourSpotlight, 500);
      } else { positionTourSpotlight(); }
    }, 100);
  }
  function endFirstLoginTour(markDone = true) {
    if (!firstTour.active) return;
    if (firstTour.target) firstTour.target.classList.remove('tour-highlighted');
    firstTour.target = null; firstTour.active = false; firstTour.shell?.classList.add('hidden'); document.body.classList.remove('tour-is-open');
    clearTimeout(firstTour.stepTimer); firstTour.inertNodes.forEach(el => { el.inert = false; }); firstTour.inertNodes = [];
    if (markDone === false) return;
    saveTour('done');
    showView('overview');
    if (firstTour.previousFocus?.isConnected && firstTour.previousFocus.getClientRects().length) firstTour.previousFocus.focus({preventScroll:true}); else $('.side-link.is-active')?.focus({preventScroll:true});
  }
  window.addEventListener('signal-language-change', () => {
    if (document.body.classList.contains('in-workspace')) document.title = `${$('#workspace-title').textContent} · Signal Studio`;
    if (state.user && document.body.classList.contains('in-workspace')) { renderAccountLanguage(); renderOverview(); }
    if (firstTour.active) { updateFirstTourCopy(); positionTourSpotlight(); }
  });
  $('#restart-tour')?.addEventListener('click', () => { saveTour(0); beginFirstLoginTour(); });
  window.addEventListener('signal:logout', () => endFirstLoginTour(false));

  let authOpener;
  function openAuth(mode = 'register') {
    if (state.user) { showWorkspace(); return; }
    if (authModal.classList.contains('hidden')) authOpener = document.activeElement;
    state.authMode = mode; document.body.classList.add('auth-is-open'); clearAlert(); $('#forgot-password-form')?.classList.add('hidden'); $('#reset-password-form')?.classList.add('hidden'); $('#forgot-password-toggle')?.classList.toggle('hidden', mode !== 'login'); authForm.classList.remove('hidden'); authForm.reset();
    const register = mode === 'register';
    $('#auth-eyebrow').textContent = register ? 'SƏNİN YARADICI MƏKANIN' : 'SIGNAL / STUDIO';
    $('#auth-title').textContent = register ? 'Hesabını yarat.' : 'Yenidən xoş gəldin.';
    const planLabel=pendingPlan==='go'?'Go · $9': 'Pro · $19';
    $('#auth-description').textContent = pendingPlan ? planLabel+L(' / ay. Ödənişi girişdən sonra təsdiqləyəcəksən.',' / month. Confirm payment after signing in.',' / месяц. Подтвердите оплату после входа.') : '';
    $('#name-field').classList.toggle('hidden', !register); $('#profile-type-field')?.classList.toggle('hidden', !register); $('#confirm-field').classList.toggle('hidden', !register);
    $('#auth-name').required = register; $('#auth-confirm').required = register; $('#auth-username').required = true; $('#auth-password').autocomplete = register ? 'new-password' : 'current-password';
    $('#auth-submit').textContent = register ? 'Pulsuz hesab yarat ↗' : 'Daxil ol ↗'; $('#auth-switch-copy').textContent = register ? 'Artıq hesabın var?' : 'Hələ hesabın yoxdur?'; $('#auth-switch').textContent = register ? 'Daxil ol' : 'Qeydiyyatdan keç';
    const ref = new URL(location.href).searchParams.get('ref'); if (register && ref) sessionStorage.setItem('signalReferralCode', ref);
    authModal.classList.remove('hidden'); document.body.style.overflow = 'hidden';
    $(register ? '#auth-name' : '#auth-username').focus({ preventScroll: true });
  }
  function closeAuth() {
    if (!state.user) pendingPlan="";
    authModal.classList.add('hidden'); document.body.style.overflow = ''; document.body.classList.remove('auth-is-open');
    authOpener?.focus({ preventScroll: true });
    authOpener = null;
  }
  authModal.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const controls = [...authModal.querySelectorAll('button, a[href], input, select, textarea')].filter(el => !el.disabled && el.tabIndex >= 0 && el.getClientRects().length);
    const first = controls[0], last = controls.at(-1);
    if ((!event.shiftKey && event.target === last) || (event.shiftKey && event.target === first)) {
      event.preventDefault();
      (event.shiftKey ? last : first)?.focus();
    }
  });
  function setAuthLoading(loading) { state.busy = loading; $('#auth-submit').disabled = loading; $('#auth-submit').textContent = loading ? 'Yoxlanılır…' : (state.authMode === 'register' ? 'Pulsuz hesab yarat ↗' : 'Daxil ol ↗'); }
  async function submitAuth(event) {
    event.preventDefault(); if (state.busy) return; clearAlert();
    const username = $('#auth-username').value.trim().toLowerCase(), password = $('#auth-password').value, name = $('#auth-name').value.trim();
    if (!/^[a-z0-9_.-]{3,32}$/.test(username)) return setAlert('İstifadəçi adı 3–32 simvol olmalı, ingilis hərfləri, rəqəm, nöqtə, _ və - istifadə etməlidir.');
    if (state.authMode === 'register') {
      if (name.length < 2) return setAlert('Ad ən azı 2 simvol olmalıdır.');
      if (password.length < 8) return setAlert('Şifrə ən azı 8 simvoldan ibarət olmalıdır.');
      if (password !== $('#auth-confirm').value) return setAlert('Şifrələr eyni deyil. Yenidən yoxla.');
    } else if (!password) return setAlert('Şifrəni daxil et.');
    setAuthLoading(true);
    try {
      if (state.authMode === 'register') {
        const profileType = $('#auth-profile-type')?.value || 'creator';
        const referralCode = sessionStorage.getItem('signalReferralCode') || new URL(location.href).searchParams.get('ref') || '';
        const result = await api('/api/auth/register', { method: 'POST', body: JSON.stringify({ name, username, password, profileType, referralCode }) });
        window.signalMeasure?.("sign_up");
        state.user = result.user; closeAuth(); setHeaderForUser(); await showWorkspace(); toast(`Xoş gəldin, ${result.user.name.split(/\s+/)[0]}!`);
      } else {
        const result = await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) }); window.signalMeasure?.("login"); state.user = result.user; closeAuth(); setHeaderForUser(); await showWorkspace(); toast(`Xoş gəldin, ${result.user.name.split(/\s+/)[0]}!`);
      }
    } catch (error) {
      setAlert(error.message || 'Xəta baş verdi.');
    }
    finally { setAuthLoading(false); }
  }
  async function requestPasswordReset(event) {
    event.preventDefault(); const email = $('#forgot-password-email').value.trim().toLowerCase();
    try { const result = await api('/api/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }); setAlert(result.message || 'Sorğu qəbul edildi.', 'success'); }
    catch (error) { setAlert(error.message || 'Bərpa sorğusu göndərilə bilmədi.'); }
  }
  async function submitPasswordReset(event) {
    event.preventDefault(); const password = $('#reset-password-new').value;
    if (password.length < 8) return setAlert('Yeni şifrə ən azı 8 simvol olmalıdır.');
    if (password !== $('#reset-password-confirm').value) return setAlert('Şifrələr eyni deyil.');
    try {
      const result = await api('/api/auth/reset-password', { method: 'POST', body: JSON.stringify({ token: state.resetToken, password }) });
      state.resetToken = ''; $('#reset-password-form').classList.add('hidden'); openAuth('login'); setAlert(result.message || 'Şifrə yeniləndi.', 'success');
    } catch (error) { setAlert(error.message || 'Şifrəni yeniləmək mümkün olmadı.'); }
  }
  function renderRecoveryEmail() {
    const email = state.user?.recoveryEmail || (state.user?.emailVerified ? state.user.email : '');
    const invite=$('#recovery-prompt');
    invite.hidden=!!email;
    invite.querySelector('span').textContent=L('Şifrən yadından çıxsa, hesabına qayıtmaq üçün e-poçtunu təsdiqlə.','Verify an email so you can recover your account.','Подтвердите почту для восстановления доступа.');
    invite.querySelector('button').textContent=L('Bərpa e-poçtu əlavə et','Add recovery email','Добавить почту');
    const current = $('#recovery-email-current');
    current.textContent = email || 'Şifrəni unutduqda hesabını bu ünvanla bərpa edə bilərsən.';
    current.toggleAttribute('data-no-translate', Boolean(email));
  }
  async function requestRecoveryEmail(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const button = form.querySelector('button[type="submit"]');
    const status = $('#recovery-email-status');
    button.disabled = true;
    try {
      const result = await api('/api/account/recovery-email', { method: 'POST', body: JSON.stringify({
        email: $('#recovery-email').value.trim(), currentPassword: $('#recovery-current-password').value
      }) });
      form.reset();
      status.textContent = result.message;
    } catch (error) { status.textContent = error.message; }
    finally { $('#recovery-current-password').value = ''; button.disabled = false; }
  }
  async function confirmRecoveryEmail() {
    const token = state.recoveryEmailToken;
    state.recoveryEmailToken = '';
    showView('settings');
    try {
      const result = await api('/api/account/recovery-email/confirm', { method: 'POST', body: JSON.stringify({ token }) });
      if (state.user) state.user.recoveryEmail = result.recoveryEmail;
      renderRecoveryEmail();
      $('#recovery-email-status').textContent = result.message;
    } catch (error) { $('#recovery-email-status').textContent = error.message; }
  }
  async function changeAccountPassword(event) {
    event.preventDefault(); const currentPassword = $('#account-current-password').value; const newPassword = $('#account-new-password').value;
    const status = $('#account-password-status');
    if (newPassword.length < 8) { status.textContent = 'Yeni şifrə ən azı 8 simvol olmalıdır.'; return; }
    if (newPassword !== $('#account-confirm-password').value) { status.textContent = 'Yeni şifrələr eyni deyil.'; return; }
    const button = $('#account-password-form button[type="submit"]'); button.disabled = true;
    try { const result = await api('/api/account/password', { method: 'POST', body: JSON.stringify({ currentPassword, newPassword }) }); $('#account-password-form').reset(); status.textContent = result.message || 'Şifrə yeniləndi.'; }
    catch (error) { status.textContent = error.message || 'Şifrəni dəyişmək mümkün olmadı.'; }
    finally { button.disabled = false; }
  }
  async function deleteAccount(event) {
    event.preventDefault(); const confirmation = $('#account-delete-confirm').value.trim(); const status = $('#account-delete-status');
    if (!window.confirm(window.SignalI18n?.t('Hesab və ona bağlı lokal məlumatlar həmişəlik silinəcək. Bu əməliyyatı davam etdirirsən?') || 'Hesab və ona bağlı lokal məlumatlar həmişəlik silinəcək. Bu əməliyyatı davam etdirirsən?')) return;
    const button = $('#account-delete-form button[type="submit"]'); button.disabled = true;
    try {
      const result = await api('/api/account', { method: 'DELETE', body: JSON.stringify({ confirmUsername: confirmation }) });
      status.textContent = result.message || 'Hesab silindi.'; state.user = null; state.ideas = []; state.metricOverview = null; state.reportSnapshot = null; state.reportPlatform = ''; state.reportFrom = ''; state.reportTo = ''; setHeaderForUser(); showLanding(); toast('Hesab və məlumatları silindi.');
    } catch (error) { status.textContent = error.message || 'Hesabı silmək mümkün olmadı.'; }
    finally { button.disabled = false; }
  }

  // Discard late replies as soon as the source, goal or language changes.
  let publicVersion=0, workspaceVersion=0;
  function resetReview(workspace) {
    const label=L('Təhlili yenilə','Run a new review','Обнови анализ');
    if (workspace) {
      workspaceVersion++;
      state.lastAnalysis=null;
      $('#save-analysis-idea').disabled=$('#plan-analysis').disabled=true;
      $('#workspace-recommendations').replaceChildren();
      $('#workspace-metrics').replaceChildren();
      $('#workspace-score').textContent='—';
      $('#workspace-score-ring').style.setProperty('--score',0);
      $('#workspace-result-title').textContent=label;
      $('#workspace-result-copy').textContent=$('#workspace-score-label').textContent=$('#workspace-confidence').textContent='';
      $('#view-predictor .lab-next')?.remove();
      window.dispatchEvent(new CustomEvent('signal:draft-change'));
    } else {
      publicVersion++;
      state.lastLandingAnalysis=null;
      $('#score-number').textContent='—';
      $('#score-ring').style.setProperty('--score',0);
      $('#score-heading').textContent=label;
      $('#result-subtitle').textContent=$('#score-description').textContent='';
      for(const key of ['hook','readability','engagement']){
        $('#'+key+'-value').textContent='—';$('#'+key+'-progress').style.width='0%';
      }
      $('#analysis-advice').replaceChildren();
    }
  }
  function invalidate(workspace){
    if (workspace ? state.lastAnalysis || $('#run-analysis').disabled : state.lastLandingAnalysis || $('#analyzer-form button[type="submit"]').disabled) resetReview(workspace);
  }
  $('#analyzer-form').addEventListener('input',()=>invalidate(false));
  $('#platform-choices').addEventListener('click',()=>invalidate(false));
  $('#workspace-analyzer').addEventListener('input',()=>invalidate(true));
  window.addEventListener('signal-language-change',()=>{
    if(state.lastAnalysis?.language!==document.documentElement.lang)invalidate(true);
    if(state.lastLandingAnalysis?.review?.language!==document.documentElement.lang)invalidate(false);
  });

  function applyLandingAnalysis(result) {
    if (!result) return;
    $('#result-subtitle').textContent = [result.summary,result.engine==='groq'?L('AI redaktəsi','AI review','Редакция ИИ'):L('Mətn strukturu','Structure check','Структура текста')].join(' · ');
    $('#score-number').textContent = result.score;
    $('#score-ring').style.setProperty('--score',result.score);
    $('#score-heading').textContent = result.scoreLabel;
    $('#score-description').textContent = result.confidenceLabel;
    [['hook', result.hook], ['readability', result.readability], ['engagement', result.engagement]].forEach(([key, value]) => { $(`#${key}-value`).textContent = String(value)+' / 100'; $(`#${key}-progress`).style.width = `${value}%`; });
    const advice = $('#analysis-advice');
    advice.replaceChildren();
    if (window.SignalReview?.render(advice,result,$('#content-text'))) return;
    for (const change of (result.recommendations || []).slice(0, 3)) {
      const [revision, why] = change.split('\n');
      const row = dataElement('div','',revision);
      if (why) row.append(dataElement('div','',why));
      if (advice.childElementCount) row.style.marginTop = '0.8em';
      advice.append(row);
    }
  }
  async function onAnalyze(event) {
    event.preventDefault(); const text = $('#content-text').value.trim();
    if (text.length < 8) return toast(L('Ən azı 8 simvol yaz.','Enter at least 8 characters.','Введи хотя бы 8 символов.'));
    invalidate(false);const version=++publicVersion;
    const button = $('#analyzer-form button[type="submit"]'); button.disabled = true; button.textContent = 'Təhlil edilir…';
    try {
      const result = await api('/api/analyze-preview', { method: 'POST', body: JSON.stringify({ text, platform: state.platform, goal: $('#content-goal').value, language: window.SignalI18n?.getLanguage?.() || 'az' }) });
      if(version!==publicVersion)return;
      state.lastLandingAnalysis = result; applyLandingAnalysis(result);
      $('#result-title').textContent = result.title || 'Məzmun təhlili';
      toast('Məzmun təhlili tamamlandı.');
    } catch (error) { if(version!==publicVersion)return;toast(error.message || 'Məzmunu təhlil etmək mümkün olmadı.'); }
    finally { button.disabled = false; button.innerHTML = 'Mətni analiz et <span>↗</span>'; }
  }

  async function loadWorkspaceData() {
    const accountId = state.user?.id;
    const isCurrent = () => accountId === state.user?.id;
    await Promise.allSettled([
      api('/api/content').then(result => {
        if (!isCurrent()) return;
        state.ideas = result.items || [];
        renderIdeas();
      }),
      loadDashboardMetrics(),
      api('/api/config').then(result => {
        if (!isCurrent()) return;
        state.config = result;
        loadSettingsIntegrations();
        updateBillingIdentity();
      })
    ]);
  }
  let overviewRequest = 0, reportRequest = 0;
  const reportQuery = () => new URLSearchParams({ period: state.reportPeriod, platform: state.reportPlatform, from: state.reportFrom, to: state.reportTo });
  async function loadDashboardMetrics() {
    if (!state.user) return;
    const request = ++overviewRequest;
    const account = state.user.id;
    state.metricOverview = null;
    renderOverview();
    try {
      const result = await api('/api/v3/metrics/snapshot');
      if (request !== overviewRequest || state.user?.id !== account) return;
      state.metricOverview = result;
      renderOverview();
      loadSettingsIntegrations();
    } catch (error) {
      if (request === overviewRequest && state.user?.id === account) $('#overview-platforms').textContent = error.message;
    }
  }
  function renderOverview() {
    const data = state.metricOverview;
    $('#kpi-posts').textContent = data ? formatNumber(data.count) : '—';
    $('#kpi-count').textContent = formatNumber(state.ideas.length);
    const groups = [...(data?.platforms || [])].sort((a,b) => b.erCount - a.erCount || b.posts - a.posts);
    const main = groups[0];
    $('#kpi-engagement').textContent = main?.medianEngagementRate != null ? formatPercent(main.medianEngagementRate) : '—';
    $('#kpi-engagement').nextElementSibling.textContent = main ? `${main.platform} · ${main.erCount}/${main.posts}` : '—';
    $('#kpi-platform').textContent = main?.platform || '—';
    $('#overview-empty').classList.toggle('hidden', !data || data.count > 0);
    const breakdown = $('#overview-platforms');
    breakdown.replaceChildren();
    for (const group of groups) {
      const rate = group.medianEngagementRate;
      const row = makeElement('div', 'platform-stat-row');
      const bar = makeElement('div', 'progress'), fill = document.createElement('i');
      fill.style.width = `${Math.min(100, (rate ?? 0) * 10)}%`;
      bar.append(fill);
      row.append(dataElement('span', '', group.platform), bar, makeElement('b', '', rate != null ? formatPercent(rate) : '—'));
      breakdown.append(row);
    }
  }
  function setReportFilters({ period = state.reportPeriod, platform = state.reportPlatform, from = state.reportFrom, to = state.reportTo } = {}) {
    if (!['week', 'month', 'year'].includes(period)) return;
    if (from && to && from > to) {
      toast(L('Başlanğıc tarixi son tarixdən əvvəl olmalıdır.', 'The start date must be before the end date.', 'Дата начала должна быть раньше даты окончания.'));
      window.dispatchEvent(new CustomEvent('signal:report-filters'));
      return;
    }
    if (period === state.reportPeriod && platform === state.reportPlatform && from === state.reportFrom && to === state.reportTo) return;
    state.reportPeriod = period;
    state.reportPlatform = platform;
    state.reportFrom = from;
    state.reportTo = to;
    $$('#report-periods [data-period]').forEach(el => el.classList.toggle('is-selected', el.dataset.period === period && !from && !to));
    window.dispatchEvent(new CustomEvent('signal:report-filters'));
  }
  function refreshReports() {
    ++reportRequest;
    state.reportSnapshot = null;
    if ($('#view-reports').classList.contains('is-active')) {
      renderReport();
      if ($('#report-periodic').open) void loadReport();
    }
  }
  window.addEventListener('signal:report-filters', refreshReports);
  window.addEventListener('signal:scope', () => { void loadDashboardMetrics(); refreshReports(); });
  async function loadReport(page = 1) {
    if (!state.user) return;
    const request = ++reportRequest;
    const account = state.user.id;
    const query = reportQuery();
    query.set('page', String(page));
    $('#report-page-status').textContent = L('Yüklənir…', 'Loading…', 'Загрузка…');
    for (const id of ['report-prev', 'report-next']) $(`#${id}`).disabled = true;
    try {
      const data = await api(`/api/v3/metrics/snapshot?${query}`);
      if (request !== reportRequest || state.user?.id !== account) return;
      state.reportSnapshot = data;
      renderReport();
    } catch (error) {
      if (request === reportRequest && state.user?.id === account) $('#report-page-status').textContent = error.message;
    }
  }
  function renderIdeas() {
    const recent = $('#recent-ideas'); if (!recent) return; recent.replaceChildren(); $('#kpi-count').textContent = String(state.ideas.length);
    if (!state.ideas.length) { recent.append(makeElement('div','empty-state','Hələ qaralama yoxdur.')); }
    state.ideas.slice(0, 4).forEach(item => { const row = makeElement('div','idea-row'); row.append(makeElement('span','idea-thumb','✳')); const info = makeElement('div','idea-row-main'); info.append(dataElement('strong','',item.title), makeElement('small','',`${item.platform || 'Instagram'} · ${item.format || 'Paylaşım'}`)); const button = makeElement('button','btn btn-outline btn-small','Aç'); button.type='button'; button.dataset.editIdea=item.id; row.append(info,button); recent.append(row); });
    renderLibrary();
  }
  function renderLibrary() {
    const tbody = $('#library-rows'); if (!tbody) return; const query = ($('#library-search')?.value || '').trim().toLocaleLowerCase('az-AZ');
    const shown = state.ideas.filter(item => String(item.title).toLocaleLowerCase('az-AZ').includes(query)); tbody.replaceChildren(); $('#library-count').textContent = `${state.ideas.length} ideya`;
    shown.forEach(item => { const row=document.createElement('tr'); [item.title,item.platform||'Instagram',item.format||'Paylaşım',safeDate(item.createdAt)].forEach(v=>row.append(makeElement('td','',v))); const cell=makeElement('td'), actions=makeElement('div','row-actions'); const use=makeElement('button','btn btn-outline btn-small','İstifadə et'); use.type='button'; use.dataset.editIdea=item.id; const del=makeElement('button','btn btn-outline btn-small','Sil'); del.type='button'; del.dataset.deleteIdea=item.id; actions.append(use,del); cell.append(actions); row.append(cell); tbody.append(row); });
    if (!shown.length) { const row=document.createElement('tr'), cell=makeElement('td','',state.ideas.length?'Axtarışa uyğun ideya tapılmadı.':'Kitabxana boşdur. Analiz nəticəsini və ya öz ideyanı əlavə et.'); cell.colSpan=5; row.append(cell); tbody.append(row); }
  }
  async function saveIdea(title, body = '', platform = 'Instagram', format = 'Paylaşım', extra = {}) {
    try { const result=await api('/api/content',{method:'POST',body:JSON.stringify({title,body,platform,format,...extra})}); state.ideas.unshift(result.item); renderIdeas(); toast('Qaralamalarda saxlanıldı.'); return result.item; }
    catch(error){ toast(error.message || 'İdeyanı saxlamaq mümkün olmadı.'); return false; }
  }
  async function deleteIdea(id) { try { await api(`/api/content/${encodeURIComponent(id)}`,{method:'DELETE'}); state.ideas=state.ideas.filter(c=>c.id!==id); renderIdeas(); toast('İdeya silindi.'); } catch(error){toast(error.message);} }
  function useIdea(id) { const item=state.ideas.find(i=>i.id===id); if(!item)return; $('#workspace-content-text').value=item.body||item.title; $('#workspace-platform').value=item.platform||'Instagram'; $('#workspace-char-count').textContent=`${$('#workspace-content-text').value.length} / 6000`; showView('predictor'); toast('İdeya proqnoz laboratoriyasına köçürüldü.'); }

  // --- Signal Studio 2.0 modules -------------------------------------------------
  function prettyTextBlock(title, text) {
    const section = makeElement('section', 'studio-text-block');
    section.append(makeElement('h4', '', title));
    const paragraph = dataElement('p', '', text || '—');
    section.append(paragraph);
    return section;
  }
  function studioPlainText(item = state.currentStudio?.generated) {
    if (!item) return '';
    const rows = [item.title, `Hook: ${item.hook || ''}`, item.caption || '', `CTA: ${item.cta || ''}`, (item.hashtags || []).join(' ')];
    if (item.script?.length) rows.push('VIDEO SSENARİSİ', ...item.script.map(x => `${x.scene}: ${x.visual}\nVoiceover: ${x.voiceover}\nEkran yazısı: ${x.onScreenText}`));
    if (item.carouselSlides?.length) rows.push('CAROUSEL', ...item.carouselSlides.map((x, i) => `${i + 1}. ${x.headline}\n${x.body}`));
    return rows.filter(Boolean).join('\n\n');
  }
  function renderStudioResult(result) {
    state.currentStudio = result;
    const output = $('#studio-output'); if (!output) return;
    output.replaceChildren();
    const item = result.generated || {};
    output.append(prettyTextBlock('Hook / ilk cümlə', item.hook));
    output.append(prettyTextBlock('Caption', item.caption));
    if (item.script?.length) {
      const block = makeElement('section', 'studio-text-block'); block.append(makeElement('h4', '', 'Video ssenarisi'));
      item.script.forEach(scene => { const row = makeElement('article', 'scene-row'); row.append(dataElement('b', '', scene.scene), dataElement('p', '', scene.visual), dataElement('p', '', L('Səsləndirmə','Voiceover','Озвучка')+' · '+scene.voiceover), dataElement('small', '', L('Ekran yazısı','On-screen text','Текст на экране')+' · '+scene.onScreenText)); block.append(row); }); output.append(block);
    }
    if (item.carouselSlides?.length) {
      const block = makeElement('section', 'studio-text-block'); block.append(makeElement('h4', '', $('#studio-format').value==='story'?L('Hekayələr','Stories','Истории'):'Carousel slaydları'));
      item.carouselSlides.forEach((slide, index) => { const row = makeElement('article', 'scene-row'); row.append(dataElement('b', '', `${String(index + 1).padStart(2, '0')} · ${slide.headline}`), dataElement('p', '', slide.body)); block.append(row); }); output.append(block);
    }
    if (item.hashtags?.length) output.append(prettyTextBlock('Hashtaglar', item.hashtags.join(' ')));
    if (item.cta) output.append(prettyTextBlock('CTA', item.cta));
    if (item.notes) output.append(prettyTextBlock('Qeyd', item.notes));
    $('#studio-result-title').toggleAttribute('data-no-translate',Boolean(item.title));
    $('#studio-result-title').textContent = item.title || 'Kontent nəticəsi';
    $('#studio-result-source').textContent = result.source === 'recommendation' ? 'Mimo tövsiyəsi' : result.source === 'groq' ? 'AI yaradıb' : 'Lokal şablon';
    $('#studio-disclaimer').textContent = result.disclaimer || 'Yayımdan əvvəl nəticəni yoxla.';
    $('#studio-save').disabled = false; $('#studio-copy').disabled = false; if ($('#studio-plan')) $('#studio-plan').disabled = false;
  }
  async function generateStudioContent(event) {
    event.preventDefault(); const button = $('#studio-generate'); button.disabled = true; button.textContent = 'Kontent hazırlanır…';
    try {
      const brand = state.brandKit || {};
      const result = await api('/api/studio/generate', { method: 'POST', body: JSON.stringify({ brief: $('#studio-brief').value.trim(), platform: $('#studio-platform').value, format: $('#studio-format').value, goal: $('#studio-goal').value, tone: $('#studio-tone').value, audience: $('#studio-audience').value.trim() || brand.audience || '', brandVoice: [brand.brandName, brand.sector, brand.voice, brand.preferredWords ? `İstifadə et: ${brand.preferredWords}` : '', brand.avoidWords ? `Qaçın: ${brand.avoidWords}` : ''].filter(Boolean).join('. '), language: window.SignalI18n?.getLanguage?.() || 'az' }) });
      renderStudioResult(result); $('#studio-source-note').textContent = result.source === 'groq' ? L('AI variantını yayımdan əvvəl yoxla.','Review the AI draft before posting.','Проверь текст ИИ перед публикацией.') : L('Mövzu əsasında redaktə edilə bilən qaralama hazırlandı.','An editable draft was built from your brief.','Черновик составлен на основе твоего описания.'); toast('Kontent hazırdır.');
    } catch (error) { toast(error.message || 'Kontent yaratmaq mümkün olmadı.'); }
    finally { button.disabled = false; button.textContent = 'Kontent yarat ✳'; }
  }
  async function loadCalendar() {
    try { const result = await api('/api/calendar'); state.calendar = result.items || []; renderCalendar(); }
    catch (error) { $('#calendar-list').replaceChildren(makeElement('p', 'quiet-note', error.message)); }
  }
  let calendarFilter = 'all';
  // Browsers ship without full az-AZ date data ("M12 8"), so Azerbaijani names are local.
  const AZ_MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avqust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr'];
  const AZ_DAYS = ['bazar', 'bazar ertəsi', 'çərşənbə axşamı', 'çərşənbə', 'cümə axşamı', 'cümə', 'şənbə'];
  function formatDayLabel(d) {
    const lang = window.SignalI18n?.getLanguage?.() || 'az';
    if (lang === 'az') return `${d.getDate()} ${AZ_MONTHS[d.getMonth()]}, ${AZ_DAYS[d.getDay()]}`;
    return d.toLocaleDateString(lang === 'ru' ? 'ru-RU' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  }
  window.addEventListener('signal-language-change', () => { if (state.user && $('#calendar-list')) renderCalendar(); });
  window.addEventListener('signal-language-change', () => { if (state.user && $('#report-insights')?.childElementCount) renderReport(); });
  window.addEventListener('signal:calendar-changed', () => { if (state.user) void loadCalendar(); });
  function renderCalendar() {
    const container = $('#calendar-list'); if (!container) return; container.replaceChildren();
    const newForm = $('#calendar-new'); if (newForm && !state.calendar.length) newForm.open = true;
    $('#calendar-count').textContent = `${state.calendar.length} plan`;
    const statusLabels = { draft: 'Qaralama', review: 'Yoxlanılır', scheduled: 'Planlaşdırılıb', published: 'Yayımlanıb' };
    const filters = makeElement('div', 'chip-row calendar-filters'); filters.setAttribute('role', 'group'); filters.setAttribute('aria-label', 'Status filtri');
    [['all', 'Hamısı'], ['scheduled', 'Planlaşdırılıb'], ['draft', 'Qaralama'], ['review', 'Yoxlanılır'], ['published', 'Yayımlanıb']].forEach(([key, label]) => { const chip = makeElement('button', `chip${calendarFilter === key ? ' is-selected' : ''}`, label); chip.type = 'button'; chip.setAttribute('aria-pressed', String(calendarFilter === key)); chip.addEventListener('click', () => { calendarFilter = key; renderCalendar(); }); filters.append(chip); });
    if (state.calendar.length) container.append(filters);
    const items = state.calendar.filter(item => calendarFilter === 'all' || item.status === calendarFilter).slice().sort((a, b) => String(a.scheduledAt).localeCompare(String(b.scheduledAt)));
    if (!items.length) { const empty = makeElement('div', 'metric-empty'); empty.append(makeElement('b', '', state.calendar.length ? 'Bu statusda paylaşım yoxdur' : 'Plan boşdur'), makeElement('p', '', 'İlk paylaşımını planlaşdır.')); container.append(empty); return; }
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const dayKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const groups = new Map(); items.forEach(item => { const d = new Date(item.scheduledAt); const k = Number.isNaN(d.getTime()) ? 'nodate' : dayKey(d); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(item); });
    groups.forEach((list, key) => {
      const section = makeElement('section', 'agenda-day'); const d = new Date(`${key}T00:00:00`);
      const diff = Math.round((d - today) / 86400000);
      const relative = key === 'nodate' ? 'Tarixsiz' : diff === 0 ? 'Bu gün' : diff === 1 ? 'Sabah' : '';
      const heading = makeElement('h3', 'agenda-day-title', relative || formatDayLabel(d)); if (!relative) heading.setAttribute('data-no-translate', '');
      if (diff < 0 && key !== 'nodate') section.classList.add('is-past');
      section.append(heading);
      list.forEach(item => {
        const card = makeElement('article', 'agenda-item'); card.dataset.id = item.id; const when = new Date(item.scheduledAt);
        const time = makeElement('time', 'agenda-time', Number.isNaN(when.getTime()) ? '—' : `${String(when.getHours()).padStart(2, '0')}:${String(when.getMinutes()).padStart(2, '0')}`); time.dateTime = item.scheduledAt;
        const main = makeElement('div', 'agenda-main'); main.append(dataElement('b', '', item.title), makeElement('small', '', `${item.platform} · ${item.format}`));
        if (item.caption) { const cap = dataElement('p', 'agenda-caption', item.caption); main.append(cap); }
        const tag = makeElement('span', `status-tag status-${item.status}`, statusLabels[item.status] || item.status);
        const menu = makeElement('details', 'v3-menu'); const summary = makeElement('summary', 'v3-menu-trigger', '⋯'); summary.setAttribute('aria-label', `${item.title}: ${L('əməliyyatlar', 'actions', 'действия')}`); summary.setAttribute('data-no-translate', ''); menu.append(summary);
        const panel = makeElement('div', 'v3-menu-panel'); panel.setAttribute('role', 'menu');
        const add = (label, data) => { const b = makeElement('button', 'v3-menu-item', label); b.type = 'button'; b.setAttribute('role', 'menuitem'); Object.assign(b.dataset, data); panel.append(b); };
        if (item.status !== 'published') add(item.status === 'scheduled' ? 'Qaralamaya qaytar' : 'Planlaşdır', { calendarStatus: item.status === 'scheduled' ? 'draft' : 'scheduled', calendarId: item.id });
        if (item.status !== 'published') add('Yayımlandı', { calendarStatus: 'published', calendarId: item.id });
        add(item.status === 'published' ? 'Nəticəyə bax' : 'Yayımla və ya ixrac et', { publishId: item.id });
        add('Sil', { calendarDelete: item.id });
        menu.append(panel);
        card.append(time, main, tag, menu); section.append(card);
      });
      container.append(section);
    });
    window.dispatchEvent(new CustomEvent('signal:calendar-rendered'));
  }
  async function createCalendarItem(event) {
    event.preventDefault();
    try {
      const date = new Date($('#calendar-date').value);
      const result = await api('/api/calendar', { method: 'POST', body: JSON.stringify({ title: $('#calendar-title').value.trim(), platform: $('#calendar-platform').value, scheduledAt: date.toISOString(), status: $('#calendar-status').value, caption: $('#calendar-caption').value.trim(), format: 'Post' }) });
      state.calendar.push(result.item); renderCalendar(); $('#calendar-form').reset(); toast('Paylaşım təqvimə əlavə edildi.');
    } catch (error) { toast(error.message || 'Təqvim qeydi yaradıla bilmədi.'); }
  }
  async function calendarAction(event) {
    const publishButton = event.target.closest('[data-publish-id]');
    if (publishButton) { publishButton.closest('details')?.removeAttribute('open'); const item = state.calendar.find(x => x.id === publishButton.dataset.publishId); if (item) window.SignalV4?.openPublish?.(item); return; }
    const statusButton = event.target.closest('[data-calendar-status]'); const deleteButton = event.target.closest('[data-calendar-delete]');
    if (statusButton) {
      try { const result = await api(`/api/calendar/${encodeURIComponent(statusButton.dataset.calendarId)}`, { method: 'PATCH', body: JSON.stringify({ status: statusButton.dataset.calendarStatus }) }); state.calendar = state.calendar.map(x => x.id === result.item.id ? result.item : x); renderCalendar(); }
      catch (error) { toast(error.message); }
    }
    if (deleteButton) {
      const ok = window.SignalV3?.confirm ? await window.SignalV3.confirm({ title: 'Paylaşım silinsin?', confirmLabel: 'Sil', danger: true }) : window.confirm(window.SignalI18n?.t('Paylaşım silinsin?') || 'Paylaşım silinsin?');
      if (!ok) return;
      try { await api(`/api/calendar/${encodeURIComponent(deleteButton.dataset.calendarDelete)}`, { method: 'DELETE' }); state.calendar = state.calendar.filter(x => x.id !== deleteButton.dataset.calendarDelete); renderCalendar(); toast('Təqvim qeydi silindi.'); }
      catch (error) { toast(error.message); }
    }
  }
  async function compareProfiles() {
    const node=$('#compare-profiles');
    node.replaceChildren();
    try {
      const result=await api('/api/v3/profile-comparison');
      const box=makeElement('div','comparison-scroll');
      for(const platform of new Set(result.profiles.map(p=>p.platform))) {
        const rows=result.profiles.filter(p=>p.platform===platform);
        if(rows.length<2) continue;
        const table=makeElement('table','');
        table.append(dataElement('caption','',platform));
        const heading=table.createTHead().insertRow();
        [L('Profil','Profile','Профиль'),L('Paylaşım','Posts','Публикации'),L('Orta baxış','Avg views','Ср. просмотры'),L('Orta bəyənmə','Avg likes','Ср. отметки'),L('Orta şərh','Avg comments','Ср. комментарии')].forEach(v=>heading.append(makeElement('th','',v)));
        const body=table.createTBody();
        for (const item of rows) {
          const row=body.insertRow();
          for (const value of [item.name,item.posts,...item.averages.map(k=>k==null?'—':formatNumber(k))]) row.insertCell().textContent=value;
        }
        box.append(table);
      }
      node.append(box.childElementCount?box:makeElement('p','quiet-note',L('Eyni platformada iki açıq profili analiz et. Nəticələr burada yanaşı görünəcək.','Analyze two public profiles on the same platform to compare them.','Для сравнения проанализируйте два профиля на одной платформе.')));
    } catch(err) {node.textContent=err.message;}
  }
  async function loadCompetitors() {
    try { const result = await api('/api/competitors'); state.competitors = result.items || []; renderCompetitors(); }
    catch (error) { $('#competitor-list').replaceChildren(makeElement('p', 'quiet-note', error.message)); }
  }
  function renderCompetitors() {
    const container = $('#competitor-list'); if (!container) return; container.replaceChildren();
    if (!state.competitors.length) { const empty = makeElement('div', 'metric-empty'); empty.append(makeElement('span', '', '◎'), makeElement('b', '', 'Hələ rəqib əlavə edilməyib'), makeElement('p', '', 'Açıq profil üzrə müşahidəni daxil et.')); container.append(empty); return; }
    state.competitors.forEach(item => {
      const card = makeElement('article', 'record-card competitor-record'); const head = makeElement('div', 'record-card-head'); head.append(makeElement('span', 'status-tag', item.platform), makeElement('small', '', item.followers == null ? 'İzləyici məlumatı yoxdur' : `${formatNumber(item.followers)} izləyici`));
      card.append(head, dataElement('h3', '', item.name));
      if (item.profileUrl) { const link = makeElement('a', 'record-link', 'Açıq profil ↗'); link.href = item.profileUrl; link.target = '_blank'; link.rel = 'noopener noreferrer'; card.append(link); }
      card.append(makeElement('p', '', `Post sayı: ${item.posts ?? '—'} · ER: ${item.engagementRate == null ? '—' : `${item.engagementRate}%`}`));
      if (item.notes) card.append(dataElement('p', 'record-notes', item.notes));
      const actions = makeElement('div', 'row-actions'); const analyze = makeElement('button', 'btn btn-primary btn-small', 'Müşahidəni təhlil et'); analyze.type = 'button'; analyze.dataset.competitorAnalyze = item.id; const del = makeElement('button', 'btn btn-outline btn-small', 'Sil'); del.type = 'button'; del.dataset.competitorDelete = item.id; actions.append(analyze, del); card.append(actions); container.append(card);
    });
  }
  async function createCompetitor(event) {
    event.preventDefault();
    try { const result = await api('/api/competitors', { method: 'POST', body: JSON.stringify({ name: $('#competitor-name').value.trim(), platform: $('#competitor-platform').value, profileUrl: $('#competitor-url').value.trim(), followers: $('#competitor-followers').value, posts: $('#competitor-posts').value, engagementRate: $('#competitor-er').value, notes: $('#competitor-notes').value.trim() }) }); state.competitors.unshift(result.item); renderCompetitors(); $('#competitor-form').reset(); toast('Rəqib qeydi saxlanıldı.'); }
    catch (error) { toast(error.message); }
  }
  async function competitorAction(event) {
    const del = event.target.closest('[data-competitor-delete]'); const analyze = event.target.closest('[data-competitor-analyze]');
    if (del) { try { await api(`/api/competitors/${encodeURIComponent(del.dataset.competitorDelete)}`, { method: 'DELETE' }); state.competitors = state.competitors.filter(x => x.id !== del.dataset.competitorDelete); renderCompetitors(); } catch (error) { toast(error.message); } }
    if (analyze) { analyze.disabled = true; analyze.textContent = 'Təhlil edilir…'; try { const result = await api(`/api/competitors/${encodeURIComponent(analyze.dataset.competitorAnalyze)}/analyze`, { method: 'POST', body: '{}' }); const panel = $('#competitor-analysis'); panel.classList.remove('hidden'); panel.replaceChildren(makeElement('h3', '', 'Rəqib müşahidəsi'), makeElement('p', 'quiet-note', result.summary?.limitations || '')); (result.insights || []).forEach(x => panel.append(dataElement('p', '', `• ${x}`))); (result.opportunities || []).forEach(x => panel.append(dataElement('p', 'opportunity-line', `↗ ${x}`))); panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (error) { toast(error.message); } finally { analyze.disabled = false; analyze.textContent = 'Müşahidəni təhlil et'; } }
  }
  async function loadCampaigns() {
    try { const result = await api('/api/campaigns'); state.campaigns = result.items || []; renderCampaigns(); }
    catch (error) { $('#campaign-list').replaceChildren(makeElement('p', 'quiet-note', error.message)); }
  }
  function renderCampaignPlan(plan) {
    const output = $('#campaign-output'); output.replaceChildren();
    output.append(plan.campaignTitle ? dataElement('h3', '', plan.campaignTitle) : makeElement('h3', '', 'Kampaniya planı'), dataElement('p', '', plan.strategy || ''));
    (plan.phases || []).forEach(phase => { const card = makeElement('article', 'scene-row'); card.append(dataElement('b', '', `${phase.week || 'Mərhələ'} · ${phase.objective || ''}`)); (phase.contentIdeas || []).forEach(idea => card.append(dataElement('p', '', `• ${idea}`))); output.append(card); });
    [['İzlənəcək KPI-lar', plan.kpis], ['Risklər və yoxlamalar', plan.risks]].forEach(([title, rows]) => { if (Array.isArray(rows) && rows.length) { const block = makeElement('section', 'studio-text-block'); block.append(makeElement('h4', '', title)); rows.forEach(row => block.append(dataElement('p', '', `• ${row}`))); output.append(block); } });
  }
  function renderCampaigns() {
    const container = $('#campaign-list'); if (!container) return; container.replaceChildren();
    state.campaigns.forEach(item => { const card = makeElement('article', 'record-card'); card.append(dataElement('h3', '', item.title), makeElement('p', '', `${item.objective || 'Məqsəd qeyd edilməyib'} · ${item.startDate || '—'} – ${item.endDate || '—'}`)); const del = makeElement('button', 'btn btn-outline btn-small', 'Sil'); del.type = 'button'; del.dataset.campaignDelete = item.id; card.append(del); container.append(card); });
    if (!state.campaigns.length) container.append(makeElement('p', 'quiet-note', 'Saxlanmış kampaniya yoxdur.'));
  }
  async function generateCampaign(event) {
    event.preventDefault(); const button = $('#campaign-form button[type="submit"]'); button.disabled = true; button.textContent = 'Plan hazırlanır…';
    try {
      const result = await api('/api/campaigns/generate', { method: 'POST', body: JSON.stringify({ brief: $('#campaign-brief').value.trim(), audience: $('#campaign-audience').value.trim(), language: document.documentElement.lang, objective: $('#campaign-objective').selectedOptions[0].textContent, duration: $('#campaign-duration').selectedOptions[0].textContent, channels: ['Instagram','TikTok'] }) });
      state.currentCampaignPlan = { ...result, input: { brief: $('#campaign-brief').value.trim(), audience: $('#campaign-audience').value.trim(), objective: $('#campaign-objective').value, startDate: $('#campaign-start').value, endDate: $('#campaign-end').value } };
      renderCampaignPlan(result.plan); $('#campaign-save').disabled = false; $('#campaign-copy').disabled = false; toast(result.engine === 'groq' ? 'AI kampaniya planı hazırdır.' : 'Kampaniya şablonu hazırdır.');
    } catch (error) { toast(error.message); }
    finally { button.disabled = false; button.textContent = 'Kampaniya planı yarat ✳'; }
  }
  async function saveCampaignPlan() {
    if (!state.currentCampaignPlan) return;
    const plan = state.currentCampaignPlan; const title = plan.plan?.campaignTitle || 'Yeni kampaniya';
    try { const result = await api('/api/campaigns', { method: 'POST', body: JSON.stringify({ title, brief: plan.input.brief, objective: plan.input.objective, startDate: plan.input.startDate, endDate: plan.input.endDate, plan: plan.plan }) }); state.campaigns.unshift(result.item); renderCampaigns(); toast('Kampaniya saxlanıldı.'); }
    catch (error) { toast(error.message); }
  }
  async function campaignAction(event) {
    const del = event.target.closest('[data-campaign-delete]'); if (!del) return;
    try { await api(`/api/campaigns/${encodeURIComponent(del.dataset.campaignDelete)}`, { method: 'DELETE' }); state.campaigns = state.campaigns.filter(x => x.id !== del.dataset.campaignDelete); renderCampaigns(); }
    catch (error) { toast(error.message); }
  }
  async function loadBrandKit() {
    try { const result = await api('/api/brand-kit'); state.brandKit = result.brandKit || null; const x = state.brandKit || {}; $('#brand-name').value = x.brandName || ''; $('#brand-sector').value = x.sector || ''; $('#brand-audience').value = x.audience || ''; $('#brand-website').value = x.website || ''; $('#brand-voice').value = x.voice || ''; $('#brand-preferred').value = x.preferredWords || ''; $('#brand-avoid').value = x.avoidWords || ''; $('#brand-primary').value = x.primaryColor || '#7657c8'; $('#brand-accent').value = x.accentColor || '#d9f27e'; }
    catch (error) { $('#brand-kit-status').textContent = error.message; }
  }
  async function saveBrandKit(event) {
    event.preventDefault();
    try { const result = await api('/api/brand-kit', { method: 'PUT', body: JSON.stringify({ brandName: $('#brand-name').value.trim(), sector: $('#brand-sector').value.trim(), audience: $('#brand-audience').value.trim(), website: $('#brand-website').value.trim(), voice: $('#brand-voice').value.trim(), preferredWords: $('#brand-preferred').value.trim(), avoidWords: $('#brand-avoid').value.trim(), primaryColor: $('#brand-primary').value, accentColor: $('#brand-accent').value }) }); state.brandKit = result.brandKit; $('#brand-kit-status').textContent = 'Brend kitabçası saxlanıldı. AI Content Studio artıq bu kontekstdən istifadə edəcək.'; toast('Brend kitabçası yeniləndi.'); }
    catch (error) { $('#brand-kit-status').textContent = error.message; }
  }
  async function loadTeams() {
    try { const result = await api('/api/teams'); state.teams = result.items || []; renderTeams(); }
    catch (error) { $('#team-manager').replaceChildren(makeElement('p', 'quiet-note', error.message)); }
  }
  function renderTeams() {
    const container = $('#team-manager'); if (!container) return; container.replaceChildren();
    if (!state.teams.length) { container.append(makeElement('p', 'quiet-note', 'Komanda yaratdıqdan sonra üzvlər və rollar burada görünəcək.')); return; }
    state.teams.forEach(team => {
      const card = makeElement('article', 'record-card team-record'); card.append(dataElement('h3', '', team.name), team.description ? dataElement('p', 'quiet-note', team.description) : makeElement('p', 'quiet-note', 'Komanda iş məkanı'));
      const memberForm = makeElement('form', 'team-invite-form'); memberForm.dataset.teamInvite = team.id;
      const username = document.createElement('input'); username.name = 'username'; username.placeholder = 'İstifadəçi adı'; username.required = true; username.maxLength = 32;
      const role = document.createElement('select'); role.name = 'role'; [['editor','Redaktor'],['admin','Admin'],['viewer','İzləyici']].forEach(([value,label]) => { const option = document.createElement('option'); option.value = value; option.textContent = label; role.append(option); });
      const add = makeElement('button', 'btn btn-primary btn-small', 'Üzv əlavə et'); add.type = 'submit'; memberForm.append(username, role, add); card.append(memberForm);
      (team.members || []).forEach(member => {
        const row = makeElement('div', 'team-member-row'); row.append(dataElement('span', '', `${member.name} · @${member.username || 'user'}`));
        if (team.role === 'owner' && member.role !== 'owner') { const roleSelect = document.createElement('select'); roleSelect.dataset.teamRole = team.id; roleSelect.dataset.memberId = member.userId; [['admin','Admin'],['editor','Redaktor'],['viewer','İzləyici']].forEach(([value,label]) => { const option = document.createElement('option'); option.value = value; option.textContent = label; roleSelect.append(option); }); roleSelect.value = member.role; row.append(roleSelect); }
        row.append(makeElement('span', 'status-tag', ({owner:'Sahib',editor:'Redaktor',viewer:'İzləyici',admin:'Admin'})[member.role] || member.role));
        if (team.role === 'owner' && member.role !== 'owner') { const remove = makeElement('button', 'btn btn-outline btn-small', 'Çıxar'); remove.type = 'button'; remove.dataset.teamRemove = team.id; remove.dataset.memberId = member.userId; row.append(remove); }
        card.append(row);
      }); container.append(card);
    });
  }
  async function createTeam(event) {
    event.preventDefault();
    try { const result = await api('/api/teams', { method: 'POST', body: JSON.stringify({ name: $('#team-name').value.trim(), description: $('#team-description').value.trim() }) }); state.teams.unshift(result.team); renderTeams(); $('#team-create-form').reset(); toast('Komanda yaradıldı.'); }
    catch (error) { toast(error.message); }
  }
  async function teamAction(event) {
    const invite = event.target.closest('form[data-team-invite]'); const remove = event.target.closest('[data-team-remove]'); const role = event.target.closest('[data-team-role]');
    if (invite) { event.preventDefault(); const form = new FormData(invite); try { await api(`/api/teams/${encodeURIComponent(invite.dataset.teamInvite)}/members`, { method: 'POST', body: JSON.stringify({ username: form.get('username'), role: form.get('role') }) }); await loadTeams(); toast('İstifadəçi komandaya əlavə edildi.'); } catch (error) { toast(error.message); } }
    if (remove) { try { await api(`/api/teams/${encodeURIComponent(remove.dataset.teamRemove)}/members/${encodeURIComponent(remove.dataset.memberId)}`, { method: 'DELETE' }); await loadTeams(); } catch (error) { toast(error.message); } }
    if (role) { try { await api(`/api/teams/${encodeURIComponent(role.dataset.teamRole)}/members/${encodeURIComponent(role.dataset.memberId)}`, { method: 'PATCH', body: JSON.stringify({ role: role.value }) }); await loadTeams(); } catch (error) { toast(error.message); } }
  }
  async function exportAccountData() {
    const button = $('#export-account-data'); button.disabled = true;
    try { const result = await api('/api/account/export'); const blob = new Blob([JSON.stringify(result.data, null, 2)], { type: 'application/json' }); const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = 'signal-studio-account-export.json'; link.click(); URL.revokeObjectURL(link.href); $('#account-export-status').textContent = 'Hesab məlumatları ixrac edildi.'; }
    catch (error) { $('#account-export-status').textContent = error.message; }
    finally { button.disabled = false; }
  }

  async function runWorkspaceAnalysis(event) {
    event.preventDefault(); const text=$('#workspace-content-text').value.trim(); if(!text)return toast('Təhlil üçün məzmun daxil et.');
    invalidate(true);const version=++workspaceVersion;
    const button=$('#run-analysis'); button.disabled=true; button.textContent='Analiz edilir…'; $('#workspace-result-title').textContent='Analiz aparılır'; $('#workspace-recommendations').replaceChildren();
    const request={text,platform:$('#workspace-platform').value,sector:$('#workspace-sector').value.trim(),audience:$('#workspace-audience').value.trim(),goal:$('#workspace-goal').value,language:window.SignalI18n?.getLanguage?.()||'az'};
    try {
      const result=await api('/api/analyze',{method:'POST',body:JSON.stringify(request)}); if(version!==workspaceVersion)return; state.lastAnalysis={...result,...request};
      $('#workspace-result-title').textContent=result.title||'Məzmun təhlili hazırdır'; $('#workspace-result-copy').textContent=result.summary||`${request.platform} · ${request.sector||'sahə seçilməyib'}`;
      const score=Number(result.score||0); $('#workspace-score').textContent=Number.isFinite(score)?String(score):'—'; $('#workspace-score-ring').style.setProperty('--score',Math.max(0,Math.min(100,score))); $('#workspace-score-kind').textContent=result.scoreKind||'Məzmun keyfiyyəti'; $('#workspace-score-label').textContent=result.scoreLabel||'Təhlil tamamlandı'; $('#workspace-confidence').textContent=result.confidenceLabel||'Etibarlılıq: ilkin';
      const metrics=$('#workspace-metrics'); metrics.replaceChildren(); const pairs=[['Diqqətçəkən giriş',result.hook],['Oxunaqlılıq',result.readability],['Çağırış / əlaqə',result.engagement]];
      pairs.forEach(([label,value])=>{if(!Number.isFinite(Number(value)))return; const row=makeElement('div','bar-row'); row.append(makeElement('span','',label)); const bar=makeElement('div','progress'),fill=document.createElement('i');fill.style.width=`${Math.max(0,Math.min(100,Number(value)))}%`;bar.append(fill);row.append(bar,makeElement('b','',`${Math.round(Number(value))}`));metrics.append(row);});
      const rec=$('#workspace-recommendations'); if(!window.SignalReview?.render(rec,result,$('#workspace-content-text'))) (result.recommendations||[]).forEach((message,i)=>{const item=makeElement('div','recommendation-item');item.append(makeElement('span','recommendation-index',String(i+1).padStart(2,'0')),dataElement('p','',message));rec.append(item);});
      $('#workspace-disclaimer').textContent=result.disclaimer||'Bu nəticə gələcək baxış və viral olma zəmanəti deyil. Hesab tarixçəsi yoxdursa, yalnız məzmun quruluşunu qiymətləndirir.'; $('#save-analysis-idea').disabled=false; $('#plan-analysis').disabled=false; window.dispatchEvent(new CustomEvent('signal:analysis',{detail:{kind:'text',result,request}})); toast(result.engine==='groq'?'Süni intellekt və məlumat təhlili tamamlandı.':'Qayda əsaslı ilkin təhlil tamamlandı.');
    } catch(error) { if(version!==workspaceVersion)return;$('#workspace-result-title').textContent='Analizi tamamlamaq olmadı'; $('#workspace-result-copy').textContent=error.message; toast(error.message); }
    finally { button.disabled=false; button.textContent='Kontenti analiz et ↗'; }
  }

  function parseCsv(text) {
    const rows=[]; let row=[], field='', quoted=false;
    for(let i=0;i<text.length;i++){const c=text[i]; if(quoted){if(c==='"'&&text[i+1]==='"'){field+='"';i++;}else if(c==='"')quoted=false;else field+=c;}else if(c==='"')quoted=true;else if(c===','){row.push(field);field='';}else if(c==='\n'){row.push(field.replace(/\r$/,''));if(row.some(x=>x.trim()))rows.push(row);row=[];field='';}else field+=c;}
    if(field.length||row.length){row.push(field.replace(/\r$/,''));if(row.some(x=>x.trim()))rows.push(row);} if(rows.length<2)throw new Error('CSV faylında başlıq və ən azı bir məlumat sətri olmalıdır.');
    const headers=rows[0].map(x=>x.trim().toLowerCase().replace(/[\s-]+/g,'_'));
    const index=(names)=>headers.findIndex(h=>names.includes(h));
    const ix={format:index(['format','type','post_type','media_type','content_type']),duration:index(['duration','duration_seconds','video_duration','duration_sec']),date:index(['date','published_at','publish_date','created_time','timestamp']),platform:index(['platform','network','social_network']),title:index(['title','caption','post','post_title','post_name']),views:index(['views','view_count','video_views','plays','impressions']),likes:index(['likes','like_count']),interactions:index(['interactions','total_interactions','engagements','total_engagements']),er:index(['er','engagement_rate','engagement_rate_percent']),comments:index(['comments','comment_count']),shares:index(['shares','share_count']),saves:index(['saves','saved','save_count'])};
    for(const key of ['date','platform','views'])if(ix[key]<0)throw new Error(`CSV-də “${key}” sütunu tapılmadı. Gözlənən sütunlar: date, platform, post, views və likes və ya interactions.`);
    if(ix.likes<0&&ix.interactions<0)throw new Error('CSV-də “likes” və ya “interactions” sütunu olmalıdır. Ümumi qarşılıqlı əlaqə göstəricisi olan CSV dəstəklənir.');
    if (quoted) throw new Error('CSV faylında bağlanmamış dırnaq var.');
    const items = [];
    let rejected = 0;
    for (const cells of rows.slice(1)) {
      const date = String(cells[ix.date] || '').trim();
      const parsedDate = new Date(date);
      const plainDate = /^\d{4}-\d{2}-\d{2}$/.test(date);
      if (!Number.isFinite(parsedDate.getTime()) || (plainDate && parsedDate.toISOString().slice(0, 10) !== date)) {
        rejected++;
        continue;
      }
      const item = { publishedAt: parsedDate.toISOString(), platform: String(cells[ix.platform] || 'Other').trim().slice(0, 40) || 'Other', title: String(cells[ix.title] || '').trim().slice(0, 300) };
      item.timeKnown = !plainDate;
      if (ix.format >= 0) item.format = String(cells[ix.format] || '').trim().slice(0,60);
      const seconds = cells[ix.duration]?.trim();
      if (seconds) {
        item.durationSeconds = Number(seconds);
        if (!Number.isFinite(item.durationSeconds) || item.durationSeconds < 0 || item.durationSeconds > 86400) { rejected++; continue; }
      }
      let valid = true;
      for (const key of ['views', 'likes', 'comments', 'shares', 'saves', 'interactions', 'er']) {
        const raw = String(cells[ix[key]] ?? '').trim();
        if (!raw) continue;
        const cleaned = raw.replace(/\s/g, '');
        const number = (key === 'er' ? cleaned.replace(/%$/, '') : cleaned).replace(/^(\d{1,3})(,\d{3})+(\.\d+)?$/, match => match.replace(/,/g, ''));
        const value = Number(number);
        if (!number || !Number.isFinite(value) || value < 0 || value > 1e12) { valid = false; break; }
        item[key === 'er' ? 'sourceEngagementRate' : key] = value;
      }
      if (!valid || item.views === undefined || (item.likes === undefined && item.interactions === undefined)) { rejected++; continue; }
      items.push(item);
    }
    if (!items.length) throw new Error('Oxuna bilən məlumat sətri tapılmadı. Tarix və rəqəm sütunlarını yoxla.');
    return { items, rejected };
  }
  async function importMetrics(file) {
    const status=$('#import-status'); if(!file)return; status.removeAttribute('data-no-translate'); if(file.size>2*1024*1024){status.textContent='Fayl 2 MB-dan böyükdür. CSV-ni kiçilt və yenidən yüklə.';return;}
    if(!/\.csv$/i.test(file.name)&&file.type!=='text/csv'){status.textContent='Yalnız .csv faylı qəbul edilir.';return;}
    status.textContent='CSV oxunur…';
    try { const parsed = parseCsv(await file.text()); const result=await api('/api/metrics/import',{method:'POST',body:JSON.stringify({items:parsed.items})}); status.setAttribute('data-no-translate', ''); status.textContent=L(`İdxal tamamlandı: ${result.imported} paylaşım. ${parsed.rejected + result.rejected} sətir ötürüldü.`, `Import complete: ${result.imported} posts. ${parsed.rejected + result.rejected} rows skipped.`, `Импорт завершён. Публикаций: ${result.imported}. Пропущено строк: ${parsed.rejected + result.rejected}.`); window.dispatchEvent(new CustomEvent('signal:scope')); toast('Statistika import edildi.'); }
    catch(error){status.textContent=error.message||'CSV import edilə bilmədi.';}
  }
  function renderReport() {
    const data = state.reportSnapshot;
    const best = data?.best;
    $('#report-posts').textContent = data ? formatNumber(data.count) : '—';
    const group = data?.platforms.length === 1 ? data.platforms[0] : null;
    const er = group?.medianEngagementRate != null ? formatPercent(group.medianEngagementRate) : '—';
    $('#report-views').textContent = group?.viewsAvailable ? formatNumber(group.views) : '—';
    $('#report-rate').textContent = er;
    $('#report-best').textContent = best ? (best.title || best.platform || '—').slice(0, 28) : '—';
    const list = $('#report-rows'), chart = $('#report-chart'), insights = $('#report-insights');
    list.replaceChildren();
    chart.replaceChildren();
    insights.replaceChildren();
    const pages = data ? Math.max(1, Math.ceil(data.count / data.pageSize)) : 1;
    $('#report-prev').disabled = !data || data.page <= 1;
    $('#report-next').disabled = !data || data.page >= pages;
    $('#report-page-status').textContent = data ? `${data.page} / ${pages}` : '';
    if (!data?.items.length) {
      const row = makeElement('tr');
      const cell = makeElement('td', '', data ? 'Seçilmiş dövr üçün məlumat yoxdur.' : '');
      cell.colSpan = 6; row.append(cell); list.append(row);
      return;
    }
    for (const item of data.items) {
      const row = makeElement('tr');
      const rate = item.engagementRate != null ? formatPercent(item.engagementRate) : '—';
      row.append(makeElement('td', '', safeDate(item.publishedAt)), dataElement('td', '', item.platform), dataElement('td', '', item.title || '—'),
        makeElement('td', '', item.views == null ? '—' : formatNumber(item.views)), makeElement('td', '', item.interactions == null ? '—' : formatNumber(item.interactions)), makeElement('td', '', rate));
      list.append(row);
    }
    if (!group) {
      insights.append(dataElement('p', '', L('Baxışları və median ER-i görmək üçün yuxarıdan bir platforma seç.', 'Select one platform above to see views and median ER.', 'Выбери одну платформу, чтобы увидеть просмотры и медиану ER.')));
      for (const g of data.platforms) insights.append(dataElement('p', '', `${g.platform} · ${g.posts} · Median ER ${g.medianEngagementRate == null ? '—' : formatPercent(g.medianEngagementRate)}`));
      return;
    }
    const buckets = data.buckets.slice(-16);
    const max = Math.max(1, ...buckets.map(item => item.views));
    const bars = makeElement('div', 'bar-chart');
    for (const item of buckets) {
      const column = makeElement('div', 'bar-chart-col'), bar = makeElement('div', 'bar-chart-bar');
      bar.style.height = `${item.views / max * 100}%`;
      bar.title = `${item.key} (UTC) · ${formatNumber(item.views)}`;
      const label = state.reportPeriod === 'year' ? item.key : item.key.slice(5);
      column.tabIndex = 0;
      column.dataset.readout = bar.title;
      column.setAttribute('aria-label',bar.title);
      column.append(bar, makeElement('small', '', label));
      bars.append(column);
    }
    chart.append(bars, dataElement('p', 'chart-footnote', L('Tarixlər UTC ilə göstərilir.', 'Dates are shown in UTC.', 'Даты указаны в UTC.')));
    insights.append(dataElement('p','',`${group.platform} · Median ER ${er} (${group.erCount}/${data.count})`));
    if (data.count < 10) insights.append(dataElement('p', 'quiet-note', L('Nəticələr kiçik nümunə səbəbindən qeyri-sabit ola bilər.', 'Results may vary with a small sample.', 'Результат может быть нестабильным при малой выборке.')));
  }
  function selectedPeriodButton(button) { setReportFilters({ period: button.dataset.period, from: '', to: '' }); }
  function csvEscape(value) { const str = String(value ?? ''); return /[",\r\n]/.test(str) ? `"${str.replace(/"/g,'""')}"` : str; }
  async function downloadReport() {
    const button = $('#download-report');
    const account = state.user?.id;
    if (!account) return;
    const query = reportQuery();
    const period = state.reportPeriod;
    query.set('export', '1');
    button.disabled = true;
    try {
      const { items } = await api(`/api/v3/metrics/snapshot?${query}`);
      if (state.user?.id !== account) return;
      if (!items.length) return toast('İxrac üçün real məlumat yoxdur.');
      const lines = ['date,platform,title,views,likes,comments,shares,saves,interactions,engagement_rate,format,duration_seconds'];
      for (const m of items) lines.push([m.timeKnown === false ? m.publishedAt.slice(0,10) : m.publishedAt,m.platform,m.title,m.views,m.likes,m.comments,m.shares,m.saves,m.interactions,m.engagementRate,m.format,m.durationSeconds].map(csvEscape).join(','));
      const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob); link.download = `signal-studio-${period}-report.csv`; link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    } catch (error) { toast(error.message); }
    finally { button.disabled = false; }
  }
  $('#report-periodic').addEventListener('toggle', event => {
    if (event.currentTarget.open && $('#view-reports').classList.contains('is-active')) void loadReport();
  });
  $('#report-prev').addEventListener('click', () => { if (state.reportSnapshot) void loadReport(state.reportSnapshot.page - 1); });
  $('#report-next').addEventListener('click', () => { if (state.reportSnapshot) void loadReport(state.reportSnapshot.page + 1); });

  async function loadTrends() {
    const status=$('#trend-message'),button=$('#refresh-trends');button.disabled=true;button.textContent='Yoxlanılır…';status.textContent='Trend mənbəyinə sorğu göndərilir…';$('#trend-source-status').textContent='Yüklənir';
    const query=$('#trend-query').value.trim(),geo=$('#trend-region').value,sector=$('#trend-sector').value;
    try { const result=await api(`/api/trends?geo=${encodeURIComponent(geo)}&q=${encodeURIComponent(query)}&sector=${encodeURIComponent(sector)}`);state.trends=result.items||[];$('#trend-source-status').textContent=result.sourceLabel||'Canlı mənbə';$('#trend-source-status').classList.toggle('status-error',!result.live);status.textContent=result.message||`${state.trends.length} nəticə alındı. Məlumat yenilənməsi: ${result.fetchedAt?new Date(result.fetchedAt).toLocaleString(L('az-AZ','en-GB','ru-RU')):'—'}.`;
      renderTrends(result);
    } catch(error){state.trends=[];$('#trend-source-status').textContent='Mənbə əlçatan deyil';status.textContent=error.message;renderTrends({items:[],live:false});}
    finally{button.disabled=false;button.textContent='Aktual trendləri yoxla ↗';}
  }
  function renderTrends(result={}) {
    const list=$('#trend-list');list.replaceChildren(); if(!state.trends.length){const empty=makeElement('div','metric-empty');empty.append(makeElement('span','trend-empty-icon','⌁'),makeElement('b','',result.live?'Bu filtr üzrə nəticə tapılmadı':'Canlı trend məlumatı hazırda yoxdur'),makeElement('p','',result.live?'Başqa açar söz və ya region seç.':'Sayt canlı məlumatı uydurmur. Şəbəkə bağlantısını yoxla və ya daha sonra yenidən cəhd et. Google Trends axtarış marağı sosial media engagement-i əvəz etmir.'));list.append(empty);return;}
    state.trends.forEach((trend,index)=>{const card=makeElement('article','trend-card');const top=makeElement('div','trend-card-top');top.append(makeElement('span','trend-rank',String(index+1).padStart(2,'0')),makeElement('span','trend-traffic',trend.traffic||trend.category||'Google Trends'));card.append(top,dataElement('h3','',trend.title),makeElement('p','',trend.description||'Trend başlığı mənbədən götürülüb; əlavə şərh üçün kontekst yoxlanmalıdır.'));const footer=makeElement('div','trend-card-footer');if(trend.url){const link=makeElement('a','text-button','Mənbəni aç ↗');link.href=trend.url;link.target='_blank';link.rel='noopener noreferrer';footer.append(link);}const save=makeElement('button','btn btn-outline btn-small','İdeya kimi saxla +');save.type='button';save.addEventListener('click',()=>saveIdea(trend.title,`Trend mənbəyi: ${trend.url||'Google Trends'}. ${trend.description||''}`,'Instagram','Trend ideyası'));footer.append(save);card.append(footer);list.append(card);});
  }

  async function analyzeVideo() {
    const file=$('#video-file').files?.[0]; const status=$('#video-analysis-status');
    if(!file){toast('Əvvəlcə MP4 və ya MOV video seç.');return;}
    if(file.size>500*1024*1024){status.textContent='Video 500 MB limitini keçir.';return;}
    if(!/\.(mp4|mov)$/i.test(file.name)){status.textContent='Yalnız MP4 və MOV faylları dəstəklənir.';return;}
    const button=$('#analyze-video');button.disabled=true;button.textContent='Hazırlanır…';status.textContent='Video analiz mühiti yoxlanılır…';
    try{
      const capability=await api('/api/video/status');
      if(!capability.aiConfigured)throw new Error('Video analizi hazırda əlçatan deyil. Bir az sonra yenidən cəhd et.');
      if(!capability.ffmpegAvailable)throw new Error('Video emalı hazırda əlçatan deyil. Bir az sonra yenidən cəhd et.');
      status.textContent=`${file.name} (${formatNumber(file.size/1024/1024)} MB) serverə göndərilir və emal edilir. Bu pəncərəni bağlama.`;
      const response=await fetch(`/api/video/analyze?filename=${encodeURIComponent(file.name)}`,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/octet-stream','X-UI-Language':window.SignalI18n?.getLanguage?.()||'az','X-Video-Platform':encodeURIComponent($('#workspace-platform').value),'X-Video-Sector':encodeURIComponent($('#workspace-sector').value.trim()),'X-Video-Audience':encodeURIComponent($('#workspace-audience').value.trim()),'X-Video-Goal':encodeURIComponent($('#workspace-goal').value)},body:file});
      const result=await response.json().catch(()=>({ok:false,message:'Server cavabını oxumaq olmadı.'}));if(!response.ok||result.ok===false)throw new Error(result.message||'Video analizi alınmadı.');
      state.lastVideoAnalysis={...result,text:`Video: ${file.name}\n${result.transcript||''}`,platform:$('#workspace-platform').value};
      $('#video-analysis-results').classList.remove('hidden');
      $('#video-result-title').textContent=result.title||'Video analizi tamamlandı';$('#video-result-copy').textContent=result.summary||`${file.name} · ${result.frameCount||0} kadr`;
      $('#video-score').textContent=String(result.score??'—');$('#video-score-ring').style.setProperty('--score',Math.max(0,Math.min(100,Number(result.score)||0)));$('#video-score-kind').textContent=result.scoreKind||'Video keyfiyyət balı';$('#video-score-label').textContent=result.scoreLabel||'Kreativ struktur qiymətləndirildi';$('#video-confidence').textContent=result.confidenceLabel||'Gələcək performans proqnozu deyil';
      const metrics=$('#video-metrics');metrics.replaceChildren();[['Diqqətçəkən giriş',result.hook],['Vizual aydınlıq',result.readability],['Montaj / temp',result.engagement],['Ekran mətni',result.onScreenText]].forEach(([label,value])=>{if(value===null||value===undefined||!Number.isFinite(Number(value)))return;const row=makeElement('div','bar-row');row.append(makeElement('span','',label));const bar=makeElement('div','progress'),fill=document.createElement('i');fill.style.width=`${Math.max(0,Math.min(100,Number(value)))}%`;bar.append(fill);row.append(bar,makeElement('b','',String(Math.round(Number(value)))));metrics.append(row);});
      const rec=$('#video-recommendations');rec.replaceChildren();(result.recommendations||[]).forEach((message,i)=>{const item=makeElement('div','recommendation-item');item.append(makeElement('span','recommendation-index',String(i+1).padStart(2,'0')),dataElement('p','',message));rec.append(item);});if(result.transcript){const transcript=makeElement('div','insight-card');transcript.append(makeElement('b','','Videodan tanınan danışıq mətni'),makeElement('p','',result.transcript));rec.append(transcript);}
      $('#video-disclaimer').textContent=result.disclaimer||'Video icmalı gələcək baxış və viral olma zəmanəti deyil.';$('#save-video-analysis-idea').disabled=false;status.textContent=`Tamamlandı: ${result.frameCount||0} kadr analiz olundu${result.audioAnalyzed?' və audio transkripsiyası alındı':''}. Yüklənmiş video emaldan sonra silindi.`;$('#video-analysis-results').scrollIntoView({behavior:'smooth',block:'start'});window.dispatchEvent(new CustomEvent('signal:analysis',{detail:{kind:'video',result,request:{fileName:file.name,platform:$('#workspace-platform').value}}}));toast('Video analizi tamamlandı.');
    }catch(error){status.textContent=error.message||'Video analizində xəta baş verdi.';toast(error.message||'Video analizində xəta baş verdi.');}
    finally{button.disabled=false;button.textContent='Videonu analiz et ↗';}
  }

  async function tailorTrends(){const button=$('#tailor-trends'),container=$('#niche-recommendations');button.disabled=true;button.textContent='Süni intellekt tövsiyə hazırlayır…';container.replaceChildren();try{const result=await api('/api/trends/recommend',{method:'POST',body:JSON.stringify({language:document.documentElement.lang,geo:$('#trend-region').value,sector:$('#trend-sector').value,audience:$('#workspace-audience')?.value.trim()||'',platform:$('#workspace-platform')?.value||'Instagram'})});const items=result.recommendations||[];if(!items.length)throw new Error('Süni intellekt konkret tövsiyə vermədi. Yenidən cəhd et.');items.forEach((idea,i)=>{const card=makeElement('article','niche-idea-card');card.append(dataElement('span','status-tag',idea.trendTitle),dataElement('h3','',idea.contentAngle));if(idea.fitRationale)card.append(dataElement('p','',idea.fitRationale));if(idea.hook)card.append(dataElement('p','niche-hook',idea.hook));if(idea.cta)card.append(dataElement('p','',idea.cta));const foot=makeElement('footer');foot.append(makeElement('span','quiet-note',`Format: ${idea.format||'Paylaşım'}`));const save=makeElement('button','btn btn-outline btn-small','Kitabxanaya saxla +');save.type='button';save.addEventListener('click',()=>saveIdea(idea.contentAngle||idea.trendTitle,`Trend başlığı: ${idea.trendTitle||''}\nHook: ${idea.hook||''}\nCTA: ${idea.cta||''}\nSəbəb: ${idea.fitRationale||''}`,$('#workspace-platform')?.value||'Instagram',idea.format||'Trend ideyası'));foot.append(save);card.append(foot);container.append(card);});container.scrollIntoView({behavior:'smooth',block:'nearest'});}
    catch(error){container.append(makeElement('div','status-message',error.message));}finally{button.disabled=false;button.textContent='Trendləri nişimə uyğunlaşdır (AI) ✳';}}

  async function fillBusinessProfile(profile){if(!profile)return;$('#business-name').value=profile.businessName||'';$('#business-type').value=profile.businessType||state.user.profileType||'company';$('#business-sector').value=profile.sector||'';$('#business-bio').value=profile.bio||'';$('#business-public').checked=Boolean(profile.isPublic);}
  async function saveBusinessProfile(event){event.preventDefault();const payload={businessName:$('#business-name').value.trim(),businessType:$('#business-type').value,sector:$('#business-sector').value.trim(),bio:$('#business-bio').value.trim(),isPublic:$('#business-public').checked};try{const result=await api('/api/business-profile',{method:'POST',body:JSON.stringify(payload)});state.businessProfile=result.profile;$('#business-profile-status').textContent='Profil saxlanıldı.';toast('Əməkdaşlıq profilin yeniləndi.');if(payload.isPublic)void loadPartners();}catch(error){$('#business-profile-status').textContent=error.message;}}
  async function loadPartners(){const target=$('#partner-directory');if(!target)return;target.replaceChildren(makeElement('p','quiet-note','Əməkdaşlıq profilləri yüklənir…'));try{const result=await api('/api/partners');target.replaceChildren();if(!result.items?.length){const empty=makeElement('div','metric-empty');empty.append(makeElement('span','','♧'),makeElement('b','','Hazırda açıq profil yoxdur'),makeElement('p','','Öz profilini açıq et; digər istifadəçilər razılıq verdikdə burada görünəcəklər.'));target.append(empty);return;}result.items.forEach(person=>{const card=makeElement('article','partner-card');const avatar=makeElement('span','partner-avatar',firstInitial(person.businessName||person.name));const main=makeElement('div','partner-card-main');main.append(dataElement('b','',person.businessName||person.name),makeElement('span','',`${profileLabels[person.businessType]||profileLabels[person.profileType]||'İştirakçı'} · ${person.sector||'Sahə qeyd edilməyib'}`),makeElement('p','',person.bio||'Əməkdaşlıq üçün açıq profil.'));const right=makeElement('div','partner-card-action');right.append(makeElement('span','status-tag','Pulsuz icma'));card.append(avatar,main,right);target.append(card);});}catch(error){target.replaceChildren(makeElement('p','quiet-note',error.message));}}
  async function loadRewards(){if(!state.user)return;try{const result=await api('/api/rewards');state.rewards=result;$('#reward-points').innerHTML=`${formatNumber(result.points||0)} <small>bal</small>`;$('#reward-tier').textContent=(result.points||0)>=500?'İcma üzvü':(result.points||0)>=100?'Aktiv dəvətçi':'Başlanğıc';$('#reward-clicks').textContent=formatNumber(result.clicks||0);$('#reward-accepted').textContent=formatNumber(result.accepted||0);$('#reward-earned').textContent=formatNumber(result.earned||0);const url=new URL(location.origin+location.pathname);url.searchParams.set('ref',result.referralCode||'');$('#referral-link').value=url.toString();const history=$('#reward-history');history.replaceChildren();if(!(result.recent||[]).length)history.append(makeElement('p','','Hələ tamamlanmış dəvət yoxdur. Linkini komanda və partnyorlarla paylaş.'));else result.recent.forEach(entry=>{const row=makeElement('div','insight-card');row.append((entry.name?dataElement('b','',entry.name):makeElement('b','','Təsdiqlənmiş dəvət')),makeElement('p','',`${safeDate(entry.verifiedAt)} · +${entry.points||100} bal`));history.append(row);});}catch(error){toast(error.message);}}
  const SCRAPE_PLATFORM_COPY = {
    instagram: { label: 'Instagram istifadəçi adı və ya profil linki', placeholder: '@istifadəçi və ya https://www.instagram.com/istifadəçi/', help: 'Açıq Reels məlumatları. Qapalı hesabların şəxsi statistikası əlçatan deyil.' },
    facebook: { label: 'Facebook səhifəsinin istifadəçi adı və ya linki', placeholder: '@nasa və ya https://www.facebook.com/nasa/', help: 'Yalnız açıq Facebook Pages. Şəxsi profilə və bağlı qruplara giriş deyil.' },
    tiktok: { label: 'TikTok istifadəçi adı və ya profil keçidi', placeholder: '@istifadəçi və ya https://www.tiktok.com/@istifadəçi', help: 'Açıq video paylaşımları. Qapalı hesab məlumatları və şəxsi təhlil deyil.' },
    youtube: { label: 'YouTube kanal adı, @handle və ya URL', placeholder: '@nasa və ya https://www.youtube.com/@nasa', help: 'Kanalın public Shorts məlumatları: title, views, likes, comments və tarix.' },
    linkedin: { label: 'LinkedIn istifadəçi adı və ya profil linki', placeholder: '@username və ya https://www.linkedin.com/in/username/', help: 'Yalnız son açıq paylaşımlar; şəxsi impressions və auditoriya statistikası əlçatan deyil.' }
  };
  function updateScrapePlatformCopy() {
    const platform = $('#scrape-platform')?.value || 'instagram'; const copy = SCRAPE_PLATFORM_COPY[platform];
    if (!copy) return;
    $('#scrape-target-label').textContent = copy.label;
    $('#scrape-target').placeholder = copy.placeholder;
    $('#scrape-target-help').textContent = copy.help;
  }
  async function loadApifyStatus() {
    const pill = $('#apify-status-pill'); const status = $('#scrape-status');
    if (!pill) return;
    try {
      const config = await api('/api/config'); state.config = { ...state.config, ...config };
      const configured = Boolean(config.apifyConfigured);
      pill.textContent = configured ? 'Bağlantı aktivdir' : 'Mənbə əlçatan deyil';
      pill.classList.toggle('status-connected', configured); pill.classList.toggle('status-disconnected', !configured);
      ['instagram','facebook','tiktok','youtube','linkedin'].forEach(platform => {
        const node = $(`#connector-status-${platform}`); if (node) node.textContent = platform === 'instagram' ? 'Reels' : platform === 'facebook' ? 'Səhifələr' : platform === 'tiktok' ? 'Videolar' : platform === 'youtube' ? 'Shorts' : 'Axtarış';
      });
      if (status && !status.dataset.hasResults) status.textContent = configured ? 'Sorğuya başlamağa hazırsan.' : 'Məlumat mənbəyi hazırda əlçatan deyil.';
      loadSettingsIntegrations();
    } catch (error) { pill.textContent = 'Bağlantı yoxlanmadı'; if (status) status.textContent = error.message; }
  }
  function fmtDuration(seconds) {
    const value = Number(seconds); if (!Number.isFinite(value) || value <= 0) return '';
    return `${Math.floor(value / 60)}:${String(Math.round(value % 60)).padStart(2, '0')}`;
  }
  function isTrustedMediaUrl(value) {
    try { const u = new URL(value); return u.protocol === 'https:' && /(^|\.)(cdninstagram\.com|fbcdn\.net|instagram\.com|facebook\.com|ytimg\.com|youtube\.com|licdn\.com|linkedin\.com|tiktokcdn\.com|tiktok\.com|googleusercontent\.com)$/i.test(u.hostname); }
    catch { return false; }
  }
  function renderScrapeResults(items) {
    const root = $('#scrape-results'); if (!root) return; root.replaceChildren();
    const list = Array.isArray(items) ? items : [];
    if (!list.length) {
      const empty = makeElement('div', 'metric-empty'); empty.append(makeElement('span', '', '◎'), makeElement('b', '', 'Mənbə nəticə qaytarmadı'), makeElement('p', '', 'Profilin public olduğuna, URL/açar sözün düzgünlüyünə və Apify Actor girişinin işlədiyinə əmin ol.')); root.append(empty); return;
    }
    list.forEach((item, index) => {
      const detail = item.details || {}; const card = makeElement('article', 'scrape-result-card');
      const head = makeElement('div', 'scrape-result-head');
      const identity = makeElement('div', 'scrape-result-identity');
      identity.append(makeElement('span', 'scrape-result-index', String(index + 1).padStart(2, '0')));
      const titles = makeElement('div'); titles.append(item.title ? dataElement('h3', '', item.title) : makeElement('h3', '', `${item.platform || 'Sosial şəbəkə'} paylaşımı`));
      const author = detail.author ? `@${detail.author.replace(/^@/, '')}` : (item.platform || 'Public post');
      titles.append(makeElement('small', '', `${author} · ${safeDate(item.publishedAt)}`)); identity.append(titles); head.append(identity);
      if (detail.url) { const link = makeElement('a', 'text-button', 'Mənbəni aç ↗'); link.href = detail.url; link.target = '_blank'; link.rel = 'noopener noreferrer'; head.append(link); }
      card.append(head);
      if (detail.thumbnailUrl && isTrustedMediaUrl(detail.thumbnailUrl)) { const image = makeElement('img', 'scrape-result-thumb'); image.src = detail.thumbnailUrl; image.alt = `${item.platform || 'Sosial platforma'} kontentinin miniatürü`; image.loading = 'lazy'; image.referrerPolicy = 'no-referrer'; image.addEventListener('error', () => image.remove(), { once: true }); card.append(image); }
      const caption = (detail.caption || item.title || '').trim(); if (caption) card.append(makeElement('p', 'scrape-result-caption', caption.length > 520 ? `${caption.slice(0, 520)}…` : caption));
      const statGrid = makeElement('div', 'scrape-stat-grid');
      [['◉', 'Baxış', item.metricAvailability?.views === false ? null : item.views], ['♥', 'Bəyənmə', item.metricAvailability?.likes === false ? null : item.likes], ['↳', 'Şərh', item.metricAvailability?.comments === false ? null : item.comments], ['⟳', 'Paylaşım', item.metricAvailability?.shares === false ? null : item.shares]].forEach(([glyph, label, value]) => {
        const stat = makeElement('div', 'scrape-stat'); stat.append(makeElement('span', '', glyph), makeElement('small', '', label), makeElement('b', '', value === null || value === undefined ? '—' : formatNumber(value))); statGrid.append(stat);
      }); card.append(statGrid);
      const metadata = makeElement('div', 'scrape-result-meta');
      if (detail.durationSeconds) metadata.append(makeElement('span', 'scrape-meta-chip', `▶ ${fmtDuration(detail.durationSeconds)}`));
      (detail.hashtags || []).slice(0, 8).forEach(tag => metadata.append(makeElement('span', 'scrape-meta-chip', `#${tag}`)));
      if (detail.type) metadata.append(makeElement('span', 'scrape-meta-chip', detail.type));
      if (metadata.childNodes.length) card.append(metadata);
      if (detail.transcript) { const transcript = makeElement('details', 'scrape-transcript'); transcript.append(makeElement('summary', '', 'Transkriptə bax')); transcript.append(makeElement('p', '', detail.transcript.slice(0, 5000))); card.append(transcript); }
      if (item.sourceData && typeof item.sourceData === 'object') {
        const raw = makeElement('details', 'scrape-source-data'); raw.append(makeElement('summary', '', 'Actor-dan gələn əlavə məlumatlara bax'));
        const pre = makeElement('pre', 'scrape-source-json', JSON.stringify(item.sourceData, null, 2).slice(0, 18000)); raw.append(pre);
        raw.append(makeElement('small', 'scrape-source-note', 'Mənbə JSON-u ölçüyə nəzarət üçün dərinlik, element və mətn limitləri ilə saxlanılır. Tam normallaşdırılmış nəticəni JSON kimi endir.')); card.append(raw);
      }
      if (item.source) card.append(makeElement('small', 'scrape-source-note', `Mənbə: ${item.source} · açıq kontent`));
      root.append(card);
    });
  }
  function renderScrapeKpis(items) {
    const root = $('#scrape-kpis'); if (!root) return; root.replaceChildren(); const list = Array.isArray(items) ? items : [];
    const sum = metric => { const rows = list.filter(r => r.metricAvailability?.[metric] !== false && r[metric] != null); return rows.length ? formatNumber(rows.reduce((n,r)=>n+Number(r[metric]||0),0)) : '—'; };
    const values = [['Alınan nəticələr', formatNumber(list.length)], ['Ümumi baxış', sum('views')], ['Bəyənmə', sum('likes')], ['Şərh', sum('comments')]];
    values.forEach(([label, value]) => { const card = makeElement('article', 'scrape-kpi-card'); card.append(makeElement('small', '', label), makeElement('strong', '', value)); root.append(card); });
  }
  async function runPublicScrape(event) {
    event.preventDefault();
    if (!state.user) { openAuth('login'); return; }
    if (!$('#scrape-cost-consent').checked) { $('#scrape-status').textContent = 'Davam etmək üçün açıq profil məlumatlarının təhlilinə razılıq ver.'; return; }
    const button = $('#run-scrape'); const status = $('#scrape-status'); const platform = $('#scrape-platform').value;
    const target = $('#scrape-target').value.trim(); if (!target) { status.textContent = 'Profil/kanal və ya axtarış sözünü daxil et.'; return; }
    button.disabled = true; button.textContent = 'Məlumatlar gətirilir…'; status.dataset.hasResults = ''; profileRecRun++; $('#profile-next').hidden = true;
    status.textContent = 'Açıq paylaşımlar yoxlanılır. Mənbədən asılı olaraq bir qədər vaxt ala bilər.';
    try {
      if (state.config.apifyConfigured === false) await loadApifyStatus();
      const result = await api('/api/integrations/scrape', { method: 'POST', body: JSON.stringify({ platform, target, limit: Number($('#scrape-limit').value), includeTranscript: $('#scrape-include-transcript').checked }) });
      state.scrapeItems = result.items || []; state.scrapeTarget = target; state.scrapePlatform = platform; status.dataset.hasResults = '1';
      status.textContent = `${result.resultCount || 0} kontent alındı · ${result.imported || 0} yeni metrik hesabat bazasına əlavə olundu · ${result.duplicates || 0} təkrar buraxıldı. Mənbə: ${result.sourceLabel || 'Apify'} · ${safeDate(result.fetchedAt)}. ${result.rawDataDisclaimer || ''}`;
      renderScrapeResults(state.scrapeItems); renderScrapeKpis(state.scrapeItems);
      ['export-scrape-json','export-scrape-csv','scrape-to-reports'].forEach(id => { const b = $(`#${id}`); if (b) b.disabled = !state.scrapeItems.length; });
      window.dispatchEvent(new CustomEvent('signal:scope'));
      if (result.sourceKey) { await window.SignalV3?.refreshPublicProfiles?.(result.sourceKey); await showProfileRecommendation(result.sourceKey); }
      toast(`${state.scrapeItems.length} nəticə gətirildi.`);
    } catch (error) { status.textContent = error.message || 'Apify sorğusu alınmadı.'; status.dataset.hasResults = ''; toast(error.message || 'Apify sorğusu alınmadı.'); }
    finally { button.disabled = false; button.innerHTML = 'Profili analiz et <span>↗</span>'; }
  }
  let profileRecRun = 0;
  async function showProfileRecommendation(source, refresh = false) {
    const run = ++profileRecRun; const root = $('#profile-next'); if (!source?.startsWith('public:') || !root) return;
    root.hidden = false; root.replaceChildren(makeElement('h2','','Mimo · Növbəti kontentin'), makeElement('p','quiet-note','Profilin paylaşımları analiz olunur…'));
    try {
      const current = await api(`/api/v3/recommendations/next?source=${encodeURIComponent(source)}&language=${window.SignalI18n?.getLanguage?.()||'az'}`);
      if (run !== profileRecRun) return;
      if (current.dataStatus !== 'ok') { root.replaceChildren(makeElement('h2','','Mimo · Növbəti kontentin'),makeElement('p','','Fərdi tövsiyə üçün ən azı 3 açıq paylaşım lazımdır. Daha çox kontent gətir.')); return; }
      const result = current.fresh && !refresh ? current : await api('/api/v3/recommendations/next',{method:'POST',body:JSON.stringify({source,refresh,language:window.SignalI18n?.getLanguage?.()||'az'})});
      if (run !== profileRecRun) return;
      const rec = result.recommendation; const c = rec.content;
      root.replaceChildren(makeElement('h2','','Mimo · Növbəti kontentin'), makeElement('small','quiet-note',`${source.replace(/^public:/,'')} · ${rec.basis?.sampleSize||0} kontent · ${rec.source === 'template' ? 'Statistik şablon (AI əlçatan deyil)' : 'AI tövsiyəsi'}`),dataElement('h3','',c.topic),dataElement('p','',c.hook));
      [['Format',c.format],['Sınaq üçün vaxt',c.postingTime],['Caption',c.caption],['Vizual ideya',c.visualConcept],['Hashtag',(c.hashtags||[]).join(' ')],['Niyə bu ideya?',c.reason]].forEach(([title,value])=>{if(value){const item=makeElement('div','profile-tip-field');item.append(makeElement('b','',title),dataElement('p','',value));root.append(item);}});
      const actions=makeElement('div','profile-tip-actions');
      const studio=makeElement('button','btn btn-primary','Kontent Studio-da aç');studio.type='button';studio.onclick=()=>window.SignalV4?.toStudio(rec);
      const again=makeElement('button','btn btn-outline','Başqa tövsiyə');again.type='button';again.onclick=()=>showProfileRecommendation(source,true);
      actions.append(studio,again);root.append(actions);
    } catch(e){if(run!==profileRecRun)return; root.replaceChildren(makeElement('h2','','Mimo · Növbəti kontentin'),makeElement('p','quiet-note',e.message));const retry=makeElement('button','btn btn-outline','Yenidən cəhd et');retry.type='button';retry.onclick=()=>showProfileRecommendation(source);root.append(retry);}
  }
  window.SignalProfileRecommendation = showProfileRecommendation;
  function downloadScrapeJson() {
    if (!state.scrapeItems.length) return toast('Əvvəlcə Apify nəticəsi gətir.');
    const blob = new Blob([JSON.stringify({ fetchedAt: new Date().toISOString(), platform: state.scrapePlatform, target: state.scrapeTarget, items: state.scrapeItems }, null, 2)], { type: 'application/json;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `signal-studio-${state.scrapePlatform}-data.json`; a.click(); URL.revokeObjectURL(a.href);
  }
  function downloadScrapeCsv() {
    if (!state.scrapeItems.length) return toast('Əvvəlcə Apify nəticəsi gətir.');
    const headers = ['published_at','platform','author','title','url','views','likes','comments','shares','duration_seconds','hashtags','caption','transcript'];
    const lines = [headers.join(',')];
    state.scrapeItems.forEach(item => { const d = item.details || {}; const vals = [item.publishedAt, item.platform, d.author, item.title, d.url, item.views, item.likes, item.comments, item.shares, d.durationSeconds, (d.hashtags || []).join(' '), d.caption, d.transcript]; lines.push(vals.map(csvEscape).join(',')); });
    const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `signal-studio-${state.scrapePlatform}-data.csv`; a.click(); URL.revokeObjectURL(a.href);
  }
  async function loadSettingsIntegrations(){const list=$('#integration-status-list');if(!list)return;list.replaceChildren();const items=[['Süni intellekt təhlili',state.config.groqConfigured?'Aktiv':'Hazırda əlçatan deyil'],['Video analizi',state.config.groqConfigured?'Süni intellektlə video təhlili':'Video emalı'],['Məzmun mənbələri',state.config.apifyConfigured?'Bağlantı aktivdir':'Bağlantı aktiv deyil'],['Trend axtarışı','Sorğu zamanı yoxlanılır'],['Paylaşım tarixçəsi',`${state.metricOverview?.count ?? '—'} göstərici sətri`]];items.forEach(([title,detail])=>{const row=makeElement('div','integration-row');row.append(makeElement('span','',title),makeElement('small','',detail));list.append(row);});}

  const CHAT_LIMITS = { free: 10, go: 100, pro: 400 };
  function updateBillingIdentity() {
    const plan = String(state.user?.plan || 'free').toLowerCase();
    const names = { free: 'Pulsuz plan', go: 'Go planı', pro: 'Pro planı' };
    const label = $('#billing-current-plan'); if (label) label.textContent = names[plan] || names.free;
    updateFeatureGates();
    $$('.billing-plan-card').forEach(card => {
      const active = card.dataset.planCard === plan;
      card.classList.toggle('is-current', active);
      const button = card.querySelector('[data-plan-action]');
      if (button && active) { button.textContent = 'Cari plan'; button.disabled = true; }
      else if (button) {button.disabled = false; button.textContent = card.dataset.planCard === 'free' ? 'Pulsuz plana keç ↗' : card.dataset.planCard === 'go' ? 'Go planına keç ↗' : 'Pro planına keç ↗';}
    });
  }
  async function loadBilling() {
    const status = $('#billing-status');
    try {
      const result = await api('/api/billing/status'); state.billing = result;
      state.user = { ...state.user, plan: result.plan || 'free' }; updateBillingIdentity();
      if (status) status.textContent = result.stripeConfigured ? '' : 'Ödəniş konfiqurasiyası tamamlanmayıb.';
    } catch (error) { if (status) status.textContent = error.message; }
  }
  async function startCheckout(plan) {
    if (!['go','pro'].includes(plan)) return;
    const status = $('#billing-status'); const buttons = $$('[data-plan-action]'); buttons.forEach(b => b.disabled = true);
    if (status) status.textContent = 'Təhlükəsiz ödəniş səhifəsi açılır…';
    try {
      const result = await api('/api/billing/checkout', { method: 'POST', body: JSON.stringify({ plan }) });
      if (!result.url || !/^https:\/\//i.test(result.url)) throw new Error('Ödəniş səhifəsi yaradıla bilmədi.');
      location.assign(result.url);
    } catch (error) { if (status) status.textContent = error.message || 'Ödəniş başlatmaq mümkün olmadı.'; buttons.forEach(b => b.disabled = false); updateBillingIdentity(); }
  }
  async function manageBilling() {
    const status = $('#billing-status'); const button = $('#manage-billing'); if (button) button.disabled = true;
    try { const result = await api('/api/billing/portal', { method: 'POST', body: '{}' }); if (!result.url || !/^https:\/\//i.test(result.url)) throw new Error('Ödəniş səhifəsi açıla bilmədi.'); location.assign(result.url); }
    catch (error) { if (status) status.textContent = error.message || 'Abunəliyi idarə etmək mümkün olmadı.'; if (button) button.disabled = false; }
  }
  function escapeHtmlLite(value) { return String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]); }
  // Minimal, safe Markdown: input is HTML-escaped first, then a few patterns are formatted.
  function renderMarkdownLite(text) {
    const lines = escapeHtmlLite(text).split(/\r?\n/); let html = ''; let list = '';
    const inline = s => s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/`([^`]+)`/g, '<code>$1</code>');
    const close = () => { if (list) { html += `</${list}>`; list = ''; } };
    for (const raw of lines) {
      const line = raw.trim();
      if (!line) { close(); continue; }
      const h = line.match(/^#{1,4}\s+(.*)$/); const ul = line.match(/^[-*•]\s+(.*)$/); const ol = line.match(/^\d+[.)]\s+(.*)$/);
      if (h) { close(); html += `<h4>${inline(h[1])}</h4>`; }
      else if (ul) { if (list !== 'ul') { close(); html += '<ul>'; list = 'ul'; } html += `<li>${inline(ul[1])}</li>`; }
      else if (ol) { if (list !== 'ol') { close(); html += '<ol>'; list = 'ol'; } html += `<li>${inline(ol[1])}</li>`; }
      else { close(); html += `<p>${inline(line)}</p>`; }
    }
    close(); return html;
  }
  function appendChatMessage(role, text, list = $('#assistant-messages'), ui = false) {
    if (!list) return;
    const isUser = role === 'user';
    const buddy = getBuddyProfile();
    const article = makeElement('article', `assistant-message ${isUser ? 'assistant-message-user' : 'assistant-message-ai'}`);
    const avatarNode = makeElement('span', 'assistant-message-avatar', isUser ? firstInitial(state.user?.name) : '');
    if (!isUser) { avatarNode.innerHTML = buddyAvatarSvg(buddy.avatar); avatarNode.classList.add('has-custom-avatar'); }
    article.append(avatarNode);
    const content = makeElement('div');
    const label = dataElement('b', '', isUser ? (state.user?.name || 'Sən') : buddy.name);
    if (!isUser) label.dataset.buddyName = '';
    content.append(label);
    if (ui) content.append(makeElement('p', '', text));
    else if (!isUser && text.length > 40) { const box = dataElement('div', 'assistant-rich'); box.innerHTML = renderMarkdownLite(text); content.append(box); }
    else content.append(dataElement('p', '', text));
    article.append(content); list.append(article); list.scrollTop = list.scrollHeight; return article;
  }
  async function sendAssistantMessage(message, surface = 'page') {
    const clean = String(message || '').trim(); if (!clean) return;
    if (!state.user) { openAuth('login'); return; }
    // One Mimo surface: the floating panel and the expanded view share #mimo-core.
    const list = $('#assistant-messages'), send = $('#assistant-send'), input = $('#assistant-input');
    $('#mimo-core')?.classList.add('has-messages');
    appendChatMessage('user', clean, list); state.chatHistory.push({ role: 'user', content: clean });
    send.disabled = true; input.disabled = true; send.setAttribute('aria-busy', 'true');
    const pending = appendChatMessage('assistant', 'Cavab hazırlanır…', list, true); pending?.classList.add('is-pending');
    try {
      const requestId = (window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`);
      const payload = JSON.stringify({ useHistory: state.mimoUseHistory !== false, message: clean, conversationId: state.mimoConversationId || undefined, contextId: state.mimoContextId || undefined, requestId, language: window.SignalI18n?.getLanguage?.() || 'az' });
      // 4.0: Mimo first checks whether the message is an agent task (plan, report,
      // top/weak posts, script…). Tools that change data come back as a preview to confirm.
      let agent = null;
      try { agent = await api('/api/v3/mimo/agent', { method: 'POST', body: payload }); }
      catch (error) { if (error.status && error.status !== 404) throw error; agent = null; }
      if (!pending.isConnected) return;
      if (agent?.kind === 'tool') {
        window.signalMeasure?.('mimo_use');
        state.mimoConversationId = agent.conversationId || state.mimoConversationId;
        pending?.remove(); const node = appendChatMessage('assistant', agent.reply, list); state.chatHistory.push({ role: 'assistant', content: agent.reply });
        if(node) window.SignalReview?.vote(node.querySelector('div')||node,'mimo');
        if (node && agent.source) node.querySelector('div')?.append(makeElement('small', 'assistant-source', `Mənbə: ${agent.source.label}${agent.source.range ? ` · ${String(agent.source.range.from).slice(0, 10)} → ${String(agent.source.range.to).slice(0, 10)}` : ''}`));
        if (node && agent.proposal) window.SignalMimo?.renderProposal?.(node, agent.proposal);
        return;
      }
      let result;
      // A network failure is retried once with the same requestId; the server de-duplicates it so no extra credit is used.
      try { result = await api('/api/v3/mimo/chat', { method: 'POST', body: payload }); }
      catch (error) { if (error.status) throw error; result = await api('/api/v3/mimo/chat', { method: 'POST', body: payload }); }
      window.signalMeasure?.("mimo_use");
      if (!pending.isConnected) return;
      state.mimoConversationId = result.conversationId || state.mimoConversationId;
      const answer = String(result.reply || '').trim() || 'Bu suala cavab hazırlamaq mümkün olmadı.';
      pending?.remove(); const answerNode = appendChatMessage('assistant', answer, list); state.chatHistory.push({ role: 'assistant', content: answer });
      if(answerNode) window.SignalReview?.vote(answerNode.querySelector('div')||answerNode,'mimo');
      if (result.sources?.context && answerNode) { const src = makeElement('small', 'assistant-source', `Mənbə: ${result.sources.context.label}`); answerNode.querySelector('div')?.append(src); }
      if (state.chatHistory.length > 16) state.chatHistory = state.chatHistory.slice(-16);
      const usage = $('#assistant-usage'); if (usage) usage.textContent = `Bu gün: ${result.used || 0} / ${result.limit || CHAT_LIMITS[state.user?.plan || 'free']}`;
    } catch (error) { if (!pending.isConnected) return; pending?.remove(); appendChatMessage('assistant', error.message || 'Süni intellekt cavab verə bilmədi. Bir daha cəhd et.', list, true); }
    finally { send.disabled = false; input.disabled = false; send.removeAttribute('aria-busy'); input.focus(); }
  }
  function mountFloatingAssistant() {
    if ($('#signal-chat-widget')) return;
    const widget = document.createElement('div'); widget.id = 'signal-chat-widget'; widget.className = 'mimo-widget';
    widget.innerHTML = `
      <button type="button" class="mimo-launcher" id="signal-chat-launcher" aria-label="Mimo-nu aç" aria-expanded="false" aria-controls="signal-chat-panel">
        <span class="mimo-launcher-avatar" aria-hidden="true" data-buddy-avatar-display>⭐</span><span class="mimo-launcher-copy"><b data-buddy-name>Mimo</b></span>
      </button>
      <section class="mimo-panel hidden" id="signal-chat-panel" role="dialog" aria-modal="false" aria-label="Mimo AI"></section>`;
    document.body.append(widget);
    // Keep the dialog outside the header. Move just its trigger so it never covers mobile forms.
    const compact = matchMedia('(max-width: 760px)');
    const trigger = widget.querySelector('#signal-chat-launcher');
    const accountMenu = document.querySelector('.topbar-user .account-menu');
    function placeAssistantTrigger() {
      if (compact.matches && accountMenu) accountMenu.before(trigger);
      else widget.prepend(trigger);
    }
    compact.addEventListener('change', placeAssistantTrigger);
    placeAssistantTrigger();
    syncBuddyUI();
    // Open/close/minimize/expand behaviour lives in v3-mimo.js (window.SignalMimo).
    $('#signal-chat-launcher').addEventListener('click', () => { if (window.SignalMimo) window.SignalMimo.toggle(); });
  }
  // Integration surface for Signal Studio 3.0 modules (public/assets/v3.js).
  window.SignalApp = { enter, api, showView, setReportFilters, state, toast, saveIdea, renderStudioResult, reloadCalendar: () => loadCalendar(), sendAssistantMessage, appendChatMessage, makeElement, formatNumber, formatPercent, safeDate, renderMarkdownLite, escapeHtml: escapeHtmlLite, getBuddyProfile, buddyAvatarSvg, profileLabels };
  mountFloatingAssistant();
  bindBuddySettings();
  syncBuddyUI();
  $('#assistant-form').addEventListener('submit', event => { event.preventDefault(); const input = $('#assistant-input'); const message = input.value.trim(); if (!message) return; input.value = ''; input.style.height = ''; void sendAssistantMessage(message); });
  // Enter sends, Shift+Enter adds a line (desktop); the textarea grows with content.
  $('#assistant-input').addEventListener('keydown', event => { if (event.key === 'Enter' && !event.shiftKey && !event.isComposing && window.matchMedia('(pointer: fine)').matches) { event.preventDefault(); $('#assistant-form').requestSubmit(); } });
  $('#assistant-input').addEventListener('input', event => { const el = event.target; el.style.height = 'auto'; el.style.height = `${Math.min(el.scrollHeight, 160)}px`; });
  $$('[data-chat-prompt]').forEach(button => button.addEventListener('click', () => { void sendAssistantMessage(window.SignalI18n?.t(button.dataset.chatPrompt) || button.dataset.chatPrompt || ''); }));
  $$('[data-plan-action]').forEach(button => button.addEventListener('click', () => { if (button.dataset.planAction === 'free') { void manageBilling(); return; } void startCheckout(button.dataset.planAction); }));
  $('#manage-billing').addEventListener('click', manageBilling);

  authForm.addEventListener('submit',submitAuth);$('#auth-close').addEventListener('click',closeAuth);$('#auth-switch').addEventListener('click',()=>openAuth(state.authMode==='register'?'login':'register'));
  $('#password-toggle').addEventListener('click',()=>{const input=$('#auth-password'),showing=input.type==='text';input.type=showing?'password':'text';$('#password-toggle').textContent=showing?'Göstər':'Gizlət';});
  $('#auth-modal').addEventListener('click',event=>{if(event.target===authModal)closeAuth();});document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!authModal.classList.contains('hidden'))closeAuth();});$$('[data-auth]').forEach(button=>button.addEventListener('click',()=>openAuth(button.dataset.auth)));
  $('#analyzer-form').addEventListener('submit',onAnalyze);$('#content-text').addEventListener('input',()=>$('#char-count').textContent=`${$('#content-text').value.length} / 1200`);$('#char-count').textContent=`${$('#content-text').value.length} / 1200`;
  $('#platform-choices').addEventListener('click',event=>{const button=event.target.closest('[data-platform]');if(!button)return;state.platform=button.dataset.platform;$$('#platform-choices .choice').forEach(choice=>{const selected=choice===button;choice.classList.toggle('is-selected',selected);choice.setAttribute('aria-pressed',String(selected));});});
  $$('.side-link').forEach(button=>button.addEventListener('click',()=>{showView(button.dataset.view);const target=button.dataset.scrollTarget;if(target)setTimeout(()=>$(target)?.scrollIntoView({behavior:'smooth',block:'center'}),90);}));$$('[data-view]').forEach(button=>button.addEventListener('click',()=>{if(!button.classList.contains('side-link')){showView(button.dataset.view);const target=button.dataset.scrollTarget;if(target)setTimeout(()=>$(target)?.scrollIntoView({behavior:'smooth',block:'center'}),90);}}));
  $('#workspace-analyzer').addEventListener('submit',runWorkspaceAnalysis);$('#workspace-content-text').addEventListener('input',()=>$('#workspace-char-count').textContent=`${$('#workspace-content-text').value.length} / 6000`);
  $('#save-analysis-idea').addEventListener('click',async()=>{if(!state.lastAnalysis)return;const item=state.lastAnalysis;const title=(item.text||'Yeni məzmun ideyası').split(/[.!?\n]/)[0].slice(0,280)||'Yeni məzmun ideyası';const saved=await saveIdea(title,item.text,item.platform,'Analiz edilmiş kontent');if(saved)$('#save-analysis-idea').disabled=true;});
  $('#plan-analysis').addEventListener('click', () => {
    const item = state.lastAnalysis;
    if (!item || !window.SignalV3?.openPlanDialog) return;
    const title = (item.text || 'Kontent').split(/[.!?\n]/)[0].slice(0, 120) || 'Kontent';
    window.SignalV3.openPlanDialog({ title, caption: item.text || '', platform: item.platform || 'Instagram', format: 'Post' });
  });
  $('#save-video-analysis-idea').addEventListener('click',async()=>{if(!state.lastVideoAnalysis)return;const item=state.lastVideoAnalysis;const title=(item.title||'Video təhlili').slice(0,280);const body=[item.summary||'',...(item.recommendations||[]).map((x,i)=>`${i+1}. ${x}`),item.transcript?`Transkript: ${item.transcript}`:''].filter(Boolean).join('\n');const saved=await saveIdea(title,body,item.platform||'Instagram','Video təhlili');if(saved)$('#save-video-analysis-idea').disabled=true;});
  $('#library-search').addEventListener('input',renderLibrary);$('#new-idea-button').addEventListener('click',async()=>{const title=window.prompt(window.SignalI18n?.t('Yeni məzmun ideyasının adını yaz:') || 'Yeni məzmun ideyasının adını yaz:');if(title?.trim())await saveIdea(title.trim());});$('#library-rows').addEventListener('click',event=>{const del=event.target.closest('[data-delete-idea]');if(del)return deleteIdea(del.dataset.deleteIdea);const use=event.target.closest('[data-edit-idea]');if(use)useIdea(use.dataset.editIdea);});$('#recent-ideas').addEventListener('click',event=>{const use=event.target.closest('[data-edit-idea]');if(use)useIdea(use.dataset.editIdea);});
  $('#use-studio-example').onclick=()=>{
    const input=$('#studio-brief');
    const text=$('#studio-examples').value;
    if (!text) return;
    const next=[input.value.trim(),text].filter(Boolean).join('\n\n');
    if(next.length>input.maxLength) return toast(L('Mətn çox uzundur.','Text is too long.','Слишком длинный текст.'));
    input.value=next; input.dispatchEvent(new Event('input',{bubbles:true}));input.focus();
  };
  $('#studio-form')?.addEventListener('submit', generateStudioContent);
  $('#studio-save')?.addEventListener('click', async () => { if (!state.currentStudio?.generated) return; const g = state.currentStudio.generated; const body = studioPlainText(g); const saved = await saveIdea(g.title || 'AI kontent', body, $('#studio-platform').value, $('#studio-format').selectedOptions[0]?.textContent || 'AI Content Studio', { recommendationId: state.currentStudio.recommendationId || undefined, origin: state.currentStudio.recommendationId ? 'next_best_content' : 'studio' }); if (saved) { state.currentStudio.draftId = saved.id; $('#studio-save').disabled = true; } })
  $('#studio-plan')?.addEventListener('click', () => { const s = state.currentStudio; if (!s?.generated || !window.SignalV3?.openPlanDialog) return; const g = s.generated; window.SignalV3.openPlanDialog({ title: g.title || 'Kontent', caption: [g.hook, g.caption, (g.hashtags || []).join(' '), g.cta].filter(Boolean).join('\n\n'), platform: $('#studio-platform').value, format: $('#studio-format').selectedOptions[0]?.textContent || 'Post', origin: s.recommendationId ? 'next_best_content' : 'studio', draftId: s.draftId || '', recommendationId: s.recommendationId || '', when: s.when || null }); });;
  $('#studio-copy')?.addEventListener('click', async () => { try { await navigator.clipboard.writeText(studioPlainText()); toast('Kontent kopyalandı.'); } catch { toast('Kopyalama mümkün olmadı.'); } });
  $('#calendar-form')?.addEventListener('submit', createCalendarItem); $('#calendar-list')?.addEventListener('click', calendarAction);
  $('#competitor-form')?.addEventListener('submit', createCompetitor); $('#competitor-list')?.addEventListener('click', competitorAction);
  $('#campaign-form')?.addEventListener('submit', generateCampaign); $('#campaign-save')?.addEventListener('click', saveCampaignPlan); $('#campaign-list')?.addEventListener('click', campaignAction);
  $('#campaign-copy')?.addEventListener('click', async () => { try { await navigator.clipboard.writeText(JSON.stringify(state.currentCampaignPlan?.plan || {}, null, 2)); toast('Kampaniya planı kopyalandı.'); } catch { toast('Kopyalama mümkün olmadı.'); } });
  $('#brand-kit-form')?.addEventListener('submit', saveBrandKit); $('#team-create-form')?.addEventListener('submit', createTeam); $('#team-manager')?.addEventListener('submit', teamAction); $('#team-manager')?.addEventListener('click', teamAction); $('#team-manager')?.addEventListener('change', teamAction); $('#export-account-data')?.addEventListener('click', exportAccountData); $('#account-password-form')?.addEventListener('submit', changeAccountPassword); $('#account-delete-form')?.addEventListener('submit', deleteAccount);
  $('#forgot-password-toggle')?.addEventListener('click', () => { authForm.classList.add('hidden'); $('#forgot-password-form').classList.remove('hidden'); $('#forgot-password-toggle').classList.add('hidden'); clearAlert(); $('#forgot-password-email').focus(); });
  $('#forgot-password-cancel')?.addEventListener('click', () => { $('#forgot-password-form').classList.add('hidden'); authForm.classList.remove('hidden'); $('#forgot-password-toggle').classList.remove('hidden'); clearAlert(); $('#auth-username').focus(); });
  $('#recovery-prompt button').onclick=()=>{showView('settings');$('#recovery-email').focus();};
  $('#recovery-email-form').addEventListener('submit', requestRecoveryEmail);
  $('#forgot-password-form')?.addEventListener('submit', requestPasswordReset); $('#reset-password-form')?.addEventListener('submit', submitPasswordReset);
  $('#mobile-menu').addEventListener('click',()=>setMobileNav(!$('#sidebar').classList.contains('mobile-open')));$('#sidebar-backdrop')?.addEventListener('click',()=>setMobileNav(false));document.addEventListener('keydown',event=>{if(event.key==='Escape'&&$('#sidebar').classList.contains('mobile-open')){setMobileNav(false);$('#mobile-menu').focus();}});$('.notice-close').addEventListener('click',()=>$('.workspace-notice').classList.add('hidden'));
  $('#metrics-file').addEventListener('change',event=>{void importMetrics(event.target.files[0]);event.target.value='';});$('#report-periods').addEventListener('click',event=>{const button=event.target.closest('[data-period]');if(button)selectedPeriodButton(button);});$('#download-report').addEventListener('click',downloadReport);$('#print-report').addEventListener('click',()=>window.print());$('#trend-form').addEventListener('submit',event=>{event.preventDefault();void loadTrends();});$('#tailor-trends').addEventListener('click',tailorTrends);$('#analyze-video').addEventListener('click',()=>void analyzeVideo());$('#video-file').addEventListener('change',event=>{const file=event.target.files?.[0];$('#video-file-status').textContent=file?`${file.name} · ${formatNumber(file.size/1024/1024)} MB`:'Video seçilməyib.';});$('#scrape-form').addEventListener('submit',runPublicScrape);$('#scrape-platform').addEventListener('change',updateScrapePlatformCopy);$('#export-scrape-json').addEventListener('click',downloadScrapeJson);$('#export-scrape-csv').addEventListener('click',downloadScrapeCsv);$('#scrape-to-reports').addEventListener('click',()=>showView('reports'));
  $('#business-profile-form').addEventListener('submit',saveBusinessProfile);$('#refresh-partners').addEventListener('click',()=>void loadPartners());$('#copy-referral').addEventListener('click',async()=>{const text=$('#referral-link').value;try{await navigator.clipboard.writeText(text);toast('Dəvət linki köçürüldü.');}catch{const input=$('#referral-link');input.select();document.execCommand('copy');toast('Dəvət linki seçildi.');}});
  const logOut=async()=>{try{await api('/api/auth/logout',{method:'POST',body:'{}'});}catch{}resetReview(true);state.user=null;state.ideas=[];state.metricOverview=null;state.reportSnapshot=null;state.lastAnalysis=null;$('#save-analysis-idea').disabled=true;$('#plan-analysis').disabled=true;state.reportPlatform='';state.reportFrom='';state.reportTo='';state.mimoConversationId='';state.mimoContextId='';window.dispatchEvent(new CustomEvent('signal:logout'));setHeaderForUser();showLanding();toast('Hesabdan çıxış edildi.');};$('#sign-out')?.addEventListener('click',logOut);

  async function bootstrap(){
    $('#footer-year').textContent=String(new Date().getFullYear()); updateScrapePlatformCopy();
    const publicPage = document.documentElement.dataset.publicPage || 'home';
    $$('[data-route-link]').forEach(link => {
      const active = link.dataset.routeLink === publicPage;
      if (active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    const url=new URL(window.location.href), referral=url.searchParams.get('ref');
    const checkoutStatus=url.searchParams.get('checkout'), checkoutSession=url.searchParams.get('session_id'), resetToken=url.searchParams.get('reset');
    state.recoveryEmailToken = url.searchParams.get('verifyRecovery') || '';
    if (state.recoveryEmailToken) {
      url.searchParams.delete('verifyRecovery');
      history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
    }
    if(resetToken){url.searchParams.delete('reset');history.replaceState({},'',`${url.pathname}${url.search}${url.hash}`);state.resetToken=resetToken;}
    if(referral){try{const seen=sessionStorage.getItem(`signal-ref-${referral}`);if(!seen){await api('/api/referrals/click',{method:'POST',body:JSON.stringify({code:referral})});sessionStorage.setItem(`signal-ref-${referral}`,'1');}}catch{} }
    if(!state.resetToken){try{const result=await api('/api/me?optional=1');state.user=result.user;setHeaderForUser();}catch{state.user=null;setHeaderForUser();}}
    if (state.recoveryEmailToken && !state.user) { openAuth('login'); $('#auth-description').textContent = 'Bərpa e-poçtunu təsdiqləmək üçün hesabına daxil ol.'; }
    if(state.resetToken){state.user=null;setHeaderForUser();openAuth('login');authForm.classList.add('hidden');$('#forgot-password-toggle')?.classList.add('hidden');$('#reset-password-form').classList.remove('hidden');$('#auth-title').textContent='Yeni şifrə təyin et.';$('#auth-description').textContent='Yeni şifrəni iki dəfə daxil et.';}
    $('#char-count').textContent = `${$('#content-text').value.length} / 1200`;
    if(state.user){await showWorkspace();
      if(checkoutStatus==='success' && checkoutSession){try{const billingResult=await api('/api/billing/confirm',{method:'POST',body:JSON.stringify({sessionId:checkoutSession})});state.user={...state.user,...billingResult.user};setHeaderForUser();updateBillingIdentity();showView('billing');const billStatus=$('#billing-status');if(billStatus)billStatus.textContent='Abunəliyin aktivləşdirildi. Xoş gəlmisən!';}catch(error){showView('billing');const billStatus=$('#billing-status');if(billStatus)billStatus.textContent=error.message||'Ödənişi təsdiqləmək mümkün olmadı.';}}
      else if(url.searchParams.get('billing')==='return'){showView('billing');}
      else if(checkoutStatus==='cancel'){showView('billing');const billStatus=$('#billing-status');if(billStatus)billStatus.textContent='Ödəniş tamamlanmadı; cari planın dəyişməyib.';}
    }
    if(checkoutStatus){const cleanUrl=new URL(window.location.href);cleanUrl.searchParams.delete('checkout');cleanUrl.searchParams.delete('session_id');history.replaceState({},'',`${cleanUrl.pathname}${cleanUrl.search}${cleanUrl.hash}`);}
  }
  window.SignalApp.ready=bootstrap();
})();
