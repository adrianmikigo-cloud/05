// Image Prompt Studio — compose prompts from real project data, with
// platform presets and a negative prompt. Nothing is sent anywhere.

import { icon } from '../icons.js';
import { esc, raw, toast, copyText, formValues, openModal } from '../ui.js';
import { allEpisodes, findEpisode, findScene, focusEpisode } from '../model.js';
import { mutate } from '../state.js';
import { buildImagePrompt } from '../generators.js';
import { buildConsistencySentence } from './characters.js';
import { pageHead, card, btn, empty, field, hydrateThumbs, openAssetPicker } from './_shared.js';
import { routeTo } from '../app.js';
import { fillTemplate, templateVars } from '../utils.js';
import { uid } from '../model.js';

const PLATFORMS = [
  { id: 'general', label: 'General / any tool' },
  { id: 'google-flow', label: 'Google Flow' },
  { id: 'dreamina', label: 'Dreamina' },
];

const NEGATIVE_DEFAULT = 'text, watermark, logo, extra fingers, extra limbs, distorted face, inconsistent outfit, photorealistic, blurry, low contrast';

export default {
  async render(root, { project: p, params }) {
    const episodes = allEpisodes(p);
    const episode = params.episode ? findEpisode(p, params.episode)?.episode ?? focusEpisode(p) : focusEpisode(p);
    const scene = params.scene ? findScene(p, params.scene)?.scene : episode?.scenes?.[0];
    const character = p.characters[0];
    const location = p.locations.find((l) => l.id === scene?.locationId) ?? p.locations[0];
    const platform = params.platform ?? 'google-flow';

    const composer = {
      style: p.style,
      character: character ? `${character.name} the ${character.species?.toLowerCase() || 'character'}` : '',
      expression: scene?.shots?.[0]?.expression || 'neutral, readable',
      action: scene?.shots?.[0]?.action || scene?.summary?.slice(0, 80) || '',
      location: location ? `${location.name}, ${location.timeOfDay} lighting` : '',
      lighting: location?.lighting ?? 'warm key light',
      camera: scene?.shots?.[0]?.shotSize || 'Medium shot',
      extra: '',
    };

    root.innerHTML = `
      ${pageHead({
        title: 'Image Prompt Studio',
        sub: 'Compose the prompt here, copy it into your image tool, bring the result back into the library.',
        actions: btn('Open prompt library', { href: '#/prompts', iconName: 'terminal', variant: 'ghost' }),
      })}

      <div class="callout callout--warn">${icon('alert', 16)}<div><b>No generation happens in this app.</b> The studio writes the prompt; your image tool makes the picture. Pasted results are tracked by asset id so the pipeline knows which frame is real.</div></div>

      <div class="prompt-layout">
        <div class="stack">
          ${card({
            title: 'Compose',
            actions: `<div class="segmented segmented--small">${PLATFORMS.map((pl) => `<button type="button" class="${pl.id === platform ? 'is-active' : ''}" data-platform="${pl.id}">${esc(pl.label)}</button>`).join('')}</div>`,
            body: `
              <form class="form-grid form-grid--two" data-compose-form>
                ${field({ label: 'Art style', name: 'style', value: composer.style, rows: 2, attrs: 'class="span-2"' })}
                ${field({ label: 'Character', name: 'character', value: composer.character })}
                ${field({ label: 'Expression', name: 'expression', value: composer.expression })}
                ${field({ label: 'Action', name: 'action', value: composer.action })}
                ${field({ label: 'Location', name: 'location', value: composer.location })}
                ${field({ label: 'Lighting', name: 'lighting', value: composer.lighting })}
                ${field({ label: 'Camera / shot size', name: 'camera', value: composer.camera })}
                ${field({ label: 'Extra details', name: 'extra', value: '', placeholder: 'props, weather, crowd…', attrs: 'class="span-2"' })}
                ${field({ label: 'Negative prompt', name: 'negative', value: NEGATIVE_DEFAULT, rows: 2, attrs: 'class="span-2"' })}
              </form>
              <div class="card__foot-inline">
                ${btn('Build prompt', { action: 'build', variant: 'primary', size: 'sm', iconName: 'sparkles' })}
                ${btn('Use character profile', { action: 'use-profile', variant: 'ghost', size: 'sm', iconName: 'shield' })}
                ${btn('Reset', { action: 'reset', variant: 'ghost', size: 'sm' })}
              </div>`,
          })}

          ${card({
            title: 'Result',
            sub: 'Copy this text into Google Flow, Dreamina or any image tool.',
            actions: `${btn('Copy prompt', { action: 'copy', variant: 'primary', size: 'sm', iconName: 'copy' })}
                      ${btn('Copy negative', { action: 'copy-negative', variant: 'ghost', size: 'sm' })}`,
            body: `
              <pre class="prompt-out" id="prompt-output">${esc(composerPreview(composer, platform))}</pre>
              <div class="prompt-out__meta" id="prompt-meta"></div>
              <div class="card__foot-inline">
                ${btn('Save as prompt', { action: 'save-prompt', variant: 'ghost', size: 'sm', iconName: 'save' })}
                ${btn('Log in prompt history', { action: 'log', variant: 'ghost', size: 'sm' })}
                ${btn('Bring a result into the library', { action: 'attach-result', variant: 'ghost', size: 'sm', iconName: 'upload' })}
              </div>`,
          })}

          ${card({
            title: 'Prompt history',
            sub: 'Everything you have composed for this project.',
            flush: true,
            body: (p.promptHistory ?? []).length ? `
              <div class="history-list">
                ${p.promptHistory.slice(0, 12).map((h) => `
                  <div class="history-row">
                    <span class="history-row__kind">${esc(h.kind)}</span>
                    <div><b>${esc(h.label)}</b><span>${esc((h.text ?? '').slice(0, 120))}${h.text?.length > 120 ? '…' : ''}</span></div>
                    <button class="icon-btn icon-btn--tiny" data-action="copy-history" data-id="${esc(h.id)}" title="Copy">${icon('copy', 12)}</button>
                  </div>`).join('')}
              </div>` : `<p class="muted" style="padding:14px">No prompts logged yet.</p>`,
          })}
        </div>

        <div class="stack">
          ${card({
            title: 'Target shot',
            sub: scene ? `${episode?.name} · ${scene.name}` : 'No scene selected',
            body: `
              <label class="field">
                <span class="field__label">Episode</span>
                <select class="input" data-episode-select>
                  ${episodes.map((ep) => `<option value="${esc(ep.id)}" ${ep.id === episode?.id ? 'selected' : ''}>EP${String(ep.number).padStart(2, '0')} · ${esc(ep.name)}</option>`).join('')}
                </select>
              </label>
              <label class="field">
                <span class="field__label">Scene</span>
                <select class="input" data-scene-select>
                  ${(episode?.scenes ?? []).map((s) => `<option value="${esc(s.id)}" ${s.id === scene?.id ? 'selected' : ''}>${String(s.number).padStart(2, '0')} · ${esc(s.name)}</option>`).join('')}
                </select>
              </label>
              ${scene ? `
                <div class="mini-grid" style="margin-top:10px">
                  <div><span>Shots</span><b>${scene.shots.length}</b></div>
                  <div><span>Prompts set</span><b>${scene.shots.filter((s) => s.imagePrompt).length}</b></div>
                  <div><span>Frames attached</span><b>${scene.shots.filter((s) => s.imageAssetId).length}</b></div>
                  <div><span>Approved</span><b>${scene.shots.filter((s) => s.approved).length}</b></div>
                </div>` : ''}`,
          })}

          ${card({
            title: 'Platform presets',
            body: `<div class="preset-list">
              ${PLATFORMS.map((pl) => `
                <button class="preset ${pl.id === platform ? 'is-active' : ''}" data-platform="${pl.id}">
                  <b>${esc(pl.label)}</b>
                  <span>${esc({
                    general: 'Balanced sentence order, negative prompt appended.',
                    'google-flow': 'Subject first, reference image attached, style tokens last.',
                    dreamina: 'Style tokens first, stable seed between frames.',
                  }[pl.id])}</span>
                </button>`).join('')}
            </div>`,
          })}

          ${scene ? card({
            title: 'Shot prompt sheet',
            flush: true,
            body: `
              <div class="sheet">
                ${scene.shots.map((shot) => `
                  <div class="sheet__row">
                    <div class="sheet__head">
                      <span class="mono">SH${String(shot.number).padStart(2, '0')}</span>
                      <span class="sheet__frame" data-thumb="${esc(shot.imageAssetId ?? '')}">${!shot.imageAssetId ? icon('image', 12) : ''}</span>
                      ${shot.approved ? `<span class="dot dot--green"></span>` : `<span class="dot dot--yellow"></span>`}
                    </div>
                    <textarea class="input input--code input--tight" rows="2" data-shot-prompt="${esc(shot.id)}" placeholder="Image prompt for this shot…">${esc(shot.imagePrompt)}</textarea>
                    <div class="sheet__actions">
                      ${btn('Attach frame', { action: 'attach-frame', variant: 'ghost', size: 'sm', attrs: `data-shot="${esc(shot.id)}"` })}
                    </div>
                  </div>`).join('')}
              </div>
              <div class="card__foot-inline">${btn('Save shot prompts', { action: 'save-shot-prompts', variant: 'primary', size: 'sm', iconName: 'save' })}</div>`,
          }) : ''}
        </div>
      </div>`;

    hydrateThumbs(root);

    const updateOutput = () => {
      const values = formValues(root.querySelector('[data-compose-form]'));
      const built = buildImagePrompt({ ...values, platform });
      const out = root.querySelector('#prompt-output');
      if (out) out.textContent = built.prompt + (built.negative ? `\n\nNegative prompt: ${built.negative}` : '');
      const meta = root.querySelector('#prompt-meta');
      if (meta) {
        meta.innerHTML = `
          <span>${values.character ? esc(values.character.split(' the ')[0]) : 'no character'}</span>
          <span>${esc(values.camera || 'no camera')}</span>
          <span>${PLATFORMS.find((x) => x.id === platform)?.label}</span>
          ${built.note ? `<em>${esc(built.note)}</em>` : ''}`;
      }
    };
    updateOutput();

    root.addEventListener('input', (event) => {
      if (event.target.closest('[data-compose-form]')) updateOutput();
    });

    root.addEventListener('change', (event) => {
      if (event.target.matches('[data-episode-select]')) routeTo('image-prompts', { episode: event.target.value, platform });
      if (event.target.matches('[data-scene-select]')) routeTo('image-prompts', { episode: episode?.id ?? '', scene: event.target.value, platform });
    });

    root.addEventListener('click', (event) => {
      const platformBtn = event.target.closest('[data-platform]');
      if (platformBtn) {
        routeTo('image-prompts', { episode: episode?.id ?? '', scene: scene?.id ?? '', platform: platformBtn.dataset.platform });
        return;
      }
      const actionEl = event.target.closest('[data-action]');
      if (!actionEl) return;
      const action = actionEl.dataset.action;
      const values = formValues(root.querySelector('[data-compose-form]'));

      if (action === 'build') { updateOutput(); toast('Prompt rebuilt from the fields', 'success', 1400); }
      if (action === 'reset') routeTo('image-prompts', { episode: episode?.id ?? '', scene: scene?.id ?? '', platform });
      if (action === 'use-profile' && character) {
        formValues(root.querySelector('[data-compose-form]'));
        const area = root.querySelector('[name="character"]');
        area.value = buildConsistencySentence(character);
        updateOutput();
        toast('Character consistency sentence applied', 'success');
      }
      if (action === 'copy') {
        copyText(root.querySelector('#prompt-output').textContent, 'Prompt copied');
      }
      if (action === 'copy-negative') copyText(values.negative, 'Negative prompt copied');
      if (action === 'log') {
        const text = root.querySelector('#prompt-output').textContent;
        mutate((proj) => {
          proj.promptHistory.unshift({
            id: uid('history'), at: new Date().toISOString(), kind: 'image',
            label: scene ? `${scene.name} — ${values.camera}` : 'Composed prompt',
            text,
          });
          proj.promptHistory = proj.promptHistory.slice(0, 60);
        });
        toast('Added to prompt history', 'success');
        routeTo('image-prompts', { episode: episode?.id ?? '', scene: scene?.id ?? '', platform });
      }
      if (action === 'copy-history') {
        const item = (p.promptHistory ?? []).find((h) => h.id === actionEl.dataset.id);
        if (item) copyText(item.text, 'History entry copied');
      }
      if (action === 'save-prompt') {
        openModal({
          title: 'Save this prompt',
          size: 'sm',
          render: () => `<label class="field"><span class="field__label">Prompt name</span><input class="input" data-name value="${esc(scene ? `${scene.name} — ${values.camera}` : 'Untitled prompt')}"></label>`,
          onMount: (api, modalRoot) => {
            api.setFooter(`<button class="btn btn--ghost" data-cancel>Cancel</button><button class="btn btn--primary" data-ok>Save to library</button>`);
            modalRoot.querySelector('[data-cancel]').addEventListener('click', () => api.close(null));
            modalRoot.querySelector('[data-ok]').addEventListener('click', () => {
              const name = modalRoot.querySelector('[data-name]').value.trim();
              mutate((proj) => {
                proj.prompts.push({
                  id: uid('prompt'), name: name || 'Untitled prompt', category: 'image', platform,
                  template: values.style ? `${values.style}. {character}. Expression: {expression}.` : '{style}. {character}. {action}. {location}',
                  variables: [], tags: ['saved-from-composer'], example: root.querySelector('#prompt-output').textContent, createdAt: new Date().toISOString(),
                });
              });
              api.close(true);
              toast('Saved to the prompt library', 'success');
            });
          },
        });
      }
      if (action === 'attach-result') {
        openModal({
          title: 'Bring a generated image into the library',
          size: 'md',
          render: () => `
            <div class="callout callout--info">${icon('info', 15)}<div>File picker, then link it to ${esc(scene?.name ?? 'the project')}. The file is stored in this browser only.</div></div>
            <label class="field" style="margin-top:12px">
              <span class="field__label">Image file</span>
              <input class="input" type="file" accept="image/*" data-result-file>
            </label>
            <label class="field">
              <span class="field__label">Link to shot</span>
              <select class="input" data-result-shot>
                <option value="">— just the library —</option>
                ${(scene?.shots ?? []).map((shot) => `<option value="${esc(shot.id)}">SH${String(shot.number).padStart(2, '0')} · ${esc(shot.description.slice(0, 48))}</option>`).join('')}
              </select>
            </label>`,
          onMount: (api, modalRoot) => {
            api.setFooter(`<button class="btn btn--ghost" data-cancel>Cancel</button><button class="btn btn--primary" data-ok>Import image</button>`);
            modalRoot.querySelector('[data-cancel]').addEventListener('click', () => api.close(null));
            modalRoot.querySelector('[data-ok]').addEventListener('click', async () => {
              const file = modalRoot.querySelector('[data-result-file]').files[0];
              if (!file) { toast('Choose an image file first', 'error'); return; }
              const { ingestFile } = await import('./_shared.js');
              const asset = await ingestFile(file, { folder: 'IMAGES', links: { sceneId: scene?.id ?? null } });
              const shotId = modalRoot.querySelector('[data-result-shot]').value;
              if (shotId && asset) {
                mutate((proj) => {
                  const found = findScene(proj, scene.id);
                  const shot = found?.scene.shots.find((s) => s.id === shotId);
                  if (!shot) return false;
                  shot.imageAssetId = asset.id;
                  return true;
                });
              }
              api.close(asset);
              toast('Image imported and linked', 'success');
              routeTo('image-prompts', { episode: episode?.id ?? '', scene: scene?.id ?? '', platform });
            });
          },
        });
      }
      if (action === 'attach-frame') {
        openAssetPicker({
          title: 'Attach a frame to this shot',
          onPick: (assetId) => {
            mutate((proj) => {
              const found = findScene(proj, scene.id);
              const shot = found?.scene.shots.find((s) => s.id === actionEl.dataset.shot);
              if (!shot) return false;
              shot.imageAssetId = assetId;
              return true;
            });
            toast('Frame attached', 'success', 1400);
          },
        });
      }
      if (action === 'save-shot-prompts' && scene) {
        const prompts = [...root.querySelectorAll('[data-shot-prompt]')].reduce((acc, node) => {
          acc[node.dataset.shotPrompt] = node.value;
          return acc;
        }, {});
        mutate((proj) => {
          const found = findScene(proj, scene.id);
          if (!found) return false;
          for (const shot of found.scene.shots) if (prompts[shot.id] != null) shot.imagePrompt = prompts[shot.id];
          return true;
        });
        toast('Shot prompts saved', 'success');
      }
    });
  },
};

