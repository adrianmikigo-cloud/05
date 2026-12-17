(() => {
  const body = document.body;
  const storageKey = 'kinematic-13-motion-profile';
  const labels = { lite: 'PROSTA', balanced: 'ŚREDNIA', full: 'WYDAJNA' };
  const descriptions = {
    lite: 'Najlżejsza wersja: podstawowe przejścia i przyciski, ograniczone warstwy dekoracyjne.',
    balanced: 'Zrównoważona wersja: pełna obsługa scen z umiarkowaną liczbą efektów.',
    full: 'Pełna wersja: wszystkie warstwy, promienie, orbity oraz automatyczne przejścia.'
  };

  const overlay = document.createElement('section');
  overlay.className = 'performance-check';
  overlay.id = 'performanceCheck';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Test wydajności animacji');
  overlay.innerHTML = `
    <div class="performance-card">
      <p class="performance-eyebrow"><i></i> TEST URZĄDZENIA</p>
      <h2>Dobieramy<br><em>tempo ruchu.</em></h2>
      <p class="performance-status" id="performanceStatus">Sprawdzam płynność przeglądarki…</p>
      <div class="performance-meter" aria-hidden="true"><span id="performanceMeter"></span></div>
      <div class="performance-modes" role="group" aria-label="Wybierz wydajność animacji">
        <button type="button" data-performance-mode="lite"><b>01</b><span>PROSTA</span><i>lekka</i></button>
        <button type="button" data-performance-mode="balanced"><b>02</b><span>ŚREDNIA</span><i>balans</i></button>
        <button type="button" data-performance-mode="full"><b>03</b><span>WYDAJNA</span><i>pełna</i></button>
      </div>
      <button type="button" class="performance-apply" id="performanceApply">URUCHOM REKOMENDOWANĄ <b id="recommendedMode">…</b></button>
      <p class="performance-note">Możesz zmienić wybór później przyciskiem TRYB RUCHU.</p>
    </div>`;
  document.body.appendChild(overlay);

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'performance-trigger';
  trigger.setAttribute('aria-label', 'Otwórz wybór trybu ruchu');
  trigger.innerHTML = '<span>◌</span> TRYB RUCHU';
  document.body.appendChild(trigger);

  const status = overlay.querySelector('#performanceStatus');
  const meter = overlay.querySelector('#performanceMeter');
  const recommended = overlay.querySelector('#recommendedMode');
  const applyButton = overlay.querySelector('#performanceApply');
  const modeButtons = [...overlay.querySelectorAll('[data-performance-mode]')];
  let recommendedMode = 'balanced';
  let probeTimer = 0;

  function setSelected(mode) {
    modeButtons.forEach((button) => {
      const selected = button.dataset.performanceMode === mode;
      button.classList.toggle('active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
  }
  function applyMode(mode, close = true) {
    const safeMode = labels[mode] ? mode : 'balanced';
    body.dataset.performance = safeMode;
    try { localStorage.setItem(storageKey, safeMode); } catch { /* a session-only choice is still valid */ }
    trigger.innerHTML = `<span>◌</span> ${labels[safeMode]}`;
    trigger.dataset.mode = safeMode;
    setSelected(safeMode);
    document.dispatchEvent(new CustomEvent('motionprofilechange', { detail: { mode: safeMode } }));
    if (close) {
      overlay.classList.remove('open');
      overlay.setAttribute('aria-hidden', 'true');
    }
  }
  function setRecommendation(mode, message) {
    recommendedMode = mode;
    status.textContent = message;
    recommended.textContent = labels[mode];
    applyButton.disabled = false;
    setSelected(mode);
    meter.style.width = mode === 'lite' ? '34%' : mode === 'balanced' ? '67%' : '100%';
  }
  function runProbe() {
    window.clearTimeout(probeTimer);
    applyButton.disabled = true;
    status.textContent = 'Sprawdzam płynność przeglądarki…';
    recommended.textContent = '…';
    meter.style.width = '12%';
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const saveData = navigator.connection?.saveData;
    const cores = navigator.hardwareConcurrency || 4;
    const memory = navigator.deviceMemory || 4;
    if (reduced || saveData) {
      probeTimer = window.setTimeout(() => setRecommendation('lite', 'Wykryto ograniczenie animacji lub oszczędzanie danych. Polecam tryb PROSTA.'), 240);
      return;
    }
    const requestFrame = window.requestAnimationFrame || ((callback) => window.setTimeout(() => callback(performance.now()), 16));
    let frames = 0;
    let last = 0;
    let total = 0;
    const started = performance.now();
    const probe = (now) => {
      if (last) total += now - last;
      last = now; frames += 1;
      if (now - started < 420 && frames < 32) {
        requestFrame(probe);
        return;
      }
      const average = total / Math.max(1, frames - 1);
      const mode = average < 23 && cores >= 6 && memory >= 4 ? 'full' : average < 39 ? 'balanced' : 'lite';
      const detail = mode === 'full' ? 'Przeglądarka jest gotowa na pełne warstwy ruchu.' : mode === 'balanced' ? 'Polecam równowagę płynności i liczby efektów.' : 'Polecam lekką wersję, aby ruch był czytelny i płynny.';
      setRecommendation(mode, detail);
    };
    requestFrame(probe);
  }
  function open() {
    overlay.classList.add('open');
    overlay.setAttribute('aria-hidden', 'false');
    runProbe();
  }
  modeButtons.forEach((button) => button.addEventListener('click', () => applyMode(button.dataset.performanceMode)));
  applyButton.addEventListener('click', () => applyMode(recommendedMode));
  trigger.addEventListener('click', open);
  document.addEventListener('keydown', (event) => {
    let hasSavedChoice = false;
    try { hasSavedChoice = Boolean(localStorage.getItem(storageKey)); } catch { /* storage is unavailable */ }
    if (event.key === 'Escape' && overlay.classList.contains('open') && hasSavedChoice) {
      overlay.classList.remove('open');
      overlay.setAttribute('aria-hidden', 'true');
    }
  });

  let saved = null;
  try { saved = localStorage.getItem(storageKey); } catch { /* storage is unavailable */ }
  if (saved && labels[saved]) applyMode(saved, false);
  else {
    body.dataset.performance = 'balanced';
    window.setTimeout(open, 550);
  }
})();
