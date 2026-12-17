const header = document.querySelector('.site-header');
const menuToggle = document.querySelector('.menu-toggle');
const motionButtons = document.querySelectorAll('[data-motion]');
const replayAllButton = document.getElementById('replayAll');
const cursorHalo = document.getElementById('cursorHalo');
const lightbox = document.getElementById('lightbox');
const lightboxImage = document.getElementById('lightboxImage');
const lightboxCaption = document.getElementById('lightboxCaption');
const lightboxClose = document.querySelector('.lightbox-close');
const switchButton = document.getElementById('photoSwitch');
const switchFrame = document.getElementById('switchFrame');
const switchState = document.getElementById('switchState');
const parallaxPhoto = document.getElementById('parallaxPhoto');
const styleToggle = document.getElementById('styleToggle');
const styleDrawer = document.getElementById('styleDrawer');
const styleClose = document.getElementById('styleClose');
const drawerBackdrop = document.getElementById('drawerBackdrop');
const replayStudioButton = document.getElementById('replayStudio');

function setMotion(paused) {
  document.body.classList.toggle('motion-paused', paused);
  motionButtons.forEach((button) => {
    const iconOnly = button.classList.contains('header-icon') || button.classList.contains('icon-pause');
    if (iconOnly) {
      button.textContent = paused ? '▶' : 'Ⅱ';
      button.title = paused ? 'Wznów ruch' : 'Pauza ruchu';
      button.setAttribute('aria-label', button.title);
    } else {
      button.textContent = paused ? 'Wznów animacje' : 'Zatrzymaj animacje';
    }
    button.setAttribute('aria-pressed', String(paused));
  });
  localStorage.setItem('frame-04-motion-paused', String(paused));
}

function openDrawer() {
  document.body.classList.add('drawer-open');
  styleToggle.setAttribute('aria-expanded', 'true');
}
function closeDrawer() {
  document.body.classList.remove('drawer-open');
  styleToggle.setAttribute('aria-expanded', 'false');
}

function selectStyle(style) {
  document.body.dataset.style = style;
  document.querySelectorAll('[data-style-choice]').forEach((button) => {
    const active = button.dataset.styleChoice === style;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  localStorage.setItem('frame-04-style', style);
}

const savedStyle = localStorage.getItem('frame-04-style') || 'coral';
selectStyle(savedStyle);
if (localStorage.getItem('frame-04-motion-paused') === 'true') setMotion(true);

motionButtons.forEach((button) => button.addEventListener('click', () => setMotion(!document.body.classList.contains('motion-paused'))));
styleToggle.addEventListener('click', () => document.body.classList.contains('drawer-open') ? closeDrawer() : openDrawer());
styleClose.addEventListener('click', closeDrawer);
drawerBackdrop.addEventListener('click', closeDrawer);
document.querySelectorAll('[data-style-choice]').forEach((button) => button.addEventListener('click', () => {
  selectStyle(button.dataset.styleChoice);
  closeDrawer();
}));

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeDrawer();
});

menuToggle.addEventListener('click', () => {
  const open = header.classList.toggle('nav-open');
  menuToggle.setAttribute('aria-expanded', String(open));
});
document.querySelectorAll('#main-nav a').forEach((link) => link.addEventListener('click', () => {
  header.classList.remove('nav-open');
  menuToggle.setAttribute('aria-expanded', 'false');
}));

const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: .13 });
document.querySelectorAll('.reveal').forEach((element) => revealObserver.observe(element));

if (window.matchMedia('(pointer: fine)').matches) {
  window.addEventListener('pointermove', (event) => {
    cursorHalo.style.transform = `translate(${event.clientX - 90}px, ${event.clientY - 90}px)`;
  }, { passive: true });

  document.querySelectorAll('.pointer-spot').forEach((frame) => {
    frame.addEventListener('pointermove', (event) => {
      const bounds = frame.getBoundingClientRect();
      frame.style.setProperty('--spot-x', `${event.clientX - bounds.left}px`);
      frame.style.setProperty('--spot-y', `${event.clientY - bounds.top}px`);
    });
  });

  parallaxPhoto.addEventListener('pointermove', (event) => {
    const bounds = parallaxPhoto.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - .5;
    const y = (event.clientY - bounds.top) / bounds.height - .5;
    parallaxPhoto.querySelector('img').style.transform = `scale(1.16) translate(${x * -2.8}%, ${y * -2.8}%)`;
  });
  parallaxPhoto.addEventListener('pointerleave', () => { parallaxPhoto.querySelector('img').style.transform = ''; });
}

