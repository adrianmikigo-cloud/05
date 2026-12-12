// Editing & Assembly — timeline, edit notes and the export bench.

import { icon } from '../icons.js';
import { esc, raw, toast, formValues } from '../ui.js';
import { allEpisodes, findEpisode, episodeProgress, focusEpisode } from '../model.js';
import { mutate } from '../state.js';
import { pageHead, card, btn, empty, field } from './_shared.js';
import { routeTo } from '../app.js';
import { download, toCsv, srtTime, formatDuration, pad2 } from '../utils.js';

const PRESETS = [
  { id: 'shorts', name: 'YouTube Shorts', w: 1080, h: 1920, ratio: '9:16', note: 'Vertical. Keep text above the bottom 25 %.', maxLength: '60 s' },
  { id: 'landscape', name: 'Standard episode', w: 1920, h: 1080, ratio: '16:9', note: 'The default for episodic content.', maxLength: '5–12 min' },
  { id: 'square', name: 'Square / social', w: 1080, h: 1080, ratio: '1:1', note: 'Good for teasers and cross-posting.', maxLength: '60 s' },
];

export default {
  async render(root, { project: p, params }) {
    const episodes = allEpisodes(p);
    const episode = params.episode ? findEpisode(p, params.episode)?.episode ?? focusEpisode(p) : focusEpisode(p);
    const scenes = episode?.scenes ?? [];
    const totalDuration = scenes.reduce((n, s) => n + (Number(s.duration) || 0), 0);
    const activePreset = params.preset ?? (p.aspect === '9:16' ? 'shorts' : p.aspect === '1:1' ? 'square' : 'landscape');
    const preset = PRESETS.find((x) => x.id === activePreset) ?? PRESETS[1];
    const sequence = episode?.editing?.sequence ?? [];

    root.innerHTML = `
      ${pageHead({
        title: 'Editing & Assembly',
        sub: 'Cut order, transition notes and every export the editor needs.',
        actions: `${btn('Open publisher', { action: 'to-publisher', iconName: 'youtube', variant: 'ghost' })}${btn('Export everything', { action: 'export-all', iconName: 'download', variant: 'primary' })}`,
      })}

      <div class="edit-bar">
        <label class="field field--inline"><span class="field__label">Episode</span>
          <select class="input input--inline" data-episode-select>
            ${episodes.map((ep) => `<option value="${esc(ep.id)}" ${ep.id === episode?.id ? 'selected' : ''}>EP${String(ep.number).padStart(2, '0')} · ${esc(ep.name)}</option>`).join('')}
          </select>
        </label>
        <div class="segmented segmented--small">
          ${PRESETS.map((ps) => `<button type="button" class="${ps.id === activePreset ? 'is-active' : ''}" data-preset="${ps.id}">${esc(ps.name)}</button>`).join('')}
        </div>
        <div class="edit-bar__stats">
          <span><b>${preset.w}×${preset.h}</b> ${esc(preset.ratio)}</span>
          <span><b>${formatDuration(totalDuration)}</b> timeline</span>
          <span><b>${episodeProgress(episode ?? {})}%</b> ready</span>
        </div>
      </div>

      <div class="two-col two-col--wide-left">
        <div class="stack">
          ${card({
            title: 'Timeline',
            sub: 'Scene order as it will cut together. Drag order with the arrows.',
            flush: true,
            body: scenes.length ? `
              <div class="timeline">
                <div class="timeline__ruler">
                  ${[0, 0.25, 0.5, 0.75, 1].map((f) => `<span style="left:${f * 100}%">${formatDuration(totalDuration * f)}</span>`).join('')}
                </div>
                <div class="timeline__track">
                  ${scenes.map((scene) => {
                    const width = totalDuration ? ((Number(scene.duration) || 0) / totalDuration) * 100 : 0;
                    return `
                      <button class="timeline__clip timeline__clip--${esc(scene.status)}" style="width:${Math.max(width, 6)}%" data-action="open-scene" data-scene="${esc(scene.id)}" title="${esc(scene.name)} · ${formatDuration(scene.duration)}">
                        <span>${String(scene.number).padStart(2, '0')}</span>
                        <em>${esc(scene.name)}</em>
                      </button>`;
                  }).join('')}
                </div>
                <div class="timeline__legend">
                  ${['idea', 'storyboard', 'image-approved', 'animation-approved', 'audio-approved', 'ready-for-editing', 'completed'].map((s) => `
                    <span><i class="timeline__swatch timeline__clip--${s}"></i>${esc(s.replace(/-/g, ' '))}</span>`).join('')}
                </div>
              </div>` : empty('Nothing to cut yet', 'Scenes appear here once an episode has them.'),
          })}

          ${card({
            title: 'Assembly list',
            flush: true,
            body: scenes.length ? `
              <div class="table-wrap">
                <table class="table table--dense">
                  <thead><tr><th>#</th><th>Scene</th><th>In</th><th>Out</th><th>Dur</th><th>Audio</th><th>Order</th></tr></thead>
                  <tbody>
                    ${(() => {
                      let clock = 0;
                      return scenes.map((scene, index) => {
                        const start = clock;
                        clock += Number(scene.duration) || 0;
                        return `
                          <tr>
                            <td class="mono">${pad2(scene.number)}</td>
                            <td>${esc(scene.name)}</td>
                            <td class="mono">${formatDuration(start)}</td>
                            <td class="mono">${formatDuration(start + (Number(scene.duration) || 0))}</td>
                            <td>${formatDuration(scene.duration)}</td>
                            <td>${(scene.audio?.dialogue ?? []).length ? `${(scene.audio.dialogue.filter((l) => l.assetId).length)}/${scene.audio.dialogue.length}` : '—'}</td>
                            <td class="order-btns">
                              <button class="icon-btn icon-btn--tiny" data-action="move-up" data-index="${index}" ${index === 0 ? 'disabled' : ''}>${icon('chevronDown', 11)}</button>
                              <button class="icon-btn icon-btn--tiny" data-action="move-down" data-index="${index}" ${index === scenes.length - 1 ? 'disabled' : ''}>${icon('chevronDown', 11)}</button>
                            </td>
                          </tr>`;
                      }).join('');
                    })()}
                  </tbody>
                </table>
              </div>` : `<p class="muted" style="padding:14px">No scenes.</p>`,
          })}

          ${card({
            title: 'Edit notes',
            body: `
              <form class="form-grid" data-edit-notes>
                ${field({ label: 'Cutting notes', name: 'notes', value: episode?.editing?.notes ?? '', rows: 3, hint: 'Where to cut, what to hold.' })}
                ${field({ label: 'Transitions', name: 'transitions', value: episode?.editing?.transitions ?? '', rows: 2 })}
                ${field({ label: 'Subtitle style', name: 'subtitles', value: episode?.editing?.subtitles ?? '', rows: 2 })}
              </form>
              <div class="card__foot-inline">${btn('Save notes', { action: 'save-notes', variant: 'ghost', size: 'sm', iconName: 'save' })}</div>`,
          })}

          ${card({
            title: 'Export bench',
            sub: 'Every export is generated in the browser from the data you see.',
            body: `<div class="export-grid">
              ${EXPORTS.map((exp) => `
                <button class="export-card" data-action="export" data-format="${exp.id}">
                  <span class="export-card__icon">${icon(exp.icon, 16)}</span>
                  <b>${esc(exp.name)}</b>
                  <span>${esc(exp.description)}</span>
                  <em>${esc(exp.ext)}</em>
                </button>`).join('')}
            </div>`,
          })}
        </div>

        <div class="stack">
          ${card({
            title: 'Output preset',
            body: `
              <div class="preset-preview preset-preview--${esc(preset.ratio.replace(':', '-'))}">
                <span>${preset.w} × ${preset.h}</span>
              </div>
              <h3 style="margin-top:12px">${esc(preset.name)}</h3>
              <p class="muted">${esc(preset.note)} Recommended length: ${esc(preset.maxLength)}.</p>
              <dl class="defs" style="margin-top:10px">
                <div class="def"><dt>Aspect</dt><dd>${esc(preset.ratio)}</dd></div>
                <div class="def"><dt>Frame rate</dt><dd>${p.fps} fps</dd></div>
                <div class="def"><dt>Language</dt><dd>${esc(p.language)}</dd></div>
              </dl>`,
          })}

          ${card({
            title: 'Readiness before export',
            body: `
              <ul class="check-list">
                ${readiness(p, episode).map((item) => `
                  <li class="check-list__item ${item.ok ? 'is-ok' : 'is-missing'}">
                    <span class="check-list__box">${icon(item.ok ? 'check' : 'x', 12)}</span>
                    <span>${esc(item.label)}</span>
                  </li>`).join('')}
              </ul>`,
          })}

          ${card({
            title: 'Hand-off',
            sub: 'What an editor receives',
            body: `
              <ol class="handoff">
                <li><b>Sequence JSON</b> — scene order with durations, for an automated assembly script.</li>
                <li><b>Scene CSV</b> — a spreadsheet with timecode columns.</li>
                <li><b>Dialogue TXT + SRT</b> — timestamped lines for subtitles.</li>
                <li><b>Asset list CSV</b> — every file with folder and license.</li>
                <li><b>Production report</b> — readiness, gaps, and what is still missing.</li>
              </ol>`,
          })}
        </div>
      </div>`;

    root.addEventListener('change', (event) => {
      if (event.target.matches('[data-episode-select]')) routeTo('editing', { episode: event.target.value, preset: activePreset });
    });

    root.addEventListener('click', (event) => {
      const presetBtn = event.target.closest('[data-preset]');
      if (presetBtn) { routeTo('editing', { episode: episode?.id ?? '', preset: presetBtn.dataset.preset }); return; }

      const actionEl = event.target.closest('[data-action]');
      if (!actionEl) return;
      const action = actionEl.dataset.action;

      if (action === 'to-publisher') routeTo('publishing', { episode: episode?.id ?? '' });
      if (action === 'open-scene') routeTo('scene-manager', { episode: episode?.id ?? '', scene: actionEl.dataset.scene });
      if (action === 'save-notes') {
        const values = formValues(root.querySelector('[data-edit-notes]'));
        mutate((proj) => {
          const ep = findEpisode(proj, episode.id)?.episode;
          if (!ep) return false;
          ep.editing = { ...ep.editing, ...values };
          return true;
        });
        toast('Edit notes saved', 'success');
      }
      if (action === 'move-up' || action === 'move-down') {
        const index = Number(actionEl.dataset.index);
        mutate((proj) => {
          const ep = findEpisode(proj, episode.id)?.episode;
          if (!ep) return false;
          const target = action === 'move-up' ? index - 1 : index + 1;
          if (target < 0 || target >= ep.scenes.length) return false;
          const [moved] = ep.scenes.splice(index, 1);
          ep.scenes.splice(target, 0, moved);
          ep.scenes.forEach((s, i) => { s.number = i + 1; });
          return true;
        });
      }
      if (action === 'export') exportFormat(p, episode, actionEl.dataset.format, preset);
      if (action === 'export-all') {
        for (const exp of EXPORTS) exportFormat(p, episode, exp.id, preset, { quiet: true });
        toast(`${EXPORTS.length} files exported`, 'success');
      }
    });
  },
};

