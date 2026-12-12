// Auto Episode — nine steps, saved after every one, resumable at any time.
//
// "Auto" here means: the wizard fills structures from templates and your own
// project data. It does not write stories with AI and it never claims to.

import { icon } from '../icons.js';
import { esc, raw, toast, formValues, openModal } from '../ui.js';
import { allEpisodes, findEpisode, makeEpisode, makeScene, makeShot, episodeProgress, focusEpisode } from '../model.js';
import { mutate } from '../state.js';
import {
  buildStoryOutline, STORY_TEMPLATES, BEAT_KEYS, BEAT_LABEL, SCENE_BEAT_TEMPLATES, buildImagePrompt,
} from '../generators.js';
import { pageHead, card, btn, empty, field, hydrateThumbs } from './_shared.js';
import { routeTo } from '../app.js';
import { uid } from '../model.js';
import { formatDuration } from '../utils.js';

const STEPS = [
  { id: 'concept', title: 'Concept', icon: 'bolt', hint: 'The one-sentence promise of the episode.' },
  { id: 'story', title: 'Story', icon: 'sparkles', hint: 'Fill a beat sheet from a structure template.' },
  { id: 'characters', title: 'Characters', icon: 'users', hint: 'Pick the cast and check they are locked.' },
  { id: 'locations', title: 'Locations', icon: 'pin', hint: 'Every scene needs a place with rules.' },
  { id: 'scenes', title: 'Scenes', icon: 'clapper', hint: 'Split the story into playable scenes.' },
  { id: 'storyboard', title: 'Storyboard', icon: 'board2', hint: 'Break scenes into shots.' },
  { id: 'prompts', title: 'Prompts', icon: 'image', hint: 'Generate image prompts for every shot.' },
  { id: 'audio', title: 'Audio', icon: 'mic', hint: 'Assign voice profiles and dialogue.' },
  { id: 'review', title: 'Review', icon: 'gauge', hint: 'Check readiness and hand off to production.' },
];

