const body = document.body;
const motionToggle = document.getElementById('motionToggle');
const playAll = document.getElementById('playAll');
const replayEffects = document.getElementById('replayEffects');
const lightbox = document.getElementById('lightbox');
const lightboxImage = document.getElementById('lightboxImage');
const lightboxCaption = document.getElementById('lightboxCaption');
const lightboxClose = document.querySelector('.lightbox-close');

function setMotion(paused) {
  body.classList.toggle('motion-paused', paused);
  motionToggle.textContent = paused ? '▶' : 'Ⅱ';
  motionToggle.title = paused ? 'Wznów ruch' : 'Pauza ruchu';
  motionToggle.setAttribute('aria-label', motionToggle.title);
  motionToggle.setAttribute('aria-pressed', String(paused));
  localStorage.setItem('piko-05-motion-paused', String(paused));
}

function selectScene(scene) {
  body.dataset.scene = scene;
  document.querySelectorAll('[data-scene-choice]').forEach((button) => {
    const active = button.dataset.sceneChoice === scene;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  localStorage.setItem('piko-05-scene', scene);
}

const savedScene = localStorage.getItem('piko-05-scene') || 'console';
selectScene(savedScene);
if (localStorage.getItem('piko-05-motion-paused') === 'true') setMotion(true);

motionToggle.addEventListener('click', () => setMotion(!body.classList.contains('motion-paused')));
document.querySelectorAll('[data-scene-choice], [data-scene-jump]').forEach((button) => {
  button.addEventListener('click', () => selectScene(button.dataset.sceneChoice || button.dataset.sceneJump));
});

const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: .13 });
document.querySelectorAll('.reveal').forEach((element) => revealObserver.observe(element));

function openLightbox(figure) {
  lightboxImage.src = figure.dataset.photo;
  lightboxImage.alt = figure.querySelector('img').alt;
  lightboxCaption.textContent = figure.dataset.caption;
  lightbox.showModal();
}
document.querySelectorAll('[data-photo] .open-photo').forEach((button) => button.addEventListener('click', () => openLightbox(button.closest('[data-photo]'))));
lightboxClose.addEventListener('click', () => lightbox.close());
lightbox.addEventListener('click', (event) => { if (event.target === lightbox) lightbox.close(); });

const scenes = {
  console: { element: document.querySelector('.scene-console'), className: 'replay-console', duration: 1900 },
  run: { element: document.querySelector('.card-run'), className: 'replay-run', duration: 1800 },
  build: { element: document.querySelector('.card-build'), className: 'replay-build', duration: 3250 },
  dream: { element: document.querySelector('.card-dream'), className: 'replay-dream', duration: 2900 },
};

function replayScene(name) {
  const scene = scenes[name];
  if (!scene) return;
  if (body.classList.contains('motion-paused')) setMotion(false);
  scene.element.classList.remove(scene.className);
  void scene.element.offsetWidth;
  scene.element.classList.add(scene.className);
  window.setTimeout(() => scene.element.classList.remove(scene.className), scene.duration);
}

document.querySelectorAll('[data-replay]').forEach((button) => button.addEventListener('click', () => replayScene(button.dataset.replay)));

const sequencePlayer = document.getElementById('sequencePlayer');
const playerIndex = document.getElementById('playerIndex');
const playerLabel = document.getElementById('playerLabel');
const sequenceSteps = [
  { scene: 'console', label: 'START / SYSTEM ONLINE' },
  { scene: 'run', label: 'RUCH / TRAJEKTORIA' },
  { scene: 'build', label: 'BUDOWA / ŚWIATŁO' },
  { scene: 'dream', label: 'SEN / KADR KOŃCOWY' },
];
let sequenceTimer;

function showSequenceStep(index) {
  const step = sequenceSteps[index];
  sequencePlayer.querySelectorAll('[data-player-scene]').forEach((image) => {
    image.classList.toggle('active', image.dataset.playerScene === step.scene);
  });
  playerIndex.textContent = String(index + 1).padStart(2, '0');
  playerLabel.textContent = step.label;
  selectScene(step.scene);
  replayScene(step.scene);
}

function playSequence() {
  window.clearTimeout(sequenceTimer);
  if (body.classList.contains('motion-paused')) setMotion(false);
  sequencePlayer.classList.remove('is-playing');
  void sequencePlayer.offsetWidth;
  sequencePlayer.classList.add('is-playing');
  sequenceSteps.forEach((_, index) => {
    window.setTimeout(() => showSequenceStep(index), index * 1150);
  });
  sequenceTimer = window.setTimeout(() => sequencePlayer.classList.remove('is-playing'), sequenceSteps.length * 1150);
}
playAll.addEventListener('click', playSequence);
replayEffects.addEventListener('click', playSequence);
