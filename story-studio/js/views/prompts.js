/* ==========================================================================
   STORY STUDIO — AI Prompts
   Manage prompt templates for image / animation / video / voice / dialogue /
   music / SFX. Auto-build a prompt from real scene data (character look,
   references, location, time of day, emotion, action, camera move, style,
   shot continuity). No live AI: prompts are copy-ready and the integration
   architecture (provider, model, endpoint) is prepared for a future API key.
   ========================================================================== */
import { $, $$, esc, html, icon, uid, fmtRelative, debounce, matches, plural, copyText, download } from '../core/utils.js';
import { current, touch, logActivity } from '../core/store.js';
import {
  toast, confirmDialog, openModal, contextMenu, readForm, STATUS_META, openInspector,
} from '../core/ui.js';
import { go } from '../core/nav.js';
import { exportCSV, safeName, promptRows } from '../export/exporters.js';

const KINDS = {
  image: { label: 'Obraz', icon: 'image', color: 'image' },
  animation: { label: 'Animacja', icon: 'film', color: 'animation' },
  video: { label: 'Wideo', icon: 'video', color: 'video' },
  voice: { label: 'Głos', icon: 'mic', color: 'voice' },
  dialogue: { label: 'Dialog / lektor', icon: 'comment', color: 'dialogue' },
  music: { label: 'Muzyka', icon: 'music', color: 'music' },
  sfx: { label: 'SFX', icon: 'bell', color: 'sfx' },
};

const STYLE_PRESETS = [
  { id: 'cinematic-warsaw', label: 'Kinowy Warsaw noir', text: 'cool cinematic realism, night Warsaw, sodium street lamps, 35mm film grain, high dynamic range, muted teal and amber palette, shallow depth of field' },
  { id: 'documentary', label: 'Dokument / reportaż', text: 'documentary realism, natural light, handheld framing, desaturated colors, 16mm grain, honest and raw' },
  { id: 'painterly', label: 'Malarski koncept', text: 'painterly concept art, brush texture, dramatic rim light, atmospheric haze, rich shadow detail' },
  { id: 'graphic', label: 'Grafika / plakat', text: 'bold graphic composition, high contrast, screen-print texture, limited palette, poster-ready negative space' },
  { id: 'anime', label: 'Anime / ilustracja', text: 'anime-inspired illustration, clean line art, cinematic lighting, detailed background, expressive faces' },
];

let kindFilter = 'all';
let sceneFilter = 'all';
let query = '';

