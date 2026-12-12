// Thumbnail Studio — compose, check legibility, attach to an episode.

import { icon } from '../icons.js';
import { esc, raw, toast, formValues, openModal, copyText } from '../ui.js';
import { allEpisodes, findEpisode, focusEpisode } from '../model.js';
import { mutate } from '../state.js';
import { pageHead, card, btn, empty, field, hydrateThumbs, openAssetPicker, dropzone, wireDropzones } from './_shared.js';
import { routeTo } from '../app.js';

const STYLES = [
  { id: 'reaction', name: 'Big reaction', note: 'One face, one emotion, one object. Nothing else.' },
  { id: 'versus', name: 'Versus / split', note: 'Two characters, a hard diagonal, opposing colours.' },
  { id: 'object', name: 'Object focus', note: 'The thing is the hero: centred, huge, lit from above.' },
  { id: 'text', name: 'Title-first', note: 'Three words maximum, half the frame, readable at 320 px.' },
];

const SAFE_ZONES = [
  { id: 'bottom', label: 'Bottom-right duration stamp', ok: (a) => a.keepBottomRightClear },
  { id: 'top', label: 'Upper third left clear for the title', ok: (a) => a.keepTopLeftClear },
];

export default {
  async render(root, { project: p, params }) {
    const episodes = allEpisodes(p);
    const episode = params.episode ? findEpisode(p, params.episode)?.episode ?? focusEpisode(p) : focusEpisode(p);
    const thumbs = p.assets.filter((a) => (a.tags ?? []).includes('thumbnail') || a.folder === 'THUMBNAILS');

    root.innerHTML = `
      ${pageHead({
        title: 'Thumbnail Studio',
        sub: 'Compose the frame, check it at small size, attach it to an episode before publishing.',
        actions: btn('Upload thumbnail', { action: 'upload', iconName: 'upload', variant: 'primary' }),
      })}

      <div class="thumb-layout">
        <div class="stack">
          ${card({
            title: 'Preview',
            sub: 'Shown at 320 px as well — if it does not read here, it will not read on YouTube.',
            body: `
              <div class="thumb-check">
                <div class="thumb-canvas" id="thumb-canvas">
                  <span class="thumb-canvas__art" data-thumb="${esc(episode?.thumbnail ?? '')}">
                    ${!episode?.thumbnail ? `<span class="thumb-canvas__empty">${icon('image', 24)}<em>No artwork attached yet</em></span>` : ''}
                  </span>
                  <div class="thumb-canvas__text" data-thumb-text>${esc(episode?.publishing?.title?.slice(0, 24) ?? 'YOUR TITLE')}</div>
                </div>
                <div class="thumb-mini">
                  <span class="thumb-mini__art" data-thumb="${esc(episode?.thumbnail ?? '')}"></span>
                  <span class="thumb-mini__meta">
                    <b>${esc(episode?.publishing?.title?.slice(0, 52) || 'Episode title preview')}</b>
                    <span>${esc(p.name)} · EP${String(episode?.number ?? 1).padStart(2, '0')}</span>
                  </span>
                </div>
              </div>
              <div class="card__foot-inline">
                ${btn('Attach artwork', { action: 'attach', variant: 'primary', size: 'sm', iconName: 'image' })}
                ${btn('Detach', { action: 'detach', variant: 'ghost', size: 'sm' })}
              </div>`,
          })}

          ${card({
            title: 'Legibility checklist',
            body: `<ul class="check-list">
              ${[
                { label: 'One clear focal point', ok: Boolean(episode?.thumbnail) },
                { label: 'Three words or fewer of text', ok: (episode?.publishing?.title ?? '').length <= 60 },
                { label: 'File attached to the episode', ok: Boolean(episode?.thumbnail) },
                { label: 'Asset exists in the library', ok: p.assets.some((a) => a.id === episode?.thumbnail) },
                { label: 'Episode has a publishing title', ok: Boolean(episode?.publishing?.title) },
              ].map((item) => `
                <li class="check-list__item ${item.ok ? 'is-ok' : 'is-missing'}">
                  <span class="check-list__box">${icon(item.ok ? 'check' : 'x', 12)}</span><span>${esc(item.label)}</span>
                </li>`).join('')}
            </ul>`,
          })}

          ${card({
            title: 'Thumbnail library',
            flush: true,
            body: thumbs.length ? `<div class="thumb-library">
              ${thumbs.map((a) => `
                <figure class="thumb-library__item ${a.id === episode?.thumbnail ? 'is-active' : ''}">
                  <span class="thumb-library__art" data-thumb="${esc(a.id)}"></span>
                  <figcaption>${esc(a.name)}</figcaption>
                  <button class="chip" data-action="use" data-asset="${esc(a.id)}">Use</button>
                </figure>`).join('')}
            </div>` : `<p class="muted" style="padding:16px">No thumbnails yet. Upload one below.</p>`,
          })}
        </div>

        <div class="stack">
          ${card({
            title: 'Composition',
            body: `<div class="style-list">
              ${STYLES.map((s) => `
                <button class="preset" data-action="prompt-style" data-style="${esc(s.id)}">
                  <b>${esc(s.name)}</b><span>${esc(s.note)}</span>
                </button>`).join('')}
            </div>`,
          })}

          ${card({
            title: 'Prompt generator',
            sub: 'Copy this into an image tool, then bring the result back.',
            body: `
              <form class="form-grid" data-thumb-prompt>
                ${field({ label: 'Subject', name: 'subject', value: episode ? `${episode.name} — key moment` : '', rows: 2 })}
                ${field({ label: 'Emotion', name: 'emotion', value: 'exaggerated surprise', options: ['exaggerated surprise', 'pure joy', 'smug confidence', 'panic', 'deadpan', 'determined'] })}
                ${field({ label: 'Text on image', name: 'text', value: '', placeholder: 'three words maximum' })}
                ${field({ label: 'Focal colours', name: 'colors', value: 'orange and violet, high contrast' })}
              </form>
              <pre class="prompt-out prompt-out--tight" data-thumb-output></pre>
              <div class="card__foot-inline">
                ${btn('Build prompt', { action: 'build-thumb-prompt', variant: 'primary', size: 'sm' })}
                ${btn('Copy', { action: 'copy-thumb-prompt', variant: 'ghost', size: 'sm', iconName: 'copy' })}
              </div>`,
          })}

          ${dropzone({ id: 'thumbnail-up', label: 'Drop a thumbnail here', hint: '1280×720 PNG or JPG', folder: 'BRANDING', links: { episodeId: episode?.id ?? null }, multiple: false, accept: 'image/*' })}
        </div>
      </div>`;

    hydrateThumbs(root);
    wireDropzones(root);
    buildThumbPrompt(root, p, episode);

    root.addEventListener('click', (event) => {
      const actionEl = event.target.closest('[data-action]');
      if (!actionEl) return;
      const action = actionEl.dataset.action;

      if (action === 'attach') {
        openAssetPicker({
          title: 'Choose thumbnail artwork',
          onPick: (assetId) => {
            mutate((proj) => {
              const ep = findEpisode(proj, episode.id)?.episode;
              if (!ep) return false;
              ep.thumbnail = assetId;
              const asset = proj.assets.find((a) => a.id === assetId);
              if (asset && !(asset.tags ?? []).includes('thumbnail')) {
                asset.tags = [...(asset.tags ?? []), 'thumbnail'];
                asset.folder = 'BRANDING';
              }
              return true;
            });
            toast('Thumbnail attached', 'success');
            routeTo('thumbnails', { episode: episode.id });
          },
        });
      }
      if (action === 'detach') {
        mutate((proj) => {
          const ep = findEpisode(proj, episode.id)?.episode;
          if (!ep) return false;
          ep.thumbnail = null;
          return true;
        });
        toast('Thumbnail detached', 'success', 1500);
      }
      if (action === 'use') {
        mutate((proj) => {
          const ep = findEpisode(proj, episode.id)?.episode;
          if (!ep) return false;
          ep.thumbnail = actionEl.dataset.asset;
          return true;
        });
        routeTo('thumbnails', { episode: episode.id });
        toast('Thumbnail attached', 'success', 1500);
      }
      if (action === 'upload') root.querySelector('[data-drop-input="thumbnail-up"]')?.click();
      if (action === 'prompt-style') {
        const style = STYLES.find((s) => s.id === actionEl.dataset.style);
        const field = root.querySelector('[name="subject"]');
        if (field && style) field.value = `${style.name}: ${style.note}`;
        buildThumbPrompt(root, p, episode);
      }
      if (action === 'build-thumb-prompt') buildThumbPrompt(root, p, episode);
      if (action === 'copy-thumb-prompt') copyText(root.querySelector('[data-thumb-output]').textContent, 'Thumbnail prompt copied');
    });

    root.addEventListener('change', (event) => {
      if (event.target.matches('[data-episode-select]')) routeTo('thumbnails', { episode: event.target.value });
    });
  },
};

function buildThumbPrompt(root, p, episode) {
  const out = root.querySelector('[data-thumb-output]');
  if (!out) return;
  const form = root.querySelector('[data-thumb-prompt]');
  const values = form ? formValues(form) : {};
  const text = [
    `${p.style}.`,
    `YouTube thumbnail, ${values.subject || 'key moment from the episode'}.`,
    `Expression: ${values.emotion || 'exaggerated'}.`,
    `High contrast, two focal colours (${values.colors || 'orange and violet'}).`,
    'Readable at 320 px wide, strong silhouette, simple background, no small details.',
    values.text ? `Leave room for the text “${values.text}”.` : 'Leave the upper third clear for a three-word title.',
    'No logos, no watermarks, no busy patterns.',
  ].join(' ');
  out.textContent = text;
}