function composerPreview(values, platform) {
  const built = buildImagePrompt({ ...values, platform });
  return built.prompt + (built.negative ? `\n\nNegative prompt: ${built.negative}` : '');
}

/** Fill a stored prompt template from the current project — used by the library. */
export function fillFromProject(p, template) {
  const vars = templateVars(template);
  const values = {};
  const character = p.characters[0];
  const location = p.locations[0];
  const episode = allEpisodes(p)[0];
  const scene = episode?.scenes?.[0];
  const defaults = {
    style: p.style,
    character: character ? `${character.name} the ${character.species}` : '',
    expression: scene?.shots?.[0]?.expression ?? 'neutral',
    action: scene?.shots?.[0]?.action ?? '',
    location: location?.name ?? '',
    timeOfDay: location?.timeOfDay ?? 'day',
    colors: location?.colors ?? '',
    camera: scene?.shots?.[0]?.shotSize ?? 'Medium shot',
    lighting: location?.lighting ?? '',
    duration: scene?.shots?.[0]?.duration ?? 3,
    fps: p.fps,
    motion: scene?.shots?.[0]?.animationNotes ?? 'double take',
    subject: scene?.name ?? '',
    series: p.series[0]?.name ?? p.name,
    characters: p.characters.map((c) => c.name).join(', '),
    template: 'Unexpected Twist',
    hero: p.characters[0]?.name ?? '',
    goal: 'save the shop',
    obstacle: 'the guard dog',
    pitch: character?.voice?.pitch ?? 'medium',
    tone: character?.voice?.tone ?? '',
    accent: character?.voice?.accent ?? 'neutral',
    speed: character?.voice?.speed ?? 'normal',
    emotion: character?.voice?.emotion ?? '',
    line: 'I have a plan.',
  };
  for (const key of vars) values[key] = defaults[key] ?? '';
  return { filled: fillTemplate(template, values), missing: vars.filter((v) => defaults[v] == null) };
}
