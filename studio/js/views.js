/**
 * WARSAW FIVE — Cinematic Media Library · view layer
 * 11 complete layouts rendering the same filtered dataset.
 * Logika katalogów lives in data.js; rendering lives here.
 */
import { DB, getItem, catalogLabel, assetUrl, fmtBytes, fmtDims, fmtDuration, fmtCount, extLabel, timelineKey, timelineGroup, store } from './data.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hash = (s) => { let h = 0; for (let i = 0; i < s.length; i++) { h = (h * 31 + s.charCodeAt(i)) | 0; } return Math.abs(h); };

export const LAYOUTS = [
  { id: 'gallery',   name: 'Cinematic Gallery',    desc: 'Duże fotografie, pełny kadr',        icon: '<rect x="3" y="4" width="18" height="7" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="3" y="14" width="8.4" height="6" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="12.6" y="14" width="8.4" height="6" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/>' },
  { id: 'pgrid',     name: 'Film Production Grid', desc: 'Gęsta siatka produkcyjna',           icon: '<rect x="3.5" y="4" width="5" height="4.4" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="9.5" y="4" width="5" height="4.4" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="15.5" y="4" width="5" height="4.4" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="3.5" y="10.8" width="5" height="4.4" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="9.5" y="10.8" width="5" height="4.4" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="15.5" y="10.8" width="5" height="4.4" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="3.5" y="17.6" width="5" height="4.4" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="9.5" y="17.6" width="5" height="4.4" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="15.5" y="17.6" width="5" height="4.4" fill="none" stroke="currentColor" stroke-width="1.6"/>' },
  { id: 'editorial', name: 'Editorial Magazine',   desc: 'Układ magazynowy z liderem',         icon: '<path d="M4 5h16M4 9h9M4 13h16M4 17h7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>' },
  { id: 'strip',     name: 'Film Strip',           desc: 'Taśma filmowa z klatkami',           icon: '<rect x="2.5" y="7" width="19" height="10" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M7 10.5v3M12 10.5v3M17 10.5v3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M2.5 9h19M2.5 15h19" stroke="currentColor" stroke-width=".9" opacity=".6"/>' },
  { id: 'fslider',   name: 'Fullscreen Slider',    desc: 'Pełnoekranowy pokaz z nawigacją',    icon: '<rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10 10l4 2.5-4 2.5z" fill="currentColor"/>' },
  { id: 'book',      name: 'Book Library',         desc: 'Interaktywna książka katalogowa',    icon: '<path d="M12 6c-2-1.4-5-1.6-8-1v13c3-.6 6-.4 8 1 2-1.4 5-1.6 8-1V5c-3-.6-6-.4-8 1Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 6v13" stroke="currentColor" stroke-width="1.6"/>' },
  { id: 'masonry',   name: 'Masonry Gallery',      desc: 'Nieregularne kolumny, naturalne kadry', icon: '<path d="M4 4h6v9H4zM14 4h6v5h-6zM4 17h6v3H4zM14 13h6v7h-6z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>' },
  { id: 'dashboard', name: 'Production Dashboard',  desc: 'Panel produkcyjny ze statystykami',  icon: '<rect x="3.5" y="4" width="7.5" height="6" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="13" y="4" width="7.5" height="10" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="3.5" y="12.5" width="7.5" height="7.5" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="13" y="17" width="7.5" height="3" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/>' },
  { id: 'timeline',  name: 'Cinematic Timeline',   desc: 'Filmowa oś czasu sekwencji',         icon: '<path d="M3 12h18" stroke="currentColor" stroke-width="1.6"/><circle cx="6.5" cy="12" r="2.1" fill="var(--panel-2)" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="2.1" fill="var(--panel-2)" stroke="currentColor" stroke-width="1.6"/><circle cx="17.5" cy="12" r="2.1" fill="var(--panel-2)" stroke="currentColor" stroke-width="1.6"/>' },
  { id: 'wall',      name: 'Cinematic Wall',       desc: 'Ściana premierowa — kolaż filmowy',   icon: '<rect x="3" y="4" width="8" height="6.5" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="13" y="4" width="8" height="11" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="3" y="13" width="8" height="7" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="13" y="17.5" width="8" height="2.5" fill="none" stroke="currentColor" stroke-width="1.6"/>' },
  { id: 'vwall',     name: 'Video Wall',           desc: 'Wszystkie materiały wideo + odtwarzanie', icon: '<rect x="3" y="5" width="18" height="13" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="7.5" cy="9" r="1.1" fill="currentColor"/><circle cx="12" cy="9" r="1.1" fill="currentColor"/><circle cx="16.5" cy="9" r="1.1" fill="currentColor"/><path d="M8 22h8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' },
];

/* ── shared card ─────────────────────────────────────────────── */
function favBtnHTML(item, pressed) {
  return `<button class="card-fav" data-fav="${esc(item.id)}" aria-pressed="${pressed}" aria-label="Ulubione — ${esc(item.title)}" title="Ulubione">
    <svg viewBox="0 0 24 24"><path d="M12 20s-7.2-4.6-9.6-9.2C1.4 7.6 4 4.5 7.4 4.5c2 0 3.6 1.1 4.6 2.4 1-1.3 2.6-2.4 4.6-2.4 3.4 0 6 3.1 5 6.3C19.2 15.4 12 20 12 20Z" fill="${pressed ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>
  </button>`;
}

