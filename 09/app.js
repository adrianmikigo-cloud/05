(() => {
  const slides = [...document.querySelectorAll('[data-slide]')];
  const chapters = [...document.querySelectorAll('[data-jump]')];
  const voices = [...document.querySelectorAll('[data-voice]')];
  const screen = document.querySelector('#trailerScreen');
  const startCard = document.querySelector('#startCard');
  const startButton = document.querySelector('#startTrailer');
  const playButton = document.querySelector('#playTrailer');
  const pauseButton = document.querySelector('#pauseTrailer');
  const muteButton = document.querySelector('#muteToggle');
  const volume = document.querySelector('#volume');
  const currentCount = document.querySelector('#currentCount');
  const timeReadout = document.querySelector('#timeReadout');
  const progress = document.querySelector('#progressFill');
  const voiceStatus = document.querySelector('#voiceStatus');

  // Silent mode keeps a trailer rhythm; audible mode always waits for the whole spoken line.
  const silentTimings = [4200, 4200, 4200, 4200, 4200, 4200, 4200, 4200, 4200, 4500];
  const readouts = ['00:00', '00:04', '00:08', '00:12', '00:16', '00:21', '00:25', '00:29', '00:33', '00:37'];
  const postNarrationHold = 900;
  let current = 0;
  let timer = null;
  let running = false;
  let muted = false;

  const setStatus = (text) => { voiceStatus.innerHTML = '<i></i> ' + text; };
  const pad = (value) => String(value + 1).padStart(2, '0');

  function clearTimer() {
    window.clearTimeout(timer);
    timer = null;
  }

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
    screen.setAttribute('aria-label', `Trailer, kadr ${current + 1} z ${slides.length}`);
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

  function advanceTrailer() {
    clearTimer();
    if (!running) return;
    if (current === slides.length - 1) {
      finishTrailer();
      return;
    }
    render(current + 1);
    playVoice(current);
  }

  function scheduleSilentNext() {
    clearTimer();
    if (!running) return;
    timer = window.setTimeout(advanceTrailer, silentTimings[current]);
  }

  function startTrailer(restart = false) {
    if (restart || current === slides.length - 1) render(0);
    startCard.classList.add('is-hidden');
    running = true;
    document.body.classList.add('is-running');
    pauseButton.setAttribute('aria-pressed', 'true');
    pauseButton.textContent = 'PAUZA';
    playButton.innerHTML = '<span>↻</span><b>OD POCZĄTKU</b>';
    playVoice(current);
  }

  function pauseTrailer() {
    running = false;
    document.body.classList.remove('is-running');
    clearTimer();
    voices.forEach((voice) => voice.pause());
    pauseButton.setAttribute('aria-pressed', 'false');
    pauseButton.textContent = 'WZNÓW';
    setStatus(muted ? 'LEKTOR / WYCISZONY' : 'LEKTOR / PAUZA');
  }

  function finishTrailer() {
    running = false;
    document.body.classList.remove('is-running');
    clearTimer();
    pauseButton.setAttribute('aria-pressed', 'false');
    pauseButton.textContent = 'KONIEC';
    setStatus(muted ? 'LEKTOR / WYCISZONY' : 'LEKTOR / ZAKOŃCZENIE');
  }

  startButton.addEventListener('click', () => startTrailer(true));
  playButton.addEventListener('click', () => startTrailer(true));
  pauseButton.addEventListener('click', () => {
    if (running) pauseTrailer();
    else startTrailer(false);
  });

  chapters.forEach((chapter) => {
    chapter.addEventListener('click', () => {
      pauseTrailer();
      startCard.classList.add('is-hidden');
      render(Number(chapter.dataset.jump));
      playVoice(current);
      document.querySelector('#trailer').scrollIntoView({ behavior: 'smooth', block: 'start' });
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
      if (muted) scheduleSilentNext();
      else playVoice(current);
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
      if (running) pauseTrailer(); else startTrailer(false);
    }
  });

  voices.forEach((voice, index) => {
    voice.volume = Number(volume.value);
    voice.addEventListener('ended', () => {
      // A slide cannot advance until its own spoken line has reached the end.
      if (!running || muted || index !== current) return;
      setStatus('LEKTOR / WYBRZMIAŁO');
      clearTimer();
      timer = window.setTimeout(advanceTrailer, postNarrationHold);
    });
    voice.addEventListener('error', () => {
      if (index !== current) return;
      setStatus('LEKTOR / PLIK NIEDOSTĘPNY');
      if (running) scheduleSilentNext();
    });
  });

  render(0);
})();
