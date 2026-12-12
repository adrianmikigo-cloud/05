// Voice & Audio — voice profiles, a dialogue manager, and an audio library with
// licensing metadata. Recorded clips are real files, stored locally.

import { icon } from '../icons.js';
import { esc, raw, toast, formValues, openModal } from '../ui.js';
import { allEpisodes, findEpisode, findScene, uid, nowIso, focusEpisode } from '../model.js';
import { mutate } from '../state.js';
import { VOICE_PRESETS, ACCENTS, PITCHES, SPEEDS, DIALOGUE_TEMPLATES } from '../generators.js';
import { pageHead, card, btn, empty, field, hydrateThumbs, dropzone, wireDropzones, ingestFile } from './_shared.js';
import { routeTo } from '../app.js';
import { blobUrl } from '../store.js';
import { formatBytes, formatDuration, pad2 } from '../utils.js';
import { project } from '../state.js';

const LICENSES = ['Original recording', 'Commissioned', 'Royalty-free', 'Creative Commons BY', 'Creative Commons BY-SA', 'Purchased library', 'Public domain', 'Unknown — do not publish'];

export default {
  async render(root, { project: p, params }) {
    const episodes = allEpisodes(p);
    const episode = params.episode ? findEpisode(p, params.episode)?.episode ?? focusEpisode(p) : focusEpisode(p);
    const scene = params.scene ? findScene(p, params.scene)?.scene : episode?.scenes?.[0];
    const audioAssets = p.assets.filter((a) => a.kind === 'audio');
    const lines = (episode?.scenes ?? []).flatMap((sc) => (sc.audio?.dialogue ?? []).map((line) => ({ scene: sc, line })));
    const recorded = lines.filter((x) => x.line.assetId).length;

    root.innerHTML = `
      ${pageHead({
        title: 'Voice & Audio',
        sub: `${p.characters.length} voice profiles · ${lines.length} dialogue lines · ${recorded} recorded · ${audioAssets.length} audio assets`,
        actions: btn('Upload audio', { action: 'upload', iconName: 'upload', variant: 'primary' }),
      })}

      <div class="two-col">
        <div class="stack">
          ${card({
            title: 'Voice profile library',
            sub: 'A voice is data: pitch, tone, accent, speed, emotion. Apply it to every line.',
            body: p.characters.length ? `
              <div class="voice-cards">
                ${p.characters.map((c) => {
                  const voice = c.voice ?? {};
                  return `
                    <article class="voice-card">
                      <header>
                        <span class="voice-card__avatar" data-thumb="${esc(c.primaryReferenceId ?? '')}">${!c.primaryReferenceId ? esc(c.name.slice(0, 1)) : ''}</span>
                        <div><b>${esc(c.name)}</b><span>${esc(voice.tone || 'no tone set')}</span></div>
                        <button class="icon-btn" data-action="edit-voice" data-character="${esc(c.id)}" title="Edit voice">${icon('edit', 13)}</button>
                      </header>
                      <div class="voice-card__tags">
                        <span class="mini-chip">${esc(voice.pitch ?? '—')}</span>
                        <span class="mini-chip">${esc(voice.speed ?? '—')}</span>
                        <span class="mini-chip">${esc(voice.accent ?? '—')}</span>
                        <span class="mini-chip">${esc(voice.emotion ?? '—')}</span>
                      </div>
                      <p>${esc(voice.reference || 'No direction notes.')}</p>
                      <div class="voice-card__foot">
                        ${btn('Test line', { action: 'test-line', variant: 'ghost', size: 'sm', attrs: `data-character="${esc(c.id)}"` })}
                        <span class="muted">${(lines.filter((l) => (episode?.scenes ?? []).some((s) => s.audio?.dialogue?.some((dl) => dl.characterId === c.id)))).length} lines this episode</span>
                      </div>
                    </article>`;
                }).join('')}
              </div>` : `<p class="muted">No characters yet.</p>`,
          })}

          ${card({
            title: 'Dialogue manager',
            sub: episode ? `EP${String(episode.number).padStart(2, '0')} · ${episode.name}` : 'No episode',
            actions: episode ? btn('Add line', { action: 'add-line', variant: 'ghost', size: 'sm', iconName: 'plus' }) : '',
            flush: true,
            body: lines.length ? `
              <div class="dialogue-table">
                ${lines.map(({ scene: sc, line }) => {
                  const character = p.characters.find((c) => c.id === line.characterId);
                  const asset = p.assets.find((a) => a.id === line.assetId);
                  return `
                    <div class="dialogue-row ${line.assetId ? 'is-recorded' : ''}">
                      <span class="dialogue-row__scene">${String(sc.number).padStart(2, '0')}</span>
                      <div class="dialogue-row__body">
                        <b>${esc(character?.name ?? 'Unknown')}</b>
                        <span>${esc(line.text)}</span>
                        ${asset ? `<em class="dialogue-row__asset">${icon('music', 11)} ${esc(asset.name)} · ${esc(asset.license ?? 'no license recorded')}</em>` : ''}
                      </div>
                      <div class="dialogue-row__actions">
                        ${line.assetId ? `<button class="icon-btn" data-action="play" data-asset="${esc(line.assetId)}" title="Play">${icon('play', 12)}</button>` : ''}
                        <button class="icon-btn" data-action="assign-clip" data-line="${esc(line.id)}" title="Assign a clip">${icon('upload', 12)}</button>
                        <button class="icon-btn icon-btn--danger" data-action="delete-line" data-line="${esc(line.id)}" title="Delete line">${icon('trash', 12)}</button>
                      </div>
                    </div>`;
                }).join('')}
              </div>
              <div class="card__foot-inline">
                <span class="muted">${recorded} of ${lines.length} lines recorded (${lines.length ? Math.round((recorded / lines.length) * 100) : 0}%)</span>
              </div>` : `<p class="muted" style="padding:16px">No dialogue lines yet. Add lines or import them from the storyboard.</p>`,
          })}

          ${card({
            title: 'Audio library',
            sub: `${audioAssets.length} files · licensing metadata kept with each one`,
            flush: true,
            actions: dropzonePeek('audio-lib'),
            body: audioAssets.length ? `
              <div class="audio-list">
                ${audioAssets.map((asset) => `
                  <div class="audio-row">
                    <button class="audio-row__play" data-action="play" data-asset="${esc(asset.id)}">${icon('play', 13)}</button>
                    <div class="audio-row__body">
                      <b>${esc(asset.name)}</b>
                      <span>${esc(asset.kind)} · ${formatBytes(asset.size)} · ${esc(asset.license ?? 'license not set')}</span>
                    </div>
                    <button class="icon-btn" data-action="edit-audio" data-asset="${esc(asset.id)}" title="Edit metadata">${icon('edit', 13)}</button>
                  </div>`).join('')}
              </div>` : `<p class="muted" style="padding:16px">No audio yet. Upload a WAV or MP3, or record a voice memo on your phone and drop it here.</p>`,
          })}

          ${dropzone({ id: 'audio-lib-full', label: 'Drop audio files', hint: 'WAV, MP3, OGG, M4A', folder: 'AUDIO', accept: 'audio/*' })}
        </div>

        <div class="stack">
          ${card({
            title: 'Voice presets',
            body: `<div class="preset-list">
              ${VOICE_PRESETS.map((preset) => `
                <button class="preset" data-action="apply-preset" data-preset="${esc(preset.id)}">
                  <b>${esc(preset.name)}</b>
                  <span>${esc(preset.tone)} · ${esc(preset.pitch)} · ${esc(preset.speed)}</span>
                </button>`).join('')}
            </div>
            <p class="muted" style="font-size:12px;margin-top:10px">Applying a preset copies the values onto the selected character's profile — it does not synthesise audio.</p>`,
          })}

          ${card({
            title: 'Dialogue helper',
            sub: 'Template exchanges you can adapt.',
            body: `<div class="dialogue-templates">
              ${Object.entries(DIALOGUE_TEMPLATES).map(([id, linesTpl]) => `
                <div class="dialogue-template">
                  <b>${esc(id.replace(/-/g, ' '))}</b>
                  ${linesTpl.map((line) => `<span>${esc(line)}</span>`).join('')}
                  <button class="chip" data-action="use-template" data-template="${esc(id)}">Use structure</button>
                </div>`).join('')}
            </div>`,
          })}

          ${card({
            title: 'Licensing',
            sub: 'Every audio asset should carry a license before publishing.',
            body: `
              <div class="callout ${audioAssets.some((a) => !a.license) ? 'callout--warn' : 'callout--ok'}">
                ${icon(audioAssets.some((a) => !a.license) ? 'alert' : 'check', 15)}
                <div>${audioAssets.filter((a) => !a.license).length} of ${audioAssets.length} assets have no license recorded.</div>
              </div>
              <ul class="license-list">${LICENSES.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>`,
          })}
        </div>
      </div>

      <audio id="studio-audio" hidden></audio>`;

    hydrateThumbs(root);
    wireDropzones(root);

    root.addEventListener('click', (event) => {
      const actionEl = event.target.closest('[data-action]');
      if (!actionEl) return;
      const action = actionEl.dataset.action;

      if (action === 'upload') root.querySelector('[data-drop-input="audio-lib-full"]')?.click();
      if (action === 'play') {
        const asset = p.assets.find((a) => a.id === actionEl.dataset.asset);
        if (!asset) return;
        void playAsset(asset);
      }
      if (action === 'edit-voice') openVoiceEditor(p, actionEl.dataset.character);
      if (action === 'test-line') {
        const character = p.characters.find((c) => c.id === actionEl.dataset.character);
        if (!character) return;
        openModal({
          title: `Test line — ${character.name}`,
          size: 'sm',
          render: () => `
            <p class="modal__text">Read this aloud to check the voice direction:</p>
            <blockquote class="quote">${esc(character.catchphrases?.split('·')[0]?.trim() || 'I have a plan.')}</blockquote>
            <dl class="defs">
              <div class="def"><dt>Pitch</dt><dd>${esc(character.voice?.pitch)}</dd></div>
              <div class="def"><dt>Tone</dt><dd>${esc(character.voice?.tone || '—')}</dd></div>
              <div class="def"><dt>Speed</dt><dd>${esc(character.voice?.speed)}</dd></div>
              <div class="def"><dt>Accent</dt><dd>${esc(character.voice?.accent)}</dd></div>
            </dl>
            <p class="muted" style="font-size:12px">This app cannot speak. It writes the direction; you perform or synthesise it elsewhere.</p>`,
          onMount: (api) => api.setFooter(`<button class="btn btn--ghost" data-close>Close</button>`),
        });
      }
      if (action === 'apply-preset') {
        const preset = VOICE_PRESETS.find((x) => x.id === actionEl.dataset.preset);
        if (!preset) return;
        openModal({
          title: 'Apply voice preset',
          size: 'sm',
          render: () => `<label class="field"><span class="field__label">Character</span>
            <select class="input" data-char>${p.characters.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select></label>`,
          onMount: (api, modalRoot) => {
            api.setFooter(`<button class="btn btn--ghost" data-cancel>Cancel</button><button class="btn btn--primary" data-ok>Apply</button>`);
            modalRoot.querySelector('[data-cancel]').addEventListener('click', () => api.close(null));
            modalRoot.querySelector('[data-ok]').addEventListener('click', () => {
              const id = modalRoot.querySelector('[data-char]').value;
              mutate((proj) => {
                const c = proj.characters.find((x) => x.id === id);
                if (!c) return false;
                c.voice = { ...c.voice, ...preset, id: undefined };
                return true;
              });
              api.close(true);
              toast(`Preset “${preset.name}” applied`, 'success');
            });
          },
        });
      }
      if (action === 'add-line') openAddLineDialog(p, episode, scene);
      if (action === 'assign-clip') openAssignClip(p, actionEl.dataset.line);
      if (action === 'delete-line') {
        const lineId = actionEl.dataset.line;
        mutate((proj) => {
          for (const series of proj.series) for (const season of series.seasons) for (const ep of season.episodes) {
            for (const sc of ep.scenes ?? []) {
              sc.audio.dialogue = (sc.audio.dialogue ?? []).filter((l) => l.id !== lineId);
            }
          }
          return true;
        });
        toast('Dialogue line deleted', 'success', 1500);
      }
      if (action === 'edit-audio') openAudioMeta(p, actionEl.dataset.asset);
      if (action === 'use-template') {
        const tpl = DIALOGUE_TEMPLATES[actionEl.dataset.template];
        if (!tpl) return;
        const cast = p.characters.slice(0, 2);
        mutate((proj) => {
          const target = findEpisode(proj, episode?.id)?.episode;
          const targetScene = target?.scenes[0];
          if (!targetScene) return false;
          targetScene.audio ??= { music: '', sfx: '', dialogue: [] };
          targetScene.audio.dialogue ??= [];
          for (const lineText of tpl) {
            const name = lineText.split(':')[0];
            const character = cast.find((c) => c.name.toUpperCase() === name) ?? cast[0];
            targetScene.audio.dialogue.push({
              id: uid('line'), characterId: character?.id ?? null,
              text: lineText.slice(name.length + 2),
              shotId: null, assetId: null, take: '', duration: null, notes: 'From template',
            });
          }
          return true;
        });
        toast('Template lines added to the first scene', 'success');
      }
    });
  },
};

function dropzonePeek(id) {
  return `<button class="icon-btn" data-drop-target="${id}" title="Upload audio">${icon('upload', 14)}</button>`;
}

async function playAsset(asset) {
  const audio = document.getElementById('studio-audio');
  if (!audio) return;
  const url = asset.dataUrl || await blobUrl(asset.storageId);
  if (!url) { toast('That file is missing from storage', 'error'); return; }
  if (audio.src === url && !audio.paused) { audio.pause(); return; }
  audio.src = url;
  audio.play().catch(() => toast('The browser blocked playback — click again', 'error'));
}

function openVoiceEditor(p, characterId) {
  const c = p.characters.find((x) => x.id === characterId);
  if (!c) return;
  const voice = c.voice ?? {};
  openModal({
    title: `Voice — ${c.name}`,
    size: 'md',
    render: () => `
      <form class="form-grid" data-voice-form>
        ${field({ label: 'Voice name', name: 'name', value: voice.name })}
        ${field({ label: 'Pitch', name: 'pitch', value: voice.pitch, options: PITCHES })}
        ${field({ label: 'Speed', name: 'speed', value: voice.speed, options: SPEEDS })}
        ${field({ label: 'Accent', name: 'accent', value: voice.accent, options: ACCENTS })}
        ${field({ label: 'Tone', name: 'tone', value: voice.tone, placeholder: 'warm, dry, raspy' })}
        ${field({ label: 'Default emotion', name: 'emotion', value: voice.emotion })}
        ${field({ label: 'Direction notes', name: 'reference', value: voice.reference, rows: 3, attrs: 'class="span-2"' })}
      </form>`,
    onMount: (api, root) => {
      api.setFooter(`<button class="btn btn--ghost" data-cancel>Cancel</button><button class="btn btn--primary" data-ok>Save voice</button>`);
      root.querySelector('[data-cancel]').addEventListener('click', () => api.close(null));
      root.querySelector('[data-ok]').addEventListener('click', () => {
        const values = formValues(root.querySelector('[data-voice-form]'));
        mutate((proj) => {
          const target = proj.characters.find((x) => x.id === characterId);
          if (!target) return false;
          target.voice = { ...target.voice, ...values };
          return true;
        });
        api.close(true);
        toast('Voice profile saved', 'success');
      });
    },
  });
}

function openAddLineDialog(p, episode, scene) {
  const scenes = episode?.scenes ?? [];
  openModal({
    title: 'Add a dialogue line',
    size: 'md',
    render: () => `
      <form class="form-grid" data-line-form>
        ${field({ label: 'Scene', name: 'sceneId', value: scene?.id ?? scenes[0]?.id ?? '', options: scenes.map((s) => ({ value: s.id, label: `${s.number} · ${s.name}` })) })}
        ${field({ label: 'Character', name: 'characterId', value: '', options: p.characters.map((c) => ({ value: c.id, label: c.name })) })}
        ${field({ label: 'Line', name: 'text', value: '', rows: 3, attrs: 'class="span-2"', placeholder: 'What do they say?' })}
      </form>`,
    onMount: (api, root) => {
      api.setFooter(`<button class="btn btn--ghost" data-cancel>Cancel</button><button class="btn btn--primary" data-ok>Add line</button>`);
      root.querySelector('[data-cancel]').addEventListener('click', () => api.close(null));
      root.querySelector('[data-ok]').addEventListener('click', () => {
        const values = formValues(root.querySelector('[data-line-form]'));
        if (!values.text.trim()) { toast('Write the line first', 'error'); return; }
        mutate((proj) => {
          const found = findScene(proj, values.sceneId);
          if (!found) return false;
          found.scene.audio ??= { music: '', sfx: '', dialogue: [] };
          found.scene.audio.dialogue ??= [];
          found.scene.audio.dialogue.push({
            id: uid('line'), characterId: values.characterId, text: values.text.trim(),
            shotId: null, assetId: null, take: '', duration: null, notes: '',
          });
          return true;
        });
        api.close(true);
        toast('Dialogue line added', 'success');
      });
    },
  });
}

function openAssignClip(p, lineId) {
  const audio = p.assets.filter((a) => a.kind === 'audio');
  openModal({
    title: 'Assign a recorded clip',
    size: 'sm',
    render: () => audio.length ? `
      <label class="field"><span class="field__label">Audio asset</span>
        <select class="input" data-asset>${audio.map((a) => `<option value="${esc(a.id)}">${esc(a.name)} · ${esc(a.license ?? 'no license')}</option>`).join('')}</select>
      </label>
      <p class="muted" style="font-size:12px;margin-top:8px">Upload the file in the audio library first.</p>`
      : `<p class="muted">No audio assets yet. Upload a recording first.</p>`,
    onMount: (api, root) => {
      api.setFooter(`<button class="btn btn--ghost" data-cancel>Cancel</button><button class="btn btn--primary" data-ok ${audio.length ? '' : 'disabled'}>Assign</button>`);
      root.querySelector('[data-cancel]').addEventListener('click', () => api.close(null));
      root.querySelector('[data-ok]').addEventListener('click', () => {
        const assetId = root.querySelector('[data-asset]')?.value;
        mutate((proj) => {
          for (const series of proj.series) for (const season of series.seasons) for (const ep of season.episodes) {
            for (const sc of ep.scenes ?? []) {
              const line = (sc.audio?.dialogue ?? []).find((l) => l.id === lineId);
              if (line) { line.assetId = assetId; return true; }
            }
          }
          return false;
        });
        api.close(true);
        toast('Clip assigned to the line', 'success');
      });
    },
  });
}

function openAudioMeta(p, assetId) {
  const asset = p.assets.find((a) => a.id === assetId);
  if (!asset) return;
  openModal({
    title: `Audio metadata — ${asset.name}`,
    size: 'md',
    render: () => `
      <form class="form-grid" data-meta-form>
        ${field({ label: 'Name', name: 'name', value: asset.name })}
        ${field({ label: 'License', name: 'license', value: asset.license ?? '', options: [{ value: '', label: '— not set —' }, ...LICENSES] })}
        ${field({ label: 'Source / credit', name: 'credit', value: asset.credit ?? '', placeholder: 'studio name, pack name, URL' })}
        ${field({ label: 'Duration (seconds)', name: 'duration', value: asset.duration ?? '', type: 'number' })}
        ${field({ label: 'Notes', name: 'description', value: asset.description, rows: 2, attrs: 'class="span-2"' })}
      </form>
      <div class="callout callout--warn" style="margin-top:10px">${icon('alert', 15)}<div>Publishing a track without a recorded license is the fastest way to get a video struck. Fill this in.</div></div>`,
    onMount: (api, root) => {
      api.setFooter(`<button class="btn btn--ghost" data-cancel>Cancel</button><button class="btn btn--primary" data-ok>Save</button>`);
      root.querySelector('[data-cancel]').addEventListener('click', () => api.close(null));
      root.querySelector('[data-ok]').addEventListener('click', () => {
        const values = formValues(root.querySelector('[data-meta-form]'));
        mutate((proj) => {
          const target = proj.assets.find((a) => a.id === assetId);
          if (!target) return false;
          target.name = values.name.trim() || target.name;
          target.license = values.license;
          target.credit = values.credit;
          target.duration = values.duration ? Number(values.duration) : null;
          target.description = values.description;
          return true;
        });
        api.close(true);
        toast('Metadata saved', 'success');
      });
    },
  });
}

export { ingestFile };
