(() => {
  const slides = [...document.querySelectorAll('[data-slide]')];
  const voices = [...document.querySelectorAll('[data-voice]')];
  const experience = document.querySelector('#experience');
  const stage = document.querySelector('#stage');
  const launch = document.querySelector('#launch');
  const launchButton = document.querySelector('#startComedy');
  const launchNote = document.querySelector('#launchNote');

  // With narration, every frame waits for the complete line. The fallback is only for unavailable audio.
  const silentTimings = [3600, 4100, 4100, 4100, 4100, 4100, 4100, 4100, 3600, 4600];
  const postNarrationHold = 700;
  let current = 0;
  let timer = null;
  let running = false;
  let performanceReady = false;

  const clearTimer = () => { window.clearTimeout(timer); timer = null; };

  function unlockStart(mode) {
    performanceReady = true;
    launchButton.disabled = false;
    launchNote.textContent = `TRYB RUCHU: ${mode.toUpperCase()} / GOTOWE`;
  }

  function stopOtherVoices() {
    voices.forEach((voice) => {
      voice.pause();
      try { voice.currentTime = 0; } catch { /* media may not be seekable yet */ }
    });
  }

  function render(index) {
    clearTimer();
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, slideIndex) => slide.classList.toggle('is-active', slideIndex === current));
    stage.setAttribute('aria-label', `Komedia, kadr ${current + 1} z ${slides.length}`);
  }

  async function playVoice(index) {
    const voice = voices[index];
    if (!voice) return;
    stopOtherVoices();
    try {
      await voice.play();
    } catch {
      if (running) scheduleFallback();
    }
  }

  function advanceComedy() {
    clearTimer();
    if (!running) return;
    if (current === slides.length - 1) {
      running = false;
      document.body.classList.remove('is-playing');
      return;
    }
    render(current + 1);
    playVoice(current);
  }

  function scheduleFallback() {
    clearTimer();
    if (!running) return;
    timer = window.setTimeout(advanceComedy, silentTimings[current]);
  }

  async function enterFullscreen() {
    if (!experience.requestFullscreen || document.fullscreenElement) return;
    try { await experience.requestFullscreen(); } catch { /* the visual experience remains viewport-filling */ }
  }

  async function startComedy() {
    if (!performanceReady) return;
    await enterFullscreen();
    launch.classList.add('is-hidden');
    running = true;
    document.body.classList.add('is-playing');
    render(0);
    playVoice(current);
  }

  launchButton.addEventListener('click', startComedy);

  // A selection in the device-test panel is the explicit permission to launch the film.
  document.addEventListener('motionprofilechange', (event) => unlockStart(event.detail.mode));
  try {
    const saved = localStorage.getItem('kinematic-11-motion-profile');
    if (saved) unlockStart(saved);
  } catch { /* unlock still happens after an explicit choice */ }

  voices.forEach((voice, index) => {
    voice.addEventListener('ended', () => {
      if (!running || index !== current) return;
      clearTimer();
      timer = window.setTimeout(advanceComedy, postNarrationHold);
    });
    voice.addEventListener('error', () => {
      if (running && index === current) scheduleFallback();
    });
  });

  // Invisible keyboard control remains available during fullscreen playback.
  window.addEventListener('keydown', (event) => {
    if (!running) return;
    if (event.key === 'ArrowRight') { event.preventDefault(); render(current + 1); playVoice(current); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); render(current - 1); playVoice(current); }
    if (event.key === ' ') {
      event.preventDefault();
      running = false;
      clearTimer();
      voices.forEach((voice) => voice.pause());
    }
  });

  render(0);
})();
