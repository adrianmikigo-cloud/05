// Story Generator — structure templates filled from the project's own data.
// Nothing here claims to be AI output: the UI says "template" everywhere.

import { icon } from '../icons.js';
import { esc, raw, toast, openModal, formValues, copyText } from '../ui.js';
import {
  STORY_TEMPLATES, BEAT_KEYS, BEAT_LABEL, buildStoryOutline, outlineToText, SCENE_BEAT_TEMPLATES,
} from '../generators.js';
import { makeStory, uid } from '../model.js';
import { mutate } from '../state.js';
import { pageHead, card, btn, empty, field, confirmDelete } from './_shared.js';
import { routeTo } from '../app.js';
import { parseList, rng, pick } from '../utils.js';

export default {
  async render(root, { project: p, params }) {
    const stories = p.stories ?? [];
    const selected = params.story ? stories.find((s) => s.id === params.story) : stories[0];
    const templateId = params.template ?? selected?.structure ?? 'unexpected-twist';
    const seed = Number(params.seed ?? 7);

    root.innerHTML = `
      ${pageHead({
        title: 'Story Generator',
        sub: 'Structure templates filled with your cast and locations. Every line is editable — nothing is generated off-device.',
        actions: btn('New story', { action: 'new', iconName: 'plus', variant: 'primary' }),
      })}

      <div class="callout callout--info">${icon('info', 16)}<div><b>How this works.</b> You choose a structure, the studio fills the beats from your characters and locations, and you edit the result. It is a writing worksheet, not an AI model — no request ever leaves the browser.</div></div>

      <div class="story-layout">
        <aside class="stack">
          ${card({
            title: 'Stories',
            flush: true,
            body: stories.length ? `<div class="story-list">
              ${stories.map((s) => `
                <button class="story-item ${selected?.id === s.id ? 'is-active' : ''}" data-story="${esc(s.id)}">
                  <b>${esc(s.title)}</b>
                  <span>${esc(STORY_TEMPLATES[s.structure]?.name ?? s.structure)}</span>
                </button>`).join('')}
            </div>` : `<p class="muted" style="padding:14px">No stories saved yet.</p>`,
          })}

          ${card({
            title: 'Structure',
            body: `
              <div class="template-list">
                ${Object.entries(STORY_TEMPLATES).map(([id, tpl]) => `
                  <button class="template ${id === templateId ? 'is-active' : ''}" data-template="${esc(id)}">
                    <b>${esc(tpl.name)}</b>
                    <span>${tpl.shape.length} beats · ${tpl.shape.map((b) => BEAT_LABEL[b]).slice(0, 4).join(' → ')}${tpl.shape.length > 4 ? ' → …' : ''}</span>
                  </button>`).join('')}
              </div>`,
          })}
        </aside>

        <div class="stack">
          ${card({
            title: 'Build a beat sheet',
            sub: 'Inputs are prefilled from the project. Change anything.',
            body: `
              <form class="form-grid" data-story-form>
                ${field({ label: 'Title', name: 'title', value: selected?.title ?? 'New story', required: true })}
                ${field({ label: 'Logline', name: 'logline', value: selected?.logline ?? '', rows: 2 })}
                ${field({ label: 'Hero', name: 'hero', value: p.characters[0]?.name ?? '', options: ['', ...p.characters.map((c) => c.name)] })}
                ${field({ label: 'Sidekick', name: 'sidekick', value: p.characters[1]?.name ?? '', options: ['', ...p.characters.map((c) => c.name)] })}
                ${field({ label: 'Rival', name: 'rival', value: p.characters[2]?.name ?? '', options: ['', ...p.characters.map((c) => c.name)] })}
                ${field({ label: 'Location', name: 'location', value: p.locations[0]?.name ?? '', options: ['', ...p.locations.map((l) => l.name)] })}
                ${field({ label: 'Goal', name: 'goal', value: 'save the pizzeria before midnight', placeholder: 'what do they want?' })}
                ${field({ label: 'The object', name: 'object', value: 'a dented steel tray', placeholder: 'the thing everyone wants' })}
                ${field({ label: 'The prop', name: 'prop', value: 'a very loud wheelbarrow' })}
                ${field({ label: 'Stakes', name: 'stakes', value: 'the shop closes for good' })}
              </form>
              <div class="seed-row">
                <label class="field"><span class="field__label">Seed</span><input class="input input--tiny" type="number" name="seed" value="${seed}"></label>
                ${btn('Re-roll beats', { action: 'reroll', variant: 'ghost', size: 'sm', iconName: 'wand' })}
                ${btn('Create beat sheet', { action: 'generate', variant: 'primary', size: 'sm', iconName: 'sparkles' })}
              </div>
              <p class="muted" style="font-size:12px;margin-top:8px">The same seed and inputs always produce the same beats, so a beat sheet is reproducible.</p>`,
          })}

          ${selected ? renderStoryEditor(selected) : empty('Nothing selected', 'Pick a story on the left or create a beat sheet above.')}
        </div>
      </div>`;

    root.addEventListener('click', (event) => {
      const actionEl = event.target.closest('[data-action]');
      const storyEl = event.target.closest('[data-story]');
      const templateEl = event.target.closest('[data-template]');
      if (storyEl && !actionEl) { routeTo('story', { story: storyEl.dataset.story }); return; }
      if (templateEl && !actionEl) { routeTo('story', { template: templateEl.dataset.template }); return; }
      if (!actionEl) return;
      const action = actionEl.dataset.action;
      const form = root.querySelector('[data-story-form]');
      const values = form ? formValues(form) : {};
      const seedInput = root.querySelector('[name="seed"]');
      const currentSeed = Number(seedInput?.value ?? seed);

      if (action === 'reroll') {
        const next = Math.floor(Math.random() * 999999);
        routeTo('story', { template: templateId, seed: next, ...(selected ? { story: selected.id } : {}) });
      }

      if (action === 'generate') {
        const built = buildStoryOutline({
          templateId, seed: currentSeed,
          hero: values.hero, sidekick: values.sidekick, rival: values.rival,
          location: values.location, object: values.object, prop: values.prop,
          goal: values.goal, stakes: values.stakes,
        });
        const created = mutate((proj) => {
          const story = makeStory({
            id: uid('story'), title: values.title?.trim() || 'Untitled story', logline: values.logline,
            structure: templateId, outline: built.outline,
            promptUsed: `${STORY_TEMPLATES[templateId].name} template · seed ${currentSeed}`,
          });
          proj.stories = proj.stories ?? [];
          proj.stories.push(story);
          return story;
        });
        toast('Beat sheet created from template', 'success');
        if (created) routeTo('story', { story: created.id, template: templateId, seed: currentSeed });
      }

      if (!selected) return;

      if (action === 'save-beats') {
        const editor = root.querySelector('[data-beat-form]');
        const beatValues = editor ? formValues(editor) : {};
        mutate((proj) => {
          const story = proj.stories.find((s) => s.id === selected.id);
          if (!story) return false;
          for (const key of BEAT_KEYS) if (beatValues[key] != null) story.outline[key] = beatValues[key];
          story.logline = beatValues.logline ?? story.logline;
          story.title = beatValues.title ?? story.title;
          return true;
        });
        toast('Beats saved', 'success');
      }
      if (action === 'copy-outline') copyText(outlineToText(selected.outline, selected), 'Outline copied as text');
      if (action === 'delete-story') {
        confirmDelete({
          title: `Delete “${selected.title}”?`,
          message: 'Only the story worksheet is removed. Episodes pointing at it keep their scenes.',
          onConfirm: () => {
            mutate((proj) => {
              proj.stories = proj.stories.filter((s) => s.id !== selected.id);
              for (const series of proj.series) for (const season of series.seasons) for (const episode of season.episodes) {
                if (episode.storyId === selected.id) episode.storyId = null;
              }
            });
            toast('Story deleted', 'success');
            routeTo('story', {});
          },
        });
      }
      if (action === 'scene-beats') openSceneBeatDialog(p, selected);
      if (action === 'to-episode') openAttachDialog(p, selected);
    });
  },
};

