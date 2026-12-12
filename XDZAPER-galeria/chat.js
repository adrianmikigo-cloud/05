// A shared public room using hack.chat's WebSocket. The page keeps no history
// in localStorage or a database. The remote service has its own retention policy.
(() => {
  const endpoint = 'wss://hack.chat/chat-ws';
  const channel = 'xdzaper_gaming_community';
  const maxAge = 30 * 60 * 1000;
  const joinForm = document.querySelector('#chat-join');
  const sendForm = document.querySelector('#chat-send');
  const nickInput = document.querySelector('#chat-nick');
  const input = document.querySelector('#chat-text');
  const sendButton = sendForm.querySelector('[type="submit"]');
  const leaveButton = document.querySelector('#chat-leave');
  const status = document.querySelector('#chat-status');
  const messages = document.querySelector('#chat-messages');
  const exportButton = document.querySelector('#chat-export');
  let socket = null;
  let ready = false;
  let requestedJoin = false;
  let timeout = null;

  function setStatus(text) { status.textContent = text; }
  function setConnected(connected) {
    ready = connected;
    joinForm.hidden = connected;
    sendForm.hidden = !connected;
    input.disabled = !connected;
    sendButton.disabled = !connected;
  }
  function resetMessages() {
    messages.replaceChildren();
    const empty = document.createElement('li');
    empty.className = 'chat__empty';
    empty.textContent = 'Dołącz, żeby zobaczyć nowe wiadomości.';
    messages.append(empty);
    exportButton.disabled = true;
  }
  function disconnect(message) {
    const previous = socket;
    socket = null;
    clearTimeout(timeout);
    timeout = null;
    requestedJoin = false;
    setConnected(false);
    if (previous && previous.readyState < WebSocket.CLOSING) previous.close();
    setStatus(message);
  }
  function appendMessage(packet) {
    if (typeof packet.nick !== 'string' || typeof packet.text !== 'string') return;
    if (packet.channel && packet.channel !== channel) return;
    messages.querySelector('.chat__empty')?.remove();
    const row = document.createElement('li');
    row.className = 'chat__message';
    row.dataset.receivedAt = String(Date.now());
    const time = document.createElement('time');
    const now = new Date();
    time.dateTime = now.toISOString();
    time.textContent = now.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' });
    const name = document.createElement('strong');
    name.textContent = packet.nick.slice(0, 24);
    const text = document.createElement('p');
    text.textContent = packet.text.slice(0, 500);
    row.append(time, name, text);
    messages.append(row);
    exportButton.disabled = false;
    while (messages.children.length > 100) messages.firstElementChild.remove();
    messages.scrollTop = messages.scrollHeight;
  }
  function prune() {
    const cutoff = Date.now() - maxAge;
    messages.querySelectorAll('[data-received-at]').forEach(row => {
      if (Number(row.dataset.receivedAt) < cutoff) row.remove();
    });
    exportButton.disabled = !messages.querySelector('.chat__message');
  }
  exportButton.addEventListener('click', () => {
    prune();
    const rows = Array.from(messages.querySelectorAll('.chat__message'));
    if (!rows.length) return;
    const lines = rows.map(row => `[${row.querySelector('time').dateTime}] ${row.querySelector('strong').textContent}: ${row.querySelector('p').textContent}`);
    const blob = new Blob([`Czat XDZAPER — wiadomości widoczne w tej sesji\n\n${lines.join('\n')}\n`], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'xdzaper-czat.txt';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  });
  joinForm.addEventListener('submit', event => {
    event.preventDefault();
    const nick = nickInput.value.trim();
    if (!/^[A-Za-z0-9_]{1,24}$/.test(nick)) {
      setStatus('Nick: tylko litery bez polskich znaków, cyfry i _.');
      return;
    }
    if (socket) disconnect('Łączenie ponownie…');
    setStatus('Łączenie z serwerem…');
    let current;
    try { current = new WebSocket(endpoint); } catch { setStatus('Nie udało się połączyć. Spróbuj ponownie.'); return; }
    socket = current;
    timeout = setTimeout(() => {
      if (socket === current && !ready) disconnect('Nie udało się połączyć. Spróbuj ponownie.');
    }, 15000);
    current.addEventListener('open', () => {
      if (socket === current) current.send(JSON.stringify({ cmd: 'session', isBot: false }));
    });
    current.addEventListener('message', event => {
      if (socket !== current) return;
      let packet;
      try { packet = JSON.parse(event.data); } catch { return; }
      if (!packet || typeof packet !== 'object') return;
      if (packet.cmd === 'session' && !requestedJoin) {
        requestedJoin = true;
        current.send(JSON.stringify({ cmd: 'join', channel, nick, pass: '' }));
      } else if (packet.cmd === 'onlineSet' && packet.channel === channel) {
        clearTimeout(timeout); timeout = null;
        setConnected(true);
        setStatus(`Połączono jako ${nick}`);
        input.focus();
      } else if (packet.cmd === 'chat' && ready) {
        appendMessage(packet);
      } else if (packet.cmd === 'warn') {
        // Avoid printing external HTML; the server's message is untrusted text.
        const text = typeof packet.text === 'string' ? packet.text.slice(0, 180) : 'Błąd serwera.';
        if (!ready) disconnect(`Nie można dołączyć: ${text}`);
        else setStatus(`Uwaga: ${text}`);
      } else if (['captcha', 'passwordreq'].includes(packet.cmd)) {
        disconnect('Serwer wymaga dodatkowej weryfikacji. Spróbuj później.');
      }
    });
    current.addEventListener('error', () => {
      if (socket === current) disconnect('Błąd połączenia. Spróbuj ponownie.');
    });
    current.addEventListener('close', () => {
      if (socket === current) disconnect('Połączenie przerwane. Dołącz ponownie.');
    });
  });
  sendForm.addEventListener('submit', event => {
    event.preventDefault();
    const text = input.value.trim();
    if (!ready || !socket || socket.readyState !== WebSocket.OPEN || !text) return;
    // Prevent the external chat server interpreting messages as chat commands.
    if (text.startsWith('/')) { setStatus('Wiadomość nie może zaczynać się od /.'); return; }
    socket.send(JSON.stringify({ cmd: 'chat', channel, text: text.slice(0, 500) }));
    input.value = '';
  });
  leaveButton.addEventListener('click', () => {
    disconnect('Nie połączono');
    resetMessages();
    nickInput.focus();
  });
  setInterval(prune, 60000);
  window.addEventListener('pagehide', () => disconnect('Nie połączono'));
})();