const EXPORTS = [
  { id: 'sequence', name: 'Sequence JSON', description: 'Ordered scenes, durations, start times.', ext: '.json', icon: 'list' },
  { id: 'scene-csv', name: 'Scene CSV', description: 'Spreadsheet with timecode and status.', ext: '.csv', icon: 'grid' },
  { id: 'dialogue', name: 'Dialogue TXT', description: 'All spoken lines, scene by scene.', ext: '.txt', icon: 'script' },
  { id: 'srt', name: 'Subtitles SRT', description: 'Timestamped subtitles from dialogue.', ext: '.srt', icon: 'film' },
  { id: 'assets', name: 'Asset list CSV', description: 'Every asset with folder and license.', ext: '.csv', icon: 'archive' },
  { id: 'report', name: 'Production report', description: 'Readiness, gaps and outstanding work.', ext: '.md', icon: 'gauge' },
];

function readiness(p, episode) {
  const scenes = episode?.scenes ?? [];
  const shots = scenes.flatMap((s) => s.shots ?? []);
  const lines = scenes.flatMap((s) => s.audio?.dialogue ?? []);
  return [
    { label: 'Episode has scenes', ok: scenes.length > 0 },
    { label: 'Every scene has a storyboard', ok: scenes.length > 0 && scenes.every((s) => (s.shots ?? []).length > 0) },
    { label: 'Every shot has an image prompt', ok: shots.length > 0 && shots.every((s) => Boolean(s.imagePrompt)) },
    { label: 'Every shot has an animation prompt', ok: shots.length > 0 && shots.every((s) => Boolean(s.animationPrompt)) },
    { label: 'Every dialogue line is recorded', ok: lines.length > 0 && lines.every((l) => l.assetId) },
    { label: 'All scenes reached editing', ok: scenes.length > 0 && scenes.every((s) => ['ready-for-editing', 'completed'].includes(s.status)) },
    { label: 'Publishing checklist complete', ok: Object.values(episode?.publishing?.checklist ?? {}).every(Boolean) },
  ];
}

