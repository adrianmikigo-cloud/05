/* =====================================================================
 * UNIVERSAL WEBSITE MODIFIER — GitHub integration
 * Read-only GitHub API client. This module NEVER writes to a repository.
 * It only reads metadata and the git tree so the user can pick a project.
 *
 * Authentication: a user-supplied token is stored in localStorage and
 * attached to requests. It is never written into source code. Requests
 * work without a token too (lower rate limit).
 * ===================================================================== */
(function (global) {
  'use strict';

  const UWM = (global.UWM = global.UWM || {});
  const API = 'https://api.github.com';

  function parseRepo(str) {
    if (!str) return null;
    const s = str.trim().replace(/^https?:\/\/github\.com\//, '').replace(/\.git$/, '').replace(/\/+$/, '');
    const parts = s.split('/').filter(Boolean);
    if (parts.length < 2) return null;
    return { owner: parts[0], repo: parts[1], full: parts[0] + '/' + parts[1] };
  }

  function headers() {
    const h = {
      'Accept': 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    };
    const t = UWM.getToken();
    if (t) h['Authorization'] = 'Bearer ' + t;
    return h;
  }

  async function api(path) {
    const res = await fetch(API + path, { headers: headers() });
    if (res.status === 403 && /rate limit/i.test(res.statusText)) {
      const err = new Error('GitHub API rate limit exceeded. Add a token (Settings → GitHub token) for 5000 requests/hour.');
      err.rateLimited = true;
      throw err;
    }
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      const msg = body ? (JSON.parse(body).message || body) : ('HTTP ' + res.status);
      const err = new Error(msg);
      err.status = res.status;
      throw err;
    }
    return res.json();
  }

  /* fetch repo metadata + default branch */
  async function getRepo(full) {
    const p = parseRepo(full);
    if (!p) throw new Error('Enter a repository as owner/repo.');
    const data = await api('/repos/' + p.owner + '/' + p.repo);
    return {
      full: data.full_name,
      defaultBranch: data.default_branch,
      private: data.private,
      htmlUrl: data.html_url,
      description: data.description || '',
      defaultBranchRef: data.default_branch,
    };
  }

  /* Fetch the latest commit affecting a project directory (read-only). */
  async function getLatestCommitDate(full, directory, branch) {
    const p = parseRepo(full);
    if (!p) throw new Error('Enter a repository as owner/repo.');
    const params = new URLSearchParams({ path: directory, per_page: '1' });
    if (branch) params.set('sha', branch);
    const commits = await api('/repos/' + p.owner + '/' + p.repo + '/commits?' + params.toString());
    const commit = commits && commits[0] && commits[0].commit;
    return commit && ((commit.committer && commit.committer.date) || (commit.author && commit.author.date)) || null;
  }

  /* fetch the full recursive tree for a branch */
  async function getTree(full, branch) {
    const p = parseRepo(full);
    if (!p) throw new Error('Enter a repository as owner/repo.');
    const br = branch || (await getRepo(full)).defaultBranch;
    const data = await api('/repos/' + p.owner + '/' + p.repo + '/git/trees/' + br + '?recursive=1');
    if (data.truncated) {
      // tree was truncated — warn but still use what we have
      data._truncated = true;
    }
    return { branch: br, tree: data.tree || [], truncated: !!data.truncated };
  }

  /* web-ish file extensions used to detect website projects */
  const WEB_EXT = new Set([
    'html','htm','css','scss','sass','less','js','mjs','cjs','ts','tsx','jsx',
    'vue','svelte','astro','php','rb','py','json','xml','svg','webp','png','jpg',
    'jpeg','gif','ico','woff','woff2','ttf','eot','map','md'
  ]);
  const INDEX_FILES = ['index.html','index.htm','index.php','index.js','index.ts','app.html','main.html'];

  function isWebFile(name) {
    const ext = (name.split('.').pop() || '').toLowerCase();
    return WEB_EXT.has(ext);
  }

  /* build a nested directory tree from a flat git tree listing */
  function buildTree(flatTree) {
    const root = { name: '', path: '', type: 'dir', children: {}, files: [] };
    flatTree.forEach(item => {
      const parts = item.path.split('/').filter(Boolean);
      let node = root;
      for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        const isLast = i === parts.length - 1;
        if (isLast) {
          if (item.type === 'blob') {
            node.files.push({ name: part, path: item.path, type: 'file' });
          } else {
            node.children[part] = node.children[part] || { name: part, path: parts.slice(0, i + 1).join('/'), type: 'dir', children: {}, files: [] };
            node = node.children[part];
          }
        } else {
          node.children[part] = node.children[part] || { name: part, path: parts.slice(0, i + 1).join('/'), type: 'dir', children: {}, files: [] };
          node = node.children[part];
        }
      }
    });
    // sort: dirs first, then files, alphabetical
    function sortNode(n) {
      const dirs = Object.values(n.children).sort((a, b) => a.name.localeCompare(b.name));
      dirs.forEach(sortNode);
      n.dirs = dirs;
      n.files.sort((a, b) => a.name.localeCompare(b.name));
    }
    sortNode(root);
    return root;
  }

  /* detect candidate website projects: directories that look like a site */
  function detectWebsiteProjects(treeRoot) {
    const projects = [];
    function scan(node, depth) {
      if (depth > 4) return; // don't scan too deep
      const hasIndex = node.files.some(f => INDEX_FILES.includes(f.name.toLowerCase()));
      const webCount = node.files.filter(f => isWebFile(f.name)).length;
      // a directory is a likely website project if it has an index file,
      // or a healthy number of web files, and is not just a leaf asset folder
      if ((hasIndex || webCount >= 2) && Object.keys(node.children).length === 0 || hasIndex) {
        if (hasIndex || webCount >= 3) {
          projects.push({
            path: node.path || '/',
            name: node.name || '(root)',
            indexFiles: node.files.filter(f => INDEX_FILES.includes(f.name.toLowerCase())).map(f => f.path),
            webFiles: webCount,
            fileCount: node.files.length + countDescendantFiles(node),
          });
        }
      }
      (node.dirs || []).forEach(d => scan(d, depth + 1));
    }
    scan(treeRoot, 0);
    // de-dup by path
    const seen = {};
    return projects.filter(p => {
      if (seen[p.path]) return false;
      seen[p.path] = true;
      return true;
    }).sort((a, b) => a.path.localeCompare(b.path));
  }

  function countDescendantFiles(node) {
    let n = node.files.length;
    (node.dirs || []).forEach(d => { n += countDescendantFiles(d); });
    return n;
  }

  /* flatten tree into a list of {path,type,name} for the structure view */
  function flatten(treeRoot, prefix, out) {
    out = out || [];
    (treeRoot.dirs || []).forEach(d => {
      out.push({ path: d.path, type: 'dir', name: d.name });
      flatten(d, d.path, out);
    });
    treeRoot.files.forEach(f => {
      out.push({ path: f.path, type: 'file', name: f.name });
    });
    return out;
  }

  UWM.gh = {
    parseRepo, getRepo, getTree, getLatestCommitDate, buildTree, detectWebsiteProjects,
    flatten, isWebFile, INDEX_FILES,
  };
})(window);
