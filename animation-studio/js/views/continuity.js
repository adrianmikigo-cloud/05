// Continuity Manager — cross-episode checks for characters, locations and props.

import { icon } from '../icons.js';
import { esc, raw, toast } from '../ui.js';
import { allEpisodes, allScenes, SCENE_STATUS_LABEL } from '../model.js';
import { mutate } from '../state.js';
import { checkSceneContinuity, sceneQuality } from '../generators.js';
import { pageHead, card, btn, empty, hydrateThumbs } from './_shared.js';
import { routeTo } from '../app.js';

export default {
  async render(root, { project: p }) {
    const scenes = allScenes(p);
    const report = scenes.map((scene) => ({
      scene,
      rules: checkSceneContinuity(p, scene),
      quality: sceneQuality(p, scene),
    }));

    const failing = report.filter((r) => r.rules.some((rule) => !rule.ok));
    const ruleStats = report[0]
      ? report[0].rules.map((_, index) => ({
        label: report[0].rules[index].label,
        pass: report.filter((r) => r.rules[index].ok).length,
        total: report.length,
      }))
      : [];

    const lockedIssues = p.characters.filter((c) => !c.designApproved).map((c) => ({
      kind: 'Character', name: c.name, issue: 'Design not approved', href: `#/characters?character=${c.id}`,
    }));
    const locationIssues = p.locations.filter((l) => !l.primaryReferenceId).map((l) => ({
      kind: 'Location', name: l.name, issue: 'No master plate', href: `#/locations?location=${l.id}`,
    }));
    const sceneIssues = scenes.filter((s) => !s.continuity).map((s) => ({
      kind: 'Scene', name: s.name, issue: 'No continuity note', href: `#/scene-manager?scene=${s.id}`,
    }));
    const unlicensed = p.assets.filter((a) => !a.license).map((a) => ({
      kind: 'Asset', name: a.name, issue: 'No license recorded', href: '#/assets',
    }));

    const issues = [...lockedIssues, ...locationIssues, ...sceneIssues, ...unlicensed];

    root.innerHTML = `
      ${pageHead({
        title: 'Continuity Manager',
        sub: `${scenes.length} scenes checked against ${ruleStats.length} rules · ${issues.length} open issues`,
        actions: btn('Run check', { action: 'run', iconName: 'shield', variant: 'primary' }),
      })}

      <div class="stats stats--compact">
        <div class="stat"><span class="stat__value">${scenes.length - failing.length}</span><span class="stat__label">Scenes passing every rule</span></div>
        <div class="stat ${failing.length ? 'stat--warn' : ''}"><span class="stat__value">${failing.length}</span><span class="stat__label">Scenes with a break</span></div>
        <div class="stat"><span class="stat__value">${p.characters.filter((c) => c.designApproved).length}/${p.characters.length}</span><span class="stat__label">Characters approved</span></div>
        <div class="stat ${unlicensed.length ? 'stat--warn' : ''}"><span class="stat__value">${unlicensed.length}</span><span class="stat__label">Assets without a license</span></div>
      </div>

      <div class="two-col two-col--wide-left">
        <div class="stack">
          ${card({
            title: 'Rule summary',
            sub: 'Rate across every scene in the project.',
            body: ruleStats.length ? `<div class="bars">
              ${ruleStats.map((rule) => {
                const pct = rule.total ? Math.round((rule.pass / rule.total) * 100) : 0;
                return `<div class="bar-row">
                  <span class="bar-row__label">${esc(rule.label)}</span>
                  <span class="bar-row__track"><span class="bar-row__fill ${pct === 100 ? 'is-ok' : pct >= 60 ? 'is-warn' : 'is-bad'}" style="width:${pct}%"></span></span>
                  <span class="bar-row__val">${rule.pass}/${rule.total}</span>
                </div>`;
              }).join('')}
            </div>` : `<p class="muted">No scenes yet.</p>`,
          })}

          ${card({
            title: 'Scene check',
            sub: 'Every scene, with the rules it fails.',
            flush: true,
            body: report.length ? `
              <div class="continuity-list">
                ${report.filter((r) => r.quality.percent < 100).slice(0, 20).map(({ scene, rules, quality }) => {
                  const failed = rules.filter((rule) => !rule.ok);
                  return `
                    <div class="continuity-row">
                      <div class="continuity-row__head">
                        <b>${esc(scene.name)}</b>
                        <span class="pill pill--${quality.percent > 70 ? 'green' : quality.percent > 40 ? 'yellow' : 'red'}"><i></i>${quality.percent}%</span>
                      </div>
                      <div class="continuity-row__rules">
                        ${failed.map((rule) => `<span class="rule-tag">${icon('x', 10)}${esc(rule.label)}</span>`).join('')}
                      </div>
                      <div class="continuity-row__actions">
                        <button class="chip" data-action="open-scene" data-scene="${esc(scene.id)}">Open scene</button>
                        <button class="chip" data-action="note" data-scene="${esc(scene.id)}">Add continuity note</button>
                      </div>
                    </div>`;
                }).join('') || `<p class="muted" style="padding:16px">Every scene passes every rule. Suspicious, but good.</p>`}
              </div>` : `<p class="muted" style="padding:16px">No scenes to check yet.</p>`,
          })}
        </div>

        <div class="stack">
          ${card({
            title: 'Open issues',
            sub: 'Things that will bite you later.',
            flush: true,
            body: issues.length ? `<div class="issue-list">
              ${issues.slice(0, 30).map((issue) => `
                <a class="issue-row" href="${esc(issue.href)}">
                  <span class="issue-row__kind">${esc(issue.kind)}</span>
                  <span class="issue-row__body"><b>${esc(issue.name)}</b><span>${esc(issue.issue)}</span></span>
                  ${icon('chevron', 12)}
                </a>`).join('')}
            </div>` : `<p class="muted" style="padding:16px">No open issues.</p>`,
          })}

          ${card({
            title: 'Character locks',
            body: `<ul class="lock-list">
              ${p.characters.map((c) => `
                <li>
                  <span>${esc(c.name)}</span>
                  <span class="pill pill--${c.designApproved ? 'green' : 'yellow'}"><i></i>${c.designApproved ? 'approved' : 'pending'}</span>
                  <button class="icon-btn icon-btn--tiny" data-action="toggle-approve" data-character="${esc(c.id)}" title="Toggle approval">${icon('check', 12)}</button>
                </li>`).join('')}
            </ul>`,
          })}
        </div>
      </div>`;

    root.addEventListener('click', (event) => {
      const actionEl = event.target.closest('[data-action]');
      if (!actionEl) return;
      const action = actionEl.dataset.action;
      if (action === 'run') { toast('Continuity re-checked against current data', 'success'); routeTo('continuity'); }
      if (action === 'open-scene') routeTo('scene-manager', { scene: actionEl.dataset.scene });
      if (action === 'note') {
        const sceneId = actionEl.dataset.scene;
        const scene = allScenes(p).find((s) => s.id === sceneId);
        openNoteDialog(scene);
      }
      if (action === 'toggle-approve') {
        mutate((proj) => {
          const c = proj.characters.find((x) => x.id === actionEl.dataset.character);
          if (!c) return false;
          c.designApproved = !c.designApproved;
          return true;
        });
        routeTo('continuity');
      }
    });
  },
};

async function openNoteDialog(scene) {
  const { openModal, formValues, field } = await import('../ui.js');
  openModal({
    title: `Continuity note — ${scene.name}`,
    size: 'sm',
    render: () => `<form data-note-form>${field({ label: 'What must stay consistent?', name: 'continuity', value: scene.continuity, rows: 4 })}</form>`,
    onMount: (api, root) => {
      api.setFooter(`<button class="btn btn--ghost" data-cancel>Cancel</button><button class="btn btn--primary" data-ok>Save note</button>`);
      root.querySelector('[data-cancel]').addEventListener('click', () => api.close(null));
      root.querySelector('[data-ok]').addEventListener('click', () => {
        const values = formValues(root.querySelector('[data-note-form]'));
        mutate((proj) => {
          for (const series of proj.series) for (const season of series.seasons) for (const episode of season.episodes) {
            const target = (episode.scenes ?? []).find((s) => s.id === scene.id);
            if (target) { target.continuity = values.continuity; return true; }
          }
          return false;
        });
        api.close(true);
        toast('Continuity note saved', 'success');
      });
    },
  });
}