export function render(root, ctx) {
  const proj = current();
  root.dataset.mode = 'scroll';
  root.innerHTML = html`
    <div class="page page--wide">
      <div class="pagehead">
        <div>
          <div class="pagehead__eyebrow"><span class="eyebrow">PROMPTY AI</span><span class="badge">${proj.prompts.length} promptów</span><span class="badge badge--warn">${icon('info')} brak klucza API — tylko kopiowanie</span></div>
          <h1>Prompty AI</h1>
          <p class="pagehead__sub">Zbuduj gotowy prompt z danych sceny, postaci i ujęcia. Skopiuj do dowolnego generatora — integracja API jest przygotowana, ale nieaktywna.</p>
        </div>
        <div class="pagehead__actions">
          <button class="btn btn--ghost" type="button" data-p="export">${icon('download')}<span>Eksport</span></button>
          <button class="btn btn--ghost" type="button" data-p="integration">${icon('link')}<span>Integracja API</span></button>
          <button class="btn btn--ghost" type="button" data-p="builder">${icon('sparkles')}<span>Auto-builder</span></button>
          <button class="btn btn--primary" type="button" data-p="new">${icon('plus')}<span>Nowy prompt</span></button>
        </div>
      </div>

      <div class="integrationbar">
        <div class="integrationbar__icon">${icon('info')}</div>
        <div class="integrationbar__text">
          <strong>Architektura gotowa, AI nieaktywne</strong>
          <span>Prompty są generowane lokalnie z danych projektu. Podłącz dostawcę (OpenAI, Replicate, ElevenLabs…) w Ustawieniach → Integracje API, kiedy będzie dostępny klucz.</span>
        </div>
        <div class="subbar__spacer" style="flex:1"></div>
        <button class="btn btn--sm btn--ghost" type="button" data-p="integration">Zobacz konfigurację</button>
      </div>

      <div class="filterbar">
        <div class="searchbox" style="flex:1 1 220px;max-width:300px">${icon('search')}<input type="search" placeholder="Szukaj promptów…" value="${esc(query)}" data-p="q" aria-label="Szukaj promptów" /></div>
        <div class="seg seg--wrap" role="group" aria-label="Typ promptu">
          <button type="button" data-kind="all" aria-pressed="${kindFilter === 'all'}">Wszystko</button>
          ${Object.entries(KINDS).map(([k, v]) => `<button type="button" data-kind="${k}" aria-pressed="${kindFilter === k}" title="${v.label}">${icon(v.icon)}<span>${v.label}</span></button>`).join('')}
        </div>
        <select class="select input--sm" data-p="scene" aria-label="Scena">
          <option value="all">Wszystkie sceny</option>
          ${proj.scenes.map((s) => `<option value="${s.id}" ${sceneFilter === s.id ? 'selected' : ''}>#${s.number} ${esc(s.title)}</option>`).join('')}
        </select>
      </div>
      <div data-p="content"></div>
    </div>
  `;

  const content = $('[data-p="content"]', root);

  function filtered() {
    let list = [...proj.prompts];
    if (kindFilter !== 'all') list = list.filter((p) => p.kind === kindFilter);
    if (sceneFilter !== 'all') list = list.filter((p) => p.sceneId === sceneFilter);
    if (query) list = list.filter((p) => matches([p.title, p.text, p.negative, (p.tags || []).join(' ')].join(' '), query));
    list.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
    return list;
  }

  function renderContent() {
    const list = filtered();
    if (!list.length) {
      content.innerHTML = `<div class="empty"><div class="empty__icon">${icon('sparkles')}</div><h3>Brak promptów</h3><p>Użyj auto-buildera, aby zbudować prompt z istniejącej sceny i postaci.</p><div class="empty__actions"><button class="btn btn--primary" type="button" data-p="builder">${icon('sparkles')} Auto-builder</button><button class="btn" type="button" data-p="new">${icon('plus')} Nowy prompt</button></div></div>`;
      $$('[data-p="builder"]', content).forEach((b) => b.addEventListener('click', builderFlow));
      $$('[data-p="new"]', content).forEach((b) => b.addEventListener('click', () => newPromptFlow()));
      return;
    }
    content.innerHTML = `<div class="prompt-grid">${list.map((p) => promptCard(p)).join('')}</div>`;
    wireCards();
  }

  function promptCard(p) {
    const scene = proj.scenes.find((s) => s.id === p.sceneId);
    const shot = proj.shots.find((s) => s.id === p.shotId);
    return html`
      <article class="promptcard promptcard--${p.kind}" data-prompt="${p.id}">
        <div class="promptcard__head">
          <span class="promptcard__kind">${icon(KINDS[p.kind]?.icon || 'sparkles')} ${KINDS[p.kind]?.label || p.kind}</span>
          <span class="subbar__spacer" style="flex:1"></span>
          ${p.linked ? html`<span class="badge badge--sm">${icon('link')} powiązany</span>` : ''}
          <button class="iconbtn iconbtn--sm" type="button" data-pmenu="${p.id}" aria-label="Więcej">${icon('more')}</button>
        </div>
        <h3 class="promptcard__title">${esc(p.title)}</h3>
        <div class="promptcard__meta">
          ${scene ? html`<button class="linkbtn" type="button" data-goscene="${scene.id}">${icon('scenes')} #${scene.number} ${esc(scene.title)}</button>` : html`<span class="faint">bez sceny</span>`}
          ${shot ? html`<span class="badge badge--sm">${icon('storyboard')} ujęcie ${shot.number}</span>` : ''}
          ${p.model ? html`<span class="badge badge--sm">${esc(p.model)}</span>` : ''}
        </div>
        <div class="promptcard__body"><pre class="promptcard__text" data-clamp>${esc(p.text)}</pre></div>
        <div class="promptcard__foot">
          <span class="tiny faint" style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${fmtRelative(p.updatedAt)}</span>
          <span class="subbar__spacer" style="flex:1;min-width:0"></span>
          <button class="btn btn--xs btn--ghost" type="button" data-preview="${p.id}">${icon('eye')} Podgląd</button>
          <button class="btn btn--xs btn--primary" type="button" data-copyp="${p.id}">${icon('copy')} Kopiuj</button>
        </div>
      </article>`;
  }

  function wireCards() {
    $$('[data-copyp]', content).forEach((b) => b.addEventListener('click', async () => {
      const p = proj.prompts.find((x) => x.id === b.dataset.copyp);
      await copyText(p.text);
      toast('Prompt skopiowany do schowka.', { kind: 'ok', timeout: 1600 });
    }));
    $$('[data-preview]', content).forEach((b) => b.addEventListener('click', () => previewPrompt(proj.prompts.find((x) => x.id === b.dataset.preview))));
    $$('[data-pmenu]', content).forEach((b) => b.addEventListener('click', () => promptMenu(proj.prompts.find((x) => x.id === b.dataset.pmenu), b)));
    $$('[data-goscene]', content).forEach((b) => b.addEventListener('click', () => go('scenes', b.dataset.goscene)));
    $$('[data-prompt]', content).forEach((el) => el.addEventListener('dblclick', () => previewPrompt(proj.prompts.find((x) => x.id === el.dataset.prompt))));
  }

  function promptMenu(p, anchor) {
    contextMenu([
      { label: 'Podgląd', icon: 'eye', onClick: () => previewPrompt(p) },
      { label: 'Kopiuj prompt', icon: 'copy', onClick: async () => { await copyText(p.text); toast('Skopiowano.', { kind: 'ok' }); } },
      { label: 'Kopiuj prompt + negative', icon: 'copy', onClick: async () => { await copyText(p.negative ? `${p.text}\n\nNEGATIVE: ${p.negative}` : p.text); toast('Skopiowano.', { kind: 'ok' }); } },
      null,
      { label: 'Edytuj', icon: 'edit', onClick: () => newPromptFlow(p) },
      { label: 'Przebuduj z danych sceny', icon: 'refresh', onClick: () => rebuildFromScene(p) },
      { label: 'Utwórz wariację', icon: 'copy', onClick: () => {
        const copy = { ...JSON.parse(JSON.stringify(p)), id: uid('prompt'), title: `${p.title} — wariacja`, updatedAt: new Date().toISOString() };
        proj.prompts.unshift(copy);
        touch('prompts');
        renderContent();
      } },
      { label: 'Dodaj do ulubionych', icon: 'star', onClick: () => { p.fav = !p.fav; touch('prompts'); renderContent(); } },
      null,
      { label: 'Usuń prompt', icon: 'trash', danger: true, onClick: async () => {
        const ok = await confirmDialog({ title: 'Usunąć prompt?', message: p.title, confirmLabel: 'Usuń', danger: true });
        if (!ok) return;
        proj.prompts = proj.prompts.filter((x) => x.id !== p.id);
        touch('prompts');
        renderContent();
      } },
    ], { anchor, align: 'end' });
  }

  function previewPrompt(p) {
    if (!p) return;
    const body = document.createElement('div');
    body.innerHTML = html`
      <div class="stack stack--sm">
        <div class="codeblock codeblock--lg" data-fulltext>${esc(p.text)}</div>
        ${p.negative ? html`<div><div class="flabel">Negative prompt</div><div class="codeblock">${esc(p.negative)}</div></div>` : ''}
        <div class="fieldgrid">
          <div class="field"><label class="flabel">Model docelowy</label><input class="input" data-mfield="model" value="${esc(p.model || '')}" placeholder="np. Midjourney v6 / Sora / ElevenLabs"></div>
          <div class="field"><label class="flabel">Parametry</label><input class="input" data-mfield="params" value="${esc(p.params || '')}" placeholder="--ar 16:9 --style raw"></div>
        </div>
        <div class="row">
          <button class="btn btn--sm btn--primary" type="button" data-cp>${icon('copy')} Kopiuj prompt</button>
          <button class="btn btn--sm" type="button" data-cpneg>${icon('copy')} Kopiuj z negative</button>
          <button class="btn btn--sm" type="button" data-cpfull>${icon('copy')} Kopiuj wszystko z parametrami</button>
        </div>
      </div>
    `;
    const m = openModal({
      title: p.title,
      subtitle: `${KINDS[p.kind]?.label} · ${p.linked ? 'z danych projektu' : 'ręczny'}`,
      size: 'lg',
      body,
      actions: [
        { label: 'Zamknij', onClick: (h) => h.close() },
        { label: 'Zapisz zmiany', variant: 'primary', onClick: (h) => {
          p.model = $('[data-mfield="model"]', body).value;
          p.params = $('[data-mfield="params"]', body).value;
          touch('prompts');
          h.close();
          renderContent();
          toast('Prompt zapisany.', { kind: 'ok' });
        } },
      ],
    });
    $('[data-cp]', body).addEventListener('click', async () => { await copyText(p.text); toast('Skopiowano.', { kind: 'ok' }); });
    $('[data-cpneg]', body).addEventListener('click', async () => { await copyText(p.negative ? `${p.text}\n\nNEGATIVE: ${p.negative}` : p.text); toast('Skopiowano.', { kind: 'ok' }); });
    $('[data-cpfull]', body).addEventListener('click', async () => {
      await copyText([p.text, p.negative ? `NEGATIVE: ${p.negative}` : '', p.params].filter(Boolean).join('\n\n'));
      toast('Skopiowano pełny prompt.', { kind: 'ok' });
    });
  }

  function rebuildFromScene(p) {
    const scene = proj.scenes.find((s) => s.id === p.sceneId);
    if (!scene) { toast('Ten prompt nie ma przypisanej sceny.', { kind: 'error' }); return; }
    const built = buildPromptFromScene(scene, p.kind, proj, p.shotId);
    p.text = built.text;
    p.linked = true;
    p.updatedAt = new Date().toISOString();
    touch('prompts');
    renderContent();
    toast('Prompt przebudowany z aktualnych danych sceny.', { kind: 'ok' });
  }

  /* ------------------------------------------------------- prompt builder -- */
  function buildPromptFromScene(scene, kind, proj, shotId = null) {
    const chars = (scene.characterIds || []).map((id) => proj.characters.find((c) => c.id === id)).filter(Boolean);
    const shot = shotId ? proj.shots.find((s) => s.id === shotId) : null;
    const stylePreset = STYLE_PRESETS.find((s) => s.id === proj.settings.stylePreset) || STYLE_PRESETS[0];
    const visualStyle = proj.settings.visualStyle || stylePreset.text;
    const charDesc = chars.map((c) => {
      const bits = [c.name, c.age && `${c.age}`, c.appearance, c.costumeDetail || c.costume, c.distinctive].filter(Boolean).join(', ');
      return c.lookPrompt ? `${c.lookPrompt} (${c.name})` : `${bits} (${c.name})`;
    }).join('; ');
    const refs = chars.flatMap((c) => (c.refs || []).filter((r) => r.kind === 'face' || r.kind === 'full').map((r) => r.name)).filter(Boolean);
    const timeLabel = { DZIEŃ: 'daytime', NOC: 'night', 'ŚWIT': 'dawn', PORANEK: 'morning', WIECZÓR: 'evening', ZMIERZCH: 'dusk', 'ZMierzch': 'dusk' }[scene.timeOfDay] || scene.timeOfDay;
    const loc = `${scene.locationName}${scene.interior === 'INT' ? ' (interior)' : scene.interior === 'EXT' ? ' (exterior)' : ''}`;
    const emotion = (scene.emotions || []).join(', ') || 'tension, quiet determination';
    const action = scene.description || scene.logline || '';

    const base = [];
    if (kind === 'image') {
      base.push(`Cinematic film still — ${shot ? shot.title : scene.title}.`);
      if (action) base.push(`Action: ${action}`);
      base.push(`Location: ${loc}, Warsaw, ${scene.timeOfDay}.`);
      if (charDesc) base.push(`Characters: ${charDesc}.`);
      base.push(`Emotion: ${emotion}.`);
      base.push(shot ? `Camera: ${shot.cameraPosition || 'medium shot'}, ${shot.lens || '35mm'} lens, ${shot.motion || 'static'}, ${shot.lighting || 'cinematic lighting'}.` : `Camera: ${scene.interior === 'INT' ? 'interior' : 'exterior'} medium shot, 35mm, natural cinematic lighting.`);
      if (refs.length) base.push(`Identity consistent with references: ${refs.join(', ')}.`);
      base.push(`Visual style: ${visualStyle}.`);
      base.push('Aspect ratio 16:9, photorealistic, no text, no watermark.');
    } else if (kind === 'animation') {
      base.push(`Animated sequence, ${cardDuration(shot || scene)} seconds — ${shot ? shot.title : scene.title}.`);
      base.push(`Start frame: ${loc}, ${timeLabel}.`);
      if (charDesc) base.push(`Characters: ${charDesc}.`);
      base.push(`Character movement: ${shot?.charMovement || scene.movements || 'subtle, natural movement'}.`);
      base.push(`Camera movement: ${shot?.motion || 'slow dolly in'} (${shot?.cameraPosition || 'medium'}, ${shot?.lens || '35mm'}).`);
      base.push(`Mood: ${emotion}.`);
      base.push(`Animation style: ${visualStyle}, consistent with reference frames.`);
      base.push('Smooth 24fps motion, stable identity, no morphing, no text.');
    } else if (kind === 'video') {
      base.push(`Video shot — ${shot ? shot.title : scene.title}, ${loc}, ${timeLabel}.`);
      if (action) base.push(`Action: ${action}`);
      base.push(`Camera: ${shot?.cameraPosition || 'medium'} / ${shot?.motion || 'static'}, lens ${shot?.lens || '35mm'}.`);
      if (charDesc) base.push(`Characters: ${charDesc}.`);
      base.push(`Lighting: ${shot?.lighting || 'cinematic, practical sources in frame'}.`);
      base.push(`Style: ${visualStyle}.`);
      base.push('Duration 5–8s, 16:9, 24fps, cinematic color grade, no text overlays.');
    } else if (kind === 'voice') {
      base.push(`Voice generation for ${chars[0]?.name || 'character'}.`);
      if (chars[0]?.speech) base.push(`Speech pattern: ${chars[0].speech}.`);
      base.push(`Voice character: ${chars[0]?.voice || 'low, warm, slightly rough'}.`);
      base.push(`Language: Polish (pl-PL).`);
      base.push(`Emotion: ${emotion}.`);
      base.push('Deliver natural pacing, subtle breaths, no exaggerated acting.');
    } else if (kind === 'dialogue') {
      const lines = proj.audio.tracks.filter((t) => t.sceneId === scene.id && t.cat === 'dialogue');
      base.push(`Dialogue recording direction — scene ${scene.number}: ${scene.title}.`);
      for (const l of lines.slice(0, 8)) base.push(`${l.speaker}: "${l.line}"`);
      if (!lines.length && action) base.push(action);
      base.push(`Emotional arc: ${emotion}.`);
      base.push('Voice direction: intimate, grounded, film dialogue. Keep pauses natural.');
    } else if (kind === 'music') {
      base.push(`Music cue for scene ${scene.number} — ${scene.title}.`);
      base.push(`Mood: ${emotion}.`);
      base.push(`Setting: ${loc}, ${timeLabel}.`);
      base.push(`Reference direction: ${scene.music || 'minimal synth pulse, low strings, restrained percussion'}.`);
      base.push('Instrumental, no vocals, cinematic mix, tempo 60–80 BPM, loopable.');
    } else if (kind === 'sfx') {
      base.push(`Sound design for scene ${scene.number} — ${scene.title}.`);
      base.push(`Location ambience: ${loc}, ${timeLabel}, Warsaw.`);
      base.push(`Required effects: ${scene.sfx || 'footsteps, distant traffic, tram bell, building hum'}.`);
      base.push(`Action cues: ${action.slice(0, 160) || 'none'}.`);
      base.push('Format: 48kHz stereo, natural perspective, no music.');
    }
    const negative = kind === 'image' || kind === 'video' || kind === 'animation'
      ? 'cartoon, oversaturated, extra fingers, distorted face, inconsistent clothing, text, watermark, logo, low resolution, plastic skin'
      : 'robotic monotone, clipping, background noise, music, distorted timbre';
    return { text: base.filter(Boolean).join('\n'), negative };
  }

  function cardDuration(o) {
    return Math.max(2, Math.round((o.duration || 4)));
  }

  function builderFlow(prefill = {}) {
    const body = document.createElement('div');
    body.innerHTML = html`
      <div class="builder">
        <div class="builder__step">
          <div class="builder__label"><b>1</b> Co budujemy?</div>
          <div class="seg seg--wrap" data-builder-kind>
            ${Object.entries(KINDS).map(([k, v], i) => `<button type="button" data-bk="${k}" aria-pressed="${i === 0}">${icon(v.icon)} ${v.label}</button>`).join('')}
          </div>
        </div>
        <div class="builder__step">
          <div class="builder__label"><b>2</b> Ze sceny</div>
          <select class="select" data-bscene>
            ${proj.scenes.sort((a, b) => a.number - b.number).map((s) => `<option value="${s.id}" ${prefill.sceneId === s.id ? 'selected' : ''}>#${s.number} — ${esc(s.title)} (${esc(s.locationName)})</option>`).join('')}
          </select>
          <select class="select mt-sm" data-bshot>
            <option value="">— cała scena —</option>
            ${proj.shots.map((sh) => {
              const sc = proj.scenes.find((s) => s.id === sh.sceneId);
              return `<option value="${sh.id}">Scena ${sc?.number} · ujęcie ${sh.number}: ${esc(sh.title)}</option>`;
            }).join('')}
          </select>
        </div>
        <div class="builder__step">
          <div class="builder__label"><b>3</b> Styl</div>
          <select class="select" data-bstyle>
            ${STYLE_PRESETS.map((s) => `<option value="${s.id}" ${(proj.settings.stylePreset || 'cinematic-warsaw') === s.id ? 'selected' : ''}>${s.label}</option>`).join('')}
            <option value="custom">Własny opis stylu…</option>
          </select>
          <input class="input mt-sm" data-bcustom placeholder="np. chłodny minimalizm, światło fluorescencyjne, deszcz" hidden>
        </div>
        <div class="builder__step">
          <div class="builder__label"><b>4</b> Podgląd <span class="badge badge--sm" data-bcount>0</span></div>
          <div class="codeblock codeblock--lg" data-bout style="max-height:280px;overflow:auto"></div>
          <p class="tiny faint mt-sm">Prompt powstaje z opisu sceny, wyglądu postaci, referencji, lokacji, pory dnia, emocji, ruchu kamery i stylu projektu. To dane z Twojego projektu — model AI wymyśli tylko obraz.</p>
        </div>
      </div>
    `;
    let kind = prefill.kind || 'image';
    const sceneSel = $('[data-bscene]', body);
    const shotSel = $('[data-bshot]', body);
    const styleSel = $('[data-bstyle]', body);
    const customIn = $('[data-bcustom]', body);
    const out = $('[data-bout]', body);
    const countEl = $('[data-bcount]', body);

    function refreshShots() {
      const sid = sceneSel.value;
      shotSel.innerHTML = `<option value="">— cała scena —</option>` + proj.shots.filter((sh) => sh.sceneId === sid).sort((a, b) => a.number - b.number)
        .map((sh) => `<option value="${sh.id}">Ujęcie ${sh.number}: ${esc(sh.title)}</option>`).join('');
    }
    function currentStyleId() {
      return styleSel.value;
    }
    function preview() {
      const scene = proj.scenes.find((s) => s.id === sceneSel.value);
      if (!scene) { out.textContent = 'Brak scen — dodaj scenę.'; return; }
      const tmpProj = { ...proj, settings: { ...proj.settings, visualStyle: styleSel.value === 'custom' ? (customIn.value || proj.settings.visualStyle) : STYLE_PRESETS.find((s) => s.id === styleSel.value)?.text } };
      const built = buildPromptFromScene(scene, kind, tmpProj, shotSel.value || null);
      out.textContent = built.text;
      countEl.textContent = `${built.text.length} znaków`;
      out.dataset.negative = built.negative;
    }
    $$('[data-bk]', body).forEach((b) => b.addEventListener('click', () => {
      kind = b.dataset.bk;
      $$('[data-bk]', body).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      preview();
    }));
    sceneSel.addEventListener('change', () => { refreshShots(); preview(); });
    shotSel.addEventListener('change', () => {
      // jump to that shot's scene
      if (shotSel.value) {
        const sh = proj.shots.find((s) => s.id === shotSel.value);
        if (sh && sh.sceneId !== sceneSel.value) {
          sceneSel.value = sh.sceneId;
          refreshShots();
          shotSel.value = sh.id;
        }
      }
      preview();
    });
    styleSel.addEventListener('change', () => {
      customIn.hidden = styleSel.value !== 'custom';
      preview();
    });
    customIn.addEventListener('input', debounce(preview, 200));
    refreshShots();
    preview();

    const m = openModal({
      title: 'Auto-builder promptu',
      subtitle: 'Prompt z danych Twojego projektu — bez wywołań API.',
      size: 'lg',
      body,
      actions: [
        { label: 'Zamknij', onClick: (h) => h.close() },
        { label: 'Kopiuj', icon: 'copy', onClick: async () => { await copyText(out.textContent); toast('Prompt skopiowany.', { kind: 'ok' }); } },
        { label: 'Zapisz prompt w projekcie', variant: 'primary', icon: 'save', onClick: (h) => {
          const scene = proj.scenes.find((s) => s.id === sceneSel.value);
          const shot = shotSel.value ? proj.shots.find((s) => s.id === shotSel.value) : null;
          const built = buildPromptFromScene(scene, kind, { ...proj, settings: { ...proj.settings, visualStyle: styleSel.value === 'custom' ? customIn.value : STYLE_PRESETS.find((s) => s.id === styleSel.value)?.text } }, shot?.id || null);
          proj.prompts.unshift({
            id: uid('prompt'), kind, title: `${KINDS[kind].label} — scena ${scene.number}${shot ? ` / ujęcie ${shot.number}` : ''}${styleSel.value !== 'custom' ? ` (${STYLE_PRESETS.find((s) => s.id === styleSel.value)?.label})` : ''}`,
            text: built.text, negative: built.negative, sceneId: scene.id, shotId: shot?.id || null,
            linked: true, tags: [], fav: false, model: '', params: '--ar 16:9', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
          });
          if (shot) shot.prompt = built.text;
          touch('prompts');
          logActivity({ kind: 'prompt', icon: 'sparkles', text: `Zbudowano prompt ${KINDS[kind].label} z danych sceny ${scene.number}` });
          h.close();
          renderContent();
          toast('Prompt zapisany w projekcie.', { kind: 'ok' });
        } },
      ],
    });
  }

  function newPromptFlow(existing = null) {
    const body = document.createElement('div');
    body.innerHTML = html`
      <div class="fieldgrid">
        <div class="field span2"><label class="flabel">Tytuł</label><input class="input" name="title" value="${esc(existing?.title || '')}" placeholder="np. Marta — zbliżenie twarzy, deszcz" autofocus></div>
        <div class="field"><label class="flabel">Typ</label><select class="select" name="kind">${Object.entries(KINDS).map(([k, v]) => `<option value="${k}" ${(existing?.kind || 'image') === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select></div>
        <div class="field"><label class="flabel">Scena</label><select class="select" name="sceneId"><option value="">— brak —</option>${proj.scenes.map((s) => `<option value="${s.id}" ${existing?.sceneId === s.id ? 'selected' : ''}>#${s.number} ${esc(s.title)}</option>`).join('')}</select></div>
        <div class="field span2"><label class="flabel">Prompt</label><textarea class="textarea textarea--mono" name="text" rows="6" placeholder="Opis kadru, postać, światło, styl…">${esc(existing?.text || '')}</textarea></div>
        <div class="field span2"><label class="flabel">Negative prompt (opcjonalnie)</label><textarea class="textarea textarea--mono" name="negative" rows="2">${esc(existing?.negative || '')}</textarea></div>
        <div class="field"><label class="flabel">Model docelowy</label><input class="input" name="model" value="${esc(existing?.model || '')}" placeholder="Midjourney / Sora / Runway"></div>
        <div class="field"><label class="flabel">Parametry</label><input class="input" name="params" value="${esc(existing?.params || '')}" placeholder="--ar 16:9 --style raw"></div>
      </div>
    `;
    openModal({
      title: existing ? 'Edytuj prompt' : 'Nowy prompt',
      size: 'lg',
      body,
      actions: [
        { label: 'Anuluj', onClick: (h) => h.close() },
        { label: existing ? 'Zapisz' : 'Dodaj prompt', variant: 'primary', onClick: (h) => {
          const v = readForm(body);
          if (!v.title.trim() || !v.text.trim()) { toast('Uzupełnij tytuł i treść promptu.', { kind: 'error' }); return; }
          if (existing) {
            Object.assign(existing, { title: v.title, kind: v.kind, sceneId: v.sceneId || null, text: v.text, negative: v.negative, model: v.model, params: v.params, updatedAt: new Date().toISOString() });
          } else {
            proj.prompts.unshift({ id: uid('prompt'), title: v.title, kind: v.kind, sceneId: v.sceneId || null, shotId: null, text: v.text, negative: v.negative, model: v.model, params: v.params, tags: [], linked: false, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
          }
          touch('prompts');
          h.close();
          renderContent();
          toast(existing ? 'Prompt zapisany.' : 'Prompt dodany.', { kind: 'ok' });
        } },
      ],
    });
  }

  function integrationPanel() {
    const key = proj.settings.apiIntegrations || {};
    const providers = [
      { id: 'openai', label: 'OpenAI (DALL·E / GPT)', models: 'gpt-image-1, dall-e-3, tts-1' },
      { id: 'replicate', label: 'Replicate (SDXL / video)', models: 'sdxl, ltx-video, animate-diff' },
      { id: 'runway', label: 'Runway Gen-3', models: 'gen3-alpha' },
      { id: 'elevenlabs', label: 'ElevenLabs (głos)', models: 'eleven_multilingual_v2' },
      { id: 'suno', label: 'Suno (muzyka)', models: 'v4' },
    ];
    openInspector({
      title: 'Integracja API',
      body: html`
        <div class="stack">
          <div class="notice notice--warn">${icon('info')} <div><strong>Tryb lokalny.</strong> Klucze API nie są nigdzie wysyłane i nie są zapisywane trwale. Zapamiętywana jest tylko nazwa dostawcy i modelu.</div></div>
          ${providers.map((p) => html`<div class="providerrow">
            <div class="providerrow__main"><strong>${p.label}</strong><span>${p.models}</span></div>
            <select class="select input--xs" data-provider="${p.id}">
              <option value="">— nieaktywny —</option>
              <option value="ready" ${key[p.id] === 'ready' ? 'selected' : ''}>Skonfigurowany (bez klucza)</option>
              <option value="planned" ${key[p.id] === 'planned' ? 'selected' : ''}>Planowany</option>
            </select>
          </div>`).join('')}
          <div class="codeblock">// Przykład: interfejs integracji (js/views/prompts.js)
async function sendPrompt(prompt) {
  // if (!providerKey) → kopiuj do schowka (tryb lokalny)
  const res = await fetch('/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: prompt.text, kind: prompt.kind })
  });
  return res.json();
}</div>
          <p class="small muted">Aplikacja jest w pełni statyczna (GitHub Pages). Prawdziwe wywołania wymagają serwera proxy lub funkcji serwerowej — dlatego dziś prompty są tylko kopiowane.</p>
        </div>
      `,
    });
    setTimeout(() => {
      document.querySelectorAll('[data-provider]').forEach((sel) => sel.addEventListener('change', () => {
        proj.settings.apiIntegrations = { ...(key), [sel.dataset.provider]: sel.value };
        touch('meta');
        toast('Zapisano konfigurację dostawcy (bez klucza API).', { kind: 'ok', timeout: 2200 });
      }));
    }, 30);
  }

  /* ------------------------------------------------------------- wiring ---- */
  $('[data-p="q"]', root).addEventListener('input', debounce((e) => { query = e.target.value; renderContent(); }, 160));
  $('[data-p="scene"]', root).addEventListener('change', (e) => { sceneFilter = e.target.value; renderContent(); });
  $$('[data-kind]', root).forEach((b) => b.addEventListener('click', () => {
    kindFilter = b.dataset.kind;
    $$('[data-kind]', root).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    renderContent();
  }));
  $('[data-p="new"]', root).addEventListener('click', () => newPromptFlow());
  $('[data-p="builder"]', root).addEventListener('click', () => builderFlow());
  $('[data-p="integration"]', root).addEventListener('click', integrationPanel);
  $('[data-p="export"]', root).addEventListener('click', (e) => {
    contextMenu([
      { label: 'Wszystkie prompty (TXT)', icon: 'download', onClick: () => {
        const txt = proj.prompts.map((p) => `=== ${p.title} [${p.kind}] ${p.linked ? '(z danych)' : ''} ===\n${p.text}${p.negative ? `\n\nNEGATIVE: ${p.negative}` : ''}\n`).join('\n');
        download(`${safeName(proj.title)}-prompty.txt`, txt, 'text/plain;charset=utf-8');
        toast('Prompty zapisane.', { kind: 'ok' });
      } },
      { label: 'Prompty (CSV)', icon: 'download', onClick: () => { exportCSV(promptRows(proj), `${safeName(proj.title)}-prompty.csv`); toast('CSV zapisany.', { kind: 'ok' }); } },
      { label: 'Prompty (PDF)', icon: 'download', onClick: () => {
        const blocks = [{ type: 'title', text: 'Prompty AI' }, { type: 'subtitle', text: proj.title }, { type: 'rule' }];
        for (const p of proj.prompts) {
          blocks.push({ type: 'heading2', text: `${p.title} [${p.kind}]` });
          blocks.push({ type: 'note', text: p.text });
          if (p.negative) blocks.push({ type: 'caption', text: `NEGATIVE: ${p.negative}` });
          blocks.push({ type: 'rule' });
        }
        import('../export/exporters.js').then(({ exportPDF }) => exportPDF(blocks, `${safeName(proj.title)}-prompty.pdf`, { title: 'Prompty AI', footer: proj.title, meta: 'STORY STUDIO' }).then(() => toast('PDF zapisany.', { kind: 'ok' })));
      } },
    ], { anchor: e.currentTarget, align: 'end' });
  });

  ctx.setSubbar(html`
    <span class="badge">${filtered().length} promptów w widoku</span>
    <div class="divider--v"></div>
    <span class="tiny faint">Tryb lokalny — bez klucza API. ${icon('info')}</span>
    <div class="subbar__spacer"></div>
    <a class="btn btn--sm btn--quiet" href="#/storyboard">${icon('storyboard')} Storyboard</a>
    <a class="btn btn--sm btn--quiet" href="#/settings">${icon('settings')} Koszty / API</a>
  `);

  renderContent();
}
