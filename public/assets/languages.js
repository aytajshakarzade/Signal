// One preference for the app, standalone tools and translated guides.
(() => {
  const codes = ['az','en','ru'];
  const key = 'signalStudioLanguageV9';
  const root = document.documentElement;
  const buttons = [...document.querySelectorAll('[data-language]')];
  const requested = new URLSearchParams(location.search).get('lang');
  const saved = () => { try { return localStorage.getItem(key); } catch { return null; } };
  const remember = lang => { try { localStorage.setItem(key,lang); } catch {} };
  const pages = document.body?.hasAttribute?.('data-localized-page');
  const native = root?.lang || 'az';
  // Old terms and privacy bookmarks used #az, #en and #ru as section IDs.
  const info = document.body?.hasAttribute?.('data-information-page');
  const legacy = info && location.hash?.slice(1);
  const explicit = codes.includes(requested) ? requested : legacy;
  const initial = codes.includes(explicit) ? explicit : (pages || location.pathname==='/en') ? native : saved();
  let desired = codes.includes(initial) ? initial : native;

  // Some browsers resolve az to English, even with an Azerbaijani document.
  // Use the same decimal/grouping symbols for numbers only, never for text.
  const azNumbers = new Intl.NumberFormat('az-AZ').format(1234.5) === '1.234,5' ? 'az-AZ' : 'de-DE';
  const numberLocale = () => desired === 'az' ? azNumbers : desired === 'ru' ? 'ru-RU' : 'en-GB';
  window.SignalLocale = { getLanguage: () => desired, numberLocale, apply };

  // Standalone pages have native translations, including the equivalent article.
  if (pages) {
    if (desired !== native) {
      const alternate = document.querySelector('a[data-locale="'+desired+'"]');
      if (alternate) { location.replace(alternate.href + (codes.includes(legacy) ? '' : location.hash)); return; }
    }
    remember(native);
    return;
  }
  function apply(lang) {
    if (!codes.includes(lang)) return;
    desired = lang;
    remember(lang);
    if (root) root.lang = lang;
    buttons.forEach(button => {
      const active = button.dataset.language === lang;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed',String(active));
    });
    if (!root) return;
    const url = new URL(location.href);
    if(url.pathname==='/en' && lang!=='en'){
      url.pathname='/';url.searchParams.set('lang',lang);history.replaceState(history.state,'',url);
    }
    if (url.searchParams.has('lang') && url.searchParams.get('lang') !== lang) {
      url.searchParams.set('lang',lang);
      history.replaceState(history.state,'',url);
    }
    document.querySelectorAll('a[data-info]').forEach(a => {
      a.href = (lang === 'az' ? '' : '/' + lang) + a.dataset.info;
    });
    document.querySelectorAll('a[data-blog]').forEach(a => { a.href = lang === 'az' ? '/blog' : '/'+lang+'/blog'; });
    document.querySelectorAll('a[data-tool]').forEach(a => { a.href = '/'+lang+'/'+a.dataset.tool; });
    document.querySelectorAll('a[data-route-link], a.brand[href^="/"], a[href^="/#"], a[href^="/?lang="]').forEach(a => {
      const dest = new URL(a.href);
      if(dest.pathname==='/en')dest.pathname='/';
      if (lang === 'az') dest.searchParams.delete('lang');
      else dest.searchParams.set('lang',lang);
      a.href = dest.pathname + dest.search + dest.hash;
    });
  }
  // The app may start making requests before the dictionaries arrive.
  window.SignalI18n = { getLanguage: () => desired, setLanguage: choose, t: value => value };
  let loading = false;
  function choose(lang) {
    if (!codes.includes(lang)) return;
    apply(lang);
    if (loading || lang === 'az') return;
    loading = true;
    const sources = document.querySelectorAll('meta[data-language-script]');
    function next(i) {
      if (i === sources.length) {
        buttons.forEach(button => button.removeEventListener('click',select));
        if (window.SignalI18n?.getLanguage() !== desired) window.SignalI18n?.setLanguage(desired);
        return;
      }
      const script = document.createElement('script');
      script.src = sources[i].dataset.languageScript;
      script.onload = () => next(i + 1);
      script.onerror = () => {
        loading = false;
        script.remove();
        apply('az');
        window.SignalApp?.toast('Dil yüklənmədi. Yenidən cəhd et.');
      };
      document.head.append(script);
    }
    next(0);
  }
  function select(event) { choose(event.currentTarget.dataset.language); }
  buttons.forEach(button => button.addEventListener('click',select));
  choose(desired);
  // Restore the current preference on back/forward navigation and in other tabs.
  const sync = lang => {
    if (codes.includes(lang) && lang !== desired) window.SignalI18n.setLanguage(lang);
  };
  window.addEventListener?.('pageshow', e => { if (e.persisted) sync(saved()); });
  window.addEventListener?.('storage', e => { if (e.key === key) sync(e.newValue); });
})();
