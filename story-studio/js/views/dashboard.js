/* ==========================================================================
   STORY STUDIO — Dashboard
   All projects, production status, recent edits, quick screenplay access,
   the project media library snapshot and missing-materials tracking.
   ========================================================================== */
import { $, $$, esc, html, icon, fmtRelative, fmtClock, fmtNum, countLabel, plural } from '../core/utils.js';
import { current, listProjects, readPrefs } from '../core/store.js';
import { t } from '../i18n.js';
import { statusBadge } from '../core/ui.js';
import { thumbFor } from '../core/utils.js';

const STATUS_ROWS = [
  { key: 'idea', label: 'Pomysł', color: 'var(--ink-faint)' },
  { key: 'outline', label: 'Konspekt', color: '#8f9bb3' },
  { key: 'writing', label: 'Pisanie', color: 'var(--accent)' },
  { key: 'storyboard', label: 'Storyboard', color: 'var(--accent-2)' },
  { key: 'production', label: 'Produkcja', color: 'var(--warn)' },
  { key: 'review', label: 'Akceptacja', color: '#c98fd8' },
  { key: 'done', label: 'Gotowe', color: 'var(--ok)' },
];

function sceneCompleteness(proj, scene) {
  const shots = proj.shots.filter((s) => s.sceneId === scene.id);
  const tracks = proj.audio.tracks.filter((t2) => t2.sceneId === scene.id);
  const assets = proj.assets.filter((a) => (a.sceneIds || []).includes(scene.id));
  const hasImg = shots.some((s) => s.image);
  const hasAudio = tracks.some((x) => x.assetId);
  const hasDialogue = tracks.some((x) => x.cat === 'dialogue');
  const checks = [
    { label: 'Opis akcji', ok: !!(scene.description && scene.description.length > 20), mod: 'scenes', param: scene.id },
    { label: 'Postacie', ok: (scene.characterIds || []).length > 0, mod: 'scenes', param: scene.id },
    { label: 'Storyboard', ok: shots.length > 0 && hasImg, mod: 'storyboard', param: scene.id },
    { label: 'Grafika', ok: assets.some((a) => a.kind === 'image'), mod: 'media', param: null },
    { label: 'Audio / dialogi', ok: hasAudio && hasDialogue, mod: 'audio', param: scene.id },
    { label: 'Muzyka / SFX', ok: tracks.some((x) => x.cat === 'music' || x.cat === 'sfx'), mod: 'audio', param: scene.id },
  ];
  const done = checks.filter((c) => c.ok).length;
  return { checks, pct: Math.round((done / checks.length) * 100) };
}

export function missingItems(proj) {
  const out = [];
  for (const s of proj.scenes) {
    const { checks } = sceneCompleteness(proj, s);
    for (const c of checks) if (!c.ok) out.push({ scene: s, label: c.label, mod: c.mod, param: c.param || s.id });
  }
  for (const a of proj.assets) {
    if (a.status === 'requested' || (a.kind === 'audio' && !a.src)) {
      out.push({ asset: a, label: a.name, mod: 'media', param: a.id });
    }
  }
  for (const tr of proj.audio.tracks) {
    if (tr.status === 'missing') out.push({ track: tr, label: tr.name, mod: 'audio', param: tr.sceneId });
  }
  return out;
}

