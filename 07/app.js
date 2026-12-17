const body = document.body;
const motionToggle = document.getElementById('motionToggle');
const globalReplay = document.getElementById('globalReplay');
const introReplay = document.getElementById('introReplay');
const stylePanel = document.getElementById('stylePanel');
const styleTrigger = document.getElementById('styleTrigger');
const panelClose = document.getElementById('panelClose');
const panelScrim = document.getElementById('panelScrim');
const panelStatus = document.getElementById('panelStatus');
const themeButtons = [...document.querySelectorAll('[data-theme-choice]')];
const layoutButtons = [...document.querySelectorAll('[data-layout-choice]')];
const heroImages = [...document.querySelectorAll('#heroDeck img')];
const heroDots = [...document.querySelectorAll('[data-hero]')];
const heroCount = document.getElementById('heroCount');
const heroCaption = document.getElementById('heroCaption');
const heroOpen = document.querySelector('.hero-stage > .image-open');
const radarTabs = [...document.querySelectorAll('[data-radar]')];
const radarFrame = document.getElementById('radarFrame');
const radarImage = document.getElementById('radarImage');
const radarNumber = document.getElementById('radarNumber');
const radarName = document.getElementById('radarName');
const radarText = document.getElementById('radarText');
const radarOpen = document.getElementById('radarOpen');
const sceneRail = document.getElementById('sceneRail');
const shelfCards = [...document.querySelectorAll('.shelf-card')];
const railCount = document.getElementById('railCount');
const labStage = document.getElementById('labStage');
const labImage = document.getElementById('labImage');
const labCode = document.getElementById('labCode');
const labStatus = document.getElementById('labStatus');
const labNotice = document.getElementById('labNotice');
const effectButtons = [...document.querySelectorAll('[data-effect-choice]')];
const runLab = document.getElementById('runLab');
const chromaStage = document.getElementById('chromaStage');
const chromaImage = document.getElementById('chromaImage');
const chromaCode = document.getElementById('chromaCode');
const chromaLabel = document.getElementById('chromaLabel');
const chromaNotice = document.getElementById('chromaNotice');
const chromaButtons = [...document.querySelectorAll('[data-chroma-choice]')];
const sparkButtons = [...document.querySelectorAll('.spark-swatches [data-spark]')];
const energyRange = document.getElementById('energyRange');
const energyOutput = document.getElementById('energyOutput');
const playChroma = document.getElementById('playChroma');
const atlasGrid = document.getElementById('atlasGrid');
const atlasShuffle = document.getElementById('atlasShuffle');
const timelineStage = document.getElementById('timelineStage');
const timelineImage = document.getElementById('timelineImage');
const timelineNumber = document.getElementById('timelineNumber');
const timelineLabel = document.getElementById('timelineLabel');
const timelineTime = document.getElementById('timelineTime');
const timelineSubtitle = document.getElementById('timelineSubtitle');
const filmProgress = document.getElementById('filmProgress');
const filmProgressBar = document.getElementById('filmProgressBar');
const timelinePrev = document.getElementById('timelinePrev');
const timelineNext = document.getElementById('timelineNext');
const timelineStops = [...document.querySelectorAll('#timelineStops [data-stop]')];
const startTimeline = document.getElementById('startTimeline');
const stopTimeline = document.getElementById('stopTimeline');
const waveStage = document.getElementById('waveStage');
const waveImages = [...document.querySelectorAll('.wave-slides img')];
const waveDots = [...document.querySelectorAll('[data-wave]')];
const waveNumber = document.getElementById('waveNumber');
const waveTitleText = document.getElementById('waveTitleText');
const waveTime = document.getElementById('waveTime');
const waveToggle = document.getElementById('waveToggle');
const finaleEffect = document.getElementById('finaleEffect');
const finaleReplay = document.getElementById('finaleReplay');
const lightbox = document.getElementById('lightbox');
const lightboxImage = document.getElementById('lightboxImage');
const lightboxCaption = document.getElementById('lightboxCaption');
const lightboxClose = document.querySelector('.lightbox-close');

