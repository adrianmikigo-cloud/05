const root = document.documentElement;
root.classList.add('has-js');

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const header = document.querySelector<HTMLElement>('#site-header');
const menuButton = document.querySelector<HTMLButtonElement>('.motion-menu-toggle');
const nav = document.querySelector<HTMLElement>('#motion-nav');

function closeMenu() {
  if (!menuButton || !nav) return;
  menuButton.setAttribute('aria-expanded', 'false');
  menuButton.setAttribute('aria-label', 'Otwórz menu');
  nav.dataset.open = 'false';
}

menuButton?.addEventListener('click', () => {
  if (!nav) return;
  const open = menuButton.getAttribute('aria-expanded') === 'true';
  menuButton.setAttribute('aria-expanded', String(!open));
  menuButton.setAttribute('aria-label', open ? 'Otwórz menu' : 'Zamknij menu');
  nav.dataset.open = String(!open);
});
nav?.querySelectorAll<HTMLAnchorElement>('a').forEach((link) => {
  link.addEventListener('click', () => {
    const wasOpen = menuButton?.getAttribute('aria-expanded') === 'true';
    closeMenu();
    if (!wasOpen) return;
    const target = link.hash ? document.getElementById(link.hash.slice(1)) : null;
    if (target) {
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
    } else {
      menuButton?.focus();
    }
  });
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menuButton?.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menuButton.focus();
  }
});

let scrollScheduled = false;
function updateScrollState() {
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  const progress = maxScroll > 0 ? window.scrollY / maxScroll : 0;
  document.querySelector<HTMLElement>('.scroll-progress')?.style.setProperty('--scroll-progress', String(Math.min(1, Math.max(0, progress))));
  header?.setAttribute('data-scrolled', String(window.scrollY > 22));
  const track = document.querySelector<HTMLElement>('[data-process-track]');
  const fill = document.querySelector<HTMLElement>('#process-fill');
  if (track && fill) {
    const rect = track.getBoundingClientRect();
    const start = window.innerHeight * 0.74;
    const amount = Math.max(0, Math.min(1, (start - rect.top) / (rect.height + start * 0.22)));
    fill.style.width = `${amount * 100}%`;
  }
  scrollScheduled = false;
}
window.addEventListener('scroll', () => {
  if (!scrollScheduled) {
    window.requestAnimationFrame(updateScrollState);
    scrollScheduled = true;
  }
}, { passive: true });
window.addEventListener('resize', updateScrollState, { passive: true });
updateScrollState();

const revealNodes = document.querySelectorAll<HTMLElement>('[data-reveal]');
if (!reducedMotion && 'IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -35px 0px' });
  revealNodes.forEach((node) => revealObserver.observe(node));
} else {
  revealNodes.forEach((node) => node.classList.add('is-visible'));
}

const counterNodes = Array.from(document.querySelectorAll<HTMLElement>('[data-counter]'));
function finishCounter(element: HTMLElement) {
  element.textContent = `${element.dataset.count || '0'}${element.dataset.suffix || ''}`;
}
function animateCounter(element: HTMLElement, done: () => void) {
  const target = Number(element.dataset.count || 0);
  const suffix = element.dataset.suffix || '';
  if (reducedMotion) {
    finishCounter(element);
    done();
    return;
  }
  const startTime = performance.now();
  const duration = 1300;
  const animate = (now: number) => {
    const amount = Math.min(1, (now - startTime) / duration);
    const eased = 1 - Math.pow(1 - amount, 3);
    element.textContent = `${Math.round(target * eased)}${suffix}`;
    if (amount < 1) window.requestAnimationFrame(animate);
    else done();
  };
  window.requestAnimationFrame(animate);
}
if ('IntersectionObserver' in window) {
  const counterObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const element = entry.target as HTMLElement;
      animateCounter(element, () => observer.unobserve(element));
    });
  }, { threshold: 0.6 });
  counterNodes.forEach((node) => counterObserver.observe(node));
} else {
  counterNodes.forEach(finishCounter);
}

const tabs = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-operation-tab]'));
const panels = Array.from(document.querySelectorAll<HTMLElement>('[data-operation-panel]'));
function activateTab(tab: HTMLButtonElement, focus = false) {
  const id = tab.dataset.operationTab;
  tabs.forEach((item) => {
    const active = item === tab;
    item.classList.toggle('is-active', active);
    item.setAttribute('aria-selected', String(active));
    item.tabIndex = active ? 0 : -1;
  });
  panels.forEach((panel) => { panel.hidden = panel.dataset.operationPanel !== id; });
  if (focus) tab.focus();
}
tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => activateTab(tab));
  tab.addEventListener('keydown', (event) => {
    let next = index;
    if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = tabs.length - 1;
    else return;
    event.preventDefault();
    activateTab(tabs[next], true);
  });
});

const processSteps = document.querySelectorAll<HTMLElement>('[data-process-step]');
if ('IntersectionObserver' in window) {
  const stepObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) entry.target.classList.add('is-visible');
    });
  }, { threshold: 0.42 });
  processSteps.forEach((step) => stepObserver.observe(step));
} else {
  processSteps.forEach((step) => step.classList.add('is-visible'));
}