export function render(root, ctx) {
  const proj = current();
  const projects = listProjects();
  if (!proj) {
    root.innerHTML = `<div class="page"><div class="empty"><div class="empty__icon">\u{1F3AC}</div><h3>Nie ma jeszcze projektu</h3><p>Utwórz projekt, aby zacząć pracę nad filmem.</p><div class="empty__actions"><button class="btn btn--primary" type="button" data-dash-empty-new>${icon('plus')} Nowy projekt</button><a class="btn" href="#/projects">${icon('folder')} Projekty</a></div></div></div>`;
    root.querySelector('[data-dash-empty-new]')?.addEventListener('click', () => window.__ssApp?.createProjectFlow?.());
    return;
  }
  const stats = dashboardStats(proj);
  const prefs = readPrefs();

  const allScenes = projects.reduce((n, p) => n + (p.stats?.scenes || 0), 0);
  const allChars = projects.reduce((n, p) => n + (p.stats?.characters || 0), 0);
  const allAssets = projects.reduce((n, p) => n + (p.stats?.assets || 0), 0);
  const missing = proj ? missingItems(proj) : [];

  const statusCounts = {};
  for (const s of proj?.scenes || []) statusCounts[s.status] = (statusCounts[s.status] || 0) + 1;
  const maxStatus = Math.max(1, ...Object.values(statusCounts));

  root.innerHTML = html`
    <div class="page page--wide">
      <div class="pagehead">
        <div>
          <div class="pagehead__eyebrow">
            <span class="eyebrow">STORY STUDIO · PRODUCTION</span>
            <span class="badge badge--demo">${proj?.demo ? 'Dane przykładowe' : 'Projekt własny'}</span>
          </div>
          <h1>${t('dashboard.title')}</h1>
          <p class="pagehead__sub">${t('dashboard.sub')}</p>
        </div>
        <div class="pagehead__actions">
          <button class="btn btn--ghost" type="button" data-dash="import">${icon('upload')}<span>Import projektu</span></button>
          <button class="btn btn--primary" type="button" data-dash="new">${icon('plus')}<span>${t('dashboard.newProject')}</span></button>
        </div>
      </div>

      ${proj ? html`
      <div class="dash-hero">
        <div class="dash-hero__media">
          ${proj.cover ? html`<img src="${proj.cover}" alt="" loading="lazy" />` : ''}
          <div class="dash-hero__tag">
            ${statusBadge(proj.status)}
            ${proj.demo ? html`<span class="badge badge--demo">Przykład</span>` : ''}
          </div>
        </div>
        <div class="dash-hero__body">
          <p class="eyebrow">Aktywny projekt</p>
          <h1>${proj.title}</h1>
          <p>${proj.logline || proj.subtitle || 'Brak logline — uzupełnij w ustawieniach projektu.'}</p>
          <div class="dash-hero__actions">
            <button class="btn btn--primary" type="button" data-dash="script">${icon('script')}<span>Otwórz scenariusz</span></button>
            <button class="btn" type="button" data-dash="scene">${icon('plus')}<span>Nowa scena</span></button>
            <button class="btn btn--ghost" type="button" data-dash="print">${icon('print')}<span>Drukuj / PDF</span></button>
          </div>
          <div class="dash-hero__quick">
            <a href="#/scenes">${icon('scenes')} ${proj.scenes.length} ${plural(proj.scenes.length, 'scena', 'sceny', 'scen')} · ${fmtClock(proj.scenes.reduce((n, s) => n + (s.duration || 0), 0))} materiału</a>
            <a href="#/characters">${icon('users')} ${proj.characters.length} ${plural(proj.characters.length, 'postać', 'postacie', 'postaci')} w bazie</a>
            <a href="#/media">${icon('image')} ${proj.assets.length} materiałów w bibliotece</a>
          </div>
        </div>
      </div>

      <div class="section">
        <div class="stats">
          <div class="stat stat--accent">
            <span class="stat__label">${icon('scenes')} Sceny</span>
            <div class="stat__value">${proj.scenes.length}</div>
            <div class="stat__sub">${proj.scenes.filter((s) => s.status === 'done').length} gotowych · ${proj.scenes.filter((s) => s.status === 'production' || s.status === 'review').length} w realizacji</div>
          </div>
          <div class="stat">
            <span class="stat__label">${icon('storyboard')} Ujęcia</span>
            <div class="stat__value">${proj.shots.length}</div>
            <div class="stat__sub">${proj.shots.filter((s) => s.image).length} z grafiką referencyjną</div>
          </div>
          <div class="stat">
            <span class="stat__label">${icon('users')} Postacie</span>
            <div class="stat__value">${proj.characters.length}</div>
            <div class="stat__sub">${proj.characters.filter((c) => c.status === 'final').length} finalnych profili</div>
          </div>
          <div class="stat">
            <span class="stat__label">${icon('image')} Materiały</span>
            <div class="stat__value">${proj.assets.length}</div>
            <div class="stat__sub">${proj.assets.filter((a) => a.favorite).length} ulubionych</div>
          </div>
          <div class="stat ${missing.length ? 'stat--warn' : ''}">
            <span class="stat__label">${icon('warning')} Braki</span>
            <div class="stat__value">${missing.length}</div>
            <div class="stat__sub">${missing.filter((m) => m.track).length} brakujących nagrań</div>
          </div>
          <div class="stat">
            <span class="stat__label">${icon('script')} Słowa</span>
            <div class="stat__value">${fmtNum(stats.scriptWords)}</div>
            <div class="stat__sub">~${Math.max(1, Math.round(stats.scriptWords / 120))} min czytania</div>
          </div>
        </div>
      </div>

      <div class="section grid" style="--gap:16px">
        <div class="grid--dash grid" style="gap:16px">
          <div class="span-7">
            <div class="card">
              <div class="card__head">
                <h3>${icon('clock')} ${t('dashboard.recent')}</h3>
                <span class="spacer"></span>
                <button class="btn btn--sm btn--ghost" type="button" data-dash="script">Otwórz scenariusz ${icon('chevron-right')}</button>
              </div>
              <div class="card__body card__body--flush">
                ${[...proj.scenes].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)).slice(0, 5).map((s) => html`
                  <div class="recent__item" data-scene="${s.id}" role="button" tabindex="0">
                    <span class="recent__thumb">${s.visualRef ? html`<img src="${s.visualRef}" alt="" loading="lazy">` : ''}</span>
                    <span class="recent__meta">
                      <strong>#${s.number} · ${s.title}</strong>
                      <span>${s.locationName} · ${s.timeOfDay} · ${s.status}</span>
                    </span>
                    <span class="recent__when">${fmtRelative(s.updatedAt)}</span>
                  </div>`)}
              </div>
              <div class="card__foot">
                <span>${icon('save')} Ostatni zapis: ${fmtRelative(proj.updatedAt)}</span>
                <span class="spacer" style="flex:1"></span>
                <span class="badge">${prefs.lang === 'pl' ? 'PL' : 'EN'}</span>
                <span class="badge">${prefs.theme}</span>
              </div>
            </div>
          </div>

          <div class="span-5">
            <div class="card">
              <div class="card__head">
                <h3>${icon('timeline')} ${t('dashboard.status')}</h3>
                <span class="spacer"></span>
                <a class="btn btn--sm btn--ghost" href="#/scenes">Wszystkie</a>
              </div>
              <div class="card__body statusbar-card">
                <div class="statusbars">
                  ${STATUS_ROWS.map((row) => {
                    const n = statusCounts[row.key] || 0;
                    return html`
                      <div class="statusbar" data-status="${row.key}">
                        <span><i style="width:8px;height:8px;border-radius:2px;background:${row.color};display:inline-block"></i>${row.label}</span>
                        <div class="progress"><i style="width:${Math.round((n / maxStatus) * 100)}%;background:${row.color}"></i></div>
                        <b>${n}</b>
                      </div>`;
                  })}
                </div>
                <div class="divider"></div>
                <div class="legend-dots">
                  ${STATUS_ROWS.map((r) => `<span><i style="background:${r.color}"></i>${r.label}</span>`).join('')}
                </div>
              </div>
            </div>
          </div>

          <div class="span-5">
            <div class="card">
              <div class="card__head">
                <h3>${icon('bell')} ${t('dashboard.missing')}</h3>
                <span class="spacer"></span>
                <span class="badge ${missing.length ? 'badge--warn' : 'badge--ok'}">${missing.length}</span>
              </div>
              <div class="card__body card__body--flush" style="max-height:318px;overflow-y:auto">
                ${missing.length === 0
                  ? html`<div class="empty" style="padding:26px">${icon('check')}<p>Wszystkie materiały kompletne.</p></div>`
                  : html`<div class="checklist" style="padding:6px 12px">
                      ${missing.slice(0, 14).map((m) => html`
                        <button class="checklist__row" type="button" data-missing="${esc(m.mod)}" data-param="${esc(m.param || '')}" data-ok="false">
                          ${icon('warning')}
                          <span>${esc(m.label)} ${m.scene ? html`<em>#${m.scene.number} ${m.scene.title}</em>` : ''}</span>
                          ${icon('chevron-right')}
                        </button>`)}
                    </div>`}
              </div>
            </div>
          </div>

          <div class="span-7">
            <div class="card">
              <div class="card__head">
                <h3>${icon('image')} ${t('dashboard.library')}</h3>
                <span class="spacer"></span>
                <a class="btn btn--sm btn--ghost" href="#/media">Otwórz bibliotekę ${icon('chevron-right')}</a>
              </div>
              <div class="card__body">
                <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px">
                  ${proj.assets.filter((a) => a.kind === 'image' && a.src).slice(0, 8).map((a) => html`
                    <button class="refitem" type="button" data-asset="${a.id}" style="aspect-ratio:1" title="${esc(a.name)}">
                      <img src="${a.src}" alt="${esc(a.name)}" loading="lazy" />
                      <figcaption>${esc(a.name.length > 34 ? a.name.slice(0, 33) + '…' : a.name)}</figcaption>
                    </button>`)}
                </div>
                <div class="divider"></div>
                <div class="row row--wrap">
                  ${proj.assets.filter((a) => a.kind === 'audio').slice(0, 4).map((a) => html`
                    <button class="chip" type="button" data-audio="${a.id}" title="${esc(a.name)}">
                      ${icon('play')} ${esc(a.name.length > 30 ? a.name.slice(0, 29) + '…' : a.name)}
                    </button>`)}
                </div>
              </div>
            </div>
          </div>

          <div class="span-7">
            <div class="card">
              <div class="card__head">
                <h3>${icon('note')} ${t('dashboard.activity')}</h3>
                <span class="spacer"></span>
                <span class="badge">${proj.activity.length}</span>
              </div>
              <div class="card__body card__body--flush">
                <div class="timeline-mini" style="padding:8px 16px 14px">
                  ${proj.activity.slice(0, 7).map((a) => html`
                    <div class="tl-item ${a.kind === 'edit' ? 'tl-item--accent' : ''}">
                      <span class="tl-item__dot">${icon(a.icon || 'info')}</span>
                      <span class="tl-item__text">${esc(a.text)}<small>${fmtRelative(a.at)}</small></span>
                    </div>`)}
                </div>
              </div>
            </div>
          </div>

          <div class="span-5">
            <div class="card">
              <div class="card__head">
                <h3>${icon('sparkles')} Szybki dostęp</h3>
              </div>
              <div class="card__body">
                <div class="quickgrid">
                  <button class="quickcard" type="button" data-dash="script"><span>${icon('script')}</span><span><strong>Scenariusz</strong><small>${fmtNum(stats.scriptWords)} słów</small></span></button>
                  <button class="quickcard" type="button" data-dash="go" data-mod="storyboard"><span>${icon('storyboard')}</span><span><strong>Storyboard</strong><small>${proj.shots.length} ujęć</small></span></button>
                  <button class="quickcard" type="button" data-dash="go" data-mod="audio"><span>${icon('audio')}</span><span><strong>Audio</strong><small>${proj.audio.tracks.length} ścieżek</small></span></button>
                  <button class="quickcard" type="button" data-dash="go" data-mod="prompts"><span>${icon('sparkles')}</span><span><strong>Prompty</strong><small>${proj.prompts.length} gotowych</small></span></button>
                  <button class="quickcard" type="button" data-dash="go" data-mod="timeline"><span>${icon('timeline')}</span><span><strong>Oś czasu</strong><small>${proj.scenes.length} scen</small></span></button>
                  <button class="quickcard" type="button" data-dash="go" data-mod="characters"><span>${icon('users')}</span><span><strong>Postacie</strong><small>${proj.characters.length} profili</small></span></button>
                </div>
              </div>
              <div class="card__foot">
                <span>${icon('lock')} Zapis: localStorage — dane pozostają w tej przeglądarce</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      ` : html`
        <div class="empty" style="min-height:50vh">
          <div class="empty__icon">${icon('folder')}</div>
          <h3>Brak projektów</h3>
          <p>Utwórz pierwszą produkcję lub wczytaj projekt z pliku .json.</p>
          <div class="empty__actions">
            <button class="btn btn--primary" type="button" data-dash="new">${icon('plus')} Nowy projekt</button>
            <button class="btn" type="button" data-dash="import">${icon('upload')} Import</button>
          </div>
        </div>
      `}

      <div class="section">
        <div class="section-head">
          <div>
            <h2>Wszystkie projekty</h2>
            <p>${projects.length} ${plural(projects.length, 'projekt', 'projekty', 'projektów')} · ${allScenes} ${plural(allScenes, 'scena', 'sceny', 'scen')} · ${allChars} ${plural(allChars, 'postać', 'postacie', 'postaci')} · ${allAssets} materiałów</p>
          </div>
          <div class="section-head__actions">
            <a class="btn btn--sm btn--ghost" href="#/projects">Zarządzaj projektami ${icon('chevron-right')}</a>
          </div>
        </div>
        <div class="grid grid--cards">
          ${projects.slice(0, 6).map((p) => projectCard(p, proj?.id))}
        </div>
      </div>
    </div>
  `;

  // wiring
  const importFlow = () => import('./settings.js').then((m) => m.importProjectFlow());

  $$('[data-dash]', root).forEach((btn) => {
    btn.addEventListener('click', () => {
      const d = btn.dataset.dash;
      if (d === 'new') window.__ssApp && import('../app.js').then((m) => m.createProjectFlow());
      else if (d === 'import') importFlow();
      else if (d === 'script') ctx.go('script');
      else if (d === 'scene') import('../app.js').then(() => window.__ssScenes?.newSceneFlow?.());
      else if (d === 'print') ctx.go('script', null, 'print');
      else if (d === 'go') ctx.go(btn.dataset.mod);
    });
  });
  $$('[data-scene]', root).forEach((el) => el.addEventListener('click', () => ctx.go('scenes', el.dataset.scene)));
  $$('[data-asset]', root).forEach((el) => el.addEventListener('click', () => ctx.go('media', el.dataset.asset)));
  $$('[data-audio]', root).forEach((el) => el.addEventListener('click', async () => {
    const { play } = await import('../core/audio.js');
    const asset = proj.assets.find((a) => a.id === el.dataset.audio);
    if (asset?.src) play({ id: asset.id, src: asset.src, title: asset.name, subtitle: 'Biblioteka multimediów', duration: asset.duration });
    else import('../core/ui.js').then(({ toast }) => toast('Ten materiał nie ma jeszcze pliku audio — dodaj go w Audio Studio.', { kind: 'error' }));
  }));
  $$('[data-missing]', root).forEach((el) => el.addEventListener('click', () => {
    const mod = el.dataset.missing;
    const param = el.dataset.param || null;
    if (mod === 'media' && param) ctx.go('media', param);
    else ctx.go(mod);
  }));
  $$('[data-project]', root).forEach((el) => el.addEventListener('click', async (e) => {
    if (e.target.closest('[data-pact]')) return;
    const id = el.dataset.project;
    const { activateProject } = await import('../app.js');
    activateProject(id);
  }));
}