function renderStoryEditor(story) {
  return `
    ${card({
      title: story.title,
      sub: `${STORY_TEMPLATES[story.structure]?.name ?? story.structure} · ${story.promptUsed || 'manual'}`,
      actions: `${btn('Copy outline', { action: 'copy-outline', variant: 'ghost', size: 'sm', iconName: 'copy' })}
                ${btn('Scene beats', { action: 'scene-beats', variant: 'ghost', size: 'sm', iconName: 'list' })}
                <button class="icon-btn icon-btn--danger" data-action="delete-story" title="Delete story">${icon('trash', 14)}</button>`,
      body: `
        <form data-beat-form class="beat-form">
          ${field({ label: 'Title', name: 'title', value: story.title })}
          ${field({ label: 'Logline', name: 'logline', value: story.logline, rows: 2 })}
          ${BEAT_KEYS.map((key) => `
            <label class="beat">
              <span class="beat__label">${esc(BEAT_LABEL[key])}</span>
              <textarea class="input" name="${key}" rows="2" placeholder="Write the ${BEAT_LABEL[key].toLowerCase()}…">${esc(story.outline?.[key] ?? '')}</textarea>
            </label>`).join('')}
        </form>
        <div class="card__foot-inline">
          ${btn('Save beats', { action: 'save-beats', variant: 'primary', size: 'sm', iconName: 'save' })}
          ${btn('Attach to an episode', { action: 'to-episode', variant: 'ghost', size: 'sm', iconName: 'film' })}
        </div>`,
    })}`;
}

