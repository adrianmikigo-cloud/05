/* ==========================================================================
   STORY STUDIO — Storyboard / shots
   Per-scene shot list with full camera language (position, movement, lens,
   lighting, emotion, duration, dialogue, audio) and an image/video prompt.
   Visual board with drag & drop reordering, per-shot preview and export.
   ========================================================================== */
import { $, $$, esc, html, icon, debounce, clamp, uid, fmtClock, plural, copyText } from '../core/utils.js';
import { current, touch, logActivity } from '../core/store.js';
import {
  toast, confirmDialog, openModal, contextMenu, readForm, STATUS_META, enableListDnD, previewMedia, promptDialog,
} from '../core/ui.js';
import { go } from '../core/nav.js';
import { exportCSV, safeName, shotListRows } from '../export/exporters.js';
import { play } from '../core/audio.js';

let zoom = 'md';
let showPrompts = false;

const CAMERA_POSITIONS = ['Z góry (plan ogólny)', 'Plan pełny', 'Plan średni', 'Bliski plan (półzbliżenie)', 'Zbliżenie', 'Detal (makro)', 'Ujęcie z biodra', 'Ujęcie z ramienia', 'Kamera z ziemi (żabia)', 'Ptasia perspektywa', 'POV', 'Ujęcie przez ramię (OTS)'];
const CAMERA_MOVES = ['statyczne', 'pan lewo', 'pan prawo', 'tilt w górę', 'tilt w dół', 'dolly in', 'dolly out', 'tracking', 'handheld', 'kran / crane', 'orbita', 'zoom optyczny'];
const SHOT_SIZES = ['WS — plan szeroki', 'MS — plan średni', 'MCU — półzbliżenie', 'CU — zbliżenie', 'ECU — detal'];
const LENSES = ['18mm', '24mm', '35mm', '50mm', '85mm', '135mm'];
const LIGHTING = ['naturalne', 'kontrastowe', 'high key', 'low key', 'światło latarni', 'neon', 'świt', 'księżyc', 'praktyczne w kadrze', 'zadymione'];

