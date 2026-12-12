// Projects — create, edit, duplicate, archive, delete, export.

import { icon } from '../icons.js';
import { esc, raw, toast, openModal, formValues } from '../ui.js';
import { productionStats, makeProject, nowIso } from '../model.js';
import { state, project, mutate, addProject, removeProject, duplicateProject, setActiveProject, flush, insertProject } from '../state.js';
import { pageHead, card, btn, empty, confirmDelete, hydrateThumbs, dropzone, wireDropzones, field } from './_shared.js';
import { routeTo } from '../app.js';
import { download, formatDate, timeAgo } from '../utils.js';
import { exportEverything } from '../store.js';

const PROJECT_FIELDS = (p) => [
  field({ label: 'Project name', name: 'name', value: p.name, required: true }),
  field({ label: 'Tagline', name: 'tagline', value: p.tagline, placeholder: 'One line that sells it' }),
  field({ label: 'Description', name: 'description', value: p.description, rows: 3 }),
  field({ label: 'Genre', name: 'genre', value: p.genre, options: ['Comedy', 'Adventure', 'Fantasy', 'Sci-fi', 'Mystery', 'Musical', 'Educational', 'Slice of life'] }),
  field({ label: 'Audience', name: 'audience', value: p.audience, options: ['General / family', 'Kids 4–7', 'Kids 8–12', 'Teens', 'Adults'] }),
  field({ label: 'Language', name: 'language', value: p.language, options: ['English', 'Polish', 'German', 'Spanish', 'French', 'Italian', 'Portuguese', 'Japanese'] }),
  field({ label: 'Art style', name: 'style', value: p.style, rows: 3, hint: 'This sentence is reused in every image prompt.' }),
  field({ label: 'Format', name: 'format', value: p.format, options: ['2D animation', '3D animation', 'Mixed media', 'Cut-out animation', 'Stop motion look'] }),
  field({ label: 'Aspect ratio', name: 'aspect', value: p.aspect, options: ['16:9', '9:16', '1:1', '4:5'] }),
  field({ label: 'Resolution', name: 'resolution', value: p.resolution, options: ['1920x1080', '1080x1920', '1080x1080', '2560x1440', '1280x720'] }),
  field({ label: 'Frame rate', name: 'fps', value: p.fps, options: [{ value: 12, label: '12 fps' }, { value: 24, label: '24 fps' }, { value: 25, label: '25 fps' }, { value: 30, label: '30 fps' }, { value: 60, label: '60 fps' }] }),
];

