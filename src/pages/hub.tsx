import React, { useMemo, useState } from 'react';
import { manager, uid } from '../services/store';
import { PromptEngine, AI_ADAPTERS, copyText, downloadText } from '../services/prompt';
import { THEMES, LAYOUTS } from '../data/libraries';
import type { Page, FrameSelection, GalleryItem } from '../types';
import { Modal, Field, TextInput, TextArea, Select, Badge, EmptyState, useToast, Toast, SearchBar, ConfirmButton, PageHead, LanguageSwitcher } from '../components/ui';
import { defaultSelection, SelectionForm } from './create';
import { useI18n } from '../i18n';

// ── DASHBOARD ────────────────────────────────────────────────────────────────
export function DashboardPage({ go }: { go: (p: Page) => void }) {
  const { t, locale } = useI18n();
  const d = manager.data;
  const stats = [
    { label: 'Characters', value: d.characters.length, page: 'characters' as Page, icon: '◈' },
    { label: 'Worlds', value: d.worlds.length, page: 'worlds' as Page, icon: '⌂' },
    { label: 'Frames', value: d.frames.length, page: 'frames' as Page, icon: '▣' },
    { label: 'Stories', value: d.stories.length, page: 'stories' as Page, icon: '✎' },
    { label: 'Prompts', value: d.prompts.length, page: 'aihub' as Page, icon: '⌘' },
    { label: 'Projects', value: d.projects.length, page: 'projects' as Page, icon: '▤' },
  ];
  return (
    <div>
      <PageHead title={t('Welcome back, {name}', { name: manager.user?.name || 'creator' })} subtitle="ONE CHARACTER — MULTIPLE WORLDS — UNLIMITED STORIES" />
      <div className="stat-grid">
        {stats.map(s => (
          <button key={s.label} className="stat-card" onClick={() => go(s.page)}>
            <span className="stat-icon">{s.icon}</span>
            <span className="stat-value">{s.value}</span>
            <span className="stat-label">{t(s.label)}</span>
          </button>
        ))}
      </div>
      <div className="split">
        <section className="panel">
          <h3>{t('Quick start')}</h3>
          <div className="quick-list">
            <button className="btn" onClick={() => go('characters')}>{t('Create a character')}</button>
            <button className="btn" onClick={() => go('worlds')}>{t('Add a location')}</button>
            <button className="btn" onClick={() => go('scene')}>{t('Build a scene')}</button>
            <button className="btn" onClick={() => go('frames')}>{t('Generate frames')}</button>
            <button className="btn" onClick={() => go('aihub')}>{t('Open AI Hub')}</button>
          </div>
        </section>
        <section className="panel">
          <h3>{t('Recent activity')}</h3>
          {d.frames.length === 0 && d.stories.length === 0 ? (
            <p className="muted">{t('Nothing yet — your generated frames and stories will appear here.')}</p>
          ) : (
            <ul className="activity-list">
              {[...d.frames].slice(-5).reverse().map(f => <li key={f.id}><Badge localized>frame</Badge> {f.selection.scenario || t('Untitled scene')} <span className="muted">{new Date(f.createdAt).toLocaleDateString(locale)}</span></li>)}
              {d.stories.map(s => <li key={s.id}><Badge localized>story</Badge> {s.title} <span className="muted">{new Date(s.updatedAt).toLocaleDateString(locale)}</span></li>)}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

// ── AI HUB ───────────────────────────────────────────────────────────────────
export function AIHubPage() {
  const { t, locale } = useI18n();
  const [, force] = useState(0);
  const [sel, setSel] = useState<FrameSelection>(defaultSelection);
  const [provider, setProvider] = useState(manager.data.preferences.defaultProvider || 'google-flow');
  const [title, setTitle] = useState('');
  const toast = useToast();
  const refresh = () => force(x => x + 1);

  const character = manager.data.characters.find(c => c.id === sel.characterId);
  const world = manager.data.worlds.find(w => w.id === sel.worldId);
  const style = manager.allStyles().find(s => s.id === sel.styleId);
  const built = PromptEngine.build(sel, character, world, style);
  const adapter = AI_ADAPTERS.find(a => a.id === provider) || AI_ADAPTERS[0];
  const formatted = adapter.format(built, sel);

  const saveToHistory = () => {
    manager.savePrompt({ id: uid(), ownerId: manager.user!.id, provider, title: title || `${adapter.name} — ${sel.scenario || 'untitled'}`, prompt: formatted, negativePrompt: built.negativePrompt, createdAt: new Date().toISOString() });
    setTitle(''); refresh(); toast.show('Saved to prompt history');
  };

  const exportPackage = () => {
    const lines = [
      `# MY AI UNIVERSE — ${t('Prompt Package')}`,
      t('Provider: {name}', { name: adapter.name }),
      t('Generated: {date}', { date: new Date().toLocaleString(locale) }),
      '',
      `## ${t('Formatted prompt')}`,
      formatted,
      '',
      `## ${t('Reference images')}`,
      ...(character?.referenceImages.length ? character.referenceImages.map((_, i) => `- ${t('Character reference {number} (upload in {name})', { number: i + 1, name: adapter.name })}`) : [`- ${t('No reference images attached')}`]),
      ...(world?.images.length ? world.images.map((_, i) => `- ${t('Location reference {number} (upload in {name})', { number: i + 1, name: adapter.name })}`) : []),
      '',
      `## ${t('Notes')}`,
      t(adapter.tips),
    ];
    downloadText('prompt-package.md', lines.join('\n'));
    toast.show('Prompt package exported');
  };

  return (
    <div>
      <PageHead title="AI Hub" subtitle="Prepare prompts for external generators — export packages, never bypass their limits" />
      <div className="split">
        <section className="panel">
          <SelectionForm sel={sel} onChange={setSel} />
          <Field label="Target generator">
            <Select options={AI_ADAPTERS.map(a => a.id)} value={provider} onChange={e => { setProvider(e.target.value); manager.setPreferences({ defaultProvider: e.target.value }); }} />
          </Field>
          <p className="muted">{t(adapter.tips)}</p>
          <div className="modal-actions">
            <button className="btn" onClick={async () => { await copyText(formatted); toast.show('Copied'); }}>{t('Copy Prompt')}</button>
            <button className="btn" onClick={() => downloadText('prompt.txt', formatted)}>{t('Export .txt')}</button>
            <button className="btn" onClick={exportPackage}>{t('Export Package')}</button>
            <a className="btn" href={adapter.url} target="_blank" rel="noreferrer">{t('Open {name} ↗', { name: adapter.name })}</a>
          </div>
        </section>
        <section className="panel">
          <h3>{t('{name} prompt', { name: adapter.name })}</h3>
          <pre className="prompt-box">{formatted}</pre>
          <div className="row">
            <TextInput value={title} onChange={e => setTitle(e.target.value)} placeholder="History title…" />
            <button className="btn btn-primary" onClick={saveToHistory}>{t('Save to history')}</button>
          </div>
        </section>
      </div>
      <h2 className="section-title">{t('Prompt history ({count})', { count: manager.data.prompts.length })}</h2>
      {manager.data.prompts.length === 0 ? (
        <EmptyState title="No prompts saved yet" hint="Save a formatted prompt to reuse it later." />
      ) : (
        <div className="card-grid">
          {[...manager.data.prompts].reverse().map(p => (
            <article key={p.id} className="card">
              <div className="card-body">
                <h3>{p.title}</h3>
                <div className="tag-row"><Badge localized>{p.provider}</Badge><Badge>{new Date(p.createdAt).toLocaleDateString(locale)}</Badge></div>
                <p className="mono small">{p.prompt.slice(0, 220)}…</p>
                <div className="card-actions">
                  <button className="btn btn-sm" onClick={async () => { await copyText(p.prompt); toast.show('Copied'); }}>{t('Copy')}</button>
                  <ConfirmButton label="Delete" onConfirm={() => { manager.deletePrompt(p.id); refresh(); }} />
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
      <Toast msg={toast.msg} />
    </div>
  );
}

// ── GALLERY (My Universe) ────────────────────────────────────────────────────
const GALLERY_KINDS = ['All', 'Characters', 'Character References', 'Locations', 'Worlds', 'Generated Images', 'Frames', 'Storyboards', 'Videos', 'Prompts', 'Projects', 'Favorites'] as const;

export function GalleryPage() {
  const { t, locale } = useI18n();
  const [, force] = useState(0);
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<string>('All');
  const [sort, setSort] = useState('newest');
  const [adding, setAdding] = useState(false);
  const toast = useToast();
  const refresh = () => force(x => x + 1);

  // Gallery is a unified view over the user's own collections.
  const items: GalleryItem[] = useMemo(() => {
    const d = manager.data;
    const out: GalleryItem[] = [...d.gallery];
    d.characters.forEach(c => out.push({ id: 'g-' + c.id, ownerId: c.ownerId, kind: 'Characters', title: c.name, image: c.referenceImages[0], refId: c.id, tags: c.tags, favorite: c.favorite, archived: c.status === 'archived', createdAt: c.createdAt }));
    d.characters.forEach(c => c.referenceImages.forEach((img, i) => out.push({ id: `g-ref-${c.id}-${i}`, ownerId: c.ownerId, kind: 'Character References', title: `${c.name} — ref ${i + 1}`, image: img, refId: c.id, tags: c.tags, favorite: false, archived: false, createdAt: c.createdAt })));
    d.worlds.forEach(w => out.push({ id: 'g-' + w.id, ownerId: w.ownerId, kind: 'Locations', title: w.name, image: w.images[0], refId: w.id, tags: w.tags, favorite: w.favorite, archived: false, createdAt: w.createdAt }));
    d.frames.forEach(f => out.push({ id: 'g-' + f.id, ownerId: f.ownerId, kind: 'Frames', title: f.selection.scenario || 'Frame', refId: f.id, tags: [f.selection.camera], favorite: false, archived: false, createdAt: f.createdAt }));
    d.stories.forEach(s => out.push({ id: 'g-' + s.id, ownerId: s.ownerId, kind: 'Storyboards', title: s.title, refId: s.id, tags: [s.genre], favorite: false, archived: false, createdAt: s.createdAt }));
    d.prompts.forEach(p => out.push({ id: 'g-' + p.id, ownerId: p.ownerId, kind: 'Prompts', title: p.title, refId: p.id, tags: [p.provider], favorite: false, archived: false, createdAt: p.createdAt }));
    d.projects.forEach(p => out.push({ id: 'g-' + p.id, ownerId: p.ownerId, kind: 'Projects', title: p.name, refId: p.id, tags: [], favorite: false, archived: false, createdAt: p.createdAt }));
    return out;
  }, [manager.data]);

  const filtered = useMemo(() => {
    let l = items;
    if (kind === 'Favorites') l = l.filter(i => i.favorite);
    else if (kind !== 'All') l = l.filter(i => i.kind === kind);
    if (query) l = l.filter(i => (i.title + i.tags.join(' ')).toLowerCase().includes(query.toLowerCase()));
    l = [...l].sort((a, b) => sort === 'newest' ? b.createdAt.localeCompare(a.createdAt) : sort === 'oldest' ? a.createdAt.localeCompare(b.createdAt) : a.title.localeCompare(b.title));
    return l;
  }, [items, kind, query, sort]);

  return (
    <div>
      <PageHead title="My Universe — Gallery" subtitle="Everything you created, in one library"
        action={<button className="btn btn-primary" onClick={() => setAdding(true)}>{t('+ Add item')}</button>} />
      <div className="toolbar">
        <SearchBar value={query} onChange={setQuery} placeholder="Search gallery…" />
        <Select options={[...GALLERY_KINDS]} value={kind} onChange={e => setKind(e.target.value)} />
        <Select options={['newest', 'oldest', 'title']} value={sort} onChange={e => setSort(e.target.value)} />
      </div>
      {filtered.length === 0 ? (
        <EmptyState title="Nothing here yet" hint="Create characters, worlds, frames or add items manually." />
      ) : (
        <div className="card-grid">
          {filtered.map(i => (
            <article key={i.id} className="card">
              <div className="card-media">
                {i.image ? <img src={i.image} alt={i.title} /> : <div className="card-placeholder">{i.kind === 'Prompts' ? '⌘' : i.kind === 'Storyboards' ? '✎' : '✦'}</div>}
                <div className="card-badges"><Badge localized>{i.kind}</Badge>{i.favorite && <Badge tone="gold">★</Badge>}{i.archived && <Badge localized>archived</Badge>}</div>
              </div>
              <div className="card-body">
                <h3>{i.title}</h3>
                <div className="tag-row">{i.tags.map(t => <Badge key={t}>{t}</Badge>)}</div>
                <p className="muted small">{new Date(i.createdAt).toLocaleDateString(locale)}</p>
              </div>
            </article>
          ))}
        </div>
      )}
      {adding && <GalleryAdd onClose={() => setAdding(false)} onSaved={() => { setAdding(false); refresh(); }} />}
      <Toast msg={toast.msg} />
    </div>
  );
}

function GalleryAdd({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const { t } = useI18n();
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<GalleryItem['kind']>('Generated Images');
  const [tagsText, setTagsText] = useState('');
  const toast = useToast();
  return (
    <Modal title="Add gallery item" onClose={onClose}>
      <Field label="Title"><TextInput value={title} onChange={e => setTitle(e.target.value)} /></Field>
      <Field label="Kind">
        <Select options={['Characters', 'Character References', 'Locations', 'Worlds', 'Generated Images', 'Frames', 'Storyboards', 'Videos', 'Prompts', 'Projects']} value={kind} onChange={e => setKind(e.target.value as GalleryItem['kind'])} />
      </Field>
      <Field label="Tags (comma separated)"><TextInput value={tagsText} onChange={e => setTagsText(e.target.value)} /></Field>
      <div className="modal-actions">
        <button className="btn" onClick={onClose}>{t('Cancel')}</button>
        <button className="btn btn-primary" onClick={() => {
          if (!title.trim()) { toast.show('Title required'); return; }
          manager.saveGalleryItem({ id: uid(), ownerId: manager.user!.id, kind, title, tags: tagsText.split(',').map(t => t.trim()).filter(Boolean), favorite: false, archived: false, createdAt: new Date().toISOString() });
          onSaved();
        }}>{t('Add')}</button>
      </div>
      <Toast msg={toast.msg} />
    </Modal>
  );
}

// ── SETTINGS ─────────────────────────────────────────────────────────────────
export function SettingsPage() {
  const { t } = useI18n();
  const toast = useToast();
  const prefs = manager.data.preferences;
  const [name, setName] = useState(manager.user?.name || '');
  const [oldPw, setOldPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [importText, setImportText] = useState('');

  const exportData = () => downloadText('my-ai-universe-export.json', manager.exportJSON());
  const doImport = () => {
    try { manager.importJSON(importText); toast.show('Data imported'); setImportText(''); }
    catch { toast.show('Invalid JSON — import failed'); }
  };

  return (
    <div>
      <PageHead title="Settings" subtitle="Profile, appearance and your data" />
      <div className="split">
        <section className="panel">
          <h3>{t('Profile')}</h3>
          <p className="muted">{t('Account: {email} · ID: {id}', { email: manager.user?.email || '', id: manager.user?.id || '' })}</p>
          <Field label="Display name"><TextInput value={name} onChange={e => setName(e.target.value)} /></Field>
          <button className="btn" onClick={() => { manager.updateProfile({ name }); toast.show('Profile updated'); }}>{t('Save profile')}</button>
          <h3 className="mt">{t('Change password')}</h3>
          <Field label="Current password"><TextInput type="password" value={oldPw} onChange={e => setOldPw(e.target.value)} /></Field>
          <Field label="New password"><TextInput type="password" value={newPw} onChange={e => setNewPw(e.target.value)} /></Field>
          <button className="btn" onClick={() => {
            try { manager.changePassword(oldPw, newPw); setOldPw(''); setNewPw(''); toast.show('Password changed'); }
            catch (e: any) { toast.show(e.message); }
          }}>{t('Change password')}</button>
          <p className="muted small mt">{t('Demo mode: passwords are hashed locally. Production uses Supabase Auth.')}</p>
        </section>
        <section className="panel">
          <h3>{t('Appearance — 8 themes × 8 layouts')}</h3>
          <Field label="Color theme">
            <Select options={THEMES.map(theme => ({ value: theme.id, label: theme.name, localized: true }))} value={prefs.theme} onChange={e => manager.setPreferences({ theme: e.target.value })} />
          </Field>
          <div className="theme-swatches">
            {THEMES.map(theme => (
              <button key={theme.id} className={`swatch ${prefs.theme === theme.id ? 'active' : ''}`} style={{ background: theme.swatch }} title={t(theme.name)} aria-label={t(theme.name)} onClick={() => manager.setPreferences({ theme: theme.id })} />
            ))}
          </div>
          <Field label="Layout">
            <Select options={LAYOUTS.map(layout => ({ value: layout.id, label: layout.name, localized: true }))} value={prefs.layout} onChange={e => manager.setPreferences({ layout: e.target.value })} />
          </Field>
          <p className="muted">{t(LAYOUTS.find(l => l.id === prefs.layout)?.description || '')}</p>
          <h3 className="mt">{t('Your data')}</h3>
          <p className="muted">{t('Data adapter:')} <strong>{t(manager.adapter.name)}</strong> {manager.adapter.productionReady ? t('(production)') : t('(demo — browser storage, per-user isolated)')}</p>
          <div className="modal-actions">
            <button className="btn" onClick={exportData}>{t('Export my data (JSON)')}</button>
            <button className="btn btn-danger" onClick={() => { if (confirm(t('Log out?'))) manager.logout(); }}>{t('Log out')}</button>
          </div>
          <Field label="Import data (paste exported JSON)"><TextArea value={importText} onChange={e => setImportText(e.target.value)} rows={4} /></Field>
          <button className="btn" onClick={doImport}>{t('Import')}</button>
        </section>
      </div>
      <Toast msg={toast.msg} />
    </div>
  );
}

// ── AUTH ─────────────────────────────────────────────────────────────────────
export function AuthPage() {
  const { t } = useI18n();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const submit = () => {
    setError('');
    try {
      if (mode === 'register') {
        if (!name.trim() || !email.includes('@') || password.length < 6) throw new Error('Name, valid email and a password of at least 6 characters are required.');
        manager.register(email, name, password);
      } else {
        manager.login(email, password);
      }
    } catch (e: any) { setError(t(e.message)); }
  };

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div className="auth-top">
          <div className="logo">✦ MY AI UNIVERSE</div>
          <LanguageSwitcher />
        </div>
        <p className="muted">{t('Personal AI Character, World & Cinematic Creation Studio')}</p>
        <div className="auth-tabs">
          <button className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>{t('Login')}</button>
          <button className={mode === 'register' ? 'active' : ''} onClick={() => setMode('register')}>{t('Register')}</button>
        </div>
        {mode === 'register' && <Field label="Display name"><TextInput value={name} onChange={e => setName(e.target.value)} placeholder="Your name" /></Field>}
        <Field label="Email"><TextInput type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" /></Field>
        <Field label="Password"><TextInput type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" onKeyDown={e => e.key === 'Enter' && submit()} /></Field>
        {error && <p className="error">{error}</p>}
        <button className="btn btn-primary btn-block" onClick={submit}>{t(mode === 'login' ? 'Log in' : 'Create account')}</button>
        <p className="muted small mt">{t('Demo mode: accounts are stored in this browser only, fully isolated per user. Production mode uses Supabase Auth + RLS (see README).')}</p>
      </div>
    </div>
  );
}
