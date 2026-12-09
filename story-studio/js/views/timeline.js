/* ==========================================================================
   STORY STUDIO — Timeline / Edit (organizer, not a video editor)
   Scene order, shots, durations, video materials, audio tracks, music,
   effects and subtitles on one visual project timeline for sequencing and
   sync. Real drag & drop, live total duration, zoom, per-track lanes,
   subtitle track, and export of the edit decision list (EDL/CSV).
   ========================================================================== */
import { $, $$, esc, html, icon, uid, fmtClock, clamp, debounce, plural } from '../core/utils.js';
import { current, touch, logActivity } from '../core/store.js';
import { toast, openModal, contextMenu, confirmDialog, readForm, previewMedia } from '../core/ui.js';
import { go } from '../core/nav.js';
import { play, waveformHTML } from '../core/audio.js';
import { exportCSV, safeName } from '../export/exporters.js';

const SUB_COLOR = ['#e6c15a', '#7fb8d8', '#d98f7f', '#9fd3a1', '#b79fe0'];
const FX_LIST = ['cross dissolve', 'fade in', 'fade out', 'dip to black', 'whip pan', 'speed ramp', 'flash frame', 'shaky cam'];

let zoomPx = 1; // pixels per second multiplier
let selectedClip = null;
let showAudio = true;
let showShots = true;

