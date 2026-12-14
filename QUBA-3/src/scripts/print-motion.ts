const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(pointer: coarse)').matches;
let observer: IntersectionObserver | undefined;
let cleanups: Array<() => void> = [];
let currentMain: HTMLElement | null = null;
let scrollFrame = 0;

function splitTitle(el: HTMLElement) {
  if (el.dataset.splitReady) return;
  const tokens = (el.textContent || '').split(/(\s+)/);
  el.replaceChildren(...tokens.map((token) => {
    if (!token.trim()) return document.createTextNode(token);
    const word = document.createElement('span'); word.className = 'word';
    const inner = document.createElement('span'); inner.textContent = token; word.append(inner); return word;
  }));
  el.dataset.splitReady = 'true';
}
function reveal() {
  observer?.disconnect();
  document.querySelectorAll<HTMLElement>('[data-split]').forEach(splitTitle);
  if (reduced || !('IntersectionObserver' in window)) {
    document.querySelectorAll('.reveal').forEach((el) => el.classList.add('in')); return;
  }
  observer = new IntersectionObserver((entries, io) => entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    const node = entry.target as HTMLElement;
    const peers = node.parentElement?.querySelectorAll(':scope > .reveal');
    node.style.transitionDelay = `${Math.min(peers ? [...peers].indexOf(node) : 0, 5) * 75}ms`;
    node.classList.add('in'); io.unobserve(node);
  }), { threshold: .12, rootMargin: '0px 0px -4% 0px' });
  document.querySelectorAll<HTMLElement>('.reveal').forEach((el) => observer?.observe(el));
}
function initInkField() {
  const canvas = document.querySelector<HTMLCanvasElement>('[data-ink-field]');
  const ctx = canvas?.getContext('2d'); if (!canvas || !ctx || reduced) return () => {};
  let w=0,h=0,frame=0,clock=0,mx=-1,my=-1;
  const dpr=Math.min(devicePixelRatio||1,1.5);
  const resize=()=>{w=canvas.clientWidth;h=canvas.clientHeight;canvas.width=w*dpr;canvas.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);};
  const move=(e:PointerEvent)=>{const r=canvas.getBoundingClientRect();mx=e.clientX-r.left;my=e.clientY-r.top;};
  window.addEventListener('pointermove',move); const ro=new ResizeObserver(resize);ro.observe(canvas);resize();
  const points=Array.from({length:48},(_,i)=>({phase:i*2.41,r:14+Math.random()*30,orbit:45+Math.random()*Math.min(innerWidth*.2,200)}));
  const draw=()=>{clock+=.004;ctx.clearRect(0,0,w,h);const cx=mx<0?w*.72:mx,cy=my<0?h*.48:my;
    const glow=ctx.createRadialGradient(cx,cy,4,cx,cy,Math.max(w,h)*.55);glow.addColorStop(0,'rgba(38,56,244,.09)');glow.addColorStop(.55,'rgba(240,79,54,.045)');glow.addColorStop(1,'rgba(38,56,244,0)');ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
    points.forEach((p,i)=>{const a=p.phase+clock*(i%2?.8:-.5);const x=cx+Math.cos(a)*p.orbit,y=cy+Math.sin(a*1.13)*p.orbit*.58;ctx.beginPath();ctx.arc(x,y,1.2+(i%4)*.35,0,Math.PI*2);ctx.fillStyle=i%4===0?'rgba(240,79,54,.44)':'rgba(38,56,244,.35)';ctx.fill();if(i%5===0){ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(x,y);ctx.strokeStyle='rgba(38,56,244,.08)';ctx.lineWidth=.6;ctx.stroke();}});
    frame=requestAnimationFrame(draw);
  };frame=requestAnimationFrame(draw);
  return()=>{cancelAnimationFrame(frame);ro.disconnect();window.removeEventListener('pointermove',move);};
}
function initDrawing() {
  const canvas=document.querySelector<HTMLCanvasElement>('[data-drawing]');const board=canvas?.parentElement;const clear=document.querySelector<HTMLButtonElement>('[data-clear]');
  const ctx=canvas?.getContext('2d');if(!canvas||!board||!ctx)return()=>{};
  let w=0,h=0,drawing=false,last: {x:number;y:number}|null=null,ink=0;
  const colors=['#2638f4','#f04f36','#171716','#d2e821','#a38bf2'];const dpr=Math.min(devicePixelRatio||1,2);
  const resize=()=>{const old=document.createElement('canvas');old.width=canvas.width;old.height=canvas.height;old.getContext('2d')?.drawImage(canvas,0,0);w=board.clientWidth;h=board.clientHeight;canvas.width=w*dpr;canvas.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);if(old.width&&old.height)ctx.drawImage(old,0,0,old.width,old.height,0,0,w,h);};
  const pos=(e:PointerEvent)=>{const r=canvas.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top};};
  const down=(e:PointerEvent)=>{drawing=true;canvas.setPointerCapture(e.pointerId);last=pos(e);ink=(ink+1)%colors.length;ctx.beginPath();ctx.arc(last.x,last.y,2.1,0,Math.PI*2);ctx.fillStyle=colors[ink];ctx.fill();};
  const move=(e:PointerEvent)=>{if(!drawing||!last)return;const p=pos(e);ctx.beginPath();ctx.moveTo(last.x,last.y);ctx.quadraticCurveTo((last.x+p.x)/2,(last.y+p.y)/2,p.x,p.y);ctx.strokeStyle=colors[ink];ctx.lineWidth=3.4;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();last=p;};
  const up=()=>{drawing=false;last=null;};const erase=()=>ctx.clearRect(0,0,canvas.width,canvas.height);
  canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);clear?.addEventListener('click',erase);
  const ro=new ResizeObserver(resize);ro.observe(board);resize();
  return()=>{ro.disconnect();canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',up);clear?.removeEventListener('click',erase);};
}
function initCursor(){
  if(touch||reduced)return()=>{};const dot=document.querySelector<HTMLElement>('.cursor-dot');const ring=document.querySelector<HTMLElement>('.cursor-ring');if(!dot||!ring)return()=>{};
  let x=innerWidth/2,y=innerHeight/2,tx=x,ty=y,frame=0;const move=(e:MouseEvent)=>{tx=e.clientX;ty=e.clientY;};window.addEventListener('mousemove',move);
  const tick=()=>{x+=(tx-x)*.22;y+=(ty-y)*.22;dot.style.left=`${tx}px`;dot.style.top=`${ty}px`;ring.style.left=`${x}px`;ring.style.top=`${y}px`;frame=requestAnimationFrame(tick);};frame=requestAnimationFrame(tick);
  const targets=document.querySelectorAll<HTMLElement>('a,button,[data-work-card],.drawing-board');const on=()=>ring.classList.add('hover'),off=()=>ring.classList.remove('hover');targets.forEach((el)=>{el.addEventListener('pointerenter',on);el.addEventListener('pointerleave',off);});
  return()=>{cancelAnimationFrame(frame);window.removeEventListener('mousemove',move);targets.forEach((el)=>{el.removeEventListener('pointerenter',on);el.removeEventListener('pointerleave',off);});};
}
function initFilters(){
  const filters=document.querySelectorAll<HTMLButtonElement>('[data-filter]');filters.forEach((button)=>button.addEventListener('click',()=>{filters.forEach((f)=>{f.classList.remove('active');f.setAttribute('aria-pressed','false');});button.classList.add('active');button.setAttribute('aria-pressed','true');const key=button.dataset.filter;document.querySelectorAll<HTMLElement>('[data-work-card]').forEach((card)=>card.classList.toggle('is-hidden',key!=='all'&&card.dataset.category!==key));}));
  document.querySelectorAll<HTMLElement>('[data-work-card]').forEach((card)=>{const visual=card.querySelector<HTMLElement>('.work-image');if(!visual||touch)return;card.addEventListener('pointermove',(e)=>{const r=visual.getBoundingClientRect();const dx=(e.clientX-r.left)/r.width-.5,dy=(e.clientY-r.top)/r.height-.5;visual.style.transform=`perspective(850px) rotateX(${-dy*4}deg) rotateY(${dx*5}deg)`;});card.addEventListener('pointerleave',()=>visual.style.transform='');});
}
function initPage(){
  const nav=document.querySelector<HTMLElement>('.masthead');const toggle=document.querySelector<HTMLButtonElement>('.nav-toggle');
  const toggleMenu=()=>{const opened=nav?.classList.toggle('nav-open')??false;toggle?.setAttribute('aria-expanded',String(opened));};
  const closeMenu=()=>nav?.classList.remove('nav-open');
  toggle?.addEventListener('click',toggleMenu);const links=nav?.querySelectorAll('nav a')??[];links.forEach((a)=>a.addEventListener('click',closeMenu));
  const update=()=>{const max=document.documentElement.scrollHeight-innerHeight;const progress=max>0?scrollY/max:0;const meter=document.querySelector<HTMLElement>('.read-progress span');if(meter)meter.style.width=`${progress*100}%`;nav?.classList.toggle('scrolled',scrollY>75);};
  const onScroll=()=>{if(scrollFrame)return;scrollFrame=requestAnimationFrame(()=>{update();scrollFrame=0;});};
  window.addEventListener('scroll',onScroll,{passive:true});update();
  const timer=window.setTimeout(()=>document.querySelector('.intro-loader')?.classList.add('done'),reduced?30:780);
  return()=>{window.removeEventListener('scroll',onScroll);if(scrollFrame)cancelAnimationFrame(scrollFrame);window.clearTimeout(timer);toggle?.removeEventListener('click',toggleMenu);links.forEach((a)=>a.removeEventListener('click',closeMenu));};
}
function boot(){const main=document.querySelector<HTMLElement>('main');if(main&&main===currentMain)return;currentMain=main;cleanups.forEach((fn)=>fn());cleanups=[];reveal();cleanups.push(initInkField(),initDrawing(),initCursor());initFilters();const pageCleanup=initPage();if(pageCleanup)cleanups.push(pageCleanup);}
boot();document.addEventListener('astro:page-load',boot);
