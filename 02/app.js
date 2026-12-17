const header = document.querySelector('.site-header');
const menuButton = document.querySelector('.menu-button');
const nav = document.querySelector('#main-nav');
const transitionLayer = document.querySelector('.page-transition');
const motionButton = document.querySelector('[data-toggle-motion]');

function setMotionState(paused, announce = false) {
  document.body.classList.toggle('motion-paused', paused);
  if (motionButton) {
    motionButton.textContent = paused ? 'Wznów ruch' : 'Wstrzymaj ruch';
    motionButton.setAttribute('aria-pressed', String(paused));
  }
  localStorage.setItem('kolor-02-motion-paused', String(paused));
  if (announce) announceMessage(paused ? 'Ruch został zatrzymany.' : 'Ruch został wznowiony.');
}

function announceMessage(message) {
  let announcer = document.querySelector('.sr-announcer');
  if (!announcer) {
    announcer = document.createElement('div');
    announcer.className = 'sr-announcer';
    announcer.setAttribute('role', 'status');
    announcer.setAttribute('aria-live', 'polite');
    document.body.append(announcer);
  }
  announcer.textContent = message;
}

if (localStorage.getItem('kolor-02-motion-paused') === 'true') setMotionState(true);

menuButton?.addEventListener('click', () => {
  const isOpen = header.classList.toggle('nav-open');
  menuButton.setAttribute('aria-expanded', String(isOpen));
});

motionButton?.addEventListener('click', () => {
  setMotionState(!document.body.classList.contains('motion-paused'), true);
});

const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: .13 });
document.querySelectorAll('.enter').forEach((element) => revealObserver.observe(element));

/* Short color crossfade for local page-to-page navigation. */
document.querySelectorAll('a[href]').forEach((link) => {
  link.addEventListener('click', (event) => {
    const href = link.getAttribute('href');
    const isLocalPage = href && href.endsWith('.html') && !href.startsWith('#');
    const isCurrentPage = link.getAttribute('aria-current') === 'page';
    if (!isLocalPage || isCurrentPage || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    document.body.classList.add('is-leaving');
    window.setTimeout(() => { window.location.href = href; }, 400);
  });
});

window.addEventListener('pageshow', () => {
  document.body.classList.remove('is-leaving');
  transitionLayer?.getAnimations().forEach((animation) => animation.play());
});
