const root = document.documentElement;
root.classList.add('has-js');

const menuButton = document.querySelector<HTMLButtonElement>('.menu-toggle');
const siteNav = document.querySelector<HTMLElement>('#site-nav');

function closeMenu() {
  if (!menuButton || !siteNav) return;
  menuButton.setAttribute('aria-expanded', 'false');
  menuButton.setAttribute('aria-label', 'Otwórz menu');
  siteNav.dataset.open = 'false';
}

menuButton?.addEventListener('click', () => {
  if (!siteNav) return;
  const isOpen = menuButton.getAttribute('aria-expanded') === 'true';
  menuButton.setAttribute('aria-expanded', String(!isOpen));
  menuButton.setAttribute('aria-label', isOpen ? 'Otwórz menu' : 'Zamknij menu');
  siteNav.dataset.open = String(!isOpen);
});

siteNav?.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeMenu();
});

const revealItems = document.querySelectorAll<HTMLElement>('[data-reveal]');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!reducedMotion && 'IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -36px 0px' });
  revealItems.forEach((item) => revealObserver.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add('is-visible'));
}

const progressBar = document.querySelector<HTMLElement>('#scroll-progress');
let ticking = false;
function updateScrollProgress() {
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  const progress = scrollable > 0 ? window.scrollY / scrollable : 0;
  progressBar?.style.setProperty('--scroll-progress', String(Math.min(1, Math.max(0, progress))));
  ticking = false;
}
window.addEventListener('scroll', () => {
  if (!ticking) {
    window.requestAnimationFrame(updateScrollProgress);
    ticking = true;
  }
}, { passive: true });
updateScrollProgress();

const heroMedia = document.querySelector<HTMLElement>('[data-hero-media]');
if (heroMedia && !reducedMotion && window.matchMedia('(pointer: fine)').matches) {
  heroMedia.addEventListener('pointermove', (event) => {
    const bounds = heroMedia.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    heroMedia.style.setProperty('--pointer-x', `${x * 9}px`);
    heroMedia.style.setProperty('--pointer-y', `${y * 7}px`);
  });
  heroMedia.addEventListener('pointerleave', () => {
    heroMedia.style.setProperty('--pointer-x', '0px');
    heroMedia.style.setProperty('--pointer-y', '0px');
  });
}
