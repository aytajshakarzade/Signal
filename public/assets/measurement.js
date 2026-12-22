(() => {
  'use strict';
  if (location.origin !== 'https://signalstudio.social') return;
  const id = 'G-Z8L7GVKBZ8';
  const key = 'signal.ga4.choice.v1';
  const panel = document.getElementById('ga-choice');
  const labels = {
    az: ['Ziyarətləri, qeydiyyatı, girişi, Mimo istifadəsini və rəyləri ölçmək üçün Google Analytics kukilərinə icazə verirsən? Seçimini səhifənin sonunda və ya hesab ayarlarında dəyişə bilərsən.', 'İmtina et', 'İcazə ver'],
    en: ['Allow Google Analytics cookies to measure visits, sign-ups, logins, Mimo usage and feedback? Change your choice in the footer or account settings.', 'Decline', 'Allow'],
    ru: ['Разрешить файлы cookie Google Analytics для измерения посещений, регистраций, входов, использования Мимо и оценок ответов? Выбор можно изменить внизу страницы или в настройках.', 'Отказать', 'Разрешить']
  };
  function translate() {
    const [message, no, yes] = labels[document.documentElement.lang] || labels.az;
    panel.querySelector('p').textContent = message;
    panel.querySelector('[value=no]').textContent = no;
    panel.querySelector('[value=yes]').textContent = yes;
  }
  translate();
  window.addEventListener('signal-language-change', translate);
  const url = document.querySelector('link[rel=canonical]')?.href;
  const title = document.querySelector('meta[property="og:title"]')?.content;
  // Check before the app removes account and billing parameters from history.
  const sensitive = [...new URLSearchParams(location.search).keys()].some(name =>
    !['lang', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].includes(name));
  const eligible = url && title && !sensitive && ['', '#faq', '#pricing', '#how'].includes(location.hash);
  let loaded = false;
  let enabled = false;
  function tag() { window.dataLayer.push(arguments); }
  function apply(choice) {
    panel.hidden = !!choice;
    enabled = choice === 'yes' && !!eligible;
    window['ga-disable-' + id] = !enabled;
    if (!enabled) {
      if (loaded) tag('consent', 'update', { analytics_storage: 'denied' });
      if (choice === 'no') {
        for (const name of ['_ga', '_ga_Z8L7GVKBZ8']) {
          for (const domain of ['', '; Domain=signalstudio.social']) {
            document.cookie = name + '=; Max-Age=0; Path=/' + domain;
          }
        }
      }
      return;
    }
    if (loaded) {
      tag('consent', 'update', { analytics_storage: 'granted' });
      return;
    }
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = tag;
    tag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied',
      ad_user_data: 'denied', ad_personalization: 'denied' });
    tag('js', new Date());
    let referrer = '';
    try { referrer = new URL(document.referrer).origin + '/'; } catch {}
    tag('config', id, { page_location: url, page_title: title, page_referrer: referrer,
      allow_google_signals: false, allow_ad_personalization_signals: false,
      send_page_view: true });
    const script = document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(script);
  }
  window.signalMeasure = name => {
    if (enabled && ['login', 'sign_up', 'mimo_use', 'mimo_helpful', 'mimo_unhelpful', 'review_helpful', 'review_unhelpful'].includes(name)) {
      tag('event', name, { send_to: id });
    }
  };
  document.querySelectorAll('[data-ga-settings]').forEach(button => {
    button.addEventListener('click', () => {
      panel.hidden = false;
      panel.querySelector('button').focus();
    });
  });
  panel.querySelectorAll('button').forEach(button => {
    button.addEventListener('click', () => {
      try { localStorage.setItem(key, button.value); } catch {}
      apply(button.value);
    });
  });
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) apply(event.newValue);
  });
  let saved;
  try { saved = localStorage.getItem(key); } catch {}
  apply(saved);
})();