const tiltNodes = document.querySelectorAll<HTMLElement>('[data-tilt]');
const finePointer = window.matchMedia('(pointer: fine)').matches;
if (!reducedMotion && finePointer) {
  tiltNodes.forEach((node) => {
    node.addEventListener('pointermove', (event) => {
      const bounds = node.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width - 0.5;
      const y = (event.clientY - bounds.top) / bounds.height - 0.5;
      node.style.setProperty('--tilt-y', `${x * 4}deg`);
      node.style.setProperty('--tilt-x', `${-y * 4}deg`);
    });
    node.addEventListener('pointerleave', () => {
      node.style.setProperty('--tilt-x', '0deg');
      node.style.setProperty('--tilt-y', '0deg');
    });
  });

  const hero = document.querySelector<HTMLElement>('[data-hero]');
  hero?.addEventListener('pointermove', (event) => {
    const bounds = hero.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    hero.style.setProperty('--hero-x', `${x * -9}px`);
    hero.style.setProperty('--hero-y', `${y * -6}px`);
  });
  hero?.addEventListener('pointerleave', () => {
    hero.style.setProperty('--hero-x', '0px');
    hero.style.setProperty('--hero-y', '0px');
  });
}

const route = document.querySelector<SVGPathElement>('#route-track');
const routeMover = document.querySelector<SVGGElement>('#route-mover');
const heroSection = document.querySelector<HTMLElement>('[data-hero]');
if (route && routeMover && heroSection && !reducedMotion) {
  const length = route.getTotalLength();
  const duration = 26000;
  const started = performance.now();
  let visible = false;
  let running = false;
  let routeFrame = 0;
  const stopRoute = () => {
    if (routeFrame) window.cancelAnimationFrame(routeFrame);
    routeFrame = 0;
    running = false;
  };
  const moveMarker = (now: number) => {
    running = false;
    if (!visible || document.visibilityState !== 'visible') return;
    const distance = ((now - started) % duration) / duration * length;
    const point = route.getPointAtLength(distance);
    const next = route.getPointAtLength(Math.min(length, distance + 2));
    const angle = Math.atan2(next.y - point.y, next.x - point.x) * 180 / Math.PI;
    routeMover.setAttribute('transform', `translate(${point.x} ${point.y}) rotate(${angle})`);
    running = true;
    routeFrame = window.requestAnimationFrame(moveMarker);
  };
  const startRoute = () => {
    if (running || !visible || document.visibilityState !== 'visible') return;
    running = true;
    routeFrame = window.requestAnimationFrame(moveMarker);
  };
  if ('IntersectionObserver' in window) {
    const routeObserver = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      if (visible) startRoute();
      else stopRoute();
    }, { threshold: 0.01 });
    routeObserver.observe(heroSection);
  } else {
    visible = true;
    startRoute();
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') stopRoute();
    else startRoute();
  });
}

const canvas = document.querySelector<HTMLCanvasElement>('#signal-canvas');
if (canvas && heroSection && !reducedMotion && 'IntersectionObserver' in window) {
  const context = canvas.getContext('2d');
  if (context) {
    const points: Array<{ x: number; y: number; vx: number; vy: number; radius: number }> = [];
    let width = 0;
    let height = 0;
    let frame = 0;
    let inView = false;
    let running = false;
    const resizeCanvas = () => {
      const bounds = heroSection.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.6);
      width = bounds.width;
      height = bounds.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!points.length) {
        const count = Math.min(34, Math.max(16, Math.round(width / 37)));
        for (let i = 0; i < count; i += 1) {
          points.push({ x: Math.random() * width, y: Math.random() * height, vx: (Math.random() - .5) * .19, vy: (Math.random() - .5) * .16, radius: Math.random() * 1.3 + .35 });
        }
      } else {
        points.forEach((point) => { point.x = Math.min(point.x, width); point.y = Math.min(point.y, height); });
      }
    };
    const stopCanvas = () => {
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
      running = false;
    };
    const drawNetwork = () => {
      running = false;
      if (!inView || document.visibilityState !== 'visible') return;
      context.clearRect(0, 0, width, height);
      points.forEach((point, index) => {
        point.x += point.vx;
        point.y += point.vy;
        if (point.x < 0 || point.x > width) point.vx *= -1;
        if (point.y < 0 || point.y > height) point.vy *= -1;
        context.beginPath();
        context.arc(point.x, point.y, point.radius, 0, Math.PI * 2);
        context.fillStyle = 'rgba(217,242,111,.55)';
        context.fill();
        for (let j = index + 1; j < points.length; j += 1) {
          const other = points[j];
          const dx = point.x - other.x;
          const dy = point.y - other.y;
          const distance = Math.hypot(dx, dy);
          if (distance < 125) {
            context.beginPath();
            context.moveTo(point.x, point.y);
            context.lineTo(other.x, other.y);
            context.strokeStyle = `rgba(127,219,236,${(1 - distance / 125) * .14})`;
            context.lineWidth = .65;
            context.stroke();
          }
        }
      });
      running = true;
      frame = window.requestAnimationFrame(drawNetwork);
    };
    const startCanvas = () => {
      if (running || !inView || document.visibilityState !== 'visible') return;
      running = true;
      frame = window.requestAnimationFrame(drawNetwork);
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas, { passive: true });
    const canvasObserver = new IntersectionObserver(([entry]) => {
      inView = Boolean(entry?.isIntersecting);
      if (inView) startCanvas();
      else stopCanvas();
    }, { threshold: 0.01 });
    canvasObserver.observe(heroSection);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') stopCanvas();
      else startCanvas();
    });
  }
}
