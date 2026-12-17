const body = document.body;
const motionToggle = document.getElementById('motionToggle');
const heroReplay = document.getElementById('heroReplay');
const slideshow = document.getElementById('slideshow');
const slides = [...document.querySelectorAll('.slide')];
const dots = [...document.querySelectorAll('[data-slide]')];
const slideNumber = document.getElementById('slideNumber');
const slideName = document.getElementById('slideName');
const slideshowToggle = document.getElementById('slideshowToggle');
const prevSlide = document.getElementById('prevSlide');
const nextSlide = document.getElementById('nextSlide');
const rail = document.getElementById('horizontalRail');
const railCards = [...document.querySelectorAll('.rail-card')];
const railCurrent = document.getElementById('railCurrent');
const loopVisual = document.getElementById('loopVisual');
const loopImage = document.getElementById('loopImage');
const loopCounter = document.getElementById('loopCounter');
const startLoop = document.getElementById('startLoop');
const stopLoop = document.getElementById('stopLoop');
const phaseButtons = [...document.querySelectorAll('#phaseList [data-phase]')];
const lightbox = document.getElementById('lightbox');
const lightboxImage = document.getElementById('lightboxImage');
const lightboxCaption = document.getElementById('lightboxCaption');
const lightboxClose = document.querySelector('.lightbox-close');

let currentSlide = 0;
let slideshowTimer;
let slideshowPaused = false;
let pausedByMotion = false;
let loopTimers = [];
let loopActive = false;
const loopFrames = [
  './assets/shot-03.jpg',
  './assets/shot-02.jpg',
  './assets/shot-04.jpg',
  './assets/shot-05.jpg',
  './assets/shot-01.jpg',
];

function setMotion(paused) {
  body.classList.toggle('motion-paused', paused);
  motionToggle.textContent = paused ? '▶' : 'Ⅱ';
  motionToggle.title = paused ? 'Wznów ruch' : 'Pauza ruchu';
  motionToggle.setAttribute('aria-label', motionToggle.title);
  motionToggle.setAttribute('aria-pressed', String(paused));
  localStorage.setItem('piko-06-motion-paused', String(paused));
  if (paused) {
    pausedByMotion = !slideshowPaused;
    window.clearInterval(slideshowTimer);
    slideshow.classList.remove('is-running');
    stopLiveLoop();
  } else if (pausedByMotion) {
    pausedByMotion = false;
    restartProgress();
    scheduleSlideshow();
  }
}

function restartProgress() {
  slideshow.classList.remove('is-running');
  void slideshow.offsetWidth;
  if (!slideshowPaused) slideshow.classList.add('is-running');
}

function showSlide(index) {
  currentSlide = (index + slides.length) % slides.length;
  const active = slides[currentSlide];
  slides.forEach((slide, slideIndex) => slide.classList.toggle('active', slideIndex === currentSlide));
  dots.forEach((dot, dotIndex) => {
    const selected = dotIndex === currentSlide;
    dot.classList.toggle('active', selected);
    dot.setAttribute('aria-selected', String(selected));
  });
  slideNumber.textContent = active.dataset.number;
  slideName.textContent = active.dataset.name;
  slideshow.dataset.color = active.dataset.color;
  restartProgress();
}

function nextSlideNow() {
  showSlide(currentSlide + 1);
}

function scheduleSlideshow() {
  window.clearInterval(slideshowTimer);
  if (slideshowPaused || body.classList.contains('motion-paused')) return;
  slideshowTimer = window.setInterval(nextSlideNow, 4800);
}

function pauseSlideshow() {
  slideshowPaused = true;
  window.clearInterval(slideshowTimer);
  slideshow.classList.remove('is-running');
  slideshowToggle.setAttribute('aria-pressed', 'true');
  slideshowToggle.innerHTML = '<span aria-hidden="true">▶</span> WZNÓW POKAZ';
}

function resumeSlideshow() {
  slideshowPaused = false;
  slideshowToggle.setAttribute('aria-pressed', 'false');
  slideshowToggle.innerHTML = '<span aria-hidden="true">Ⅱ</span> PAUZA POKAZU';
  restartProgress();
  scheduleSlideshow();
}

function userSlide(index) {
  showSlide(index);
  if (!slideshowPaused) scheduleSlideshow();
}

prevSlide.addEventListener('click', () => userSlide(currentSlide - 1));
nextSlide.addEventListener('click', () => userSlide(currentSlide + 1));
dots.forEach((dot) => dot.addEventListener('click', () => userSlide(Number(dot.dataset.slide))));
slideshowToggle.addEventListener('click', () => (slideshowPaused ? resumeSlideshow() : pauseSlideshow()));
slideshow.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft') { event.preventDefault(); userSlide(currentSlide - 1); }
  if (event.key === 'ArrowRight') { event.preventDefault(); userSlide(currentSlide + 1); }
  if (event.key === ' ') { event.preventDefault(); slideshowPaused ? resumeSlideshow() : pauseSlideshow(); }
});