function cardHTML(item, ctx, { thumbAspect = null } = {}) {
  const isFav = store.isFavorite(item.id);
  const img = item.thumb
    ? `<img loading="lazy" decoding="async" src="${esc(assetUrl(item.thumb))}" alt="${esc(item.title)}"
         onerror="this.onerror=null;this.src='${esc(assetUrl(item.big) || '')}'">`
    : `<div class="vw-slate"><b>WARSAW FIVE</b><span>${esc(extLabel(item))} · FILM</span></div>`;
  const badges = `<div class="card-badges"><span class="badge kind">${item.kind === 'video' ? '▶ WIDEO' : extLabel(item)}</span></div>`;
  const play = item.kind === 'video' ? `<div class="play-fab"><span><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg></span></div>` : '';
  const dur = item.kind === 'video' && item.duration != null ? `<span class="badge" style="position:absolute;bottom:10px;left:10px;z-index:2">${fmtDuration(item.duration)}</span>` : '';
  const aspect = thumbAspect ? ` style="aspect-ratio:${thumbAspect}"` : (item.w && item.h ? ` style="aspect-ratio:${item.w} / ${item.h}"` : '');
  return `<article class="card" data-open="${esc(item.id)}" role="button" tabindex="0" aria-label="Otwórz podgląd: ${esc(item.title)}">
    <div class="card-thumb"${aspect}>${img}${badges}${dur}${play}${favBtnHTML(item, isFav)}</div>
    <div class="card-body">
      <div class="card-sub">${esc(item.sub)}</div>
      <div class="card-title" title="${esc(item.title)}">${esc(item.title)}</div>
      <div class="card-foot"><span class="ext">${extLabel(item)}</span><span>${fmtBytes(item.bytes)}</span>${item.w && item.h ? `<span>${fmtDims(item)}</span>` : ''}</div>
    </div>
  </article>`;
}

function gridHTML(items, ctx, cls) {
  const slice = items.slice(0, ctx.limit);
  return `<div class="${cls}">${slice.map((it) => cardHTML(it, ctx)).join('')}</div>`;
}

export function emptyState(title, text, cta = '') {
  return `<div class="empty">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"/><path d="M9 12h6" stroke-linecap="round"/></svg>
    <h3>${esc(title)}</h3><p>${esc(text)}</p>${cta}
  </div>`;
}

/* ── 1 · CINEMATIC GALLERY ───────────────────────────────────── */
function renderGallery(stage, items, ctx) {
  if (!items.length) { stage.innerHTML = emptyState('Brak materiałów', 'Zmień filtry albo wyczyść wyszukiwanie.'); return; }
  stage.innerHTML = gridHTML(items, ctx, 'l-gallery');
}

/* ── 2 · FILM PRODUCTION GRID ────────────────────────────────── */
function renderPGrid(stage, items, ctx) {
  if (!items.length) { stage.innerHTML = emptyState('Brak materiałów', 'Zmień filtry albo wyczyść wyszukiwanie.'); return; }
  stage.innerHTML = gridHTML(items, ctx, 'l-pgrid');
}

/* ── 3 · EDITORIAL MAGAZINE ──────────────────────────────────── */
function renderEditorial(stage, items, ctx) {
  if (!items.length) { stage.innerHTML = emptyState('Brak materiałów', 'Zmień filtry albo wyczyść wyszukiwanie.'); return; }
  const hero = items[0];
  const list = items.slice(1, 9);
  const plates = items.slice(9, 18);
  const heroImg = hero.big || hero.thumb;
  stage.innerHTML = `<div class="l-editorial">
    <div class="ed-masthead"><div>The Cinematic Issue</div><div>WARSAW FIVE · Production Archive</div><div>${esc(catalogLabel(hero.catalog))} · ${items.length} poz.</div></div>
    <div class="ed-grid">
      <a class="ed-feature" href="#" data-open="${esc(hero.id)}">
        <img src="${esc(assetUrl(heroImg))}" alt="${esc(hero.title)}" onerror="this.onerror=null;this.src='${esc(assetUrl(hero.thumb) || '')}'">
        <div class="ed-feature-inner">
          <div class="ed-kicker">${esc(hero.sub)}</div>
          <h2>${esc(hero.title)}</h2>
          ${hero.note ? `<p>${esc(hero.note.slice(0, 240))}${hero.note.length > 240 ? '…' : ''}</p>` : ''}
        </div>
      </a>
      <div class="ed-list">
        <div class="ed-list-title"><span>W numerze</span><span>${String(items.length).padStart(2, '0')} poz.</span></div>
        ${list.map((it, i) => `<a class="ed-row" href="#" data-open="${esc(it.id)}">
            <span class="ed-num">${String(i + 2).padStart(2, '0')}</span>
            ${it.thumb ? `<img loading="lazy" src="${esc(assetUrl(it.thumb))}" alt="${esc(it.title)}">` : ''}
            <span><h4>${esc(it.title)}</h4><small>${esc(it.sub)}</small></span>
          </a>`).join('')}
      </div>
    </div>
    <div class="ed-plates">
      ${plates.map((it) => `<a class="ed-plate" href="#" data-open="${esc(it.id)}" data-kind="${it.kind}">
          ${it.thumb ? `<img loading="lazy" src="${esc(assetUrl(it.thumb))}" alt="${esc(it.title)}">` : `<div class="vw-slate" style="aspect-ratio:1.45;border:1px solid var(--line);border-radius:3px"><b>FILM</b></div>`}
          <figcaption><b>${extLabel(it)}</b> · ${esc(it.title.slice(0, 64))}</figcaption>
        </a>`).join('')}
    </div>
    <div class="ed-foot"><span>WARSAW FIVE · Media Bible</span><span>${items.length} materiałów w tym numerze</span><span>Powielanie zabronione bez zgody studia</span></div>
  </div>`;
}