const heroScenes = [
  { image:'./assets/frame-01.jpg', title:'DŹWIĘK KOLORU', caption:'01 / DŹWIĘK KOLORU — Piko prowadzi orkiestrę świetlnych kształtów.' },
  { image:'./assets/frame-02.jpg', title:'TEATR FORMY', caption:'02 / TEATR FORMY — Piko ustawia małe rekwizyty.' },
  { image:'./assets/frame-03.jpg', title:'CICHA ORBITA', caption:'03 / CICHA ORBITA — kosmiczny ogród po zmroku.' },
  { image:'./assets/frame-04.jpg', title:'ŚWIETLNA TRASA', caption:'04 / ŚWIETLNA TRASA — ruch po elastycznej drodze.' },
  { image:'./assets/frame-05.jpg', title:'NOWA PERSPEKTYWA', caption:'05 / NOWA PERSPEKTYWA — Piko patrzy przez soczewkę.' },
];
const radarScenes = [
  { image:'./assets/frame-01.jpg', name:'DŹWIĘK KOLORU', text:'Piko układa rytm z lekkich, świecących obiektów.', caption:'01 / DŹWIĘK KOLORU — Piko prowadzi orkiestrę świetlnych kształtów.' },
  { image:'./assets/frame-02.jpg', name:'MAŁA SCENA', text:'Kurtyna, rekwizyt i prosta forma dostają własne tempo.', caption:'02 / TEATR — Piko buduje mały papierowy teatr.' },
  { image:'./assets/frame-03.jpg', name:'OGRÓD ORBITY', text:'W ciszy Piko przesuwa planetę po delikatnym łuku.', caption:'03 / ORBITA — kosmiczny ogród ma własną grawitację.' },
  { image:'./assets/frame-04.jpg', name:'TRASA W RUCHU', text:'Elastyczna droga pozwala rozciągnąć gest w pełny kadr.', caption:'04 / TRASA — Piko jedzie po świetlnej drodze.' },
  { image:'./assets/frame-05.jpg', name:'WIELKA SOCZEWKA', text:'Jedno przybliżenie zamienia mały świat w plan filmowy.', caption:'05 / SOCZEWKA — Piko odkrywa miniaturowy krajobraz.' },
];
const effects = {
  pulse:{ code:'01 / PULS', status:'SYGNAŁ ŻYJE', image:'./assets/frame-05.jpg', notice:'MODUŁ 01 GOTOWY / PULS ŚWIATŁA URUCHOMIONY' },
  orbit:{ code:'02 / ORBITA', status:'TOR JEST OTWARTY', image:'./assets/frame-03.jpg', notice:'MODUŁ 02 GOTOWY / TRAJEKTORIA PRZYŚPIESZA' },
  shutter:{ code:'03 / MIGAWKA', status:'KADR CIĘTY', image:'./assets/frame-02.jpg', notice:'MODUŁ 03 GOTOWY / TRZY CIĘCIA MIGAWKI' },
  ribbon:{ code:'04 / WSTĘGA', status:'ŚLAD PROWADZI', image:'./assets/frame-04.jpg', notice:'MODUŁ 04 GOTOWY / WSTĘGA PRZESUWA KADR' },
  bloom:{ code:'05 / BLOOM', status:'KOLOR ROŚNIE', image:'./assets/frame-01.jpg', notice:'MODUŁ 05 GOTOWY / BLOOM ROZŚWIETLA SCENĘ' },
  prism:{ code:'06 / PRYZMAT', status:'ŚWIATŁO DZIELI SIĘ', image:'./assets/plus-06.jpg', notice:'MODUŁ 06 GOTOWY / PRYZMAT ROZSZCZEPIA KADR' },
  echo:{ code:'07 / ECHO', status:'WARSTWY WRACAJĄ', image:'./assets/plus-08.jpg', notice:'MODUŁ 07 GOTOWY / ECHO WIELOKROTNI SCENĘ' },
  bend:{ code:'08 / FLEX', status:'KADR SIĘ ODGINA', image:'./assets/plus-09.jpg', notice:'MODUŁ 08 GOTOWY / FLEX ZMIENIA PERSPEKTYWĘ' },
};
const chromaModes = {
  flare:{ code:'01 / FLARE', label:'ŚWIATŁO STARTU', image:'./assets/plus-01.jpg', notice:'MATERIAŁ 01 / ŚWIATŁO STARTU' },
  gate:{ code:'02 / BRAMA', label:'PORTALE W RUCHU', image:'./assets/plus-02.jpg', notice:'MATERIAŁ 02 / KOLOROWE PORTALE' },
  cloud:{ code:'03 / CHMURA', label:'POGODA NA ŻYCZENIE', image:'./assets/plus-03.jpg', notice:'MATERIAŁ 03 / MIĘKKA POGODA' },
  dance:{ code:'04 / TANIEC', label:'NEONOWY RYTM', image:'./assets/plus-04.jpg', notice:'MATERIAŁ 04 / SCENA TAŃCA' },
};
const waveScenes = [
  { title:'START ŚWIATŁA', image:'./assets/plus-01.jpg' },
  { title:'PRZEJŚCIE PRZEZ BRAMĘ', image:'./assets/plus-02.jpg' },
  { title:'POGODA KOLORU', image:'./assets/plus-03.jpg' },
  { title:'RYTM NEONU', image:'./assets/plus-04.jpg' },
];
const timelineScenes = [
  { image:'./assets/frame-01.jpg', label:'ŚWIATŁO / START', time:'00:00', subtitle:'Światło zapala się. Piko słyszy rytm ukryty w kolorach.' },
  { image:'./assets/frame-02.jpg', label:'TEATR / FORMA', time:'00:04', subtitle:'Z papieru wyrasta mały teatr. Każdy detal czeka na swój moment.' },
  { image:'./assets/frame-03.jpg', label:'ORBITA / CISZA', time:'00:08', subtitle:'Za kurtyną otwiera się orbita. Cisza też potrafi opowiadać.' },
  { image:'./assets/frame-04.jpg', label:'TRASA / RUCH', time:'00:12', subtitle:'Piko rusza w drogę, a świetlna linia wskazuje kierunek.' },
  { image:'./assets/frame-05.jpg', label:'SOCZEWKA / ODKRYCIE', time:'00:16', subtitle:'Przez wielką soczewkę zwykły kadr zmienia się w cały świat.' },
  { image:'./assets/plus-02.jpg', label:'PORTALE / PRZEJŚCIE', time:'00:20', subtitle:'Portale otwierają się jeden po drugim. Historia nabiera tempa.' },
  { image:'./assets/plus-05.jpg', label:'PUZZLE / ROZWIĄZANIE', time:'00:24', subtitle:'Światło składa się w całość. Ostatni element wskakuje na miejsce.' },
  { image:'./assets/plus-09.jpg', label:'FINAŁ / DALEJ', time:'00:28', subtitle:'Piko znika w tunelu. To koniec tego filmu — i początek następnej przygody.' },
];
const themeNames = { signal:'SYGNAŁ', ice:'LODOWY', mango:'MANGO', moss:'MECH', dusk:'ZMIERZCH', pop:'POP', ink:'ATRAMENT', mono:'MONO', solar:'SOLARYS', lagoon:'LAGUNA', candy:'CANDY', clay:'GLINA', azure:'AZUR', lilac:'LILIA', forest:'LASER', ember:'ŻAR' };
const layoutNames = { split:'DWIE KOLUMNY', stack:'STOS', wide:'SZEROKI KADR' };
let heroIndex = 0;
let heroTimer;
let chromaTimers = [];
let waveTimer;
let waveIndex = 0;
let wavePaused = false;
let labTimers = [];
let timelineTimers = [];
let timelinePlaying = false;
let timelineIndex = 0;
let filmSequenceTimer = 0;
let subtitleTimer = 0;
let motionPaused = false;