export function render(root, ctx) {
  const proj = current();
  root.dataset.mode = 'scroll';
  ensureTimeline(proj);

  root.innerHTML = html`
    <div class="page page--wide">
      <div class="pagehead">
        <div>
          <div class="pagehead__eyebrow"><span class="eyebrow">MONTAŻ / ORGANIZACJA</span><span class="badge">${proj.scenes.length} scen</span><span class="badge">${proj.shots.length} ujęć</span></div>
          <h1>Oś czasu</h1>
          <p class="pagehead__sub">Kolejność, czasy i synchronizacja: sceny, ujęcia, wideo, audio, muzyka, efekty i napisy na jednej osi. To organizer montażu, nie edytor wideo.</p>
        </div>
        <div class="pagehead__actions">
          <button class="btn btn--ghost" type="button" data-t="export">${icon('download')}<span>Eksport EDL</span></button>
          <button class="btn btn--ghost" type="button" data-t="fx">${icon('sparkles')}<span>Efekty</span></button>
          <button class="btn btn--primary" type="button" data-t="newsub">${icon('captions')}<span>Nowy napis</span></button>
        </div>
      </div>

      <div class="editbar">
        <div class="editbar__dur"><span>Łączny czas</span><b data-total>00:00</b></div>
        <div class="divider--v"></div>
        <div class="seg" role="group" aria-label="Warstwy">
          <button type="button" data-layer="shots" aria-pressed="${showShots}">${icon('storyboard')} Ujęcia</button>
          <button type="button" data-layer="audio" aria-pressed="${showAudio}">${icon('audio')} Audio</button>
        </div>
        <div class="subbar__spacer" style="flex:1"></div>
        <button class="btn btn--sm btn--ghost" type="button" data-t="sync">${icon('refresh')} Przelicz czasy</button>
        <div class="zoombar">
          <button class="iconbtn iconbtn--sm" type="button" data-t="zoomout" aria-label="Pomniejsz">${icon('zoom-out')}</button>
          <input type="range" min="0.4" max="4" step="0.1" value="${zoomPx}" data-zoomslider aria-label="Skala osi" style="width:110px">
          <button class="iconbtn iconbtn--sm" type="button" data-t="zoomin" aria-label="Powiększ">${icon('zoom-in')}</button>
        </div>
      </div>

      <div class="edit" data-edit>
        <div class="edit__ruler" data-ruler></div>
        <div class="edit__scroll" data-scroll>
          <div data-lanes></div>
        </div>
      </div>

      <div class="split mt">
        <div class="card">
          <div class="card__head"><h3>${icon('list')} Kolejność scen (przeciągnij)</h3><span class="spacer"></span><span class="badge">EDL</span></div>
          <div class="card__body card__body--flush" data-scenelist></div>
        </div>
        <div class="split__side">
          <div class="panel" data-clipinfo>
            <div class="panel__head">${icon('info')} Zaznaczony klip</div>
            <div class="panel__body"><p class="small muted">Kliknij klip na osi czasu, aby zobaczyć szczegóły.</p></div>
          </div>
          <div class="panel">
            <div class="panel__head">${icon('info')} Legenda</div>
            <div class="panel__body">
              <div class="legend">
                <span><i style="background:var(--accent)"></i> scena</span>
                <span><i style="background:color-mix(in srgb,var(--accent) 50%,transparent)"></i> ujęcie</span>
                <span><i style="background:#5b8fd4"></i> dialog</span>
                <span><i style="background:#9a7fd0"></i> muzyka</span>
                <span><i style="background:#6cb487"></i> sfx</span>
                <span><i style="background:#d8a066"></i> ambient</span>
                <span><i style="background:#e6c15a"></i> napisy</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  const editEl = $('[data-edit]', root);
  const scrollEl = $('[data-scroll]', root);
  const lanesHost = $('[data-lanes]', root);
  const rulerEl = $('[data-ruler]', root);
  const totalEl = $('[data-total]', root);

  /* ------------------------------------------------------------- compute -- */
  function layout() {
    ensureTimeline(proj);
    const order = proj.timeline.order.filter((id) => proj.scenes.some((s) => s.id === id));
    for (const s of proj.scenes) if (!order.includes(s.id)) order.push(s.id);
    proj.timeline.order = order;
    const startOf = new Map();
    let t = 0;
    for (const id of order) {
      const scene = proj.scenes.find((s) => s.id === id);
      startOf.set(id, t);
      t += Math.max(0.5, Number(scene.duration) || 0);
    }
    return { order, startOf, total: t };
  }

  function secondsToPx(sec) { return sec * 8 * zoomPx; }
  function pxToSeconds(px) { return px / 8 / zoomPx; }

  function fmtTC(sec) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function renderTimeline() {
    const { order, startOf, total } = layout();
    totalEl.textContent = fmtTC(total);
    const widthPx = Math.max(760, secondsToPx(total) + 120);

    // ruler
    const stepSecs = zoomPx < 0.8 ? 30 : zoomPx < 1.6 ? 15 : zoomPx < 2.6 ? 10 : 5;
    let ticks = '';
    for (let s = 0; s <= total + stepSecs; s += stepSecs) {
      ticks += `<div class="edit__tick" style="left:${secondsToPx(s)}px"><span>${fmtTC(s)}</span></div>`;
    }
    rulerEl.innerHTML = `<div class="edit__rulerinner" style="width:${widthPx}px">${ticks}</div>`;

    const sceneLane = html`<div class="edit__lane edit__lane--scenes" style="width:${widthPx}px">
      <div class="edit__lanehead">Sceny</div>
      <div class="edit__lanebody" data-lane="scenes" style="height:64px">
        ${order.map((id, i) => {
          const s = proj.scenes.find((x) => x.id === id);
          const w = secondsToPx(s.duration || 0);
          const left = secondsToPx(startOf.get(id));
          return html`<div class="clip clip--scene clip--${s.status}" data-clip="scene:${s.id}" draggable="true"
            style="left:${left}px;width:${Math.max(40, w - 2)}px" title="${esc(s.title)} — ${fmtTC(s.duration)}">
            ${s.visualRef ? html`<img src="${s.visualRef}" alt="" loading="lazy">` : ''}
            <span class="clip__num">${s.number}</span>
            <span class="clip__label">${esc(s.title)}</span>
            <span class="clip__dur">${fmtTC(s.duration)}</span>
            <span class="clip__grip">${icon('grip')}</span>
          </div>`;
        }).join('')}
      </div>
    </div>`;

    const shotLane = showShots ? html`<div class="edit__lane edit__lane--shots" style="width:${widthPx}px">
      <div class="edit__lanehead">Ujęcia</div>
      <div class="edit__lanebody" style="height:56px">
        ${order.map((id) => {
          const s = proj.scenes.find((x) => x.id === id);
          let cursor = startOf.get(id);
          return proj.shots.filter((sh) => sh.sceneId === s.id).sort((a, b) => a.number - b.number).map((sh) => {
            const w = secondsToPx(sh.duration || 2);
            const el = `<div class="clip clip--shot" data-clip="shot:${sh.id}" style="left:${secondsToPx(cursor)}px;width:${Math.max(22, w - 1)}px" title="Ujęcie ${sh.number}: ${esc(sh.title)} — ${sh.duration}s">${sh.image ? `<img src="${sh.image}" alt="">` : ''}<span class="clip__num">${sh.number}</span></div>`;
            cursor += sh.duration || 2;
            return el;
          }).join('');
        }).join('')}
      </div>
    </div>` : '';

    // audio lanes by category
    const audioCats = ['dialogue', 'music', 'sfx', 'ambient', 'voice'];
    const audioLanes = showAudio ? audioCats.map((cat) => html`<div class="edit__lane edit__lane--audio" style="width:${widthPx}px">
      <div class="edit__lanehead">${cat === 'dialogue' ? 'Dialogi' : cat === 'voice' ? 'Głosy' : cat === 'music' ? 'Muzyka' : cat === 'sfx' ? 'SFX' : 'Ambient'}</div>
      <div class="edit__lanebody edit__lanebody--audio" style="height:34px">
        ${proj.audio.tracks.filter((t) => t.cat === cat).map((t) => {
          const sceneStart = t.sceneId ? (startOf.get(t.sceneId) ?? 0) : 0;
          const left = secondsToPx(sceneStart + (t.offset || 0) + (t.inScene || 0));
          const w = secondsToPx(t.duration || 2);
          return html`<div class="clip clip--audio clip--audio-${cat} ${t.status === 'missing' ? 'is-missing' : ''}" data-clip="track:${t.id}"
            style="left:${left}px;width:${Math.max(12, w)}px" title="${esc(t.name)} — ${fmtClock(t.duration)}${t.status === 'missing' ? ' (brak nagrania)' : ''}">
            <span class="clip__label">${esc(t.name)}</span>
          </div>`;
        }).join('')}
      </div>
    </div>`).join('') : '';

    // video material lane
    const videoLane = html`<div class="edit__lane edit__lane--video" style="width:${widthPx}px">
      <div class="edit__lanehead">Wideo</div>
      <div class="edit__lanebody" style="height:34px">
        ${order.map((id) => {
          const s = proj.scenes.find((x) => x.id === id);
          const vids = proj.assets.filter((a) => a.kind === 'video' && (a.sceneIds || []).includes(s.id));
          const left = secondsToPx(startOf.get(id));
          return vids.length ? html`<div class="clip clip--video" data-clip="video:${vids[0].id}" style="left:${left + 2}px;width:${Math.max(20, secondsToPx(s.duration || 0) - 4)}px" title="${esc(vids[0].name)}">
            <span class="clip__label">${icon('film')} ${esc(vids[0].name)}</span>
          </div>` : '';
        }).join('')}
      </div>
    </div>`;

    // subtitle lane
    const subtitleLane = html`<div class="edit__lane edit__lane--subs" style="width:${widthPx}px">
      <div class="edit__lanehead">Napisy</div>
      <div class="edit__lanebody edit__lanebody--subs" style="height:34px">
        ${(proj.timeline.subtitles || []).map((sub) => {
          const baseStart = sub.sceneId ? (startOf.get(sub.sceneId) ?? 0) : 0;
          const left = secondsToPx(baseStart + (sub.start || 0));
          const w = secondsToPx(Math.max(1, (sub.end || 2) - (sub.start || 0)));
          return html`<div class="clip clip--sub" data-clip="sub:${sub.id}" style="left:${left}px;width:${Math.max(24, w)}px" title="${esc(sub.text)}">
            <span class="clip__label">${esc(sub.text)}</span>
          </div>`;
        }).join('')}
      </div>
    </div>`;

    lanesHost.innerHTML = sceneLane + shotLane + videoLane + audioLanes + subtitleLane;
    wireClips();
    renderSceneList(order);
  }

  function renderSceneList(order) {
    const host = $('[data-scenelist]', root);
    host.innerHTML = order.map((id, i) => {
      const s = proj.scenes.find((x) => x.id === id);
      return html`<div class="edlrow" data-edl="${s.id}" draggable="true">
        <span class="edlrow__no">${String(i + 1).padStart(2, '0')}</span>
        <span class="edlrow__thumb">${s.visualRef ? `<img src="${s.visualRef}" alt="">` : icon('scenes')}</span>
        <span class="edlrow__title"><strong>${esc(s.title)}</strong><span>${esc(s.locationName)}</span></span>
        <span class="edlrow__dur">${fmtTC(s.duration)}</span>
        <input class="input input--xs edlrow__durinput" type="number" min="1" step="1" value="${Math.round(s.duration || 0)}" data-dur="${s.id}" aria-label="Czas trwania">
        <span class="edlrow__acts">
          <button class="iconbtn iconbtn--sm" type="button" data-movescene="${s.id}" title="Przesuń">${icon('drag')}</button>
          <button class="iconbtn iconbtn--sm" type="button" data-goscene="${s.id}" title="Otwórz">${icon('arrow-up-right')}</button>
        </span>
      </div>`;
    }).join('');
    $$('[data-dur]', host).forEach((inp) => inp.addEventListener('change', () => {
      const s = proj.scenes.find((x) => x.id === inp.dataset.dur);
      s.duration = Math.max(1, Number(inp.value) || 1);
      s.updatedAt = new Date().toISOString();
      touch('timeline');
      renderTimeline();
    }));
    $$('[data-goscene]', host).forEach((b) => b.addEventListener('click', () => go('scenes', b.dataset.goscene)));
    enableReorder(host, '.edlrow', () => {
      const ids = $$('[data-edl]', host).map((el) => el.dataset.edl);
      proj.timeline.order = ids;
      proj.scenes.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
      proj.scenes.forEach((s, i) => { s.number = i + 1; });
      touch('timeline');
      renderTimeline();
      toast('Kolejność scen zmieniona.', { kind: 'ok', timeout: 1400 });
    });
  }

  /* -------------------------------------------------------------- dnd ----- */
  function enableReorder(container, selector, onDone) {
    let dragEl = null;
    $$(selector, container).forEach((el) => {
      el.addEventListener('dragstart', (e) => {
        dragEl = el;
        el.classList.add('is-dragging');
        e.dataTransfer.effectAllowed = 'move';
        try { e.dataTransfer.setData('text/plain', el.dataset.edl || el.dataset.clip); } catch (err) {}
      });
      el.addEventListener('dragend', () => {
        el.classList.remove('is-dragging');
        dragEl = null;
      });
      el.addEventListener('dragover', (e) => {
        e.preventDefault();
        if (!dragEl || dragEl === el) return;
        const rect = el.getBoundingClientRect();
        const before = e.clientY < rect.top + rect.height / 2;
        el.classList.toggle('drop-before', before);
        el.classList.toggle('drop-after', !before);
      });
      el.addEventListener('dragleave', () => el.classList.remove('drop-before', 'drop-after'));
      el.addEventListener('drop', (e) => {
        e.preventDefault();
        const before = el.classList.contains('drop-before');
        el.classList.remove('drop-before', 'drop-after');
        if (!dragEl || dragEl === el) return;
        if (before) container.insertBefore(dragEl, el);
        else container.insertBefore(dragEl, el.nextSibling);
        onDone();
      });
    });
  }

  function enableClipDnd() {
    $$('[data-clip^="scene:"]', lanesHost).forEach((clip) => {
      clip.addEventListener('dragstart', (e) => {
        clip.classList.add('is-dragging');
        try { e.dataTransfer.setData('text/plain', clip.dataset.clip); } catch (err) {}
      });
      clip.addEventListener('dragend', () => clip.classList.remove('is-dragging'));
      clip.addEventListener('dragover', (e) => { e.preventDefault(); clip.classList.add('drop-hover'); });
      clip.addEventListener('dragleave', () => clip.classList.remove('drop-hover'));
      clip.addEventListener('drop', (e) => {
        e.preventDefault();
        clip.classList.remove('drop-hover');
        const sceneId = clip.dataset.clip.split(':')[1];
        // move scene to position of target
        const order = [...proj.timeline.order];
        const draggedId = fromDragId(order, e);
        if (!draggedId || draggedId === sceneId) return;
        const from = order.indexOf(draggedId);
        const to = order.indexOf(sceneId);
        order.splice(from, 1);
        order.splice(to, 0, draggedId);
        proj.timeline.order = order;
        proj.scenes.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
        proj.scenes.forEach((s, i) => { s.number = i + 1; });
        touch('timeline');
        renderTimeline();
      });
    });
  }

  function fromDragId(order, e) {
    // the dragged element is marked in DOM
    const dragging = $('.clip--scene.is-dragging', lanesHost);
    if (dragging) return dragging.dataset.clip.split(':')[1];
    try {
      const dt = e.dataTransfer.getData('text/plain');
      if (dt?.startsWith('scene:')) return dt.split(':')[1];
    } catch (err) {}
    return null;
  }

  function wireClips() {
    enableClipDnd();
    $$('[data-clip]', lanesHost).forEach((clip) => clip.addEventListener('click', () => selectClip(clip)));
    $$('[data-clip]', lanesHost).forEach((clip) => clip.addEventListener('dblclick', () => {
      const [type, id] = clip.dataset.clip.split(':');
      if (type === 'scene') go('scenes', id);
      else if (type === 'shot' || type === 'video') go('storyboard', proj.shots.find((s) => s.id === id)?.sceneId || null);
      else if (type === 'track') {
        const t = proj.audio.tracks.find((x) => x.id === id);
        if (t?.src) play({ id: t.id, src: t.src, title: t.name, subtitle: t.cat, peaks: t.peaks });
        else toast('Brak nagrania na tej ścieżce.', { kind: 'error' });
      }
    }));
    $$('[data-clip]', lanesHost).forEach((clip) => clip.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      const [type, id] = clip.dataset.clip.split(':');
      clipMenu(type, id, clip);
    }));
  }

  function selectClip(clip) {
    $$('[data-clip]', lanesHost).forEach((c) => c.classList.remove('is-selected'));
    clip.classList.add('is-selected');
    const [type, id] = clip.dataset.clip.split(':');
    selectedClip = { type, id };
    renderClipInfo();
  }

  function renderClipInfo() {
    const host = $('[data-clipinfo]', root);
    if (!selectedClip) return;
    const { type, id } = selectedClip;
    if (type === 'scene') {
      const s = proj.scenes.find((x) => x.id === id);
      const { startOf } = layout();
      host.innerHTML = html`
        <div class="panel__head">${icon('scenes')} Scena ${s.number}<span class="spacer"></span><a class="linkbtn" href="#/scenes/${s.id}">otwórz ${icon('arrow-up-right')}</a></div>
        <div class="panel__body">
          <div class="stack stack--sm">
            <div class="clipinfo__title">${esc(s.title)}</div>
            <div class="kvtable">
              <div><span>Start</span><b>${fmtTC(startOf.get(s.id) || 0)}</b></div>
              <div><span>Czas</span><b>${fmtTC(s.duration)}</b></div>
              <div><span>Ujęcia</span><b>${proj.shots.filter((x) => x.sceneId === s.id).length}</b></div>
              <div><span>Ścieżki audio</span><b>${proj.audio.tracks.filter((t) => t.sceneId === s.id).length}</b></div>
              <div><span>Efekty</span><b>${(proj.timeline.effects?.[s.id] || []).join(', ') || 'brak'}</b></div>
            </div>
            <label class="flabel">Czas trwania (s)</label>
            <input class="input input--sm" type="number" min="1" value="${Math.round(s.duration)}" data-cdur>
            <label class="flabel">Przejście na końcu</label>
            <select class="select" data-ctrans>${['— brak —', ...FX_LIST].map((fx) => `<option ${(proj.timeline.transitions?.[s.id] || '— brak —') === fx ? 'selected' : ''}>${fx}</option>`).join('')}</select>
            <button class="btn btn--sm btn--ghost" type="button" data-addsub>${icon('captions')} Dodaj napis</button>
          </div>
        </div>`;
      $('[data-cdur]', host)?.addEventListener('change', (e) => {
        s.duration = Math.max(1, Number(e.target.value) || 1);
        touch('timeline');
        renderTimeline();
      });
      $('[data-ctrans]', host)?.addEventListener('change', (e) => {
        proj.timeline.transitions = proj.timeline.transitions || {};
        proj.timeline.transitions[s.id] = e.target.value;
        touch('timeline');
      });
      $('[data-addsub]', host)?.addEventListener('click', () => newSubtitleFlow(s.id));
    } else if (type === 'track') {
      const t = proj.audio.tracks.find((x) => x.id === id);
      host.innerHTML = html`
        <div class="panel__head">${icon('audio')} Ścieżka audio</div>
        <div class="panel__body"><div class="stack stack--sm">
          <div class="clipinfo__title">${esc(t.name)}</div>
          <div class="kvtable">
            <div><span>Kategoria</span><b>${t.cat}</b></div>
            <div><span>Czas</span><b>${fmtClock(t.duration)}</b></div>
            <div><span>Status</span><b>${t.status}</b></div>
            <div><span>Nagranie</span><b>${t.src ? 'wgrane' : 'brak'}</b></div>
          </div>
          <div class="row"><button class="btn btn--sm btn--ghost" type="button" data-playclip>${icon('play')}</button><a class="btn btn--sm btn--ghost" href="#/audio">${icon('audio')} Audio Studio</a></div>
        </div></div>`;
      $('[data-playclip]', host)?.addEventListener('click', () => {
        if (t.src) play({ id: t.id, src: t.src, title: t.name, subtitle: t.cat, peaks: t.peaks });
        else toast('Brak nagrania.', { kind: 'error' });
      });
    } else {
      host.innerHTML = `<div class="panel__head">${icon('info')} Klip</div><div class="panel__body"><p class="small muted">${type} · ${esc(id)}</p></div>`;
    }
  }

  function clipMenu(type, id, anchor) {
    if (type === 'scene') {
      const s = proj.scenes.find((x) => x.id === id);
      contextMenu([
        { label: 'Otwórz scenę', icon: 'arrow-up-right', onClick: () => go('scenes', id) },
        { label: 'Storyboard', icon: 'storyboard', onClick: () => go('storyboard', id) },
        { label: 'Dodaj efekt…', icon: 'sparkles', onClick: () => addEffect(s) },
        { label: 'Dodaj napis…', icon: 'captions', onClick: () => newSubtitleFlow(s.id) },
        null,
        { label: 'Przesuń na początek', icon: 'arrow-left', onClick: () => { proj.timeline.order = [id, ...proj.timeline.order.filter((x) => x !== id)]; touch('timeline'); renderTimeline(); } },
        { label: 'Przesuń na koniec', icon: 'arrow-up-right', onClick: () => { proj.timeline.order = [...proj.timeline.order.filter((x) => x !== id), id]; touch('timeline'); renderTimeline(); } },
      ], { anchor, align: 'end' });
    } else if (type === 'track') {
      const t = proj.audio.tracks.find((x) => x.id === id);
      contextMenu([
        { label: 'Odsłuchaj', icon: 'play', onClick: () => t.src ? play({ id: t.id, src: t.src, title: t.name, subtitle: t.cat }) : toast('Brak nagrania.', { kind: 'error' }) },
        { label: 'Zmień kategorię…', icon: 'folder', onClick: () => {
          contextMenu(['dialogue', 'voice', 'narration', 'music', 'sfx', 'ambient'].map((c) => ({ label: c, checked: t.cat === c, onClick: () => { t.cat = c; touch('timeline'); renderTimeline(); } })), { anchor, align: 'end' });
        } },
        { label: 'Przesuń w scenie ±', icon: 'clock', onClick: () => {
          const v = Number(window.prompt('Przesunięcie w scenie (sekundy, może być ujemne):', String(t.inScene || 0)));
          if (Number.isFinite(v)) { t.inScene = v; touch('timeline'); renderTimeline(); }
        } },
        null,
        { label: 'Usuń z osi', icon: 'trash', danger: true, onClick: () => { proj.audio.tracks = proj.audio.tracks.filter((x) => x.id !== id); touch('timeline'); renderTimeline(); } },
      ], { anchor, align: 'end' });
    } else if (type === 'sub') {
      const sub = proj.timeline.subtitles.find((x) => x.id === id);
      contextMenu([
        { label: 'Edytuj napis…', icon: 'edit', onClick: () => editSubtitle(sub) },
        { label: 'Usuń napis', icon: 'trash', danger: true, onClick: () => { proj.timeline.subtitles = proj.timeline.subtitles.filter((x) => x.id !== id); touch('timeline'); renderTimeline(); } },
      ], { anchor, align: 'end' });
    }
  }

  function addEffect(s) {
    proj.timeline.effects = proj.timeline.effects || {};
    const currentFx = proj.timeline.effects[s.id] || [];
    const body = document.createElement('div');
    body.innerHTML = `<div class="chipselect">${FX_LIST.map((fx) => `<button class="chip" type="button" data-fx="${fx}" aria-pressed="${currentFx.includes(fx)}">${fx}</button>`).join('')}</div>`;
    const sel = new Set(currentFx);
    body.querySelectorAll('[data-fx]').forEach((chip) => chip.addEventListener('click', () => {
      const fx = chip.dataset.fx;
      if (sel.has(fx)) sel.delete(fx); else sel.add(fx);
      chip.setAttribute('aria-pressed', String(sel.has(fx)));
    }));
    openModal({
      title: `Efekty — scena ${s.number}`,
      body,
      actions: [
        { label: 'Anuluj', onClick: (h) => h.close() },
        { label: 'Zapisz', variant: 'primary', onClick: (h) => {
          proj.timeline.effects[s.id] = Array.from(sel);
          touch('timeline');
          h.close();
          renderTimeline();
          if (selectedClip) renderClipInfo();
        } },
      ],
    });
  }

  function newSubtitleFlow(sceneId = null) {
    const body = document.createElement('div');
    body.innerHTML = `<div class="fieldgrid">
      <div class="field span2"><label class="flabel">Napis</label><input class="input" name="text" placeholder="np. Warszawa, godzina 1:40" autofocus></div>
      <div class="field span2"><label class="flabel">Scena</label><select class="select" name="sceneId"><option value="">— cała oś —</option>${proj.scenes.map((s) => `<option value="${s.id}" ${sceneId === s.id ? 'selected' : ''}>#${s.number} ${esc(s.title)}</option>`).join('')}</select></div>
      <div class="field"><label class="flabel">Start (s w scenie)</label><input class="input" name="start" type="number" value="0" min="0" step="0.5"></div>
      <div class="field"><label class="flabel">Koniec (s)</label><input class="input" name="end" type="number" value="2" min="0" step="0.5"></div>
    </div>`;
    openModal({
      title: 'Nowy napis',
      body,
      actions: [
        { label: 'Anuluj', onClick: (h) => h.close() },
        { label: 'Dodaj napis', variant: 'primary', onClick: (h) => {
          const v = readForm(body);
          if (!v.text.trim()) { toast('Wpisz treść napisu.', { kind: 'error' }); return; }
          proj.timeline.subtitles = proj.timeline.subtitles || [];
          proj.timeline.subtitles.push({ id: uid('sub'), text: v.text, sceneId: v.sceneId || null, start: Number(v.start) || 0, end: Number(v.end) || 2 });
          touch('timeline');
          h.close();
          renderTimeline();
        } },
      ],
    });
  }

  function editSubtitle(sub) {
    const body = document.createElement('div');
    body.innerHTML = `<div class="fieldgrid">
      <div class="field span2"><label class="flabel">Napis</label><input class="input" name="text" value="${esc(sub.text)}"></div>
      <div class="field"><label class="flabel">Start</label><input class="input" name="start" type="number" value="${sub.start}" step="0.5"></div>
      <div class="field"><label class="flabel">Koniec</label><input class="input" name="end" type="number" value="${sub.end}" step="0.5"></div>
    </div>`;
    openModal({
      title: 'Edycja napisu',
      body,
      actions: [
        { label: 'Anuluj', onClick: (h) => h.close() },
        { label: 'Zapisz', variant: 'primary', onClick: (h) => {
          const v = readForm(body);
          Object.assign(sub, { text: v.text, start: Number(v.start) || 0, end: Number(v.end) || 2 });
          touch('timeline');
          h.close();
          renderTimeline();
        } },
      ],
    });
  }

  function exportEDL() {
    const { order, startOf, total } = layout();
    const rows = [['#', 'Rekord', 'TC in', 'TC out', 'Czas', 'Scena', 'Ujęcia', 'Audio', 'Przejście', 'Efekty']];
    let i = 1;
    for (const id of order) {
      const s = proj.scenes.find((x) => x.id === id);
      const start = startOf.get(id) || 0;
      const shots = proj.shots.filter((x) => x.sceneId === id).length;
      const audio = proj.audio.tracks.filter((x) => x.sceneId === id).length;
      rows.push([String(i++), 'SCENA', fmtTC(start), fmtTC(start + s.duration), String(Math.round(s.duration)), `#${s.number} ${s.title}`, String(shots), String(audio), proj.timeline.transitions?.[id] || '—', (proj.timeline.effects?.[id] || []).join(' / ') || '—']);
    }
    rows.push(['', '', '', fmtTC(total), String(Math.round(total)), 'RAZEM', String(proj.shots.length), String(proj.audio.tracks.length), '', '']);
    exportCSV(rows, `${safeName(proj.title)}-edl.csv`);
    toast('EDL wyeksportowane jako CSV.', { kind: 'ok' });
  }

  function exportEDLText() {
    const { order, startOf, total } = layout();
    let out = `TITLE: ${proj.title}\nFCM: NON-DROP FRAME\n\n`;
    let i = 1;
    for (const id of order) {
      const s = proj.scenes.find((x) => x.id === id);
      const start = startOf.get(id) || 0;
      out += `${String(i).padStart(3, '0')}  SCENE    V     C        ${fmtTC(start)} ${fmtTC(start + s.duration)} ${fmtTC(start)} ${fmtTC(start + s.duration)}\n* FROM CLIP NAME: ${s.number}. ${s.title}\n\n`;
      i++;
    }
    out += `# TOTAL ${fmtTC(total)}\n`;
    import('../core/utils.js').then(({ download }) => { download(`${safeName(proj.title)}-edl.txt`, out, 'text/plain;charset=utf-8'); toast('Plik EDL (tekst) zapisany.', { kind: 'ok' }); });
  }

  /* ------------------------------------------------------------- wiring ---- */
  $('[data-t="export"]', root).addEventListener('click', (e) => {
    contextMenu([
      { label: 'EDL (CSV z czasami)', icon: 'download', onClick: exportEDL },
      { label: 'EDL (tekst, format CMX-like)', icon: 'download', onClick: exportEDLText },
      { label: 'Napisy (SRT)', icon: 'captions', onClick: () => {
        const { startOf } = layout();
        const subs = proj.timeline.subtitles || [];
        const rows = [];
        let n = 1;
        for (const sub of subs) {
          const base = sub.sceneId ? (startOf.get(sub.sceneId) || 0) : 0;
          const a = base + (sub.start || 0);
          const b = base + (sub.end || 2);
          rows.push(`${n++}`);
          rows.push(`${srtTime(a)} --> ${srtTime(b)}`);
          rows.push(sub.text);
          rows.push('');
        }
        import('../core/utils.js').then(({ download }) => { download(`${safeName(proj.title)}-napisy.srt`, rows.join('\n'), 'text/plain;charset=utf-8'); toast('Napisy zapisane w formacie SRT.', { kind: 'ok' }); });
      } },
      { label: 'Przebuduj z scen i przelicz czasy', icon: 'refresh', onClick: syncTimes },
    ], { anchor: e.currentTarget, align: 'end' });
  });

  function srtTime(sec) {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = Math.floor(sec % 60);
    const ms = Math.round((sec - Math.floor(sec)) * 1000);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
  }

  function syncTimes() {
    for (const s of proj.scenes) {
      const shots = proj.shots.filter((x) => x.sceneId === s.id);
      if (shots.length) {
        const shotDur = shots.reduce((n, x) => n + (Number(x.duration) || 0), 0);
        if (shotDur > 0) s.duration = Math.round(shotDur);
      }
    }
    touch('timeline');
    renderTimeline();
    toast('Czasy scen przeliczone z długości ujęć.', { kind: 'ok' });
  }

  $('[data-t="fx"]', root).addEventListener('click', (e) => {
    contextMenu([
      { label: 'Dodaj efekt do ostatniej sceny…', icon: 'sparkles', onClick: () => { const s = proj.scenes[proj.scenes.length - 1]; if (s) addEffect(s); } },
      { label: 'Fade in na starcie', icon: 'sparkles', onClick: () => {
        const first = proj.scenes[0];
        if (!first) return;
        proj.timeline.effects = proj.timeline.effects || {};
        proj.timeline.effects[first.id] = Array.from(new Set([...(proj.timeline.effects[first.id] || []), 'fade in']));
        touch('timeline'); renderTimeline(); toast('Dodano fade in.', { kind: 'ok', timeout: 1600 });
      } },
      { label: 'Dip to black między scenami', icon: 'sparkles', onClick: () => {
        proj.timeline.transitions = proj.timeline.transitions || {};
        proj.timeline.order.forEach((id) => { proj.timeline.transitions[id] = 'dip to black'; });
        touch('timeline'); renderTimeline(); toast('Ustawiono przejścia dip to black.', { kind: 'ok' });
      } },
    ], { anchor: e.currentTarget, align: 'end' });
  });
  $('[data-t="newsub"]', root).addEventListener('click', () => newSubtitleFlow(selectedClip?.type === 'scene' ? selectedClip.id : null));
  $('[data-t="sync"]', root).addEventListener('click', syncTimes);
  $('[data-t="zoomin"]', root).addEventListener('click', () => { zoomPx = clamp(zoomPx + 0.4, 0.4, 4); $('[data-zoomslider]', root).value = zoomPx; renderTimeline(); });
  $('[data-t="zoomout"]', root).addEventListener('click', () => { zoomPx = clamp(zoomPx - 0.4, 0.4, 4); $('[data-zoomslider]', root).value = zoomPx; renderTimeline(); });
  $('[data-zoomslider]', root).addEventListener('input', (e) => { zoomPx = Number(e.target.value); renderTimeline(); });
  $$('[data-layer]', root).forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.layer === 'shots') showShots = !showShots;
    else showAudio = !showAudio;
    b.setAttribute('aria-pressed', String(b.dataset.layer === 'shots' ? showShots : showAudio));
    renderTimeline();
  }));

  // horizontal scroll sync for ruler
  scrollEl.addEventListener('scroll', () => { rulerEl.scrollLeft = scrollEl.scrollLeft; });

  ctx.setSubbar(html`
    <span class="badge">${proj.scenes.length} scen w kolejności</span>
    <span class="badge">${(proj.timeline.subtitles || []).length} napisów</span>
    <div class="divider--v"></div>
    <span class="tiny faint">Przeciągaj sceny na osi lub na liście, aby zmienić kolejność.</span>
    <div class="subbar__spacer"></div>
    <a class="btn btn--sm btn--quiet" href="#/storyboard">${icon('storyboard')} Storyboard</a>
    <a class="btn btn--sm btn--quiet" href="#/audio">${icon('audio')} Audio</a>
  `);

  renderTimeline();
}

function ensureTimeline(proj) {
  if (!proj.timeline) proj.timeline = { order: [], subtitles: [], transitions: {}, effects: {} };
  proj.timeline.order = proj.timeline.order || [];
  proj.timeline.subtitles = proj.timeline.subtitles || [];
  proj.timeline.transitions = proj.timeline.transitions || {};
  proj.timeline.effects = proj.timeline.effects || {};
}