/* ── 4 · FILM STRIP ──────────────────────────────────────────── */
let stripIndex = 0;
export function renderStrip(stage, items, ctx) {
  if (!items.length) { stage.innerHTML = emptyState('Brak materiałów', 'Zmień filtry albo wyczyść wyszukiwanie.'); return; }
  stripIndex = Math.min(stripIndex, items.length - 1);
  const cur = items[stripIndex];
  const show = items.slice(0, Math.max(ctx.limit, 60));
  stage.innerHTML = `<div class="l-strip">
    <div class="strip-preview" id="stripPreview">
      <div class="blur-bg" style="background-image:url('${esc(assetUrl(cur.big || cur.thumb) || '')}')"></div>
      ${cur.kind === 'video'
        ? `<video class="sharp" id="stripVideo" controls playsinline preload="metadata" ${cur.poster ? `poster="${esc(assetUrl(cur.thumb) || '')}"` : ''} src="${esc(assetUrl(cur.path))}"></video>`
        : `<img class="sharp" id="stripImg" src="${esc(assetUrl(cur.big || cur.thumb))}" alt="${esc(cur.title)}">`}
      <div class="strip-counter" id="stripCounter">${String(stripIndex + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}</div>
      <button class="strip-arrow prev" id="stripPrev" aria-label="Poprzednia klatka"><svg viewBox="0 0 24 24" width="26" height="26"><path d="M14.5 5 8 12l6.5 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      <button class="strip-arrow next" id="stripNext" aria-label="Następna klatka"><svg viewBox="0 0 24 24" width="26" height="26"><path d="M9.5 5 16 12l-6.5 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      <div class="strip-caption">
        <div><small>${esc(cur.sub)} · ${extLabel(cur)}</small><h3>${esc(cur.title)}</h3></div>
        <div class="strip-actions"><button class="icon-btn" data-fav="${esc(cur.id)}" aria-pressed="${store.isFavorite(cur.id)}" aria-label="Ulubione"><svg viewBox="0 0 24 24"><path d="M12 20s-7.2-4.6-9.6-9.2C1.4 7.6 4 4.5 7.4 4.5c2 0 3.6 1.1 4.6 2.4 1-1.3 2.6-2.4 4.6-2.4 3.4 0 6 3.1 5 6.3C19.2 15.4 12 20 12 20Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg></button><button class="icon-btn" data-open="${esc(cur.id)}" aria-label="Pełny podgląd"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8.5 11h5M11 8.5v5M20 20l-3.4-3.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button></div>
      </div>
    </div>
    <div class="strip-rail" id="stripRail">
      <div class="strip-track" id="stripTrack">
        ${show.map((it, i) => `<button class="strip-frame${i === stripIndex ? ' active' : ''}" data-frame="${i}">
            ${it.thumb ? `<img loading="lazy" src="${esc(assetUrl(it.thumb))}" alt="${esc(it.title)}">` : `<div style="height:86px;display:grid;place-items:center;background:#111;color:#e8a33d;font-family:var(--font-mono);font-size:10px">FILM</div>`}
            <figcaption>${String(i + 1).padStart(2, '0')} · ${esc(it.name.slice(0, 22))}</figcaption>
          </button>`).join('')}
      </div>
    </div>
  </div>`;

  const update = (next) => {
    stripIndex = (next + items.length) % items.length;
    renderStrip(stage, items, ctx);
    const active = stage.querySelector('.strip-frame.active');
    if (active) active.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  };
  stage.querySelector('#stripPrev').addEventListener('click', () => update(stripIndex - 1));
  stage.querySelector('#stripNext').addEventListener('click', () => update(stripIndex + 1));
  stage.querySelector('#stripTrack').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-frame]');
    if (btn) { stripIndex = +btn.dataset.frame; update(stripIndex); }
  });
  const rail = stage.querySelector('#stripRail');
  rail.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { rail.scrollLeft += e.deltaY; e.preventDefault(); }
  }, { passive: false });
}

