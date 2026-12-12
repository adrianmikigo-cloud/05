// Animation Studio — motion planning per shot, start/end frames, templates and
// continuity checks. Prompts are text; the animation itself is made elsewhere.

import { icon } from '../icons.js';
import { esc, raw, toast, copyText, formValues } from '../ui.js';
import { allEpisodes, findEpisode, findScene, focusEpisode } from '../model.js';
import { mutate } from '../state.js';
import { MOTION_CATEGORIES, ANIMATION_TEMPLATES, LOOP_HINTS, buildAnimationPrompt } from '../generators.js';
import { checkSceneContinuity } from '../generators.js';
import { pageHead, card, btn, empty, field, hydrateThumbs, openAssetPicker } from './_shared.js';
import { routeTo } from '../app.js';
import { download } from '../utils.js';

export default {
  async render(root, { project: p, params }) {
    const episodes = allEpisodes(p);
    const episode = params.episode ? findEpisode(p, params.episode)?.episode ?? focusEpisode(p) : focusEpisode(p);
    const scene = params.scene ? findScene(p, params.scene)?.scene : episode?.scenes?.[0];
    const motionFilter = params.motion ?? 'All';

    const allShots = (episode?.scenes ?? []).flatMap((sc) => sc.shots.map((shot) => ({ scene: sc, shot })));
    const pending = allShots.filter(({ shot }) => !shot.animationAssetId);
    const checks = scene ? checkSceneContinuity(p, scene) : [];

    root.innerHTML = `
      ${pageHead({
        title: 'Animation Studio',
        sub: 'Plan every move before you animate it. Start and end frames, motion category, continuity.',
        actions: `${btn('Export animation prompt sheet', { action: 'export', iconName: 'download', variant: 'ghost' })}`,
      })}

      <div class="anim-bar">
        <label class="field field--inline"><span class="field__label">Episode</span>
          <select class="input input--inline" data-episode-select>
            ${episodes.map((ep) => `<option value="${esc(ep.id)}" ${ep.id === episode?.id ? 'selected' : ''}>EP${String(ep.number).padStart(2, '0')} · ${esc(ep.name)}</option>`).join('')}
          </select>
        </label>
        <label class="field field--inline"><span class="field__label">Scene</span>
          <select class="input input--inline" data-scene-select>
            ${(episode?.scenes ?? []).map((s) => `<option value="${esc(s.id)}" ${s.id === scene?.id ? 'selected' : ''}>${String(s.number).padStart(2, '0')} · ${esc(s.name)}</option>`).join('')}
          </select>
        </label>
        <div class="anim-bar__metrics">
          <span><b>${allShots.length}</b> shots</span>
          <span><b>${allShots.length - pending.length}</b> animated</span>
          <span><b>${pending.length}</b> to go</span>
        </div>
      </div>

      <div class="two-col two-col--wide-left">
        <div class="stack">
          ${scene ? card({
            title: `Shot motion plan — ${scene.name}`,
            sub: 'Each row is one shot. Attach a start frame, describe the move, generate the prompt.',
            flush: true,
            body: scene.shots.length ? `
              <div class="anim-shots">
                ${scene.shots.map((shot) => renderShotPlan(p, scene, shot)).join('')}
              </div>` : empty('No shots in this scene', 'Build the storyboard first.', btn('Storyboard', { href: `#/storyboard?episode=${esc(episode?.id ?? '')}&scene=${esc(scene.id)}`, variant: 'primary', size: 'sm' })),
          }) : empty('No scenes', 'Create an episode and add scenes first.')}

          ${card({
            title: 'Motion templates',
            sub: 'Click a template to stamp its notes onto the selected shot.',
            body: `<div class="template-grid">
              ${ANIMATION_TEMPLATES.map((tpl) => `
                <button class="anim-template" data-template="${esc(tpl.id)}">
                  <b>${esc(tpl.name)}</b>
                  <span>${esc(tpl.category)} · ${tpl.frames} frames · ${Math.round(tpl.frames / p.fps * 10) / 10}s</span>
                  <em>${esc(tpl.notes)}</em>
                </button>`).join('')}
            </div>`,
          })}
        </div>

        <div class="stack">
          ${card({
            title: 'Motion categories',
            body: `<div class="motion-list">
              ${Object.entries(MOTION_CATEGORIES).map(([category, items]) => `
                <div class="motion-group">
                  <b>${esc(category)}</b>
                  <div class="motion-chips">${items.map((item) => `<button class="mini-chip mini-chip--button" data-motion="${esc(item)}" data-category="${esc(category)}">${esc(item)}</button>`).join('')}</div>
                </div>`).join('')}
            </div>
            <p class="muted" style="font-size:12px;margin-top:10px">Filter: ${esc(motionFilter)}</p>`,
          })}

          ${scene ? card({
            title: 'Continuity checks',
            sub: 'Run against the current data on every render.',
            body: `<ul class="check-list">
              ${checks.map((check) => `
                <li class="check-list__item ${check.ok ? 'is-ok' : 'is-missing'}">
                  <span class="check-list__box">${icon(check.ok ? 'check' : 'x', 12)}</span>
                  <span>${esc(check.label)}</span>
                </li>`).join('')}
            </ul>
            ${checks.some((c) => !c.ok) ? `<div class="callout callout--warn" style="margin-top:10px">${icon('alert', 15)}<div>Fix the red items before animating, or the shot will drift off model.</div></div>` : `<div class="callout callout--ok" style="margin-top:10px">${icon('check', 15)}<div>This scene passes every automated continuity rule.</div></div>`}`,
          }) : ''}

          ${scene ? card({
            title: 'Loop guidance',
            body: Object.entries(LOOP_HINTS).map(([category, hint]) => `
              <div class="def"><dt>${esc(category)}</dt><dd>${esc(hint)}</dd></div>`).join(''),
          }) : ''}
        </div>
      </div>`;

    hydrateThumbs(root);

    root.addEventListener('change', (event) => {
      if (event.target.matches('[data-episode-select]')) routeTo('animation', { episode: event.target.value });
      if (event.target.matches('[data-scene-select]')) routeTo('animation', { episode: episode?.id ?? '', scene: event.target.value });
      const cat = event.target.closest('[data-shot-motion]');
      if (cat) {
        const shotId = cat.dataset.shotMotion;
        mutate((proj) => {
          const shot = findShotAnywhere(proj, shotId);
          if (!shot) return false;
          shot.motionCategory = cat.value;
          return true;
        }, { silent: true });
      }
    });

    root.addEventListener('click', (event) => {
      const actionEl = event.target.closest('[data-action]');
      const templateEl = event.target.closest('[data-template]');
      const motionEl = event.target.closest('[data-motion]');

      if (templateEl) {
        const tpl = ANIMATION_TEMPLATES.find((t) => t.id === templateEl.dataset.template);
        const targetShot = scene?.shots?.[0];
        if (!tpl || !targetShot) return;
        mutate((proj) => {
          const shot = findShotAnywhere(proj, targetShot.id);
          if (!shot) return false;
          shot.animationNotes = tpl.notes;
          shot.motionCategory = tpl.category;
          shot.animationPrompt = buildAnimationPrompt({
            shot, motionCategory: tpl.category, formula: tpl.name, fps: p.fps,
            duration: Math.round((tpl.frames / p.fps) * 10) / 10,
            startFrame: 'start frame attached', endFrame: 'end frame attached',
            continuity: scene.continuity,
          });
          return true;
        });
        toast(`Template “${tpl.name}” applied to shot 1`, 'success');
        return;
      }

      if (motionEl) {
        const targetShot = scene?.shots?.[0];
        if (!targetShot) return;
        mutate((proj) => {
          const shot = findShotAnywhere(proj, targetShot.id);
          if (!shot) return false;
          shot.animationNotes = `${motionEl.dataset.category}: ${motionEl.dataset.motion}`;
          return true;
        });
        toast(`Motion “${motionEl.dataset.motion}” applied to shot 1`, 'success', 1600);
        return;
      }

      if (!actionEl) return;
      const action = actionEl.dataset.action;
      const shotId = actionEl.dataset.shot;

      if (action === 'build-prompt' && shotId) {
        const shot = shotId;
        const values = formValues(root.querySelector(`[data-shot-form="${shotId}"]`));
        mutate((proj) => {
          const target = findShotAnywhere(proj, shot);
          if (!target) return false;
          target.animationPrompt = buildAnimationPrompt({
            shot: target,
            motionCategory: values.motionCategory,
            formula: values.formula,
            fps: p.fps,
            duration: values.duration,
            startFrame: target.startFrameAssetId ? 'start frame attached' : '',
            endFrame: target.endFrameAssetId ? 'end frame attached' : '',
            continuity: scene?.continuity,
          });
          target.animationNotes = values.formula || target.animationNotes;
          target.motionCategory = values.motionCategory;
          return true;
        });
        toast('Animation prompt built', 'success');
      }
      if (action === 'copy-prompt' && shotId) {
        const values = formValues(root.querySelector(`[data-shot-form="${shotId}"]`));
        const text = buildAnimationPrompt({
          shot: { number: '?' }, motionCategory: values.motionCategory, formula: values.formula,
          fps: p.fps, duration: values.duration, continuity: scene?.continuity,
        });
        copyText(text, 'Animation prompt copied');
      }
      if (action === 'set-start' && shotId) {
        openAssetPicker({
          title: 'Start frame',
          onPick: (assetId) => {
            mutate((proj) => {
              const target = findShotAnywhere(proj, shotId);
              if (!target) return false;
              target.startFrameAssetId = assetId;
              target.imageAssetId ??= assetId;
              return true;
            });
            toast('Start frame attached', 'success', 1400);
          },
        });
      }
      if (action === 'set-end' && shotId) {
        openAssetPicker({
          title: 'End frame',
          onPick: (assetId) => {
            mutate((proj) => {
              const target = findShotAnywhere(proj, shotId);
              if (!target) return false;
              target.endFrameAssetId = assetId;
              return true;
            });
            toast('End frame attached', 'success', 1400);
          },
        });
      }
      if (action === 'attach-anim' && shotId) {
        openAssetPicker({
          title: 'Attach the rendered animation',
          onPick: (assetId) => {
            mutate((proj) => {
              const target = findShotAnywhere(proj, shotId);
              if (!target) return false;
              target.animationAssetId = assetId;
              return true;
            });
            toast('Animation attached to the shot', 'success');
          },
        });
      }
      if (action === 'approve' && shotId) {
        mutate((proj) => {
          const target = findShotAnywhere(proj, shotId);
          if (!target) return false;
          target.animationApproved = !target.animationApproved;
          return true;
        });
        toast('Animation approval toggled', 'success', 1400);
      }
      if (action === 'export') {
        const rows = [];
        for (const sceneNode of episode?.scenes ?? []) {
          for (const shot of sceneNode.shots) {
            rows.push(`SHOT ${shot.number} — ${sceneNode.name}
