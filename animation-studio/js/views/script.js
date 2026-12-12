// Script Editor — scene-by-scene screenplay text with shot-level dialogue.

import { icon } from '../icons.js';
import { esc, raw, toast, openModal, formValues } from '../ui.js';
import { allEpisodes, findEpisode, focusEpisode } from '../model.js';
import { mutate } from '../state.js';
import { pageHead, card, btn, empty, field } from './_shared.js';
import { routeTo } from '../app.js';
import { download } from '../utils.js';

export default {
  async render(root, { project: p, params }) {
    const episodes = allEpisodes(p);
    const selected = params.episode ? findEpisode(p, params.episode)?.episode ?? focusEpisode(p) : focusEpisode(p);

    root.innerHTML = `
      ${pageHead({
        title: 'Script Editor',
        sub: 'Screenplay text lives beside the scenes, so the script and the storyboard cannot drift apart.',
        actions: selected ? `${btn('Export screenplay', { action: 'export', iconName: 'download', variant: 'ghost' })}${btn('Open storyboard', { action: 'storyboard', iconName: 'board2', variant: 'primary' })}` : '',
      })}

      <div class="script-layout">
        <aside class="stack">
          ${card({
            title: 'Episodes',
            flush: true,
            body: `<div class="script-list">
              ${episodes.map((ep) => `
                <button class="script-ep ${selected?.id === ep.id ? 'is-active' : ''}" data-episode="${esc(ep.id)}">
                  <span class="script-ep__num">EP${String(ep.number).padStart(2, '0')}</span>
                  <span class="script-ep__name">${esc(ep.name)}</span>
                  <span class="script-ep__scenes">${(ep.scenes ?? []).length}</span>
                </button>`).join('')}
            </div>`,
          })}
          ${selected ? card({
            title: 'Script stats',
            body: `<dl class="defs">
              <div class="def"><dt>Pages (approx)</dt><dd>${estimatePages(selected)}</dd></div>
              <div class="def"><dt>Words</dt><dd>${countWords(selected)}</dd></div>
              <div class="def"><dt>Dialogue lines</dt><dd>${countDialogue(selected)}</dd></div>
              <div class="def"><dt>Characters speaking</dt><dd>${speakingCharacters(p, selected)}</dd></div>
            </dl>`,
          }) : ''}
        </aside>

        <div class="stack">
          ${selected ? renderScript(p, selected) : empty('No episodes', 'Create an episode to write a script.')}
        </div>
      </div>`;

    root.addEventListener('click', (event) => {
      const ep = event.target.closest('[data-episode]');
      if (ep && !event.target.closest('[data-action]')) { routeTo('script', { episode: ep.dataset.episode }); return; }
      const actionEl = event.target.closest('[data-action]');
      if (!actionEl || !selected) return;
      const action = actionEl.dataset.action;

      if (action === 'storyboard') routeTo('storyboard', { episode: selected.id });
      if (action === 'export') {
        download(`${slug(selected.name)}-screenplay.txt`, buildScreenplay(p, selected), 'text/plain');
        toast('Screenplay exported', 'success');
      }
      if (action === 'add-block') {
        mutate((proj) => {
          const ep = findEpisode(proj, selected.id)?.episode;
          if (!ep) return false;
          ep.script ??= { scenes: [] };
          ep.script.scenes.push({ id: `script_${Date.now().toString(36)}`, heading: 'INT. NEW SCENE — DAY', body: '', characters: '' });
          return true;
        });
      }
      if (action === 'delete-block') {
        const id = actionEl.dataset.id;
        mutate((proj) => {
          const ep = findEpisode(proj, selected.id)?.episode;
          if (!ep?.script) return false;
          ep.script.scenes = ep.script.scenes.filter((b) => b.id !== id);
          return true;
        });
      }
      if (action === 'sync-from-scenes') {
        mutate((proj) => {
          const ep = findEpisode(proj, selected.id)?.episode;
          if (!ep) return false;
          ep.script ??= { scenes: [] };
          const existing = new Set(ep.script.scenes.map((b) => b.sceneId));
          for (const scene of ep.scenes ?? []) {
            if (existing.has(scene.id)) continue;
            const cast = (scene.characterIds ?? []).map((id) => proj.characters.find((c) => c.id === id)?.name).filter(Boolean);
            const dialogue = (scene.shots ?? []).filter((s) => s.dialogue).map((s) => s.dialogue).join('\n');
            ep.script.scenes.push({
              id: `script_${scene.id}`,
              heading: `${scene.continuity?.toLowerCase().includes('interior') ? 'INT' : 'EXT'}. ${proj.locations.find((l) => l.id === scene.locationId)?.name?.toUpperCase() ?? 'LOCATION'} — ${scene.name.toUpperCase()}`,
              body: `${scene.summary}\n\n${dialogue}`,
              sceneId: scene.id,
              characters: cast.join(', '),
            });
          }
          return true;
        });
        toast('Missing scenes pulled in from the storyboard', 'success');
      }
      if (action === 'save-script') {
        const values = collectScript(root);
        mutate((proj) => {
          const ep = findEpisode(proj, selected.id)?.episode;
          if (!ep?.script) return false;
          for (const block of ep.script.scenes) {
            if (values[`heading_${block.id}`] != null) block.heading = values[`heading_${block.id}`];
            if (values[`body_${block.id}`] != null) block.body = values[`body_${block.id}`];
            if (values[`characters_${block.id}`] != null) block.characters = values[`characters_${block.id}`];
          }
          return true;
        });
        toast('Script saved', 'success');
      }
      if (action === 'add-scene-line') {
        const sceneId = actionEl.dataset.scene;
        mutate((proj) => {
          const found = findEpisode(proj, selected.id);
          const scene = found?.episode.scenes.find((s) => s.id === sceneId);
          if (!scene) return false;
          scene.shots.push({
            id: `sh_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`,
            number: scene.shots.length + 1, description: '', cameraAngle: 'Eye level', shotSize: 'Medium shot',
            characterIds: scene.characterIds, action: '', expression: '', dialogue: '', sfx: '',
            duration: 3, animationNotes: '', imagePrompt: '', animationPrompt: '',
            imageAssetId: null, animationAssetId: null, approved: false,
          });
          return true;
        });
      }
    });
  },
};

