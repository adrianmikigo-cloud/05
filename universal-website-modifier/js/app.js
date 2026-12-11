/* =====================================================================
 * UNIVERSAL WEBSITE MODIFIER — application orchestration
 * Wires the left (GitHub + browser), center (controls), right (preview)
 * and bottom (prompt) panels together.
 * ===================================================================== */
(function (global) {
  'use strict';

  const UWM = (global.UWM = global.UWM || {});
  let treeRoot = null;        // current directory tree from GitHub
  let flatList = [];          // flattened structure for display
  let detectedProjects = [];  // detected website projects
  let projectDates = {};       // latest GitHub commit timestamp by project path
  let dateLookupInProgress = false;
  let promptManualEdit = false;

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  /* ---- central refresh: preview + prompt ------------------------------- */
  function refresh() {
    UWM.preview.render($('previewStage'));
    if (!promptManualEdit) {
      $('promptText').value = UWM.prompt.generate();
    }
  }
  UWM.refresh = refresh;

  /* ===================================================================
   * LEFT PANEL — GitHub + project browser
   * ================================================================ */
  function initGitHub() {
    const repoInput = $('repoInput');
    repoInput.value = UWM.config.project.repo || UWM.getRepo() || 'adrianmikigo-cloud/adrianmikigo-cloud.github.io';
    UWM.setRepo(repoInput.value);

    $('connectBtn').addEventListener('click', loadRepo);
    $('refreshBtn').addEventListener('click', loadRepo);
    repoInput.addEventListener('keydown', e => { if (e.key === 'Enter') loadRepo(); });

    $('tokenToggle').addEventListener('click', () => {
      $('tokenRow').classList.toggle('hidden');
    });
    $('tokenInput').value = UWM.getToken();
    $('tokenSaveBtn').addEventListener('click', () => {
      UWM.setToken($('tokenInput').value.trim());
      $('tokenStatus').textContent = UWM.getToken() ? 'Token saved in this browser.' : 'No token stored.';
    });
  }

  async function loadRepo() {
    const repo = $('repoInput').value.trim();
    UWM.setRepo(repo);
    UWM.config.project.repo = repo;
    UWM.config.project.projectDirectory = '';
    UWM.config.project.subdirectory = '';
    UWM.config.project.selectedPaths = [];
    UWM.config.project.structure = [];
    UWM.config.project.fileCount = 0;
    detectedProjects = [];
    projectDates = {};
    dateLookupInProgress = false;
    const status = $('ghStatus');
    status.innerHTML = '<span class="dot busy"></span> Loading repository…';
    $('browserWrap').classList.add('hidden');
    try {
      const repoInfo = await UWM.gh.getRepo(repo);
      UWM.config.project.defaultBranch = repoInfo.defaultBranch;
      UWM.config.project.branch = repoInfo.defaultBranch;
      status.innerHTML = `<span class="dot ok"></span> Connected · ${esc(repoInfo.full)} · branch <b>${esc(repoInfo.defaultBranch)}</b>` + (repoInfo.private ? ' · private' : '');
      const { tree, truncated } = await UWM.gh.getTree(repo, repoInfo.defaultBranch);
      treeRoot = UWM.gh.buildTree(tree);
      flatList = UWM.gh.flatten(treeRoot);
      UWM.config.project.structure = flatList;
      UWM.config.project.fileCount = flatList.filter(f => f.type === 'file').length;
      detectedProjects = UWM.gh.detectWebsiteProjects(treeRoot);
      renderBrowser();
      $('browserWrap').classList.remove('hidden');
      if (truncated) {
        status.innerHTML += ' <span class="warn">(tree truncated — large repo; browse may be limited)</span>';
      }
    } catch (err) {
      status.innerHTML = `<span class="dot err"></span> ${esc(err.message)}`;
      $('browserWrap').classList.add('hidden');
    }
    refresh();
  }

  function renderBrowser() {
    renderDetectedProjects();
    $('treeList').innerHTML = renderTreeNode(treeRoot, 0);
    $('fileCount').textContent = UWM.config.project.fileCount;
    renderSelectedProject();
  }

  function renderDetectedProjects() {
    const dp = $('detectedList');
    const sort = $('projectSort') ? $('projectSort').value : 'name';
    const projects = [...detectedProjects].sort((a, b) => {
      if (sort === 'name') return a.path.localeCompare(b.path);
      const aTime = projectDates[a.path] ? Date.parse(projectDates[a.path]) : NaN;
      const bTime = projectDates[b.path] ? Date.parse(projectDates[b.path]) : NaN;
      if (!Number.isFinite(aTime)) return Number.isFinite(bTime) ? 1 : a.path.localeCompare(b.path);
      if (!Number.isFinite(bTime)) return -1;
      return sort === 'oldest' ? aTime - bTime : bTime - aTime;
    });
    if (projects.length) {
      dp.innerHTML = projects.map(p => {
        const date = projectDates[p.path];
        const dateLine = date
          ? ` · Updated ${new Date(date).toLocaleDateString()}`
          : (sort === 'name' ? '' : ' · Date unavailable');
        return `<div class="proj-card">
          <div class="proj-card-top">
            <button type="button" class="btn-mini select-proj" data-path="${esc(p.path)}">Select</button>
            <code>${esc(p.path)}</code>
          </div>
          <div class="proj-meta">${p.webFiles} web files · ${p.fileCount} files${p.indexFiles.length ? ' · index: ' + esc(p.indexFiles[0]) : ''}${dateLine}</div>
        </div>`;
      }).join('');
      dp.classList.remove('hidden');
    } else {
      dp.innerHTML = '<p class="note">No website-shaped folders were detected. Use the folder tree below to select one manually.</p>';
      dp.classList.remove('hidden');
    }
  }

  async function sortProjectsByDate() {
    if (dateLookupInProgress || !$('projectSort') || $('projectSort').value === 'name') {
      renderDetectedProjects();
      return;
    }
    const missing = detectedProjects.filter(p => !Object.prototype.hasOwnProperty.call(projectDates, p.path));
    if (!missing.length) { renderDetectedProjects(); return; }
    dateLookupInProgress = true;
    $('dateSortStatus').textContent = `Fetching latest GitHub update dates for ${missing.length} project(s). This uses one read-only API request per project.`;
    const repo = UWM.config.project.repo;
    const branch = UWM.config.project.branch;
    for (let i = 0; i < missing.length; i += 4) {
      const batch = missing.slice(i, i + 4);
      await Promise.all(batch.map(async project => {
        try {
          projectDates[project.path] = await UWM.gh.getLatestCommitDate(repo, project.path, branch);
        } catch (err) {
          projectDates[project.path] = null;
        }
      }));
      renderDetectedProjects();
    }
    dateLookupInProgress = false;
    const dated = detectedProjects.filter(p => projectDates[p.path]).length;
    $('dateSortStatus').textContent = dated === detectedProjects.length
      ? `Sorted by most recent commit affecting each project (${dated} projects).`
      : `Dates found for ${dated} of ${detectedProjects.length} projects. Others may have no commits or the GitHub API may be rate-limited.`;
    renderDetectedProjects();
  }

  function renderTreeNode(node, depth) {
    if (!node.dirs || !node.dirs.length) {
      return '';
    }
    const items = node.dirs.map(d => {
      const checked = (UWM.config.project.selectedPaths || []).includes(d.path) ? 'checked' : '';
      return `<li class="tree-li">
        <div class="tree-row" style="padding-left:${8 + depth * 14}px">
          <input type="checkbox" class="tree-check" data-path="${esc(d.path)}" ${checked} />
          <span class="tree-toggle">▾</span>
          <button type="button" class="tree-name select-proj" data-path="${esc(d.path)}" title="Set as project">${esc(d.name)}</button>
          <span class="tree-files">${countFiles(d)} files</span>
        </div>
        <div class="tree-children">${renderTreeNode(d, depth + 1)}</div>
      </li>`;
    }).join('');
    return `<ul class="tree-ul">${items}</ul>`;
  }

  function countFiles(node) {
    let n = node.files.length;
    (node.dirs || []).forEach(d => { n += countFiles(d); });
    return n;
  }

  function renderSelectedProject() {
    const c = UWM.config.project;
    const box = $('selectedProject');
    if (!c.projectDirectory) {
      box.innerHTML = '<p class="note">Select a project directory above.</p>';
      return;
    }
    // find the node
    let node = treeRoot;
    const parts = c.projectDirectory.split('/').filter(Boolean);
    for (const p of parts) { node = (node.children || {})[p]; if (!node) break; }
    if (!node) { box.innerHTML = '<p class="note">Project not found in tree.</p>'; return; }

    const subs = (node.dirs || []).map(d => `
      <button type="button" class="chip sub-chip ${c.subdirectory === d.path ? 'active' : ''}" data-sub="${esc(d.path)}">${esc(d.name)}</button>`).join('') || '<span class="note">No subdirectories.</span>';

    const files = node.files.slice(0, 25).map(f => `<li><code>${esc(f.name)}</code></li>`).join('');
    box.innerHTML = `
      <div class="kv"><span>Project</span><b>${esc(c.projectDirectory)}</b></div>
      <div class="kv"><span>Subdirectory</span><b>${esc(c.subdirectory || '—')}</b></div>
      <div class="kv"><span>Files here</span><b>${node.files.length}</b></div>
      <div class="sub-label">Subdirectories (click to set as subdirectory):</div>
      <div class="chip-row">${subs}</div>
      <div class="sub-label">Files in this directory (sample):</div>
      <ul class="file-list">${files || '<li class="note">No files.</li>'}</ul>`;
  }

  function initBrowserEvents() {
    const treeList = $('treeList');
    $('projectSort').addEventListener('change', sortProjectsByDate);
    treeList.addEventListener('click', e => {
      const proj = e.target.closest('.select-proj');
      if (proj) {
        UWM.config.project.projectDirectory = proj.dataset.path;
        UWM.config.project.subdirectory = '';
        renderBrowser();
        UWM.controls.render($('configPanel'));
        refresh();
        return;
      }
      const tog = e.target.closest('.tree-toggle');
      if (tog) {
        const li = tog.closest('.tree-li');
        li.classList.toggle('collapsed');
        tog.textContent = li.classList.contains('collapsed') ? '▸' : '▾';
        const ch = li.querySelector('.tree-children');
        if (ch) ch.style.display = li.classList.contains('collapsed') ? 'none' : '';
        return;
      }
      const sub = e.target.closest('.sub-chip');
      if (sub) {
        const c = UWM.config.project;
        c.subdirectory = (c.subdirectory === sub.dataset.sub) ? '' : sub.dataset.sub;
        renderSelectedProject();
        refresh();
      }
    });
    treeList.addEventListener('change', e => {
      const chk = e.target.closest('.tree-check');
      if (!chk) return;
      const c = UWM.config.project;
      c.selectedPaths = c.selectedPaths || [];
      const p = chk.dataset.path;
      if (chk.checked) { if (!c.selectedPaths.includes(p)) c.selectedPaths.push(p); }
      else { c.selectedPaths = c.selectedPaths.filter(x => x !== p); }
      UWM.controls.render($('configPanel'));
      refresh();
    });
    // detected project select (delegated on detectedList)
    $('detectedList').addEventListener('click', e => {
      const btn = e.target.closest('.select-proj');
      if (btn) {
        UWM.config.project.projectDirectory = btn.dataset.path;
        UWM.config.project.subdirectory = '';
        renderBrowser();
        UWM.controls.render($('configPanel'));
        refresh();
      }
    });
  }

  /* ===================================================================
   * CENTER PANEL — controls
   * ================================================================ */
  function initControls() {
    UWM.controls.render($('configPanel'));
    UWM.controls.bindControls($('configPanel'));
    // section nav scroll
    $('catNav').addEventListener('click', e => {
      const a = e.target.closest('[data-cat]');
      if (!a) return;
      e.preventDefault();
      const el = document.getElementById('cfg-' + a.dataset.cat);
      if (el) {
        el.open = true;
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }

  /* ===================================================================
   * RIGHT PANEL — preview + device switch
   * ================================================================ */
  function initPreview() {
    document.querySelectorAll('[data-device]').forEach(b => {
      b.addEventListener('click', () => {
        document.querySelectorAll('[data-device]').forEach(x => x.classList.remove('active'));
        b.classList.add('active');
        UWM.preview.setDevice(b.dataset.device);
      });
    });
  }

  /* ===================================================================
   * BOTTOM PANEL — prompt actions
   * ================================================================ */
  function initPrompt() {
    $('genBtn').addEventListener('click', () => {
      promptManualEdit = false;
      $('promptText').value = UWM.prompt.generate();
    });
    $('promptText').addEventListener('input', () => { promptManualEdit = true; });
    $('copyBtn').addEventListener('click', async () => {
      const txt = $('promptText').value;
      try {
        await navigator.clipboard.writeText(txt);
        flash($('copyBtn'), 'Copied!');
      } catch (e) {
        // fallback
        const ta = $('promptText'); ta.select(); document.execCommand('copy');
        flash($('copyBtn'), 'Copied!');
      }
    });
    $('dlTxtBtn').addEventListener('click', () => download($('promptText').value, 'website-modifier-prompt.txt', 'text/plain'));
    $('dlMdBtn').addEventListener('click', () => download($('promptText').value, 'website-modifier-prompt.md', 'text/markdown'));
    $('saveBtn').addEventListener('click', () => {
      const ok = UWM.saveConfig();
      flash($('saveBtn'), ok ? 'Saved!' : 'Failed');
    });
    $('loadBtn').addEventListener('click', () => {
      const ok = UWM.loadConfig();
      if (ok) {
        UWM.controls.render($('configPanel'));
        // re-sync any chip active states already handled by render
        promptManualEdit = false;
        refresh();
        flash($('loadBtn'), 'Loaded');
      } else {
        flash($('loadBtn'), 'Nothing saved');
      }
    });
    $('resetBtn').addEventListener('click', () => {
      UWM.resetConfig();
      UWM.controls.render($('configPanel'));
      promptManualEdit = false;
      refresh();
      flash($('resetBtn'), 'Reset');
    });
  }

  function flash(btn, text) {
    const orig = btn.dataset.orig || btn.textContent;
    btn.dataset.orig = orig;
    btn.textContent = text;
    btn.classList.add('flash');
    setTimeout(() => { btn.textContent = orig; btn.classList.remove('flash'); }, 1200);
  }

  function download(content, filename, mime) {
    const blob = new Blob([content], { type: mime + ';charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
  }

  /* ---- sidebar collapse (mobile) ---- */
  function initLayoutToggles() {
    document.querySelectorAll('[data-toggle-panel]').forEach(b => {
      b.addEventListener('click', () => {
        const target = $(b.dataset.togglePanel);
        if (target) target.classList.toggle('mobile-collapsed');
      });
    });
  }

  function init() {
    // load saved config if present
    if (!UWM.loadConfig()) {
      UWM.config = UWM.defaultConfig();
    }
    initGitHub();
    initBrowserEvents();
    initControls();
    initPreview();
    initPrompt();
    initLayoutToggles();
    refresh();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
