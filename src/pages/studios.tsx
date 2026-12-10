import React, { useState } from 'react';
import { manager, uid } from '../services/store';
import { PromptEngine, copyText, downloadText } from '../services/prompt';
import { WORLD_CATEGORIES } from '../data/libraries';
import type { Character, CharacterDNA, World, StylePreset } from '../types';
import { Modal, Field, TextInput, TextArea, Select, Badge, EmptyState, ImageUpload, useToast, Toast, SearchBar, ConfirmButton, PageHead } from '../components/ui';
import { useI18n } from '../i18n';

const emptyDNA = (): CharacterDNA => ({
  faceIdentity: '', facialFeatures: '', hair: '', eyes: '', bodyType: '', heightProportions: '',
  skinAppearance: '', tattoos: '', scars: '', clothing: '', visualStyle: '', colorPalette: '',
  negativePrompts: '', description: '',
});

const DNA_FIELDS: { key: keyof CharacterDNA; label: string }[] = [
  { key: 'description', label: 'Character description' },
  { key: 'faceIdentity', label: 'Face identity' },
  { key: 'facialFeatures', label: 'Facial features' },
  { key: 'hair', label: 'Hair' },
  { key: 'eyes', label: 'Eyes' },
  { key: 'bodyType', label: 'Body type' },
  { key: 'heightProportions', label: 'Height / proportions' },
  { key: 'skinAppearance', label: 'Skin appearance' },
  { key: 'tattoos', label: 'Tattoos' },
  { key: 'scars', label: 'Scars' },
  { key: 'clothing', label: 'Clothing' },
  { key: 'visualStyle', label: 'Visual style' },
  { key: 'colorPalette', label: 'Color palette' },
  { key: 'negativePrompts', label: 'Negative prompts' },
];

