/* ==========================================================================
   STORY STUDIO — Characters
   Character database + production-grade profiles (age, personality, history,
   look, costume, distinguishing marks, speech, voice, relationships,
   emotions, behaviours, goals) with reference media: face, full body, poses,
   emotions, motion, costume variants, voice audio, video.
   Visual consistency: a per-character "look book" and reusable prompt
   description, plus every scene the character appears in.
   ========================================================================== */
import { $, $$, esc, html, icon, debounce, clamp, uid, matches, plural, copyText } from '../core/utils.js';
import { current, touch, logActivity } from '../core/store.js';
import {
  toast, confirmDialog, openModal, contextMenu, readForm, promptDialog, previewMedia, openInspector,
} from '../core/ui.js';
import { go } from '../core/nav.js';
import { play } from '../core/audio.js';
import { waveformHTML, synthesize } from '../core/audio.js';

let query = '';
let roleFilter = 'all';
let charView = 'grid';

const ROLE_KINDS = [
  { id: 'main', label: 'Główna' }, { id: 'supporting', label: 'Drugoplanowa' },
  { id: 'extra', label: 'Epizodyczna' }, { id: 'off', label: 'Poza kadrem' },
];

const EMOTION_TAGS = ['spokój', 'napięcie', 'strach', 'determinacja', 'ironia', 'zmęczenie', 'czułość', 'niepokój', 'gniew', 'nadzieja'];
const REF_KINDS = [
  { id: 'face', label: 'Twarze / portrety', icon: 'user' },
  { id: 'full', label: 'Cała postać', icon: 'users' },
  { id: 'pose', label: 'Pozy', icon: 'move' },
  { id: 'emotion', label: 'Emocje', icon: 'smile' },
  { id: 'costume', label: 'Warianty kostiumu', icon: 'shirt' },
  { id: 'motion', label: 'Ruch / wideo', icon: 'film' },
  { id: 'voice', label: 'Głos', icon: 'mic' },
];