function openLightbox(figure) {
  lightboxImage.src = figure.dataset.photo;
  lightboxImage.alt = figure.querySelector('img').alt;
  lightboxCaption.textContent = figure.dataset.caption;
  lightbox.showModal();
}
document.querySelectorAll('[data-photo] .open-photo').forEach((button) => button.addEventListener('click', () => openLightbox(button.closest('[data-photo]'))));
lightboxClose.addEventListener('click', () => lightbox.close());
lightbox.addEventListener('click', (event) => { if (event.target === lightbox) lightbox.close(); });

function replayFade() {
  if (document.body.classList.contains('motion-paused')) setMotion(false);
  switchFrame.classList.remove('alt');
  switchState.textContent = 'A';
  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => {
      switchFrame.classList.add('alt');
      switchState.textContent = 'B';
      window.setTimeout(() => {
        switchFrame.classList.remove('alt');
        switchState.textContent = 'A';
      }, 1300);
    });
  });
}
switchButton.addEventListener('click', () => {
  const isAlt = switchFrame.classList.toggle('alt');
  switchButton.setAttribute('aria-pressed', String(isAlt));
  switchState.textContent = isAlt ? 'B' : 'A';
});

const effects = {
  hero: { element: document.querySelector('.hero-image'), className: 'replay-hero', duration: 1600 },
  halo: { element: document.querySelector('.pointer-spot'), className: 'replay-halo', duration: 1400 },
  crop: { element: document.querySelector('.crop-shift').closest('.photo-card'), className: 'replay-crop', duration: 1350 },
  curtain: { element: document.querySelector('.color-curtain').closest('.photo-card'), className: 'replay-curtain', duration: 1250 },
  mask: { element: document.querySelector('.mask-reveal').closest('.photo-card'), className: 'replay-mask', duration: 1350 },
  cascade: { element: document.querySelector('.sequence-a'), className: 'replay-cascade', duration: 1200 },
  film: { element: document.querySelector('.sequence-b'), className: 'replay-film', duration: 2900 },
  depth: { element: parallaxPhoto, className: 'replay-depth', duration: 1500 },
};

const studioEffects = {
  scan: { element: document.querySelector('.effect-scan'), className: 'replay-scan', duration: 1600 },
  shutter: { element: document.querySelector('.effect-shutter'), className: 'replay-shutter', duration: 1250 },
  duotone: { element: document.querySelector('.effect-duotone'), className: 'replay-duotone', duration: 1950 },
  flip: { element: document.querySelector('.effect-flip'), className: 'replay-flip', duration: 1500 },
  focus: { element: document.querySelector('.effect-focus'), className: 'replay-focus', duration: 1950 },
  outline: { element: document.querySelector('.effect-outline'), className: 'replay-outline', duration: 1450 },
  flash: { element: document.querySelector('.effect-flash'), className: 'replay-flash', duration: 1250 },
  orbit: { element: document.querySelector('.effect-orbit'), className: 'replay-orbit', duration: 2850 },
};

function restartAnimation(effect) {
  if (!effect?.element) return;
  if (document.body.classList.contains('motion-paused')) setMotion(false);
  effect.element.classList.remove(effect.className);
  void effect.element.offsetWidth;
  effect.element.classList.add(effect.className);
  window.setTimeout(() => effect.element.classList.remove(effect.className), effect.duration);
}

function replayEffect(name) {
  if (name === 'fade') return replayFade();
  restartAnimation(effects[name]);
}
function replayStudioEffect(name) { restartAnimation(studioEffects[name]); }

document.querySelectorAll('[data-replay]').forEach((button) => button.addEventListener('click', () => replayEffect(button.dataset.replay)));
document.querySelectorAll('[data-lab-replay]').forEach((button) => button.addEventListener('click', () => replayStudioEffect(button.dataset.labReplay)));

replayAllButton.addEventListener('click', () => {
  [...Object.keys(effects), 'fade', ...Object.keys(studioEffects)].forEach((name, index) => {
    window.setTimeout(() => name in studioEffects ? replayStudioEffect(name) : replayEffect(name), index * 115);
  });
});
replayStudioButton.addEventListener('click', () => {
  Object.keys(studioEffects).forEach((name, index) => window.setTimeout(() => replayStudioEffect(name), index * 105));
});