function collectScript(root) {
  const out = {};
  root.querySelectorAll('[data-script-field]').forEach((node) => { out[node.dataset.scriptField] = node.value; });
  return out;
}

function renderScript(p, ep) {
  const blocks = ep.script?.scenes ?? [];
  return `
    ${card({
      className: 'script-paper',
      title: `${ep.name} — screenplay`,
      sub: 'Write here, or sync headings from the storyboard scenes below.',
      actions: `${btn('Sync from scenes', { action: 'sync-from-scenes', variant: 'ghost', size: 'sm', iconName: 'link' })}
                ${btn('Save script', { action: 'save-script', variant: 'primary', size: 'sm', iconName: 'save' })}`,
      body: `
        ${blocks.length ? blocks.map((block) => `
          <div class="script-block">
            <div class="script-block__tools">
              <button class="icon-btn icon-btn--tiny icon-btn--danger" data-action="delete-block" data-id="${esc(block.id)}" title="Delete block">${icon('trash', 12)}</button>
            </div>
            <input class="input input--heading" placeholder="INT. LOCATION — DAY" value="${esc(block.heading)}" data-script-field="heading_${esc(block.id)}">
            <div class="script-block__cast">
              <input class="input input--ghost" placeholder="Characters in this block" value="${esc(block.characters ?? '')}" data-script-field="characters_${esc(block.id)}">
            </div>
            <textarea class="input input--screenplay" rows="6" placeholder="Action, then dialogue in ALL CAPS: NAME: line…" data-script-field="body_${esc(block.id)}">${esc(block.body)}</textarea>
          </div>`).join('') : `<div class="script-empty"><p>No script blocks yet.</p></div>`}
        <div class="script-block__add">
          ${btn('Add scene block', { action: 'add-block', variant: 'ghost', size: 'sm', iconName: 'plus' })}
        </div>`,
    })}

    ${card({
      title: 'Dialogue from the storyboard',
      sub: 'Live view of every line already assigned to a shot. Edit these in the Storyboard Studio.',
      flush: true,
      body: (ep.scenes ?? []).length ? `
        <div class="dialogue-script">
          ${ep.scenes.map((scene) => {
            const lines = (scene.shots ?? []).filter((s) => s.dialogue);
            return `
              <section class="dialogue-scene">
                <header>
                  <span class="mono">SC ${String(scene.number).padStart(2, '0')}</span>
                  <b>${esc(scene.name)}</b>
                  <button class="icon-btn" data-action="add-scene-line" data-scene="${esc(scene.id)}" title="Add shot">${icon('plus', 12)}</button>
                </header>
                ${lines.length ? lines.map((shot) => `
                  <p class="dialogue-line"><span class="dialogue-line__shot">SH${String(shot.number).padStart(2, '0')}</span>${esc(shot.dialogue)}</p>`).join('')
                  : `<p class="muted">No dialogue in this scene yet.</p>`}
              </section>`;
          }).join('')}
        </div>` : `<p class="muted" style="padding:16px">No scenes yet — build the storyboard first.</p>`,
    })}`;
}