export function render(root, ctx) {
  if (ctx.route.param) return renderProfile(root, ctx, current(), ctx.route.param);
  const proj = current();
  root.dataset.mode = 'scroll';
  root.innerHTML = html`
    <div class="page page--wide">
      <div class="pagehead">
        <div>
          <div class="pagehead__eyebrow"><span class="eyebrow">BAZA POSTACI</span><span class="badge">${proj.characters.length} ${plural(proj.characters.length, 'postać', 'postacie', 'postaci')}</span></div>
          <h1>Postacie</h1>
          <p class="pagehead__sub">Pełne profile produkcyjne i biblioteka referencji wizualnych — spójność wyglądu w każdej scenie.</p>
        </div>
        <div class="pagehead__actions">
          <button class="btn btn--ghost" type="button" data-c="export">${icon('download')}<span>Eksport</span></button>
          <button class="btn btn--ghost" type="button" data-c="import">${icon('upload')}<span>Import postaci</span></button>
          <button class="btn btn--primary" type="button" data-c="new">${icon('plus')}<span>Nowa postać</span></button>
        </div>
      </div>

      <div class="filterbar">
        <div class="searchbox" style="flex:1 1 240px;max-width:320px">${icon('search')}<input type="search" placeholder="Szukaj postaci, cech, aktorów…" value="${esc(query)}" data-c="q" aria-label="Szukaj postaci" /></div>
        <select class="select input--sm" data-c="role" aria-label="Rola">
          <option value="all">Wszystkie role</option>
          ${ROLE_KINDS.map((r) => `<option value="${r.id}" ${roleFilter === r.id ? 'selected' : ''}>${r.label}</option>`).join('')}
        </select>
        <div class="subbar__spacer"></div>
        <div class="seg" role="group" aria-label="Widok">
          <button type="button" data-view="grid" aria-pressed="${charView === 'grid'}" title="Karty">${icon('cards')}</button>
          <button type="button" data-view="rows" aria-pressed="${charView === 'rows'}" title="Lista">${icon('list')}</button>
        </div>
      </div>
      <div data-c="list"></div>
    </div>
  `;

  const listHost = $('[data-c="list"]', root);

  function items() {
    let list = [...proj.characters];
    if (roleFilter !== 'all') list = list.filter((c) => (c.roleKind || 'supporting') === roleFilter);
    if (query) list = list.filter((c) => matches([c.name, c.role, c.age, c.character, c.personality, c.history, c.appearance, (c.traits || []).join(' '), c.actor].join(' '), query));
    return list;
  }

  function renderList() {
    const chars = items();
    if (!chars.length) {
      listHost.innerHTML = `<div class="empty"><div class="empty__icon">${icon('users')}</div><h3>Brak postaci</h3><p>Zmień filtr lub dodaj pierwszą postać.</p><div class="empty__actions"><button class="btn btn--primary" type="button" data-c="new">${icon('plus')} Nowa postać</button></div></div>`;
      $('[data-c="new"]', listHost)?.addEventListener('click', newCharacterFlow);
      return;
    }
    if (charView === 'rows') {
      listHost.innerHTML = html`<div class="stable"><div class="stable__scroll"><table class="stable__table">
        <thead><tr><th></th><th>Postać</th><th>Rola</th><th>Wiek</th><th>Scen</th><th>Referencji</th><th>Głos</th><th></th></tr></thead>
        <tbody>${chars.map((c) => {
          const scenes = proj.scenes.filter((s) => (s.characterIds || []).includes(c.id)).length;
          const refs = (c.refs || []).length;
          return html`<tr data-char="${c.id}">
            <td>${c.portrait ? html`<img class="thumb thumb--round" src="${c.portrait}" alt="">` : html`<span class="avatar">${c.name[0]}</span>`}</td>
            <td><div><strong>${esc(c.name)}</strong><small>${esc(c.actor || '')} ${c.voiceId ? '· głos przypisany' : '· brak głosu'}</small></div></td>
            <td>${esc(c.role || '')}</td>
            <td class="tabnum">${c.age || '—'}</td>
            <td class="tabnum">${scenes}</td>
            <td class="tabnum">${refs}</td>
            <td>${c.voiceId ? html`<span class="badge badge--ok">${icon('mic')} ${esc(c.voiceName || 'tak')}</span>` : `<span class="badge">brak</span>`}</td>
            <td><button class="iconbtn iconbtn--sm" type="button" data-menu="${c.id}" aria-label="Więcej">${icon('more')}</button></td>
          </tr>`;
        }).join('')}</tbody></table></div></div>`;
    } else {
      listHost.innerHTML = `<div class="char-grid">${chars.map((c) => {
        const scenes = proj.scenes.filter((s) => (s.characterIds || []).includes(c.id)).length;
        const refs = (c.refs || []).length;
        return html`<article class="charcard" data-char="${c.id}" tabindex="0">
          <div class="charcard__art">
            ${c.portrait ? html`<img src="${c.portrait}" alt="${esc(c.name)}" loading="lazy">` : html`<div class="charcard__art--empty">${icon('user')}</div>`}
            <span class="charcard__role">${esc(c.role || 'Postać')}</span>
            ${c.voiceId ? html`<span class="charcard__voice" title="Głos przypisany">${icon('mic')}</span>` : ''}
          </div>
          <div class="charcard__body">
            <h3>${esc(c.name)}</h3>
            <p class="charcard__sub">${esc(c.age || '')}${c.age && c.actor ? ' · ' : ''}${esc(c.actor || '')}</p>
            <p class="small">${esc((c.character || c.personality || c.description || '').slice(0, 110))}</p>
            <div class="charcard__tags">${(c.traits || []).slice(0, 4).map((tp) => `<span class="chip chip--sm">${esc(tp)}</span>`).join('')}</div>
            <div class="charcard__foot">
              <span class="badge badge--sm">${icon('scenes')} ${scenes} scen</span>
              <span class="badge badge--sm">${icon('image')} ${refs} referencji</span>
              <span class="subbar__spacer" style="flex:1"></span>
              <button class="iconbtn iconbtn--sm" type="button" data-menu="${c.id}" aria-label="Więcej">${icon('more')}</button>
            </div>
          </div>
        </article>`;
      }).join('')}</div>`;
    }
    $$('[data-char]', listHost).forEach((el) => el.addEventListener('click', (e) => {
      if (e.target.closest('[data-menu]')) return;
      go('characters', el.dataset.char);
    }));
    $$('[data-menu]', listHost).forEach((el) => el.addEventListener('click', async (e) => {
      e.stopPropagation();
      const c = proj.characters.find((x) => x.id === el.dataset.menu);
      contextMenu([
        { label: 'Otwórz profil', icon: 'arrow-up-right', onClick: () => go('characters', c.id) },
        { label: 'Sceny z tą postacią', icon: 'scenes', onClick: () => go('scenes', null, null, { char: c.id }) },
        { label: 'Przypisz głos', icon: 'mic', onClick: () => go('audio', null, 'voices', { char: c.id }) },
        null,
        { label: 'Kopiuj opis do promptu', icon: 'copy', onClick: async () => { await copyText(characterPrompt(c, proj)); toast('Opis postaci do promptu skopiowany.', { kind: 'ok' }); } },
        { label: 'Duplikuj', icon: 'copy', onClick: () => duplicateCharacter(c) },
        { label: 'Eksport profilu (PDF)', icon: 'download', onClick: () => exportProfilePDF(c) },
        null,
        { label: 'Usuń postać', icon: 'trash', danger: true, onClick: () => removeCharacter(c) },
      ], { anchor: el, align: 'end' });
    }));
  }

  function duplicateCharacter(c) {
    const copy = JSON.parse(JSON.stringify(c));
    copy.id = uid('char');
    copy.name = `${c.name} (kopia)`;
    copy.refs = (c.refs || []).map((r) => ({ ...r, id: uid('ref') }));
    proj.characters.push(copy);
    touch('characters');
    renderList();
    toast('Postać zduplikowana.', { kind: 'ok' });
  }

  async function removeCharacter(c) {
    const ok = await confirmDialog({ title: 'Usunąć postać?', message: `„${c.name}” zostanie usunięta z projektu i ze scen.`, confirmLabel: 'Usuń', danger: true });
    if (!ok) return;
    proj.characters = proj.characters.filter((x) => x.id !== c.id);
    proj.scenes.forEach((s) => { s.characterIds = (s.characterIds || []).filter((id) => id !== c.id); });
    proj.shots.forEach((s) => { if (s.characterId === c.id) s.characterId = null; });
    proj.audio.voices.forEach((v) => { if (v.characterId === c.id) { v.characterId = null; v.characterName = null; } });
    touch('characters');
    renderList();
    toast('Postać usunięta.', { kind: 'ok' });
  }

  function exportProfilePDF(c) {
    import('../export/exporters.js').then(({ exportPDF, characterSheetBlocks, safeName }) => {
      exportPDF(characterSheetBlocks(proj, c), `${safeName(proj.title)}-postac-${safeName(c.name)}.pdf`, { title: `Postać: ${c.name}`, footer: proj.title, meta: 'Karta postaci · STORY STUDIO' })
        .then(() => toast('Profil zapisany jako PDF.', { kind: 'ok' }))
        .catch((e) => toast(`Błąd PDF: ${e.message}`, { kind: 'error' }));
    });
  }

  $('[data-c="q"]', root).addEventListener('input', debounce((e) => { query = e.target.value; renderList(); }, 160));
  $('[data-c="role"]', root).addEventListener('change', (e) => { roleFilter = e.target.value; renderList(); });
  $('[data-c="new"]', root).addEventListener('click', newCharacterFlow);
  $('[data-c="export"]', root).addEventListener('click', (e) => {
    contextMenu([
      { label: 'Lista postaci (CSV)', icon: 'download', onClick: () => {
        const rows = [['Imię i nazwisko', 'Rola', 'Wiek', 'Aktor', 'Scen', 'Opis']];
        for (const c of proj.characters) {
          const scenes = proj.scenes.filter((s) => (s.characterIds || []).includes(c.id)).length;
          rows.push([c.name, c.role || '', c.age || '', c.actor || '', String(scenes), (c.character || '').replace(/\n/g, ' ')]);
        }
        import('../export/exporters.js').then(({ exportCSV, safeName }) => exportCSV(rows, `${safeName(proj.title)}-postacie.csv`));
      } },
      { label: 'Wszystkie profile (PDF)', icon: 'download', onClick: () => {
        import('../export/exporters.js').then(({ exportPDF, characterSheetBlocks, safeName }) => {
          const blocks = [];
          for (const c of proj.characters) { blocks.push(...characterSheetBlocks(proj, c)); blocks.push({ type: 'pagebreak' }); }
          exportPDF(blocks, `${safeName(proj.title)}-postacie.pdf`, { title: 'Profile postaci', footer: proj.title, meta: 'STORY STUDIO' }).then(() => toast('PDF z profilami zapisany.', { kind: 'ok' }));
        });
      } },
      { label: 'Wszystkie opisy do promptów (TXT)', icon: 'copy', onClick: () => {
        import('../export/exporters.js').then(({ download, safeName }) => {
          download(`${safeName(proj.title)}-opisy-postaci.txt`, proj.characters.map((c) => `${c.name}\n${characterPrompt(c, proj)}\n`).join('\n'), 'text/plain;charset=utf-8');
        });
      } },
    ], { anchor: e.currentTarget, align: 'end' });
  });
  $('[data-c="import"]', root).addEventListener('click', () => importCharactersFlow());
  $$('[data-view]', root).forEach((b) => b.addEventListener('click', () => {
    charView = b.dataset.view;
    $$('[data-view]', root).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    renderList();
  }));

  ctx.setSubbar(html`
    <span class="badge">${items().length} postaci w widoku</span>
    <div class="divider--v"></div>
    <span class="tiny faint">Kliknij kartę, aby otworzyć pełny profil produkcyjny.</span>
    <div class="subbar__spacer"></div>
    <a class="btn btn--sm btn--quiet" href="#/scenes">${icon('scenes')} Sceny</a>
    <a class="btn btn--sm btn--quiet" href="#/audio">${icon('mic')} Głosy</a>
  `);

  renderList();
}