function scenesOf(episode) {
  return episode?.scenes ?? [];
}

function exportFormat(p, episode, format, preset, { quiet = false } = {}) {
  if (!episode) { toast('No episode selected', 'error'); return; }
  const scenes = scenesOf(episode);
  const base = `ep${pad2(episode.number)}-${episode.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}`;
  let clock = 0;
  const timed = scenes.map((scene) => {
    const start = clock;
    clock += Number(scene.duration) || 0;
    return { scene, start, end: clock };
  });

  if (format === 'sequence') {
    const payload = {
      project: { id: p.id, name: p.name, fps: p.fps, resolution: `${preset.w}x${preset.h}`, aspect: preset.ratio },
      episode: { number: episode.number, name: episode.name, duration: clock },
      exportedAt: new Date().toISOString(),
      sequence: timed.map(({ scene, start, end }) => ({
        id: scene.id,
        order: scene.number,
        name: scene.name,
        status: scene.status,
        startSeconds: start,
        endSeconds: end,
        locationId: scene.locationId,
        characterIds: scene.characterIds,
        shots: scene.shots.map((shot) => ({
          number: shot.number, duration: shot.duration, shotSize: shot.shotSize,
          imageAssetId: shot.imageAssetId, animationAssetId: shot.animationAssetId,
        })),
        dialogue: (scene.audio?.dialogue ?? []).map((line) => ({ characterId: line.characterId, text: line.text, assetId: line.assetId })),
      })),
    };
    download(`${base}-sequence.json`, JSON.stringify(payload, null, 2));
  }

  if (format === 'scene-csv') {
    const rows = [['Order', 'Scene', 'Status', 'Location', 'In', 'Out', 'Duration', 'Shots', 'Dialogue lines', 'Cast']];
    for (const { scene, start, end } of timed) {
      rows.push([
        scene.number, scene.name, scene.status,
        p.locations.find((l) => l.id === scene.locationId)?.name ?? '',
        formatDuration(start), formatDuration(end), scene.duration,
        (scene.shots ?? []).length, (scene.audio?.dialogue ?? []).length,
        (scene.characterIds ?? []).map((id) => p.characters.find((c) => c.id === id)?.name).filter(Boolean).join(' / '),
      ]);
    }
    download(`${base}-scenes.csv`, toCsv(rows), 'text/csv');
  }

  if (format === 'dialogue') {
    const lines = [`${episode.name} — dialogue`, `Runtime target: ${episode.duration} min`, ''];
    for (const { scene, start } of timed) {
      lines.push(`SCENE ${pad2(scene.number)} — ${scene.name.toUpperCase()}  [${formatDuration(start)}]`);
      const dialogue = scene.audio?.dialogue ?? [];
      if (!dialogue.length) lines.push('  (no dialogue)', '');
      for (const line of dialogue) {
        const character = p.characters.find((c) => c.id === line.characterId);
        lines.push(`  ${character?.name?.toUpperCase() ?? 'UNKNOWN'}: ${line.text}`);
      }
      lines.push('');
    }
    download(`${base}-dialogue.txt`, lines.join('\n'), 'text/plain');
  }

  if (format === 'srt') {
    let index = 1;
    let cursor = 0;
    const blocks = [];
    for (const { scene } of timed) {
      const lines = scene.audio?.dialogue ?? [];
      const sceneDuration = Number(scene.duration) || 30;
      const per = lines.length ? Math.max(1.5, sceneDuration / lines.length) : 0;
      for (const line of lines) {
        const character = p.characters.find((c) => c.id === line.characterId);
        const start = cursor;
        const end = Math.min(cursor + per, cursor + sceneDuration);
        blocks.push(`${index}\n${srtTime(start)} --> ${srtTime(end)}\n${character?.name ?? ''}: ${line.text}\n`);
        index += 1;
        cursor = end;
      }
      cursor = Math.max(cursor, (timed.find((t) => t.scene === scene)?.end ?? cursor));
    }
    download(`${base}-subtitles.srt`, blocks.join('\n'), 'application/x-subrip');
  }

  if (format === 'assets') {
    const rows = [['Name', 'Kind', 'Folder', 'Size (bytes)', 'License', 'Linked character', 'Linked location', 'Linked episode']];
    for (const asset of p.assets) {
      rows.push([
        asset.name, asset.kind, asset.folder, asset.size ?? 0, asset.license ?? '',
        p.characters.find((c) => c.id === asset.links?.characterId)?.name ?? '',
        p.locations.find((l) => l.id === asset.links?.locationId)?.name ?? '',
        allEpisodes(p).find((e) => e.id === asset.links?.episodeId)?.name ?? '',
      ]);
    }
    download(`${base}-assets.csv`, toCsv(rows), 'text/csv');
  }

  if (format === 'report') {
    const checks = readiness(p, episode);
    const done = checks.filter((c) => c.ok).length;
    const lines = [
      `# Production report — ${episode.name}`,
      '',
      `Project: ${p.name}  `,
      `Episode: EP${pad2(episode.number)}  `,
      `Runtime: ${formatDuration(clock)}  `,
      `Export preset: ${preset.name} (${preset.w}×${preset.h})  `,
      `Generated: ${new Date().toISOString()}`,
      '',
      `## Readiness: ${Math.round((done / checks.length) * 100)} %`,
      '',
      ...checks.map((c) => `- [${c.ok ? 'x' : ' '}] ${c.label}`),
      '',
      '## Scenes',
      '',
      '| # | Scene | Status | Duration | Shots | Dialogue |',
      '| --- | --- | --- | --- | --- | --- |',
      ...scenes.map((s) => `| ${s.number} | ${s.name} | ${s.status} | ${s.duration}s | ${(s.shots ?? []).length} | ${(s.audio?.dialogue ?? []).length} |`),
      '',
      '## Outstanding tasks',
      '',
      ...p.tasks.filter((t) => !t.done).map((t) => `- ${t.title} (${t.stage}, due ${t.due || 'unscheduled'})`),
      '',
    ];
    download(`${base}-report.md`, lines.join('\n'), 'text/markdown');
  }

  if (!quiet) toast('Export downloaded', 'success', 1600);
}