export default {
  async render(root, { project: p }) {
    const all = state.projects;
    const stats = productionStats(p);

    root.innerHTML = `
      ${pageHead({
        title: 'Projects',
        sub: `${all.length} project${all.length === 1 ? '' : 's'} stored in this browser · active: ${p.name}`,
        actions: `${btn('New project', { action: 'new', iconName: 'plus', variant: 'primary' })}
                  ${btn('Duplicate active', { action: 'duplicate', iconName: 'copy', variant: 'ghost' })}`,
      })}

      <div class="grid grid--cards">
        ${all.map((proj) => {
          const s = productionStats(proj);
          const active = proj.id === p.id;
          const archived = proj.status === 'archived';
          return `
            <article class="proj-card ${active ? 'is-active' : ''} ${archived ? 'is-archived' : ''}">
              <div class="proj-card__art" data-thumb="${esc(proj.cover ?? '')}">
                ${!proj.cover ? `<span class="proj-card__initial">${esc(proj.name.slice(0, 1))}</span>` : ''}
                ${active ? '<span class="proj-card__active">Active</span>' : ''}
                ${archived ? '<span class="proj-card__archived">Archived</span>' : ''}
              </div>
              <div class="proj-card__body">
                <h3>${esc(proj.name)}</h3>
                <p>${esc(proj.tagline || proj.description || 'No description')}</p>
                <div class="proj-card__meta">
                  <span>${s.episodes} eps</span><span>${s.scenes} scenes</span><span>${s.characters} chars</span>
                </div>
                <div class="proj-card__foot">
                  ${active ? `<span class="muted">Currently open</span>` : btn('Open', { action: 'open', iconName: 'arrowRight', variant: 'ghost', size: 'sm', attrs: `data-id="${esc(proj.id)}"` })}
                  ${iconAction('edit', 'Edit project', proj.id)}
                  ${iconAction('copy', 'Duplicate', proj.id, 'duplicate')}
                  ${iconAction(archived ? 'eye' : 'archive', archived ? 'Unarchive' : 'Archive', proj.id, 'archive')}
                  ${iconAction('trash', 'Delete', proj.id, 'delete', 'danger')}
                </div>
              </div>
            </article>`;
        }).join('')}
        <button class="proj-card proj-card--new" data-action="new">
          <span class="proj-card__plus">${icon('plus', 22)}</span>
          <b>New project</b>
          <span>Start blank or from the demo structure</span>
        </button>
      </div>

      <div class="two-col" style="margin-top:22px">
        ${card({
          title: 'Active project',
          sub: 'Changes here apply to the project that is currently open.',
          body: `
            <form class="form-grid" data-form="project">
              ${PROJECT_FIELDS(p).join('')}
            </form>
            <div class="card__foot-inline">
              ${btn('Save project details', { action: 'save-project', variant: 'primary' })}
              ${btn('Export this project', { action: 'export-one', iconName: 'download', variant: 'ghost' })}
            </div>
            <p class="muted" style="font-size:12px;margin-top:10px">Fields save on blur and on the button — there is no submit-and-lose state.</p>`,
        })}

        ${card({
          title: 'Cover & branding',
          body: `
            <div class="cover-row">
              <div class="cover-preview" data-thumb="${esc(p.cover ?? '')}">${!p.cover ? icon('image', 20) : ''}</div>
              <div class="cover-fields">
                ${dropzone({ id: 'project-cover', label: 'Upload cover art', hint: 'PNG / JPG / SVG', folder: 'BRANDING', links: {} })}
              </div>
            </div>
            <div class="callout callout--info" style="margin-top:12px">${icon('info', 15)}<div>New uploads land in the Asset Library under <code>BRANDING</code>. Pick any of them as the cover in Settings.</div></div>`,
        })}
      </div>`;

    hydrateThumbs(root);
    wireDropzones(root);

    const form = root.querySelector('[data-form="project"]');
    form?.addEventListener('change', () => {
      const values = formValues(form);
      mutate((proj) => {
        Object.assign(proj, {
          name: values.name || proj.name, tagline: values.tagline, description: values.description,
          genre: values.genre, audience: values.audience, language: values.language, style: values.style,
          format: values.format, aspect: values.aspect, resolution: values.resolution, fps: Number(values.fps) || 24,
        });
      }, { silent: true });
      toast('Project details saved', 'success', 1600);
    });

    root.addEventListener('click', async (event) => {
      const action = event.target.closest('[data-action]')?.dataset.action;
      const id = event.target.closest('[data-id]')?.dataset.id;
      if (!action) return;

      if (action === 'new') openNewProjectDialog();
      if (action === 'save-project') {
        const values = formValues(form);
        mutate((proj) => {
          Object.assign(proj, {
            name: values.name || proj.name, tagline: values.tagline, description: values.description,
            genre: values.genre, audience: values.audience, language: values.language, style: values.style,
            format: values.format, aspect: values.aspect, resolution: values.resolution, fps: Number(values.fps) || 24,
          });
        });
        toast('Project saved', 'success');
        routeTo('projects');
      }
      if (action === 'open' && id) { await flush(); setActiveProject(id); routeTo('dashboard'); }
      if (action === 'duplicate') {
        const source = id ? state.projects.find((x) => x.id === id) : p;
        if (!source) return;
        const clone = duplicateProject(source, { name: `${source.name} (copy)` });
        await insertProject(clone);
        toast('Project duplicated — now editing the copy', 'success');
        routeTo('projects');
      }
      if (action === 'archive' && id) {
        const target = state.projects.find((x) => x.id === id);
        if (!target) return;
        const archived = target.status === 'archived';
        target.status = archived ? 'in-production' : 'archived';
        target.statusLabel = archived ? 'In production' : 'Archived';
        target.updatedAt = nowIso();
        const { saveProject } = await import('../store.js');
        await saveProject(target);
        toast(archived ? 'Project restored' : 'Project archived', 'success');
        routeTo('projects');
      }
      if (action === 'delete' && id) {
        const target = state.projects.find((x) => x.id === id);
        const s = productionStats(target);
        confirmDelete({
          title: `Delete “${target.name}”?`,
          message: `This removes ${s.episodes} episodes, ${s.scenes} scenes and ${s.assets} assets from this browser.`,
          detail: 'Export a backup from the top bar first if this project matters.',
          onConfirm: async () => { await removeProject(id); toast('Project deleted', 'success'); routeTo('projects'); },
        });
      }
      if (action === 'export-one') {
        const payload = await exportEverything([p]);
        download(`${slug(p.name)}-backup.json`, JSON.stringify(payload, null, 2));
        toast('Project exported', 'success');
      }
    });
  },
};

const iconAction = (name, title, id, action = 'edit', variant = '') =>
  raw(`<button class="icon-btn ${variant ? `icon-btn--${variant}` : ''}" type="button" data-action="${esc(action)}" data-id="${esc(id)}" title="${esc(title)}" aria-label="${esc(title)}">${icon(name, 14)}</button>`);

function slug(text) {
  return String(text).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'project';
}

