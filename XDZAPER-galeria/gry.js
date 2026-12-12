(() => {
  const buttons = Array.from(document.querySelectorAll('.game-menu__item'));
  const titles = { memory: 'Memory', kolko: 'Kółko i krzyżyk', refleks: 'Łap gwiazdki', angry: 'Angry Birds 2' };
  const stageTitle = document.querySelector('#stage-title');
  let current = 'memory';
  let stopReflex = () => {};
  buttons.forEach(button => button.addEventListener('click', () => {
    const name = button.dataset.game;
    if (!Object.hasOwn(titles, name)) return;
    if (current === 'refleks' && name !== current) stopReflex();
    current = name;
    buttons.forEach(item => {
      const selected = item === button;
      item.classList.toggle('is-active', selected);
      item.setAttribute('aria-pressed', String(selected));
      document.querySelector(`#game-${item.dataset.game}`).hidden = !selected;
    });
    stageTitle.textContent = titles[name];
    if (name === 'angry') {
      const container = document.querySelector('#angry-container');
      if (!container.firstElementChild) {
        const iframe = document.createElement('iframe');
        iframe.src = 'https://www.madkidgames.com/full/angry-birds-2';
        iframe.title = 'Angry Birds 2 — gra na MadKidGames';
        iframe.setAttribute('scrolling', 'no');
        iframe.setAttribute('loading', 'lazy');
        iframe.referrerPolicy = 'no-referrer-when-downgrade';
        iframe.allowFullscreen = true;
        container.append(iframe);
      }
    } else {
      // Stop the external game when switching away rather than running it unseen.
      document.querySelector('#angry-container').replaceChildren();
    }
  }));

  // MEMORY: six shuffled pairs; pending flips are cancelled on reset.
  const memoryGrid = document.querySelector('#memory-grid');
  const memoryMoves = document.querySelector('#memory-moves');
  const memoryPairs = document.querySelector('#memory-pairs');
  const memoryStatus = document.querySelector('#memory-status');
  const icons = ['★', '◆', '●', '♣', '▲', '♫'];
  let cards = [], first = null, locked = false, moves = 0, pairs = 0, flipTimer = null;
  function shuffle(items) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }
  function memoryPaint() {
    memoryGrid.querySelectorAll('button').forEach((button, index) => {
      const card = cards[index];
      const visible = card.open || card.matched;
      button.textContent = visible ? card.icon : '✳';
      button.classList.toggle('is-open', card.open);
      button.classList.toggle('is-matched', card.matched);
      button.disabled = card.matched;
      button.setAttribute('aria-label', `Karta ${index + 1}: ${card.matched ? 'znaleziona para' : visible ? card.icon : 'zakryta'}`);
      button.setAttribute('aria-pressed', String(visible));
    });
    memoryMoves.textContent = String(moves);
    memoryPairs.textContent = `${pairs} / 6`;
  }
  function resetMemory() {
    clearTimeout(flipTimer); first = null; locked = false; moves = 0; pairs = 0;
    cards = shuffle([...icons, ...icons]).map(icon => ({ icon, open: false, matched: false }));
    memoryGrid.replaceChildren();
    cards.forEach((_, index) => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'memory-card';
      button.dataset.index = String(index);
      memoryGrid.append(button);
    });
    memoryStatus.textContent = 'Powodzenia!'; memoryPaint();
  }
  memoryGrid.addEventListener('click', event => {
    const button = event.target.closest('button[data-index]');
    if (!button || locked) return;
    const index = Number(button.dataset.index), card = cards[index];
    if (card.open || card.matched) return;
    card.open = true;
    if (first === null) { first = index; memoryPaint(); return; }
    moves++;
    const previous = cards[first];
    if (previous.icon === card.icon) {
      previous.matched = card.matched = true;
      previous.open = card.open = false;
      first = null; pairs++;
      memoryStatus.textContent = pairs === 6 ? `Brawo! Wszystkie pary w ${moves} ruchach.` : 'Para znaleziona!';
      memoryPaint();
    } else {
      locked = true; memoryStatus.textContent = 'Spróbuj kolejnej pary.'; memoryPaint();
      flipTimer = setTimeout(() => { previous.open = card.open = false; first = null; locked = false; memoryPaint(); }, 750);
    }
  });
  document.querySelector('#memory-reset').addEventListener('click', resetMemory);
  resetMemory();

  // KÓŁKO I KRZYŻYK: player X, computer O.
  const xoGrid = document.querySelector('#xo-grid');
  const xoStatus = document.querySelector('#xo-status');
  const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  let board = [], xoDone = false, botThinking = false, botTimer = null;
  function outcome(mark) { return lines.some(line => line.every(index => board[index] === mark)); }
  function xoPaint() {
    xoGrid.querySelectorAll('button').forEach((button, index) => {
      const mark = board[index];
      button.textContent = mark;
      button.dataset.mark = mark;
      button.disabled = Boolean(mark) || xoDone || botThinking;
      button.setAttribute('aria-label', `Pole ${index + 1}: ${mark || 'puste'}`);
    });
  }
  function resetXo() {
    clearTimeout(botTimer); board = Array(9).fill(''); xoDone = false; botThinking = false;
    xoGrid.replaceChildren();
    board.forEach((_, index) => {
      const button = document.createElement('button'); button.type = 'button';
      button.className = 'xo-cell'; button.dataset.index = String(index); xoGrid.append(button);
    });
    xoStatus.textContent = 'Twój ruch — wybierz pole.'; xoPaint();
  }
  function finishXo(mark) {
    if (outcome(mark)) {
      xoDone = true; xoStatus.textContent = mark === 'X' ? 'Brawo! Wygrywasz!' : 'Komputer wygrywa! Spróbuj jeszcze raz.';
      return true;
    }
    if (board.every(Boolean)) { xoDone = true; xoStatus.textContent = 'Remis! Spróbuj ponownie.'; return true; }
    return false;
  }
  function pickBotMove() {
    const free = board.map((mark, index) => mark ? -1 : index).filter(index => index >= 0);
    for (const mark of ['O', 'X']) {
      for (const index of free) {
        board[index] = mark; const wins = outcome(mark); board[index] = '';
        if (wins) return index;
      }
    }
    if (free.includes(4)) return 4;
    return free[Math.floor(Math.random() * free.length)];
  }
  xoGrid.addEventListener('click', event => {
    const button = event.target.closest('button[data-index]');
    if (!button || xoDone || botThinking) return;
    const index = Number(button.dataset.index);
    if (board[index]) return;
    board[index] = 'X';
    if (finishXo('X')) { xoPaint(); return; }
    botThinking = true; xoStatus.textContent = 'Ruch komputera…'; xoPaint();
    botTimer = setTimeout(() => {
      board[pickBotMove()] = 'O'; botThinking = false;
      if (!finishXo('O')) xoStatus.textContent = 'Twój ruch — wybierz pole.';
      xoPaint();
    }, 350);
  });
  document.querySelector('#xo-reset').addEventListener('click', resetXo);
  resetXo();

  // REFLEKS: deadline based on wall-clock time, including when tab is inactive.
  const reflexBoard = document.querySelector('#reflex-board');
  const target = document.querySelector('#reflex-target');
  const hint = document.querySelector('#reflex-hint');
  const reflexStatus = document.querySelector('#reflex-status');
  const reflexTime = document.querySelector('#reflex-time');
  const reflexScore = document.querySelector('#reflex-score');
  const reflexStart = document.querySelector('#reflex-start');
  let score = 0, deadline = 0, timer = null;
  function moveTarget() {
    const maxX = Math.max(0, reflexBoard.clientWidth - target.offsetWidth);
    const maxY = Math.max(0, reflexBoard.clientHeight - target.offsetHeight);
    target.style.left = `${Math.floor(Math.random() * (maxX + 1))}px`;
    target.style.top = `${Math.floor(Math.random() * (maxY + 1))}px`;
  }
  function finishReflex(message) {
    clearInterval(timer); timer = null; deadline = 0; target.hidden = true; hint.hidden = false;
    reflexStart.textContent = 'GRAJ PONOWNIE ↻'; reflexStatus.textContent = message;
  }
  stopReflex = () => { if (timer) finishReflex(`Gra przerwana. Wynik: ${score}.`); };
  function tick() {
    const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    reflexTime.textContent = `${seconds} s`;
    if (seconds === 0) finishReflex(`Koniec! Twój wynik: ${score}.`);
  }
  reflexStart.addEventListener('click', () => {
    clearInterval(timer); score = 0; reflexScore.textContent = '0';
    reflexTime.textContent = '20 s'; deadline = Date.now() + 20000;
    hint.hidden = true; target.hidden = false; reflexStart.textContent = 'ZACZNIJ OD NOWA ↻';
    reflexStatus.textContent = 'Łap gwiazdki!'; moveTarget(); timer = setInterval(tick, 100);
  });
  target.addEventListener('click', () => {
    if (!timer) return;
    if (Date.now() >= deadline) { tick(); return; }
    score++; reflexScore.textContent = String(score); moveTarget();
  });
})();