/* ── 5 · FULLSCREEN SLIDER ───────────────────────────────────── */
let fslIndex = 0;
export function renderFSlider(stage, items, ctx) {
  if (!items.length) { stage.innerHTML = emptyState('Brak materiałów', 'Zmień filtry albo wyczyść wyszukiwanie.'); return; }
  fslIndex = Math.min(fslIndex, items.length - 1);
  const slides = items.slice(0, Math.max(ctx.limit, 80));
  stage.innerHTML = `<div class="l-fslider" id="fslStage" tabindex="0" role="region" aria-label="Pełnoekranowy pokaz slajdów">
    ${slides.map((it, i) => `<figure class="fsl-slide${i === fslIndex ? ' active' : ''}" data-slide="${i}" aria-hidden="${i !== fslIndex}">
        ${it.kind === 'video'
          ? `<img src="${esc(assetUrl(it.thumb) || '')}" alt="${esc(it.title)}" ${it.thumb ? '' : 'style="display:none"'}>`
          : `<img ${i === fslIndex ? 'src' : 'loading="lazy" src'}="${esc(assetUrl(it.big || it.thumb))}" alt="${esc(it.title)}">`}
      </figure>`).join('')}
    <div class="fsl-shade"></div>
    <div class="fsl-count" id="fslCount">${String(fslIndex + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}</div>
    <div class="fsl-actions">
      <button class="icon-btn" id="fslFav" aria-pressed="${store.isFavorite(slides[fslIndex].id)}" title="Ulubione"><svg viewBox="0 0 24 24"><path d="M12 20s-7.2-4.6-9.6-9.2C1.4 7.6 4 4.5 7.4 4.5c2 0 3.6 1.1 4.6 2.4 1-1.3 2.6-2.4 4.6-2.4 3.4 0 6 3.1 5 6.3C19.2 15.4 12 20 12 20Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg></button>
      <button class="icon-btn" id="fslFullscreen" title="Przełącz pełny ekran (F)"><svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      <button class="icon-btn" id="fslOpen" title="Pełny podgląd ze szczegółami"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8.5 11h5M11 8.5v5M20 20l-3.4-3.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>
    </div>
    <button class="fsl-arrow prev" id="fslPrev" aria-label="Poprzedni slajd"><svg viewBox="0 0 24 24" width="26" height="26"><path d="M14.5 5 8 12l6.5 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    <button class="fsl-arrow next" id="fslNext" aria-label="Następny slajd"><svg viewBox="0 0 24 24" width="26" height="26"><path d="M9.5 5 16 12l-6.5 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    <figcaption class="fsl-caption" id="fslCaption"></figcaption>
    <div class="fsl-rail" id="fslRail">
      ${slides.map((it, i) => `<img class="fsl-thumb${i === fslIndex ? ' active' : ''}" loading="lazy" data-goto="${i}" src="${esc(assetUrl(it.thumb || it.big || '') || '')}" alt="${esc(it.title)}" onerror="this.style.visibility='hidden'">`).join('')}
    </div>
  </div>`;

  const stageEl = stage.querySelector('#fslStage');
  const cap = stage.querySelector('#fslCaption');
  const count = stage.querySelector('#fslCount');
  const favBtn = stage.querySelector('#fslFav');
  const paintCaption = () => {
    const it = slides[fslIndex];
    cap.innerHTML = `<small>${esc(catalogLabel(it.catalog))} · ${esc(it.sub)}</small>
      <h2>${esc(it.title)}</h2>
      ${it.note ? `<p>${esc(it.note.slice(0, 180))}${it.note.length > 180 ? '…' : ''}</p>` : ''}`;
    count.textContent = `${String(fslIndex + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}`;
    favBtn.setAttribute('aria-pressed', String(store.isFavorite(it.id)));
    favBtn.dataset.fav = it.id;
  };
  const go = (next) => {
    fslIndex = (next + slides.length) % slides.length;
    stage.querySelectorAll('.fsl-slide').forEach((s, i) => { s.classList.toggle('active', i === fslIndex); s.setAttribute('aria-hidden', String(i !== fslIndex)); });
    stage.querySelectorAll('.fsl-thumb').forEach((t, i) => t.classList.toggle('active', i === fslIndex));
    const active = stage.querySelector('.fsl-thumb.active');
    if (active) active.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
    paintCaption();
  };
  stage.querySelector('#fslPrev').addEventListener('click', () => go(fslIndex - 1));
  stage.querySelector('#fslNext').addEventListener('click', () => go(fslIndex + 1));
  stage.querySelector('#fslRail').addEventListener('click', (e) => { const t = e.target.closest('[data-goto]'); if (t) go(+t.dataset.goto); });
  favBtn.dataset.fav = slides[fslIndex].id;
  stage.querySelector('#fslOpen').addEventListener('click', () => ctx.api.openLightbox(slides[fslIndex].id, items.map((i) => i.id)));
  stage.querySelector('#fslFullscreen').addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await stageEl.requestFullscreen();
    } catch { ctx.api.toast('Pełny ekran niedostępny w tym kontekście (iframe) — użyj podglądu.'); }
  });
  // swipe support
  let touchX = null;
  stageEl.addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; }, { passive: true });
  stageEl.addEventListener('touchend', (e) => {
    if (touchX == null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 48) go(fslIndex + (dx < 0 ? 1 : -1));
    touchX = null;
  }, { passive: true });
  paintCaption();
  stage._fslGo = go; // keyboard bridge (app.js)
}

/* ── 6 · BOOK LIBRARY ────────────────────────────────────────── */
const book = { open: false, page: 0, toc: false, filter: 'all' };
const metaHTML = (it) => `<div class="bp-kicker">${esc(catalogLabel(it.catalog))} · ${esc(it.sub)}</div>
  <h3 class="bp-title">${esc(it.title)}</h3>
  ${it.titlePl ? `<p class="bp-pl">${esc(it.titlePl)}</p>` : ''}
  ${it.note ? `<p class="bp-note">${esc(it.note)}</p>` : ''}
  <dl class="bp-meta">
    <div><dt>Plik</dt><dd>${esc(it.name)}</dd></div>
    <div><dt>Ścieżka</dt><dd>${esc(it.path)}</dd></div>
    <div><dt>Format</dt><dd>${extLabel(it)} · ${fmtBytes(it.bytes)}</dd></div>
    ${it.w && it.h ? `<div><dt>Wymiary</dt><dd>${fmtDims(it)} px${it.fps ? ` · ${it.fps} fps` : ''}</dd></div>` : ''}
    ${it.duration != null ? `<div><dt>Czas</dt><dd>${fmtDuration(it.duration)}</dd></div>` : ''}
    <div><dt>Kategoria</dt><dd>${esc(it.sub)}</dd></div>
    <div><dt>Dodano</dt><dd>${esc(String(it.mtime).slice(0, 10))}</dd></div>
  </dl>`;

