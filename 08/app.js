(() => {
  const shots = [...document.querySelectorAll('[data-shot]')];
  const captions = [...document.querySelectorAll('[data-caption]')];
  const sequenceButtons = [...document.querySelectorAll('[data-select-shot]')];
  const reel = document.querySelector('.reel');
  const playButton = document.querySelector('#playFilm');
  const pauseButton = document.querySelector('#pauseFilm');
  const nextButton = document.querySelector('#nextShot');
  const timecode = document.querySelector('#timecode');
  const footerStatus = document.querySelector('#footerStatus');
  const voiceState = document.querySelector('#voiceState');
  const voice = document.querySelector('#voiceover');
  const volume = document.querySelector('#volume');
  const muteButton = document.querySelector('#muteVoice');

  const codes = ['00:00:00:08', '00:00:11:08', '00:00:22:08'];
  const cadence = 11000;
  let activeShot = 0;
  let timer = null;
  let isRunning = false;

  const setVoiceState = (value) => { voiceState.textContent = value; };

  function renderShot(next) {
    activeShot = (next + shots.length) % shots.length;
    shots.forEach((shot, index) => shot.classList.toggle('is-active', index === activeShot));
    captions.forEach((caption, index) => caption.classList.toggle('is-active', index === activeShot));
    sequenceButtons.forEach((button, index) => button.classList.toggle('is-current', index === activeShot));
    timecode.textContent = codes[activeShot];
  }

  function stopTimer() {
    window.clearInterval(timer);
    timer = null;
  }

  function beginTimer() {
    stopTimer();
    timer = window.setInterval(() => renderShot(activeShot + 1), cadence);
  }

  async function startFilm() {
    isRunning = true;
    document.body.classList.add('is-running');
    reel.setAttribute('aria-label', 'Film jest odtwarzany, kadr ' + (activeShot + 1));
    pauseButton.setAttribute('aria-pressed', 'true');
    pauseButton.innerHTML = '<span>Ⅱ</span> ZATRZYMAJ KADR';
    footerStatus.textContent = 'FILM W RUCHU';
    beginTimer();
    try {
      await voice.play();
      setVoiceState('LEKTOR / W TRAKCIE');
    } catch {
      setVoiceState('LEKTOR / KLIKNIJ, ABY ODTWORZYĆ');
    }
  }

  function pauseFilm() {
    isRunning = false;
    document.body.classList.remove('is-running');
    reel.setAttribute('aria-label', 'Film zatrzymany, kadr ' + (activeShot + 1));
    pauseButton.setAttribute('aria-pressed', 'false');
    pauseButton.innerHTML = '<span>▶</span> WZNÓW FILM';
    footerStatus.textContent = 'KADR ZATRZYMANY';
    stopTimer();
    voice.pause();
    if (!voice.muted) setVoiceState('LEKTOR / PAUZA');
  }

  playButton.addEventListener('click', () => {
    if (!isRunning) startFilm();
    else {
      voice.currentTime = 0;
      renderShot(0);
      beginTimer();
      setVoiceState('LEKTOR / OD POCZĄTKU');
    }
  });

  pauseButton.addEventListener('click', () => {
    if (isRunning) pauseFilm();
    else startFilm();
  });

  nextButton.addEventListener('click', () => {
    renderShot(activeShot + 1);
    if (isRunning) beginTimer();
  });

  sequenceButtons.forEach((button) => {
    button.addEventListener('click', () => {
      renderShot(Number(button.dataset.selectShot));
      document.querySelector('#start').scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (isRunning) beginTimer();
    });
  });

  volume.addEventListener('input', () => {
    voice.volume = Number(volume.value);
    if (voice.muted) {
      voice.muted = false;
      muteButton.setAttribute('aria-pressed', 'false');
      muteButton.textContent = 'DŹWIĘK: WŁ.';
    }
  });

  muteButton.addEventListener('click', () => {
    voice.muted = !voice.muted;
    const muted = voice.muted;
    muteButton.setAttribute('aria-pressed', String(muted));
    muteButton.textContent = muted ? 'DŹWIĘK: WYŁ.' : 'DŹWIĘK: WŁ.';
    setVoiceState(muted ? 'LEKTOR / WYCISZONY' : (isRunning ? 'LEKTOR / W TRAKCIE' : 'LEKTOR / GOTOWY'));
  });

  voice.volume = Number(volume.value);
  voice.addEventListener('error', () => setVoiceState('LEKTOR / PLIK NIEDOSTĘPNY'));
  voice.addEventListener('waiting', () => { if (isRunning) setVoiceState('LEKTOR / ŁADOWANIE'); });
  voice.addEventListener('playing', () => { if (!voice.muted) setVoiceState('LEKTOR / W TRAKCIE'); });

  renderShot(0);
})();
