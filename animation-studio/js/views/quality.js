// Quality Control — computed readiness per episode and per scene.

import { icon } from '../icons.js';
import { esc, raw, toast } from '../ui.js';
import { allEpisodes, findEpisode, episodeProgress, SCENE_STATUS_LABEL, focusEpisode } from '../model.js';
import { sceneQuality } from '../generators.js';
import { checkSceneContinuity } from '../generators.js';
import { pageHead, card, btn, empty, hydrateThumbs } from './_shared.js';
import { routeTo } from '../app.js';

export default {
  async render(root, { project: p, params }) {
    const episodes = allEpisodes(p);
    const episode = params.episode ? findEpisode(p, params.episode)?.episode ?? focusEpisode(p) : focusEpisode(p);
    const scope = params.scope ?? 'episode';

    const scopedScenes = scope === 'project'
      ? episodes.flatMap((ep) => (ep.scenes ?? []).map((scene) => ({ episode: ep, scene })))
      : (episode?.scenes ?? []).map((scene) => ({ episode, scene }));

    const results = scopedScenes.map(({ episode: ep, scene }) => ({
      episode: ep, scene,
      quality: sceneQuality(p, scene),
      rules: checkSceneContinuity(p, scene),
    }));

    const overall = results.length ? Math.round(results.reduce((n, r) => n + r.quality.percent, 0) / results.length) : 0;
    const blockers = results.filter((r) => r.quality.percent < 100);

    root.innerHTML = `
      ${pageHead({
        title: 'Quality Control',
        sub: 'Readiness is computed from stored data — no number here is typed in by hand.',
        actions: `${btn('Re-run checks', { action: 'rerun', iconName: 'gauge', variant: 'primary' })}`,
      })}

      <div class="qc-bar">
        <div class="segmented">
          <button class="${scope === 'episode' ? 'is-active' : ''}" data-scope="episode">Current episode</button>
          <button class="${scope === 'project' ? 'is-active' : ''}" data-scope="project">Whole project</button>
        </div>
        ${scope === 'episode' ? `
          <label class="field field--inline"><span class="field__label">Episode</span>
            <select class="input input--inline" data-episode-select>
              ${episodes.map((ep) => `<option value="${esc(ep.id)}" ${ep.id === episode?.id ? 'selected' : ''}>EP${String(ep.number).padStart(2, '0')} · ${esc(ep.name)}</option>`).join('')}
            </select>
          </label>` : ''}
      </div>

      <div class="qc-hero">
        <div class="ring ring--lg" style="--pct:${overall}"><span>${overall}<em>%</em></span></div>
        <div class="qc-hero__body">
          <h2>${overall >= 90 ? 'Ready to animate' : overall >= 60 ? 'Mostly there' : overall > 0 ? 'Still in assembly' : 'Nothing to measure yet'}</h2>
          <p>${results.length} scenes evaluated · ${results.length - blockers.length} pass every rule · ${blockers.length} need work</p>
          <div class="qc-hero__chips">
            ${[['Location set', results.filter((r) => Boolean(r.scene.locationId)).length],
               ['Storyboarded', results.filter((r) => (r.scene.shots ?? []).length > 0).length],
               ['Prompts written', results.filter((r) => (r.scene.shots ?? []).every((s) => s.imagePrompt)).length],
               ['Audio recorded', results.filter((r) => (r.scene.audio?.dialogue ?? []).length === 0 || (r.scene.audio.dialogue).every((l) => l.assetId)).length]]
              .map(([label, value]) => `<span class="qc-chip"><b>${value}</b>${esc(label)}</span>`).join('')}
          </div>
        </div>
      </div>

      ${results.length ? `
        <div class="qc-grid">
          ${results.map(({ episode: ep, scene, quality, rules }) => `
            <article class="qc-card ${quality.percent === 100 ? 'is-perfect' : ''}">
              <header class="qc-card__head">
                <div>
                  <span class="mono">EP${String(ep.number).padStart(2, '0')} · SC${String(scene.number).padStart(2, '0')}</span>
                  <h3>${esc(scene.name)}</h3>
                </div>
                <div class="qc-card__score ${quality.percent >= 90 ? 'is-good' : quality.percent >= 60 ? 'is-mid' : 'is-bad'}">${quality.percent}%</div>
              </header>
              <ul class="qc-checks">
                ${quality.checks.map((check) => `
                  <li class="${check.ok ? 'is-ok' : 'is-missing'}">${icon(check.ok ? 'check' : 'x', 11)}<span>${esc(check.label)}</span></li>`).join('')}
              </ul>
              <footer class="qc-card__foot">
                <span class="pill"><i></i>${esc(SCENE_STATUS_LABEL[scene.status] ?? scene.status)}</span>
                <button class="chip" data-action="open" data-scene="${esc(scene.id)}">Fix</button>
              </footer>
            </article>`).join('')}
        </div>` : empty('Nothing to check', 'Add scenes to an episode first.')}

      ${scope === 'project' ? `
        ${card({
          title: 'Episode comparison',
          flush: true,
          body: `<div class="table-wrap">
            <table class="table">
              <thead><tr><th>#</th><th>Episode</th><th>Status</th><th>Scenes</th><th>Readiness</th><th></th></tr></thead>
              <tbody>
                ${episodes.map((ep) => `
                  <tr>
                    <td class="mono">${String(ep.number).padStart(2, '0')}</td>
                    <td>${esc(ep.name)}</td>
                    <td>${esc(ep.status)}</td>
                    <td>${(ep.scenes ?? []).length}</td>
                    <td>${episodeProgress(ep)}%</td>
                    <td><a class="chip" href="#/quality?episode=${esc(ep.id)}&scope=episode">Inspect</a></td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>`,
        })}` : ''}`;

    hydrateThumbs(root);

    root.addEventListener('change', (event) => {
      if (event.target.matches('[data-episode-select]')) routeTo('quality', { episode: event.target.value, scope });
    });

    root.addEventListener('click', (event) => {
      const scopeBtn = event.target.closest('[data-scope]');
      if (scopeBtn) { routeTo('quality', { episode: episode?.id ?? '', scope: scopeBtn.dataset.scope }); return; }
      const actionEl = event.target.closest('[data-action]');
      if (!actionEl) return;
      if (actionEl.dataset.action === 'rerun') { toast('Quality re-computed from current data', 'success'); routeTo('quality', { episode: episode?.id ?? '', scope }); }
      if (actionEl.dataset.action === 'open') routeTo('scene-manager', { scene: actionEl.dataset.scene });
    });
  },
};