export function renderBook(stage, items, ctx) {
  const scoped = book.filter === 'all' ? items : items.filter((i) => i.catalogs.includes(book.filter));
  const pageCount = scoped.length;
  book.page = Math.min(Math.max(0, book.page), Math.max(0, pageCount - 1));
  const it = scoped[book.page];

  const tocHTML = `<div class="book-toc${book.toc ? ' open' : ''}" id="bookToc" aria-label="Spis treści">
      <h3>Spis treści · Contents</h3>
      <button class="toc-row" data-toc="all"><span>Wszystkie media</span><span>${items.length} poz.</span></button>
      ${DB.catalogs.map((c) => `<button class="toc-row" data-toc="${esc(c.id)}"><span>${esc(c.label)} — ${esc(c.pl)}</span><span>${c.count} poz.</span></button>`).join('')}
      <button class="page-btn" id="tocClose" style="margin-top:14px">Zamknij spis</button>
    </div>`;

  stage.innerHTML = `<div class="l-book">
    <div class="book-wrap">
      <div class="book-scene" id="bookScene">
        <button class="book-cover" id="bookCover" aria-label="Otwórz książkę katalogową" style="${book.open ? 'display:none' : ''}">
          <span class="bc-kicker">WARSAW FIVE · MEDIA BIBLE</span>
          <span class="bc-title">Media<br>Archive</span>
          <span class="bc-ornament"></span>
          <span class="bc-sub">Katalog kompletny · ${items.length} materiałów</span>
          <span class="bc-open">Otwórz książkę</span>
        </button>
        <div class="book-spread${book.open ? ' open' : ''}" id="bookSpread">
          <div class="book-page left" id="bookLeft">${it ? `<img src="${esc(assetUrl(it.big || it.thumb))}" alt="${esc(it.title)}">` : ''}</div>
          <div class="book-page right" id="bookRight">
            ${it ? metaHTML(it) : '<p class="bp-note">Brak materiałów w tym zakresie.</p>'}
            ${it && it.related.length ? `<div class="bp-related" aria-label="Powiązane">${it.related.slice(0, 6).map((r) => { const ri = getItem(r); return ri && ri.thumb ? `<img loading="lazy" data-jump="${esc(ri.id)}" src="${esc(assetUrl(ri.thumb))}" alt="${esc(ri.title)}" title="${esc(ri.title)}">` : ''; }).join('')}</div>` : ''}
            <div class="bp-foot">
              <span class="page-counter">S. ${pageCount ? book.page + 1 : 0} / ${pageCount}</span>
              <span class="bp-scope"><button class="page-btn" id="bookTocBtn">Spis treści</button></span>
              <span class="bp-nav"><button class="page-btn" id="bookPrev" aria-label="Poprzednia strona">‹ Wstecz</button><button class="page-btn" id="bookNext" aria-label="Następna strona">Dalej ›</button></span>
            </div>
          </div>
          ${tocHTML}
        </div>
      </div>
      <div class="book-toolbar">
        <button class="page-btn" id="bookCloseBook">${book.open ? 'Zamknij książkę' : 'Książka zamknięta'}</button>
        <button class="page-btn primary" id="bookOpenFull">${it ? 'Otwórz pełny podgląd' : 'Pokaż wszystko'}</button>
        ${it ? `<button class="page-btn" id="bookFav">${store.isFavorite(it.id) ? '★ W ulubionych' : 'Dodaj do ulubionych'}</button>` : ''}
      </div>
    </div>
  </div>`;

  const rerender = () => renderBook(stage, items, ctx);
  stage.querySelector('#bookCover')?.addEventListener('click', () => { book.open = true; rerender(); });
  stage.querySelector('#bookCloseBook')?.addEventListener('click', () => { book.open = !book.open; if (!book.open) book.toc = false; rerender(); });
  stage.querySelector('#bookOpenFull')?.addEventListener('click', () => { if (it) ctx.api.openLightbox(it.id, scoped.map((x) => x.id)); });
  stage.querySelector('#bookFav')?.addEventListener('click', () => { if (it) { ctx.api.toggleFav(it.id); rerender(); } });
  stage.querySelector('#bookTocBtn')?.addEventListener('click', () => { book.toc = true; rerender(); });
  stage.querySelector('#tocClose')?.addEventListener('click', () => { book.toc = false; rerender(); });
  stage.querySelectorAll('[data-toc]').forEach((b) => b.addEventListener('click', () => { book.filter = b.dataset.toc; book.page = 0; book.toc = false; rerender(); }));
  stage.querySelectorAll('[data-jump]').forEach((img) => img.addEventListener('click', () => {
    const idx = scoped.findIndex((x) => x.id === img.dataset.jump);
    if (idx >= 0) { book.page = idx; rerender(); } else ctx.api.openLightbox(img.dataset.jump, null);
  }));

  const flipTo = (nextPage) => {
    if (nextPage < 0 || nextPage >= pageCount || nextPage === book.page) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scene = stage.querySelector('#bookScene');
    const right = stage.querySelector('#bookRight');
    if (reduce || !scene || !right || nextPage < book.page) { book.page = nextPage; rerender(); return; }
    const nextIt = scoped[nextPage];
    const leaf = document.createElement('div');
    leaf.className = 'flip-leaf';
    leaf.innerHTML = `<div class="flip-face front"><div class="bp-front-inner">${metaHTML(it)}</div></div>
      <div class="flip-face back"><img src="${esc(assetUrl(nextIt.big || nextIt.thumb))}" alt=""></div>`;
    scene.appendChild(leaf);
    const leftImg = stage.querySelector('#bookLeft img');
    requestAnimationFrame(() => {
      leaf.classList.add('go');
      if (leftImg) { leftImg.style.transition = 'opacity .3s'; leftImg.style.opacity = '0'; }
    });
    window.setTimeout(() => { if (leftImg) { leftImg.src = assetUrl(nextIt.big || nextIt.thumb); leftImg.style.opacity = '1'; } }, 300);
    window.setTimeout(() => { book.page = nextPage; rerender(); }, 640);
  };
  stage.querySelector('#bookPrev')?.addEventListener('click', () => flipTo(book.page - 1));
  stage.querySelector('#bookNext')?.addEventListener('click', () => flipTo(book.page + 1));
}