function updatePanelStatus() {
  panelStatus.textContent = `${themeNames[body.dataset.theme]} / ${layoutNames[body.dataset.layout]}`;
}
function selectTheme(theme) {
  if (!themeNames[theme]) return;
  body.dataset.theme = theme;
  themeButtons.forEach((button) => button.classList.toggle('active', button.dataset.themeChoice === theme));
  localStorage.setItem('piko-07-theme', theme);
  updatePanelStatus();
}
function selectLayout(layout) {
  if (!layoutNames[layout]) return;
  body.dataset.layout = layout;
  layoutButtons.forEach((button) => button.classList.toggle('active', button.dataset.layoutChoice === layout));
  localStorage.setItem('piko-07-layout', layout);
  updatePanelStatus();
}
function openPanel() {
  stylePanel.classList.add('open'); panelScrim.classList.add('visible'); stylePanel.setAttribute('aria-hidden','false'); styleTrigger.setAttribute('aria-expanded','true');
}
function closePanel() {
  stylePanel.classList.remove('open'); panelScrim.classList.remove('visible'); stylePanel.setAttribute('aria-hidden','true'); styleTrigger.setAttribute('aria-expanded','false'); styleTrigger.focus();
}
themeButtons.forEach((button) => button.addEventListener('click', () => selectTheme(button.dataset.themeChoice)));
layoutButtons.forEach((button) => button.addEventListener('click', () => selectLayout(button.dataset.layoutChoice)));
styleTrigger.addEventListener('click', openPanel); panelClose.addEventListener('click', closePanel); panelScrim.addEventListener('click', closePanel);
document.getElementById('resetStyles').addEventListener('click', () => { selectTheme('signal'); selectLayout('split'); });
document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && stylePanel.classList.contains('open')) closePanel(); });