${shot.animationPrompt || '(no prompt)'}

`);
          }
        }
        download(`animation-prompts-ep${episode?.number ?? 1}.txt`, rows.join('\n'), 'text/plain');
        toast('Prompt sheet exported', 'success');
      }
    });
  },
};

function findShotAnywhere(project, shotId) {
  for (const series of project.series) for (const season of series.seasons) for (const episode of season.episodes) {
    for (const scene of episode.scenes ?? []) {
      const shot = (scene.shots ?? []).find((s) => s.id === shotId);
      if (shot) return shot;
    }
  }
  return null;
}

function renderShotPlan(p, scene, shot) {
  return `
    <section class="anim-shot" data-shot-form="${esc(shot.id)}">
      <header class="anim-shot__head">
        <span class="mono">SH${String(shot.number).padStart(2, '0')}</span>
        <b>${esc(shot.description || 'Untitled shot')}</b>
        <span class="panel__tag">${esc(shot.shotSize)}</span>
        ${shot.animationApproved ? `<span class="pill pill--green"><i></i>approved</span>` : shot.animationAssetId ? `<span class="pill pill--violet"><i></i>animated</span>` : `<span class="pill pill--yellow"><i></i>waiting</span>`}
      </header>
      <div class="anim-shot__frames">
        <button class="frame-slot" data-action="set-start" data-shot="${esc(shot.id)}">
          <span class="frame-slot__label">Start frame</span>
          <span class="frame-slot__art" data-thumb="${esc(shot.startFrameAssetId ?? shot.imageAssetId ?? '')}">
            ${!(shot.startFrameAssetId ?? shot.imageAssetId) ? icon('image', 14) : ''}
          </span>
        </button>
        <span class="frame-arrow">${icon('arrowRight', 14)}</span>
        <button class="frame-slot" data-action="set-end" data-shot="${esc(shot.id)}">
          <span class="frame-slot__label">End frame</span>
          <span class="frame-slot__art" data-thumb="${esc(shot.endFrameAssetId ?? '')}">
            ${!shot.endFrameAssetId ? icon('image', 14) : ''}
          </span>
        </button>
        <div class="anim-shot__fields">
          <label class="field"><span class="field__label">Motion</span>
            <select class="input input--tight" name="motionCategory" data-shot-motion="${esc(shot.id)}">
              ${Object.keys(MOTION_CATEGORIES).map((c) => `<option value="${c}" ${shot.motionCategory === c ? 'selected' : ''}>${c}</option>`).join('')}
            </select>
          </label>
          <label class="field"><span class="field__label">Duration</span>
            <input class="input input--tight" type="number" step="0.1" name="duration" value="${shot.duration}">
          </label>
          <label class="field span-2"><span class="field__label">Motion description</span>
            <input class="input input--tight" name="formula" value="${esc(shot.animationNotes)}" placeholder="walk cycle, two steps left, head turn">
          </label>
        </div>
      </div>
      <pre class="prompt-out prompt-out--tight" data-prompt-out>${esc(shot.animationPrompt || 'No animation prompt yet — build one from the fields above.')}</pre>
      <div class="anim-shot__actions">
        ${btn('Build prompt', { action: 'build-prompt', variant: 'primary', size: 'sm', iconName: 'wand', attrs: `data-shot="${esc(shot.id)}"` })}
        ${btn('Copy', { action: 'copy-prompt', variant: 'ghost', size: 'sm', iconName: 'copy', attrs: `data-shot="${esc(shot.id)}"` })}
        ${btn(shot.animationAssetId ? 'Replace animation' : 'Attach animation', { action: 'attach-anim', variant: 'ghost', size: 'sm', iconName: 'upload', attrs: `data-shot="${esc(shot.id)}"` })}
        ${btn(shot.animationApproved ? 'Unapprove' : 'Approve', { action: 'approve', variant: 'ghost', size: 'sm', iconName: 'check', attrs: `data-shot="${esc(shot.id)}"` })}
      </div>
    </section>`;
}