function buildScreenplay(p, ep) {
  const lines = [
    `${p.name.toUpperCase()} — ${ep.name.toUpperCase()}`,
    `Episode ${ep.number} · ${ep.duration} min · ${p.fps} fps`,
    ''.padEnd(60, '—'),
    '',
  ];
  for (const block of ep.script?.scenes ?? []) {
    lines.push(block.heading.toUpperCase(), '');
    if (block.characters) lines.push(`Characters: ${block.characters}`, '');
    lines.push(block.body || '(no action)', '');
  }
  lines.push(''.padEnd(60, '—'), 'DIALOGUE FROM STORYBOARD', '');
  for (const scene of ep.scenes ?? []) {
    lines.push(`SCENE ${String(scene.number).padStart(2, '0')} — ${scene.name.toUpperCase()}`);
    const location = p.locations.find((l) => l.id === scene.locationId);
    if (location) lines.push(`Location: ${location.name}`);
    lines.push(scene.summary || '', '');
    for (const shot of scene.shots ?? []) {
      if (shot.dialogue) lines.push(`  [SH${String(shot.number).padStart(2, '0')}] ${shot.dialogue}`);
    }
    lines.push('');
  }
  return lines.join('\n');
}

const countWords = (ep) => (ep.script?.scenes ?? []).reduce((n, b) => n + (b.body ?? '').split(/\s+/).filter(Boolean).length, 0)
  + (ep.scenes ?? []).reduce((n, s) => n + (s.shots ?? []).filter((x) => x.dialogue).reduce((m, x) => m + x.dialogue.split(/\s+/).length, 0), 0);

const countDialogue = (ep) => (ep.scenes ?? []).reduce((n, s) => n + (s.shots ?? []).filter((x) => x.dialogue).length, 0);

const estimatePages = (ep) => {
  const words = countWords(ep);
  return Math.max(1, Math.round(words / 180));
};

const speakingCharacters = (p, ep) => {
  const names = new Set();
  for (const scene of ep.scenes ?? []) {
    for (const shot of scene.shots ?? []) {
      const match = shot.dialogue?.match(/^([A-Z][A-Z\s'.-]+):/);
      if (match) names.add(match[1].trim());
    }
  }
  for (const c of p.characters) {
    if ([...names].some((n) => n.startsWith(c.name.toUpperCase()))) names.delete([...names].find((n) => n.startsWith(c.name.toUpperCase())));
    if ((ep.scenes ?? []).some((s) => (s.shots ?? []).some((sh) => sh.dialogue?.toUpperCase().startsWith(c.name.toUpperCase())))) names.add(c.name);
  }
  return names.size;
};

const slug = (text) => String(text).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
