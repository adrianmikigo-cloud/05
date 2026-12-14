import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const reducedMotion = motionPreference.matches;
document.documentElement.classList.add('motion-ready');

let lenis;
if (!reducedMotion) {
  lenis = new Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.88 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

function splitText(node) {
  if (node.nodeType === Node.TEXT_NODE) {
    const fragment = document.createDocumentFragment();
    [...node.textContent].forEach((character) => {
      const span = document.createElement('span');
      span.className = 'char';
      span.setAttribute('aria-hidden', 'true');
      span.textContent = character === ' ' ? '\u00a0' : character;
      fragment.appendChild(span);
    });
    node.replaceWith(fragment);
    return;
  }
  if (node.nodeType === Node.ELEMENT_NODE) [...node.childNodes].forEach(splitText);
}

document.querySelectorAll('[data-split-chars]').forEach((element, index) => {
  element.setAttribute('aria-label', element.textContent.trim().replace(/\s+/g, ' '));
  splitText(element);
  const characters = element.querySelectorAll('.char');
  if (reducedMotion) {
    gsap.set(characters, { yPercent: 0 });
  } else {
    gsap.fromTo(characters, { yPercent: 125 }, {
      yPercent: 0,
      duration: 1.15,
      ease: 'power4.out',
      stagger: 0.022,
      delay: 0.22 + index * 0.17,
    });
  }
});

const revealElements = gsap.utils.toArray('[data-reveal]');
if (reducedMotion) {
  revealElements.forEach((element) => element.classList.add('reveal-static'));
  document.querySelectorAll('[data-photo-reveal]').forEach((element) => element.classList.add('reveal-static'));
} else {
  revealElements.forEach((element) => {
    gsap.fromTo(element, { y: 34, autoAlpha: 0 }, {
      y: 0,
      autoAlpha: 1,
      duration: 0.9,
      ease: 'power3.out',
      delay: Number(element.dataset.revealDelay || 0) * 0.075,
      scrollTrigger: { trigger: element, start: 'top 88%', once: true },
    });
  });
  gsap.utils.toArray('[data-photo-reveal]').forEach((element) => {
    gsap.fromTo(element, { clipPath: 'inset(0 0 100% 0)' }, {
      clipPath: 'inset(0 0 0% 0)',
      duration: 1.15,
      ease: 'power3.inOut',
      scrollTrigger: { trigger: element, start: 'top 83%', once: true },
    });
  });
}

if (!reducedMotion) {
  gsap.utils.toArray('[data-speed]').forEach((element) => {
    const speed = Number.parseFloat(element.dataset.speed || '0.6');
    gsap.to(element, {
      yPercent: (1 - speed) * -15,
      ease: 'none',
      scrollTrigger: {
        trigger: element.closest('section') || element,
        start: 'top bottom',
        end: 'bottom top',
        scrub: 0.65,
      },
    });
  });

  const pin = document.querySelector('[data-pin]');
  if (pin) {
    const pinMedia = pin.querySelector('[data-pin-media]');
    const pinCaption = pin.querySelector('[data-pin-caption]');
    const pinMatch = gsap.matchMedia();
    pinMatch.add('(min-width: 900px)', () => {
      const timeline = gsap.timeline({
        scrollTrigger: { trigger: pin, start: 'top top', end: '+=135%', pin: true, scrub: 0.8, invalidateOnRefresh: true },
      });
      if (pinMedia) timeline.fromTo(pinMedia, { scale: 1.08 }, { scale: 1, ease: 'none', duration: 1 }, 0);
      if (pinCaption) timeline.fromTo(pinCaption, { y: 48, autoAlpha: 0.45 }, { y: 0, autoAlpha: 1, ease: 'none', duration: 0.75 }, 0.16);
      return () => timeline.scrollTrigger?.kill();
    });
  }
}

const scrollMeter = document.querySelector('.scroll-meter > span');
let scrollQueued = false;
function updateScrollMeter() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
  scrollMeter?.style.setProperty('transform', `scaleX(${progress})`);
  document.querySelector('#site-header')?.classList.toggle('is-scrolled', window.scrollY > 40);
  scrollQueued = false;
}
window.addEventListener('scroll', () => {
  if (!scrollQueued) {
    requestAnimationFrame(updateScrollMeter);
    scrollQueued = true;
  }
}, { passive: true });
window.addEventListener('resize', updateScrollMeter, { passive: true });
updateScrollMeter();

const menuButton = document.querySelector('.menu-toggle');
const nav = document.querySelector('#main-nav');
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
nav?.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => {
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
}));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menuButton?.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menuButton.focus();
  }
});
window.matchMedia('(min-width: 761px)').addEventListener?.('change', (event) => { if (event.matches) closeMenu(); });

const filterButtons = Array.from(document.querySelectorAll('[data-filter]'));
const sessionCards = Array.from(document.querySelectorAll('[data-session]'));
const dayCards = Array.from(document.querySelectorAll('[data-schedule-day]'));
const countLabel = document.querySelector('.schedule-count b');
const emptyLabel = document.querySelector('.schedule-empty');
function setScheduleFilter(filter) {
  let visibleCount = 0;
  sessionCards.forEach((card) => {
    const visible = filter === 'all' || card.dataset.session === filter;
    card.hidden = !visible;
    if (visible) visibleCount += 1;
  });
  dayCards.forEach((day) => {
    day.hidden = !day.querySelector('[data-session]:not([hidden])');
  });
  filterButtons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.filter === filter)));
  if (countLabel) countLabel.textContent = String(visibleCount);
  if (emptyLabel) emptyLabel.hidden = visibleCount > 0;
}
filterButtons.forEach((button) => button.addEventListener('click', () => setScheduleFilter(button.dataset.filter || 'all')));
document.querySelectorAll('[data-select-filter]').forEach((link) => link.addEventListener('click', () => {
  setScheduleFilter(link.dataset.selectFilter || 'all');
}));

const lightbox = document.querySelector('#gallery-lightbox');
const lightboxImage = document.querySelector('#lightbox-image');
const lightboxCaption = document.querySelector('#lightbox-caption');
const galleryButtons = Array.from(document.querySelectorAll('[data-gallery-button]'));
let galleryIndex = 0;
function showGalleryItem(index) {
  if (!galleryButtons.length || !lightboxImage) return;
  galleryIndex = (index + galleryButtons.length) % galleryButtons.length;
  const item = galleryButtons[galleryIndex];
  lightboxImage.src = item.dataset.fullImage || '';
  lightboxImage.alt = item.dataset.fullAlt || '';
  if (lightboxCaption) lightboxCaption.textContent = item.querySelector('.gallery-caption')?.textContent || '';
}
galleryButtons.forEach((button, index) => button.addEventListener('click', () => {
  showGalleryItem(index);
  if (lightbox instanceof HTMLDialogElement && !lightbox.open) lightbox.showModal();
}));
document.querySelector('[data-lightbox-close]')?.addEventListener('click', () => lightbox?.close());
document.querySelector('[data-lightbox-prev]')?.addEventListener('click', () => showGalleryItem(galleryIndex - 1));
document.querySelector('[data-lightbox-next]')?.addEventListener('click', () => showGalleryItem(galleryIndex + 1));
lightbox?.addEventListener('click', (event) => { if (event.target === lightbox) lightbox.close(); });
lightbox?.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowRight') showGalleryItem(galleryIndex + 1);
  if (event.key === 'ArrowLeft') showGalleryItem(galleryIndex - 1);
});

window.addEventListener('load', () => ScrollTrigger.refresh());