function updateRailNumber() {
  const cardWidth = railCards[0].getBoundingClientRect().width;
  const gap = Number.parseFloat(getComputedStyle(rail).gap) || 18;
  const index = Math.max(0, Math.min(railCards.length - 1, Math.round(rail.scrollLeft / (cardWidth + gap))));
  railCurrent.textContent = String(index + 1).padStart(2, '0');
}
function scrollRail(direction) {
  const amount = Math.max(280, railCards[0].getBoundingClientRect().width + 18);
  rail.scrollBy({ left: direction * amount, behavior: 'smooth' });
}
document.getElementById('railBack').addEventListener('click', () => scrollRail(-1));
document.getElementById('railForward').addEventListener('click', () => scrollRail(1));
rail.addEventListener('scroll', updateRailNumber, { passive: true });
rail.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft') { event.preventDefault(); scrollRail(-1); }
  if (event.key === 'ArrowRight') { event.preventDefault(); scrollRail(1); }
});

function showLoopPhase(index) {
  const phase = (Number(index) + loopFrames.length) % loopFrames.length;
  loopVisual.dataset.phase = String(phase);
  loopImage.src = loopFrames[phase];
  loopImage.alt = `Piko — etap ${phase + 1} pętli ruchu`;
  phaseButtons.forEach((button) => button.closest('li').classList.toggle('active', Number(button.dataset.phase) === phase));
}

function clearLoopTimers() {
  loopTimers.forEach((timer) => window.clearTimeout(timer));
  loopTimers = [];
}

function stopLiveLoop() {
  clearLoopTimers();
  loopActive = false;
  loopVisual.classList.remove('is-playing');
  loopCounter.textContent = '00:00';
}

function startLiveLoop() {
  if (body.classList.contains('motion-paused')) setMotion(false);
  stopLiveLoop();
  loopActive = true;
  loopVisual.classList.add('is-playing');
  const startedAt = performance.now();
  const changeAt = [0, 2600, 5200, 7800, 10400];
  showLoopPhase(0);
  changeAt.forEach((time, phase) => loopTimers.push(window.setTimeout(() => showLoopPhase(phase), time)));
  const tick = () => {
    if (!loopActive) return;
    const elapsed = Math.min(12000, performance.now() - startedAt);
    const seconds = String(Math.floor(elapsed / 1000)).padStart(2, '0');
    const tenths = String(Math.floor((elapsed % 1000) / 100));
    loopCounter.textContent = `00:${seconds}.${tenths}`;
    if (elapsed < 12000) loopTimers.push(window.setTimeout(tick, 100));
    else {
      loopCounter.textContent = '00:12';
      loopActive = false;
      loopVisual.classList.remove('is-playing');
    }
  };
  tick();
}

startLoop.addEventListener('click', startLiveLoop);
stopLoop.addEventListener('click', stopLiveLoop);
phaseButtons.forEach((button) => button.addEventListener('click', () => {
  stopLiveLoop();
  showLoopPhase(Number(button.dataset.phase));
  loopCounter.textContent = `00:${String(Number(button.dataset.phase) * 3).padStart(2, '0')}`;
}));

function openLightbox(button) {
  lightboxImage.src = button.dataset.photo;
  lightboxImage.alt = button.querySelector('img')?.alt || 'Powiększony kadr Piko';
  lightboxCaption.textContent = button.dataset.caption;
  lightbox.showModal();
}
document.querySelectorAll('.open-photo[data-photo]').forEach((button) => button.addEventListener('click', () => openLightbox(button)));
lightboxClose.addEventListener('click', () => lightbox.close());
lightbox.addEventListener('click', (event) => { if (event.target === lightbox) lightbox.close(); });

heroReplay.addEventListener('click', () => {
  body.classList.remove('intro-replay');
  void body.offsetWidth;
  body.classList.add('intro-replay');
  window.setTimeout(() => body.classList.remove('intro-replay'), 950);
});
motionToggle.addEventListener('click', () => setMotion(!body.classList.contains('motion-paused')));

const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: .12 });
document.querySelectorAll('.reveal').forEach((element) => observer.observe(element));

window.addEventListener('pointermove', (event) => {
  body.style.setProperty('--glow-x', `${event.clientX}px`);
  body.style.setProperty('--glow-y', `${event.clientY}px`);
}, { passive: true });

document.addEventListener('visibilitychange', () => {
  if (document.hidden) window.clearInterval(slideshowTimer);
  else if (!slideshowPaused && !body.classList.contains('motion-paused')) scheduleSlideshow();
});

if (localStorage.getItem('piko-06-motion-paused') === 'true') setMotion(true);
else resumeSlideshow();
showLoopPhase(0);
