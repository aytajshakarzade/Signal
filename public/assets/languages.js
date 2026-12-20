// The document and default app messages are already Azerbaijani.
(() => {
  const buttons = [...document.querySelectorAll('[data-language]')];
  let desired = 'az';
  try {
    const saved = localStorage.getItem('signalStudioLanguageV9');
    if (saved === 'en' || saved === 'ru') desired = saved;
  } catch {}
  const requested = new URLSearchParams(location.search).get('lang');
  if (requested === 'en' || requested === 'az') {
    desired = requested;
    try { localStorage.setItem('signalStudioLanguageV9', desired); } catch {}
  }
  let loading = false;
  function load() {
    if (loading || desired === 'az') return;
    loading = true;
    const sources = document.querySelectorAll('meta[data-language-script]');
    function next(i) {
      if (i === sources.length) {
        buttons.forEach(button => button.removeEventListener('click', select));
        if (window.SignalI18n?.getLanguage() !== desired) window.SignalI18n?.setLanguage(desired);
        return;
      }
      const script = document.createElement('script');
      script.src = sources[i].dataset.languageScript;
      script.onload = () => next(i + 1);
      script.onerror = () => {
        loading = false;
        script.remove();
        window.SignalApp?.toast('Dil yüklənmədi. Yenidən cəhd et.');
      };
      document.head.append(script);
    }
    next(0);
  }
  function select(event) {
    desired = event.currentTarget.dataset.language;
    load();
  }
  buttons.forEach(button => {
    const active = button.dataset.language === 'az';
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
    button.addEventListener('click', select);
  });
  load();
})();
