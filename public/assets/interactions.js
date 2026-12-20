(() => {
  'use strict';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Persistent light/dark theme. All buttons share one preference.
  const themeRoot = document.documentElement;
  function applyTheme(theme) {
    const selected = theme === 'dark' ? 'dark' : 'light';
    themeRoot.dataset.theme = selected;
    try { localStorage.setItem('signalStudioThemeV10', selected); } catch { /* private browsing may block storage */ }
    document.querySelectorAll('[data-theme-toggle]').forEach(button => {
      const dark = selected === 'dark';
      button.innerHTML = dark ? '☀ <span>İşıqlı rejim</span>' : '☾ <span>Gecə rejimi</span>';
      button.setAttribute('aria-label', dark ? 'İşıqlı rejimə keç' : 'Gecə rejiminə keç');
      button.setAttribute('aria-pressed', String(dark));
    });
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = selected === 'dark' ? '#1c1428' : '#fffaf8';
  }
  let initialTheme = 'light';
  try { initialTheme = localStorage.getItem('signalStudioThemeV10') || 'light'; } catch { /* use default */ }
  applyTheme(initialTheme);
  document.querySelectorAll('[data-theme-toggle]').forEach(button => button.addEventListener('click', () => applyTheme(themeRoot.dataset.theme === 'dark' ? 'light' : 'dark')));

  const mobileNavToggle = document.getElementById('mobile-nav-toggle');
  const siteHeader = document.getElementById('site-header');
  if (mobileNavToggle && siteHeader) {
    mobileNavToggle.addEventListener('click', () => {
      const open = siteHeader.classList.toggle('mobile-nav-open');
      mobileNavToggle.setAttribute('aria-expanded', String(open));
      mobileNavToggle.setAttribute('aria-label', open ? 'Menyunu bağla' : 'Menyunu aç');
      mobileNavToggle.textContent = open ? '×' : '☰';
    });
    siteHeader.querySelectorAll('.main-nav a').forEach(link => link.addEventListener('click', () => {
      siteHeader.classList.remove('mobile-nav-open');
      mobileNavToggle.setAttribute('aria-expanded', 'false');
      mobileNavToggle.textContent = '☰';
    }));
  }

  const progress = document.getElementById('scroll-progress-bar');
  const updateProgress = () => {
    if (!progress) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.width = `${max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0}%`;
  };
  window.addEventListener('scroll', updateProgress, { passive: true });
  window.addEventListener('resize', updateProgress, { passive: true });
  updateProgress();

  const revealTargets = document.querySelectorAll('#landing-view .section-heading, #landing-view .predictor-grid, #landing-view .feature-card, #landing-view .steps-grid article, #landing-view .final-cta, #workspace-view .workspace-card, #workspace-view .kpi-card');
  if (!reduceMotion && 'IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach((entry, index) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -35px 0px' });
    revealTargets.forEach(el => { el.classList.add('js-reveal'); revealObserver.observe(el); });
  }

  const finePointer = window.matchMedia('(pointer: fine)').matches;
  if (!reduceMotion && finePointer) {
    document.querySelectorAll('[data-tilt], .feature-card').forEach(card => {
      card.addEventListener('pointermove', event => {
        if (event.pointerType !== 'mouse') return;
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        const tiltX = Math.max(-4, Math.min(4, -y * 5));
        const tiltY = Math.max(-4, Math.min(4, x * 5));
        card.style.transform = `perspective(900px) rotateX(${tiltX}deg) rotateY(${tiltY}deg) translateY(-3px)`;
      });
      card.addEventListener('pointerleave', () => { card.style.transform = ''; });
    });
    document.querySelectorAll('.hero-visual, .feature-card').forEach(card => {
      card.addEventListener('pointermove', event => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--pointer-x', `${event.clientX - rect.left}px`);
        card.style.setProperty('--pointer-y', `${event.clientY - rect.top}px`);
      }, { passive: true });
    });
  }

  // Optional compact rail (desktop/tablet only). The stored preference is kept,
  // but phones (≤760 px) always use the drawer, so the class is applied only
  // when the viewport is wide enough.
  const workspace = document.getElementById('workspace-view');
  const sidebarToggle = document.getElementById('sidebar-collapse-toggle');
  const wideMq = window.matchMedia('(min-width: 761px)');
  let compactSidebar = true;
  try { compactSidebar = localStorage.getItem('signalStudioSidebarCompactV1') !== 'false'; } catch { /* local preference is optional */ }
  function applySidebarMode() {
    if (!workspace || !sidebarToggle) return;
    const compact = compactSidebar && wideMq.matches;
    workspace.classList.toggle('sidebar-compact', compact);
    sidebarToggle.setAttribute('aria-pressed', String(compactSidebar));
    sidebarToggle.setAttribute('aria-label', compactSidebar ? 'Menyunu genişləndir' : 'Menyunu yığ');
    sidebarToggle.title = '';
    if (!compact) hideTip();
  }
  sidebarToggle?.addEventListener('click', () => {
    compactSidebar = !compactSidebar;
    applySidebarMode();
    try { localStorage.setItem('signalStudioSidebarCompactV1', String(compactSidebar)); } catch { /* keep the in-memory choice */ }
  });
  wideMq.addEventListener?.('change', applySidebarMode);

  // Tooltip for the compact rail: one fixed element, so it is never clipped by
  // the scrolling nav. Works for hover and keyboard focus.
  const tip = document.createElement('div'); tip.className = 'side-tooltip'; tip.hidden = true; tip.setAttribute('role', 'tooltip'); tip.id = 'side-tooltip'; document.body.append(tip);
  const tipTargets = '#sidebar .side-link, #sign-out, #sidebar-collapse-toggle, #sidebar-avatar';
  function labelFor(el) {
    if (el.id === 'sidebar-avatar') return document.getElementById('sidebar-user-name')?.textContent || '';
    return (el.querySelector('.side-link-label, .signout-label')?.textContent || el.getAttribute('aria-label') || '').trim();
  }
  function showTip(el) {
    if (!workspace?.classList.contains('sidebar-compact') && el.id !== 'sidebar-collapse-toggle') return;
    const text = labelFor(el); if (!text) return;
    tip.textContent = text; tip.hidden = false; const r = el.getBoundingClientRect();
    tip.style.left = `${Math.round(r.right + 10)}px`; tip.style.top = `${Math.round(r.top + r.height / 2 - 15)}px`;
    tip.classList.add('is-visible'); el.setAttribute('aria-describedby', 'side-tooltip');
  }
  function hideTip() { tip.hidden = true; tip.classList.remove('is-visible'); document.querySelectorAll('[aria-describedby="side-tooltip"]').forEach(el => el.removeAttribute('aria-describedby')); }
  document.addEventListener('mouseover', e => { const el = e.target.closest?.(tipTargets); if (el) showTip(el); });
  document.addEventListener('mouseout', e => { if (e.target.closest?.(tipTargets)) hideTip(); });
  document.addEventListener('focusin', e => { const el = e.target.closest?.(tipTargets); if (el && el.matches(':focus-visible')) showTip(el); else hideTip(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hideTip(); });
  document.querySelector('.sidebar-nav-scroll')?.addEventListener('scroll', hideTip, { passive: true });
  applySidebarMode();

  // Give the action cards a subtle light-follow effect on precise pointers.
  if (!reduceMotion && window.matchMedia('(pointer: fine)').matches) {
    document.querySelectorAll('.overview-action-card, .overview-kpis .kpi-card').forEach(card => {
      card.addEventListener('pointermove', event => {
        if (event.pointerType !== 'mouse') return;
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--pointer-x', `${event.clientX - rect.left}px`);
        card.style.setProperty('--pointer-y', `${event.clientY - rect.top}px`);
      }, { passive: true });
    });
  }

  const navLinks = [...document.querySelectorAll('.main-nav a[href^="#"]')];
  const sections = navLinks.map(link => document.querySelector(link.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window && sections.length) {
    const navObserver = new IntersectionObserver(entries => {
      const current = entries.filter(e => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!current) return;
      navLinks.forEach(link => link.classList.toggle('is-current', link.getAttribute('href') === `#${current.target.id}`));
    }, { rootMargin: '-25% 0px -60% 0px', threshold: [0, .2, .5] });
    sections.forEach(section => navObserver.observe(section));
  }
  // Landing product preview: accessible tabs (click + arrow keys). Demo data only.
  const lpTabs = [...document.querySelectorAll('.lp-tabs [role="tab"]')];
  function selectLpTab(tab, focus) {
    lpTabs.forEach(t => { const on = t === tab; t.classList.toggle('is-selected', on); t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; const panel = document.getElementById(t.getAttribute('aria-controls')); if (panel) panel.hidden = !on; });
    if (focus) tab.focus();
  }
  lpTabs.forEach((tab, i) => {
    tab.addEventListener('click', () => selectLpTab(tab));
    tab.addEventListener('keydown', e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; e.preventDefault(); selectLpTab(lpTabs[(i + d + lpTabs.length) % lpTabs.length], true); });
  });
})();
