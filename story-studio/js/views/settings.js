/* ==========================================================================
   STORY STUDIO — Settings
   8 layout variants × 8 color themes (all live), language, motion, autosave,
   spellcheck, project metadata, storage disclosure (localStorage only — no
   fake server), byte accounting, backups (create / restore / download /
   import), JSON project export/import and script exports.
   ========================================================================== */
import { $, $$, esc, html, icon, fmtBytes, fmtRelative, fmtDateTime, debounce, uid, download } from '../core/utils.js';
import {
  current, touch, readPrefs, writePrefs, usageBytes, backendInfo,
  readIndex, listProjects, exportProjectJSON, importProjectJSON, createBackup, restoreBackup, deleteBackup,
  listBackups, projectStats, purgeAll, importBackupFromFile, restorableProjects,
} from '../core/store.js';
import {
  toast, confirmDialog, openModal, contextMenu, readForm, applyAppearance, LAYOUTS, THEMES, openInspector,
} from '../core/ui.js';
import { getLanguage, setLanguage } from '../i18n.js';
import { go } from '../core/nav.js';
import { scriptBlocks, exportPDF, openPDFTab, exportDOCX, safeName, sceneListRows, mediaListRows, promptRows, exportCSV } from '../export/exporters.js';

function safeReadDoc(id) {
  try {
    const raw = localStorage.getItem(`ss:p:${id}`);
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
}

export function runExport(kind, proj) {
  const p = proj || current();
  if (!p) { toast('Brak aktywnego projektu.', { kind: 'error' }); return; }
  if (kind === 'json') { exportProjectJSON(p); toast('Projekt wyeksportowany jako JSON.', { kind: 'ok' }); return; }
  if (kind === 'script-txt') {
    const blocks = scriptBlocks(p, { includeNotes: false });
    const text = blocks.map((b) => b.text || '').join('\n\n');
    download(`${safeName(p.title)}-scenariusz.txt`, text, 'text/plain;charset=utf-8');
    toast('Scenariusz TXT zapisany.', { kind: 'ok' });
    return;
  }
  if (kind === 'script-md') {
    const blocks = scriptBlocks(p, {});
    import('../export/exporters.js').then(({ toMarkdown }) => {
      download(`${safeName(p.title)}-scenariusz.md`, toMarkdown(blocks), 'text/markdown;charset=utf-8');
      toast('Scenariusz Markdown zapisany.', { kind: 'ok' });
    });
    return;
  }
  if (kind === 'script-pdf') {
    const blocks = scriptBlocks(p, { includeNotes: true });
    exportPDF(blocks, `${safeName(p.title)}-scenariusz.pdf`, { title: p.title, footer: `${p.title} · STORY STUDIO`, meta: `${p.format || ''} · ${p.genre || ''}` })
      .then(() => toast('Scenariusz PDF zapisany.', { kind: 'ok' }))
      .catch((e) => toast(`Błąd PDF: ${e.message}`, { kind: 'error', timeout: 6000 }));
    return;
  }
  if (kind === 'script-docx') {
    const blocks = scriptBlocks(p, { includeNotes: true });
    exportDOCX(blocks, `${safeName(p.title)}-scenariusz.docx`, { title: p.title, footer: p.title });
    toast('Scenariusz DOCX zapisany.', { kind: 'ok' });
    return;
  }
  if (kind === 'scenes-csv') { exportCSV(sceneListRows(p), `${safeName(p.title)}-sceny.csv`); toast('Lista scen zapisana.', { kind: 'ok' }); return; }
  if (kind === 'media-csv') { exportCSV(mediaListRows(p), `${safeName(p.title)}-materialy.csv`); toast('Lista materiałów zapisana.', { kind: 'ok' }); return; }
  if (kind === 'prompts-txt') {
    const txt = p.prompts.map((x) => `=== ${x.title} [${x.kind}] ===\n${x.text}\n`).join('\n');
    download(`${safeName(p.title)}-prompty.txt`, txt, 'text/plain;charset=utf-8');
    toast('Prompty zapisane.', { kind: 'ok' });
    return;
  }
  if (kind === 'prompts-csv') { exportCSV(promptRows(p), `${safeName(p.title)}-prompty.csv`); toast('Prompty CSV zapisane.', { kind: 'ok' }); return; }
  toast(`Nieznany typ eksportu: ${kind}`, { kind: 'error' });
}

export function importProjectFlow() {
  const body = document.createElement('div');
  body.innerHTML = html`
    <div class="stack stack--sm">
      <p class="small muted">Wybierz plik <code>.json</code> wyeksportowany z STORY STUDIO. Projekt zostanie dodany jako kopia (z nowym ID) — istniejące projekty nie zostaną nadpisane.</p>
      <input class="input" type="file" accept="application/json,.json" data-file>
      <div class="notice notice--warn">${icon('info')} <div>Dane trafią wyłącznie do lokalnej pamięci tej przeglądarki (localStorage). Nie ma tu serwera ani kopii w chmurze.</div></div>
      <div data-result></div>
    </div>
  `;
  const m = openModal({
    title: 'Import projektu',
    size: 'md',
    body,
    actions: [
      { label: 'Anuluj', onClick: (h) => h.close() },
      { label: 'Importuj projekt', variant: 'primary', icon: 'upload', onClick: async (h) => {
        const file = $('[data-file]', body).files?.[0];
        if (!file) { toast('Wybierz plik JSON.', { kind: 'error' }); return; }
        try {
          const text = await file.text();
          const data = JSON.parse(text);
          const proj = importProjectJSON(data);
          toast(`Zaimportowano projekt „${proj.title}”.`, { kind: 'ok' });
          h.close();
          go('dashboard');
        } catch (err) {
          console.error(err);
          toast(`Import nie powiódł się: ${err.message}`, { kind: 'error', timeout: 5000 });
        }
      } },
    ],
  });
}

export function render(root, ctx) {
  const proj = current();
  const prefs = readPrefs();
  const index = readIndex();
  const usedBytes = usageBytes();
  const LIMIT = 5 * 1024 * 1024;
  const usage = { total: usedBytes, limit: LIMIT, pct: Math.min(100, Math.round((usedBytes / LIMIT) * 100)) };
  const backend = backendInfo();
  const stats = proj ? projectStats(proj) : null;

  root.dataset.mode = 'scroll';
  root.innerHTML = html`
    <div class="page">
      <div class="pagehead">
        <div>
          <div class="pagehead__eyebrow"><span class="eyebrow">KONFIGURACJA</span></div>
          <h1>Ustawienia</h1>
          <p class="pagehead__sub">Wygląd, język, projekt, pamięć i kopie zapasowe. Wszystko lokalnie — bez serwera.</p>
        </div>
        <div class="pagehead__actions">
          <button class="btn btn--ghost" type="button" data-s="datamanager">${icon('archive')}<span>Dane i pamięć</span></button>
          <button class="btn btn--primary" type="button" data-s="backup">${icon('save')}<span>Utwórz kopię zapasową</span></button>
        </div>
      </div>

      <div class="settings">
        <nav class="settings__nav">
          <a href="#settings-theme">${icon('palette')} Wygląd</a>
          <a href="#settings-layout">${icon('layout')} Układ</a>
          <a href="#settings-lang">${icon('globe')} Język i zachowanie</a>
          <a href="#settings-project">${icon('folder')} Projekt</a>
          <a href="#settings-storage">${icon('archive')} Pamięć i dane</a>
          <a href="#settings-backups">${icon('versions')} Kopie zapasowe</a>
          <a href="#settings-export">${icon('download')} Eksport</a>
          <a href="#settings-about">${icon('info')} O aplikacji</a>
        </nav>

        <div class="settings__body">
          <!-- THEMES -->
          <section class="settings__section" id="settings-theme">
            <header><h2>${icon('palette')} Kolory interfejsu</h2><p>8 pełnych wariantów kolorystycznych. Zmiana działa natychmiast i jest zapamiętywana.</p></header>
            <div class="themes-grid">
              ${THEMES.map((th) => html`
                <button class="themecard ${prefs.theme === th.id ? 'is-active' : ''}" type="button" data-theme="${th.id}" aria-pressed="${prefs.theme === th.id}">
                  <span class="themecard__preview themecard__preview--${th.id}">
                    <i></i><i></i><i></i>
                    <b>${th.name}</b>
                  </span>
                  <span class="themecard__label">${th.pl || th.name}<small>${th.mode === 'light' ? 'jasny' : 'ciemny'}</small></span>
                  ${prefs.theme === th.id ? html`<span class="themecard__check">${icon('check')}</span>` : ''}
                </button>`).join('')}
            </div>
            <div class="row mt">
              <span class="small muted">Motyw zapisany w kluczu <code>ss-theme</code>. Tryb jasny/ciemny zależy od motywu.</span>
            </div>
          </section>

          <!-- LAYOUTS -->
          <section class="settings__section" id="settings-layout">
            <header><h2>${icon('layout')} Układ aplikacji</h2><p>8 działających układów: inna pozycja nawigacji, gęstość, szerokość treści i typografia.</p></header>
            <div class="layouts-grid">
              ${LAYOUTS.map((ly) => html`
                <button class="layoutcard ${prefs.layout === ly.id ? 'is-active' : ''}" type="button" data-layout="${ly.id}" aria-pressed="${prefs.layout === ly.id}">
                  <span class="layoutprev layoutprev--${ly.id}">
                    <i class="lp-rail"></i><i class="lp-top"></i><i class="lp-main"></i><i class="lp-side"></i>
                  </span>
                  <span class="layoutcard__label">${ly.pl || ly.name}<small>${ly.descPl || ly.en || ''}</small></span>
                  ${prefs.layout === ly.id ? html`<span class="themecard__check">${icon('check')}</span>` : ''}
                </button>`).join('')}
            </div>
            <div class="row mt">
              <label class="switch"><input type="checkbox" data-pref="railCollapsed" ${prefs.railCollapsed ? 'checked' : ''}><span></span></label>
              <span class="small muted">Zwijaj panel nawigacji</span>
              <span class="divider--v"></span>
              <label class="switch"><input type="checkbox" data-pref="motion" ${prefs.motion !== false ? 'checked' : ''}><span></span></label>
              <span class="small muted">Animacje interfejsu</span>
            </div>
          </section>

          <!-- LANGUAGE -->
          <section class="settings__section" id="settings-lang">
            <header><h2>${icon('globe')} Język i zachowanie</h2><p>Interfejs w polskim lub angielskim; autozapis, podpowiedzi i sprawdzanie pisowni.</p></header>
            <div class="fieldgrid">
              <div class="field"><label class="flabel">Język interfejsu</label>
                <select class="select" data-lang>
                  <option value="pl" ${getLanguage() === 'pl' ? 'selected' : ''}>Polski</option>
                  <option value="en" ${getLanguage() === 'en' ? 'selected' : ''}>English</option>
                </select>
              </div>
              <div class="field"><label class="flabel">Autozapis</label>
                <select class="select" data-autosave>
                  <option value="instant" ${(prefs.autosave || 'instant') === 'instant' ? 'selected' : ''}>Natychmiastowy (po każdej zmianie)</option>
                  <option value="debounce" ${prefs.autosave === 'debounce' ? 'selected' : ''}>Po pauzie (1 s)</option>
                </select>
              </div>
              <div class="field span2"><label class="flabel">Edytor scenariusza</label>
                <div class="row">
                  <label class="switch"><input type="checkbox" data-pref="spellcheck" ${prefs.spellcheck ? 'checked' : ''}><span></span></label>
                  <span class="small muted">Sprawdzanie pisowni w edytorze</span>
                  <span class="divider--v"></span>
                  <label class="switch"><input type="checkbox" data-pref="coach" ${prefs.coach !== false ? 'checked' : ''}><span></span></label>
                  <span class="small muted">Podpowiedzi kontekstowe</span>
                </div>
              </div>
            </div>
            <div class="notice notice--info mt">${icon('info')} <div>Język dotyczy interfejsu. Treść scenariusza i dane pozostają w języku, w którym je zapisano.</div></div>
          </section>

          <!-- PROJECT -->
          <section class="settings__section" id="settings-project">
            <header><h2>${icon('folder')} Projekt</h2><p>Metadane i parametry produkcji dla aktywnego projektu.</p></header>
            ${proj ? html`
              <div class="fieldgrid">
                <div class="field span2"><label class="flabel">Tytuł</label><input class="input" name="title" value="${esc(proj.title)}" data-proj="title"></div>
                <div class="field span2"><label class="flabel">Podtytuł</label><input class="input" name="subtitle" value="${esc(proj.subtitle || '')}" data-proj="subtitle"></div>
                <div class="field"><label class="flabel">Format</label><select class="select" data-proj="format">${['Film krótkometrażowy', 'Film dokumentalny', 'Serial', 'Teledysk', 'Reklama', 'Grafika narracyjna', 'Słuchowisko'].map((f) => `<option ${proj.format === f ? 'selected' : ''}>${f}</option>`).join('')}</select></div>
                <div class="field"><label class="flabel">Gatunek</label><input class="input" value="${esc(proj.genre || '')}" data-proj="genre"></div>
                <div class="field span2"><label class="flabel">Opis</label><textarea class="textarea" rows="3" data-proj="logline">${proj.logline || ''}</textarea></div>
                <div class="field"><label class="flabel">Czas docelowy (min)</label><input class="input" type="number" data-proj="targetMinutes" value="${proj.targetMinutes || ''}"></div>
                <div class="field"><label class="flabel">Język treści</label><input class="input" data-proj="contentLang" value="${esc(proj.contentLang || 'pl')}"></div>
                <div class="field span2"><label class="flabel">Styl wizualny (trafia do promptów)</label><textarea class="textarea" rows="2" data-proj="visualStyle">${proj.settings?.visualStyle || ''}</textarea></div>
              </div>
              <div class="row mt">
                <span class="badge">${stats.scenes} scen</span><span class="badge">${stats.characters} postaci</span><span class="badge">${stats.shots} ujęć</span><span class="badge">${stats.assets} materiałów</span><span class="badge">${stats.blocks} bloków scenariusza</span>
              </div>` : html`<p class="small muted">Brak aktywnego projektu — wybierz projekt w Dashboardzie.</p>`}
          </section>

          <!-- STORAGE -->
          <section class="settings__section" id="settings-storage">
            <header><h2>${icon('archive')} Pamięć i dane</h2><p>Pełna prawda o tym, gdzie mieszkają Twoje dane.</p></header>
            <div class="storagepanels">
              <div class="storagepanel">
                <div class="storagepanel__head">${icon(backend.persistent ? 'check' : 'warning')} ${backend.persistent ? 'localStorage aktywny' : 'Tryb pamięci tymczasowej'}</div>
                <div class="storagepanel__body">
                  <p class="small">${backend.persistent ? html`Dane są zapisywane w <b>localStorage tej przeglądarki</b> — przetrwają odświeżenie i restart komputera (o ile nie wyczyścisz danych strony).` : html`Przeglądarka zablokowała localStorage. Dane są trzymane <b>tylko w pamięci</b> i znikną po odświeżeniu. Włącz pliki cookies/pamięć dla tej strony i odśwież.`}</p>
                  <div class="storagebar"><i style="width:${Math.min(100, Math.round((usage.total / usage.limit) * 100))}%"></i></div>
                  <div class="row"><span class="small muted">Wykorzystano ${fmtBytes(usage.total)} z ${fmtBytes(usage.limit)} (${usage.pct}%)</span></div>
                  <div class="kvtable mt-sm">
                    <div><span>Klucz indeksu</span><b class="mono tiny">ss:index</b></div>
                    <div><span>Projekty</span><b>${index.projects.length}</b></div>
                    <div><span>Kopie zapasowe</span><b>${listBackups().length}</b></div>
                    <div><span>Motyw / układ</span><b>${prefs.theme} / ${prefs.layout}</b></div>
                    <div><span>Szacowany limit</span><b>~${fmtBytes(LIMIT)}</b></div>
                  </div>
                </div>
              </div>
              <div class="storagepanel storagepanel--warn">
                <div class="storagepanel__head">${icon('warning')} Czego tu NIE ma</div>
                <div class="storagepanel__body">
                  <ul class="dashlist">
                    <li>Brak serwera — nikt nie widzi Twoich danych poza tą przeglądarką.</li>
                    <li>Brak konta użytkownika i synchronizacji między urządzeniami.</li>
                    <li>Brak kopii w chmurze. Przeniesienie projektu = eksport JSON.</li>
                    <li>Limity localStorage: zwykle 5–10 MB. Duże pliki (wideo) zostaną odrzucone — użyj adresów URL lub mniejszej kompresji.</li>
                  </ul>
                  <div class="row mt"><button class="btn btn--sm btn--ghost" type="button" data-s="download-all">${icon('download')} Pobierz wszystko (JSON)</button></div>
                </div>
              </div>
            </div>
          </section>

          <!-- BACKUPS -->
          <section class="settings__section" id="settings-backups">
            <header><h2>${icon('versions')} Kopie zapasowe</h2><p>Pełny zrzut projektów i preferencji, trzymany lokalnie. Możesz też pobrać plik na dysk.</p></header>
            <div class="row mb-sm">
              <button class="btn btn--sm btn--primary" type="button" data-s="backup">${icon('save')} Utwórz kopię zapasową</button>
              <button class="btn btn--sm btn--ghost" type="button" data-s="import-backup">${icon('upload')} Przywróć z pliku</button>
              <div class="subbar__spacer" style="flex:1"></div>
              <span class="small faint">Kopie: ${(index.backups || []).length}/${backend.maxBackups || 5}</span>
            </div>
            <div data-backups></div>
          </section>

          <!-- EXPORT -->
          <section class="settings__section" id="settings-export">
            <header><h2>${icon('download')} Eksport danych</h2><p>Prawdziwe pliki generowane w przeglądarce — bez serwera, bez fikcji.</p></header>
            ${proj ? html`
              <div class="exportgrid">
                ${[
                  ['script-pdf', 'Scenariusz — PDF', 'Prawdziwy PDF z osadzonymi czcionkami (DejaVu).', 'script'],
                  ['script-docx', 'Scenariusz — DOCX', 'Otwierany w Wordzie / Google Docs.', 'script'],
                  ['script-txt', 'Scenariusz — TXT', 'Czysty tekst, gotowy do wklejenia.', 'script'],
                  ['script-md', 'Scenariusz — Markdown', 'Do repozytorium lub Notion.', 'script'],
                  ['scenes-csv', 'Lista scen — CSV', 'Excel / Numbers, separator średnik.', 'scenes'],
                  ['media-csv', 'Lista materiałów — CSV', 'Pełne metadane biblioteki.', 'media'],
                  ['prompts-txt', 'Prompty — TXT', 'Wszystkie prompty z nagłówkami.', 'prompts'],
                  ['prompts-csv', 'Prompty — CSV', 'Tabela promptów i parametrów.', 'prompts'],
                ].map(([kind, title, desc, mod]) => html`
                  <button class="exportcard" type="button" data-export="${kind}">
                    <span class="exportcard__icon">${icon(mod === 'script' ? 'script' : mod === 'scenes' ? 'scenes' : mod === 'media' ? 'image' : 'sparkles')}</span>
                    <span class="exportcard__main"><strong>${title}</strong><span>${desc}</span></span>
                    <span class="exportcard__go">${icon('download')}</span>
                  </button>`).join('')}
              </div>
              <div class="row mt">
                <button class="btn btn--sm btn--ghost" type="button" data-s="export-json">${icon('download')} Cały projekt (JSON)</button>
                <button class="btn btn--sm btn--ghost" type="button" data-s="import">${icon('upload')} Import projektu (JSON)</button>
                <button class="btn btn--sm btn--ghost" type="button" data-s="pdfpreview">${icon('eye')} Podgląd PDF w karcie</button>
              </div>` : html`<p class="small muted">Wybierz projekt, aby eksportować.</p>`}
          </section>

          <!-- ABOUT -->
          <section class="settings__section" id="settings-about">
            <header><h2>${icon('logo')} O aplikacji</h2></header>
            <div class="aboutbox">
              <div class="aboutbox__logo">STORY<br>STUDIO</div>
              <div class="aboutbox__text">
                <p><strong>STORY STUDIO</strong> — prywatne studium preprodukcji filmowej: scenariusz, sceny, postacie, storyboard, biblioteka mediów, audio, prompty, montaż i notatki w jednym miejscu.</p>
                <p class="small muted">Wersja 1.0 · statyczna aplikacja (HTML/CSS/ES modules) · bez serwera, bez kont, bez AI w czasie rzeczywistym. Cała praca zapisuje się w tej przeglądarce.</p>
                <div class="row"><a class="btn btn--sm btn--ghost" href="../index.html">${icon('arrow-left')} Wróć do portfolio</a><a class="btn btn--sm btn--ghost" href="https://github.com/adrianmikigo-cloud/04" target="_blank" rel="noopener">${icon('external')} Repozytorium</a></div>
              </div>
            </div>
            <div class="kvtable mt">
              <div><span>Silnik</span><b>Vanilla JS (ES Modules), bez frameworka</b></div>
              <div><span>Pamięć</span><b>localStorage + pamięć awaryjna</b></div>
              <div><span>Eksport PDF</span><b>Własny generator PDF z osadzonymi czcionkami TTF</b></div>
              <div><span>Eksport DOCX</span><b>Własny generator OOXML (ZIP bez bibliotek)</b></div>
              <div><span>Motywów / układów</span><b>8 / 8</b></div>
            </div>
          </section>
        </div>
      </div>
    </div>
  `;

  /* --------------------------------------------------------------- themes -- */
  $$('[data-theme]', root).forEach((b) => b.addEventListener('click', () => {
    applyAppearance({ theme: b.dataset.theme });
    $$('[data-theme]', root).forEach((x) => {
      x.classList.toggle('is-active', x === b);
      x.setAttribute('aria-pressed', String(x === b));
    });
    // update checks
    $$('.themecard__check', root).forEach((c) => c.remove());
    const check = document.createElement('span');
    check.className = 'themecard__check';
    check.innerHTML = icon('check');
    b.appendChild(check);
    toast('Motyw zmieniony.', { timeout: 1200 });
  }));
  $$('[data-layout]', root).forEach((b) => b.addEventListener('click', () => {
    applyAppearance({ layout: b.dataset.layout });
    $$('[data-layout]', root).forEach((x) => {
      x.classList.toggle('is-active', x === b);
      x.setAttribute('aria-pressed', String(x === b));
    });
    toast('Układ zmieniony.', { timeout: 1200 });
  }));
  $$('[data-pref]', root).forEach((input) => input.addEventListener('change', () => {
    writePrefs({ [input.dataset.pref]: input.checked });
    applyAppearance(readPrefs());
  }));
  $('[data-lang]', root)?.addEventListener('change', (e) => {
    setLanguage(e.target.value);
    ctx.refresh();
    toast('Język interfejsu zaktualizowany.', { kind: 'ok' });
  });
  $('[data-autosave]', root)?.addEventListener('change', (e) => {
    writePrefs({ autosave: e.target.value });
    toast('Ustawienie autozapisu zapisane.', { kind: 'ok', timeout: 1600 });
  });

  /* -------------------------------------------------------------- project -- */
  $$('[data-proj]', root).forEach((el) => {
    const save = debounce(() => {
      const key = el.dataset.proj;
      if (key === 'visualStyle') {
        proj.settings = { ...(proj.settings || {}), visualStyle: el.value };
      } else if (key === 'targetMinutes') {
        proj.targetMinutes = Number(el.value) || null;
      } else {
        proj[key] = el.value;
      }
      touch('meta');
    }, 300);
    el.addEventListener('input', save);
    el.addEventListener('change', save);
  });

  /* ------------------------------------------------------------- backups --- */
  function renderBackups() {
    const host = $('[data-backups]', root);
    if (!host) return;
    const backups = listBackups();
    if (!backups.length) {
      host.innerHTML = `<div class="empty" style="padding:26px;border:1px dashed var(--line);border-radius:10px"><div class="empty__icon">${icon('archive')}</div><p class="small">Brak kopii zapasowych.</p></div>`;
      return;
    }
    host.innerHTML = `<div class="rows">${backups.map((b) => html`
      <div class="rowitem">
        <span class="rowitem__main"><strong>${esc(b.label)}</strong><span>${fmtDateTime(b.at)} · ${b.projects} projektów · ${fmtBytes(b.size)}</span></span>
        <span class="rowitem__side">
          <button class="btn btn--xs btn--ghost" type="button" data-brestore="${b.id}">${icon('undo')} Przywróć</button>
          <button class="btn btn--xs btn--ghost" type="button" data-bdownload="${b.id}">${icon('download')}</button>
          <button class="iconbtn iconbtn--sm" type="button" data-bdelete="${b.id}" aria-label="Usuń">${icon('trash')}</button>
        </span>
      </div>`).join('')}</div>`;
    $$('[data-brestore]', host).forEach((b) => b.addEventListener('click', async () => {
      const ok = await confirmDialog({
        title: 'Przywrócić kopię zapasową?',
        message: 'Aktualne projekty o tych samych ID zostaną zastąpione kopią. Utworzymy kopię bezpieczeństwa obecnego stanu.',
        confirmLabel: 'Przywróć',
      });
      if (!ok) return;
      try {
        createBackup('Przed przywróceniem kopii');
        restoreBackup(b.dataset.brestore);
        toast('Kopia przywrócona.', { kind: 'ok' });
        ctx.refresh();
      } catch (err) {
        toast(`Nie udało się przywrócić: ${err.message}`, { kind: 'error' });
      }
    }));
    $$('[data-bdownload]', host).forEach((b) => b.addEventListener('click', () => {
      const bk = listBackups().find((x) => x.id === b.dataset.bdownload);
      if (!bk) return;
      download(`${safeName(`backup-${bk.label}`)}.json`, JSON.stringify(bk, null, 2), 'application/json');
      toast('Kopia pobrana jako plik.', { kind: 'ok' });
    }));
    $$('[data-bdelete]', host).forEach((b) => b.addEventListener('click', async () => {
      const ok = await confirmDialog({ title: 'Usunąć kopię?', message: 'Tej operacji nie można cofnąć.', confirmLabel: 'Usuń', danger: true });
      if (!ok) return;
      deleteBackup(b.dataset.bdelete);
      renderBackups();
    }));
  }
  renderBackups();

  /* --------------------------------------------------------------- actions -- */
  $('[data-s="backup"]', root)?.addEventListener('click', () => {
    try {
      const bk = createBackup(`Kopia ${new Date().toLocaleString('pl-PL')}`);
      renderBackups();
      toast(`Kopia zapasowa utworzona (${fmtBytes(bk?.size || 0)}).`, { kind: 'ok' });
    } catch (err) {
      toast(`Nie udało się utworzyć kopii: ${err.message}`, { kind: 'error', timeout: 5000 });
    }
  });
  $('[data-s="import-backup"]', root)?.addEventListener('click', () => {
    const body = document.createElement('div');
    body.innerHTML = `<input class="input" type="file" accept="application/json,.json" data-file><p class="tiny faint mt-sm">Plik wygenerowany przez „Pobierz” przy kopii zapasowej.</p>`;
    openModal({
      title: 'Przywróć kopię z pliku',
      body,
      actions: [
        { label: 'Anuluj', onClick: (h) => h.close() },
        { label: 'Przywróć', variant: 'primary', onClick: async (h) => {
          const f = $('[data-file]', body).files?.[0];
          if (!f) { toast('Wybierz plik.', { kind: 'error' }); return; }
          try {
            const data = JSON.parse(await f.text());
            importBackupFromFile(data);
            h.close();
            setTimeout(() => { ctx.refresh(); toast('Kopia przywrócona.', { kind: 'ok' }); }, 200);
          } catch (err) {
            toast(`Nie udało się wczytać pliku: ${err.message}`, { kind: 'error', timeout: 5000 });
          }
        } },
      ],
    });
  });
  $('[data-s="datamanager"]', root)?.addEventListener('click', () => openDataManager());
  $('[data-s="download-all"]', root)?.addEventListener('click', () => {
    const idx0 = readIndex();
    const payload = { app: 'story-studio', version: 1, exportedAt: new Date().toISOString(), index: idx0, projects: idx0.projects.map((p) => ({ ...p, doc: safeReadDoc(p.id) })) };
    download(`story-studio-wszystkie-projekty-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(payload, null, 2), 'application/json');
    toast('Pobrano wszystkie projekty.', { kind: 'ok' });
  });
  $('[data-s="export-json"]', root)?.addEventListener('click', () => { exportProjectJSON(proj); toast('Projekt zapisany jako JSON.', { kind: 'ok' }); });
  $('[data-s="import"]', root)?.addEventListener('click', () => importProjectFlow());
  $('[data-s="pdfpreview"]', root)?.addEventListener('click', () => {
    openPDFTab(scriptBlocks(proj, { includeNotes: false }), { title: proj.title, footer: proj.title, meta: 'STORY STUDIO' })
      .catch((e) => toast(`Nie udało się wygenerować PDF: ${e.message}`, { kind: 'error', timeout: 5000 }));
  });
  $$('[data-export]', root)?.forEach((b) => b.addEventListener('click', () => runExport(b.dataset.export, proj)));

  function openDataManager() {
    const body = document.createElement('div');
    const idx = readIndex();
    body.innerHTML = html`
      <div class="stack">
        <div class="notice notice--warn">${icon('warning')} <div>Operacje na danych są nieodwracalne. Utwórz kopię zapasową przed czyszczeniem.</div></div>
        <div class="kvtable">
          <div><span>Projekty</span><b>${idx.projects.length}</b></div>
          <div><span>Aktywny projekt</span><b>${esc(idx.activeId || '—')}</b></div>
          <div><span>Zajęte miejsce</span><b>${fmtBytes(usageBytes().total)}</b></div>
          <div><span>Silnik</span><b>${backendInfo().persistent ? 'localStorage' : 'pamięć tymczasowa'}</b></div>
        </div>
        <div class="rows">${idx.projects.map((p) => html`<div class="rowitem">
          <span class="rowitem__main"><strong>${esc(p.title)}</strong><span>${esc(p.kind || '')} · ${fmtRelative(p.updatedAt)} · ${p.demo ? 'dane przykładowe' : ''}</span></span>
          <span class="rowitem__side"><button class="btn btn--xs btn--ghost" type="button" data-clearproj="${p.id}">${icon('trash')} Wyczyść</button></span>
        </div>`).join('')}</div>
        <div class="row">
          <button class="btn btn--sm btn--ghost" type="button" data-purge-demo>${icon('trash')} Usuń dane demo</button>
          <div class="subbar__spacer" style="flex:1"></div>
          <button class="btn btn--sm btn--danger" type="button" data-purge-all">${icon('warning')} Wyczyść wszystko</button>
        </div>
      </div>
    `;
    const m = openModal({
      title: 'Zarządzanie danymi',
      size: 'lg',
      body,
      actions: [{ label: 'Zamknij', onClick: (h) => h.close() }],
    });
    $$('[data-clearproj]', body).forEach((b) => b.addEventListener('click', async () => {
      const projected = idx.projects.find((p) => p.id === b.dataset.clearproj);
      const ok = await confirmDialog({ title: 'Usunąć projekt?', message: `„${projected.title}” zostanie trwale usunięty dane z tej przeglądarki.`, confirmLabel: 'Usuń', danger: true });
      if (!ok) return;
      const store = await import('../core/store.js');
      store.deleteProjectRaw(projected.id);
      m.close();
      ctx.refresh();
      toast('Projekt usunięty.', { kind: 'ok' });
    }));
    $('[data-purge-demo]', body)?.addEventListener('click', async () => {
      const ok = await confirmDialog({ title: 'Usunąć dane demo?', message: 'Przykładowe projekty znikną. Twoje własne projekty pozostaną.', confirmLabel: 'Usuń demo', danger: true });
      if (!ok) return;
      const store = await import('../core/store.js');
      for (const p of idx.projects.filter((x) => x.demo)) store.deleteProjectRaw(p.id);
      m.close();
      ctx.refresh();
      toast('Dane przykładowe usunięte.', { kind: 'ok' });
    });
    $('[data-purge-all]', body)?.addEventListener('click', async () => {
      const ok = await confirmDialog({ title: 'Wyczyścić wszystkie dane?', message: 'Wszystkie projekty, wgrane pliki, kopie i preferencje zostaną usunięte z tej przeglądarki. Tej operacji nie można cofnąć.', confirmLabel: 'Wyczyść wszystko', danger: true });
      if (!ok) return;
      createBackup('Ostatnia kopia przed czyszczeniem');
      purgeAll();
      location.hash = '#/dashboard';
      location.reload();
    });
  }

  ctx.setSubbar(html`
    <span class="badge">${backendInfo().persistent ? 'localStorage' : 'pamięć tymczasowa'}</span>
    <span class="badge">${fmtBytes(usageBytes().total)} / ${fmtBytes(usageBytes().limit)}</span>
    <div class="divider--v"></div>
    <span class="tiny faint">Zmiany wyglądu zapisują się natychmiast (klucze ss-theme / ss-layout).</span>
    <div class="subbar__spacer"></div>
    <a class="btn btn--sm btn--quiet" href="#/dashboard">${icon('grid')} Dashboard</a>
  `);
}
