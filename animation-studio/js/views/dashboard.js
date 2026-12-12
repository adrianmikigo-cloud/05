// Dashboard — every number is computed from the stored project.

import { icon } from '../icons.js';
import { esc, raw, toast } from '../ui.js';
import { productionStats, episodeProgress, episodeGaps, allEpisodes, SCENE_STATUS_LABEL } from '../model.js';
import { pageHead, card, btn, empty, hydrateThumbs } from './_shared.js';
import { routeTo } from '../app.js';
import { formatDate, timeAgo } from '../utils.js';

export default {
  async render(root, { project }) {
    const stats = productionStats(project);
    const episodes = allEpisodes(project);
    const inProduction = episodes.filter((ep) => ep.status !== 'done').slice(0, 5);
    const openTasks = (project.tasks ?? []).filter((t) => !t.done).slice(0, 6);
    const series = project.series[0];
    const heroEpisode = episodes.find((ep) => ep.id.includes('pizza-heist')) ?? episodes[0];

    root.innerHTML = `
      ${pageHead({
        eyebrow: project.tagline || 'Production',
        title: 'Studio overview',
        sub: `${stats.episodes} episodes across ${stats.series} series · ${stats.scenes} scenes · ${stats.shots} storyboard shots · ${stats.characters} characters`,
        actions: `${btn('Open episodes', { action: 'go-episodes', iconName: 'film', variant: 'ghost' })}
                  ${btn('Auto Episode', { action: 'go-wizard', iconName: 'wand', variant: 'primary' })}`,
      })}

      <div class="stats">
        <div class="stat stat--hero">
          <span class="stat__icon">${icon('gauge', 15)}</span>
          <span class="stat__value">${stats.readiness}%</span>
          <span class="stat__label">Production readiness</span>
          <div class="progress"><span class="progress__track"><span class="progress__fill" style="width:${stats.readiness}%"></span></span></div>
          <span class="stat__sub">Average across ${stats.scenes} scenes</span>
        </div>
        <div class="stat"><span class="stat__icon">${icon('film', 15)}</span><span class="stat__value">${stats.episodes}</span><span class="stat__label">Episodes</span><span class="stat__sub">${stats.inProduction} in production</span></div>
        <div class="stat"><span class="stat__icon">${icon('clapper', 15)}</span><span class="stat__value">${stats.scenes}</span><span class="stat__label">Scenes</span><span class="stat__sub">${stats.completedScenes} completed</span></div>
        <div class="stat"><span class="stat__icon">${icon('board2', 15)}</span><span class="stat__value">${stats.shots}</span><span class="stat__label">Shots</span><span class="stat__sub">${stats.animationApproved} animations approved</span></div>
        <div class="stat"><span class="stat__icon">${icon('users', 15)}</span><span class="stat__value">${stats.characters}</span><span class="stat__label">Characters</span><span class="stat__sub">${stats.locations} locations</span></div>
        <div class="stat"><span class="stat__icon">${icon('archive', 15)}</span><span class="stat__value">${stats.assets}</span><span class="stat__label">Assets</span><span class="stat__sub">${stats.readyForEditing} episodes edit-ready</span></div>
      </div>

      <div class="dash-grid">
        <div class="dash-main">
          ${card({
            title: 'Continue production',
            sub: 'Episodes that are not finished yet, in pipeline order.',
            flush: true,
            actions: btn('All episodes', { action: 'go-episodes', variant: 'ghost', size: 'sm' }),
            body: inProduction.length ? `
              <div class="rows">
                ${inProduction.map((ep) => {
                  const pct = episodeProgress(ep);
                  const found = episodes.includes(ep) && project.series[0]?.seasons.flatMap((s) => s.episodes).includes(ep);
                  return `
                    <a class="row row--link" href="#/episodes?episode=${esc(ep.id)}">
                      <span class="row__art" data-thumb="${esc(ep.thumbnail ?? '')}">${!ep.thumbnail ? icon('film', 16) : ''}</span>
                      <span class="row__main">
                        <b>EP${String(ep.number).padStart(2, '0')} · ${esc(ep.name)}</b>
                        <span>${esc(ep.description || 'No description yet')}</span>
                      </span>
                      <span class="row__meta">
                        <span class="pill pill--${ep.status === 'done' ? 'green' : 'orange'}"><i></i>${esc(ep.status)}</span>
                        <span class="row__pct">${pct}%</span>
                      </span>
                    </a>`;
                }).join('')}
              </div>` : empty('No episodes in production', 'Create a series and add an episode.', btn('New episode', { action: 'go-episodes', variant: 'primary', size: 'sm' })),
          })}

          ${card({
            title: 'This episode at a glance',
            sub: heroEpisode ? `EP${String(heroEpisode.number).padStart(2, '0')} · ${heroEpisode.name}` : 'No episode yet',
            actions: heroEpisode ? btn('Open', { action: 'go-hero', variant: 'ghost', size: 'sm' }) : '',
            body: heroEpisode ? `
              <div class="hero-ep">
                <div class="hero-ep__art" data-thumb="${esc(heroEpisode.thumbnail ?? '')}">${!heroEpisode.thumbnail ? icon('clapper', 22) : ''}</div>
                <div class="hero-ep__body">
                  <p>${esc(heroEpisode.description || 'No description.')}</p>
                  <div class="mini-grid">
                    <div><span>Scenes</span><b>${(heroEpisode.scenes ?? []).length}</b></div>
                    <div><span>Shots</span><b>${(heroEpisode.scenes ?? []).reduce((n, s) => n + (s.shots ?? []).length, 0)}</b></div>
                    <div><span>Duration</span><b>${heroEpisode.duration} min</b></div>
                    <div><span>Scheduled</span><b>${escapeDate(heroEpisode.publishing?.scheduledFor)}</b></div>
                  </div>
                  <div class="scene-status-strip">
                    ${(heroEpisode.scenes ?? []).map((scene) => `
                      <span class="strip-seg strip-seg--${esc(scene.status)}" title="${esc(scene.name)} — ${esc(SCENE_STATUS_LABEL[scene.status] ?? scene.status)}"></span>`).join('')}
                  </div>
                </div>
              </div>` : empty('Nothing to show yet', 'Add scenes to an episode to see production state here.'),
          })}

          ${card({
            title: 'Series progress',
            sub: 'Episodes completed per season.',
            flush: true,
            body: project.series.length ? `
              <div class="bars">
                ${project.series.flatMap((s) => s.seasons).map((season) => {
                  const done = season.episodes.filter((e) => e.status === 'done').length;
                  const pct = season.episodes.length ? Math.round((done / season.episodes.length) * 100) : 0;
                  return `
                    <div class="bar-row">
                      <span class="bar-row__label">${esc(season.name)}</span>
                      <span class="bar-row__track"><span class="bar-row__fill" style="width:${pct}%"></span></span>
                      <span class="bar-row__val">${done}/${season.episodes.length}</span>
                    </div>`;
                }).join('')}
              </div>` : empty('No seasons yet', 'Series → seasons → episodes.'),
          })}
        </div>

        <aside class="dash-side">
          ${card({
            title: 'Waiting on you',
            sub: `${(project.tasks ?? []).filter((t) => !t.done).length} open tasks`,
            flush: true,
            actions: btn('Calendar', { action: 'go-calendar', variant: 'ghost', size: 'sm' }),
            body: openTasks.length ? `
              <div class="mini-tasks">
                ${openTasks.map((task) => `
                  <div class="mini-task">
                    <span class="mini-task__dot mini-task__dot--${esc(task.priority)}"></span>
                    <div><b>${esc(task.title)}</b><span>${esc(task.stage)}${task.due ? ` · ${esc(relativeDue(task.due))}` : ''}</span></div>
                  </div>`).join('')}
              </div>` : empty('Nothing open', 'The calendar is clear.'),
          })}

          ${card({
            title: 'Needs attention',
            flush: true,
            body: `
              <ul class="attention">
                <li><span>${stats.scenesWaitingImages}</span> scenes waiting on images <a href="#/image-prompts">Generate prompts</a></li>
                <li><span>${stats.scenesWaitingAnimation}</span> scenes waiting on animation <a href="#/animation">Open studio</a></li>
                <li><span>${stats.missingDialogue}</span> scenes with unrecorded dialogue <a href="#/audio">Record</a></li>
                <li><span>${stats.missingAudio}</span> scenes missing SFX <a href="#/audio">Audio</a></li>
              </ul>`,
          })}

          ${card({
            title: 'Project health',
            body: `
              <dl class="defs">
                <div class="def"><dt>Series</dt><dd>${stats.series}</dd></div>
                <div class="def"><dt>Seasons</dt><dd>${stats.seasons}</dd></div>
                <div class="def"><dt>Readiness</dt><dd>${stats.readiness}%</dd></div>
                <div class="def"><dt>Last edit</dt><dd>${esc(timeAgo(project.updatedAt))}</dd></div>
              </dl>
              <div class="callout callout--info" style="margin-top:12px">${icon('info', 15)}<div>Everything is stored in this browser. Export a JSON backup from the top bar before clearing site data.</div></div>`,
          })}
        </aside>
      </div>`;

    hydrateThumbs(root);

    const hero = heroEpisode;
    root.addEventListener('click', (event) => {
      const action = event.target.closest('[data-action]')?.dataset.action;
      if (action === 'go-episodes') routeTo('episodes');
      if (action === 'go-wizard') routeTo('auto-episode', { episode: hero?.id ?? '' });
      if (action === 'go-calendar') routeTo('calendar');
      if (action === 'go-hero') routeTo('episodes', { episode: hero?.id ?? '' });
    });
  },
};

function escapeDate(value) {
  return value ? formatDate(value) : 'unscheduled';
}

function relativeDue(date) {
  if (!date) return 'unscheduled';
  const diff = Math.round((new Date(date) - new Date()) / 86400000);
  if (diff === 0) return 'today';
  if (diff === 1) return 'tomorrow';
  if (diff === -1) return 'yesterday';
  if (diff < 0) return `${Math.abs(diff)} days late`;
  return `in ${diff} days`;
}