/* ── 7 · MASONRY ─────────────────────────────────────────────── */
function renderMasonry(stage, items, ctx) {
  if (!items.length) { stage.innerHTML = emptyState('Brak materiałów', 'Zmień filtry albo wyczyść wyszukiwanie.'); return; }
  stage.innerHTML = gridHTML(items, ctx, 'l-masonry');
}

/* ── 8 · PRODUCTION DASHBOARD ────────────────────────────────── */
function renderDashboard(stage, items, ctx) {
  const stats = DB.stats;
  const favs = store.favorites().size;
  const byCat = new Map((stats?.byCatalog ? Object.entries(stats.byCatalog) : []));
  const maxCat = Math.max(...byCat.values(), 1);
  const newest = [...DB.items].sort((a, b) => String(b.mtime).localeCompare(String(a.mtime))).slice(0, 12);
  const shown = items.slice(0, Math.max(5, Math.min(10, ctx.limit)));
  stage.innerHTML = `<div class="l-dash">
    <div class="dash-stats">
      <div class="stat-card"><small>Materiałów w archiwum</small><b>${stats?.total ?? items.length}</b><span>${stats?.images ?? 0} obrazów · ${stats?.videos ?? 0} filmów</span></div>
      <div class="stat-card"><small>Materiał wideo</small><b>${Math.round((stats?.durationSec ?? 0) / 60)} min</b><span>łącznie ${fmtDuration(stats?.durationSec)} nagrań</span></div>
      <div class="stat-card"><small>Zajętość archiwum</small><b>${stats?.totalBytesHuman ?? '—'}</b><span>oryginały + pochodne</span></div>
      <div class="stat-card"><small>Twoje ulubione</small><b>${favs}</b><span>zapisane lokalnie w przeglądarce</span></div>
    </div>
    <div class="dash-grid">
      <div class="dash-panel">
        <h3>Produkcja per katalog <button data-goto-all>ALL MEDIA →</button></h3>
        ${DB.catalogs.map((c) => `<button class="bar-row" data-catalog="${esc(c.id)}" aria-label="Otwórz ${esc(c.label)}">
            <span>${esc(c.label)}</span>
            <span class="bar-track"><span class="bar-fill" style="width:${Math.round((byCat.get(c.id) || 0) / maxCat * 100)}%"></span></span>
            <b>${byCat.get(c.id) || 0}</b>
          </button>`).join('')}
      </div>
      <div class="dash-panel">
        <h3>Kolekcje kuratorskie</h3>
        <div class="dash-coll">
          ${DB.collections.map((c) => {
            const first = c.ids.map((id) => DB.byId.get(id)).find((x) => x && x.thumb);
            return `<button class="dash-coll-item" data-collection="${esc(c.id)}">${first ? `<img loading="lazy" src="${esc(assetUrl(first.thumb))}" alt="">` : ''}${esc(c.name)} · ${c.count}</button>`;
          }).join('')}
        </div>
        <h3 style="margin-top:18px">Szybkie akcje</h3>
        <div class="dash-actions">
          <button class="dash-action" data-open-layout="vwall">Otwórz Video Wall <span>→</span></button>
          <button class="dash-action" data-open-layout="book">Otwórz Book Library <span>→</span></button>
          <button class="dash-action" data-open-layout="fslider">Pełnoekranowy pokaz <span>→</span></button>
          <button class="dash-action" data-view-link="favorites">Moje ulubione (${favs}) <span>→</span></button>
        </div>
      </div>
    </div>
    <div class="dash-panel">
      <h3>Ostatnio dodane <button data-view-link="recent">RECENTLY VIEWED →</button></h3>
      <div class="dash-rail">${newest.map((it) => cardHTML(it, ctx)).join('')}</div>
    </div>
    <div class="dash-panel">
      <h3>Bieżący widok — ${esc(ctx.stateLabel || 'ALL MEDIA')} <span style="font-family:var(--font-mono);color:var(--accent-2)">${items.length} poz.</span></h3>
      <div class="dash-recents">${shown.map((it) => cardHTML(it, ctx)).join('')}</div>
    </div>
    <div class="dash-note"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="var(--accent)" stroke-width="1.6"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01" stroke-linecap="round"/></svg><span>Indeks katalogów <code>assets/studio/studio-index.json</code> wytwarza <code>tools/build_studio_index.py</code> — spójność z repozytorium utrzymywana przy zmianach w mediach, wyniki są commitowane. Miniatury: <code>assets/studio/thumbs/</code> (pochodne WebP, oryginały nietknięte).</span></div>
  </div>`;
  // [data-catalog] clicks are handled by the stage delegation in app.js (single navigation path)
}

