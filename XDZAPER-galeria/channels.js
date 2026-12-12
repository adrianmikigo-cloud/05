// Twitch requires the host of the embedding page as a parent parameter.
const twitchScreen = document.querySelector('#twitch-screen');
const url = new URL('https://player.twitch.tv/');
url.searchParams.set('video', 'v2949949479');
url.searchParams.set('parent', location.hostname);
try {
  // When the page is itself in a preview iframe, Twitch checks its ancestors too.
  if (document.referrer) {
    const parent = new URL(document.referrer).hostname;
    if (parent && parent !== location.hostname) url.searchParams.append('parent', parent);
  }
} catch { /* The current hostname remains the canonical parent. */ }
url.searchParams.set('autoplay', 'true');
url.searchParams.set('muted', 'true');
const frame = document.createElement('iframe');
frame.src = url.href;
frame.title = 'Nagranie Among Us 14 z kanału xdzaper na Twitchu';
frame.allow = 'autoplay; fullscreen; picture-in-picture';
frame.allowFullscreen = true;
frame.referrerPolicy = 'strict-origin-when-cross-origin';
twitchScreen.replaceChildren(frame);
