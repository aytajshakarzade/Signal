// One on-demand WebGL surface for all secondary illustrations.
(() => {
  const find = selector => document.querySelector(selector);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  let engine, current, frame, start, last, x, y, spin, pulse;
  function stop() {
    cancelAnimationFrame(frame);
    current?.classList.remove('rendering');
    current = null;
    canvas.remove();
  }
  function animate(now) {
    if (!current || document.hidden || motion.matches || !canvas.clientWidth ||
        now - start > 2400 || current.getBoundingClientRect().bottom < 0) return stop();
    const t = (now-start)/1000;
    if (now-last >= 32) {
      engine({p:Number(current.dataset.pose), t, x, y, spin:spin*Math.PI*(1-Math.cos(Math.min(t,1)*Math.PI)),
        burst:pulse*Math.min(1,t*1.35),elapsed:now-last});
      last=now;
      current.classList.add('rendering');
    }
    frame=requestAnimationFrame(animate);
  }
  async function activate(button, clicked) {
    if (motion.matches) return;
    if (current !== button) {
      stop();
      current=button;
      x=y=0;
      button.append(canvas);
    }
    try {
      const {createStudio}=await import('/assets/signal-3d.js?v=1');
      if (button !== current) return;
      engine ||= createStudio(canvas);
      if (!engine) return stop();
      cancelAnimationFrame(frame);
      start=performance.now();
      last=start-33;
      spin=pulse=Number(clicked);
      frame=requestAnimationFrame(animate);
    } catch { stop(); }
  }
  canvas.addEventListener('webglcontextlost',()=>{ engine=null; stop(); });
  document.addEventListener('visibilitychange',()=>{ if(document.hidden) stop(); });

  function mount(parent, pose) {
    if (!parent) return;
    const button=document.createElement('button');
    button.className='orbit-model';
    button.type='button';
    button.dataset.noTranslate='';
    button.innerHTML='<img alt="" loading="lazy" draggable="false">';
    function label() {
      button.setAttribute('aria-label',({en:'Spin 3D model',ru:'Вращать 3D-модель'})[document.documentElement.lang] || '3D modeli fırlat');
      button.disabled=motion.matches;
      if (motion.matches) button.setAttribute('aria-hidden','true');
      else button.removeAttribute('aria-hidden');
    }
    label();
    motion.addEventListener('change',label);
    new MutationObserver(label).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
    button.onpointerenter=e=>{ if(e.pointerType==='mouse') activate(button,false); };
    button.onpointermove=e=>{
      if(current!==button) return;
      const box=button.getBoundingClientRect();
      x=(e.clientX-box.left)/box.width*2-1;
      y=(e.clientY-box.top)/box.height*2-1;
    };
    button.onclick=()=>activate(button,true);
    return (target=parent,index=pose)=>{
      if(current===button) stop();
      button.dataset.pose=index;
      button.firstChild.src='/assets/mimo-'+index+'.webp';
      target.append(button);
    };
  }
  const bar=find('.workspace-topbar');
  if(bar) {
    const place=mount(bar,0);
    const update=()=>{
      const view=find('.workspace-page.is-active')?.id.slice(5);
      if(!view || bar.dataset.section===view) return;
      const pose=['calendar','library','campaigns','workspace','team'].includes(view)?2:
        ['trends','connections','reports','competitors','admin','lab'].includes(view)?1:0;
      bar.dataset.section=view;
      bar.dataset.pose=pose;
      place(view==='overview'?find('.overview-welcome'):bar,pose);
    };
    const observer=new MutationObserver(update);
    document.querySelectorAll('.workspace-page').forEach(el=>observer.observe(el,{attributes:true,attributeFilter:['class']}));
    update();
  }
  for(const [selector,pose] of [
    ['#signal-approach',1], ['#studio-feature',0], ['#calendar-feature',2],
    ['#predictor .lp-head',1], ['html[data-public-page=how] #how .lp-head',2],
    ['html[data-public-page=features] #features .lp-head',0], ['main .intro',location.pathname.includes('engagement')?1:0],
    ['.ss-english .guide',2]
  ]) mount(find(selector),pose)?.();
})();

