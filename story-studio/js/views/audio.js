/* ==========================================================================
   STORY STUDIO — Audio Studio
   Voice library with character assignment, dialogue→recording assignment,
   music per scene, SFX library, ambient→location, missing-recording list,
   own uploads, per-scene track breakdown (dialogue / voices / narration /
   music / SFX / ambient) and a synchronized multi-track mini timeline.
   ========================================================================== */
import { $, $$, esc, html, icon, uid, fmtClock, fmtRelative, fmtBytes, debounce, plural, copyText } from '../core/utils.js';
import { current, touch, logActivity, usageBytes } from '../core/store.js';
import {
  toast, confirmDialog, openModal, contextMenu, readForm, previewMedia, pickFiles, readFileAsDataURL,
} from '../core/ui.js';
import { go } from '../core/nav.js';
import { audio, play, pause, toggle, waveformHTML, synthesize, peaksFromFile, durationFromFile, PreviewMixer } from '../core/audio.js';
import { exportCSV, safeName, audioListRows } from '../export/exporters.js';

const CATS = {
  dialogue: { label: 'Dialogi', icon: 'comment', pl: 'dialog' },
  voice: { label: 'Głosy / postacie', icon: 'mic', pl: 'głos' },
  narration: { label: 'Narracja', icon: 'quote', pl: 'narracja' },
  music: { label: 'Muzyka', icon: 'music', pl: 'muzyka' },
  sfx: { label: 'Efekty (SFX)', icon: 'bell', pl: 'sfx' },
  ambient: { label: 'Ambient / tło', icon: 'globe', pl: 'ambient' },
};
const TRACK_STATUS = { ready: 'Nagrane', missing: 'Do nagrania', review: 'Do akceptacji', draft: 'Szkic' };

let tab = 'tracks';
let activeScene = null;
let catFilter = 'all';
let showMixer = false;