function openSceneBeatDialog(p, story) {
  const locations = p.locations.map((l) => l.name);
  openModal({
    title: 'Scene beats for this story',
    subtitle: 'A short sequence you can paste into the Script Editor.',
    size: 'md',
    render: () => `
      <form class="form-grid" data-beat-scene-form>
        ${field({ label: 'Scene template', name: 'template', value: 'meet-and-greet', options: Object.entries(SCENE_BEAT_TEMPLATES).map(([id, t]) => ({ value: id, label: t.name })) })}
        ${field({ label: 'Location', name: 'location', value: locations[0] ?? '', options: ['', ...locations] })}
        ${field({ label: 'Characters (comma separated)', name: 'cast', value: p.characters.slice(0, 2).map((c) => c.name).join(', ') })}
        ${field({ label: 'Seed', name: 'seed', value: '11', type: 'number' })}
      </form>
      <div class="beat-preview" data-preview>
        <p class="muted">Choose a template and press preview.</p>
      </div>`,
    onMount: (api, root) => {
      const form = root.querySelector('[data-beat-scene-form]');
      const preview = root.querySelector('[data-preview]');
      const build = () => {
        const values = formValues(form);
        const tpl = SCENE_BEAT_TEMPLATES[values.template];
        const random = rng(Number(values.seed) || 1);
        const lines = tpl.beats.map((beat) => beat
          .replace('{LOCATION}', values.location || 'the location')
          .replace('{PROP}', pick(random, ['wheelbarrow', 'stepladder', 'frying pan', 'milk crate']))
          .replace('{RIVAL}', p.characters[2]?.name ?? 'the rival'));
        preview.innerHTML = `<ol>${lines.map((line) => `<li>${esc(line)}</li>`).join('')}</ol>
          <p class="muted" style="font-size:12px">Cast: ${esc(values.cast || 'none')} · Scene purpose: ${esc(pick(random, ['Establish', 'Escalate', 'Reveal']))}</p>`;
        return lines;
      };
      form.addEventListener('change', build);
      build();
      api.setFooter(`
        <button class="btn btn--ghost" data-cancel>Close</button>
        <button class="btn btn--primary" data-insert>Append to script</button>`);
      root.querySelector('[data-cancel]').addEventListener('click', () => api.close(null));
      root.querySelector('[data-insert]').addEventListener('click', () => {
        const lines = build();
        mutate((proj) => {
          const target = proj.series[0]?.seasons[0]?.episodes[0];
          if (!target) return false;
          target.script ??= { scenes: [] };
          target.script.scenes.push({
            id: uid('script'), heading: `${outlineset(story)} — new scene`, body: lines.join('\n'), characters: formValues(form).cast,
          });
          return true;
        });
        api.close(true);
        toast('Scene beats appended to the first episode script', 'success');
      });
      void story;
    },
  });
}

const outlineset = (story) => story.title;

function openAttachDialog(p, story) {
  const episodes = p.series.flatMap((s) => s.seasons.flatMap((se) => se.episodes.map((e) => ({ ...e, seriesName: s.name }))));
  openModal({
    title: 'Attach story to an episode',
    size: 'sm',
    render: () => episodes.length ? `
      <form class="form-grid" data-attach-form>
        ${field({ label: 'Episode', name: 'episodeId', value: '', options: episodes.map((e) => ({ value: e.id, label: `EP${String(e.number).padStart(2, '0')} · ${e.name}` })) })}
      </form>` : `<p class="muted">No episodes yet.</p>`,
    onMount: (api, root) => {
      api.setFooter(`<button class="btn btn--ghost" data-cancel>Cancel</button><button class="btn btn--primary" data-ok ${episodes.length ? '' : 'disabled'}>Attach</button>`);
      root.querySelector('[data-cancel]').addEventListener('click', () => api.close(null));
      root.querySelector('[data-ok]').addEventListener('click', () => {
        const values = formValues(root.querySelector('[data-attach-form]'));
        mutate((proj) => {
          for (const series of proj.series) for (const season of series.seasons) for (const episode of season.episodes) {
            if (episode.id === values.episodeId) {
              episode.storyId = story.id;
              if (!episode.description) episode.description = story.logline;
              return true;
            }
          }
          return false;
        });
        api.close(true);
        toast('Story attached to the episode', 'success');
        routeTo('episodes', { episode: values.episodeId });
      });
    },
  });
}