function showHero(index) {
  heroIndex = (index + heroScenes.length) % heroScenes.length;
  const scene = heroScenes[heroIndex];
  heroImages.forEach((image, imageIndex) => image.classList.toggle('active', imageIndex === heroIndex));
  heroDots.forEach((dot, dotIndex) => { const active = dotIndex === heroIndex; dot.classList.toggle('active', active); dot.setAttribute('aria-selected', String(active)); });
  heroCount.textContent = `${String(heroIndex + 1).padStart(2,'0')} / 05`;
  heroCaption.textContent = scene.title;
  heroOpen.dataset.photo = scene.image;
  heroOpen.dataset.caption = scene.caption;
}
function scheduleHero() {
  window.clearInterval(heroTimer);
  if (!motionPaused) heroTimer = window.setInterval(() => showHero(heroIndex + 1), 4400);
}
heroDots.forEach((button) => button.addEventListener('click', () => { showHero(Number(button.dataset.hero)); scheduleHero(); }));

function selectRadar(index) {
  const selected = (index + radarScenes.length) % radarScenes.length;
  const scene = radarScenes[selected];
  radarTabs.forEach((button, buttonIndex) => { const active = buttonIndex === selected; button.classList.toggle('active', active); button.setAttribute('aria-selected', String(active)); });
  radarFrame.classList.remove('changing'); void radarFrame.offsetWidth; radarFrame.classList.add('changing');
  radarImage.src = scene.image; radarImage.alt = scene.name;
  radarNumber.textContent = String(selected + 1).padStart(2,'0'); radarName.textContent = scene.name; radarText.textContent = scene.text;
  radarOpen.dataset.photo = scene.image; radarOpen.dataset.caption = scene.caption;
  window.setTimeout(() => radarFrame.classList.remove('changing'), 820);
}
radarTabs.forEach((button) => button.addEventListener('click', () => selectRadar(Number(button.dataset.radar))));

function railStep(direction) {
  const width = shelfCards[0].getBoundingClientRect().width;
  const gap = Number.parseFloat(getComputedStyle(sceneRail).gap) || 18;
  sceneRail.scrollBy({ left:direction * (width + gap), behavior:'smooth' });
}
function updateRail() {
  const width = shelfCards[0].getBoundingClientRect().width;
  const gap = Number.parseFloat(getComputedStyle(sceneRail).gap) || 18;
  const current = Math.max(0,Math.min(shelfCards.length - 1,Math.round(sceneRail.scrollLeft / (width + gap))));
  railCount.textContent = String(current + 1).padStart(2,'0');
}
document.getElementById('railPrev').addEventListener('click', () => railStep(-1));
document.getElementById('railNext').addEventListener('click', () => railStep(1));
sceneRail.addEventListener('scroll', updateRail, { passive:true });
sceneRail.addEventListener('keydown', (event) => { if (event.key === 'ArrowLeft') { event.preventDefault(); railStep(-1); } if (event.key === 'ArrowRight') { event.preventDefault(); railStep(1); } });

