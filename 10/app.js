(() => {
  const slides = [...document.querySelectorAll('[data-slide]')];
  const chapters = [...document.querySelectorAll('[data-jump]')];
  const voices = [...document.querySelectorAll('[data-voice]')];
  const screen = document.querySelector('#comedyScreen');
  const startCard = document.querySelector('#startCard');
  const startButton = document.querySelector('#startComedy');
  const playButton = document.querySelector('#playComedy');
  const pauseButton = document.querySelector('#pauseComedy');
  const muteButton = document.querySelector('#muteToggle');
  const volume = document.querySelector('#volume');
  const currentCount = document.querySelector('#currentCount');
  const timeReadout = document.querySelector('#timeReadout');
  const progress = document.querySelector('#progressFill');
  const voiceStatus = document.querySelector('#voiceStatus');

  // With audio, every slide waits for its whole joke. Silent mode keeps the comedy moving.
  const silentTimings = [3600, 4100, 4100, 4100, 4100, 4100, 4100, 4100, 3600, 4600];
  const readouts = ['08:00', '08:01', '08:02', '08:04', '08:06', '08:08', '08:11', '08:14', '08:17', '08:20'];
  const postNarrationHold = 700;
  let current = 0;
  let timer = null;
  let running = false;
  let muted = false;

  const setStatus = (text) => { voiceStatus.innerHTML = '<i></i> ' + text; };
  const pad = (value) => String(value + 1).padStart(2, '0');
  const clearTimer = () => { window.clearTimeout(timer); timer = null; };

  function stopOtherVoices() {
    voices.forEach((voice) => {
      voice.pause();
      try { voice.currentTime = 0; } catch { /* media metadata may not be ready */ }
    });
  }

  function render(index) {
    clearTimer();
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, slideIndex) => slide.classList.toggle('is-active', slideIndex === current));
    chapters.forEach((chapter, chapterIndex) => chapter.classList.toggle('is-current', chapterIndex === current));
    currentCount.textContent = pad(current);
    timeReadout.textContent = readouts[current];
    progress.style.width = `${((current + 1) / slides.length) * 100}%`;
    screen.setAttribute('aria-label', `Komedia, kadr ${current + 1} z ${slides.length}`);
  }

  async function playVoice(index) {
    if (muted) {
      setStatus('LEKTOR / WYCISZONY');
      if (running) scheduleSilentNext();
      return;
    }
    const voice = voices[index];
    if (!voice) return;
    stopOtherVoices();
    voice.volume = Number(volume.value);
    voice.muted = false;
    try {
      await voice.play();
      setStatus('LEKTOR / W TRAKCIE');
    } catch {
      setStatus('LEKTOR / BRAK ODTWARZANIA');
      if (running) scheduleSilentNext();
    }
  }

  function advanceComedy() {
    clearTimer();
    if (!running) return;
    if (current === slides.length - 1) {
      finishComedy();
      return;
    }
    render(current + 1);
    playVoice(current);
  }

  function scheduleSilentNext() {
    clearTimer();
    if (!running) return;
    timer = window.setTimeout(advanceComedy, silentTimings[current]);
  }

  function startComedy(restart = false) {
    if (restart || current === slides.length - 1) render(0);
    startCard.classList.add('is-hidden');
    running = true;
    document.body.classList.add('is-running');
    pauseButton.setAttribute('aria-pressed', 'true');
    pauseButton.textContent = 'PAUZA';
    playButton.innerHTML = '<span>↻</span><b>OD POCZĄTKU</b>';
    playVoice(current);
  }

  function pauseComedy() {
    running = false;
    document.body.classList.remove('is-running');
    clearTimer();
    voices.forEach((voice) => voice.pause());
    pauseButton.setAttribute('aria-pressed', 'false');
    pauseButton.textContent = 'WZNÓW';
    setStatus(muted ? 'LEKTOR / WYCISZONY' : 'LEKTOR / PAUZA');
  }

  function finishComedy() {
    running = false;
    document.body.classList.remove('is-running');
    clearTimer();
    pauseButton.setAttribute('aria-pressed', 'false');
    pauseButton.textContent = 'KONIEC';
    setStatus(muted ? 'LEKTOR / WYCISZONY' : 'LEKTOR / KONIEC HISTORII');
  }

  startButton.addEventListener('click', () => startComedy(true));
  playButton.addEventListener('click', () => startComedy(true));
  pauseButton.addEventListener('click', () => { if (running) pauseComedy(); else startComedy(false); });

  chapters.forEach((chapter) => {
    chapter.addEventListener('click', () => {
      pauseComedy();
      startCard.classList.add('is-hidden');
      render(Number(chapter.dataset.jump));
      playVoice(current);
      document.querySelector('#comedy').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  muteButton.addEventListener('click', () => {
    muted = !muted;
    voices.forEach((voice) => { voice.muted = muted; if (muted) voice.pause(); });
    muteButton.setAttribute('aria-pressed', String(muted));
    muteButton.textContent = muted ? 'DŹWIĘK: WYŁ.' : 'DŹWIĘK: WŁ.';
    setStatus(muted ? 'LEKTOR / WYCISZONY' : (running ? 'LEKTOR / W TRAKCIE' : 'LEKTOR / GOTOWY'));
    if (running) {
      clearTimer();
      if (muted) scheduleSilentNext(); else playVoice(current);
    }
  });

  volume.addEventListener('input', () => {
    voices.forEach((voice) => { voice.volume = Number(volume.value); });
    if (muted) muteButton.click();
  });

  window.addEventListener('keydown', (event) => {
    if (event.target instanceof Element && event.target.matches('input')) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      render(current + (event.key === 'ArrowRight' ? 1 : -1));
      playVoice(current);
    }
    if (event.key === ' ') {
      event.preventDefault();
      if (running) pauseComedy(); else startComedy(false);
    }
  });

  voices.forEach((voice, index) => {
    voice.volume = Number(volume.value);
    voice.addEventListener('ended', () => {
      if (!running || muted || index !== current) return;
      setStatus('LEKTOR / PUENTA WYBRZMIAŁA');
      clearTimer();
      timer = window.setTimeout(advanceComedy, postNarrationHold);
    });
    voice.addEventListener('error', () => {
      if (index !== current) return;
      setStatus('LEKTOR / PLIK NIEDOSTĘPNY');
      if (running) scheduleSilentNext();
    });
  });

  render(0);
})();