export function render(root, ctx) {
  const proj = current();
  const sceneId = ctx.route.param || (proj.scenes[0] && proj.scenes[0].id);
  const scene = proj.scenes.find((s) => s.id === sceneId);
  root.dataset.mode = 'scroll';
  root.innerHTML = html`
    <div class="page page--wide">
      <div class="pagehead">
        <div>
          <div class="pagehead__eyebrow"><span class="eyebrow">STORYBOARD</span><span class="badge">${proj.shots.length} ujęć w projekcie</span></div>
          <h1>Storyboard</h1>
          <p class="pagehead__sub">Język kamery, kompozycja i ruch — każdy kadr z własnym promptem do generatora obrazu lub wideo.</p>
        </div>
        <div class="pagehead__actions">
          <button class="btn btn--ghost" type="button" data-b="export">${icon('download')}<span>Eksport</span></button>
          <button class="btn btn--ghost" type="button" data-b="prompts" aria-pressed="${showPrompts}">${icon('sparkles')}<span>Prompty</span></button>
          <button class="btn btn--primary" type="button" data-b="new">${icon('plus')}<span>Nowe ujęcie</span></button>
        </div>
      </div>

      <div class="sb-layout">
        <aside class="sb-side">
          <div class="sb-side__head">${icon('scenes')} Sceny</div>
          <div class="sb-side__list">
            ${proj.scenes.sort((a, b) => a.number - b.number).map((s) => {
              const shotCount = proj.shots.filter((x) => x.sceneId === s.id).length;
              return html`<a class="sb-scene ${s.id === sceneId ? 'is-active' : ''}" href="#/storyboard/${s.id}">
                <span class="sb-scene__num">${s.number}</span>
                <span class="sb-scene__title">${esc(s.title)}</span>
                <span class="badge badge--sm">${shotCount}</span>
              </a>`;
            }).join('')}
          </div>
          <div class="sb-side__foot">
            <a class="btn btn--sm btn--ghost" href="#/scenes/${sceneId || ''}" style="width:100%">${icon('scenes')} Karta sceny</a>
          </div>
        </aside>

        <div class="sb-main">
          ${scene ? sceneHeader(scene) : `<div class="empty"><div class="empty__icon">${icon('storyboard')}</div><h3>Brak scen</h3><p>Dodaj scenę, aby zacząć storyboard.</p><div class="empty__actions"><a class="btn btn--primary" href="#/scenes">${icon('scenes')} Sceny</a></div></div>`}
          <div data-b="board"></div>
        </div>
      </div>
    </div>
  `;

  function sceneHeader(s) {
    const shots = proj.shots.filter((x) => x.sceneId === s.id);
    const totalDur = shots.reduce((n, x) => n + (x.duration || 0), 0);
    return html`
      <div class="sb-scenehead">
        <div>
          <div class="detailhead__meta">
            <span class="mono">SCENA ${String(s.number).padStart(2, '0')}</span>
            <span class="badge">${esc(s.interior)} ${esc(s.timeOfDay)}</span>
            <span class="badge">${esc(s.locationName)}</span>
          </div>
          <h2>${esc(s.title)}</h2>
          <p class="small muted">${esc(s.logline || s.description || '').slice(0, 180)}</p>
        </div>
        <div class="sb-scenehead__stats">
          <div><b>${shots.length}</b><span>ujęć</span></div>
          <div><b>${fmtClock(totalDur)}</b><span>czasu</span></div>
          <div><b>${s.status === 'approved' ? 'OK' : STATUS_META[s.status]?.pl.slice(0, 9)}</b><span>status</span></div>
        </div>
      </div>`;
  }

  const board = $('[data-b="board"]', root);

  function shotsOf() {
    if (!scene) return [];
    return proj.shots.filter((x) => x.sceneId === scene.id).sort((a, b) => a.number - b.number);
  }

  function renderBoard() {
    if (!scene) { board.innerHTML = ''; return; }
    const shots = shotsOf();
    if (!shots.length) {
      board.innerHTML = `<div class="empty" style="border:1px dashed var(--line);border-radius:12px;padding:48px 20px">
        <div class="empty__icon">${icon('storyboard')}</div>
        <h3>Pusta tablica</h3>
        <p>Dodaj pierwsze ujęcie lub wygeneruj listę z opisu sceny.</p>
        <div class="empty__actions">
          <button class="btn btn--primary" type="button" data-b="new">${icon('plus')} Nowe ujęcie</button>
          <button class="btn" type="button" data-b="autoshot">${icon('sparkles')} Szybki plan (7 ujęć)</button>
        </div>
      </div>`;
      wireEmpty();
      return;
    }
    board.innerHTML = html`
      <div class="sb-toolbar">
        <span class="badge">${shots.length} ujęć</span>
        <span class="badge">${fmtClock(shots.reduce((n, s) => n + (s.duration || 0), 0))}</span>
        <span class="tiny faint">Przeciągnij kadry, aby zmienić kolejność.</span>
        <div class="subbar__spacer" style="flex:1"></div>
        <div class="seg" role="group" aria-label="Rozmiar kadru">
          <button type="button" data-zoom="sm" aria-pressed="${zoom === 'sm'}" title="Małe">${icon('minus')}</button>
          <button type="button" data-zoom="md" aria-pressed="${zoom === 'md'}" title="Średnie">${icon('cards')}</button>
          <button type="button" data-zoom="lg" aria-pressed="${zoom === 'lg'}" title="Duże">${icon('plus')}</button>
        </div>
        <button class="btn btn--sm btn--ghost" type="button" data-b="prompts" aria-pressed="${showPrompts}">${icon('sparkles')} ${showPrompts ? 'Ukryj prompty' : 'Pokaż prompty'}</button>
      </div>

      <div class="sb-board sb-board--${zoom}" data-board-drag>
        ${shots.map((sh) => shotHTML(sh)).join('')}
        <button class="sb-add" type="button" data-b="new">${icon('plus')}<span>Dodaj ujęcie</span></button>
      </div>
    `;
    wireBoard();
  }

  function shotHTML(sh) {
    const chars = (sh.characterIds || []).map((id) => proj.characters.find((c) => c.id === id)).filter(Boolean);
    return html`
      <article class="shot" data-shot="${sh.id}" tabindex="0" draggable="true">
        <div class="shot__handle" title="Przeciągnij">${icon('drag')}</div>
        <div class="shot__frame">
          ${sh.image ? html`<img src="${sh.image}" alt="Kadr ${sh.number}" loading="lazy" data-preview>` : html`<div class="shot__frame--empty" data-preview>${icon('image')}<span>brak kadru</span></div>`}
          <span class="shot__num">${sh.number}</span>
          <span class="shot__dur">${sh.duration || 4}s</span>
          ${sh.status ? html`<span class="shot__flag shot__flag--${sh.status}"></span>` : ''}
          ${sh.motion ? html`<span class="shot__move" title="Ruch kamery">${icon('film')} ${esc(sh.motion)}</span>` : ''}
        </div>
        <div class="shot__body">
          <div class="shot__row">
            <strong>${esc(sh.title || 'Ujęcie')}</strong>
            <button class="iconbtn iconbtn--sm" type="button" data-smenu="${sh.id}" aria-label="Więcej">${icon('more')}</button>
          </div>
          <p class="shot__desc">${esc(sh.description || '—')}</p>
          <div class="shot__specs">
            ${sh.cameraPosition ? html`<span class="tagline">${icon('video')} ${esc(sh.cameraPosition)}</span>` : ''}
            ${sh.lens ? html`<span class="tagline">${esc(sh.lens)}</span>` : ''}
            ${sh.lighting ? html`<span class="tagline">${icon('sun')} ${esc(sh.lighting)}</span>` : ''}
            ${sh.emotion ? html`<span class="tagline">${icon('smile')} ${esc(sh.emotion)}</span>` : ''}
          </div>
          ${chars.length ? html`<div class="avatars avatars--inline">${chars.slice(0, 4).map((c) => c.portrait ? html`<span class="avatar avatar--xs" title="${c.name}"><img src="${c.portrait}" alt=""></span>` : html`<span class="avatar avatar--xs" title="${c.name}">${c.name[0]}</span>`)}</div>` : ''}
          ${showPrompts ? html`<div class="shot__prompt"><button type="button" data-copyshot="${sh.id}" class="shot__promptbtn">${icon('copy')} Prompt</button><p>${esc(sh.prompt || autoPrompt(sh))}</p></div>` : ''}
        </div>
      </article>`;
  }

  function autoPrompt(sh) {
    if (!scene) return '';
    const chars = (sh.characterIds || []).map((id) => proj.characters.find((c) => c.id === id)).map((c) => c && (c.lookPrompt || c.appearance || c.name)).filter(Boolean);
    return [
      `Cinematic film still, ${sh.title || 'shot'}`,
      chars.length ? `Characters: ${chars.join('; ')}` : '',
      `Location: ${scene.locationName}, ${scene.interior === 'INT' ? 'interior' : 'exterior'}, ${scene.timeOfDay}, night, Warsaw`,
      sh.description,
      sh.cameraPosition ? `Camera: ${sh.cameraPosition}` : '',
      sh.lens ? `Lens ${sh.lens}` : '',
      sh.lighting ? `Lighting: ${sh.lighting}` : '',
      sh.emotion ? `Emotion: ${sh.emotion}` : '',
      'Style: cool cinematic realism, 35mm film grain, high dynamic range, professional color grading',
      'Aspect 16:9, consistent character identity with references',
    ].filter(Boolean).join('. ');
  }

  function wireEmpty() {
    $$('[data-b="new"]', board).forEach((b) => b.addEventListener('click', () => newShotFlow(scene.id)));
    $('[data-b="autoshot"]', board)?.addEventListener('click', quickPlan);
  }

  function wireBoard() {
    $$('[data-zoom]', board).forEach((b) => b.addEventListener('click', () => {
      zoom = b.dataset.zoom;
      $$('[data-zoom]', board).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      board.querySelector('.sb-board')?.classList.remove('sb-board--sm', 'sb-board--md', 'sb-board--lg');
      board.querySelector('.sb-board')?.classList.add(`sb-board--${zoom}`);
    }));
    $$('[data-b="new"]', board).forEach((b) => b.addEventListener('click', () => newShotFlow(scene.id)));
    $('[data-b="prompts"]', board)?.addEventListener('click', () => {
      showPrompts = !showPrompts;
      renderBoard();
    });
    $$('[data-shot]', board).forEach((el) => el.addEventListener('click', (e) => {
      if (e.target.closest('[data-smenu],[data-preview],[data-copyshot]')) return;
      openShotDetail(el.dataset.shot);
    }));
    $$('[data-preview]', board).forEach((el) => el.addEventListener('click', (e) => {
      e.stopPropagation();
      const sh = proj.shots.find((x) => x.id === el.closest('[data-shot]').dataset.shot);
      if (!sh) return;
      if (sh.videoRender) previewMedia({ src: sh.videoRender, kind: 'video', title: `Ujęcie ${sh.number}` });
      else if (sh.image) previewMedia({ src: sh.image, title: `Ujęcie ${sh.number} — ${sh.title}` });
      else openShotDetail(sh.id);
    }));
    $$('[data-smenu]', board).forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      shotMenu(b.dataset.smenu, b);
    }));
    $$('[data-copyshot]', board).forEach((b) => b.addEventListener('click', async (e) => {
      e.stopPropagation();
      const sh = proj.shots.find((x) => x.id === b.dataset.copyshot);
      await copyText(sh.prompt || autoPrompt(sh));
      toast('Prompt ujęcia skopiowany.', { kind: 'ok', timeout: 1500 });
    }));
    $$('[data-shot]', board).forEach((el) => el.addEventListener('dblclick', () => openShotDetail(el.dataset.shot)));
    // sortable
    const grid = $('.sb-board', board);
    enableListDnD(grid, {
      itemSelector: '.shot',
      handle: '.shot__handle',
      onReorder: (id, insertion) => {
        const ordered = $$('.shot', grid).map((el) => el.dataset.shot);
        ordered.forEach((sid, i) => {
          const sh = proj.shots.find((x) => x.id === sid);
          if (sh) sh.number = i + 1;
        });
        touch('shots');
        logActivity({ kind: 'shot', icon: 'storyboard', text: 'Zmieniono kolejność ujęć (drag & drop)' });
        renderBoard();
      },
    });
  }

  function shotMenu(id, anchor) {
    const sh = proj.shots.find((x) => x.id === id);
    if (!sh) return;
    contextMenu([
      { label: 'Edytuj ujęcie', icon: 'edit', onClick: () => openShotDetail(id) },
      { label: 'Ustaw kadr z biblioteki', icon: 'image', onClick: () => pickShotImage(sh) },
      { label: 'Wgraj kadr', icon: 'upload', onClick: () => uploadShotImage(sh) },
      { label: 'Kopiuj prompt', icon: 'copy', onClick: async () => { await copyText(sh.prompt || autoPrompt(sh)); toast('Prompt skopiowany.', { kind: 'ok' }); } },
      null,
      { label: 'Duplikuj ujęcie', icon: 'copy', onClick: () => {
        const copy = { ...JSON.parse(JSON.stringify(sh)), id: uid('shot'), number: shotsOf().length + 1, title: `${sh.title} (kopia)` };
        proj.shots.push(copy);
        shotReindex();
        touch('shots');
        renderBoard();
      } },
      { label: 'Ustaw status…', icon: 'flag', onClick: () => {
        contextMenu(Object.keys(STATUS_META).map((st) => ({ label: STATUS_META[st].pl, checked: sh.status === st, onClick: () => { sh.status = st; touch('shots'); renderBoard(); } })), { anchor, align: 'end' });
      } },
      null,
      { label: 'Usuń ujęcie', icon: 'trash', danger: true, onClick: async () => {
        const ok = await confirmDialog({ title: 'Usunąć ujęcie?', message: `${sh.number}. ${sh.title}`, confirmLabel: 'Usuń', danger: true });
        if (!ok) return;
        proj.shots = proj.shots.filter((x) => x.id !== id);
        shotReindex();
        touch('shots');
        renderBoard();
      } },
    ], { anchor, align: 'end' });
  }

  function shotReindex() {
    if (!scene) return;
    shotsOf().forEach((sh, i) => { sh.number = i + 1; });
    const ids = shotsOf().map((s) => s.id);
    if (scene) scene.shotIds = ids;
  }

  function openShotDetail(id) {
    const sh = proj.shots.find((x) => x.id === id);
    if (!sh) return;
    const body = document.createElement('div');
    body.innerHTML = html`
      <div class="shotdetail">
        <div class="shotdetail__frame">
          ${sh.image ? html`<img src="${sh.image}" alt="" data-bigframe>` : html`<div class="shotdetail__empty" data-bigframe>${icon('image')}<span>Brak kadru</span></div>`}
          <div class="row mt-sm">
            <button class="btn btn--sm btn--ghost" type="button" data-upload>${icon('upload')} Wgraj kadr</button>
            <button class="btn btn--sm btn--ghost" type="button" data-lib>${icon('image')} Z biblioteki</button>
            ${sh.image ? html`<button class="btn btn--sm btn--ghost" type="button" data-clear>${icon('trash')} Usuń kadr</button>` : ''}
          </div>
        </div>
        <div class="shotdetail__fields">
          <div class="fieldgrid">
            <div class="field"><label class="flabel">Numer</label><input class="input" name="number" type="number" value="${sh.number}" min="1"></div>
            <div class="field"><label class="flabel">Czas (s)</label><input class="input" name="duration" type="number" value="${sh.duration || 4}" min="0" step="0.5"></div>
            <div class="field span2"><label class="flabel">Tytuł ujęcia</label><input class="input" name="title" value="${esc(sh.title || '')}" autofocus></div>
            <div class="field span2"><label class="flabel">Opis kadru</label><textarea class="textarea" name="description" rows="2">${sh.description || ''}</textarea></div>
            <div class="field"><label class="flabel">Pozycja kamery</label><select class="select" name="cameraPosition">${CAMERA_POSITIONS.map((p) => `<option ${sh.cameraPosition === p ? 'selected' : ''}>${p}</option>`).join('')}</select></div>
            <div class="field"><label class="flabel">Ruch kamery</label><select class="select" name="motion">${CAMERA_MOVES.map((p) => `<option ${sh.motion === p ? 'selected' : ''}>${p}</option>`).join('')}</select></div>
            <div class="field"><label class="flabel">Wielkość planu</label><select class="select" name="size">${SHOT_SIZES.map((p) => `<option ${sh.size === p ? 'selected' : ''}>${p}</option>`).join('')}</select></div>
            <div class="field"><label class="flabel">Obiektyw</label><select class="select" name="lens">${LENSES.map((p) => `<option ${sh.lens === p ? 'selected' : ''}>${p}</option>`).join('')}</select></div>
            <div class="field"><label class="flabel">Oświetlenie</label><select class="select" name="lighting">${LIGHTING.map((p) => `<option ${sh.lighting === p ? 'selected' : ''}>${p}</option>`).join('')}</select></div>
            <div class="field"><label class="flabel">Emocja / nastrój</label><input class="input" name="emotion" value="${esc(sh.emotion || '')}" placeholder="np. napięcie, izolacja"></div>
            <div class="field span2"><label class="flabel">Ruch postaci w kadrze</label><textarea class="textarea" name="charMovement" rows="2">${sh.charMovement || ''}</textarea></div>
            <div class="field span2"><label class="flabel">Dialog / kwestia w ujęciu</label><textarea class="textarea" name="dialogue" rows="2">${sh.dialogue || ''}</textarea></div>
            <div class="field"><label class="flabel">Status</label><select class="select" name="status">${Object.keys(STATUS_META).map((st) => `<option value="${st}" ${sh.status === st ? 'selected' : ''}>${STATUS_META[st].pl}</option>`).join('')}</select></div>
            <div class="field"><label class="flabel">Dźwięk w ujęciu</label><input class="input" name="audio" value="${esc(sh.audio || '')}"></div>
            <div class="field span2"><label class="flabel">Prompt do generatora obrazu / wideo</label><textarea class="textarea textarea--mono" name="prompt" rows="3" placeholder="${esc(autoPrompt(sh))}">${esc(sh.prompt || '')}</textarea></div>
          </div>
        </div>
      </div>
    `;
    const m = openModal({
      title: `Ujęcie ${sh.number}`,
      subtitle: scene ? `${scene.title} · ${esc(sh.cameraPosition || '')}` : '',
      size: 'xl',
      body,
      actions: [
        { label: 'Usuń', variant: 'ghost', icon: 'trash', onClick: (h) => {
          proj.shots = proj.shots.filter((x) => x.id !== sh.id);
          shotReindex();
          touch('shots');
          h.close();
          renderBoard();
        } },
        { label: 'Anuluj', onClick: (h) => h.close() },
        { label: 'Zapisz ujęcie', variant: 'primary', icon: 'check', onClick: (h) => {
          const v = readForm(body);
          Object.assign(sh, {
            number: Number(v.number) || sh.number,
            duration: Number(v.duration) || 0,
            title: v.title, description: v.description,
            cameraPosition: v.cameraPosition, motion: v.motion, size: v.size, lens: v.lens,
            lighting: v.lighting, emotion: v.emotion, charMovement: v.charMovement,
            dialogue: v.dialogue, status: v.status, audio: v.audio, prompt: v.prompt,
          });
          touch('shots');
          logActivity({ kind: 'shot', icon: 'storyboard', text: `Zaktualizowano ujęcie ${sh.number}` });
          h.close();
          renderBoard();
          toast('Ujęcie zapisane.', { kind: 'ok', timeout: 1500 });
        } },
      ],
    });
    $('[data-upload]', body)?.addEventListener('click', async () => {
      const { pickFiles, readFileAsDataURL } = await import('../core/ui.js');
      const files = await pickFiles({ accept: 'image/*' });
      if (!files?.length) return;
      if (files[0].size > 4 * 1024 * 1024) { toast('Maksymalny rozmiar pliku: 4 MB.', { kind: 'error' }); return; }
      sh.image = await readFileAsDataURL(files[0]);
      touch('shots');
      m.close();
      renderBoard();
      toast('Kadr wgrany.', { kind: 'ok' });
    });
    $('[data-lib]', body)?.addEventListener('click', () => {
      const imgs = proj.assets.filter((a) => a.kind === 'image');
      const picker = openModal({
        title: 'Wybierz kadr',
        size: 'lg',
        body: `<div class="refgallery">${imgs.slice(0, 120).map((a) => `<figure class="refitem" data-choose="${a.id}"><img src="${a.src}" alt="" loading="lazy"><figcaption>${esc(a.name)}</figcaption></figure>`).join('')}</div>`,
        actions: [{ label: 'Anuluj', onClick: (h) => h.close() }],
      });
      $$('[data-choose]', picker.body).forEach((el) => el.addEventListener('click', () => {
        const a = proj.assets.find((x) => x.id === el.dataset.choose);
        if (!a) return;
        sh.image = a.src;
        sh.imageAssetId = a.id;
        touch('shots');
        picker.close();
        m.close();
        renderBoard();
        toast('Kadr ustawiony.', { kind: 'ok' });
      }));
    });
    $('[data-clear]', body)?.addEventListener('click', () => {
      sh.image = null;
      touch('shots');
      m.close();
      renderBoard();
    });
    $('[data-bigframe]', body)?.addEventListener('click', () => {
      if (sh.image) previewMedia({ src: sh.image, title: `${sh.number}. ${sh.title}` });
    });
  }

  async function pickShotImage(sh) {
    const imgs = proj.assets.filter((a) => a.kind === 'image');
    const picker = openModal({
      title: 'Wybierz kadr',
      size: 'lg',
      body: `<div class="refgallery">${imgs.slice(0, 120).map((a) => `<figure class="refitem" data-choose="${a.id}"><img src="${a.src}" alt="" loading="lazy"><figcaption>${esc(a.name)}</figcaption></figure>`).join('')}</div>`,
      actions: [{ label: 'Anuluj', onClick: (h) => h.close() }],
    });
    $$('[data-choose]', picker.body).forEach((el) => el.addEventListener('click', () => {
      const a = proj.assets.find((x) => x.id === el.dataset.choose);
      sh.image = a.src;
      touch('shots');
      picker.close();
      renderBoard();
    }));
  }
  async function uploadShotImage(sh) {
    const { pickFiles, readFileAsDataURL } = await import('../core/ui.js');
    const files = await pickFiles({ accept: 'image/*' });
    if (!files?.length) return;
    if (files[0].size > 4 * 1024 * 1024) { toast('Maksymalny rozmiar pliku: 4 MB.', { kind: 'error' }); return; }
    sh.image = await readFileAsDataURL(files[0]);
    touch('shots');
    renderBoard();
    toast('Kadr wgrany.', { kind: 'ok' });
  }

  /* --------------------------------------------------------- new shot flow -- */
  function newShotFlow(sceneIdArg) {
    const target = proj.scenes.find((s) => s.id === sceneIdArg) || scene;
    if (!target) { toast('Najpierw dodaj scenę.', { kind: 'error' }); return; }
    const count = proj.shots.filter((x) => x.sceneId === target.id).length + 1;
    const body = document.createElement('div');
    body.innerHTML = html`
      <div class="fieldgrid">
        <div class="field"><label class="flabel">Numer</label><input class="input" name="number" type="number" value="${count}" min="1">
        </div>
        <div class="field"><label class="flabel">Czas (s)</label><input class="input" name="duration" type="number" value="4" min="0" step="0.5"></div>
        <div class="field span2"><label class="flabel">Tytuł ujęcia</label><input class="input" name="title" placeholder="np. Zbliżenie na dłoń z biletem" autofocus></div>
        <div class="field span2"><label class="flabel">Opis kadru</label><textarea class="textarea" name="description" rows="2" placeholder="Co dokładnie widzimy w kadrze"></textarea></div>
        <div class="field"><label class="flabel">Pozycja kamery</label><select class="select" name="cameraPosition">${CAMERA_POSITIONS.map((p) => `<option>${p}</option>`).join('')}</select></div>
        <div class="field"><label class="flabel">Ruch kamery</label><select class="select" name="motion">${CAMERA_MOVES.map((p) => `<option>${p}</option>`).join('')}</select></div>
        <div class="field"><label class="flabel">Wielkość planu</label><select class="select" name="size">${SHOT_SIZES.map((p) => `<option>${p}</option>`).join('')}</select></div>
        <div class="field"><label class="flabel">Obiektyw</label><select class="select" name="lens">${LENSES.map((p) => `<option>${p}</option>`).join('')}</select></div>
        <div class="field span2"><label class="flabel">Kadr (opcjonalnie)</label>
          <select class="select" name="imageAssetId"><option value="">— brak kadru —</option>${proj.assets.filter((a) => a.kind === 'image').slice(0, 200).map((a) => `<option value="${a.id}">${esc(a.name)}</option>`).join('')}</select>
        </div>
      </div>
    `;
    const m = openModal({
      title: `Nowe ujęcie — scena ${target.number}`,
      body,
      size: 'lg',
      actions: [
        { label: 'Anuluj', onClick: (h) => h.close() },
        { label: 'Utwórz ujęcie', variant: 'primary', icon: 'plus', onClick: (h) => {
          const v = readForm(body);
          const asset = proj.assets.find((a) => a.id === v.imageAssetId);
          const sh = {
            id: uid('shot'), sceneId: target.id, number: Number(v.number) || count,
            title: v.title || 'Ujęcie', description: v.description,
            cameraPosition: v.cameraPosition, motion: v.motion, size: v.size, lens: v.lens,
            lighting: LIGHTING[0], emotion: '', charMovement: '', dialogue: '', audio: '',
            duration: Number(v.duration) || 4, status: 'idea', image: asset?.src || null,
            imageAssetId: asset?.id || null, prompt: '', characterIds: [], createdAt: new Date().toISOString(),
          };
          proj.shots.push(sh);
          target.shotIds = proj.shots.filter((x) => x.sceneId === target.id).map((x) => x.id);
          touch('shots');
          logActivity({ kind: 'shot', icon: 'storyboard', text: `Dodano ujęcie ${sh.number} w scenie ${target.number}` });
          h.close();
          go('storyboard', target.id);
          toast('Ujęcie dodane.', { kind: 'ok' });
        } },
      ],
    });
  }

  function quickPlan() {
    if (!scene) return;
    const existing = proj.shots.filter((x) => x.sceneId === scene.id).length;
    const plan = [
      { size: SHOT_SIZES[0], pos: 'Z góry (plan ogólny)', motion: 'statyczne', title: 'Plan ogólny lokacji', dur: 6 },
      { size: SHOT_SIZES[1], pos: 'Plan pełny', motion: 'dolly in', title: 'Wejście postaci', dur: 5 },
      { size: SHOT_SIZES[2], pos: 'Plan średni', motion: 'tracking', title: 'Postać w ruchu', dur: 5 },
      { size: SHOT_SIZES[3], pos: 'Zbliżenie', motion: 'statyczne', title: 'Twarz — reakcja', dur: 4 },
      { size: SHOT_SIZES[4], pos: 'Detal (makro)', motion: 'statyczne', title: 'Detal — rekwizyt', dur: 3 },
      { size: SHOT_SIZES[1], pos: 'Ujęcie przez ramię (OTS)', motion: 'handheld', title: 'Over the shoulder', dur: 4 },
      { size: SHOT_SIZES[0], pos: 'Ptasia perspektywa', motion: 'crane up', title: 'Odjazd / zamknięcie', dur: 6 },
    ];
    plan.forEach((p, i) => {
      proj.shots.push({
        id: uid('shot'), sceneId: scene.id, number: existing + i + 1,
        title: p.title, description: `${scene.title} — ${p.pos.toLowerCase()}, ${scene.timeOfDay.toLowerCase()}, ${scene.locationName}.`,
        cameraPosition: p.pos, motion: p.motion, size: p.size, lens: '35mm',
        lighting: 'kontrastowe', emotion: (scene.emotions || [])[0] || '', charMovement: '',
        dialogue: '', audio: '', duration: p.dur, status: 'idea', image: null, prompt: '', characterIds: [...(scene.characterIds || [])].slice(0, 2),
        createdAt: new Date().toISOString(),
      });
    });
    scene.shotIds = proj.shots.filter((x) => x.sceneId === scene.id).map((x) => x.id);
    touch('shots');
    logActivity({ kind: 'shot', icon: 'sparkles', text: `Wygenerowano plan 7 ujęć dla sceny ${scene.number}` });
    renderBoard();
    toast('Dodano 7 ujęć szkieletowych.', { kind: 'ok' });
  }

  /* ------------------------------------------------------------- exports --- */
  $('[data-b="new"]', root).addEventListener('click', () => newShotFlow(scene?.id));
  $('[data-b="prompts"]', root).addEventListener('click', () => {
    showPrompts = !showPrompts;
    $$('[data-b="prompts"]', root).forEach((b) => b.setAttribute('aria-pressed', String(showPrompts)));
    renderBoard();
  });
  $('[data-b="export"]', root).addEventListener('click', (e) => {
    contextMenu([
      { label: 'Lista ujęć (CSV)', icon: 'download', onClick: () => { exportCSV(shotListRows(proj), `${safeName(proj.title)}-ujecia.csv`); toast('CSV zapisany.', { kind: 'ok' }); } },
      { label: 'Storyboard do druku (PDF z kadrami)', icon: 'print', onClick: () => printStoryboard() },
      { label: 'Plansza referencyjna (PDF)', icon: 'download', onClick: () => printContactSheet() },
      { label: 'Wszystkie prompty (TXT)', icon: 'copy', onClick: () => {
        const txt = proj.shots.sort((a, b) => a.number - b.number).map((sh) => {
          const sc = proj.scenes.find((s) => s.id === sh.sceneId);
          return `SCENA ${sc?.number || '?'} — UJĘCIE ${sh.number} (${sh.title})\n${sh.prompt || autoPrompt(sh)}\n`;
        }).join('\n');
        import('../export/exporters.js').then(({ download }) => { download(`${safeName(proj.title)}-prompty-ujec.txt`, txt, 'text/plain;charset=utf-8'); toast('Prompty zapisane.', { kind: 'ok' }); });
      } },
    ], { anchor: e.currentTarget, align: 'end' });
  });

  function printStoryboard() {
    const shots = proj.shots.filter((x) => !scene || x.sceneId === scene.id).sort((a, b) => a.number - b.number);
    const w = window.open('', '_blank');
    if (!w) { toast('Przeglądarka zablokowała nowe okno.', { kind: 'error' }); return; }
    w.document.write(`<!doctype html><html lang="pl"><head><meta charset="utf-8"><title>Storyboard</title>
      <style>
        @page{size:A4 landscape;margin:12mm}
        body{font-family:system-ui,sans-serif;color:#111;margin:0}
        h1{font-size:16px;margin:0 0 2px} .meta{font-size:10px;color:#666;margin-bottom:12px}
        .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:9px}
        .c{border:1px solid #ddd;border-radius:5px;overflow:hidden;break-inside:avoid}
        .c img{width:100%;aspect-ratio:16/9;object-fit:cover;display:block;background:#eee}
        .c .ph{width:100%;aspect-ratio:16/9;background:#f2f2f2;display:grid;place-items:center;color:#bbb;font-size:10px}
        .c .b{padding:5px 7px;font-size:9px;line-height:1.35}
        .c b{font-size:10px} .n{display:inline-block;background:#111;color:#fff;padding:0 4px;border-radius:2px;font-size:8px;margin-right:3px}
      </style></head><body>
      <h1>${esc(proj.title)} — Storyboard</h1>
      <div class="meta">${scene ? `Scena ${scene.number} · ${esc(scene.title)}` : 'Wszystkie sceny'} · ${shots.length} ujęć · ${new Date().toLocaleDateString('pl-PL')}</div>
      <div class="grid">${shots.map((sh) => `<div class="c">${sh.image ? `<img src="${sh.image}">` : '<div class="ph">brak kadru</div>'}<div class="b"><b><span class="n">${sh.number}</span>${esc(sh.title || '')}</b><br>${esc(sh.cameraPosition || '')} · ${sh.lens || ''} · ${sh.motion || ''}<br>${esc(sh.description || '')}<br><i>${esc(sh.emotion || '')} · ${sh.duration || 0}s</i></div></div>`).join('')}</div>
      </body></html>`);
    w.document.close();
    setTimeout(() => { try { w.print(); } catch (e) {} }, 500);
  }

  function printContactSheet() {
    const imgs = proj.assets.filter((a) => a.kind === 'image' && (a.sceneIds || []).length);
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Contact sheet</title>
      <style>@page{size:A4 portrait;margin:10mm}body{font-family:system-ui;margin:0}h1{font-size:14px}.g{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.g img{width:100%;aspect-ratio:16/9;object-fit:cover;border:1px solid #ddd}</style></head>
      <body><h1>${esc(proj.title)} — plansza referencyjna</h1><div class="g">${imgs.map((a) => `<img src="${a.src}" title="${esc(a.name)}">`).join('')}</div></body></html>`);
    w.document.close();
    setTimeout(() => { try { w.print(); } catch (e) {} }, 600);
  }

  ctx.setSubbar(html`
    <a class="btn btn--sm btn--quiet" href="#/scenes">${icon('scenes')} Sceny</a>
    <div class="divider--v"></div>
    <span class="badge">${proj.shots.length} ujęć w projekcie</span>
    ${scene ? html`<span class="badge">${scene.title}</span>` : ''}
    <div class="subbar__spacer"></div>
    <a class="btn btn--sm btn--quiet" href="#/prompts">${icon('sparkles')} Prompty AI</a>
    <a class="btn btn--sm btn--quiet" href="#/timeline">${icon('timeline')} Montaż</a>
  `);

  renderBoard();
}