function clearLabTimers() { labTimers.forEach((timer) => window.clearTimeout(timer)); labTimers = []; }
function selectEffect(effect, preserveTimers = false) {
  const config = effects[effect]; if (!config) return;
  if (!preserveTimers) clearLabTimers();
  effectButtons.forEach((button) => button.classList.toggle('active', button.dataset.effectChoice === effect));
  labStage.dataset.effect = effect; labImage.src = config.image; labImage.alt = config.status;
  labCode.textContent = config.code; labStatus.textContent = config.status; labNotice.textContent = config.notice;
  labStage.classList.remove('is-playing'); void labStage.offsetWidth; labStage.classList.add('is-playing');
  labTimers.push(window.setTimeout(() => labStage.classList.remove('is-playing'), 1800));
}
effectButtons.forEach((button) => button.addEventListener('click', () => selectEffect(button.dataset.effectChoice)));
runLab.addEventListener('click', () => {
  if (motionPaused) setMotion(false);
  clearLabTimers();
  const names = Object.keys(effects);
  names.forEach((effect,index) => labTimers.push(window.setTimeout(() => selectEffect(effect, true), index * 1150)));
  labNotice.textContent = 'PEŁNA PRÓBA W TOKU / PIĘĆ MODUŁÓW';
});

function clearChromaTimers() { chromaTimers.forEach((timer) => window.clearTimeout(timer)); chromaTimers = []; }
function selectChroma(mode, preserveTimers = false) {
  const config = chromaModes[mode]; if (!config) return;
  if (!preserveTimers) clearChromaTimers();
  chromaButtons.forEach((button) => button.classList.toggle('active', button.dataset.chromaChoice === mode));
  chromaStage.dataset.chroma = mode; chromaImage.src = config.image; chromaImage.alt = config.label;
  chromaCode.textContent = config.code; chromaLabel.textContent = config.label; chromaNotice.textContent = `${config.notice} / ENERGIA ${energyRange.value}%`;
  chromaStage.classList.remove('is-mixing'); void chromaStage.offsetWidth; chromaStage.classList.add('is-mixing');
  chromaTimers.push(window.setTimeout(() => chromaStage.classList.remove('is-mixing'), 1600));
}
chromaButtons.forEach((button) => button.addEventListener('click', () => selectChroma(button.dataset.chromaChoice)));
energyRange.addEventListener('input', () => {
  const value = Number(energyRange.value); chromaStage.style.setProperty('--energy', String(value / 100)); energyOutput.value = `${value}%`; chromaNotice.textContent = `ENERGIA USTAWIONA / ${value}%`;
});
sparkButtons.forEach((button) => button.addEventListener('click', () => {
  sparkButtons.forEach((item) => item.classList.toggle('active', item === button)); chromaStage.dataset.spark = button.dataset.spark; chromaNotice.textContent = `AKCENT ${button.dataset.spark.toUpperCase()} / GOTOWY`;
}));
playChroma.addEventListener('click', () => {
  if (motionPaused) setMotion(false);
  clearChromaTimers(); const modes = Object.keys(chromaModes);
  modes.forEach((mode,index) => chromaTimers.push(window.setTimeout(() => selectChroma(mode, true), index * 1200)));
  chromaNotice.textContent = 'MIKS W TOKU / CZTERY MATERIAŁY';
});