export default {
  async render(root, { project: p, params }) {
    const episodes = allEpisodes(p);
    const episode = params.episode ? findEpisode(p, params.episode)?.episode ?? focusEpisode(p) : focusEpisode(p);
    if (!episode) {
      root.innerHTML = `${pageHead({ title: 'Auto Episode', sub: 'Build an episode step by step.' })}${empty('No episode yet', 'Create an episode first, then come back.', btn('Episodes', { href: '#/series', variant: 'primary', size: 'sm' }))}`;
      return;
    }

    const wizard = episode.production?.autoWizard ?? { step: 'concept', data: {}, completed: [] };
    const step = params.step ?? wizard.step ?? 'concept';
    const stepIndex = Math.max(0, STEPS.findIndex((s) => s.id === step));
    const current = STEPS[stepIndex];
    const data = wizard.data ?? {};
    const completed = new Set(wizard.completed ?? []);

    root.innerHTML = `
      ${pageHead({
        eyebrow: `EP${String(episode.number).padStart(2, '0')} · ${episode.name}`,
        title: 'Auto Episode',
        sub: 'Nine steps. Each one saves. Close the tab and come back whenever — nothing is lost.',
        actions: `${btn('Reset wizard', { action: 'reset', iconName: 'x', variant: 'ghost' })}${btn('Open episode', { href: `#/episodes?episode=${esc(episode.id)}`, variant: 'primary' })}`,
      })}

      <div class="callout callout--info">${icon('info', 16)}<div><b>What “auto” means here.</b> The wizard fills structures from templates and the data you already stored. It is not an AI writer — you stay the author, the studio keeps the bookkeeping.</div></div>

      <div class="wizard">
        <nav class="wizard__steps">
          ${STEPS.map((s, index) => `
            <button class="wizard__step ${s.id === step ? 'is-current' : ''} ${completed.has(s.id) ? 'is-done' : ''}" data-step="${s.id}">
              <span class="wizard__num">${completed.has(s.id) ? icon('check', 12) : index + 1}</span>
              <span class="wizard__label">${esc(s.title)}</span>
            </button>`).join('')}
        </nav>

        <section class="wizard__panel">
          <header class="wizard__head">
            <div>
              <span class="page-head__eyebrow">Step ${stepIndex + 1} of ${STEPS.length}</span>
              <h2>${esc(current.title)}</h2>
              <p>${esc(current.hint)}</p>
            </div>
            <div class="wizard__progress">
              <div class="progress"><span class="progress__track"><span class="progress__fill" style="width:${Math.round((completed.size / STEPS.length) * 100)}%"></span></span><span class="progress__label">${completed.size}/${STEPS.length}</span></div>
            </div>
          </header>
          <div class="wizard__body" data-wizard-body>
            ${renderStep(step, p, episode, data)}
          </div>
          <footer class="wizard__foot">
            <button class="btn btn--ghost" data-action="prev" ${stepIndex === 0 ? 'disabled' : ''}>${icon('arrowLeft', 14)}<span>Back</span></button>
            <div class="wizard__foot-right">
              ${stepIndex < STEPS.length - 1 ? `<button class="btn btn--ghost" data-action="skip">Skip</button>` : ''}
              <button class="btn btn--primary" data-action="next">${stepIndex === STEPS.length - 1 ? 'Finish' : 'Save & continue'}${icon('arrowRight', 14)}</button>
            </div>
          </footer>
        </section>
      </div>`;

    hydrateThumbs(root);

    root.addEventListener('click', (event) => {
      const stepBtn = event.target.closest('[data-step]');
      if (stepBtn) { saveStep(root, p, episode, step, { silent: true }); routeTo('auto-episode', { episode: episode.id, step: stepBtn.dataset.step }); return; }

      const actionEl = event.target.closest('[data-action]');
      if (!actionEl) return;
      const action = actionEl.dataset.action;

      if (action === 'prev') {
        saveStep(root, p, episode, step, { silent: true });
        routeTo('auto-episode', { episode: episode.id, step: STEPS[Math.max(0, stepIndex - 1)].id });
      }
      if (action === 'skip') routeTo('auto-episode', { episode: episode.id, step: STEPS[Math.min(STEPS.length - 1, stepIndex + 1)].id });
      if (action === 'next') {
        const ok = saveStep(root, p, episode, step);
        if (ok === false) return;
        if (stepIndex === STEPS.length - 1) {
          mutate((proj) => {
            const ep = findEpisode(proj, episode.id)?.episode;
            if (!ep) return false;
            ep.status = 'storyboard';
            ep.production ??= {};
            ep.production.autoWizard = { ...(ep.production.autoWizard ?? {}), completed: [...new Set([...(ep.production.autoWizard?.completed ?? []), 'review'])], finishedAt: new Date().toISOString() };
            return true;
          });
          toast('Wizard complete — episode is ready for production', 'success');
          routeTo('episodes', { episode: episode.id });
          return;
        }
        routeTo('auto-episode', { episode: episode.id, step: STEPS[Math.min(STEPS.length - 1, stepIndex + 1)].id });
      }
      if (action === 'reset') {
        mutate((proj) => {
          const ep = findEpisode(proj, episode.id)?.episode;
          if (!ep) return false;
          ep.production = { ...ep.production, autoWizard: null };
          return true;
        });
        toast('Wizard reset — the episode content is untouched', 'success');
        routeTo('auto-episode', { episode: episode.id, step: 'concept' });
      }
      if (action === 'generate-story') {
        const values = formValues(root.querySelector('[data-story-step]'));
        const built = buildStoryOutline({
          templateId: values.template, seed: Number(values.seed) || 1,
          hero: values.hero, sidekick: values.sidekick, rival: values.rival, location: values.location,
          object: values.object, prop: values.prop, goal: values.goal, stakes: values.stakes,
        });
        mutate((proj) => {
          const ep = findEpisode(proj, episode.id)?.episode;
          if (!ep) return false;
          ep.production ??= {};
          ep.production.autoWizard ??= { step: 'story', data: {}, completed: [] };
          ep.production.autoWizard.data = { ...(ep.production.autoWizard.data ?? {}), outline: built.outline, templateName: built.templateName, seed: Number(values.seed) || 1 };
          return true;
        });
        toast('Beat sheet built from template', 'success');
        routeTo('auto-episode', { episode: episode.id, step: 'story' });
      }
      if (action === 'generate-scenes') {
        const values = formValues(root.querySelector('[data-scenes-step]'));
        const count = Math.max(1, Math.min(12, Number(values.count) || 4));
        const template = SCENE_BEAT_TEMPLATES[values.template] ?? SCENE_BEAT_TEMPLATES['meet-and-greet'];
        const outline = data.outline ?? {};
        const beats = Object.values(outline).filter(Boolean);
        mutate((proj) => {
          const ep = findEpisode(proj, episode.id)?.episode;
          if (!ep) return false;
          ep.scenes = ep.scenes ?? [];
          const existing = ep.scenes.length;
          for (let i = 0; i < count; i++) {
            const name = beats[i] ? beats[i].split(/[.!?]/)[0].slice(0, 48) : `${template.name} ${i + 1}`;
            const scene = makeScene({
              id: uid('sc'), name: name || `Scene ${existing + i + 1}`, number: existing + i + 1,
              summary: beats[i] ?? template.beats[i % template.beats.length].replace('{LOCATION}', p.locations[0]?.name ?? 'the location'),
              locationId: p.locations[i % Math.max(1, p.locations.length)]?.id ?? null,
              characterIds: p.characters.slice(0, 2).map((c) => c.id),
              status: 'script', duration: 30,
            });
            ep.scenes.push(scene);
          }
          return true;
        });
        toast(`${count} scenes created from the template`, 'success');
        routeTo('auto-episode', { episode: episode.id, step: 'scenes' });
      }
      if (action === 'generate-storyboard') {
        const values = formValues(root.querySelector('[data-board-step]'));
        const shotsPerScene = Math.max(1, Math.min(6, Number(values.shots) || 3));
        mutate((proj) => {
          const ep = findEpisode(proj, episode.id)?.episode;
          if (!ep) return false;
          for (const scene of ep.scenes ?? []) {
            if ((scene.shots ?? []).length) continue;
            for (let i = 0; i < shotsPerScene; i++) {
              scene.shots.push(makeShot({
                id: uid('sh'), number: i + 1,
                description: `${scene.name} — beat ${i + 1}`,
                shotSize: ['Wide shot', 'Medium shot', 'Close-up'][i % 3],
                cameraAngle: ['Eye level', 'Low angle', 'High angle'][i % 3],
                action: i === 0 ? 'Establish the space' : i === shotsPerScene - 1 ? 'Land the beat' : 'Push the action forward',
                duration: 3,
              }));
            }
          }
          return true;
        });
        toast('Storyboard skeleton created', 'success');
        routeTo('auto-episode', { episode: episode.id, step: 'storyboard' });
      }
      if (action === 'generate-prompts') {
        const values = formValues(root.querySelector('[data-prompts-step]'));
        mutate((proj) => {
          const ep = findEpisode(proj, episode.id)?.episode;
          if (!ep) return false;
          for (const scene of ep.scenes ?? []) {
            const location = proj.locations.find((l) => l.id === scene.locationId);
            for (const shot of scene.shots ?? []) {
              if (shot.imagePrompt) continue;
              const built = buildImagePrompt({
                style: proj.style,
                character: (shot.characterIds ?? []).map((id) => proj.characters.find((c) => c.id === id)).filter(Boolean).map((c) => `${c.name} the ${c.species?.toLowerCase()}`).join(' and '),
                expression: shot.expression || 'clear, readable',
                action: shot.action || shot.description,
                location: location ? `${location.name}, ${location.timeOfDay}` : '',
                lighting: location?.lighting ?? values.lighting,
                camera: shot.shotSize,
                extra: values.extra,
                negative: values.negative,
                platform: 'google-flow',
              });
              shot.imagePrompt = built.prompt;
            }
          }
          return true;
        });
        toast('Image prompts written for every empty shot', 'success');
        routeTo('auto-episode', { episode: episode.id, step: 'prompts' });
      }
      if (action === 'open-storyboard') routeTo('storyboard', { episode: episode.id });
      if (action === 'open-audio') routeTo('audio', { episode: episode.id });
      if (action === 'open-qc') routeTo('quality', { episode: episode.id });
    });
  },
};