export function characterPrompt(c, proj) {
  return [
    `${c.name}${c.age ? `, ${c.age}` : ''}${c.role ? ` — ${c.role}` : ''}`,
    c.appearance,
    c.costume,
    c.distinctive,
    c.lookNotes,
    `Styl projektu: ${proj.settings?.visualStyle || 'chłodny, kinowy realizm, światło kontrastowe, ziarno 35 mm'}`,
    'Spójność: zachowaj rysy twarzy, fryzurę i sylwetkę z referencji.',
  ].filter(Boolean).join('. ');
}

/* ------------------------------------------------------------ new character */
export function newCharacterFlow(prefill = {}) {
  const proj = current();
  if (!proj) return;
  const body = document.createElement('div');
  body.innerHTML = html`
    <div class="fieldgrid">
      <div class="field span2"><label class="flabel" for="nc-name">Imię i nazwisko</label><input class="input" id="nc-name" name="name" placeholder="np. Marta" autofocus /></div>
      <div class="field"><label class="flabel" for="nc-role">Rola w historii</label><input class="input" id="nc-role" name="role" placeholder="np. Protagonistka" /></div>
      <div class="field"><label class="flabel" for="nc-kind">Typ roli</label><select class="select" id="nc-kind" name="roleKind">${ROLE_KINDS.map((r) => `<option value="${r.id}">${r.label}</option>`).join('')}</select></div>
      <div class="field"><label class="flabel" for="nc-age">Wiek</label><input class="input" id="nc-age" name="age" placeholder="np. 28" /></div>
      <div class="field"><label class="flabel" for="nc-actor">Aktor / inspiracja</label><input class="input" id="nc-actor" name="actor" placeholder="np. (nieobsadzona)" /></div>
      <div class="field span2"><label class="flabel" for="nc-desc">Krótki opis</label><textarea class="textarea" id="nc-desc" name="description" rows="2" placeholder="Kim jest ta postać?"></textarea></div>
      <div class="field span2"><label class="flabel" for="nc-app">Wygląd</label><textarea class="textarea" id="nc-app" name="appearance" rows="2" placeholder="Wzrost, włosy, twarz, ubranie…"></textarea></div>
    </div>
  `;
  if (prefill.name) body.querySelector('[name="name"]').value = prefill.name;
  const m = openModal({
    title: 'Nowa postać',
    subtitle: 'Profil możesz uzupełnić później — najważniejsze jest imię.',
    body,
    size: 'md',
    actions: [
      { label: 'Anuluj', onClick: (h) => h.close() },
      { label: 'Utwórz postać', variant: 'primary', icon: 'plus', onClick: (h) => {
        const v = readForm(body);
        if (!v.name.trim()) {
          toast('Podaj imię postaci.', { kind: 'error' });
          body.querySelector('[name="name"]').focus();
          return;
        }
        const c = {
          id: uid('char'),
          name: v.name.trim(),
          role: v.role, roleKind: v.roleKind, age: v.age, actor: v.actor,
          description: v.description, appearance: v.appearance,
          character: '', personality: '', history: '', costume: '', distinctive: '',
          speech: '', voice: '', relationships: [], emotions: [], behaviours: [], goals: '',
          motivations: '', traits: [], lookNotes: '',
          portrait: null, refs: [], voiceId: null, voiceName: null,
          createdAt: new Date().toISOString(),
        };
        proj.characters.push(c);
        touch('characters');
        logActivity({ kind: 'character', icon: 'users', text: `Dodano postać „${c.name}”` });
        h.close();
        toast('Postać dodana.', { kind: 'ok' });
        go('characters', c.id);
      } },
    ],
  });
}

