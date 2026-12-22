// One content review component for all three editors. User copy is plain text.
(() => {
  function el(tag,cls,text) {
    const node=document.createElement(tag);
    node.className=cls;
    if(text) node.textContent=text;
    return node;
  }
  function render(root, result, input) {
    const r=result.review;
    if (!r) return false;
    const t=(az,en,ru)=>r.language==='ru'?ru:r.language==='en'?en:az;
    const card=el('div','ss-review');
    card.lang=r.language;
    card.setAttribute('data-no-translate','');
    function section(title,body,cls='') {
      if (!body) return;
      const group=el('div','ss-section '+cls);
      group.append(el('div','ss-caption',title),el('div','ss-copy',body));
      card.append(group);
      return group;
    }
    section(t('Əsas müşahidə','First impression','Главное'),r.headline,'ss-lead');
    if (r.revised) {
      const original=input?.value || result.original || '';
      if (original) {
        const before=el('details','ss-original');
        before.append(el('summary','',t('İlkin mətnlə müqayisə et','Compare with original','Сравнить с оригиналом')),el('div','ss-copy',original));
        card.append(before);
      }
      const group=section(r.layoutOnly?t('Faktlar saxlanıldı · ilkin mətn','Original wording preserved','Исходная формулировка сохранена'):t('Redaktə edilmiş mətn','Revised copy','Новая версия'),r.revised,'ss-rewrite');
      const actions=el('div','ss-actions');
      const copy=el('button','ss-accent',t('Kopyala','Copy','Копировать'));
      copy.type='button';
      copy.onclick=async()=>{
        try { await navigator.clipboard.writeText(r.revised); copy.textContent=t('Kopyalandı ✓','Copied ✓','Скопировано ✓'); }
        catch {
          const selection=window.getSelection(),range=document.createRange();
          range.selectNodeContents(group.querySelector('.ss-copy'));selection.removeAllRanges();selection.addRange(range);
          copy.textContent=t('Mətni seçib kopyala','Select and copy','Скопируй вручную');
        }
      };
      actions.append(copy);
      if(input&&r.revised.length<=input.maxLength){
        const before=input.value;
        const apply=el('button','',t('Mətnə tətbiq et','Use revision','Применить'));
        apply.type='button';
        apply.onclick=()=>{
          if(input.value!==before) return;
          input.value=r.revised;
          input.dispatchEvent(new Event('input',{bubbles:true}));
          input.focus();
          const undo=el('button','ss-undo',t('Əvvəlki mətni qaytar','Restore original','Вернуть оригинал'));
          undo.type='button';
          undo.onclick=()=>{ if(input.value===r.revised){input.value=before;input.dispatchEvent(new Event('input',{bubbles:true}));input.focus();}undo.remove(); };
          input.addEventListener('input',()=>undo.remove(),{once:true});
          input.after(undo);
        };
        actions.append(apply);
      }
      group.append(actions);
      globalThis.StudioPlus?.actions(actions,r.revised);
    }
    section(t('Redaktənin səbəbi','Why these changes','Почему так'),r.details?.join('\n\n'));
    section(t('Təqdimat','Presentation','Подача'),r.guidance);
    section(t('Hesabın göstəriciləri','Your account','Твои показатели'),[r.comparison,result.accountContext?.summary].filter(Boolean).join('\n\n'));
    section(t('Nəyi ölçməli','What to measure','Что измерить'),r.experiment);
    card.append(el('div','ss-meta',[r.stats,r.rewriteSource==='groq'?t('AI redaktəsi','AI revision','Редакция ИИ'):t('Mətn qaydaları','Rule-based revision','Проверка по правилам')].join(' · ')));
    vote(card,r.rewriteSource==='groq'?'ai':'rules');
    root.append(card);
    globalThis.StudioPlus?.event("audit");
    return true;
  }
  function vote(card,source) {
    const t=(az,en,ru)=>({az,en,ru})[document.documentElement.lang]||az;
    const votes=el('div','review-vote');
    votes.append(el('span','',t('Faydalı oldu?','Was this helpful?','Полезно?')));
    const reply=el('span','');
    reply.setAttribute('role','status');
    const buttons=['yes','no'].map((value,index)=>{
      const b=el('button','',index?t('Xeyr','No','Нет'):t('Bəli','Yes','Да'));
      b.type='button'; b.setAttribute('aria-pressed','false');
      b.onclick=()=>{
        buttons.forEach(btn=>btn.setAttribute('aria-pressed',String(btn===b)));
        const category=source==='mimo'?'mimo':'review';
        window.signalMeasure?.(category+(value==='yes'?'_helpful':'_unhelpful'));
        buttons.forEach(btn=>btn.disabled=true);
        reply.textContent=t('Rəyin üçün sağ ol!','Thank you!','Спасибо!');
      };
      return b;
    });
    votes.append(...buttons,reply);
    votes.setAttribute('data-no-translate','');
    card.append(votes);
  }
  window.SignalReview={render,vote};
})();