export function render(root, ctx) {
  const proj = current();
  activeScene = ctx.route.query?.scene || null;
  if (ctx.route.sub === 'voices') tab = 'voices';
  else if (ctx.route.sub === 'dialogue') tab = 'dialogue';
  else if (ctx.route.sub === 'music') tab = 'music';
  else if (ctx.route.sub === 'sfx') tab = 'sfx';
  else tab = 'tracks';
  root.dataset.mode = 'scroll';

  root.innerHTML = html`
    <div class="page page--wide">
      <div class="pagehead">
        <div>
          <div class="pagehead__eyebrow"><span class="eyebrow">AUDIO STUDIO</span><span class="badge">${proj.audio.tracks.length} ścieżek</span><span class="badge">${proj.audio.voices.length} głosów</span></div>
          <h1>Audio Studio</h1>
          <p class="pagehead__sub">Biblioteka głosów, dialogi i nagrania, muzyka, efekty i ambient — wszystko przypisane do scen, postaci i lokacji.</p>
        </div>
        <div class="pagehead__actions">
          <button class="btn btn--ghost" type="button" data-au="export">${icon('download')}<span>Eksport</span></button>
          <button class="btn btn--ghost" type="button" data-au="mixer">${icon('waveform')}<span>${showMixer ? 'Ukryj miks' : 'Odsłuch wielościeżkowy'}</span></button>
          <button class="btn btn--primary" type="button" data-au="new">${icon('plus')}<span>Nowa ścieżka</span></button>
        </div>
      </div>

      <div class="wstabs" role="tablist">
        ${[['tracks', 'Ścieżki scen', 'audio'], ['dialogue', 'Dialogi → nagrania', 'comment'], ['voices', 'Biblioteka głosów', 'mic'], ['music', 'Muzyka', 'music'], ['sfx', 'SFX i ambient', 'bell']].map(([k, label, ic]) => html`
          <button role="tab" type="button" data-tab="${k}" aria-selected="${tab === k}">${icon(ic)}<span>${label}</span></button>`).join('')}
      </div>

      <div class="audiobar">
        <div class="audiobar__missing">${icon('warning')}<span><b data-missing-count>0</b> ścieżek bez nagrania</span></div>
        <div class="subbar__spacer" style="flex:1"></div>
        <span class="tiny faint">Odtwarzacz działa w tle — możesz przełączać moduły.</span>
      </div>

      <div data-au="content"></div>
    </div>
  `;

  const content = $('[data-au="content"]', root);
  const missingCount = $('[data-missing-count]', root);
  const updateMissing = () => { missingCount.textContent = String(proj.audio.tracks.filter((t) => t.status === 'missing').length); };
  updateMissing();

  /* ------------------------------------------------------------ tracks tab -- */
  function renderContent() {
    if (tab === 'tracks') renderTracks();
    else if (tab === 'voices') renderVoices();
    else if (tab === 'dialogue') renderDialogue();
    else if (tab === 'music') renderLibrary('music');
    else if (tab === 'sfx') renderLibrary('sfx');
  }

  function renderTracks() {
    const scenes = activeScene ? proj.scenes.filter((s) => s.id === activeScene) : proj.scenes.slice().sort((a, b) => a.number - b.number);
    content.innerHTML = html`
      <div class="split">
        <div class="stack">
          <div class="card">
            <div class="card__head">
              <h3>${icon('audio')} Ścieżki według scen</h3>
              <span class="spacer"></span>
              <select class="select input--xs" data-au="scene-filter">
                <option value="">Wszystkie sceny</option>
                ${proj.scenes.map((s) => `<option value="${s.id}" ${activeScene === s.id ? 'selected' : ''}>#${s.number} ${esc(s.title)}</option>`).join('')}
              </select>
              <div class="seg">
                <button type="button" data-cat="all" aria-pressed="${catFilter === 'all'}">Wszystko</button>
                ${Object.entries(CATS).map(([k, c]) => `<button type="button" data-cat="${k}" aria-pressed="${catFilter === k}" title="${c.label}">${icon(c.icon)}</button>`).join('')}
              </div>
            </div>
            <div class="card__body card__body--flush" data-tracks></div>
          </div>
        </div>
        <div class="split__side">
          <div class="panel">
            <div class="panel__head">${icon('info')} Bilans audio<span class="spacer"></span><span class="mono">${proj.audio.tracks.length}</span></div>
            <div class="panel__body">
              <div class="stack stack--sm">
                ${Object.entries(CATS).map(([k, c]) => {
                  const list = proj.audio.tracks.filter((t) => t.cat === k);
                  const ready = list.filter((t) => t.status === 'ready').length;
                  const pct = list.length ? Math.round((ready / list.length) * 100) : 0;
                  return html`<button class="rowlink" type="button" data-jumpcat="${k}">
                    <span class="rowlink__icon">${icon(c.icon)}</span>
                    <span class="rowlink__main"><strong>${c.label}</strong><span>${ready}/${list.length} gotowych</span></span>
                    <span class="rowlink__bar"><i style="width:${pct}%"></i></span>
                  </button>`;
                }).join('')}
              </div>
            </div>
          </div>

          <div class="panel">
            <div class="panel__head">${icon('warning')} Brakujące nagrania<span class="spacer"></span><span class="badge badge--danger">${proj.audio.tracks.filter((t) => t.status === 'missing').length}</span></div>
            <div class="panel__body">
              <div class="rows" data-missinglist></div>
              <button class="btn btn--sm btn--ghost mt-sm" type="button" data-au="missing-export" style="width:100%">${icon('download')} Lista do nagrania (PDF)</button>
            </div>
          </div>

          <div class="panel">
            <div class="panel__head">${icon('globe')} Ambient dla lokacji</div>
            <div class="panel__body">
              <div class="stack stack--sm">
                ${(proj.audio.ambient || []).map((amb) => html`<div class="rows"><div class="rowitem">
                  <span class="rowitem__main"><strong>${esc(amb.location)}</strong><span>${esc(amb.name)}${amb.assetId ? '' : ' · brak pliku'}</span></span>
                  <span class="rowitem__side">
                    <button class="iconbtn iconbtn--sm" type="button" data-playamb="${amb.id}" aria-label="Odtwórz">${icon('play')}</button>
                  </span>
                </div></div>`).join('') || '<p class="small muted">Brak ambientów — przypisz je w zakładce SFX i ambient.</p>'}
                <a class="btn btn--sm btn--ghost" href="#/audio" data-tabgoto="sfx">${icon('plus')} Zarządzaj ambientem</a>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    const host = $('[data-tracks]', content);
    const rows = [];
    for (const s of scenes) {
      const tracks = proj.audio.tracks.filter((t) => t.sceneId === s.id && (catFilter === 'all' || t.cat === catFilter));
      if (!tracks.length && catFilter !== 'all') continue;
      rows.push(html`<div class="sbrail__scene" style="margin-top:10px">
        <div class="sbrail__scenehead">
          <span class="mono">#${s.number}</span>
          <strong>${esc(s.title)}</strong>
          <span class="badge badge--sm">${tracks.length} ścieżek</span>
          <span class="badge badge--sm">${fmtClock(tracks.reduce((n, t) => n + (t.duration || 0), 0))}</span>
          <span class="spacer"></span>
          <button class="btn btn--xs btn--ghost" type="button" data-addtrack="${s.id}">${icon('plus')} Ścieżka</button>
          <button class="btn btn--xs btn--ghost" type="button" data-openmix="${s.id}">${icon('waveform')} Miks</button>
        </div>
        ${tracks.map((t) => trackRow(t, proj)).join('') || '<p class="small faint" style="padding:8px 4px">Brak ścieżek — dodaj dialog, muzykę lub SFX.</p>'}
      </div>`);
    }
    host.innerHTML = rows.join('') || `<div class="empty" style="padding:30px"><div class="empty__icon">${icon('audio')}</div><h3>Brak ścieżek</h3><p>Dodaj pierwszą ścieżkę do wybranej sceny.</p><div class="empty__actions"><button class="btn btn--primary" type="button" data-au="new">${icon('plus')} Nowa ścieżka</button></div></div>`;

    // missing list
    const missing = proj.audio.tracks.filter((t) => t.status === 'missing');
    $('[data-missinglist]', content).innerHTML = missing.length
      ? missing.slice(0, 10).map((t) => {
          const s = proj.scenes.find((x) => x.id === t.sceneId);
          return html`<button class="rowitem" type="button" data-gotrack="${t.id}">
            <span class="rowitem__main"><strong>${esc(t.name)}</strong><span>${CATS[t.cat]?.pl}${s ? ` · scena ${s.number}` : ''}${t.characterId ? ` · ${proj.characters.find((c) => c.id === t.characterId)?.name || ''}` : ''}</span></span>
            <span class="rowitem__side"><span class="badge badge--danger">brak</span></span>
          </button>`;
        }).join('')
      : '<p class="small muted">Wszystkie ścieżki mają nagrania. 🎉</p>';

    wireTracks();
  }

  function trackRow(t, proj) {
    const s = proj.scenes.find((x) => x.id === t.sceneId);
    const ch = proj.characters.find((c) => c.id === t.characterId);
    const cat = CATS[t.cat] || CATS.sfx;
    return html`
      <div class="track track--studio" data-track="${t.id}">
        <button class="track__play" type="button" data-play="${t.id}" aria-label="Odtwórz">${icon('play')}</button>
        <div class="track__main">
          <div class="track__title">${esc(t.name)} <span class="badge badge--sm">${cat.pl}</span>
            ${ch ? html`<span class="badge badge--sm">${icon('mic')} ${esc(ch.name)}</span>` : ''}
            <span class="badge badge--sm badge--${t.status === 'ready' ? 'ok' : t.status === 'missing' ? 'danger' : 'warn'}">${TRACK_STATUS[t.status] || t.status}</span>
          </div>
          <div class="track__sub">${s ? `Scena ${s.number}: ${esc(s.title)}` : 'bez sceny'}${t.line ? ` · „${esc(t.line.slice(0, 80))}”` : ''}</div>
        </div>
        <div class="track__wave">${waveformHTML(t.peaks || synthesize(t.name.length * 7, 48), { accent: false })}</div>
        <div class="track__dur">${fmtClock(t.duration || 0)}</div>
        <div class="track__acts">
          <button class="iconbtn iconbtn--sm" type="button" data-upload="${t.id}" title="Wgraj nagranie">${icon('upload')}</button>
          <button class="iconbtn iconbtn--sm" type="button" data-tmenu="${t.id}" aria-label="Więcej">${icon('more')}</button>
        </div>
      </div>`;
  }

  function wireTracks() {
    const host = content;
    $$('[data-play]', host).forEach((b) => b.addEventListener('click', () => {
      const t = proj.audio.tracks.find((x) => x.id === b.dataset.play);
      if (!t) return;
      if (!t.src) {
        const label = /[„"]/.test(t.name) ? t.name : `„${t.name}”`;
        toast(`${label} nie ma jeszcze nagrania — wgraj plik.`, { kind: 'error', timeout: 2600 });
        return;
      }
      play({ id: t.id, src: t.src, title: t.name, subtitle: t.cat, duration: t.duration, peaks: t.peaks });
    }));
    $$('[data-gotrack]', host).forEach((b) => b.addEventListener('click', () => {
      const t = proj.audio.tracks.find((x) => x.id === b.dataset.gotrack);
      if (t) activeScene = t.sceneId;
      openTrackModal(t);
    }));
    $$('[data-upload]', host).forEach((b) => b.addEventListener('click', () => uploadRecording(proj.audio.tracks.find((x) => x.id === b.dataset.upload))));
    $$('[data-tmenu]', host).forEach((b) => b.addEventListener('click', () => {
      const t = proj.audio.tracks.find((x) => x.id === b.dataset.tmenu);
      contextMenu([
        { label: 'Odtwórz', icon: 'play', onClick: () => t.src ? play({ id: t.id, src: t.src, title: t.name, subtitle: t.cat, peaks: t.peaks }) : toast('Brak nagrania.', { kind: 'error' }) },
        { label: 'Wgraj nagranie…', icon: 'upload', onClick: () => uploadRecording(t) },
        { label: 'Edytuj ścieżkę…', icon: 'edit', onClick: () => openTrackModal(t) },
        { label: 'Ustaw status…', icon: 'flag', onClick: () => contextMenu(Object.entries(TRACK_STATUS).map(([k, v]) => ({ label: v, checked: t.status === k, onClick: () => { t.status = k; touch('audio'); renderContent(); updateMissing(); } })), { anchor: b, align: 'end' }) },
        null,
        { label: 'Usuń ścieżkę', icon: 'trash', danger: true, onClick: async () => {
          const ok = await confirmDialog({ title: 'Usunąć ścieżkę?', message: t.name, confirmLabel: 'Usuń', danger: true });
          if (!ok) return;
          proj.audio.tracks = proj.audio.tracks.filter((x) => x.id !== t.id);
          touch('audio');
          renderContent();
          updateMissing();
        } },
      ], { anchor: b, align: 'end' });
    }));
    $$('[data-addtrack]', host).forEach((b) => b.addEventListener('click', () => openTrackModal(null, b.dataset.addtrack)));
    $$('[data-openmix]', host).forEach((b) => b.addEventListener('click', () => openMixer(b.dataset.openmix)));
    $$('[data-jumpcat]', host).forEach((b) => b.addEventListener('click', () => { catFilter = b.dataset.jumpcat; renderContent(); }));
    $$('[data-tabgoto]', host).forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); tab = b.dataset.tabgoto; syncTabs(); renderContent(); }));
    $('[data-au="scene-filter"]', host)?.addEventListener('change', (e) => { activeScene = e.target.value || null; renderContent(); });
    $$('[data-cat]', host).forEach((b) => b.addEventListener('click', () => {
      catFilter = b.dataset.cat;
      $$('[data-cat]', host).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      renderContent();
    }));
    $$('[data-playamb]', host).forEach((b) => b.addEventListener('click', () => {
      const amb = proj.audio.ambient.find((x) => x.id === b.dataset.playamb);
      const asset = proj.assets.find((x) => x.id === amb?.assetId);
      if (asset) play({ id: asset.id, src: asset.src, title: asset.name, subtitle: `Ambient · ${amb.location}`, peaks: asset.peaks });
      else toast('Brak pliku ambientu dla tej lokacji.', { kind: 'error' });
    }));
  }

  /* ------------------------------------------------------------- voices ---- */
  function renderVoices() {
    const voices = proj.audio.voices;
    content.innerHTML = html`
      <div class="card">
        <div class="card__head"><h3>${icon('mic')} Biblioteka głosów</h3><span class="spacer"></span>
          <button class="btn btn--sm btn--ghost" type="button" data-au="newvoice">${icon('plus')} Nowy głos</button>
        </div>
        <div class="card__body">
          <p class="small muted mb-sm">Głos przypisany do postaci jest automatycznie używany we wszystkich jej dialogach. Pliki głosów możesz nagrać lub wgrać jako MP3/WAV.</p>
          <div class="voice-grid">
            ${voices.map((v) => {
              const ch = proj.characters.find((c) => c.id === v.characterId);
              const usedIn = proj.audio.tracks.filter((t) => t.voiceId === v.id).length;
              return html`<article class="voicecard voicecard--card" data-voice="${v.id}">
                <div class="voicecard__head">
                  <span class="voicecard__avatar">${icon('mic')}</span>
                  <div><strong>${esc(v.name)}</strong><span>${esc(v.tone || '')} · ${esc(v.lang || 'pl-PL')}</span></div>
                  <span class="subbar__spacer" style="flex:1"></span>
                  <span class="badge badge--sm ${v.status === 'ready' ? 'badge--ok' : 'badge--warn'}">${v.status === 'ready' ? 'gotowy' : 'do nagrania'}</span>
                </div>
                <div class="voicecard__wave">${waveformHTML(v.peaks || synthesize(v.name.length * 11, 40), { count: 40 })}</div>
                <div class="voicecard__meta">
                  <span>${ch ? html`${icon('user')} ${esc(ch.name)}` : html`<span class="faint">${icon('user')} nieprzypisany</span>`}</span>
                  <span>${icon('audio')} ${usedIn} użyć</span>
                </div>
                <div class="voicecard__actions">
                  <button class="btn btn--xs btn--ghost" type="button" data-playvoice="${v.id}">${icon('play')} Odsłuch</button>
                  <select class="select input--xs" data-assignvoice="${v.id}">
                    <option value="">— przypisz postać —</option>
                    ${proj.characters.map((c) => `<option value="${c.id}" ${v.characterId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
                  </select>
                  <button class="iconbtn iconbtn--sm" type="button" data-vmenu="${v.id}" aria-label="Więcej">${icon('more')}</button>
                </div>
              </article>`;
            }).join('') || '<p class="small muted">Brak głosów w bibliotece.</p>'}
          </div>
        </div>
      </div>
    `;
    $$('[data-playvoice]', content).forEach((b) => b.addEventListener('click', () => {
      const v = voices.find((x) => x.id === b.dataset.playvoice);
      if (v.src) play({ id: v.id, src: v.src, title: v.name, subtitle: v.tone, peaks: v.peaks });
      else toast('Ten głos nie ma jeszcze pliku — wgraj próbkę.', { kind: 'error' });
    }));
    $$('[data-assignvoice]', content).forEach((sel) => sel.addEventListener('change', () => {
      const v = voices.find((x) => x.id === sel.dataset.assignvoice);
      const ch = proj.characters.find((c) => c.id === sel.value);
      // unassign other voices for that character
      if (ch) voices.forEach((x) => { if (x !== v && x.characterId === ch.id) { x.characterId = null; x.characterName = null; } });
      v.characterId = ch ? ch.id : null;
      v.characterName = ch ? ch.name : null;
      if (ch) { ch.voiceId = v.id; ch.voiceName = v.name; }
      touch('audio');
      logActivity({ kind: 'audio', icon: 'mic', text: ch ? `Głos „${v.name}” przypisany do ${ch.name}` : `Odłączono głos „${v.name}”` });
      renderContent();
      toast(ch ? `Głos przypisany do ${ch.name}.` : 'Głos odłączony.', { kind: 'ok' });
    }));
    $$('[data-vmenu]', content).forEach((b) => b.addEventListener('click', () => {
      const v = voices.find((x) => x.id === b.dataset.vmenu);
      contextMenu([
        { label: 'Wgraj próbkę głosu', icon: 'upload', onClick: async () => {
          const files = await pickFiles({ accept: 'audio/*' });
          if (!files?.length) return;
          if (files[0].size > 6 * 1024 * 1024) { toast('Maks. 6 MB.', { kind: 'error' }); return; }
          v.src = await readFileAsDataURL(files[0]);
          v.peaks = await peaksFromFile(files[0], 48);
          v.duration = await durationFromFile(files[0]);
          v.status = 'ready';
          touch('audio');
          renderContent();
          toast('Próbka głosu wgrana.', { kind: 'ok' });
        } },
        { label: 'Edytuj opis', icon: 'edit', onClick: () => editVoice(v) },
        { label: 'Użyj w scenie…', icon: 'scenes', onClick: () => {
          const scene = proj.scenes[0];
          if (scene) openTrackModal(null, scene.id, { cat: 'voice', name: v.name, voiceId: v.id, characterId: v.characterId });
        } },
        null,
        { label: 'Usuń głos', icon: 'trash', danger: true, onClick: async () => {
          const ok = await confirmDialog({ title: 'Usunąć głos?', message: v.name, confirmLabel: 'Usuń', danger: true });
          if (!ok) return;
          proj.audio.voices = proj.audio.voices.filter((x) => x.id !== v.id);
          proj.characters.forEach((c) => { if (c.voiceId === v.id) { c.voiceId = null; c.voiceName = null; } });
          touch('audio');
          renderContent();
        } },
      ], { anchor: b, align: 'end' });
    }));
  }

  function editVoice(v) {
    const body = document.createElement('div');
    body.innerHTML = `<div class="fieldgrid">
      <div class="field span2"><label class="flabel">Nazwa głosu</label><input class="input" name="name" value="${esc(v.name)}"></div>
      <div class="field"><label class="flabel">Barwa</label><input class="input" name="tone" value="${esc(v.tone || '')}" placeholder="np. niski, matowy"></div>
      <div class="field"><label class="flabel">Język</label><input class="input" name="lang" value="${esc(v.lang || 'pl-PL')}"></div>
      <div class="field span2"><label class="flabel">Notatka</label><textarea class="textarea" name="notes" rows="2">${v.notes || ''}</textarea></div>
    </div>`;
    openModal({
      title: 'Głos',
      body,
      actions: [
        { label: 'Anuluj', onClick: (h) => h.close() },
        { label: 'Zapisz', variant: 'primary', onClick: (h) => {
          const val = readForm(body);
          Object.assign(v, { name: val.name, tone: val.tone, lang: val.lang, notes: val.notes });
          touch('audio');
          h.close();
          renderContent();
        } },
      ],
    });
  }

  function newVoiceFlow() {
    const body = document.createElement('div');
    body.innerHTML = `<div class="fieldgrid">
      <div class="field span2"><label class="flabel">Nazwa głosu</label><input class="input" name="name" placeholder="np. Głos Marty" autofocus></div>
      <div class="field"><label class="flabel">Barwa</label><input class="input" name="tone" placeholder="niski, matowy, chropowaty"></div>
      <div class="field"><label class="flabel">Język</label><input class="input" name="lang" value="pl-PL"></div>
      <div class="field span2"><label class="flabel">Postać</label><select class="select" name="characterId"><option value="">— nieprzypisany —</option>${proj.characters.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></div>
    </div>`;
    openModal({
      title: 'Nowy głos',
      body,
      actions: [
        { label: 'Anuluj', onClick: (h) => h.close() },
        { label: 'Dodaj głos', variant: 'primary', onClick: (h) => {
          const v = readForm(body);
          if (!v.name.trim()) { toast('Podaj nazwę głosu.', { kind: 'error' }); return; }
          const ch = proj.characters.find((c) => c.id === v.characterId);
          const voice = { id: uid('voice'), name: v.name, tone: v.tone, lang: v.lang, characterId: ch?.id || null, characterName: ch?.name || null, status: 'missing', src: null, peaks: synthesize(v.name.length * 9, 40), duration: 0 };
          proj.audio.voices.push(voice);
          if (ch) { ch.voiceId = voice.id; ch.voiceName = voice.name; }
          touch('audio');
          h.close();
          renderContent();
          toast('Głos dodany.', { kind: 'ok' });
        } },
      ],
    });
  }

  /* ----------------------------------------------------------- dialogue ---- */
  function renderDialogue() {
    // gather character blocks from the script + existing dialogue tracks
    const lines = [];
    const blocks = proj.script.blocks;
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      if (b.type === 'character') {
        const next = blocks[i + 1];
        if (next && (next.type === 'dialogue' || next.type === 'parenthetical')) {
          let line = '';
          let j = i + 1;
          while (j < blocks.length && (blocks[j].type === 'dialogue' || blocks[j].type === 'parenthetical')) {
            if (blocks[j].type === 'dialogue') line += (line ? ' ' : '') + blocks[j].text;
            j++;
          }
          const sceneBlock = blocks.slice(0, i).reverse().find((x) => x.type === 'scene_heading');
          const scene = sceneBlock?.sceneId ? proj.scenes.find((s) => s.id === sceneBlock.sceneId) : null;
          lines.push({ blockId: b.id, speaker: b.text.replace(/\((.*)\)/, '').trim(), line, scene, sceneBlockId: sceneBlock?.id });
        }
      }
    }
    const existing = new Map(proj.audio.tracks.filter((t) => t.cat === 'dialogue').map((t) => [t.line && `${t.speaker}|${t.line}`.slice(0, 80), t]));
    content.innerHTML = html`
      <div class="card">
        <div class="card__head"><h3>${icon('comment')} Dialogi ze scenariusza → nagrania</h3><span class="spacer"></span><span class="badge">${lines.length} kwestii w tekście</span><span class="badge">${proj.audio.tracks.filter((t) => t.cat === 'dialogue').length} ścieżek dialogowych</span></div>
        <div class="card__body card__body--flush">
          ${lines.length ? html`<div class="dtable">
            <div class="dtable__head"><span>Postać</span><span>Kwestia</span><span>Scena</span><span>Nagranie</span><span></span></div>
            ${lines.map((ln, i) => {
              const t = proj.audio.tracks.find((x) => x.cat === 'dialogue' && x.blockId === ln.blockId) || proj.audio.tracks.find((x) => x.cat === 'dialogue' && x.speaker === ln.speaker && x.line === ln.line);
              const ch = proj.characters.find((c) => c.name.toUpperCase() === ln.speaker.toUpperCase());
              const voice = proj.audio.voices.find((v) => v.characterId === ch?.id);
              return html`<div class="dtable__row" data-line="${i}">
                <span class="dtable__who">${ch?.portrait ? html`<span class="avatar avatar--xs"><img src="${ch.portrait}" alt=""></span>` : ''}<b>${esc(ln.speaker)}</b>${voice ? html`<span class="badge badge--sm">${esc(voice.name)}</span>` : html`<span class="badge badge--sm badge--warn">brak głosu</span>`}</span>
                <span class="dtable__line">${esc(ln.line.slice(0, 160))}</span>
                <span class="dtable__scene">${ln.scene ? html`<button class="linkbtn" type="button" data-goscene="${ln.scene.id}">#${ln.scene.number} ${esc(ln.scene.title)}</button>` : '<span class="faint">—</span>'}</span>
                <span class="dtable__rec">
                  ${t ? html`<span class="badge badge--${t.status === 'ready' ? 'ok' : 'warn'}">${TRACK_STATUS[t.status]}</span><button class="iconbtn iconbtn--sm" type="button" data-playline="${t.id}">${icon('play')}</button>`
                    : html`<button class="btn btn--xs btn--ghost" type="button" data-addline="${i}">${icon('plus')} Dodaj ścieżkę</button>`}
                </span>
                <span class="dtable__act">
                  <button class="iconbtn iconbtn--sm" type="button" data-uploadline="${i}" title="Wgraj nagranie">${icon('upload')}</button>
                  ${t ? html`<button class="iconbtn iconbtn--sm" type="button" data-tomix="${ln.scene?.id || ''}" title="Miks">${icon('waveform')}</button>` : ''}
                </span>
              </div>`;
            }).join('')}
          </div>` : `<div class="empty" style="padding:34px"><div class="empty__icon">${icon('comment')}</div><h3>Brak dialogów w scenariuszu</h3><p>Dodaj kwestie dialogowe w module Scenariusz (styl akapitu „Postać” + „Dialog”).</p><div class="empty__actions"><a class="btn btn--primary" href="#/script">${icon('script')} Otwórz scenariusz</a></div></div>`}
        </div>
      </div>
    `;
    $$('[data-addline]', content).forEach((b) => b.addEventListener('click', () => {
      const ln = lines[Number(b.dataset.addline)];
      const ch = proj.characters.find((c) => c.name.toUpperCase() === ln.speaker.toUpperCase());
      const voice = proj.audio.voices.find((v) => v.characterId === ch?.id);
      const track = {
        id: uid('track'), sceneId: ln.scene?.id || null, cat: 'dialogue', name: `Dialog — ${ln.speaker}`,
        speaker: ln.speaker, line: ln.line, characterId: ch?.id || null, voiceId: voice?.id || null,
        blockId: ln.blockId, duration: Math.max(2, Math.round(ln.line.split(/\s+/).length / 2.4)),
        status: 'missing', src: null, peaks: synthesize(ln.line.length, 40), volume: 0.9, offset: 0,
      };
      proj.audio.tracks.push(track);
      touch('audio');
      logActivity({ kind: 'audio', icon: 'comment', text: `Dodano ścieżkę dialogową: ${ln.speaker}` });
      renderContent();
      updateMissing();
      toast('Ścieżka dialogowa dodana — przypisz nagranie.', { kind: 'ok' });
    }));
    $$('[data-uploadline]', content).forEach((b) => b.addEventListener('click', async () => {
      const ln = lines[Number(b.dataset.uploadline)];
      let track = proj.audio.tracks.find((x) => x.cat === 'dialogue' && x.blockId === ln.blockId);
      if (!track) {
        const ch = proj.characters.find((c) => c.name.toUpperCase() === ln.speaker.toUpperCase());
        const voice = proj.audio.voices.find((v) => v.characterId === ch?.id);
        track = { id: uid('track'), sceneId: ln.scene?.id || null, cat: 'dialogue', name: `Dialog — ${ln.speaker}`, speaker: ln.speaker, line: ln.line, characterId: ch?.id || null, voiceId: voice?.id || null, blockId: ln.blockId, duration: 3, status: 'missing', peaks: synthesize(ln.line.length, 40) };
        proj.audio.tracks.push(track);
      }
      await uploadRecording(track);
      renderContent();
    }));
    $$('[data-playline]', content).forEach((b) => b.addEventListener('click', () => {
      const t = proj.audio.tracks.find((x) => x.id === b.dataset.playline);
      if (!t) return;
      if (t.src) play({ id: t.id, src: t.src, title: t.name, subtitle: t.line?.slice(0, 60), peaks: t.peaks });
      else toast('Ta kwestia nie ma jeszcze nagrania.', { kind: 'error' });
    }));
    $$('[data-goscene]', content).forEach((b) => b.addEventListener('click', () => go('scenes', b.dataset.goscene)));
    $$('[data-tomix]', content).forEach((b) => b.addEventListener('click', () => b.dataset.tomix && openMixer(b.dataset.tomix)));
  }

  /* ---------------------------------------------------------- library ------ */
  function renderLibrary(kind) {
    const isMusic = kind === 'music';
    const items = proj.assets.filter((a) => a.kind === 'audio' && (isMusic ? (a.sub === 'muzyka' || a.sub === 'music') : (a.sub === 'sfx' || a.sub === 'ambient')));
    content.innerHTML = html`
      <div class="card">
        <div class="card__head"><h3>${icon(isMusic ? 'music' : 'bell')} ${isMusic ? 'Muzyka w projekcie' : 'SFX i ambient'}</h3><span class="spacer"></span>
          <button class="btn btn--sm btn--ghost" type="button" data-au="upload-${kind}">${icon('upload')} Wgraj plik</button>
        </div>
        <div class="card__body">
          <p class="small muted mb-sm">${isMusic ? 'Muzyka może być przypisana do scen — sprawdź kolumnę „Sceny”.' : 'Ambient przypisany do lokacji odtwarza się w tle danej sceny.'}</p>
          <div class="stack stack--sm">
            ${items.map((a) => {
              const scenes = (a.sceneIds || []).map((id) => proj.scenes.find((s) => s.id === id)).filter(Boolean);
              return html`<div class="track track--library" data-libasset="${a.id}">
                <button class="track__play" type="button" data-playlib="${a.id}" aria-label="Odtwórz">${icon('play')}</button>
                <div class="track__main">
                  <div class="track__title">${esc(a.name)} <span class="badge badge--sm">${esc(a.sub || '')}</span></div>
                  <div class="track__sub">${scenes.length ? scenes.map((s) => `#${s.number} ${esc(s.title)}`).join(' · ') : 'nieprzypisany'}</div>
                </div>
                <div class="track__wave">${waveformHTML(a.peaks, { count: 56 })}</div>
                <div class="track__dur">${a.duration ? fmtClock(a.duration) : '—'}</div>
                <div class="track__acts">
                  <button class="iconbtn iconbtn--sm" type="button" data-assignlib="${a.id}" title="Przypisz do sceny">${icon('scenes')}</button>
                  <button class="iconbtn iconbtn--sm" type="button" data-libmenu="${a.id}" aria-label="Więcej">${icon('more')}</button>
                </div>
              </div>`;
            }).join('') || `<div class="empty" style="padding:26px"><div class="empty__icon">${icon('audio')}</div><p>Brak plików w tej kategorii. Wgraj własne.</p></div>`}
          </div>
        </div>
      </div>
    `;
    $$('[data-playlib]', content).forEach((b) => b.addEventListener('click', () => {
      const a = proj.assets.find((x) => x.id === b.dataset.playlib);
      if (a) play({ id: a.id, src: a.src, title: a.name, subtitle: a.sub, duration: a.duration, peaks: a.peaks });
    }));
    $$('[data-assignlib]', content).forEach((b) => b.addEventListener('click', () => assignToScene(proj.assets.find((x) => x.id === b.dataset.assignlib))));
    $$('[data-libmenu]', content).forEach((b) => b.addEventListener('click', () => {
      const a = proj.assets.find((x) => x.id === b.dataset.libmenu);
      contextMenu([
        { label: 'Przypisz do sceny…', icon: 'scenes', onClick: () => assignToScene(a) },
        { label: 'Kopiuj adres pliku', icon: 'copy', onClick: async () => { await copyText(a.src); toast('Skopiowano.', { kind: 'ok' }); } },
        { label: 'Otwórz w bibliotece', icon: 'arrow-up-right', onClick: () => go('media', a.id) },
      ], { anchor: b, align: 'end' });
    }));
    $('[data-au="upload-music"]', content)?.addEventListener('click', () => uploadToLibrary('muzyka'));
    $('[data-au="upload-sfx"]', content)?.addEventListener('click', () => uploadToLibrary('sfx'));
  }

  function assignToScene(a) {
    const sel = new Set(a.sceneIds || []);
    const body = document.createElement('div');
    body.innerHTML = `<div class="chipselect">${proj.scenes.map((s) => `<button class="chip" type="button" data-s="${s.id}" aria-pressed="${sel.has(s.id)}">#${s.number} ${esc(s.title)}</button>`).join('')}</div>`;
    body.querySelectorAll('[data-s]').forEach((chip) => chip.addEventListener('click', () => {
      const id = chip.dataset.s;
      if (sel.has(id)) sel.delete(id); else sel.add(id);
      chip.setAttribute('aria-pressed', String(sel.has(id)));
    }));
    openModal({
      title: 'Sceny dla pliku',
      body,
      actions: [
        { label: 'Anuluj', onClick: (h) => h.close() },
        { label: 'Zapisz', variant: 'primary', onClick: (h) => {
          a.sceneIds = Array.from(sel);
          // mirror into tracks for the mixer
          for (const sid of a.sceneIds) {
            const cat = a.sub === 'muzyka' || a.sub === 'music' ? 'music' : a.sub === 'ambient' ? 'ambient' : 'sfx';
            if (!proj.audio.tracks.find((t) => t.assetId === a.id && t.sceneId === sid)) {
              proj.audio.tracks.push({ id: uid('track'), sceneId: sid, cat, name: a.name, assetId: a.id, src: a.src, duration: a.duration || 0, status: 'ready', peaks: a.peaks, volume: 0.8, offset: 0 });
            }
          }
          touch('audio');
          h.close();
          renderContent();
        } },
      ],
    });
  }

  async function uploadToLibrary(sub) {
    const files = await pickFiles({ accept: 'audio/*' });
    if (!files?.length) return;
    for (const f of files) {
      if (f.size > 6 * 1024 * 1024) { toast(`„${f.name}” przekracza 6 MB.`, { kind: 'error' }); continue; }
      const src = await readFileAsDataURL(f);
      const peaks = await peaksFromFile(f, 56);
      const duration = await durationFromFile(f);
      proj.assets.unshift({
        id: uid('asset'), name: f.name.replace(/\.[^.]+$/, ''), src, kind: 'audio', sub,
        desc: '', tags: [], sceneIds: [], characterIds: [], addedAt: new Date().toISOString(), fav: false, local: true, duration, peaks,
      });
    }
    touch('audio');
    renderContent();
    toast('Pliki dodane do biblioteki audio.', { kind: 'ok' });
  }

  /* ------------------------------------------------------- track modal ----- */
  function openTrackModal(t, sceneId = null, prefill = {}) {
    const isNew = !t;
    const track = t || { id: uid('track'), sceneId: sceneId || proj.scenes[0]?.id || null, cat: prefill.cat || 'dialogue', name: prefill.name || '', speaker: '', line: '', characterId: prefill.characterId || null, voiceId: prefill.voiceId || null, duration: 3, status: 'missing', src: null, peaks: null, volume: 0.85, offset: 0, notes: '' };
    const body = document.createElement('div');
    body.innerHTML = html`
      <div class="fieldgrid">
        <div class="field span2"><label class="flabel">Nazwa ścieżki</label><input class="input" name="name" value="${esc(track.name)}" placeholder="np. Dialog — Marta" autofocus></div>
        <div class="field"><label class="flabel">Kategoria</label><select class="select" name="cat">${Object.entries(CATS).map(([k, c]) => `<option value="${k}" ${track.cat === k ? 'selected' : ''}>${c.label}</option>`).join('')}</select></div>
        <div class="field"><label class="flabel">Scena</label><select class="select" name="sceneId"><option value="">— brak —</option>${proj.scenes.map((s) => `<option value="${s.id}" ${track.sceneId === s.id ? 'selected' : ''}>#${s.number} ${esc(s.title)}</option>`).join('')}</select></div>
        <div class="field"><label class="flabel">Postać</label><select class="select" name="characterId"><option value="">— brak —</option>${proj.characters.map((c) => `<option value="${c.id}" ${track.characterId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
        <div class="field"><label class="flabel">Głos z biblioteki</label><select class="select" name="voiceId"><option value="">— brak —</option>${proj.audio.voices.map((v) => `<option value="${v.id}" ${track.voiceId === v.id ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select></div>
        <div class="field span2"><label class="flabel">Kwestia / treść (dialog)</label><textarea class="textarea" name="line" rows="2">${track.line || ''}</textarea></div>
        <div class="field"><label class="flabel">Czas (s)</label><input class="input" name="duration" type="number" value="${track.duration || 0}" min="0" step="0.5"></div>
        <div class="field"><label class="flabel">Głośność</label><input class="input" name="volume" type="range" min="0" max="1" step="0.05" value="${track.volume ?? 0.85}" data-vol></div>
        <div class="field span2"><label class="flabel">Status</label><select class="select" name="status">${Object.entries(TRACK_STATUS).map(([k, v]) => `<option value="${k}" ${track.status === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
      </div>
      ${isNew ? '' : `<div class="row mt-sm">
        <button class="btn btn--sm btn--ghost" type="button" data-modal-upload>${icon('upload')} Wgraj nagranie</button>
        <button class="btn btn--sm btn--ghost" type="button" data-modal-play>${icon('play')} Odsłuchaj</button>
      </div>`}
    `;
    $('[data-vol]', body)?.addEventListener('input', (e) => { e.target.title = `${Math.round(e.target.value * 100)}%`; });
    const m = openModal({
      title: isNew ? 'Nowa ścieżka audio' : 'Edycja ścieżki',
      size: 'md',
      body,
      actions: [
        { label: 'Anuluj', onClick: (h) => h.close() },
        { label: isNew ? 'Dodaj ścieżkę' : 'Zapisz', variant: 'primary', onClick: (h) => {
          const v = readForm(body);
          const data = {
            name: v.name || `${CATS[v.cat].pl} — ${proj.scenes.find((s) => s.id === v.sceneId)?.title || 'bez sceny'}`,
            cat: v.cat, sceneId: v.sceneId || null, characterId: v.characterId || null, voiceId: v.voiceId || null,
            line: v.line, duration: Number(v.duration) || 0, volume: Number(v.volume), status: v.status,
          };
          if (isNew) {
            proj.audio.tracks.push({ ...track, ...data });
          } else {
            Object.assign(track, data);
          }
          touch('audio');
          logActivity({ kind: 'audio', icon: 'audio', text: isNew ? `Dodano ścieżkę „${data.name}”` : `Zaktualizowano ścieżkę „${data.name}”` });
          h.close();
          renderContent();
          updateMissing();
          toast(isNew ? 'Ścieżka dodana.' : 'Ścieżka zapisana.', { kind: 'ok' });
        } },
      ],
    });
    $('[data-modal-upload]', body)?.addEventListener('click', async () => {
      await uploadRecording(track);
      m.close();
      renderContent();
      updateMissing();
    });
    $('[data-modal-play]', body)?.addEventListener('click', () => {
      if (track.src) play({ id: track.id, src: track.src, title: track.name, subtitle: track.cat, peaks: track.peaks });
      else toast('Brak nagrania.', { kind: 'error' });
    });
  }

  async function uploadRecording(track) {
    if (!track) return;
    const files = await pickFiles({ accept: 'audio/*' });
    if (!files?.length) return;
    if (files[0].size > 6 * 1024 * 1024) { toast('Maksymalny rozmiar pliku audio: 6 MB.', { kind: 'error' }); return; }
    track.src = await readFileAsDataURL(files[0]);
    track.peaks = await peaksFromFile(files[0], 56);
    track.duration = await durationFromFile(files[0]) || track.duration;
    track.status = 'ready';
    touch('audio');
    logActivity({ kind: 'audio', icon: 'upload', text: `Wgrano nagranie: ${track.name}` });
    renderContent();
    updateMissing();
    toast('Nagranie wgrane.', { kind: 'ok' });
  }

  /* -------------------------------------------------------------- mixer ---- */
  let mixer = null;
  function openMixer(sceneId) {
    const sid = sceneId || proj.scenes[0]?.id;
    const scene = proj.scenes.find((s) => s.id === sid);
    if (!scene) { toast('Brak scen.', { kind: 'error' }); return; }
    const tracks = proj.audio.tracks.filter((t) => t.sceneId === scene.id && t.src);
    if (!tracks.length) {
      toast('Ta scena nie ma jeszcze żadnych nagrań do miksu.', { kind: 'error', timeout: 2600 });
      return;
    }
    const body = document.createElement('div');
    body.innerHTML = html`
      <div class="mixer">
        <div class="mixer__head">
          <div><span class="eyebrow">MIKS SCENY ${scene.number}</span><h3 style="margin:2px 0">${esc(scene.title)}</h3></div>
          <div class="subbar__spacer" style="flex:1"></div>
          <button class="btn btn--primary btn--sm" type="button" data-mix-play>${icon('play')} Odtwórz miks</button>
          <button class="btn btn--sm" type="button" data-mix-stop>${icon('stop')} Stop</button>
        </div>
        <div class="mixer__body" data-mixer-tracks>
          ${tracks.map((t) => html`<div class="chan" data-chan="${t.id}">
            <div class="chan__head"><span class="chan__dot chan__dot--${t.cat}"></span><strong>${esc(t.name)}</strong><span class="badge badge--sm">${CATS[t.cat]?.pl}</span></div>
            <div class="chan__wave">${waveformHTML(t.peaks, { count: 60 })}</div>
            <div class="chan__ctl">
              <label class="chan__mute"><input type="checkbox" data-mute="${t.id}" checked> odsłuch</label>
              <input class="chan__vol" type="range" min="0" max="1" step="0.05" value="${t.volume ?? 0.85}" data-vol="${t.id}" aria-label="Głośność">
              <span class="chan__time">${fmtClock(t.duration)}</span>
            </div>
          </div>`).join('')}
        </div>
        <div class="mixer__foot"><span class="tiny faint">Odsłuch wielościeżkowy startuje równolegle (web-audio / HTMLAudio). Czas sceny: ${fmtClock(tracks.reduce((m, t) => Math.max(m, t.duration || 0), 0))}.</span></div>
      </div>
    `;
    const m = openModal({
      title: 'Miks sceny',
      subtitle: `${tracks.length} aktywnych ścieżek · synchronizacja odtwarzania`,
      size: 'xl',
      body,
      actions: [{ label: 'Zamknij', onClick: (h) => { mixer?.stop(); mixer = null; h.close(); } }],
    });
    mixer = new PreviewMixer();
    const items = tracks.map((t) => ({ id: t.id, src: t.src, volume: t.volume ?? 0.85, offset: t.offset || 0, duration: t.duration }));
    mixer.prepare(items, {
      onTime: (time) => {
        $$('[data-chan]', body).forEach((el) => el.classList.toggle('is-live', !el.querySelector('[data-mute]').checked));
        const label = $('.mixer__foot span', body);
        if (label) label.textContent = `Pozycja: ${fmtClock(time)} · odsłuch wielościeżkowy`;
      },
      onEnd: () => {
        $$('[data-chan]', body).forEach((el) => el.classList.remove('is-live'));
        toast('Miks zakończony.', { timeout: 1400 });
      },
    });
    $('[data-mix-play]', body).addEventListener('click', async () => {
      $$('[data-mute]', body).forEach((cb) => mixer.setMuted?.(cb.dataset.mute, !cb.checked));
      await mixer.play();
    });
    $('[data-mix-stop]', body).addEventListener('click', () => mixer?.stop());
    $$('[data-vol]', body).forEach((slider) => slider.addEventListener('input', () => mixer.setVolume(slider.dataset.vol, Number(slider.value))));
    $$('[data-mute]', body).forEach((cb) => cb.addEventListener('change', () => mixer.setMuted(cb.dataset.mute, !cb.checked)));
  }

  function exportMissingPDF() {
    const missing = proj.audio.tracks.filter((t) => t.status === 'missing');
    const blocks = [
      { type: 'title', text: 'Lista nagrań do wykonania' },
      { type: 'subtitle', text: `${proj.title} · ${new Date().toLocaleDateString('pl-PL')}` },
      { type: 'rule' },
      { type: 'table', head: ['Kategoria', 'Nazwa', 'Scena', 'Postać', 'Czas'], rows: missing.map((t) => {
        const s = proj.scenes.find((x) => x.id === t.sceneId);
        return [CATS[t.cat]?.pl || t.cat, t.name, s ? `#${s.number} ${s.title}` : '—', proj.characters.find((c) => c.id === t.characterId)?.name || '—', fmtClock(t.duration || 0)];
      }) },
      { type: 'note', text: 'Wygenerowano lokalnie w STORY STUDIO. Dane przykładowe, jeśli dotyczą projektu demo.' },
    ];
    import('../export/exporters.js').then(({ exportPDF }) => exportPDF(blocks, `${safeName(proj.title)}-nagrania-do-wykonania.pdf`, { title: 'Lista nagrań', footer: proj.title, meta: 'STORY STUDIO' }).then(() => toast('PDF zapisany.', { kind: 'ok' })));
  }

  /* -------------------------------------------------------------- wiring --- */
  function syncTabs() {
    $$('[data-tab]', root).forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === tab)));
  }
  $$('[data-tab]', root).forEach((b) => b.addEventListener('click', () => { tab = b.dataset.tab; syncTabs(); renderContent(); }));
  $('[data-au="new"]', root)?.addEventListener('click', () => openTrackModal(null, activeScene));
  $('[data-au="newvoice"]', root)?.addEventListener('click', newVoiceFlow);
  $('[data-au="missing-export"]', root)?.addEventListener('click', exportMissingPDF);
  $('[data-au="mixer"]', root)?.addEventListener('click', () => openMixer(activeScene));
  $('[data-au="export"]', root)?.addEventListener('click', (e) => {
    contextMenu([
      { label: 'Lista ścieżek audio (CSV)', icon: 'download', onClick: () => { exportCSV(audioListRows(proj), `${safeName(proj.title)}-audio.csv`); toast('CSV zapisany.', { kind: 'ok' }); } },
      { label: 'Lista nagrań do wykonania (PDF)', icon: 'download', onClick: exportMissingPDF },
      { label: 'Pamięć zajęta przez audio', icon: 'info', onClick: () => toast(`Wszystkie dane projektu: ${fmtBytes(usageBytes().total)} (localStorage).`, { timeout: 4000 }) },
    ], { anchor: e.currentTarget, align: 'end' });
  });

  ctx.setSubbar(html`
    <span class="badge">${proj.audio.tracks.length} ścieżek</span>
    <span class="badge">${proj.audio.tracks.filter((t) => t.status === 'missing').length} do nagrania</span>
    <div class="divider--v"></div>
    <button class="btn btn--sm btn--quiet" type="button" data-au="globalplay">${icon('play')} Odtwórz wszystkie gotowe</button>
    <div class="subbar__spacer"></div>
    <a class="btn btn--sm btn--quiet" href="#/scenes">${icon('scenes')} Sceny</a>
    <a class="btn btn--sm btn--quiet" href="#/media">${icon('library')} Multimedia</a>
  `);
  $('[data-au="globalplay"]')?.addEventListener('click', () => {
    const queue = proj.audio.tracks.filter((t) => t.src).map((t) => ({ id: t.id, src: t.src, title: t.name, subtitle: t.cat, peaks: t.peaks, duration: t.duration }));
    if (!queue.length) { toast('Brak nagrań w projekcie.', { kind: 'error' }); return; }
    play(queue[0], queue);
    toast(`Odtwarzanie ${queue.length} ścieżek w kolejności.`, { kind: 'ok' });
  });

  renderContent();
}