function showWave(index) {
  waveIndex = (index + waveScenes.length) % waveScenes.length;
  const scene = waveScenes[waveIndex];
  waveImages.forEach((image,imageIndex) => image.classList.toggle('active', imageIndex === waveIndex));
  waveDots.forEach((dot,dotIndex) => { const active = dotIndex === waveIndex; dot.classList.toggle('active', active); dot.setAttribute('aria-selected', String(active)); });
  waveNumber.textContent = String(waveIndex + 1).padStart(2,'0'); waveTitleText.textContent = scene.title; waveTime.textContent = wavePaused ? 'PAUZA' : 'AUTOPLAY';
  waveStage.classList.remove('is-running'); void waveStage.offsetWidth; if (!wavePaused) waveStage.classList.add('is-running');
}
function scheduleWave() { window.clearInterval(waveTimer); if (!wavePaused && !motionPaused) waveTimer = window.setInterval(() => showWave(waveIndex + 1), 4600); }
function pauseWave() { wavePaused = true; window.clearInterval(waveTimer); waveStage.classList.remove('is-running'); waveTime.textContent = 'PAUZA'; waveToggle.setAttribute('aria-pressed','true'); waveToggle.innerHTML = '<span aria-hidden="true">▶</span> WZNÓW'; }
function resumeWave() { wavePaused = false; waveToggle.setAttribute('aria-pressed','false'); waveToggle.innerHTML = '<span aria-hidden="true">Ⅱ</span> PAUZA'; showWave(waveIndex); scheduleWave(); }
document.getElementById('wavePrev').addEventListener('click', () => { showWave(waveIndex - 1); scheduleWave(); });
document.getElementById('waveNext').addEventListener('click', () => { showWave(waveIndex + 1); scheduleWave(); });
waveDots.forEach((button) => button.addEventListener('click', () => { showWave(Number(button.dataset.wave)); scheduleWave(); }));
waveToggle.addEventListener('click', () => wavePaused ? resumeWave() : pauseWave());
waveStage.addEventListener('keydown', (event) => { if (event.key === 'ArrowLeft') { event.preventDefault(); showWave(waveIndex - 1); scheduleWave(); } if (event.key === 'ArrowRight') { event.preventDefault(); showWave(waveIndex + 1); scheduleWave(); } if (event.key === ' ') { event.preventDefault(); wavePaused ? resumeWave() : pauseWave(); } });

atlasShuffle.addEventListener('click', () => {
  atlasGrid.classList.toggle('shuffled');
  atlasShuffle.innerHTML = atlasGrid.classList.contains('shuffled') ? 'Przywróć układ <span>↺</span>' : 'Przemieszaj układ <span>↻</span>';
});

function clearTimelineTimers() {
  timelineTimers.forEach((timer) => window.clearTimeout(timer));
  timelineTimers = [];
  window.clearTimeout(filmSequenceTimer);
}
function typeFilmSubtitle(text) {
  window.clearInterval(subtitleTimer);
  timelineSubtitle.textContent = '';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    timelineSubtitle.textContent = text;
    return;
  }
  let cursor = 0;
  subtitleTimer = window.setInterval(() => {
    cursor += 1;
    timelineSubtitle.textContent = text.slice(0, cursor);
    if (cursor >= text.length) window.clearInterval(subtitleTimer);
  }, 28);
}
function showTimeline(index) {
  timelineIndex = (index + timelineScenes.length) % timelineScenes.length;
  const scene = timelineScenes[timelineIndex];
  timelineStops.forEach((button, buttonIndex) => {
    const active = buttonIndex === timelineIndex;
    button.closest('li').classList.toggle('active', active);
    button.setAttribute('aria-current', active ? 'step' : 'false');
  });
  timelineStage.classList.remove('changing'); void timelineStage.offsetWidth; timelineStage.classList.add('changing');
  timelineImage.src = scene.image;
  timelineImage.alt = scene.label;
  timelineNumber.textContent = String(timelineIndex + 1).padStart(2,'0');
  timelineLabel.textContent = scene.label;
  timelineTime.textContent = scene.time;
  filmProgress.textContent = String(timelineIndex + 1).padStart(2,'0');
  filmProgressBar.style.width = `${((timelineIndex + 1) / timelineScenes.length) * 100}%`;
  typeFilmSubtitle(scene.subtitle);
  timelineTimers.push(window.setTimeout(() => timelineStage.classList.remove('changing'), 850));
}
function stopTimelineSequence() {
  clearTimelineTimers();
  timelinePlaying = false;
  timelineStage.classList.remove('is-playing');
  startTimeline.setAttribute('aria-pressed','false');
  startTimeline.innerHTML = 'Wznów film <b>▶</b>';
}
function scheduleFilmFrame() {
  filmSequenceTimer = window.setTimeout(() => {
    if (timelineIndex >= timelineScenes.length - 1) {
      stopTimelineSequence();
      return;
    }
    showTimeline(timelineIndex + 1);
    scheduleFilmFrame();
  }, 3800);
}
function startTimelineSequence() {
  if (motionPaused) setMotion(false);
  if (timelinePlaying) return;
  if (timelineIndex >= timelineScenes.length - 1) showTimeline(0);
  timelinePlaying = true;
  timelineStage.classList.add('is-playing');
  startTimeline.setAttribute('aria-pressed','true');
  startTimeline.innerHTML = 'Film leci… <b>▶</b>';
  scheduleFilmFrame();
}
timelineStops.forEach((button) => button.addEventListener('click', () => {
  stopTimelineSequence();
  showTimeline(Number(button.dataset.stop));
}));
timelinePrev.addEventListener('click', () => { stopTimelineSequence(); showTimeline(timelineIndex - 1); });
timelineNext.addEventListener('click', () => { stopTimelineSequence(); showTimeline(timelineIndex + 1); });
startTimeline.addEventListener('click', startTimelineSequence);
stopTimeline.addEventListener('click', stopTimelineSequence);