/* ── 9 · CINEMATIC TIMELINE ──────────────────────────────────── */
let tlActive = 0;
export function renderTimeline(stage, items, ctx) {
  if (!items.length) { stage.innerHTML = emptyState('Brak materiałów', 'Zmień filtry albo wyczyść wyszukiwanie.'); return; }
  const sorted = [...items].sort((a, b) => timelineKey(a) - timelineKey(b) || a._order - b._order);
  tlActive = Math.min(tlActive, sorted.length - 1);
  const cur = sorted[tlActive];
  stage.innerHTML = `<div class="l-timeline">
    <div class="tl-preview">
      <div class="tl-stage">${cur.kind === 'video'
        ? `<video controls playsinline preload="metadata" ${cur.poster ? `poster="${esc(assetUrl(cur.thumb) || '')}"` : ''} src="${esc(assetUrl(cur.path))}" style="max-width:100%;max-height:100%"></video>`
        : `<img src="${esc(assetUrl(cur.big || cur.thumb))}" alt="${esc(cur.title)}">`}</div>
      <div class="tl-info">
        <div class="tl-seq">${esc(timelineGroup(cur))}</div>
        <h2>${esc(cur.title)}</h2>
        ${cur.note ? `<p>${esc(cur.note)}</p>` : ''}
        <div class="tl-meta"><span>${esc(cur.name)}</span><span>${extLabel(cur)}</span><span>${fmtBytes(cur.bytes)}</span>${cur.w && cur.h ? `<span>${fmtDims(cur)}</span>` : ''}</div>
        <div style="display:flex;gap:10px;margin-top:16px;align-items:center;flex-wrap:wrap">
          <button class="page-btn primary tl-open" data-open="${esc(cur.id)}">Pełny podgląd</button>
          <button class="page-btn" data-tl-step="-1">‹ Poprzednie ujęcie</button>
          <button class="page-btn" data-tl-step="1">Następne ujęcie ›</button>
          <span class="page-counter">${tlActive + 1} / ${sorted.length}</span>
        </div>
      </div>
    </div>
    <div class="tl-ruler-wrap">
      <div class="tl-line"></div>
      <div class="tl-ruler" id="tlRuler">
        ${sorted.map((it, i) => `<button class="tl-node${i === tlActive ? ' active' : ''}" data-tl="${i}" aria-label="${esc(it.title)}">
            <span class="tl-dot"></span>
            ${it.thumb ? `<img loading="lazy" src="${esc(assetUrl(it.thumb))}" alt="${esc(it.title)}">` : '<span style="width:96px;height:66px;display:grid;place-items:center;background:#111;color:#e8a33d;font-family:var(--font-mono);font-size:10px;border-radius:6px">FILM</span>'}
            <small>${String(i + 1).padStart(3, '0')} · ${esc(it.name.slice(0, 18))}</small>
          </button>`).join('')}
      </div>
    </div>
  </div>`;
  stage.querySelector('#tlRuler').addEventListener('click', (e) => {
    const n = e.target.closest('[data-tl]');
    if (n) { tlActive = +n.dataset.tl; renderTimeline(stage, items, ctx); stage.querySelector('.tl-node.active')?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); }
  });
  stage.querySelectorAll('[data-tl-step]').forEach((b) => b.addEventListener('click', () => {
    tlActive = (tlActive + (+b.dataset.tlStep) + sorted.length) % sorted.length;
    renderTimeline(stage, items, ctx);
    stage.querySelector('.tl-node.active')?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }));
}

/* ── 10 · CINEMATIC WALL ─────────────────────────────────────── */
function renderWall(stage, items, ctx) {
  if (!items.length) { stage.innerHTML = emptyState('Brak materiałów', 'Zmień filtry albo wyczyść wyszukiwanie.'); return; }
  const slice = items.slice(0, ctx.limit);
  stage.innerHTML = `<div class="l-wall">
    ${slice.map((it) => {
      const ratio = it.w && it.h ? it.w / it.h : 1.2;
      const r = hash(it.id);
      let span = '';
      if (ratio >= 1.5) span = 'w-wide';
      else if (ratio <= 0.72) span = 'w-tall';
      else if (r % 9 === 0) span = 'w-big';
      else if (r % 4 === 0) span = 'w-half';
      return `<figure class="wall-item ${span}" data-open="${esc(it.id)}" role="button" tabindex="0" aria-label="Otwórz ${esc(it.title)}">
          ${it.thumb ? `<img loading="lazy" decoding="async" src="${esc(assetUrl(it.thumb))}" alt="${esc(it.title)}" onerror="this.style.visibility='hidden'">` : `<div class="vw-slate"><b>FILM</b></div>`}
          <figcaption>${esc(it.title)}</figcaption>
        </figure>`;
    }).join('')}
  </div>`;
}

