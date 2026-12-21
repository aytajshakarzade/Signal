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
