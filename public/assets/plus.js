// Shared public controls. User copy and remote data go through textContent.
(() => {
  'use strict';
  const $=s=>document.querySelector(s),lang=()=>document.documentElement.lang;
  const t=(...a)=>a[{az:0,en:1,ru:2}[lang()]||0];
  function add(root,tag,value='',cls=''){
    const n=document.createElement(tag);n.className=cls;n.textContent=value;root?.append(n);return n;
  }
  const fail=()=>t('Əməliyyat alınmadı. Məlumatı yoxlayıb yenidən sına.','Check your input and try again.','Проверь данные и попробуй ещё раз.');
  function button(root,label,run,cls='sp-btn'){
    const b=add(root,'button',label,cls);b.type='button';
    b.onclick=async()=>{
      b.disabled=true;
      const status=b.nextElementSibling;
      if(status?.classList.contains('sp-error'))status.remove();
      try{await run(b);}catch(err){
        const warning=add(null,'span',err.detail||fail(),'sp-error');warning.role='alert';b.after(warning);
      }finally{b.disabled=false;}
    };
    return b;
  }
  function field(root,label,kind='text',max=1200){
    const wrap=add(root,'label',label,'sp-field'),el=add(wrap,kind==='textarea'?kind:'input');
    if(kind!=='textarea')el.type=kind;
    if(['text','textarea'].includes(kind))el.maxLength=max;
    return el;
  }
  async function post(op,input={}){
    const r=await fetch('/api/plus/'+op,{method:'POST',headers:{'Content-Type':'application/json',...window.SignalV3?.scopeHeaders?.()},body:JSON.stringify({lang:lang(),...input})});
    const data=await r.json();
    if(!r.ok||!data.ok){
      const detail=data.code==='profile'?t('Əvvəlcə açıq profil idxal et.','Import a public profile first.','Сначала импортируй профиль.'):
        data.code==='samples'?t('Ən azı 80 simvol əlavə et.','Add at least 80 characters.','Добавь минимум 80 символов.'):
        r.status===429?t('Sorğu limiti dolub. Bir az sonra sına.','Limit reached. Try again later.','Лимит исчерпан. Попробуй позже.'):
        r.status===410?t('Analizin vaxtı bitib. Profili yenidən idxal et.','Preview expired. Import again.','Срок истёк. Повтори импорт.'):fail();
      throw Object.assign(new Error(),{detail});
    }
    return data;
  }
  function event(stage){
    try{
      if(localStorage.getItem('signal.ga4.choice.v1')!=='yes')return;
      const key='ss.activity',last=JSON.parse(sessionStorage.getItem(key)||'{}');
      const session=Date.now()-last.at<1800000?last.session:crypto.randomUUID();
      sessionStorage.setItem(key,JSON.stringify({session,at:Date.now()}));
      void post('event',{stage,session}).catch(()=>{});
    }catch{}
  }
  function store(key,data){
    sessionStorage.setItem('ss.intent.'+key,JSON.stringify({data,until:Date.now()+1800000}));
  }
  function take(key){
    try{
      const k='ss.intent.'+key,v=JSON.parse(sessionStorage.getItem(k));sessionStorage.removeItem(k);
      return v?.until>Date.now()?v.data:null;
    }catch{return null;}
  }
  function transfer(d){
    const app=window.SignalApp;
    if(!app?.state.user){
      store('draft',d);
      if(app)app.enter('register');
      else if($('#home .ss-start'))$('#home .ss-start').click();
      else location.assign('/?lang='+lang()+'&auth=register');
      return;
    }
    const {dest,caption,platform}=d,title=caption.split('\n')[0].slice(0,100);
    if(dest==='plan')return window.SignalV3.openPlanDialog({title,caption,platform,format:'Post'});
    app.showView('studio');
    const select=$('#studio-platform');
    if([...select.options].some(x=>x.value===platform))select.value=platform;
    $('#studio-format').value='caption';
    $('#studio-brief').value=caption;
    app.renderStudioResult({source:'recommendation',generated:{title,caption,hook:'',hashtags:[]}});
    $('#studio-output').scrollIntoView({block:'center'});
  }
  function actions(root,caption,platform='Instagram'){
    if(!caption)return;
    button(root,'Studio ↗',()=>transfer({dest:'studio',caption,platform}));
    button(root,t('Təqvim','Calendar','Календарь')+' +',()=>transfer({dest:'plan',caption,platform}));
  }
  function profile(root,data){
    const box=add(root,'div','','sp-insight');box.dataset.noTranslate='';
    for(const note of data.findings)add(box,'p',note);
    add(box,'b',t('✦ Növbəti paylaşım üçün 3 ideya','✦ Three ideas for your next post','✦ Три идеи для следующего поста'));
    const list=add(box,'ol');data.ideas.forEach(idea=>add(list,'li',idea));
    add(box,'small',t('Hesab aç və nəticəni şəxsi iş məkanına köçür. 30 dəqiqə ərzində keçərlidir.','Sign up within 30 minutes to bring this analysis into your personal workspace.','Зарегистрируйся в течение 30 минут, чтобы перенести анализ в своё пространство.'));
    const btn=$('.trial-window .ss-start');
    btn.dataset.ticket=data.ticket;event('profile');
  }
  window.StudioPlus={support,$,lang,t,add,button,field,post,event,take,transfer,actions,profile,fail};
  function support(){
    const d=add(document.body,'dialog','','sp-dialog');d.dataset.noTranslate='';
    d.onclose=()=>d.remove();
    button(d,t('Bağla','Close','Закрыть')+' ×',()=>d.close(),'sp-link');
    add(d,'h2',t('Dəstəyə yaz','Contact support','Связаться с поддержкой'));
    const msg=field(d,t('Mesaj (8–1200 simvol). Şifrəni yazma.','Message (8–1200 characters). Omit passwords.','Сообщение (8–1200 символов). Не указывай пароль.'),'textarea');
    add(d,'small',t('Mesajın Formspree vasitəsilə dəstək komandasına e-poçtla da göndərilir.','Your message is also emailed to support via Formspree.','Сообщение также отправляется службе поддержки по электронной почте через Formspree.'));
    const sent=add(d,'p');sent.role='status';
    const send=button(d,t('Göndər','Send','Отправить'),async()=>{
      const {key}=await post('ticket',{text:msg.value});
      msg.value='';code.value=key;
      sent.textContent=t('Göndərildi. Cavab üçün şəxsi kodunu saxla (90 gün).','Sent. Save this private code to check the reply for 90 days.','Отправлено. Сохрани личный код для ответа на 90 дней.');
      code.select();send.hidden=true;
    });
    const code=field(d,t('Müraciət kodu','Ticket code','Код обращения'));
    const reply=add(d,'p');reply.role='status';
    button(d,t('Cavabı yoxla','Check reply','Проверить ответ'),async()=>{
      reply.textContent='';
      reply.textContent=(await post('lookup',{key:code.value})).reply||t('Hələ cavab yoxdur.','No reply yet.','Ответа пока нет.');
    });
    d.showModal();
  }
  let config={};
  window.addEventListener('signal:ready',()=>{
    const url=new URL(location.href);
    if(url.searchParams.get('google')==='ok'){url.searchParams.delete('google');history.replaceState(null,'',url);}
  });
  function render(){
    document.querySelectorAll('[data-sp-public]').forEach(n=>n.remove());
    function mark(n){n.dataset.spPublic='';n.dataset.noTranslate='';return n;}
    if(!document.body.hasAttribute('data-localized-page'))document.querySelectorAll('a[data-info]').forEach(a=>{
      a.dataset.noTranslate='';
      a.textContent=a.dataset.info==='/terms'?t('İstifadə şərtləri','Terms of use','Условия использования'):t('Məxfilik','Privacy','Конфиденциальность');
    });
    const footer=$('#site-footer')||$('footer')||$('body[data-information-page] main');
    if(footer)mark(button(footer,t('Dəstək','Support','Поддержка')+' ↗',support,'sp-link'));
    const nav=$('body[data-localized-page] header nav');
    if(nav&&!document.body.hasAttribute('data-information-page')){
      const link=mark(add(nav,'a',t('Planlar','Plans','Планы')));link.href='/?lang='+lang()+'#pricing';
    }
    if($('#auth-form')&&config.google){
      const link=mark(add(null,'a',t('Google ilə davam et','Continue with Google','Продолжить с Google'),'sp-btn sp-google'));
      link.href='/api/plus/google?lang='+lang();$('#auth-form').after(link);
    }
    if(!$('.after-tour'))return;
    const skip=mark(add($('.ss-switches'),'a',t('Keç ↓','Skip ↓','Далее ↓'),'sp-skip'));
    skip.href='#studio-preview';skip.onclick=e=>{e.preventDefault();$('#studio-preview').scrollIntoView({behavior:'instant'});};
    const panel=mark(add(null,'section','','sp-showcase'));panel.id='studio-preview';$('#pricing').before(panel);
    const deck=add(panel,'div','','sp-pair'),demo=add(deck,'article','','sp-tile');
    add(demo,'small',t('İŞ MƏKANI  /  NÜMUNƏ','WORKSPACE  /  SAMPLE','ОБЗОР  /  ПРИМЕР'));
    add(demo,'h3',t('Həftənin nəticələri','Your week in numbers','Итоги недели'));
    const metrics=add(demo,'div','','sp-kpis');
    [t('Paylaşım','Posts','Посты'),'Median ER',t('Baxış','Views','Просмотры')].forEach((title,i)=>{
      const item=add(metrics,'span',title);add(item,'b',['6','7.4%','48.2k'][i]);
    });
    const chart=$('.lp-chart')?.cloneNode(true);
    if(chart)demo.append(chart);
    button(demo,t('Paneli sına','Explore the dashboard','Открыть демо')+' ↗',()=>$('#home .ss-demo').click());
    const edit=add(deck,'article','','sp-tile sp-accent');
    add(edit,'small',t('MİMO  /  MƏTN AUDİTİ','MIMO  /  CAPTION AUDIT','МИМО  /  РЕДАКТОР'));
    add(edit,'h3',t('Eyni faktlar, daha aydın mətn','Same facts, clearer copy','Те же факты, яснее текст'));
    const example=add(edit,'p');example.role='status';
    const hint=add(edit,'small');
    const before=t('Salam. Bir xəbərimiz var. Şənbə Bakıda keramika dərsi olacaq. Gil qiymətə daxildir.','Hello. We have news. There is a pottery class in Baku on Saturday. Clay is included.','Привет! У нас новости. В субботу в Баку пройдёт урок керамики. Глина входит в стоимость.');
    const after=t('Şənbə Bakıda keramika dərsinə gəlmək istəyirsən? Gil qiymətə daxildir. Saatı öyrənmək üçün bizə yaz.','Want to try pottery in Baku on Saturday? Join our class. Clay is included. Message us for the time.','Хочешь попробовать керамику в Баку в субботу? Приходи на урок. Глина входит в стоимость. Напиши нам, чтобы узнать время.');
    let changed=false;
    function swap(b){
      example.textContent=changed?after:before;
      hint.textContent=changed?t('Sualla başlayır, konkret addımla bitir.','Opens with a question, ends with a clear action.','Начинается с вопроса, заканчивается призывом.'):t('Əsas xəbər üçüncü cümlədədir.','The news starts in sentence three.','Новость только в третьем предложении.');
      b.textContent=changed?t('Əvvəl','Before','До'):t('Sonra','After','После')+' ↗';
    }
    swap(button(edit,'',b=>{changed=!changed;swap(b);}));
    const reviews=config.reviews?.filter(r=>r.lang===lang())||[];
    if(reviews.length){
      add(panel,'h3',t('İstifadəçi rəyləri','Customer stories','Отзывы'));
      for(const r of reviews){const q=add(panel,'blockquote',r.text,'sp-tile');add(q,'strong',' — '+r.name);}
    }
    const box=mark(add($('#pricing'),'details','','sp-table'));
    add(box,'summary',t('Planları müqayisə et','Compare plans','Сравнить планы'));
    const table=add(box,'table');
    for(const [i,values] of [
      ['', 'Free','Go','Pro'],[t('Aylıq','Monthly','В месяц'),'$0','$9','$19'],
      [t('Gündəlik AI','Daily AI','ИИ в день'),10,100,400],
      [t('Profil sorğuları','Profile scans','Анализы'),t('1/gün','1/day','1/день'),t('3/saat','3/hour','3/час'),t('3/saat','3/hour','3/час')],
      [t('Paylaşım / sorğu','Posts / scan','Постов за раз'),5,25,25],
      [t('Lab, hesabatlar, CSV idxalı','Lab, reports, CSV import','Лаборатория, отчёты, импорт CSV'),'✓','✓','✓'],
      [t('Video, CSV/JSON ixracı','Video, CSV/JSON export','Видео, экспорт CSV/JSON'),'—','✓','✓'],
      [t('Komanda, biznes və agentlik','Team, business & agency','Команда, бизнес и агентство'),'—','—','✓']
    ].entries()){
      const row=add(table,'tr');values.forEach((v,j)=>add(row,i&&j?'td':'th',v));
    }
  }
  window.addEventListener('click',e=>{
    const node=e.target.closest?.('button,a');if(!node)return;
    if(node.dataset.ticket)try{store('profile',node.dataset.ticket);}catch{}
    if(node.matches('[data-offer]'))event('offer');
    if(node.matches('[data-auth=register],[data-offer]'))event('signup');
    if(node.matches('.ss-demo,[data-open-demo]'))event('demo');
    if(node.matches('#ga-choice [value=yes]'))setTimeout(()=>event('visit'));
  },true);
  window.addEventListener('signal-language-change',render);
  render();event('visit');
  if($('#auth-form'))fetch('/api/plus/public').then(r=>r.ok?r.json():null).then(d=>{if(d){config=d;render();}}).catch(()=>{});
  const url=new URL(location.href),google=url.searchParams.get('google');
  if(google&&google!=='ok'){
    url.searchParams.delete('google');history.replaceState(null,'',url);
    alert(google==='existing'?t('Hesab artıq mövcuddur. Əvvəlki giriş üsulunu seç.','Account exists. Use your previous login.','Уже есть аккаунт. Выбери прежний способ входа.'):fail());
  }
})();
