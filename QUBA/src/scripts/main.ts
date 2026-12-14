// QUBA — front-end interactions. Runs per page view (initial load + after
// Astro view-transition navigations). A `booted` flag prevents double-binding
// when both DOMContentLoaded and astro:page-load fire on the first load.

const isReduced = () =>
  document.documentElement.getAttribute('data-anim') === 'reduced' ||
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const isTouch = () => window.matchMedia('(hover: none), (pointer: coarse)').matches;

/* ---------- Reveal on scroll ---------- */
function bindReveals() {
  const els = document.querySelectorAll<HTMLElement>(
    '.reveal, .reveal-left, .reveal-scale, [data-hero-line], .draw-line'
  );
  if (!els.length) return;
  if (isReduced()) {
    els.forEach((e) => e.classList.add('in'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add('in');
          io.unobserve(en.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
  );
  els.forEach((e) => io.observe(e));
}

/* ---------- Skill bar fill ---------- */
function bindSkills() {
  const wrap = document.querySelector<HTMLElement>('.skills');
  if (!wrap) return;
  if (isReduced()) {
    wrap.querySelectorAll<HTMLElement>('[data-fill]').forEach((b) => {
      const lvl = (b.closest('[data-skill]') as HTMLElement)?.dataset.skill || '0';
      b.style.width = lvl + '%';
    });
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          const lvl = (en.target as HTMLElement).dataset.skill || '0';
          en.target.querySelectorAll<HTMLElement>('[data-fill]').forEach((b) => (b.style.width = lvl + '%'));
          io.unobserve(en.target);
        }
      });
    },
    { threshold: 0.3 }
  );
  io.observe(wrap);
}

/* ---------- Hero rotating words ---------- */
function bindWords() {
  const box = document.querySelector<HTMLElement>('[data-words]');
  if (!box) return;
  const words = Array.from(box.querySelectorAll<HTMLElement>('[data-word]'));
  if (words.length < 2) return;
  if (isReduced()) {
    words.forEach((w, idx) => (w.style.display = idx === 0 ? '' : 'none'));
    return;
  }
  words.forEach((w) => {
    w.style.transition = 'opacity .5s var(--ease), transform .5s var(--ease)';
    w.style.position = 'absolute';
  });
  box.style.position = 'relative';
  box.style.minHeight = '1.3em';
  let i = 0;
  setInterval(() => {
    const cur = words[i];
    const next = words[(i + 1) % words.length];
    cur.style.opacity = '0';
    cur.style.transform = 'translateY(-10px)';
    next.style.display = '';
    next.style.opacity = '0';
    next.style.transform = 'translateY(10px)';
    requestAnimationFrame(() => {
      next.style.opacity = '1';
      next.style.transform = 'none';
    });
    setTimeout(() => (cur.style.display = 'none'), 500);
    i = (i + 1) % words.length;
  }, 1900);
}

/* ---------- Parallax ---------- */
function bindParallax() {
  const items = Array.from(document.querySelectorAll<HTMLElement>('.parallax'));
  if (!items.length || isReduced()) return;
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const vh = window.innerHeight;
      items.forEach((el) => {
        const speed = parseFloat(el.dataset.speed || '0.05');
        const rect = el.getBoundingClientRect();
        const center = rect.top + rect.height / 2;
        const offset = (center - vh / 2) * -speed;
        el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
      });
      ticking = false;
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

/* ---------- Magnetic buttons ---------- */
function bindMagnetic() {
  if (isReduced() || isTouch()) return;
  document.querySelectorAll<HTMLElement>('.magnetic').forEach((el) => {
    const strength = 0.35;
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left - r.width / 2;
      const y = e.clientY - r.top - r.height / 2;
      el.style.transform = `translate(${x * strength}px, ${y * strength}px)`;
    });
    el.addEventListener('pointerleave', () => {
      el.style.transform = 'translate(0,0)';
    });
  });
}

/* ---------- Custom cursor ---------- */
function bindCursor() {
  if (isTouch() || document.documentElement.classList.contains('cursor-off')) return;
  const dot = document.querySelector<HTMLElement>('.cursor-dot');
  const ring = document.querySelector<HTMLElement>('.cursor-ring');
  if (!dot || !ring) return;
  if (isReduced()) {
    dot.style.display = 'none';
    ring.style.display = 'none';
    return;
  }
  let mx = window.innerWidth / 2,
    my = window.innerHeight / 2;
  let rx = mx,
    ry = my;
  window.addEventListener('pointermove', (e) => {
    mx = e.clientX;
    my = e.clientY;
    dot.style.transform = `translate(${mx}px, ${my}px) translate(-50%, -50%)`;
  });
  const loop = () => {
    rx += (mx - rx) * 0.18;
    ry += (my - ry) * 0.18;
    ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, -50%)`;
    requestAnimationFrame(loop);
  };
  loop();
  const hover = 'a, button, .project-card, .service-card, .magnetic, [data-filter-btn], input, textarea';
  document.querySelectorAll(hover).forEach((el) => {
    el.addEventListener('pointerenter', () => ring.classList.add('hover'));
    el.addEventListener('pointerleave', () => ring.classList.remove('hover'));
  });
}

/* ---------- Nav scrolled + scroll progress ---------- */
function bindScrollUI() {
  const nav = document.querySelector<HTMLElement>('[data-nav]');
  const progress = document.querySelector<HTMLElement>('[data-progress]');
  const onScroll = () => {
    const y = window.scrollY;
    if (nav) nav.classList.toggle('scrolled', y > 40);
    if (progress) {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

/* ---------- Mobile nav toggle ---------- */
function bindNavToggle() {
  const toggle = document.querySelector<HTMLElement>('[data-nav-toggle]');
  const links = document.querySelector<HTMLElement>('[data-nav-links]');
  if (!toggle || !links) return;
  toggle.addEventListener('click', () => {
    const open = links.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('no-scroll', open);
  });
  links.querySelectorAll('a').forEach((a) =>
    a.addEventListener('click', () => {
      links.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
      document.body.classList.remove('no-scroll');
    })
  );
}

/* ---------- Loader hide ---------- */
function hideLoader() {
  const loader = document.querySelector<HTMLElement>('[data-loader]');
  if (!loader) return;
  const done = () => loader.classList.add('done');
  if (document.readyState === 'complete') done();
  else window.addEventListener('load', done, { once: true });
  setTimeout(done, 1600);
}

/* ---------- Boot ---------- */
let booted = false;
function boot() {
  if (booted) return;
  booted = true;
  bindReveals();
  bindSkills();
  bindWords();
  bindParallax();
  bindMagnetic();
  bindCursor();
  bindScrollUI();
  bindNavToggle();
  hideLoader();
}

if (document.readyState !== 'loading') boot();
else document.addEventListener('DOMContentLoaded', boot);
document.addEventListener('astro:page-load', boot);