function openLightbox(button) {
  lightboxImage.src = button.dataset.photo;
  lightboxImage.alt = button.querySelector('img')?.alt || 'Powiększony kadr Piko';
  lightboxCaption.textContent = button.dataset.caption;
  lightbox.showModal();
}
document.querySelectorAll('.image-open[data-photo]').forEach((button) => button.addEventListener('click', () => openLightbox(button)));
lightboxClose.addEventListener('click', () => lightbox.close());
lightbox.addEventListener('click', (event) => { if (event.target === lightbox) lightbox.close(); });

function playFinaleEffect() {
  if (motionPaused) setMotion(false);
  finaleEffect.classList.remove('is-running'); void finaleEffect.offsetWidth; finaleEffect.classList.add('is-running');
  finaleEffect.setAttribute('aria-pressed','true');
  window.setTimeout(() => { finaleEffect.classList.remove('is-running'); finaleEffect.setAttribute('aria-pressed','false'); }, 2900);
}
finaleEffect.addEventListener('click', playFinaleEffect);
finaleReplay.addEventListener('click', playFinaleEffect);

function setMotion(paused) {
  motionPaused = paused; body.classList.toggle('motion-paused', paused);
  motionToggle.textContent = paused ? '▶' : 'Ⅱ'; motionToggle.title = paused ? 'Wznów ruch' : 'Pauza ruchu'; motionToggle.setAttribute('aria-label', motionToggle.title); motionToggle.setAttribute('aria-pressed', String(paused));
  localStorage.setItem('piko-07-motion-paused', String(paused));
  if (paused) { window.clearInterval(heroTimer); window.clearInterval(waveTimer); waveStage.classList.remove('is-running'); stopTimelineSequence(); clearLabTimers(); clearChromaTimers(); }
  else { scheduleHero(); if (!wavePaused) { showWave(waveIndex); scheduleWave(); } }
}
function replayIntro() {
  body.classList.remove('intro-replay'); void body.offsetWidth; body.classList.add('intro-replay'); window.setTimeout(() => body.classList.remove('intro-replay'), 1000);
}
function globalSequence() {
  if (motionPaused) setMotion(false);
  showHero(0); selectRadar(0); selectEffect('pulse'); selectChroma('flare'); showWave(0); scheduleWave(); startTimelineSequence(); replayIntro(); playFinaleEffect();
}
motionToggle.addEventListener('click', () => setMotion(!motionPaused));
introReplay.addEventListener('click', replayIntro); globalReplay.addEventListener('click', globalSequence);

const observer = new IntersectionObserver((entries) => entries.forEach((entry) => { if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); } }), { threshold:.12 });
document.querySelectorAll('.reveal').forEach((element) => observer.observe(element));
document.addEventListener('visibilitychange', () => { if (document.hidden) { window.clearInterval(heroTimer); window.clearInterval(waveTimer); } else if (!motionPaused) { scheduleHero(); if (!wavePaused) scheduleWave(); } });

selectTheme(localStorage.getItem('piko-07-theme') || 'signal');
selectLayout(localStorage.getItem('piko-07-layout') || 'split');
showWave(0);
if (localStorage.getItem('piko-07-motion-paused') === 'true') setMotion(true); else { scheduleHero(); scheduleWave(); }
