// Settings — storage, backup, restore and destructive actions.

import { icon } from '../icons.js';
import { esc, raw, toast, openModal, formValues } from '../ui.js';
import { mutate, project, state, setActiveProject, flush } from '../state.js';
import { exportEverything, importBackup, storageEstimate, countBlobs } from '../store.js';
import { pageHead, card, btn, field, confirmDelete, hydrateThumbs } from './_shared.js';
import { routeTo } from '../app.js';
import { download, formatBytes, formatDate } from '../utils.js';
import { seedProjects } from '../seed.js';
import { makeProject } from '../model.js';

export default {
  async render(root, { project: p }) {
    const estimate = await storageEstimate();
    const blobs = await countBlobs().catch(() => 0);
    const bytesUsed = (p.assets ?? []).reduce((n, a) => n + (a.size ?? 0), 0);

    root.innerHTML = `
      ${pageHead({
        title: 'Settings',
        sub: 'Everything about this project lives in this browser. Back it up.',
      })}

      <div class="settings-grid">
        ${card({
          title: 'Storage',
          sub: 'IndexedDB for project data and files, localStorage for preferences only.',
          body: `
            <dl class="defs">
              <div class="def"><dt>Projects</dt><dd>${state.projects.length}</dd></div>
              <div class="def"><dt>Stored files</dt><dd>${blobs} blobs · ${formatBytes(bytesUsed)} in this project</dd></div>
              <div class="def"><dt>Browser quota used</dt><dd>${estimate ? `${formatBytes(estimate.usage)} of ${formatBytes(estimate.quota)}` : 'not reported by this browser'}</dd></div>
              <div class="def"><dt>Last save</dt><dd>${p.updatedAt ? esc(formatDate(p.updatedAt)) : '—'}</dd></div>
            </dl>
            ${estimate ? `<div class="quota-bar"><span style="width:${Math.min(100, Math.round((estimate.usage / Math.max(1, estimate.quota)) * 100))}%"></span></div>` : ''}
            <div class="callout callout--info" style="margin-top:12px">${icon('info', 15)}<div>Clearing site data, using a different browser or a private window will hide every project. Export a backup.</div></div>`,
        })}

        ${card({
          title: 'Backup & restore',
          body: `
            <div class="settings-actions">
              ${btn('Export everything', { action: 'export-all', iconName: 'download', variant: 'primary' })}
              ${btn('Import backup', { action: 'import', iconName: 'upload', variant: 'ghost' })}
            </div>
            <p class="muted" style="font-size:12px;margin-top:10px">The backup is one JSON file: projects, assets and every uploaded file, base64-encoded. Importing merges by project id — existing projects are replaced, not duplicated.</p>
            <div class="callout callout--warn" style="margin-top:10px">${icon('alert', 15)}<div>Uploaded audio and video make backups large. For a heavy project, export individual episodes from Editing &amp; Assembly instead.</div></div>`,
        })}

        ${card({
          title: 'Active project',
          sub: 'These fields drive every generator in the studio.',
          body: `
            <form class="form-grid" data-settings-form>
              ${field({ label: 'Project name', name: 'name', value: p.name })}
              ${field({ label: 'Language', name: 'language', value: p.language })}
              ${field({ label: 'Art style sentence', name: 'style', value: p.style, rows: 3, attrs: 'class="span-2"', hint: 'Reused verbatim in image and thumbnail prompts.' })}
              ${field({ label: 'Frame rate', name: 'fps', value: p.fps, options: [{ value: 12, label: '12 fps' }, { value: 24, label: '24 fps' }, { value: 25, label: '25 fps' }, { value: 30, label: '30 fps' }] })}
              ${field({ label: 'Storyboard panels', name: 'storyboardLayout', value: p.settings?.storyboardLayout ?? 6, options: [2, 4, 6, 8, 12] })}
            </form>
            <div class="card__foot-inline">${btn('Save settings', { action: 'save', variant: 'primary', size: 'sm' })}</div>`,
        })}

        ${card({
          title: 'Danger zone',
          tone: 'danger',
          body: `
            <div class="danger-row">
              <div><b>Reset demo project</b><span>Replaces the demo content with fresh sample data.</span></div>
              ${btn('Reset demo', { action: 'reset-demo', variant: 'ghost', size: 'sm' })}
            </div>
            <div class="danger-row">
              <div><b>Delete this project</b><span>Removes every episode, scene and asset in it.</span></div>
              ${btn('Delete project', { action: 'delete-project', variant: 'danger', size: 'sm' })}
            </div>
            <div class="danger-row">
              <div><b>Create a blank project</b><span>Start clean, keep the demo intact.</span></div>
              ${btn('New blank project', { action: 'blank', variant: 'ghost', size: 'sm' })}
            </div>`,
        })}

        ${card({
          title: 'About',
          body: `
            <dl class="defs">
              <div class="def"><dt>Name</dt><dd>Universal Animation Studio</dd></div>
              <div class="def"><dt>Version</dt><dd>1.0.0</dd></div>
              <div class="def"><dt>Data</dt><dd>100 % local · no account · no network calls</dd></div>
              <div class="def"><dt>AI</dt><dd>None. Templates and prompts only.</dd></div>
            </dl>
            <p class="muted" style="font-size:12px;margin-top:10px">Static HTML, CSS and JavaScript. Works offline once loaded. Deployable to any static host, including GitHub Pages.</p>`,
        })}
      </div>`;

    hydrateThumbs(root);

    root.addEventListener('click', async (event) => {
      const actionEl = event.target.closest('[data-action]');
      if (!actionEl) return;
      const action = actionEl.dataset.action;

      if (action === 'export-all') {
        await flush();
        const payload = await exportEverything(state.projects);
        download(`animation-studio-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(payload));
        toast('Backup exported', 'success');
      }
      if (action === 'import') {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'application/json';
        input.addEventListener('change', async () => {
          const file = input.files?.[0];
          if (!file) return;
          try {
            const payload = JSON.parse(await file.text());
            const imported = await importBackup(payload);
            const { insertProject } = await import('../state.js');
            for (const proj of imported) {
              const existing = state.projects.findIndex((x) => x.id === proj.id);
              if (existing >= 0) {
                state.projects[existing] = proj;
                const { saveProject } = await import('../store.js');
                await saveProject(proj);
              } else {
                await insertProject(proj);
              }
            }
            toast(`${imported.length} project${imported.length === 1 ? '' : 's'} imported`, 'success');
            routeTo('settings');
          } catch (error) {
            toast(`Import failed: ${error.message}`, 'error', 5000);
          }
        });
        input.click();
      }
      if (action === 'save') {
        const values = formValues(root.querySelector('[data-settings-form]'));
        mutate((proj) => {
          Object.assign(proj, {
            name: values.name || proj.name, language: values.language, style: values.style,
            fps: Number(values.fps) || 24,
          });
          proj.settings = { ...proj.settings, storyboardLayout: Number(values.storyboardLayout) || 6 };
        });
        toast('Settings saved', 'success');
      }
      if (action === 'reset-demo') {
        confirmDelete({
          title: 'Reset the demo project?',
          message: 'The current demo content is replaced with fresh sample data.',
          detail: 'Any edits you made to this project are lost. Other projects are untouched.',
          confirmLabel: 'Reset demo',
          onConfirm: async () => {
            const fresh = seedProjects()[0];
            const index = state.projects.findIndex((x) => x.id === p.id);
            if (index >= 0) {
              state.projects[index] = { ...fresh, id: p.id };
              const { saveProject } = await import('../store.js');
              await saveProject(state.projects[index]);
            }
            toast('Demo project reset', 'success');
            routeTo('dashboard');
          },
        });
      }
      if (action === 'delete-project') {
        confirmDelete({
          title: `Delete “${p.name}”?`,
          message: 'Every series, episode, scene, character and asset in this project is removed.',
          onConfirm: async () => {
            const { removeProject } = await import('../state.js');
            await removeProject(p.id);
            toast('Project deleted', 'success');
            routeTo('projects');
          },
        });
      }
      if (action === 'blank') {
        const { addProject } = await import('../state.js');
        const created = await addProject(() => makeProject({ name: 'New Project', series: [], characters: [], locations: [], worldElements: [], assets: [], prompts: [], promptHistory: [], tasks: [], stories: [] }));
        toast('Blank project created', 'success');
        setActiveProject(created.id);
        routeTo('dashboard');
      }
    });
  },
};
