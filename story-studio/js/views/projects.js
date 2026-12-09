/* ==========================================================================
   STORY STUDIO — Projects
   Grid of every project, active-project switching, new/duplicate/delete,
   import/export, per-project statistics and library isolation.
   ========================================================================== */
import { $, $$, esc, html, icon, fmtRelative, fmtClock, countLabel, matches } from '../core/utils.js';
import {
  current, listProjects, getActiveProjectId, openProject, readProjectRaw, writeProjectRaw,
  deleteProjectRaw, normalizeDoc, newId, shortCode, readFile, writeFile, exportProjectJSON, usageBytes,
} from '../core/store.js';
import { toast, confirmDialog, contextMenu, statusBadge } from '../core/ui.js';
import { projectCard } from './dashboard.js';

let filter = { q: '', kind: 'all', sort: 'updated' };

export function render(root, ctx) {
  const activeId = current()?.id;
  let projects = listProjects();
  const kinds = Array.from(new Set(projects.map((p) => p.kind)));

  function filtered() {
    let list = projects.filter((p) => (filter.kind === 'all' || p.kind === filter.kind) && matches(`${p.title} ${p.subtitle} ${p.kind}`, filter.q));
    if (filter.sort === 'updated') list = list.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    if (filter.sort === 'name') list = list.sort((a, b) => a.title.localeCompare(b.title, 'pl'));
    if (filter.sort === 'created') list = list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    if (filter.sort === 'scenes') list = list.sort((a, b) => (b.stats?.scenes || 0) - (a.stats?.scenes || 0));
    return list;
  }

  root.innerHTML = html`
    <div class="page page--wide">
      <div class="pagehead">
        <div>
          <div class="pagehead__eyebrow"><span class="eyebrow">PROJEKTY</span></div>
          <h1>${'Projekty'}</h1>
          <p class="pagehead__sub">Każdy projekt ma własne środowisko pracy i własną bibliotekę zasobów. Wszystkie zmiany zapisują się lokalnie.</p>
        </div>
        <div class="pagehead__actions">
          <button class="btn btn--ghost" type="button" data-p="import">${icon('upload')}<span>Import</span></button>
          <button class="btn btn--primary" type="button" data-p="new">${icon('plus')}<span>Nowy projekt</span></button>
        </div>
      </div>

      <div class="filterbar">
        <div class="searchbox" style="flex:1 1 260px;max-width:330px">
          ${icon('search')}<input type="search" placeholder="Szukaj projektów…" value="${esc(filter.q)}" data-p="search" aria-label="Szukaj projektów" />
        </div>
        <select class="select input--sm" data-p="kind" aria-label="Rodzaj">
          <option value="all">Wszystkie rodzaje</option>
          ${kinds.map((k) => html`<option value="${k}" ${filter.kind === k ? 'selected' : ''}>${kindLabel(k)}</option>`)}
        </select>
        <select class="select input--sm" data-p="sort" aria-label="Sortuj">
          <option value="updated" ${filter.sort === 'updated' ? 'selected' : ''}>Ostatnio edytowane</option>
          <option value="name" ${filter.sort === 'name' ? 'selected' : ''}>Nazwa</option>
          <option value="created" ${filter.sort === 'created' ? 'selected' : ''}>Data utworzenia</option>
          <option value="scenes" ${filter.sort === 'scenes' ? 'selected' : ''}>Liczba scen</option>
        </select>
        <div class="subbar__spacer"></div>
        <span class="badge">${projects.length} projektów</span>
        <span class="badge">${(usageBytes() / 1024).toFixed(0)} KB danych</span>
      </div>

      <div data-p="grid">
        ${gridHTML(filtered(), activeId)}
      </div>

      <div class="section">
        <div class="callout card card--pad" style="border-style:dashed;color:var(--ink-mute);font-size:12.5px;line-height:1.6">
          <strong style="color:var(--ink-soft)">Jak działa zapis?</strong> Projekty trzymane są w <code>localStorage</code> tej przeglądarki — nie na serwerze.
          Używaj „Eksport .json” / „Kopia zapasowa”, aby przenieść pracę na inne urządzenie. Import przywraca projekt jako kopię (nic nie nadpisuje).
        </div>
      </div>
    </div>
  `;

  function gridHTML(list, activeProjectId) {
    if (!list.length) {
      return `<div class="empty">
        <div class="empty__icon">${icon('folder')}</div>
        <h3>Brak wyników</h3>
        <p>Zmień filtr lub utwórz nowy projekt.</p>
        <div class="empty__actions"><button class="btn btn--primary" type="button" data-p="new">${icon('plus')} Nowy projekt</button></div>
      </div>`;
    }
    return `<div class="grid grid--cards-lg">${list.map((p) => projectCard(p, activeProjectId)).join('')}</div>`;
  }

  const gridHost = $('[data-p="grid"]', root);
  const renderGrid = () => {
    gridHost.innerHTML = gridHTML(filtered(), current()?.id);
    wireCards();
  };

  function wireCards() {
    $$('[data-project]', gridHost).forEach((el) => {
      el.addEventListener('click', async (e) => {
        if (e.target.closest('[data-pact]')) return;
        const { activateProject } = await import('../app.js');
        activateProject(el.dataset.project);
        ctx.go('script');
      });
      el.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        projectMenu(el.dataset.project, e.clientX, e.clientY);
      });
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          window.__ssApp.activateProject(el.dataset.project);
          ctx.go('script');
        }
      });
    });
    $$('[data-pact]', gridHost).forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.closest('[data-project]').dataset.project;
        const rect = btn.getBoundingClientRect();
        projectMenu(id, rect.left - 140, rect.bottom + 6);
      });
    });
  }

  function projectMenu(id, x, y) {
    const p = projects.find((x2) => x2.id === id);
    if (!p) return;
    contextMenu([
      { label: 'Otwórz projekt', icon: 'arrow-up-right', onClick: async () => { (await import('../app.js')).activateProject(id); ctx.go('script'); } },
      { label: 'Otwórz dashboard', icon: 'grid', onClick: async () => { (await import('../app.js')).activateProject(id); ctx.go('dashboard'); } },
      null,
      { label: 'Duplikuj', icon: 'copy', onClick: () => duplicate(id) },
      { label: 'Eksport .json', icon: 'download', onClick: () => {
        const payload = exportProjectJSON(id);
        import('../export/exporters.js').then(({ safeName }) => {
          const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = `${safeName(p.title)}.storystudio.json`;
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 3000);
        });
      } },
      null,
      { label: 'Usuń projekt', icon: 'trash', danger: true, onClick: () => remove(id, p) },
    ], { x, y });
  }

  async function duplicate(id) {
    const doc = readProjectRaw(id);
    if (!doc) return;
    const copy = normalizeDoc(JSON.parse(JSON.stringify(doc)));
    copy.id = newId('proj');
    copy.code = shortCode();
    copy.title = `${doc.title} (kopia)`;
    copy.demo = false;
    copy.createdAt = new Date().toISOString();
    copy.updatedAt = copy.createdAt;
    // duplicate uploaded files so the copy stays independent
    for (const a of copy.assets) {
      if (a.fileKey) {
        const data = readFile(id, a.fileKey);
        if (data) writeFile(copy.id, a.fileKey, data);
      }
    }
    writeProjectRaw(copy, { touch: false });
    projects = listProjects();
    renderGrid();
    toast(`Zduplikowano projekt „${doc.title}”.`, { kind: 'ok' });
  }

  async function remove(id, p) {
    const ok = await confirmDialog({
      title: 'Usunąć projekt?',
      message: `„${p.title}” zostanie trwale usunięty z tej przeglądarki, razem z biblioteką materiałów.`,
      detail: 'Jeśli chcesz zachować kopię, użyj najpierw Eksport .json.',
      confirmLabel: 'Usuń',
      danger: true,
    });
    if (!ok) return;
    const wasActive = current()?.id === id;
    deleteProjectRaw(id);
    projects = listProjects();
    if (wasActive) {
      const next = projects[0];
      if (next) openProject(next.id);
    }
    renderGrid();
    toast('Projekt usunięty.', { kind: 'ok' });
    window.__ssApp.state.prefs && ctx.refresh();
    if (!projects.length) ctx.go('dashboard');
    else render(root, ctx);
  }

  // ---- events
  $('[data-p="search"]', root).addEventListener('input', (e) => {
    filter.q = e.target.value;
    renderGrid();
  });
  $('[data-p="kind"]', root).addEventListener('change', (e) => {
    filter.kind = e.target.value;
    renderGrid();
  });
  $('[data-p="sort"]', root).addEventListener('change', (e) => {
    filter.sort = e.target.value;
    renderGrid();
  });
  $('[data-p="new"]', root).addEventListener('click', async () => (await import('../app.js')).createProjectFlow());
  $('[data-p="import"]', root).addEventListener('click', async () => {
    const m = await import('./settings.js');
    m.importProjectFlow();
    setTimeout(() => render(root, ctx), 1200);
  });

  wireCards();
}

function kindLabel(kind) {
  return {
    film: 'Film fabularny', series: 'Serial', documentary: 'Dokument',
    animation: 'Animacja', short: 'Krótki metraż', interactive: 'Opowieść interaktywna',
  }[kind] || kind;
}