function importCharactersFlow() {
  const proj = current();
  const body = document.createElement('div');
  body.innerHTML = html`
    <p class="small muted">Wklej listę postaci — jedna na linię, w formacie <code>Imię; rola; wiek</code> (rola i wiek opcjonalne).</p>
    <textarea class="textarea" data-import rows="8" placeholder="Marta; Protagonistka; 28&#10;Dawid; Antagonista; 41"></textarea>
  `;
  openModal({
    title: 'Import postaci',
    body,
    actions: [
      { label: 'Anuluj', onClick: (h) => h.close() },
      { label: 'Importuj', variant: 'primary', onClick: (h) => {
        const lines = body.querySelector('[data-import]').value.split('\n').map((x) => x.trim()).filter(Boolean);
        let n = 0;
        for (const line of lines) {
          const [name, role, age] = line.split(';').map((x) => (x || '').trim());
          if (!name) continue;
          proj.characters.push({ id: uid('char'), name, role: role || '', age: age || '', refs: [], portrait: null, traits: [], relationships: [], emotions: [], behaviours: [] });
          n++;
        }
        touch('characters');
        h.close();
        toast(`Zaimportowano ${n} postaci.`, { kind: 'ok' });
        render(current() ? document.querySelector('#view') : document.body, {});
        go('characters');
      } },
    ],
  });
}