export function projectCard(p, activeId) {
  const progress = p.stats.scenes ? Math.round(((p.stats.done || 0) / p.stats.scenes) * 100) : 0;
  return html`
    <article class="projcard" data-project="${p.id}" data-active="${String(p.id === activeId)}" tabindex="0">
      <div class="projcard__art">
        ${p.cover ? html`<img src="${p.cover}" alt="" loading="lazy" />` : ''}
        ${statusBadge(p.status)}
        <div class="act">
          ${p.demo ? html`<span class="badge badge--demo" style="position:static">Przykład</span>` : ''}
        </div>
      </div>
      <div class="projcard__body">
        <h3>${p.title}</h3>
        <p class="projcard__log clamp-2">${p.subtitle || p.format || '—'}</p>
        <div class="projcard__progress">
          <div class="progress"><i style="width:${progress}%"></i></div>
          <span>${progress}%</span>
        </div>
        <div class="projcard__stats">
          <span>${icon('scenes')}${p.stats.scenes}</span>
          <span>${icon('users')}${p.stats.characters}</span>
          <span>${icon('image')}${p.stats.assets}</span>
          <span style="margin-left:auto">${fmtRelative(p.updatedAt)}</span>
        </div>
      </div>
    </article>`;
}


/* Local production stats for the active project (index stats are shallow). */
export function dashboardStats(proj) {
  const blocks = proj.script?.blocks || [];
  const scriptWords = blocks.reduce((n, b) => n + String(b.text || '').trim().split(/\s+/).filter(Boolean).length, 0);
  const runtime = (proj.scenes || []).reduce((n, s) => n + (Number(s.duration) || 0), 0);
  const done = (proj.scenes || []).filter((s) => s.status === 'approved' || s.status === 'done').length;
  const dialogue = blocks.filter((b) => b.type === 'dialogue').length;
  return {
    scenes: proj.scenes?.length || 0,
    characters: proj.characters?.length || 0,
    assets: proj.assets?.length || 0,
    shots: proj.shots?.length || 0,
    prompts: proj.prompts?.length || 0,
    notes: proj.notes?.length || 0,
    scriptWords,
    scriptPages: Math.max(1, Math.round(scriptWords / 180)),
    runtime,
    done,
    dialogue,
  };
}