/* ── 11 · VIDEO WALL ─────────────────────────────────────────── */
let vwChip = 'all';
const vwChips = [
  { id: 'all', label: 'Wszystkie' },
  { id: 'Test animacji', label: 'Testy animacji' },
  { id: 'Animacja logo', label: 'Animacje logo' },
  { id: 'Klip aktu', label: 'Klipy aktów' },
  { id: 'Materiał źródłowy', label: 'Materiały źródłowe' },
  { id: 'Wersja wyciszona', label: 'Wyciszone' },
];
function renderVWall(stage, items, ctx) {
  let videos = items.filter((i) => i.kind === 'video');
  if (!videos.length) videos = items; // the layout also degrades gracefully to images
  if (vwChip !== 'all') videos = videos.filter((i) => i.sub === vwChip);
  const slice = videos.slice(0, ctx.limit);
  stage.innerHTML = `<div class="l-vwall">
    <div class="vw-chips" role="group" aria-label="Filtr wideo">
      ${vwChips.map((c) => `<button class="vw-chip${c.id === vwChip ? ' active' : ''}" data-vw="${esc(c.id)}">${esc(c.label)}</button>`).join('')}
    </div>
    <div class="vw-grid">
      ${slice.map((it) => `<button class="vw-card" data-play="${esc(it.id)}" aria-label="Odtwórz: ${esc(it.title)}">
          <div class="vw-thumb">
            ${it.thumb
              ? `<img loading="lazy" src="${esc(assetUrl(it.thumb))}" alt="${esc(it.title)}" onerror="this.style.visibility='hidden'">`
              : `<div class="vw-slate"><b>WARSAW FIVE</b><span>Keyframe film</span></div>`}
            <div class="vw-play"><span><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg></span></div>
            ${it.duration != null ? `<span class="vw-duration">${fmtDuration(it.duration)}</span>` : ''}
          </div>
          <div class="vw-body">
            <div class="vw-title">${esc(it.title)}</div>
            <div class="vw-meta"><span>${extLabel(it)}</span>${it.w ? `<span>${it.w}×${it.h}</span>` : ''}${it.fps ? `<span>${it.fps} fps</span>` : ''}<span>${fmtBytes(it.bytes)}</span><span>${esc(it.sub)}</span></div>
          </div>
        </button>`).join('')}
    </div>
  </div>`;
  stage.querySelector('.vw-chips').addEventListener('click', (e) => {
    const chip = e.target.closest('[data-vw]');
    if (chip) { vwChip = chip.dataset.vw; renderVWall(stage, items, ctx); }
  });
  // hover-to-preview (muted), restored on leave
  stage.querySelectorAll('.vw-card').forEach((card) => {
    let vid = null;
    card.addEventListener('mouseenter', () => {
      const it = getItem(card.dataset.play);
      if (!it || it.kind !== 'video') return;
      vid = document.createElement('video');
      vid.muted = true; vid.loop = true; vid.playsInline = true; vid.preload = 'metadata';
      vid.src = assetUrl(it.path);
      card.querySelector('.vw-thumb').appendChild(vid);
      vid.play().catch(() => {});
    });
    card.addEventListener('mouseleave', () => { if (vid) { vid.pause(); vid.remove(); vid = null; } });
  });
}

/* ── dispatcher ──────────────────────────────────────────────── */
const renderers = {
  gallery: renderGallery, pgrid: renderPGrid, editorial: renderEditorial, strip: renderStrip,
  fslider: renderFSlider, book: renderBook, masonry: renderMasonry, dashboard: renderDashboard,
  timeline: renderTimeline, wall: renderWall, vwall: renderVWall,
};
export const GRID_LIKE = new Set(['gallery', 'pgrid', 'masonry', 'wall', 'vwall', 'dashboard']);

export function renderLayout(stage, layoutId, items, ctx) {
  const fn = renderers[layoutId] || renderPGrid;
  fn(stage, items, ctx);
}

/** Keyboard bridge for layouts that support arrow-key navigation. */
export function layoutKey(stage, layoutId, key) {
  if (!stage) return false;
  if (layoutId === 'fslider' && typeof stage._fslGo === 'function') {
    if (key === 'ArrowLeft') { stage._fslGo(fslIndex - 1); return true; }
    if (key === 'ArrowRight') { stage._fslGo(fslIndex + 1); return true; }
  }
  if (layoutId === 'book' || layoutId === 'strip' || layoutId === 'timeline') {
    const map = { book: ['#bookPrev', '#bookNext'], strip: ['#stripPrev', '#stripNext'], timeline: null };
    if (layoutId === 'timeline') {
      const btns = stage.querySelectorAll('[data-tl-step]');
      if (key === 'ArrowLeft') { btns[0]?.click(); return true; }
      if (key === 'ArrowRight') { btns[1]?.click(); return true; }
      return false;
    }
    const [prevSel, nextSel] = map[layoutId];
    if (key === 'ArrowLeft' && stage.querySelector(prevSel)) { stage.querySelector(prevSel).click(); return true; }
    if (key === 'ArrowRight' && stage.querySelector(nextSel)) { stage.querySelector(nextSel).click(); return true; }
  }
  return false;
}
