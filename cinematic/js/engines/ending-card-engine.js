// Ending card — a shareable PNG of one finished run.
//
// The card is built from the same numbers the credits show (buildCredits),
// so a shared image can never promise more than the run actually did.
// `buildEndingCard` and `parseDeepLink` are pure and DOM-free; only
// `renderEndingCard` / `downloadEndingCard` touch a canvas.

import { buildCredits } from './credits-engine.js?v=1';

export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1350;
export const CARD_ACCENT = '#e8ad60';
export const CARD_PAPER = '#f2eddf';
export const CARD_INK = '#080b11';

const FALLBACK_SCENE = 'dawn-choice';

function runLine(credits, label) {
  const section = (credits.sections || []).find(item => item.key === 'run');
  const line = (section?.lines || []).find(([key]) => key === label);
  return line ? line[1] : '';
}

export function buildEndingCard(world, state, options = {}) {
  const credits = buildCredits(world, state);
  const flags = state?.flags || {};
  const endingKey = flags.final_choice || credits.ending?.key || '';
  const missionId = options.missionId || state?.missionId || 'dawn';
  const sceneId = options.sceneId || FALLBACK_SCENE;
  const params = new URLSearchParams();
  if (missionId) params.set('mission', missionId);
  if (sceneId) params.set('scene', sceneId);
  if (endingKey) params.set('ending', endingKey);
  const baseUrl = String(options.baseUrl || '').replace(/[?#].*$/, '');
  const shareUrl = baseUrl ? `${baseUrl}?${params}` : `?${params}`;
  const now = options.now ? new Date(options.now) : new Date();
  const dateLabel = Number.isNaN(now.getTime())
    ? ''
    : now.toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' });
  const stats = { ...(credits.stats || {}) };
  return {
    brand: credits.brand,
    work: credits.work,
    ending: credits.ending,
    stats,
    route: runLine(credits, 'TRASA'),
    cipher: runLine(credits, 'SZYFR'),
    bonds: (stats.bonds || []).join(' · '),
    shareUrl,
    shareText: `Moja Warszawa w FIVE VOICES: ${credits.ending?.label || 'własna decyzja'} — ${credits.work}. Sprawdź, czy Twoja jest taka sama: ${shareUrl}`,
    dateLabel,
    filename: `five-voices-${endingKey || 'run'}-ending-card.png`,
  };
}

// ── Deep links: ?mission=cipher&scene=cipher-1&ending=shared ────────────────
// A link is only honoured when it points at a real mission and a real scene
// inside it. Anything else is ignored, so a shared link can never land the
// player in a place the story does not have.
export const LINK_VIEWS = ['play', 'preview'];

export function parseDeepLink(search, world) {
  const params = new URLSearchParams(String(search || '').replace(/^\?/, ''));
  const missionId = params.get('mission');
  const sceneId = params.get('scene');
  const ending = params.get('ending');
  const view = params.get('view');
  if (!missionId || !world?.missions?.[missionId]) return null;
  if (view && !LINK_VIEWS.includes(view)) return null;
  const mission = world.missions[missionId];
  let scene = null;
  if (sceneId) {
    scene = (mission.scenes || []).find(item => item.id === sceneId) || null;
    if (!scene) return null;
  }
  return { missionId, sceneId: scene ? scene.id : (mission.scenes?.[0]?.id || null), ending, view: view || 'play' };
}

export function missionOrderUpTo(world, missionId) {
  const order = world?.missionOrder || Object.keys(world?.missions || {});
  const index = order.indexOf(missionId);
  return index < 0 ? [] : order.slice(0, index + 1);
}

// A link that names an ending carries the history that made that ending
// possible. Only the minimum the finale's own `requires` ask for is granted,
// so a borrowed route stays winnable without pretending to own its evidence.
export const ENDING_SEEDS = {
  shared: { flags: {}, relationships: {} },
  hidden: { flags: {}, relationships: {} },
  // `trusted_halina` is not in the finale's `requires`, but every real run that
  // reaches Halina's ending carries it (the only way into the archive sets it),
  // and the finale's conditional text reads it — without the seed the borrowed
  // run would show Kuba's line next to Halina's voice.
  'archive-record': { flags: { route: 'archive', archive_evidence: 'map', future_date: true, trusted_halina: true }, relationships: { halina: 2 } },
  'workshop-ledger': { flags: { route: 'depot', token_on_tracks: true }, relationships: { kuba: 2 } },
};

export function seedDeepLinkState(state, link, world) {
  const mission = world?.missions?.[link.missionId];
  if (!mission) return state;
  const chain = missionOrderUpTo(world, link.missionId);
  const index = (mission.scenes || []).findIndex(scene => scene.id === link.sceneId);
  const seed = ENDING_SEEDS[link.ending] || null;
  const flags = { ...state.flags, ...(seed ? seed.flags : {}) };
  const relationships = { ...state.relationships, ...(seed ? seed.relationships : {}) };
  if (link.missionId !== world.startMission) flags.run_preview = link.ending || link.missionId;
  // A route is prologue → one branch → cipher → finale, so the borrowed past
  // never claims the branch the link did not come through.
  const branch = { archive: 'archive', depot: 'depot' }[seed?.flags?.route];
  const prior = ['prologue', branch, 'cipher'].filter(id => id && world.missions[id] && id !== link.missionId);
  const completedMissions = seed
    ? Array.from(new Set([...(state.completedMissions || []), ...prior]))
    : (state.completedMissions || []);
  return {
    ...state,
    missionId: link.missionId,
    sceneIndex: index < 0 ? 0 : index,
    unlockedMissions: Array.from(new Set([...(state.unlockedMissions || []), ...chain])),
    completedMissions,
    flags,
    relationships,
    history: [],
  };
}

// ── Canvas rendering (1080 × 1350, 4:5 — feed-friendly) ─────────────────────
function wrapLines(ctx, text, maxWidth) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

// URLs have no spaces, so a word wrapper would leave them clipped. Break after
// "&" or "/" first, then anywhere as the last resort.
function wrapUrl(ctx, url, maxWidth, maxLines = 2) {
  const text = String(url || '');
  if (ctx.measureText(text).width <= maxWidth) return [text];
  const lines = [];
  let rest = text;
  while (rest && lines.length < maxLines) {
    let cut = 0;
    let preferred = 0;
    for (let index = 1; index <= rest.length; index += 1) {
      if (ctx.measureText(rest.slice(0, index)).width > maxWidth) break;
      cut = index;
      if (rest[index - 1] === '&' || rest[index - 1] === '/') preferred = index;
    }
    if (!cut) break;
    const take = preferred > 0 && preferred >= cut * 0.6 ? preferred : cut;
    lines.push(rest.slice(0, take));
    rest = rest.slice(take);
  }
  if (rest && lines.length) lines[lines.length - 1] = `${lines[lines.length - 1]} …`;
  return lines;
}

function drawStat(ctx, x, y, label, value) {
  ctx.fillStyle = CARD_ACCENT;
  ctx.font = '600 22px "DM Mono", monospace';
  ctx.fillText(label, x, y);
  ctx.fillStyle = CARD_PAPER;
  ctx.font = '500 40px Manrope, Arial, sans-serif';
  ctx.fillText(String(value), x, y + 52);
}

export function renderEndingCard(canvas, card) {
  const ctx = canvas.getContext?.('2d');
  if (!ctx) return null;
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const W = CARD_WIDTH;
  const H = CARD_HEIGHT;
  const margin = 72;

  ctx.fillStyle = CARD_INK;
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W * 0.82, H * 0.12, 40, W * 0.82, H * 0.12, 520);
  glow.addColorStop(0, 'rgba(232,173,96,0.22)');
  glow.addColorStop(1, 'rgba(232,173,96,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(232,173,96,0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(margin / 2, margin / 2, W - margin, H - margin);

  ctx.textAlign = 'left';
  ctx.fillStyle = CARD_ACCENT;
  ctx.font = '600 26px "DM Mono", monospace';
  ctx.fillText(`${card.brand} · SEZON 01 · GRA FILMOWA`, margin, 150);
  ctx.fillStyle = CARD_PAPER;
  ctx.font = '500 92px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(card.work, margin, 236);
  ctx.fillStyle = 'rgba(242,237,223,0.72)';
  ctx.font = 'italic 400 34px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('Miasto pamięta każdą ulicę. Nawet tę, którą wymazano.', margin, 292);

  ctx.fillStyle = CARD_ACCENT;
  ctx.font = '600 24px "DM Mono", monospace';
  ctx.fillText('MOJE ZAKOŃCZENIE', margin, 372);
  ctx.fillStyle = CARD_PAPER;
  ctx.font = '500 62px "Cormorant Garamond", Georgia, serif';
  const endingLabel = card.ending?.label || 'decyzja własna';
  wrapLines(ctx, endingLabel, W - margin * 2).slice(0, 2).forEach((line, index) => ctx.fillText(line, margin, 444 + index * 68));
  ctx.fillStyle = 'rgba(242,237,223,0.88)';
  ctx.font = 'italic 400 32px "Cormorant Garamond", Georgia, serif';
  wrapLines(ctx, card.ending?.line || '', W - margin * 2).slice(0, 3).forEach((line, index) => ctx.fillText(line, margin, 574 + index * 42));

  const stats = card.stats || {};
  const cells = [
    ['MISJE', `${stats.missions ?? 0} / ${stats.totalMissions ?? 0}`],
    ['DECYZJE', String(stats.choices ?? 0)],
    ['TROPY', String(stats.clues ?? 0)],
    ['DEDUKCJE', `${stats.deductions ?? 0} / ${stats.totalDeductions ?? 0}`],
    ['CELE POBOCZNE', String(stats.optional ?? 0)],
    ['TRASA', card.route || '—'],
  ];
  const statsTop = 712;
  const rowHeight = 112;
  const colWidth = (W - margin * 2) / 2;
  cells.forEach(([label, value], index) => {
    drawStat(ctx, margin + (index % 2) * colWidth, statsTop + Math.floor(index / 2) * rowHeight, label, value);
  });

  const factsTop = statsTop + Math.ceil(cells.length / 2) * rowHeight + 18;
  ctx.fillStyle = 'rgba(242,237,223,0.75)';
  ctx.font = '400 27px Manrope, Arial, sans-serif';
  ctx.fillText(`Szyfr: ${card.cipher || '—'}`, margin, factsTop);
  ctx.fillText(`Zaufanie: ${card.bonds || 'każda relacja ma swoją historię'}`, margin, factsTop + 42);

  ctx.fillStyle = CARD_ACCENT;
  ctx.font = '600 23px "DM Mono", monospace';
  ctx.fillText('CZY TWOJA WARSZAWA JEST TAKA SAMA?', margin, CARD_HEIGHT - 182);
  ctx.fillStyle = 'rgba(242,237,223,0.8)';
  const urlWidth = W - margin * 2;
  ctx.font = '400 25px "DM Mono", monospace';
  let urlLines = wrapUrl(ctx, card.shareUrl, urlWidth);
  if (urlLines.length > 1) {
    // A long GitHub Pages path: shrink once, then wrap onto the two free lines.
    ctx.font = '400 21px "DM Mono", monospace';
    urlLines = wrapUrl(ctx, card.shareUrl, urlWidth);
  }
  urlLines.slice(0, 2).forEach((line, index) => ctx.fillText(line, margin, CARD_HEIGHT - 138 + index * 30));
  if (card.dateLabel) {
    ctx.fillStyle = 'rgba(242,237,223,0.55)';
    ctx.font = '400 23px Manrope, Arial, sans-serif';
    ctx.fillText(card.dateLabel, margin, CARD_HEIGHT - 62);
  }
  return canvas;
}

export function downloadEndingCard(world, state, options = {}) {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') return null;
  const card = buildEndingCard(world, state, options);
  const canvas = document.createElement('canvas');
  if (!renderEndingCard(canvas, card)) return null;
  const done = () => {
    if (typeof canvas.toBlob !== 'function') return card.filename;
    canvas.toBlob(blob => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = card.filename;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    }, 'image/png');
    return card.filename;
  };
  return done();
}