// ── CHARACTER STUDIO ─────────────────────────────────────────────────────────
export function CharactersPage() {
  const { t } = useI18n();
  const [, force] = useState(0);
  const [editing, setEditing] = useState<Character | null>(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [sheetFor, setSheetFor] = useState<Character | null>(null);
  const toast = useToast();
  const refresh = () => force(x => x + 1);

  let list = manager.data.characters;
  if (filter === 'favorites') list = list.filter(c => c.favorite);
  else if (filter !== 'all') list = list.filter(c => c.status === filter);
  if (query) list = list.filter(c => (c.name + c.tags.join(' ') + c.dna.description).toLowerCase().includes(query.toLowerCase()));

  const newCharacter = (): Character => ({
    id: uid(), ownerId: manager.user!.id, name: '', status: 'draft',
    dna: emptyDNA(), referenceImages: [], versions: [], favorite: false, tags: [],
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  });

  return (
    <div>
      <PageHead title="Character Studio" subtitle="ONE CHARACTER — MULTIPLE WORLDS — UNLIMITED STORIES"
        action={<button className="btn btn-primary" onClick={() => setEditing(newCharacter())}>{t('+ Create Character')}</button>} />
      <div className="toolbar">
        <SearchBar value={query} onChange={setQuery} placeholder="Search characters…" />
        <Select options={['all', 'draft', 'approved', 'locked', 'archived', 'favorites']} value={filter} onChange={e => setFilter(e.target.value)} />
      </div>
      {list.length === 0 ? (
        <EmptyState title="No characters yet" hint="Create your first character and build its Character DNA." />
      ) : (
        <div className="card-grid">
          {list.map(c => (
            <article key={c.id} className="card">
              <div className="card-media">
                {c.referenceImages[0] ? <img src={c.referenceImages[0]} alt={c.name} /> : <div className="card-placeholder">◈</div>}
                <div className="card-badges">
                  <Badge tone={c.status === 'approved' ? 'ok' : c.status === 'locked' ? 'warn' : ''} localized>{c.status}</Badge>
                  {c.favorite && <Badge tone="gold">★ {t('favorite')}</Badge>}
                </div>
              </div>
              <div className="card-body">
                <h3>{c.name || t('Untitled character')}</h3>
                <p className="muted">{c.dna.description || t('No description yet.')}</p>
                <div className="tag-row">{c.tags.map(t => <Badge key={t}>{t}</Badge>)}</div>
                <div className="card-actions">
                  <button className="btn btn-sm" onClick={() => setEditing({ ...c })}>{t('Edit')}</button>
                  <button className="btn btn-sm" onClick={() => { manager.duplicateCharacter(c.id); refresh(); toast.show('Character duplicated'); }}>{t('Duplicate')}</button>
                  <button className="btn btn-sm" onClick={() => setSheetFor(c)}>{t('Reference Sheet')}</button>
                  <button className="btn btn-sm" onClick={() => { manager.saveCharacter({ ...c, favorite: !c.favorite }); refresh(); }}>{c.favorite ? '★' : '☆'}</button>
                  <ConfirmButton label="Delete" onConfirm={() => { manager.deleteCharacter(c.id); refresh(); toast.show('Character deleted'); }} />
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
      {editing && <CharacterEditor character={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); refresh(); toast.show('Character saved successfully.'); }} />}
      {sheetFor && <ReferenceSheet character={sheetFor} onClose={() => setSheetFor(null)} />}
      <Toast msg={toast.msg} />
    </div>
  );
}

function CharacterEditor({ character, onClose, onSaved }: { character: Character; onClose: () => void; onSaved: () => void }) {
  const { t, locale } = useI18n();
  const [c, setC] = useState<Character>(character);
  const [tagsText, setTagsText] = useState(character.tags.join(', '));
  const toast = useToast();
  const set = (patch: Partial<Character>) => setC({ ...c, ...patch });
  const setDNA = (key: keyof CharacterDNA, v: string) => setC({ ...c, dna: { ...c.dna, [key]: v } });

  const save = () => {
    const name = c.name.trim();
    if (!name) { toast.show('Character name is required.'); return; }
    try {
      manager.saveCharacter({
        ...c,
        name,
        ownerId: manager.user?.id || c.ownerId,
        tags: tagsText.split(',').map(t => t.trim()).filter(Boolean),
      });
      onSaved();
    } catch (e) {
      const error = e as { name?: string; message?: string };
      toast.show(error.message || 'Could not save character. Please try again.');
    }
  };

  return (
    <Modal title={character.name ? t('Edit — {name}', { name: character.name }) : 'Create Character'} onClose={onClose} wide>
      <div className="form-grid">
        <Field label="Name">
          <TextInput value={c.name} onChange={e => set({ name: e.target.value })} placeholder="e.g. Kael — Neon Courier" />
          {!c.name.trim() && <small className="muted small">{t('Required before you can save the character.')}</small>}
        </Field>
        <Field label="Status">
          <Select options={['draft', 'approved', 'locked', 'archived']} value={c.status} onChange={e => set({ status: e.target.value as Character['status'] })} />
        </Field>
        <Field label="Tags (comma separated)"><TextInput value={tagsText} onChange={e => setTagsText(e.target.value)} placeholder="hero, villain, demo" /></Field>
        <Field label="Reference images"><ImageUpload images={c.referenceImages} onChange={imgs => set({ referenceImages: imgs })} /></Field>
      </div>
          <h4 className="section-label">{t('Character DNA')}</h4>
      <div className="form-grid">
        {DNA_FIELDS.map(f => (
          <Field key={f.key} label={f.label}>
            <TextArea value={c.dna[f.key]} onChange={e => setDNA(f.key, e.target.value)} />
          </Field>
        ))}
      </div>
      {c.id && manager.data.characters.some(x => x.id === c.id) && (
        <div className="version-box">
          <h4>{t('Versions')}</h4>
          <div className="row">
            <button className="btn btn-sm" onClick={() => { manager.snapshotVersion(c.id, `v${c.versions.length + 1} — ${new Date().toLocaleString(locale)}`); toast.show('Version snapshot saved'); }}>{t('Snapshot current DNA')}</button>
          </div>
          {c.versions.length === 0 ? <p className="muted">{t('No versions yet.')}</p> : (
            <ul className="version-list">
              {c.versions.map(v => (
                <li key={v.id}><span>{v.label}</span>
                  <button className="btn btn-sm" onClick={() => { manager.restoreVersion(c.id, v.id); setC({ ...manager.data.characters.find(x => x.id === c.id)! }); toast.show('Version restored'); }}>{t('Restore')}</button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <div className="modal-actions">
        <button className="btn" onClick={onClose}>{t('Cancel')}</button>
        <button type="button" className="btn btn-primary" onClick={save}>{t('Save Character')}</button>
      </div>
      <Toast msg={toast.msg} />
    </Modal>
  );
}

function ReferenceSheet({ character, onClose }: { character: Character; onClose: () => void }) {
  const { t } = useI18n();
  const styles = manager.allStyles();
  const [styleId, setStyleId] = useState(manager.data.preferences.defaultStyleId || styles[0]?.id || '');
  const toast = useToast();
  const style = styles.find(s => s.id === styleId);
  const built = PromptEngine.referenceSheet(character, style);
  return (
    <Modal title={t('Character Reference Sheet — {name}', { name: character.name })} onClose={onClose} wide>
      <Field label="Visual style">
        <Select options={styles.map(style => ({ value: style.id, label: style.name, localized: Boolean(style.builtin) }))} value={styleId} onChange={e => setStyleId(e.target.value)} />
      </Field>
      <p className="muted">{t('Generate a turnaround sheet (front / side / back / portrait) with this prompt in any image generator, then upload the result as a reference image.')}</p>
      <pre className="prompt-box">{built.prompt}</pre>
      <p className="muted"><strong>{t('Negative:')}</strong> {built.negativePrompt}</p>
      <div className="modal-actions">
        <button className="btn" onClick={async () => { await copyText(built.prompt); toast.show('Prompt copied'); }}>{t('Copy Prompt')}</button>
        <button className="btn" onClick={() => downloadText(`${character.name}-reference-sheet.txt`, built.prompt + '\n\nNegative: ' + built.negativePrompt)}>{t('Download .txt')}</button>
        <button className="btn btn-primary" onClick={onClose}>{t('Done')}</button>
      </div>
      <Toast msg={toast.msg} />
    </Modal>
  );
}

// ── WORLD STUDIO ─────────────────────────────────────────────────────────────
export function WorldsPage() {
  const { t } = useI18n();
  const [, force] = useState(0);
  const [editing, setEditing] = useState<World | null>(null);
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState('All');
  const toast = useToast();
  const refresh = () => force(x => x + 1);

  let list = manager.data.worlds;
  if (cat !== 'All') list = list.filter(w => w.category === cat);
  if (query) list = list.filter(w => (w.name + w.description + w.tags.join(' ')).toLowerCase().includes(query.toLowerCase()));

  const newWorld = (): World => ({
    id: uid(), ownerId: manager.user!.id, name: '', category: 'Real Cities', description: '',
    keyElements: '', images: [], favorite: false, tags: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  });

  return (
    <div>
      <PageHead title="World Studio" subtitle="Locations, cities and worlds — preserve the soul of real places"
        action={<button className="btn btn-primary" onClick={() => setEditing(newWorld())}>{t('+ Create Location')}</button>} />
      <div className="toolbar">
        <SearchBar value={query} onChange={setQuery} placeholder="Search locations…" />
        <Select options={['All', ...WORLD_CATEGORIES]} value={cat} onChange={e => setCat(e.target.value)} />
      </div>
      {list.length === 0 ? (
        <EmptyState title="No locations yet" hint="Add a real city, a fantasy world or your own location." />
      ) : (
        <div className="card-grid">
          {list.map(w => (
            <article key={w.id} className="card">
              <div className="card-media">
                {w.images[0] ? <img src={w.images[0]} alt={w.name} /> : <div className="card-placeholder">⌂</div>}
                <div className="card-badges"><Badge localized>{w.category}</Badge>{w.favorite && <Badge tone="gold">★</Badge>}</div>
              </div>
              <div className="card-body">
                <h3>{w.name || t('Untitled location')}</h3>
                <p className="muted">{w.description || t('No description.')}</p>
                <div className="card-actions">
                  <button className="btn btn-sm" onClick={() => setEditing({ ...w })}>{t('Edit')}</button>
                  <button className="btn btn-sm" onClick={() => { manager.saveWorld({ ...w, favorite: !w.favorite }); refresh(); }}>{w.favorite ? '★' : '☆'}</button>
                  <ConfirmButton label="Delete" onConfirm={() => { manager.deleteWorld(w.id); refresh(); toast.show('Location deleted'); }} />
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
      {editing && (
        <Modal title={editing.name ? t('Edit — {name}', { name: editing.name }) : 'Create Location'} onClose={() => setEditing(null)} wide>
          <WorldForm world={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); refresh(); }} />
        </Modal>
      )}
      <Toast msg={toast.msg} />
    </div>
  );
}

function WorldForm({ world, onClose, onSaved }: { world: World; onClose: () => void; onSaved: () => void }) {
  const { t } = useI18n();
  const [w, setW] = useState(world);
  const [tagsText, setTagsText] = useState(world.tags.join(', '));
  const toast = useToast();
  const set = (p: Partial<World>) => setW({ ...w, ...p });
  const save = () => {
    if (!w.name.trim()) { toast.show('Give the location a name.'); return; }
    w.tags = tagsText.split(',').map(t => t.trim()).filter(Boolean);
    manager.saveWorld(w); onSaved();
  };
  return (
    <div>
      <div className="form-grid">
        <Field label="Name"><TextInput value={w.name} onChange={e => set({ name: e.target.value })} placeholder="e.g. Warsaw — Old Town" /></Field>
        <Field label="Category"><Select options={WORLD_CATEGORIES} value={w.category} onChange={e => set({ category: e.target.value as World['category'] })} /></Field>
        <Field label="Description"><TextArea value={w.description} onChange={e => set({ description: e.target.value })} /></Field>
        <Field label="Key elements to preserve"><TextArea value={w.keyElements} onChange={e => set({ keyElements: e.target.value })} placeholder="Landmarks, architecture, atmosphere…" /></Field>
        <Field label="Tags"><TextInput value={tagsText} onChange={e => setTagsText(e.target.value)} /></Field>
        <Field label="Location photos"><ImageUpload images={w.images} onChange={imgs => set({ images: imgs })} /></Field>
      </div>
      <div className="modal-actions">
        <button className="btn" onClick={onClose}>{t('Cancel')}</button>
        <button className="btn btn-primary" onClick={save}>{t('Save Location')}</button>
      </div>
      <Toast msg={toast.msg} />
    </div>
  );
}

// ── STYLE LAB ────────────────────────────────────────────────────────────────
export function StylesPage() {
  const { t } = useI18n();
  const [, force] = useState(0);
  const [editing, setEditing] = useState<StylePreset | null>(null);
  const toast = useToast();
  const refresh = () => force(x => x + 1);
  const all = manager.allStyles();

  const newStyle = (): StylePreset => ({
    id: uid(), ownerId: manager.user!.id, name: '', promptSuffix: '', negativeSuffix: '', description: '',
  });

  return (
    <div>
      <PageHead title="Style Lab" subtitle="Changing the render style never changes character identity"
        action={<button className="btn btn-primary" onClick={() => setEditing(newStyle())}>{t('+ Custom Style')}</button>} />
      <div className="card-grid">
        {all.map(s => (
          <article key={s.id} className="card">
            <div className="card-body">
              <h3>{s.builtin ? t(s.name) : s.name} {s.builtin && <Badge localized>built-in</Badge>}</h3>
              <p className="muted">{s.builtin ? t(s.description) : s.description}</p>
              <p className="mono small">{s.promptSuffix}</p>
              <div className="card-actions">
                <button className="btn btn-sm" onClick={() => { manager.setPreferences({ defaultStyleId: s.id }); toast.show(t('Default style: {name}', { name: s.builtin ? t(s.name) : s.name })); }}>{t('Set as default')}</button>
                {!s.builtin && (
                  <>
                    <button className="btn btn-sm" onClick={() => setEditing({ ...s })}>{t('Edit')}</button>
                    <ConfirmButton label="Delete" onConfirm={() => { manager.deleteStyle(s.id); refresh(); }} />
                  </>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
      {editing && (
        <Modal title={editing.name ? t('Edit — {name}', { name: editing.name }) : 'New Style Preset'} onClose={() => setEditing(null)}>
          <StyleForm style={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); refresh(); }} />
        </Modal>
      )}
      <Toast msg={toast.msg} />
    </div>
  );
}

function StyleForm({ style, onClose, onSaved }: { style: StylePreset; onClose: () => void; onSaved: () => void }) {
  const { t } = useI18n();
  const [s, setS] = useState(style);
  const set = (p: Partial<StylePreset>) => setS({ ...s, ...p });
  return (
    <div>
      <Field label="Name"><TextInput value={s.name} onChange={e => set({ name: e.target.value })} /></Field>
      <Field label="Description"><TextInput value={s.description} onChange={e => set({ description: e.target.value })} /></Field>
      <Field label="Prompt suffix"><TextArea value={s.promptSuffix} onChange={e => set({ promptSuffix: e.target.value })} /></Field>
      <Field label="Negative suffix"><TextArea value={s.negativeSuffix} onChange={e => set({ negativeSuffix: e.target.value })} /></Field>
      <div className="modal-actions">
        <button className="btn" onClick={onClose}>{t('Cancel')}</button>
        <button className="btn btn-primary" onClick={() => { if (s.name.trim()) { manager.saveStyle(s); onSaved(); } }}>{t('Save Style')}</button>
      </div>
    </div>
  );
}
