const header = document.querySelector('.site-header');
const menuToggle = document.querySelector('.menu-toggle');
const motionButtons = document.querySelectorAll('[data-motion]');
const cursorHalo = document.getElementById('cursorHalo');
const lightbox = document.getElementById('lightbox');
const lightboxImage = document.getElementById('lightboxImage');
const lightboxCaption = document.getElementById('lightboxCaption');
const lightboxClose = document.querySelector('.lightbox-close');
const switchButton = document.getElementById('photoSwitch');
const switchFrame = document.getElementById('switchFrame');
const switchState = document.getElementById('switchState');
const parallaxPhoto = document.getElementById('parallaxPhoto');

function setMotion(paused) {
  document.body.classList.toggle('motion-paused', paused);
  motionButtons.forEach((button) => {
    button.textContent = paused ? 'Wznów ruch' : (button.classList.contains('quiet-button') ? 'Wznów animacje' : 'Pauza ruchu');
    button.setAttribute('aria-pressed', String(paused));
  });
  localStorage.setItem('frame-04-motion-paused', String(paused));
}

if (localStorage.getItem('frame-04-motion-paused') === 'true') setMotion(true);

motionButtons.forEach((button) => button.addEventListener('click', () => {
  setMotion(!document.body.classList.contains('motion-paused'));
}));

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
  parallaxPhoto.addEventListener('pointerleave', () => {
    parallaxPhoto.querySelector('img').style.transform = '';
  });
}

function openLightbox(figure) {
  lightboxImage.src = figure.dataset.photo;
  lightboxImage.alt = figure.querySelector('img').alt;
  lightboxCaption.textContent = figure.dataset.caption;
  lightbox.showModal();
}

document.querySelectorAll('[data-photo] .open-photo').forEach((button) => {
  button.addEventListener('click', () => openLightbox(button.closest('[data-photo]')));
});

lightboxClose.addEventListener('click', () => lightbox.close());
lightbox.addEventListener('click', (event) => {
  if (event.target === lightbox) lightbox.close();
});

switchButton.addEventListener('click', () => {
  const isAlt = switchFrame.classList.toggle('alt');
  switchButton.setAttribute('aria-pressed', String(isAlt));
  switchState.textContent = isAlt ? 'B' : 'A';
});