export function openNewProjectDialog() {
  let mode = 'blank';
  openModal({
    title: 'New project',
    subtitle: 'A project holds series, seasons, episodes, characters, locations and assets.',
    size: 'md',
    render: () => `
      <div class="choice-grid">
        <button class="choice ${mode === 'blank' ? 'is-active' : ''}" data-mode="blank">
          <span class="choice__icon">${icon('plus', 18)}</span>
          <b>Blank project</b>
          <span>Empty series, characters and library. You fill it in.</span>
        </button>
        <button class="choice ${mode === 'series' ? 'is-active' : ''}" data-mode="series">
          <span class="choice__icon">${icon('tree', 18)}</span>
          <b>Series starter</b>
          <span>One series, one season and the first episode, ready to write.</span>
        </button>
      </div>
      <form class="form-grid" data-new-form>
        ${field({ label: 'Project name', name: 'name', value: '', placeholder: 'e.g. My New Cartoon', required: true })}
        ${field({ label: 'Language', name: 'language', value: project()?.language ?? 'English', options: ['English', 'Polish', 'German', 'Spanish', 'French'] })}
        ${field({ label: 'Art style', name: 'style', value: project()?.style ?? 'Classic 2D cartoon, thick outlines, flat colors', rows: 2 })}
      </form>`,
    onMount: (api, root) => {
      api.setFooter(`
        <button class="btn btn--ghost" data-cancel>Cancel</button>
        <button class="btn btn--primary" data-ok>Create project</button>`);
      root.querySelectorAll('[data-mode]').forEach((node) => node.addEventListener('click', () => {
        mode = node.dataset.mode;
        root.querySelectorAll('[data-mode]').forEach((n) => n.classList.toggle('is-active', n === node));
      }));
      root.querySelector('[data-cancel]').addEventListener('click', () => api.close(null));
      root.querySelector('[data-ok]').addEventListener('click', async () => {
        const values = formValues(root.querySelector('[data-new-form]'));
        if (!values.name.trim()) { toast('Give the project a name', 'error'); return; }
        const created = await addProject(() => {
          const base = makeProject({
            name: values.name.trim(),
            language: values.language,
            style: values.style,
            createdAt: nowIso(),
            promptHistory: [], tasks: [], stories: [], assets: [], prompts: [], characters: [], locations: [], worldElements: [],
          });
          if (mode === 'series') {
            const seriesId = `ser_${Date.now().toString(36)}starter`;
            base.series = [{
              id: seriesId, name: values.name.trim(), description: '', genre: base.genre, style: values.style,
              animationStyle: '2D frame-by-frame', language: values.language, audience: base.audience,
              cover: null, logo: null, rules: '', promptInstructions: '', status: 'active',
              seasons: [{
                id: `${seriesId}_s1`, name: 'Season 01', description: '', order: 1,
                episodes: [{
                  id: `${seriesId}_e1`, name: 'Episode 1', number: 1, description: '', duration: 5, status: 'concept',
                  script: { scenes: [] }, scenes: [], storyId: null,
                  editing: { notes: '', subtitles: '', transitions: '', sequence: [] },
                  publishing: { title: '', description: '', tags: '', hashtags: '', playlist: '', scheduledFor: '', pinnedComment: '', social: '', checklist: { video: false, audio: false, subtitles: false, thumbnail: false, description: false, license: false, playback: false } },
                  thumbnail: null, createdAt: nowIso(),
                }],
              }],
            }];
          }
          return base;
        });
        api.close(created);
        toast('Project created', 'success');
        routeTo('dashboard');
      });
    },
  });
}

function openEditDialog(id) {
  const target = state.projects.find((x) => x.id === id);
  if (!target) return;
  openModal({
    title: `Edit “${target.name}”`,
    size: 'md',
    render: () => `<form class="form-grid" data-edit-form>${PROJECT_FIELDS(target).join('')}</form>`,
    onMount: (api, root) => {
      api.setFooter(`
        <button class="btn btn--ghost" data-cancel>Cancel</button>
        <button class="btn btn--primary" data-ok>Save</button>`);
      root.querySelector('[data-cancel]').addEventListener('click', () => api.close(null));
      root.querySelector('[data-ok]').addEventListener('click', async () => {
        const values = formValues(root.querySelector('[data-edit-form]'));
        Object.assign(target, {
          name: values.name || target.name, tagline: values.tagline, description: values.description,
          genre: values.genre, audience: values.audience, language: values.language, style: values.style,
          format: values.format, aspect: values.aspect, resolution: values.resolution, fps: Number(values.fps) || 24,
          updatedAt: nowIso(),
        });
        const { saveProject } = await import('../store.js');
        await saveProject(target);
        api.close(true);
        toast('Project updated', 'success');
        if (id === project()?.id) routeTo('projects');
        else document.dispatchEvent(new CustomEvent('studio:rerender'));
      });
    },
  });
}
