// Load third-party media only when visitors request it.
const twitchButton = document.querySelector('#twitch-play');
const twitchScreen = document.querySelector('#twitch-screen');
twitchButton.addEventListener('click', () => {
  const url = new URL('https://player.twitch.tv/');
  url.searchParams.set('channel', 'xdzaper');
  url.searchParams.set('parent', location.hostname);
  // Twitch checks every embedding ancestor when the gallery is itself in a preview iframe.
  try {
    if (document.referrer) {
      const parent = new URL(document.referrer).hostname;
      if (parent && parent !== location.hostname) url.searchParams.append('parent', parent);
    }
  } catch { /* The current hostname remains the canonical parent. */ }
  url.searchParams.set('autoplay', 'false');
  const frame = document.createElement('iframe');
  frame.src = url.href;
  frame.title = 'Transmisja Twitch kanału xdzaper';
  frame.allow = 'autoplay; fullscreen; picture-in-picture';
  frame.allowFullscreen = true;
  twitchScreen.replaceChildren(frame);
});
const form = document.querySelector('#youtube-form');
const input = document.querySelector('#youtube-url');
const message = document.querySelector('#youtube-message');
const youtubeScreen = document.querySelector('#youtube-screen');
form.addEventListener('submit', (event) => {
  event.preventDefault();
  let videoId = '';
  try {
    const url = new URL(input.value.trim());
    const host = url.hostname.toLowerCase();
    if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error('Unsupported scheme');
    if (host === 'youtu.be') videoId = url.pathname.split('/')[1] || '';
    else if (['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(host)) {
      const parts = url.pathname.split('/').filter(Boolean);
      videoId = url.pathname === '/watch' ? url.searchParams.get('v') || '' :
        ['shorts', 'live', 'embed'].includes(parts[0]) ? parts[1] || '' : '';
    }
  } catch { /* Invalid URL is reported below. */ }
  if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
    message.textContent = 'Wklej poprawny link do konkretnego filmu, Shortsa lub transmisji YouTube.';
    input.setAttribute('aria-invalid', 'true');
    return;
  }
  input.removeAttribute('aria-invalid');
  message.textContent = 'Jeśli film nie pozwala na osadzanie, otwórz go bezpośrednio w YouTube.';
  const frame = document.createElement('iframe');
  frame.src = `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&playsinline=1`;
  frame.title = 'Odtwarzacz filmu YouTube';
  frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  frame.allowFullscreen = true;
  youtubeScreen.replaceChildren(frame);
});