// Small, section-specific motion studies shared by navigation and card badges.
(() => {
  const root=document.querySelector('#workspace-view');
  if(!root)return;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const themes={
    overview:['#8855ff','rotateY(180deg) scale(.8)'],
    lab:['#0aaebe','rotate(-24deg) translateY(-3px)'],
    studio:['#965aff','rotate(90deg) scale(1.32)'],
    calendar:['#00a69c','rotateX(-100deg)'],
    trends:['#ff6977','translate(4px,-5px) skewX(-12deg)'],
    connections:['#5278fa','rotateY(-42deg) translateX(5px)'],
    reports:['#8550ff','scaleY(1.55) translateY(-2px)'],
    library:['#ff9138','rotateY(-62deg) translateX(-4px)'],
    campaigns:['#f1519c','rotate(-18deg) scale(1.32)'],
    brand:['#8653ff','rotate(45deg) scale(.78)'],
    competitors:['#4877f9','rotateY(180deg) translateX(-3px)'],
    workspace:['#198fcb','translateY(-5px) rotateY(40deg)'],
    team:['#06a881','scaleX(1.32) rotate(-8deg)'],
    rewards:['#fa615f','translateY(-7px) rotate(14deg)'],
    billing:['#8f51e8','rotateY(360deg)'],
    settings:['#6972a1','rotate(110deg)'],
    admin:['#5666ce','rotateY(-90deg) scale(.85)'],
    assistant:['#8e47fb','translateY(-6px) rotate(-16deg)']
  };
  const cards='.workspace-card,.kpi-card,.result-card,.buddy-settings-card,.v3-card,.billing-plan-card';
  const links='.side-link,.v3-menu-item';
  const targets=cards+','+links;
  const shortcuts=['library','reports','connections','studio'];
  const headings={'ov-upcoming-title':'calendar','ov-brief-title':'trends','ov-platforms-title':'reports','ov-ideas-title':'studio','v4-next-title':'assistant','onboarding-title':'overview'};
  const icons=new Map([...root.querySelectorAll('.side-link[data-view]')].map(el=>[el.dataset.view,el.querySelector('svg')]));
  function decorate(el){
    if(el.hasAttribute('data-depth') && (el.matches(links)||el.querySelector('.facet')))return;
    const isKpi=el.matches('.kpi-card');
    const title=el.querySelector('h2,h3,.billing-plan-label');
    let name=el.dataset.view || headings[title?.id] || el.closest('.workspace-page')?.id.slice(5);
    if(isKpi && el.closest('.overview-kpis')){
      name=shortcuts[[...el.parentElement.children].indexOf(el)];
      if(!name)return;
      el.tabIndex=0;
      el.setAttribute('role','link');
      el.onclick=()=>window.SignalApp.showView(name);
      el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();el.click();}};
    }
    if(!themes[name])return;
    el.dataset.depth=name;
    el.style.setProperty('--glaze',themes[name][0]);
    if(el.matches(links) || (!isKpi&&!title))return;
    const badge=document.createElement('span');
    badge.className='facet';badge.setAttribute('aria-hidden','true');
    if(name==='assistant') badge.innerHTML='<img src="/assets/mimo-star.svg" alt="">';
    else if(icons.get(name))badge.append(icons.get(name).cloneNode(true));
    else badge.innerHTML='<svg viewBox="0 0 24 24"><path d="M12 2 21 6v6q0 6-9 10-9-4-9-10V6Z M8 12l3 3 5-6"/></svg>';
    if(isKpi)el.append(badge);
    else title.prepend(badge);
  }
  function scan(node){
    if(node.nodeType!==1)return;
    if(node.matches(targets))decorate(node);
    node.querySelectorAll(targets).forEach(decorate);
    if(node.matches('h2,h3') || node.querySelector('h2,h3')){
      const host=node.closest(cards);
      if(host)decorate(host);
    }
  }
  scan(root);
  new MutationObserver(changes=>{
    for(const change of changes)change.addedNodes.forEach(scan);
  }).observe(root,{subtree:true,childList:true});

  // Animate the working elements of the selected view once, including late API results.
  const entrances={
    overview:['.kpi-card','translateY(28px) rotateX(-35deg)'],
    studio:['.studio-layout .workspace-card','rotateY(-18deg) translateX(-22px)'],
    lab:['.lab-steps button','translateX(-24px) rotateX(42deg)'],
    calendar:['.calendar-agenda>*,.v3-advanced','rotateX(-75deg)'],
    library:['tbody tr,.library-toolbar','translateY(-18px) rotateX(26deg)'],
    connections:['.chip,.scrape-kpis>*','scale(.4) rotate(-14deg)'],
    reports:['.v4-cmp,.bar-list li','scaleX(.14)'],
    campaigns:['.record-list>*,.filter-grid>*','translateX(-28px) rotateY(38deg)'],
    trends:['.trend-results>*,.segmented button','translate(-12px,26px) skewX(-15deg)'],
    competitors:['.record-grid>*,.filter-grid>*','rotateY(54deg) scale(.86)'],
    brand:['.settings-grid>*','rotateZ(-5deg) translateY(20px)'],
    billing:['.billing-plan-card','rotateY(-48deg) translateZ(-65px)'],
    workspace:['.v3-stack>*,.v3-state-icon','translateZ(-90px) rotateX(20deg)'],
    team:['.feature-gate-points>*,.team-manager-card','translateX(25px) scale(.9)'],
    rewards:['.reward-milestones>*,.reward-total','translateY(20px) rotate(-12deg) scale(.6)'],
    settings:['.settings-intro-icon,.account-form-icon,.buddy-settings-avatar','rotate(-110deg) scale(.55)'],
    admin:['.kpi-card,tbody tr','translateY(12px) scaleX(.88)'],
    assistant:['.assistant-message','translateY(18px) rotateX(24deg)']
  };
  let currentView,seen=new WeakSet(),pending;
  function reveal(){
    pending=null;
    if(reduce.matches || !document.body.classList.contains('in-workspace'))return;
    const view=root.querySelector('.workspace-page.is-active');
    const spec=entrances[view?.id.slice(5)];
    if(!spec)return;
    if(view!==currentView){currentView=view;seen=new WeakSet();}
    let count=0;
    for(const item of view.querySelectorAll(spec[0])){
      if(seen.has(item)||!item.getClientRects().length)continue;
      seen.add(item);
      if(count>=12)continue;
      const origin=view.id==='view-calendar'?'center top':view.id==='view-reports'?'left center':'center';
      item.animate([{transform:'perspective(950px) '+spec[1],opacity:.2,transformOrigin:origin},
        {transform:'perspective(950px) translateZ(0)',opacity:1,transformOrigin:origin}],
        {duration:510,delay:count++*48,fill:'backwards',easing:'cubic-bezier(.18,.82,.23,1)'});
    }
  }
  const queue=()=>{if(!pending)pending=requestAnimationFrame(reveal);};
  const views=new MutationObserver(queue);
  views.observe(document.body,{attributes:true,attributeFilter:['class']});
  root.querySelectorAll('.workspace-page').forEach(el=>views.observe(el,{attributes:true,attributeFilter:['class']}));
  new MutationObserver(changes=>{
    if(changes.some(c=>c.addedNodes.length&&c.target.closest?.('.workspace-page.is-active')))queue();
  }).observe(root,{childList:true,subtree:true});
  queue();
  function play(el){
    if(reduce.matches)return;
    const icon=el.querySelector('.facet>*,.side-icon svg');
    if(!icon||!themes[el.dataset.depth])return;
    icon.getAnimations().forEach(a=>a.cancel());
    icon.animate([{transform:'none'},{transform:themes[el.dataset.depth][1],offset:.55},{transform:'none'}],
      {duration:680,easing:'cubic-bezier(.22,.7,.28,1)'});
  }
  function interact(e){
    const bar=e.target.closest('.bar-chart-col');
    if(bar) {
      const chart=bar.parentElement;
      chart.dataset.value=bar.dataset.readout;
      chart.querySelector('.selected')?.classList.remove('selected');
      bar.classList.add('selected');
    }
    const el=e.target.closest(targets);
    if(el && !el.contains(e.relatedTarget))play(el);
  }
  root.addEventListener('pointerover',interact);
  root.addEventListener('focusin',interact);
  let active,raf;
  function clear(){
    cancelAnimationFrame(raf);
    if(!active)return;
    active.classList.remove('floating');
    for(const key of ['--rx','--ry','--light-x','--light-y'])active.style.removeProperty(key);
    active=null;
  }
  root.addEventListener('pointermove',e=>{
    if(reduce.matches||e.pointerType!=='mouse')return;
    const el=e.target.closest(targets);
    if(el!==active)clear();
    if(!el||el.matches(':focus-within:has(input,textarea,select)')||el.querySelector('dialog[open],details[open]'))return;
    active=el;
    cancelAnimationFrame(raf);
    raf=requestAnimationFrame(()=>{
      const rect=el.getBoundingClientRect();
      const x=(e.clientX-rect.left)/rect.width,y=(e.clientY-rect.top)/rect.height;
      const angle=el.matches(links)?22:Math.min(11,3000/Math.max(rect.width,rect.height));
      el.style.setProperty('--rx',(0.5-y)*angle+'deg');
      el.style.setProperty('--ry',(x-.5)*angle+'deg');
      el.style.setProperty('--light-x',x*100+'%');
      el.style.setProperty('--light-y',y*100+'%');
      el.classList.add('floating');
    });
  },{passive:true});
  root.addEventListener('pointerleave',clear);
  root.addEventListener('pointerdown',clear);
  root.addEventListener('focusin',clear);
  document.addEventListener('scroll',clear,{capture:true,passive:true});
})();
