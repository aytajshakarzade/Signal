(() => {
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
    if (!Number.isFinite(total) || !(size > 0)) return add('p', 'Enter a positive audience size.');
    const rate = total / size * 100;
    add('strong', rate > 0 && rate < .005 ? '<0.01%' : rate.toFixed(2) + '%').className = 'rate';
    add('p', total.toLocaleString('en') + ' interactions ÷ ' + size.toLocaleString('en') + ' ' +
      (data.basis === 'Reach' ? 'accounts reached' : 'followers') + ' × 100');
    add('p', 'Compare this result with your last five posts using the same calculation.');
  }
  function templates(data) {
    const topic = data.copy.replace(/[.!?]+$/, '');
    const closing = {Friendly:'What would you like to know?', Professional:'Message us for details.', Playful:'Who would you bring along?'}[data.tone];
    return ['Curious about this? ' + topic + '. ' + closing,
      topic + '. Save this for later and share it with a friend.',
      'A closer look at ' + topic + '. ' + closing];
  }
  function drafts(data, result) {
    const ai = result?.engine === 'groq' && result.captions?.length === 3;
    add('small', ai ? 'AI drafts' : 'AI unavailable · Template drafts');
    for (const text of ai ? result.captions : templates(data)) {
      const card = add('div', '');
      card.className = 'draft';
      add('p', text, card);
      const button = add('button', 'Copy caption', card);
      button.onclick = async () => {
        try { await navigator.clipboard.writeText(text); button.textContent = 'Copied ✓'; }
        catch { button.textContent = 'Select the text to copy it manually'; }
      };
    }
  }
  function review(data, result) {
    if (!result?.ok) {
      add('small', 'AI unavailable · Rule-based review');
      const words = data.copy.split(/\s+/).length;
      add('p', words + ' words. ' + (words > 60 ? 'Try cutting the introduction to one sentence.' : 'Keep the main idea in the first sentence.'));
      add('p', /\?|\b(save|share|comment|follow|book|join|message)\b/i.test(data.copy) ?
        'A question or action is present. Check that it matches your goal.' : 'Add a question or a clear next step.');
      return;
    }
    add('small', result.engine === 'groq' ? 'Structure score · AI edits' : 'Rule-based review');
    for (const [key, label] of [['score','Overall'], ['hook','Opening'], ['readability','Readability'], ['engagement','Call to action']]) {
      const line = add('div', label);
      line.className = 'score';
      add('b', result[key] + ' / 100', line);
    }
    for (const tip of result.recommendations || []) add('p', tip);
  }
  example.onclick = () => {
    const values = mode === 'rate' ? {basis:'Followers',base:2000,likes:80,comments:12,saves:6,shares:2} :
      {copy: mode === 'draft' ? 'A Saturday pottery class for beginners in Baku. Clay is included. Message us for the schedule.' :
        'Which should stay on our menu, lemon tart or pistachio cake? Comment with your favorite before Friday.'};
    for (const [key, value] of Object.entries(values)) form.elements.namedItem(key).value = value;
    if (mode === 'rate') form.requestSubmit();
    else { output.textContent = 'Example loaded. Edit it or press the purple button to continue.'; form.elements.namedItem('copy').focus(); }
  };
  form.addEventListener('input', () => { output.textContent = 'Submit your changes for a new result.'; });
  form.onsubmit = async event => {
    event.preventDefault();
    if (submit.disabled) return;
    const data = Object.fromEntries(new FormData(form));
    output.replaceChildren();
    if (mode === 'rate') { showRate(data); output.focus(); return; }
    data.copy = data.copy.trim();
    if (data.copy.length < 8) { output.textContent = 'Enter at least 8 characters.'; return; }
    for (const element of form.elements) element.disabled = true;
    output.textContent = 'Working on your text…';
    let result;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 48000);
    try {
      const response = await fetch('/api/analyze-preview', {
        method: 'POST', headers: {'Content-Type':'application/json'}, signal:controller.signal,
        body: JSON.stringify({mode, text:data.copy, platform:data.platform, goal:data.goal, tone:data.tone, language:'en'})
      });
      if (response.status === 429) { output.textContent = 'Free request limit reached. Try again in 10 minutes.'; return; }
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