function renderStep(step, p, episode, data) {
  if (step === 'concept') {
    return `
      <form class="form-grid" data-concept-step>
        ${field({ label: 'Episode title', name: 'name', value: episode.name, required: true })}
        ${field({ label: 'Target length (minutes)', name: 'duration', value: episode.duration, type: 'number' })}
        ${field({ label: 'One-line concept', name: 'description', value: episode.description, rows: 3, attrs: 'class="span-2"', placeholder: 'Out of dough at midnight, the gang plans a heist.' })}
      </form>
      <div class="wizard__hint">${icon('info', 14)} A concept is one sentence and a target length. If it needs two sentences, it is two episodes.</div>`;
  }

  if (step === 'story') {
    return `
      <form class="form-grid" data-story-step>
        ${field({ label: 'Structure', name: 'template', value: data.templateId ?? 'unexpected-twist', options: Object.entries(STORY_TEMPLATES).map(([id, t]) => ({ value: id, label: t.name })) })}
        ${field({ label: 'Seed', name: 'seed', value: data.seed ?? 7, type: 'number' })}
        ${field({ label: 'Hero', name: 'hero', value: p.characters[0]?.name ?? '', options: ['', ...p.characters.map((c) => c.name)] })}
        ${field({ label: 'Sidekick', name: 'sidekick', value: p.characters[1]?.name ?? '', options: ['', ...p.characters.map((c) => c.name)] })}
        ${field({ label: 'Rival', name: 'rival', value: p.characters[2]?.name ?? '', options: ['', ...p.characters.map((c) => c.name)] })}
        ${field({ label: 'Location', name: 'location', value: p.locations[0]?.name ?? '', options: ['', ...p.locations.map((l) => l.name)] })}
        ${field({ label: 'Goal', name: 'goal', value: '' })}
        ${field({ label: 'Object', name: 'object', value: '' })}
        ${field({ label: 'Prop', name: 'prop', value: '' })}
        ${field({ label: 'Stakes', name: 'stakes', value: '' })}
      </form>
      <div class="wizard__actions">${btn('Build beat sheet', { action: 'generate-story', variant: 'primary', size: 'sm', iconName: 'wand' })}</div>
      ${data.outline ? `<div class="beat-readout">
        ${BEAT_KEYS.filter((k) => data.outline[k]).map((k) => `<div class="beat-readout__row"><b>${esc(BEAT_LABEL[k])}</b><span>${esc(data.outline[k])}</span></div>`).join('')}
      </div>` : '<p class="muted">No beat sheet yet — press the button.</p>'}`;
  }

  if (step === 'characters') {
    return `
      <p class="muted">Every character in the episode should have an approved, locked design before animation.</p>
      <div class="check-grid check-grid--cards">
        ${p.characters.map((c) => `
          <label class="char-check ${c.designApproved ? 'is-ok' : ''}">
            <input type="checkbox" name="cast" value="${esc(c.id)}" ${(episode.scenes ?? []).some((s) => (s.characterIds ?? []).includes(c.id)) ? 'checked' : ''}>
            <span class="char-check__art" data-thumb="${esc(c.primaryReferenceId ?? '')}">${!c.primaryReferenceId ? esc(c.name.slice(0, 1)) : ''}</span>
            <span><b>${esc(c.name)}</b><span>${c.designApproved ? 'approved' : 'needs approval'}${c.designLocked ? ' · locked' : ''}</span></span>
          </label>`).join('')}
      </div>
      <div class="wizard__hint">${icon('info', 14)} Ticking a character adds them to every scene that has no cast yet.</div>`;
  }

  if (step === 'locations') {
    return `
      <p class="muted">Scenes without a location cannot be staged. Assign them here.</p>
      <div class="loc-check-list">
        ${(episode.scenes ?? []).map((scene) => `
          <div class="loc-check">
            <b>${String(scene.number).padStart(2, '0')} · ${esc(scene.name)}</b>
            <select class="input input--tight" data-scene-location="${esc(scene.id)}">
              <option value="">— no location —</option>
              ${p.locations.map((l) => `<option value="${esc(l.id)}" ${l.id === scene.locationId ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}
            </select>
          </div>`).join('') || '<p class="muted">No scenes yet — go back to the scenes step.</p>'}
      </div>`;
  }

  if (step === 'scenes') {
    return `
      <form class="form-grid" data-scenes-step>
        ${field({ label: 'Scene template', name: 'template', value: 'meet-and-greet', options: Object.entries(SCENE_BEAT_TEMPLATES).map(([id, t]) => ({ value: id, label: t.name })) })}
        ${field({ label: 'How many scenes', name: 'count', value: 4, type: 'number' })}
      </form>
      <div class="wizard__actions">${btn('Create scenes from template', { action: 'generate-scenes', variant: 'primary', size: 'sm', iconName: 'wand' })}</div>
      <div class="scene-preview">
        ${(episode.scenes ?? []).map((s) => `
          <div class="scene-preview__row">
            <span class="mono">${String(s.number).padStart(2, '0')}</span>
            <div><b>${esc(s.name)}</b><span>${esc(s.summary?.slice(0, 90) ?? 'no summary')}</span></div>
            <span class="pill"><i></i>${esc(s.status)}</span>
          </div>`).join('') || '<p class="muted">No scenes yet.</p>'}
      </div>`;
  }

  if (step === 'storyboard') {
    return `
      <form class="form-grid" data-board-step>
        ${field({ label: 'Shots per empty scene', name: 'shots', value: 3, type: 'number' })}
      </form>
      <div class="wizard__actions">
        ${btn('Create storyboard skeleton', { action: 'generate-storyboard', variant: 'primary', size: 'sm', iconName: 'wand' })}
        ${btn('Open storyboard studio', { action: 'open-storyboard', variant: 'ghost', size: 'sm', iconName: 'board2' })}
      </div>
      <div class="scene-preview">
        ${(episode.scenes ?? []).map((s) => `
          <div class="scene-preview__row">
            <span class="mono">${String(s.number).padStart(2, '0')}</span>
            <div><b>${esc(s.name)}</b><span>${(s.shots ?? []).length} shots</span></div>
            <div class="shot-pips">${(s.shots ?? []).map((shot) => `<span class="shot-pip" title="SH${shot.number}"></span>`).join('')}</div>
          </div>`).join('') || '<p class="muted">No scenes yet.</p>'}
      </div>`;
  }

  if (step === 'prompts') {
    const shots = (episode.scenes ?? []).flatMap((s) => s.shots ?? []);
    return `
      <form class="form-grid" data-prompts-step>
        ${field({ label: 'Extra style line', name: 'extra', value: '', placeholder: 'graphic shapes only, no gradient', attrs: 'class="span-2"' })}
        ${field({ label: 'Negative prompt', name: 'negative', value: 'text, watermark, extra limbs, inconsistent outfit', rows: 2, attrs: 'class="span-2"' })}
      </form>
      <div class="wizard__actions">${btn('Write prompts for empty shots', { action: 'generate-prompts', variant: 'primary', size: 'sm', iconName: 'wand' })}</div>
      <div class="stat-line">
        <span><b>${shots.filter((s) => s.imagePrompt).length}</b> of <b>${shots.length}</b> shots have an image prompt</span>
      </div>`;
  }

  if (step === 'audio') {
    const lines = (episode.scenes ?? []).flatMap((s) => s.audio?.dialogue ?? []);
    return `
      <div class="stat-line">
        <span><b>${lines.length}</b> dialogue lines · <b>${lines.filter((l) => l.assetId).length}</b> recorded</span>
      </div>
      <p class="muted">Voice profiles are stored per character. Open Voice &amp; Audio to add lines and attach clips.</p>
      <div class="voice-mini">
        ${p.characters.map((c) => `
          <div class="voice-mini__row">
            <b>${esc(c.name)}</b>
            <span>${esc(c.voice?.pitch ?? '—')} · ${esc(c.voice?.tone || 'no tone')} · ${esc(c.voice?.accent ?? '—')}</span>
          </div>`).join('')}
      </div>
      <div class="wizard__actions">${btn('Open Voice & Audio', { action: 'open-audio', variant: 'ghost', size: 'sm', iconName: 'mic' })}</div>`;
  }

  const pct = episodeProgress(episode);
  const scenes = episode.scenes ?? [];
  const shots = scenes.flatMap((s) => s.shots ?? []);
  return `
    <div class="review-grid">
      <div class="review-card"><span>Scenes</span><b>${scenes.length}</b></div>
      <div class="review-card"><span>Shots</span><b>${shots.length}</b></div>
      <div class="review-card"><span>Image prompts</span><b>${shots.filter((s) => s.imagePrompt).length}/${shots.length}</b></div>
      <div class="review-card"><span>Animation prompts</span><b>${shots.filter((s) => s.animationPrompt).length}/${shots.length}</b></div>
      <div class="review-card"><span>Readiness</span><b>${pct}%</b></div>
      <div class="review-card"><span>Runtime</span><b>${formatDuration(scenes.reduce((n, s) => n + (Number(s.duration) || 0), 0))}</b></div>
    </div>
    <div class="wizard__actions">
      ${btn('Open quality control', { action: 'open-qc', variant: 'primary', size: 'sm', iconName: 'gauge' })}
      ${btn('Open episode', { href: `#/episodes?episode=${esc(episode.id)}`, variant: 'ghost', size: 'sm', iconName: 'film' })}
    </div>
    <p class="muted">Finishing the wizard marks the episode as storyboarded. Nothing is published and nothing is uploaded.</p>`;
}

function saveStep(root, p, episode, step, { silent = false } = {}) {
  const collect = (selector) => {
    const node = root.querySelector(selector);
    return node ? formValues(node) : {};
  };

  if (step === 'concept') {
    const values = collect('[data-concept-step]');
    if (!values.name?.trim()) { toast('Give the episode a title', 'error'); return false; }
    mutate((proj) => {
      const ep = findEpisode(proj, episode.id)?.episode;
      if (!ep) return false;
      ep.name = values.name.trim();
      ep.duration = Number(values.duration) || ep.duration;
      ep.description = values.description;
      markDone(ep, 'concept');
      return true;
    }, { silent });
  }

  if (step === 'story') {
    mutate((proj) => {
      const ep = findEpisode(proj, episode.id)?.episode;
      if (!ep) return false;
      markDone(ep, 'story');
      return true;
    }, { silent });
  }

  if (step === 'characters') {
    const cast = [...root.querySelectorAll('[name="cast"]:checked')].map((n) => n.value);
    mutate((proj) => {
      const ep = findEpisode(proj, episode.id)?.episode;
      if (!ep) return false;
      for (const scene of ep.scenes ?? []) {
        if (!(scene.characterIds ?? []).length) scene.characterIds = cast;
      }
      markDone(ep, 'characters');
      return true;
    }, { silent });
  }

  if (step === 'locations') {
    const selects = [...root.querySelectorAll('[data-scene-location]')];
    mutate((proj) => {
      const ep = findEpisode(proj, episode.id)?.episode;
      if (!ep) return false;
      for (const select of selects) {
        const scene = (ep.scenes ?? []).find((s) => s.id === select.dataset.sceneLocation);
        if (scene) scene.locationId = select.value || null;
      }
      markDone(ep, 'locations');
      return true;
    }, { silent });
  }

  if (step === 'scenes') {
    mutate((proj) => {
      const ep = findEpisode(proj, episode.id)?.episode;
      if (!ep) return false;
      markDone(ep, 'scenes');
      return true;
    }, { silent });
  }

  if (step === 'storyboard') {
    mutate((proj) => {
      const ep = findEpisode(proj, episode.id)?.episode;
      if (!ep) return false;
      markDone(ep, 'storyboard');
      return true;
    }, { silent });
  }

  if (step === 'prompts') {
    mutate((proj) => {
      const ep = findEpisode(proj, episode.id)?.episode;
      if (!ep) return false;
      markDone(ep, 'prompts');
      return true;
    }, { silent });
  }

  if (step === 'audio') {
    mutate((proj) => {
      const ep = findEpisode(proj, episode.id)?.episode;
      if (!ep) return false;
      markDone(ep, 'audio');
      return true;
    }, { silent });
  }

  if (!silent) toast('Step saved', 'success', 1500);
  return true;
}

function markDone(episode, step) {
  episode.production ??= {};
  const wizard = episode.production.autoWizard ?? { step, data: {}, completed: [] };
  wizard.completed = [...new Set([...(wizard.completed ?? []), step])];
  wizard.step = step;
  episode.production.autoWizard = wizard;
}
