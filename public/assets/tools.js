(() => {
  const language = document.documentElement?.lang || 'en';
  const numberLocale = globalThis.SignalLocale?.numberLocale?.() || language;
  const t = (az,en,ru) => ({az,en,ru})[language];
  const form = document.getElementById('tool');
  const mode = form.dataset.mode;
  const output = document.getElementById('result');
  const submit = form.querySelector('[type=submit]');
  const example = document.getElementById('example');
  function add(tag, text, parent = output) {
    const node = document.createElement(tag);
    node.textContent = text;
    parent.append(node);
    return node;
  }
  function showRate(data) {
    const total = ['likes', 'comments', 'saves', 'shares'].reduce((sum, key) => sum + Number(data[key] || 0), 0);
    const size = Number(data.base);
    if (!Number.isFinite(total) || !(size > 0)) return add('p', t('Sıfırdan böyük auditoriya sayı yaz.','Enter a positive audience size.','Укажи размер аудитории больше нуля.'));
    const rate = total / size * 100;
    add('strong', rate > 0 && rate < .005 ? t('<0,01%','<0.01%','<0,01%') : rate.toLocaleString(numberLocale,{minimumFractionDigits:2,maximumFractionDigits:2,useGrouping:false}) + '%').className = 'rate';
    add('p', total.toLocaleString(numberLocale) + t(' qarşılıqlı əlaqə ÷ ',' interactions ÷ ',' взаимодействий ÷ ') + size.toLocaleString(numberLocale) + ' ' +
      (data.basis === 'Reach' ? t('əhatə olunan hesab','accounts reached','охваченных аккаунтов') : t('izləyici','followers','подписчиков')) + ' × 100');
    add('p', t('Eyni üsulla son beş paylaşımınla müqayisə et.','Compare this result with your last five posts using the same calculation.','Сравни с последними пятью публикациями по той же формуле.'));
  }
  function templates(data) {
    const topic = data.copy.replace(/[.!?]+$/, '');
    const closing = {
      Friendly:t('Nəyi öyrənmək istərdin?','What would you like to know?','О чём хочешь узнать?'),
      Professional:t('Ətraflı məlumat üçün bizə yaz.','Message us for details.','Напиши нам, чтобы узнать подробности.'),
      Playful:t('Kimi dəvət edərdin?','Who would you bring along?','Кого позовёшь с собой?')
    }[data.tone];
    return [t('Maraqlıdır? ','Curious about this? ','Интересно? ') + topic + '. ' + closing,
      topic + t('. Yadda saxla və dostunla bölüş.','. Save this for later and share it with a friend.','. Сохрани и поделись с друзьями.'),
      t('Gəlin yaxından baxaq. ','A closer look at ','Рассмотрим поближе. ') + topic + '. ' + closing];
  }
  function drafts(data, result) {
    const ai = result?.engine === 'groq' && result.captions?.length === 3;
    add('small', ai ? t('AI qaralamaları','AI drafts','Черновики ИИ') : t('AI əlçatan deyil · Şablonlar','AI unavailable · Template drafts','ИИ недоступен · Шаблоны'));
    for (const text of result?.captions?.length ? result.captions : templates(data)) {
      const card = add('div', '');
      card.className = 'draft';
      add('p', text, card);
      globalThis.StudioPlus?.actions(card,text,data.platform);
      const button = add('button', t('Mətni kopyala','Copy caption','Скопировать текст'), card);
      button.onclick = async () => {
        try { await navigator.clipboard.writeText(text); button.textContent = t('Kopyalandı ✓','Copied ✓','Скопировано ✓'); }
        catch { button.textContent = t('Mətni seç və əl ilə kopyala','Select the text to copy it manually','Выдели и скопируй текст вручную'); }
      };
    }
  }
  function review(data, result) {
    if (!result?.ok) {
      add('small', t('AI əlçatan deyil · Qaydalarla yoxlama','AI unavailable · Rule-based review','ИИ недоступен · Проверка по правилам'));
      const words = data.copy.split(/\s+/).length;
      add('p', words + t(' söz. ',' words. ',' слов. ') + (words > 60 ? t('Girişi bir cümləyə endir.','Try cutting the introduction to one sentence.','Сократи вступление до одного предложения.') : t('Əsas fikri ilk cümlədə ver.','Keep the main idea in the first sentence.','Начни с главной мысли.')));
      add('p', /\?|saxla|şərh|paylaş|напиши|сохрани|поделись|\b(save|share|comment|follow|book|join|message)\b/i.test(data.copy) ?
        t('Sual və ya çağırış var. Məqsədinə uyğunluğunu yoxla.','A question or action is present. Check that it matches your goal.','Есть вопрос или призыв. Проверь, соответствует ли он цели.') : t('Sual və ya aydın çağırış əlavə et.','Add a question or a clear next step.','Добавь вопрос или призыв к действию.'));
      return;
    }
    add('small', result.engine === 'groq' ? t('Struktur balı · AI redaktəsi','Structure score · AI edits','Оценка структуры · Правки ИИ') : t('Qaydalarla yoxlama','Rule-based review','Проверка по правилам'));
    for (const [key, label] of [['score',t('Ümumi','Overall','Итог')], ['hook',t('Giriş','Opening','Начало')], ['readability',t('Oxunaqlılıq','Readability','Читаемость')], ['engagement',t('Çağırış','Call to action','Призыв к действию')]]) {
      const line = add('div', label);
      line.className = 'score';
      add('b', result[key] + ' / 100', line);
    }
    if (window.SignalReview?.render(output,result,form.elements.namedItem('copy'))) return;
    for (const tip of result.recommendations || []) add('p', tip);
  }
  example.onclick = () => {
    const values = mode === 'rate' ? {basis:'Followers',base:2000,likes:80,comments:12,saves:6,shares:2} :
      {copy: mode === 'draft' ? t('Şənbə günü Bakıda yeni başlayanlar üçün keramika dərsi. Gil qiymətə daxildir. Saatı öyrənmək üçün bizə yaz.','A Saturday pottery class for beginners in Baku. Clay is included. Message us for the schedule.','Субботний урок керамики для новичков в Баку. Глина включена в стоимость. Напиши нам, чтобы узнать время.') :
        t('Menyuda limonlu tart qalsın, yoxsa püstəli tort? Cüməyədək şərhdə seçimini yaz.','Which should stay on our menu, lemon tart or pistachio cake? Comment with your favorite before Friday.','Что оставить в меню, лимонный тарт или фисташковый торт? Напиши свой выбор в комментариях до пятницы.')};
    for (const [key, value] of Object.entries(values)) form.elements.namedItem(key).value = value;
    if (mode === 'rate') form.requestSubmit();
    else { output.textContent = t('Nümunə hazırdır. Mətni redaktə et və ya davam etmək üçün bənövşəyi düyməyə bas.','Example loaded. Edit it or press the purple button to continue.','Пример загружен. Измени текст или нажми фиолетовую кнопку.'); form.elements.namedItem('copy').focus(); }
  };
  form.addEventListener('input', () => { output.textContent = t('Yeni nəticə üçün dəyişiklikləri göndər.','Submit your changes for a new result.','Отправь изменения для нового результата.'); });
  form.onsubmit = async event => {
    event.preventDefault();
    if (submit.disabled) return;
    const data = Object.fromEntries(new FormData(form));
    output.replaceChildren();
    if (mode === 'rate') { showRate(data); output.focus(); return; }
    data.copy = data.copy.trim();
    if (data.copy.length < 8) { output.textContent = t('Ən azı 8 simvol yaz.','Enter at least 8 characters.','Введи хотя бы 8 символов.'); return; }
    for (const element of form.elements) element.disabled = true;
    output.textContent = t('Mətn hazırlanır…','Working on your text…','Обрабатываем текст…');
    let result;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 48000);
    try {
      const response = await fetch('/api/analyze-preview', {
        method: 'POST', headers: {'Content-Type':'application/json'}, signal:controller.signal,
        body: JSON.stringify({mode, text:data.copy, platform:data.platform, goal:data.goal, tone:data.tone, language})
      });
      if (response.status === 429) { output.textContent = t('Pulsuz sorğu limitinə çatdın. 10 dəqiqə sonra yenidən sına.','Free request limit reached. Try again in 10 minutes.','Лимит бесплатных запросов исчерпан. Попробуй через 10 минут.'); return; }
      if (response.ok) result = await response.json();
    } catch { /* Local alternatives below also work when offline. */ }
    finally {
      clearTimeout(timer);
      for (const element of form.elements) element.disabled = false;
    }
    output.replaceChildren();
    if (mode === 'draft') drafts(data, result);
    else review(data, result);
    output.focus();
  };
})();
