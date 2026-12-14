const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
let cleanupCanvases: Array<() => void> = [];
let revealObserver: IntersectionObserver | undefined;
let rafScroll = 0;
let booted = false;
let lastMain: HTMLElement | null = null;

function splitHeading(el: HTMLElement) {
  if (el.dataset.splitReady) return;
  const parts = (el.textContent || '').split(/(\s+)/);
  el.replaceChildren(...parts.map((part) => {
    if (!part.trim()) return document.createTextNode(part);
    const word = document.createElement('span');
    word.className = 'word';
    const inner = document.createElement('span');
    inner.textContent = part;
    word.append(inner);
    return word;
  }));
  el.dataset.splitReady = '1';
}

function initReveal() {
  revealObserver?.disconnect();
  document.querySelectorAll<HTMLElement>('[data-split]').forEach(splitHeading);
  if (reduceMotion || !('IntersectionObserver' in window)) {
    document.querySelectorAll('.reveal').forEach((node) => node.classList.add('in'));
    return;
  }
  revealObserver = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const node = entry.target as HTMLElement;
      const siblings = node.parentElement?.querySelectorAll(':scope > .reveal');
      const index = siblings ? Array.from(siblings).indexOf(node) : 0;
      node.style.transitionDelay = `${Math.min(index, 5) * 85}ms`;
      node.classList.add('in');
      observer.unobserve(node);
    }
  }, { threshold: 0.12, rootMargin: '0px 0px -5% 0px' });
  document.querySelectorAll<HTMLElement>('.reveal').forEach((node) => revealObserver?.observe(node));
}

