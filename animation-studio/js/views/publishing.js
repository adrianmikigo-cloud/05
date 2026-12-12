// YouTube Publisher — metadata, scheduling and a pre-flight checklist.
// The studio never claims to publish: it prepares the upload package.

import { icon } from '../icons.js';
import { esc, raw, toast, formValues, copyText } from '../ui.js';
import { allEpisodes, findEpisode, focusEpisode } from '../model.js';
import { mutate } from '../state.js';
import { pageHead, card, btn, empty, field, hydrateThumbs } from './_shared.js';
import { download, formatDate } from '../utils.js';

const CHECKLIST = [
  { id: 'video', label: 'Final render exported and watched end to end' },
  { id: 'audio', label: 'Audio levels checked, no clipping, music licensed' },
  { id: 'subtitles', label: 'Subtitles generated and proofread' },
  { id: 'thumbnail', label: 'Thumbnail attached and legible at 320 px' },
  { id: 'description', label: 'Description, links and credits written' },
  { id: 'license', label: 'Music and asset licenses recorded' },
  { id: 'playback', label: 'Playback tested at 1080p and on mobile' },
];

export default {
  async render(root, { project: p, params }) {
    const episodes = allEpisodes(p);
    const episode = params.episode ? findEpisode(p, params.episode)?.episode ?? focusEpisode(p) : focusEpisode(p);
    if (!episode) {
      root.innerHTML = `${pageHead({ title: 'YouTube Publisher', sub: 'No episodes yet.' })}${empty('Nothing to publish', 'Create an episode first.')}`;
      return;
    }
    const pub = episode.publishing ?? {};
    const checklist = pub.checklist ?? {};
    const done = CHECKLIST.filter((c) => checklist[c.id]).length;
    const ready = done === CHECKLIST.length;

    root.innerHTML = `
      ${pageHead({
        title: 'YouTube Publisher',
        sub: 'Prepare the upload package. Copy each field into YouTube Studio.',
        actions: `${btn('Export upload package', { action: 'export', iconName: 'download', variant: 'primary' })}
                  ${btn('Copy description', { action: 'copy-desc', iconName: 'copy', variant: 'ghost' })}`,
      })}

      <div class="callout callout--info">${icon('info', 16)}<div><b>This app does not upload to YouTube.</b> There is no account connection and no API key anywhere. It prepares every field, then you paste them into YouTube Studio — that is the whole publishing step.</div></div>

      <div class="publish-layout">
        <div class="stack">
          ${card({
            title: 'Upload package',
            sub: `EP${String(episode.number).padStart(2, '0')} · ${episode.name}`,
            body: `
              <form class="form-grid" data-pub-form>
                ${field({ label: 'Video title', name: 'title', value: pub.title, attrs: 'class="span-2"', hint: 'YouTube truncates near 70 characters in most feeds.' })}
                ${field({ label: 'Description', name: 'description', value: pub.description, rows: 6, attrs: 'class="span-2"' })}
                ${field({ label: 'Tags', name: 'tags', value: pub.tags, attrs: 'class="span-2"', hint: 'Comma separated, keep under 500 characters total.' })}
                ${field({ label: 'Hashtags', name: 'hashtags', value: pub.hashtags, attrs: 'class="span-2"' })}
                ${field({ label: 'Playlist', name: 'playlist', value: pub.playlist })}
                ${field({ label: 'Scheduled date', name: 'scheduledFor', value: pub.scheduledFor, type: 'date' })}
                ${field({ label: 'Pinned comment', name: 'pinnedComment', value: pub.pinnedComment, rows: 2, attrs: 'class="span-2"' })}
                ${field({ label: 'Social caption', name: 'social', value: pub.social, rows: 2, attrs: 'class="span-2"' })}
              </form>
              <div class="card__foot-inline">
                ${btn('Save metadata', { action: 'save', variant: 'primary', size: 'sm', iconName: 'save' })}
                <span class="muted">${esc(pub.title?.length ?? 0)} chars title · ${esc(pub.description?.length ?? 0)} chars description</span>
              </div>`,
          })}

          ${card({
            title: 'Pre-flight checklist',
            sub: `${done} of ${CHECKLIST.length} complete`,
            body: `
              <ul class="preflight">
                ${CHECKLIST.map((item) => `
                  <li>
                    <label class="check-row">
                      <input type="checkbox" data-check="${esc(item.id)}" ${checklist[item.id] ? 'checked' : ''}>
                      <span>${esc(item.label)}</span>
                    </label>
                  </li>`).join('')}
              </ul>
              ${ready
                ? `<div class="callout callout--ok" style="margin-top:12px">${icon('check', 15)}<div>Everything on the checklist is ticked. The package is ready to paste into YouTube Studio.</div></div>`
                : `<div class="callout callout--warn" style="margin-top:12px">${icon('alert', 15)}<div>${CHECKLIST.length - done} item${CHECKLIST.length - done === 1 ? '' : 's'} still open. The button below stays disabled until every box is ticked.</div></div>`}
              <div class="card__foot-inline">
                ${btn('Copy full package', { action: 'copy-package', variant: ready ? 'primary' : 'ghost', size: 'sm', iconName: 'copy', attrs: ready ? '' : 'disabled' })}
              </div>`,
          })}
        </div>

        <div class="stack">
          ${card({
            title: 'Video preview card',
            body: `
              <div class="yt-card">
                <div class="yt-card__thumb" data-thumb="${esc(episode.thumbnail ?? '')}">
                  ${!episode.thumbnail ? `<span>${icon('youtube', 22)}<em>no thumbnail</em></span>` : ''}
                  <span class="yt-card__time">${episode.duration}:00</span>
                </div>
                <div class="yt-card__meta">
                  <b>${esc(pub.title || 'Video title preview')}</b>
                  <span>${esc(p.name)} · Scheduled ${esc(formatDate(pub.scheduledFor))}</span>
                </div>
              </div>
              <dl class="defs" style="margin-top:12px">
                <div class="def"><dt>Playlist</dt><dd>${esc(pub.playlist || '—')}</dd></div>
                <div class="def"><dt>Hashtags</dt><dd>${esc(pub.hashtags || '—')}</dd></div>
                <div class="def"><dt>Ready</dt><dd>${ready ? 'Yes' : 'No'}</dd></div>
              </dl>`,
          })}

          ${card({
            title: 'Metadata helpers',
            body: `
              <div class="helper-list">
                <button class="helper" data-action="gen-desc"><b>Build a description from the episode</b><span>Uses the real logline, cast and runtime.</span></button>
                <button class="helper" data-action="gen-tags"><b>Generate tags from the data</b><span>Series name, characters, genre.</span></button>
                <button class="helper" data-action="gen-hashtags"><b>Hashtags from the series</b><span>Three tags, no duplicates.</span></button>
              </div>`,
          })}

          ${card({
            title: 'Publishing queue',
            sub: 'Every episode, by scheduled date.',
            flush: true,
            body: `<div class="publish-queue">
              ${[...episodes].sort((a, b) => String(a.publishing?.scheduledFor ?? '').localeCompare(String(b.publishing?.scheduledFor ?? ''))).map((ep) => `
                <a class="publish-queue__row ${ep.id === episode.id ? 'is-active' : ''}" href="#/publishing?episode=${esc(ep.id)}">
                  <span class="mono">EP${String(ep.number).padStart(2, '0')}</span>
                  <span>${esc(ep.name)}</span>
                  <span class="muted">${esc(ep.publishing?.scheduledFor ? formatDate(ep.publishing.scheduledFor) : 'unscheduled')}</span>
                </a>`).join('')}
            </div>`,
          })}
        </div>
      </div>`;

    hydrateThumbs(root);

    root.addEventListener('change', (event) => {
      const check = event.target.closest('[data-check]');
      if (check) {
        mutate((proj) => {
          const ep = findEpisode(proj, episode.id)?.episode;
          if (!ep) return false;
          ep.publishing.checklist[check.dataset.check] = check.checked;
          return true;
        });
        routeTo('publishing', { episode: episode.id });
      }
    });

    root.addEventListener('click', (event) => {
      const actionEl = event.target.closest('[data-action]');
      if (!actionEl) return;
      const action = actionEl.dataset.action;
      const save = () => {
        const values = formValues(root.querySelector('[data-pub-form]'));
        mutate((proj) => {
          const ep = findEpisode(proj, episode.id)?.episode;
          if (!ep) return false;
          ep.publishing = { ...ep.publishing, ...values };
          return true;
        });
        return values;
      };
      if (action === 'save') { save(); toast('Publishing metadata saved', 'success'); }
      if (action === 'gen-desc') {
        const cast = p.characters.map((c) => c.name).join(', ');
        const desc = [
          episode.description || '',
          '',
          `In this episode of ${p.name}: ${episode.name}.`,
          cast ? `Featuring ${cast}.` : '',
          '',
          `Series: ${p.series[0]?.name ?? p.name}`,
          `Episode ${episode.number} · ${episode.duration} minutes`,
          '',
          'Made with Universal Animation Studio — a local-first production tool.',
        ].filter((line) => line !== null).join('\n');
        const fieldNode = root.querySelector('[name="description"]');
        if (fieldNode) fieldNode.value = desc;
        save();
        toast('Description built from episode data', 'success');
      }
      if (action === 'gen-tags') {
        const tags = [p.series[0]?.name, p.name, p.genre, ...p.characters.slice(0, 3).map((c) => c.name), 'animation', 'cartoon'].filter(Boolean);
        const fieldNode = root.querySelector('[name="tags"]');
        if (fieldNode) fieldNode.value = [...new Set(tags)].join(', ');
        save();
        toast('Tags generated', 'success', 1600);
      }
      if (action === 'gen-hashtags') {
        const tags = [`#${p.name.replace(/[^A-Za-z0-9]/g, '')}`, '#Animation', `#EP${episode.number}`];
        const fieldNode = root.querySelector('[name="hashtags"]');
        if (fieldNode) fieldNode.value = tags.join(' ');
        save();
      }
      if (action === 'copy-desc') {
        const values = formValues(root.querySelector('[data-pub-form]'));
        copyText(values.description || 'Description is empty', values.description ? 'Description copied' : 'Nothing to copy');
      }
      if (action === 'copy-package') {
        const values = formValues(root.querySelector('[data-pub-form]'));
        const checklistText = CHECKLIST.map((c) => `${checklist[c.id] ? '[x]' : '[ ]'} ${c.label}`).join('\n');
        const pack = [
          `TITLE\n${values.title}`,
          `\nDESCRIPTION\n${values.description}`,
          `\nTAGS\n${values.tags}`,
          `\nHASHTAGS\n${values.hashtags}`,
          `\nPLAYLIST\n${values.playlist}`,
          `\nSCHEDULE\n${values.scheduledFor}`,
          `\nPINNED COMMENT\n${values.pinnedComment}`,
          `\nSOCIAL\n${values.social}`,
          `\nCHECKLIST\n${checklistText}`,
        ].join('\n');
        copyText(pack, 'Upload package copied');
      }
      if (action === 'export') {
        const values = formValues(root.querySelector('[data-pub-form]'));
        const payload = {
          format: 'animation-studio.upload-package',
          version: 1,
          project: p.name,
          episode: { number: episode.number, name: episode.name, duration: episode.duration },
          youtube: values,
          checklist,
          assets: p.assets.filter((a) => a.links?.episodeId === episode.id).map((a) => ({ name: a.name, kind: a.kind, folder: a.folder })),
          exportedAt: new Date().toISOString(),
        };
        download(`upload-package-ep${String(episode.number).padStart(2, '0')}.json`, JSON.stringify(payload, null, 2));
        toast('Upload package exported', 'success');
      }
    });
  },
};