/* --------------------------------------------------------- character profile */
function renderProfile(root, ctx, proj, id) {
  const c = proj.characters.find((x) => x.id === id);
  if (!c) {
    root.innerHTML = `<div class="page"><div class="empty"><div class="empty__icon">${icon('warning')}</div><h3>Nie znaleziono postaci</h3><div class="empty__actions"><a class="btn" href="#/characters">Wróć do bazy</a></div></div></div>`;
    return;
  }
  const scenes = proj.scenes.filter((s) => (s.characterIds || []).includes(c.id)).sort((a, b) => a.number - b.number);
  const dialogueBlocks = proj.script.blocks.filter((b) => b.type === 'character' && b.text && b.text.toUpperCase().includes(c.name.toUpperCase()));
  const voice = proj.audio.voices.find((v) => v.id === c.voiceId) || null;
  const refs = c.refs || [];
  const byKind = (k) => refs.filter((r) => r.kind === k);

  root.dataset.mode = 'scroll';
  root.innerHTML = html`
    <div class="page page--wide">
      <div class="row mb-sm">
        <a class="btn btn--sm btn--quiet" href="#/characters">${icon('arrow-left')} Baza postaci</a>
        <div class="subbar__spacer" style="flex:1"></div>
        <button class="btn btn--sm btn--ghost" type="button" data-p="copy-prompt">${icon('copy')} Kopiuj opis do promptu</button>
        <button class="btn btn--sm btn--ghost" type="button" data-p="export">${icon('download')} Eksport</button>
        <button class="btn btn--sm btn--ghost" type="button" data-p="delete">${icon('trash')} Usuń</button>
      </div>

      <div class="profilehead">
        <div class="profilehead__art">
          ${c.portrait ? html`<img src="${c.portrait}" alt="${esc(c.name)}">` : html`<div class="profilehead__art--empty">${icon('user')}</div>`}
          <button class="btn btn--sm btn--ghost profilehead__edit" type="button" data-p="change-portrait">${icon('image')} Zmień portret</button>
        </div>
        <div class="profilehead__body">
          <div class="detailhead__meta">
            <span class="eyebrow">PROFIL POSTACI</span>
            <span class="badge">${esc(c.role || '—')}</span>
            ${c.age ? html`<span class="badge">${esc(c.age)}</span>` : ''}
            ${voice ? html`<span class="badge badge--ok">${icon('mic')} ${esc(voice.name)}</span>` : html`<span class="badge badge--warn">${icon('mic')} brak głosu</span>`}
          </div>
          <h1>${esc(c.name)}</h1>
          <p class="muted">${esc(c.description || c.character || '')}</p>
          <div class="chiprow">
            ${(c.traits || []).map((tp) => `<span class="chip">${esc(tp)}</span>`).join('')}
            <button class="chip chip--dash" type="button" data-p="edit-traits">${icon('plus')} cecha</button>
          </div>
          <div class="statrow statrow--compact">
            <div class="stat"><b>${scenes.length}</b><span>scen</span></div>
            <div class="stat"><b>${dialogueBlocks.length}</b><span>kwestii</span></div>
            <div class="stat"><b>${refs.length}</b><span>referencji</span></div>
            <div class="stat"><b>${(c.relationships || []).length}</b><span>relacji</span></div>
          </div>
        </div>
      </div>

      <div class="split">
        <div class="stack">
          <div class="card">
            <div class="card__head"><h3>${icon('user')} Podstawowe dane</h3><span class="spacer"></span><span class="badge">autozapis</span></div>
            <div class="card__body fieldgrid">
              <div class="field"><label class="flabel">Imię i nazwisko</label><input class="input" data-field="name" value="${esc(c.name)}"></div>
              <div class="field"><label class="flabel">Rola w historii</label><input class="input" data-field="role" value="${esc(c.role || '')}"></div>
              <div class="field"><label class="flabel">Wiek</label><input class="input" data-field="age" value="${esc(c.age || '')}"></div>
              <div class="field"><label class="flabel">Aktor / inspiracja</label><input class="input" data-field="actor" value="${esc(c.actor || '')}"></div>
              <div class="field"><label class="flabel">Typ roli</label>
                <select class="select" data-field="roleKind">${ROLE_KINDS.map((r) => `<option value="${r.id}" ${(c.roleKind || 'supporting') === r.id ? 'selected' : ''}>${r.label}</option>`).join('')}</select>
              </div>
              <div class="field"><label class="flabel">Kostium / wariant główny</label><input class="input" data-field="costume" value="${esc(c.costume || '')}"></div>
            </div>
          </div>

          <div class="card">
            <div class="card__head"><h3>${icon('smile')} Charakter i psychologia</h3></div>
            <div class="card__body fieldgrid">
              <div class="field span2"><label class="flabel">Charakter (krótko)</label><input class="input" data-field="character" value="${esc(c.character || '')}" placeholder="np. twarda, ironiczna, lojalna"></div>
              <div class="field span2"><label class="flabel">Osobowość</label><textarea class="textarea" data-field="personality" rows="3">${c.personality || ''}</textarea></div>
              <div class="field span2"><label class="flabel">Historia / przeszłość</label><textarea class="textarea" data-field="history" rows="3">${c.history || ''}</textarea></div>
              <div class="field span2"><label class="flabel">Cele i motywacje</label><textarea class="textarea" data-field="goals" rows="2">${c.goals || ''}</textarea></div>
              <div class="field span2"><label class="flabel">Zachowania (jedno na linię)</label><textarea class="textarea" data-field="behavioursText" rows="2" placeholder="np. nie patrzy rozmówcy w oczy">${(c.behaviours || []).join('\n')}</textarea></div>
              <div class="field span2"><label class="flabel">Emocje (tagi)</label>
                <div class="tagbox" data-emotions>${(c.emotions || []).map((e) => `<span class="chip">${esc(e)}<button type="button" data-rm-emo="${esc(e)}">${icon('x')}</button></span>`).join('')}<input type="text" data-emo-input placeholder="Dodaj emocję…" /></div>
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card__head"><h3>${icon('image')} Wygląd i spójność wizualna</h3><span class="spacer"></span><button class="btn btn--sm btn--quiet" type="button" data-p="copy-look">${icon('copy')} Kopiuj opis wyglądu</button></div>
            <div class="card__body fieldgrid">
              <div class="field span2"><label class="flabel">Wygląd</label><textarea class="textarea" data-field="appearance" rows="3">${c.appearance || ''}</textarea></div>
              <div class="field span2"><label class="flabel">Kostium — szczegóły</label><textarea class="textarea" data-field="costumeDetail" rows="2">${c.costumeDetail || ''}</textarea></div>
              <div class="field span2"><label class="flabel">Znaki szczególne</label><input class="input" data-field="distinctive" value="${esc(c.distinctive || '')}" placeholder="blizna, tatuaż, sposób noszenia okularów…"></div>
              <div class="field span2"><label class="flabel">Notatki o spójności (look book)</label><textarea class="textarea" data-field="lookNotes" rows="2" placeholder="Co musi pozostać identyczne w każdym ujęciu.">${c.lookNotes || ''}</textarea></div>
              <div class="field span2"><label class="flabel">Opis do generatora obrazów (stały, angielski)</label><textarea class="textarea textarea--mono" data-field="lookPrompt" rows="2" placeholder="e.g. 30s woman, ash blonde bob, grey wool coat…">${c.lookPrompt || ''}</textarea></div>
            </div>
          </div>

          <div class="card">
            <div class="card__head"><h3>${icon('mic')} Głos i mowa</h3><span class="spacer"></span>${voice ? html`<span class="badge badge--accent">${esc(voice.name)}</span>` : ''}</div>
            <div class="card__body fieldgrid">
              <div class="field span2"><label class="flabel">Sposób mówienia</label><textarea class="textarea" data-field="speech" rows="2">${c.speech || ''}</textarea></div>
              <div class="field"><label class="flabel">Typ głosu</label><input class="input" data-field="voice" value="${esc(c.voice || '')}" placeholder="np. niski, matowy, chropowaty"></div>
              <div class="field"><label class="flabel">Przypisany głos z biblioteki</label>
                <select class="select" data-voice>${['<option value="">— brak —</option>', ...proj.audio.voices.map((v) => `<option value="${v.id}" ${c.voiceId === v.id ? 'selected' : ''}>${esc(v.name)} (${esc(v.tone || '')})</option>`)].join('')}</select>
              </div>
              ${voice ? html`<div class="field span2"><div class="voicecard">
                <button class="iconbtn" type="button" data-p="play-voice">${icon('play')}</button>
                <div class="voicecard__meta"><strong>${esc(voice.name)}</strong><span>${esc(voice.tone || '')} · ${esc(voice.lang || 'pl-PL')} · ${esc(voice.status || '')}</span></div>
                <div class="voicecard__wave">${waveformHTML(voice.peaks || synthesize(voice.name.length, 40))}</div>
              </div></div>` : ''}
            </div>
          </div>

          <div class="card">
            <div class="card__head"><h3>${icon('users')} Relacje</h3><span class="spacer"></span><button class="btn btn--sm btn--ghost" type="button" data-p="add-rel">${icon('plus')} Dodaj relację</button></div>
            <div class="card__body card__body--flush">
              ${(c.relationships || []).length ? (c.relationships || []).map((r) => {
                const other = proj.characters.find((x) => x.id === r.characterId);
                return html`<div class="relrow relrow--static">
                  ${other?.portrait ? html`<span class="avatar"><img src="${other.portrait}" alt=""></span>` : html`<span class="avatar">${(other?.name || '?')[0]}</span>`}
                  <span class="relrow__meta"><strong>${esc(other?.name || r.name || 'Nieznana')}</strong><span>${esc(r.type || '')}</span></span>
                  <span class="relrow__type">${esc(r.note || '')}</span>
                  <button class="iconbtn iconbtn--sm" type="button" data-rm-rel="${r.characterId || ''}">${icon('x')}</button>
                </div>`;
              }).join('') : html`<p class="small muted" style="padding:14px">Brak relacji.</p>`}
            </div>
          </div>

          <div class="card">
            <div class="card__head"><h3>${icon('image')} Referencje wizualne</h3><span class="spacer"></span><button class="btn btn--sm btn--ghost" type="button" data-p="add-ref">${icon('plus')} Dodaj referencję</button></div>
            <div class="card__body">
              ${refs.length ? html`${REF_KINDS.map((k) => {
                const list = byKind(k.id);
                if (!list.length) return '';
                return html`<div class="refline">
                  <div class="refline__label">${icon(k.icon)} ${k.label} <span class="badge badge--sm">${list.length}</span></div>
                  <div class="refgallery">
                    ${list.map((r) => html`<figure class="refitem" data-ref="${r.id}" title="${esc(r.name)}">
                      ${r.kind === 'voice' || r.kind === 'audio' ? html`<div class="refitem__audio" data-playref="${r.id}">${icon('play')}</div>` : r.video ? html`<div class="refitem__video" data-playref="${r.id}">${icon('play')}</div>` : html`<img src="${r.src}" alt="${esc(r.name)}" loading="lazy">`}
                      <figcaption>${esc(r.name)}${r.tag ? ` · ${esc(r.tag)}` : ''}</figcaption>
                      <button class="refitem__x" type="button" data-delref="${r.id}" aria-label="Usuń">${icon('x')}</button>
                    </figure>`).join('')}
                  </div>
                </div>`;
              })}` : html`<p class="small muted">Brak referencji — dodaj portrety, ujęcia całej postaci, pozy i warianty kostiumów.</p>`}
            </div>
          </div>
        </div>

        <div class="split__side">
          <div class="panel">
            <div class="panel__head">${icon('scenes')} Sceny z postacią<span class="spacer"></span><span class="mono">${scenes.length}</span></div>
            <div class="panel__body">
              ${scenes.length ? html`<div class="rows">${scenes.map((s) => html`
                <button class="rowitem" type="button" data-scene="${s.id}">
                  <span class="rowitem__main"><strong>#${s.number} ${esc(s.title)}</strong><span>${esc(s.locationName)} · ${esc(s.timeOfDay)}</span></span>
                  <span class="rowitem__side">${icon('chevron-right')}</span>
                </button>`).join('')}</div>` : html`<p class="small muted">Ta postać nie występuje jeszcze w żadnej scenie.</p>`}
            </div>
          </div>

          <div class="panel">
            <div class="panel__head">${icon('quote')} Kwestie dialogowe</div>
            <div class="panel__body">
              ${dialogueBlocks.length ? html`<div class="stack stack--sm" style="max-height:280px;overflow:auto">${dialogueBlocks.slice(0, 14).map((b) => html`
                <div class="quote"><b>${esc(b.text)}</b><span>${esc((proj.script.blocks[proj.script.blocks.indexOf(b) + 1]?.text || '').slice(0, 120))}</span></div>`)}</div>` : html`<p class="small muted">Brak kwestii w scenariuszu.</p>`}
            </div>
          </div>

          <div class="panel">
            <div class="panel__head">${icon('sparkles')} Prompt postaci</div>
            <div class="panel__body">
              <p class="tiny faint mb-sm">Gotowy opis do generatora — kopiuj do modułu Prompty AI.</p>
              <div class="codeblock">${esc(characterPrompt(c, proj))}</div>
              <div class="row mt-sm"><button class="btn btn--sm btn--ghost" type="button" data-p="copy-prompt">${icon('copy')} Kopiuj</button><a class="btn btn--sm btn--ghost" href="#/prompts">${icon('sparkles')} Prompty AI</a></div>
            </div>
          </div>

          <div class="panel">
            <div class="panel__head">${icon('link')} Powiązania</div>
            <div class="panel__body">
              <div class="rows">
                <div class="rowitem"><span class="rowitem__main"><strong>Głos</strong><span>${voice ? voice.name : 'nie przypisano'}</span></span><a class="btn btn--sm btn--quiet" href="#/audio">${icon('audio')}</a></div>
                <div class="rowitem"><span class="rowitem__main"><strong>Materiały w bibliotece</strong><span>${proj.assets.filter((a) => (a.characterIds || []).includes(c.id)).length} pozycji</span></span><a class="btn btn--sm btn--quiet" href="#/media">${icon('image')}</a></div>
                <div class="rowitem"><span class="rowitem__main"><strong>Ujęcia</strong><span>${proj.shots.filter((s) => s.characterId === c.id).length}</span></span><a class="btn btn--sm btn--quiet" href="#/storyboard">${icon('storyboard')}</a></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  /* field bindings */
  $$('[data-field]', root).forEach((input) => {
    const key = input.dataset.field;
    const save = debounce(() => {
      if (key === 'behavioursText') c.behaviours = input.value.split('\n').map((x) => x.trim()).filter(Boolean);
      else c[key] = input.value;
      c.updatedAt = new Date().toISOString();
      touch('characters');
    }, 300);
    input.addEventListener('input', save);
  });
  $('[data-voice]', root).addEventListener('change', (e) => {
    const v = proj.audio.voices.find((x) => x.id === e.target.value);
    c.voiceId = v ? v.id : null;
    c.voiceName = v ? v.name : null;
    if (v) v.characterId = c.id;
    touch('characters');
    renderProfile(root, ctx, proj, id);
    toast(v ? `Głos „${v.name}” przypisany do ${c.name}.` : 'Głos odłączony.', { kind: 'ok' });
  });

  /* emotions */
  const emoBox = $('[data-emotions]', root);
  $('[data-emo-input]', emoBox)?.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const v = e.target.value.trim();
    if (!v) return;
    c.emotions = [...(c.emotions || []), v];
    touch('characters');
    renderProfile(root, ctx, proj, id);
  });
  $$('[data-rm-emo]', emoBox).forEach((b) => b.addEventListener('click', () => {
    c.emotions = (c.emotions || []).filter((x) => x !== b.dataset.rmEmo);
    touch('characters');
    renderProfile(root, ctx, proj, id);
  }));

  /* portrait */
  $('[data-p="change-portrait"]').addEventListener('click', async () => {
    const { pickFiles, readFileAsDataURL } = await import('../core/ui.js');
    const files = await pickFiles({ accept: 'image/*' });
    if (!files?.length) return;
    const url = await readFileAsDataURL(files[0]);
    c.portrait = url;
    touch('characters');
    renderProfile(root, ctx, proj, id);
    toast('Portret zaktualizowany.', { kind: 'ok' });
  });
  $('[data-p="change-portrait"]').addEventListener('contextmenu', (e) => {
    e.preventDefault();
    contextMenu([
      { label: 'Wybierz z biblioteki portretów', icon: 'image', onClick: () => pickAssetPortrait() },
      { label: 'Usuń portret', icon: 'trash', danger: true, onClick: () => { c.portrait = null; touch('characters'); renderProfile(root, ctx, proj, id); } },
    ], { anchor: e.currentTarget, align: 'start' });
  });

  function pickAssetPortrait() {
    const portraits = proj.assets.filter((a) => a.kind === 'image' && ((a.tags || []).includes('portret') || (a.tags || []).includes('twarz') || a.name.toLowerCase().includes('portret')));
    if (!portraits.length) { toast('Brak portretów w bibliotece.', { kind: 'error' }); return; }
    const m = openModal({
      title: 'Wybierz portret',
      size: 'lg',
      body: `<div class="refgallery">${portraits.map((a) => `<figure class="refitem" data-pick="${a.id}"><img src="${a.src}" alt="" loading="lazy"><figcaption>${esc(a.name)}</figcaption></figure>`).join('')}</div>`,
      actions: [{ label: 'Anuluj', onClick: (h) => h.close() }],
    });
    $$('[data-pick]', m.body).forEach((el) => el.addEventListener('click', () => {
      const a = proj.assets.find((x) => x.id === el.dataset.pick);
      c.portrait = a?.src;
      touch('characters');
      m.close();
      renderProfile(root, ctx, proj, id);
    }));
  }

  /* references */
  $('[data-p="add-ref"]').addEventListener('click', () => addReference());
  $$('[data-delref]', root).forEach((b) => b.addEventListener('click', (e) => {
    e.stopPropagation();
    c.refs = refs.filter((r) => r.id !== b.dataset.delref);
    touch('characters');
    renderProfile(root, ctx, proj, id);
  }));
  $$('[data-playref]', root).forEach((b) => b.addEventListener('click', () => {
    const r = refs.find((x) => x.id === b.dataset.playref);
    if (!r) return;
    if (r.video) { previewMedia({ src: r.src, kind: 'video', title: r.name }); return; }
    if (r.src) play({ id: r.id, src: r.src, title: r.name, subtitle: c.name });
  }));
  $$('[data-ref]', root).forEach((el) => el.addEventListener('click', (e) => {
    if (e.target.closest('[data-delref]')) return;
    const r = refs.find((x) => x.id === el.dataset.ref);
    if (!r) return;
    openInspector({
      title: r.name,
      body: `<div class="stack stack--sm">
        ${r.kind === 'voice' ? `<p class="small muted">Plik głosowy</p>` : r.video ? `<video src="${r.src}" controls style="width:100%;border-radius:8px"></video>` : `<img src="${r.src}" alt="" style="width:100%;border-radius:8px">`}
        <p class="small muted">${esc(r.notes || '')}</p>
        <label class="flabel">Nazwa</label><input class="input" data-refname value="${esc(r.name)}">
        <button class="btn btn--sm btn--primary mt-sm" type="button" data-saveref>Zapisz</button>
        <a class="btn btn--sm btn--ghost" href="#/prompts">${icon('sparkles')} Użyj w promptcie</a>
      </div>`,
    });
    $('[data-saveref]')?.addEventListener('click', () => {
      r.name = $('[data-refname]').value;
      touch('characters');
      document.querySelector('#inspector')?.classList.remove('is-open');
      renderProfile(root, ctx, proj, id);
    });
  }));

  function addReference() {
    const body = document.createElement('div');
    body.innerHTML = html`
      <div class="fieldgrid">
        <div class="field"><label class="flabel">Rodzaj</label>
          <select class="select" name="kind">${REF_KINDS.map((k) => `<option value="${k.id}">${k.label}</option>`).join('')}</select>
        </div>
        <div class="field"><label class="flabel">Nazwa</label><input class="input" name="name" placeholder="np. Twarz — 3/4 profil"></div>
        <div class="field span2"><label class="flabel">Tag / wariant</label><input class="input" name="tag" placeholder="np. zima, biuro, deszcz"></div>
        <div class="field span2"><label class="flabel">Plik (obraz / wideo / audio)</label>
          <input class="input" type="file" name="file" accept="image/*,video/*,audio/*" data-file>
        </div>
        <div class="field span2"><label class="flabel">…albo wskaż materiał z biblioteki</label>
          <select class="select" name="assetId"><option value="">— nie dotyczy —</option>${proj.assets.filter((a) => a.kind !== 'audio' || true).map((a) => `<option value="${a.id}">${esc(a.name)} (${a.kind})</option>`).join('')}</select>
        </div>
      </div>
    `;
    const m = openModal({
      title: 'Dodaj referencję',
      body,
      actions: [
        { label: 'Anuluj', onClick: (h) => h.close() },
        { label: 'Dodaj', variant: 'primary', onClick: async (h) => {
          const v = readForm(body);
          const fileInput = body.querySelector('[data-file]');
          const file = fileInput.files?.[0];
          let src = null;
          let video = false;
          if (file) {
            const { readFileAsDataURL } = await import('../core/ui.js');
            if (file.size > 4 * 1024 * 1024) { toast('Plik jest za duży (limit 4 MB) — wskaż materiał z biblioteki.', { kind: 'error' }); return; }
            src = await readFileAsDataURL(file);
            video = /video/.test(file.type);
          } else if (v.assetId) {
            const a = proj.assets.find((x) => x.id === v.assetId);
            src = a?.src;
            video = a?.kind === 'video';
          }
          if (!src) { toast('Wskaż plik lub materiał z biblioteki.', { kind: 'error' }); return; }
          c.refs = [...(c.refs || []), { id: uid('ref'), kind: v.kind, name: v.name || 'Referencja', tag: v.tag, src, video, notes: '' }];
          touch('characters');
          h.close();
          renderProfile(root, ctx, proj, id);
          toast('Referencja dodana.', { kind: 'ok' });
        } },
      ],
    });
  }

  /* relationships */
  $('[data-p="add-rel"]')?.addEventListener('click', () => {
    const others = proj.characters.filter((x) => x.id !== c.id);
    if (!others.length) { toast('Brak innych postaci w projekcie.', { kind: 'error' }); return; }
    const body = document.createElement('div');
    body.innerHTML = html`<div class="fieldgrid">
      <div class="field span2"><label class="flabel">Postać</label><select class="select" name="characterId">${others.map((o) => `<option value="${o.id}">${esc(o.name)}</option>`).join('')}</select></div>
      <div class="field span2"><label class="flabel">Typ relacji</label><input class="input" name="type" placeholder="np. siostra, dawny wspólnik, rywal"></div>
      <div class="field span2"><label class="flabel">Notatka</label><input class="input" name="note" placeholder="np. nie widzieli się 12 lat"></div>
    </div>`;
    const m = openModal({
      title: 'Dodaj relację',
      body,
      actions: [
        { label: 'Anuluj', onClick: (h) => h.close() },
        { label: 'Dodaj', variant: 'primary', onClick: (h) => {
          const v = readForm(body);
          c.relationships = [...(c.relationships || []), { characterId: v.characterId, type: v.type, note: v.note }];
          const other = proj.characters.find((x) => x.id === v.characterId);
          if (other && v.type) {
            other.relationships = [...(other.relationships || []), { characterId: c.id, type: v.type, note: v.note }];
          }
          touch('characters');
          h.close();
          renderProfile(root, ctx, proj, id);
        } },
      ],
    });
  });
  $$('[data-rm-rel]', root).forEach((b) => b.addEventListener('click', () => {
    const oid = b.dataset.rmRel;
    c.relationships = (c.relationships || []).filter((r) => r.characterId !== oid);
    const other = proj.characters.find((x) => x.id === oid);
    if (other) other.relationships = (other.relationships || []).filter((r) => r.characterId !== c.id);
    touch('characters');
    renderProfile(root, ctx, proj, id);
  }));

  /* actions */
  $('[data-p="copy-prompt"]').addEventListener('click', async () => {
    await copyText(characterPrompt(c, proj));
    toast('Opis do promptu skopiowany do schowka.', { kind: 'ok' });
  });
  $('[data-p="copy-look"]')?.addEventListener('click', async () => {
    await copyText([c.appearance, c.costumeDetail, c.distinctive, c.lookPrompt].filter(Boolean).join('. '));
    toast('Opis wyglądu skopiowany.', { kind: 'ok' });
  });
  $('[data-p="play-voice"]')?.addEventListener('click', () => {
    if (!voice) return;
    if (voice.src) play({ id: voice.id, src: voice.src, title: voice.name, subtitle: `Głos: ${c.name}`, peaks: voice.peaks });
    else toast('W bibliotece głosów brakuje pliku — dodaj nagranie w Audio Studio.', { kind: 'error' });
  });
  $('[data-p="edit-traits"]')?.addEventListener('click', async () => {
    const v = await promptDialog({ title: 'Cechy postaci', label: 'Cechy oddzielone przecinkami', value: (c.traits || []).join(', '), multiline: true });
    if (v == null) return;
    c.traits = v.split(',').map((x) => x.trim()).filter(Boolean);
    touch('characters');
    renderProfile(root, ctx, proj, id);
  });
  $('[data-p="export"]').addEventListener('click', (e) => {
    contextMenu([
      { label: 'Karta postaci PDF', icon: 'download', onClick: () => exportProfilePDF(c) },
      { label: 'Karta postaci DOCX', icon: 'download', onClick: () => {
        import('../export/exporters.js').then(({ exportDOCX, characterSheetBlocks, safeName }) => { exportDOCX(characterSheetBlocks(proj, c), `${safeName(proj.title)}-postac-${safeName(c.name)}.docx`, { title: `Postać: ${c.name}`, footer: proj.title }); toast('DOCX zapisany.', { kind: 'ok' }); });
      } },
    ], { anchor: e.currentTarget, align: 'end' });
  });
  $('[data-p="delete"]').addEventListener('click', async () => {
    const ok = await confirmDialog({ title: 'Usunąć postać?', message: `„${c.name}” zostanie usunięta z projektu i scen.`, confirmLabel: 'Usuń', danger: true });
    if (!ok) return;
    proj.characters = proj.characters.filter((x) => x.id !== c.id);
    proj.scenes.forEach((s) => { s.characterIds = (s.characterIds || []).filter((x) => x !== c.id); });
    touch('characters');
    go('characters');
  });
  $$('[data-scene]', root).forEach((b) => b.addEventListener('click', () => go('scenes', b.dataset.scene)));

  ctx.setSubbar(html`
    <a class="btn btn--sm btn--quiet" href="#/characters">${icon('arrow-left')} Postacie</a>
    <div class="divider--v"></div>
    <span class="badge">${esc(c.role || 'postać')}</span>
    <span class="badge">${scenes.length} scen</span>
    <span class="badge">${refs.length} referencji</span>
    <div class="subbar__spacer"></div>
    <a class="btn btn--sm btn--quiet" href="#/media">${icon('image')} Materiały postaci</a>
  `);
}