function initHeroCanvas() {
  const canvas = document.querySelector<HTMLCanvasElement>('[data-particles]');
  if (!canvas || reduceMotion) return () => {};
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  let width = 0, height = 0, frame = 0;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.7);
  let mouse = { x: -999, y: -999 };
  const count = window.innerWidth < 700 ? 38 : 82;
  const points = Array.from({ length: count }, () => ({
    x: Math.random(), y: Math.random(), vx: (Math.random() - .5) * .00027, vy: (Math.random() - .5) * .00027,
    r: Math.random() * 1.8 + .5, phase: Math.random() * 6.28,
  }));
  const resize = () => { width = canvas.clientWidth; height = canvas.clientHeight; canvas.width = width * dpr; canvas.height = height * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  const move = (e: MouseEvent) => { const rect = canvas.getBoundingClientRect(); mouse = { x: e.clientX - rect.left, y: e.clientY - rect.top }; };
  const leave = () => { mouse = { x: -999, y: -999 }; };
  canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerleave', leave);
  const observer = new ResizeObserver(resize); observer.observe(canvas); resize();
  const draw = (time: number) => {
    ctx.clearRect(0, 0, width, height);
    const px = points.map((p) => ({ x: p.x * width, y: p.y * height }));
    for (let i = 0; i < points.length; i++) {
      const p = points[i], q = px[i];
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > 1) p.vx *= -1;
      if (p.y < 0 || p.y > 1) p.vy *= -1;
      const dx = q.x - mouse.x, dy = q.y - mouse.y, distance = Math.hypot(dx, dy);
      if (distance < 150 && distance > 0) { p.x += dx / width * .0005; p.y += dy / height * .0005; }
      const pulse = .48 + Math.sin(time * .001 + p.phase) * .28;
      ctx.beginPath(); ctx.arc(q.x, q.y, p.r * (distance < 130 ? 2 : 1), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(202,255,66,${pulse})`; ctx.fill();
      for (let j = i + 1; j < points.length; j++) {
        const r = px[j], dist = Math.hypot(q.x - r.x, q.y - r.y);
        if (dist < 112) { ctx.strokeStyle = `rgba(202,255,66,${(1 - dist / 112) * .18})`; ctx.lineWidth = .6; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(r.x, r.y); ctx.stroke(); }
      }
      if (distance < 170) { ctx.strokeStyle = `rgba(255,92,53,${(1-distance/170)*.32})`; ctx.beginPath(); ctx.moveTo(q.x,q.y); ctx.lineTo(mouse.x,mouse.y); ctx.stroke(); }
    }
    frame = requestAnimationFrame(draw);
  };
  frame = requestAnimationFrame(draw);
  return () => { cancelAnimationFrame(frame); observer.disconnect(); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerleave', leave); };
}

function initLabCanvas() {
  const canvas = document.querySelector<HTMLCanvasElement>('[data-lab-canvas]');
  const wrap = canvas?.closest<HTMLElement>('.lab-canvas-wrap');
  if (!canvas || !wrap) return () => {};
  const ctx = canvas.getContext('2d'); if (!ctx) return () => {};
  let width=0,height=0,frame=0,time=0, seed=Math.random()*1000;
  let pointer={x:.5,y:.5,active:false};
  const dpr=Math.min(window.devicePixelRatio||1,1.5);
  const coordX=document.querySelector<HTMLElement>('[data-x]'), coordY=document.querySelector<HTMLElement>('[data-y]');
  const resize=()=>{width=wrap.clientWidth;height=wrap.clientHeight;canvas.width=width*dpr;canvas.height=height*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);};
  const move=(e:PointerEvent)=>{const r=wrap.getBoundingClientRect();pointer={x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height,active:true};if(coordX)coordX.textContent=String(Math.round(pointer.x*999)).padStart(3,'0');if(coordY)coordY.textContent=String(Math.round(pointer.y*999)).padStart(3,'0');};
  const leave=()=>{pointer.active=false;};
  const reset=()=>{seed=Math.random()*1000;if(reduceMotion)draw();};
  wrap.addEventListener('pointermove',move);wrap.addEventListener('pointerleave',leave);
  const button=document.querySelector<HTMLButtonElement>('[data-reset]');button?.addEventListener('click',reset);
  const observer=new ResizeObserver(resize);observer.observe(wrap);resize();
  const draw=()=>{
    time += reduceMotion ? 0.001 : 0.009;ctx.clearRect(0,0,width,height);
    const cx=width*(.5+(pointer.x-.5)*.3),cy=height*(.5+(pointer.y-.5)*.3);
    const gradient=ctx.createRadialGradient(cx,cy,2,width*.48,height*.52,Math.max(width,height)*.72);
    gradient.addColorStop(0,'#303a24');gradient.addColorStop(.47,'#192018');gradient.addColorStop(1,'#111515');ctx.fillStyle=gradient;ctx.fillRect(0,0,width,height);
    const rows=window.innerWidth<700?19:26,cols=window.innerWidth<700?21:34;
    for(let row=0;row<rows;row++){
      ctx.beginPath();
      for(let col=0;col<=cols;col++){
        const x=(col/cols)*width;
        const baseY=(row/(rows-1))*height;
        const dx=(x-cx)/width,dy=(baseY-cy)/height;
        const ripple=Math.sin((dx*7+dy*5)*3+time+seed)*13;
        const wave=Math.sin(col*.34+row*.19+time*1.3+seed)*6;
        const influence=pointer.active?Math.exp(-(dx*dx+dy*dy)*9)*45:0;
        const y=baseY+ripple+wave-influence;
        if(col===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
      }
      const alpha=.09+(row%6)*.018;
      ctx.strokeStyle=row%5===0?`rgba(202,255,66,${alpha+.16})`:`rgba(230,241,209,${alpha})`;
      ctx.lineWidth=row%5===0?1.1:.65;ctx.stroke();
    }
    for(let i=0;i<42;i++){
      const px=((Math.sin(i*17.13+seed)*.5+.5)*width+time*(i%3+1)*2)%width;
      const py=((Math.cos(i*7.37+seed)*.5+.5)*height+Math.sin(time+i)*12)%height;
      const d=Math.hypot(px-cx,py-cy);ctx.fillStyle=d<110?'rgba(202,255,66,.85)':'rgba(202,255,66,.27)';ctx.fillRect(px,py,1.5,1.5);
    }
    if(!reduceMotion) frame=requestAnimationFrame(draw);
  };
  frame=requestAnimationFrame(draw);
  return()=>{cancelAnimationFrame(frame);observer.disconnect();wrap.removeEventListener('pointermove',move);wrap.removeEventListener('pointerleave',leave);button?.removeEventListener('click',reset);};
}

function initPointer() {
  if (coarsePointer || reduceMotion) return;
  const core=document.querySelector<HTMLElement>('.pointer-core');
  const orbit=document.querySelector<HTMLElement>('.pointer-orbit');
  const label=document.querySelector<HTMLElement>('.cursor-label');
  if(!core||!orbit)return;
  let x=innerWidth/2,y=innerHeight/2,tx=x,ty=y,frame=0;
  const move=(e:MouseEvent)=>{tx=e.clientX;ty=e.clientY;};
  const animate=()=>{x+=(tx-x)*.24;y+=(ty-y)*.24;core.style.left=`${tx}px`;core.style.top=`${ty}px`;orbit.style.left=`${x}px`;orbit.style.top=`${y}px`;if(label){label.style.left=`${tx+18}px`;label.style.top=`${ty+17}px`;}frame=requestAnimationFrame(animate);};
  window.addEventListener('mousemove',move);frame=requestAnimationFrame(animate);
  const targets=document.querySelectorAll<HTMLElement>('a,button,[data-project],.lab-canvas-wrap');
  const enter=()=>{orbit.classList.add('is-hover');}; const leave=()=>{orbit.classList.remove('is-hover');};
  targets.forEach((el)=>{el.addEventListener('pointerenter',enter);el.addEventListener('pointerleave',leave);});
  document.querySelectorAll<HTMLElement>('.lab-canvas-wrap').forEach((el)=>{el.addEventListener('pointerenter',()=>label?.classList.add('is-visible'));el.addEventListener('pointerleave',()=>label?.classList.remove('is-visible'));});
  return()=>{cancelAnimationFrame(frame);window.removeEventListener('mousemove',move);targets.forEach((el)=>{el.removeEventListener('pointerenter',enter);el.removeEventListener('pointerleave',leave);});};
}

function initInteractions() {
  const filters=document.querySelectorAll<HTMLButtonElement>('[data-filter]');
  filters.forEach((filter)=>filter.addEventListener('click',()=>{
    filters.forEach((f)=>{f.classList.remove('is-active');f.setAttribute('aria-pressed','false');});
    filter.classList.add('is-active');filter.setAttribute('aria-pressed','true');
    const key=filter.dataset.filter;
    document.querySelectorAll<HTMLElement>('[data-project]').forEach((card)=>{
      const matches=key==='all'||card.dataset.category===key;
      card.classList.toggle('is-hidden',!matches);
    });
  }));
  document.querySelectorAll<HTMLElement>('[data-tilt]').forEach((card)=>{
    const visual=card.querySelector<HTMLElement>('.project-visual');if(!visual||coarsePointer)return;
    card.addEventListener('pointermove',(e)=>{const r=visual.getBoundingClientRect();const dx=(e.clientX-r.left)/r.width-.5;const dy=(e.clientY-r.top)/r.height-.5;visual.style.transform=`perspective(900px) rotateX(${-dy*5}deg) rotateY(${dx*6}deg) scale(1.015)`;});
    card.addEventListener('pointerleave',()=>{visual.style.transform='';});
  });
  document.querySelectorAll<HTMLElement>('.magnetic').forEach((el)=>{
    if(coarsePointer)return;
    el.addEventListener('pointermove',(e)=>{const r=el.getBoundingClientRect();const dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2;el.style.transform=`translate(${dx*.12}px,${dy*.16}px)`;});
    el.addEventListener('pointerleave',()=>{el.style.transform='';});
  });
  const menu=document.querySelector<HTMLButtonElement>('.menu-button');const bar=document.querySelector<HTMLElement>('.topbar');
  menu?.addEventListener('click',()=>{const open=bar?.classList.toggle('nav-open')??false;menu.setAttribute('aria-expanded',String(open));});
  bar?.querySelectorAll('nav a').forEach((a)=>a.addEventListener('click',()=>bar.classList.remove('nav-open')));
  const update=()=>{const max=document.documentElement.scrollHeight-innerHeight;const progress=max>0?scrollY/max:0;const meter=document.querySelector<HTMLElement>('.scroll-meter span');if(meter)meter.style.width=`${progress*100}%`;bar?.classList.toggle('is-scrolled',scrollY>90);};
  window.addEventListener('scroll',()=>{if(rafScroll)return;rafScroll=requestAnimationFrame(()=>{update();rafScroll=0;});},{passive:true});update();
  const loader=document.querySelector<HTMLElement>('.loader');window.setTimeout(()=>loader?.classList.add('is-done'),reduceMotion?30:850);
}

function boot() {
  const main = document.querySelector<HTMLElement>('main');
  if (main && main === lastMain) return;
  lastMain = main;
  cleanupCanvases.forEach((cleanup)=>cleanup());cleanupCanvases=[];
  initReveal();
  cleanupCanvases.push(initHeroCanvas(),initLabCanvas());
  const cleanupPointer=initPointer();if(cleanupPointer)cleanupCanvases.push(cleanupPointer);
  initInteractions();
  booted=true;
}

if(!booted)boot();
document.addEventListener('astro:page-load',boot);
