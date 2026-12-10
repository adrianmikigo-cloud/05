import React, { useMemo, useState } from 'react';
import { manager, uid } from '../services/store';
import { PromptEngine, copyText, downloadText } from '../services/prompt';
import { CAMERAS, CAMERA_DISTANCES, WEATHERS, TIMES, LIGHTINGS, CLOTHINGS, ACTIONS, ASPECTS } from '../data/libraries';
import type { FrameSelection, Story, Episode, StoryScene } from '../types';
import { Modal, Field, TextInput, TextArea, Select, Badge, EmptyState, useToast, Toast, ConfirmButton, PageHead } from '../components/ui';

// Shared selection form used by Frame Studio + Scene Builder
export function SelectionForm({ sel, onChange }: { sel: FrameSelection; onChange: (s: FrameSelection) => void }) {
  const set = (p: Partial<FrameSelection>) => onChange({ ...sel, ...p });
  const styles = manager.allStyles();
  const styleOptions = styles.map(s => s.id);
  const styleLabel = (id: string) => styles.find(s => s.id === id)?.name || id;
  return (
    <div className="form-grid">
      <Field label="Character">
        <select className="input" value={sel.characterId || ''} onChange={e => set({ characterId: e.target.value || undefined })}>
          <option value="">— none —</option>
          {manager.data.characters.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </Field>
      <Field label="Location / World">
        <select className="input" value={sel.worldId || ''} onChange={e => set({ worldId: e.target.value || undefined })}>
          <option value="">— none —</option>
          {manager.data.worlds.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
      </Field>
      <Field label="Scenario"><TextInput value={sel.scenario} onChange={e => set({ scenario: e.target.value })} placeholder="e.g. walking through a rainy neon street" /></Field>
      <Field label="Clothing"><Select options={CLOTHINGS} value={sel.clothing} onChange={e => set({ clothing: e.target.value })} /></Field>
      <Field label="Action"><Select options={ACTIONS} value={sel.action} onChange={e => set({ action: e.target.value })} /></Field>
      <Field label="Camera angle"><Select options={CAMERAS} value={sel.camera} onChange={e => set({ camera: e.target.value })} /></Field>
      <Field label="Camera distance"><Select options={CAMERA_DISTANCES} value={sel.cameraDistance} onChange={e => set({ cameraDistance: e.target.value })} /></Field>
      <Field label="Lighting"><Select options={LIGHTINGS} value={sel.lighting} onChange={e => set({ lighting: e.target.value })} /></Field>
      <Field label="Weather"><Select options={WEATHERS} value={sel.weather} onChange={e => set({ weather: e.target.value })} /></Field>
      <Field label="Time of day"><Select options={TIMES} value={sel.timeOfDay} onChange={e => set({ timeOfDay: e.target.value })} /></Field>
      <Field label="Visual style">
        <select className="input" value={sel.styleId || ''} onChange={e => set({ styleId: e.target.value || undefined })}>
          <option value="">— none —</option>
          {styleOptions.map(id => <option key={id} value={id}>{styleLabel(id)}</option>)}
        </select>
      </Field>
      <Field label="Aspect ratio"><Select options={ASPECTS} value={sel.aspectRatio} onChange={e => set({ aspectRatio: e.target.value })} /></Field>
    </div>
  );
}

export const defaultSelection = (): FrameSelection => ({
  scenario: '', clothing: 'Black Coat', action: 'Walking', camera: 'Cinematic Tracking Shot' in CAMERAS ? 'Tracking Shot' : CAMERAS[0],
  cameraDistance: 'Standard', lighting: 'Neon', weather: 'Rain', timeOfDay: 'Night',
  styleId: manager.data.preferences.defaultStyleId, aspectRatio: '16:9', count: 4,
});

// ── FRAME STUDIO ─────────────────────────────────────────────────────────────
export function FramesPage() {
  const [, force] = useState(0);
  const [sel, setSel] = useState<FrameSelection>(defaultSelection);
  const toast = useToast();
  const refresh = () => force(x => x + 1);

  const character = manager.data.characters.find(c => c.id === sel.characterId);
  const world = manager.data.worlds.find(w => w.id === sel.worldId);
  const style = manager.allStyles().find(s => s.id === sel.styleId);
  const built = PromptEngine.build(sel, character, world, style);

  const generate = () => {
    for (let i = 0; i < sel.count; i++) {
      manager.saveFrame({
        id: uid(), ownerId: manager.user!.id, selection: { ...sel }, index: i,
        prompt: built.prompt, negativePrompt: built.negativePrompt, createdAt: new Date().toISOString(),
      });
    }
    refresh();
    toast.show(`Generated ${sel.count} frame prompt${sel.count > 1 ? 's' : ''} — find them in the gallery below and AI Hub.`);
  };

  return (
    <div>
      <PageHead title="Frame Studio" subtitle="Pick the ingredients — the engine writes the prompt" />
      <div className="split">
        <section className="panel">
          <SelectionForm sel={sel} onChange={setSel} />
          <Field label="Frames to generate">
            <Select options={['1', '4', '8', '16']} value={String(sel.count)} onChange={e => setSel({ ...sel, count: Number(e.target.value) })} />
          </Field>
          <div className="modal-actions">
            <button className="btn btn-primary" onClick={generate}>Generate {sel.count} Frame{sel.count > 1 ? 's' : ''}</button>
          </div>
        </section>
        <section className="panel">
          <h3>Prompt preview</h3>
          <pre className="prompt-box">{built.prompt}</pre>
          <p className="muted"><strong>Negative:</strong> {built.negativePrompt}</p>
          <div className="modal-actions">
            <button className="btn" onClick={async () => { await copyText(built.prompt); toast.show('Copied'); }}>Copy</button>
            <button className="btn" onClick={() => downloadText('frame-prompt.txt', built.prompt + '\n\nNegative: ' + built.negativePrompt)}>Download</button>
          </div>
        </section>
      </div>
      <h2 className="section-title">Generated frames ({manager.data.frames.length})</h2>
      {manager.data.frames.length === 0 ? (
        <EmptyState title="No frames yet" hint="Configure a scene and generate frames." />
      ) : (
        <div className="card-grid">
          {[...manager.data.frames].reverse().map(f => (
            <article key={f.id} className="card">
              <div className="card-body">
                <div className="row-between"><Badge>frame #{f.index + 1}</Badge><Badge>{f.selection.aspectRatio}</Badge></div>
                <p className="mono small">{f.prompt}</p>
                <div className="card-actions">
                  <button className="btn btn-sm" onClick={async () => { await copyText(f.prompt); toast.show('Copied'); }}>Copy</button>
                  <ConfirmButton label="Delete" onConfirm={() => { manager.deleteFrame(f.id); refresh(); }} />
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

// ── SCENE BUILDER ────────────────────────────────────────────────────────────
export function ScenePage() {
  const [, force] = useState(0);
  const [sel, setSel] = useState<FrameSelection>(defaultSelection);
  const [presetName, setPresetName] = useState('');
  const toast = useToast();
  const refresh = () => force(x => x + 1);

  const character = manager.data.characters.find(c => c.id === sel.characterId);
  const world = manager.data.worlds.find(w => w.id === sel.worldId);
  const style = manager.allStyles().find(s => s.id === sel.styleId);
  const built = PromptEngine.build(sel, character, world, style);

  const savePreset = () => {
    if (!presetName.trim()) { toast.show('Name the preset first.'); return; }
    manager.saveScenePreset({ id: uid(), ownerId: manager.user!.id, name: presetName, selection: { ...sel }, createdAt: new Date().toISOString() });
    setPresetName(''); refresh(); toast.show('Scene preset saved');
  };

  return (
    <div>
      <PageHead title="Scene Builder" subtitle="Build scenes from libraries — no long prompts needed" />
      <div className="split">
        <section className="panel">
          <SelectionForm sel={sel} onChange={setSel} />
          <div className="row">
            <TextInput value={presetName} onChange={e => setPresetName(e.target.value)} placeholder="Preset name…" />
            <button className="btn btn-primary" onClick={savePreset}>Save as preset</button>
          </div>
        </section>
        <section className="panel">
          <h3>Assembled prompt</h3>
          <pre className="prompt-box">{built.prompt}</pre>
          <p className="muted"><strong>Negative:</strong> {built.negativePrompt}</p>
          <div className="modal-actions">
            <button className="btn" onClick={async () => { await copyText(built.prompt); toast.show('Copied'); }}>Copy prompt</button>
            <button className="btn" onClick={() => downloadText('scene-prompt.txt', built.prompt + '\n\nNegative: ' + built.negativePrompt)}>Export .txt</button>
          </div>
        </section>
      </div>
      <h2 className="section-title">Saved presets ({manager.data.scenePresets.length})</h2>
      {manager.data.scenePresets.length === 0 ? (
        <EmptyState title="No presets yet" hint="Save a scene configuration to reuse it later." />
      ) : (
        <div className="card-grid">
          {manager.data.scenePresets.map(p => (
            <article key={p.id} className="card">
              <div className="card-body">
                <h3>{p.name}</h3>
                <p className="muted">{p.selection.scenario || '—'} · {p.selection.camera} · {p.selection.lighting}</p>
                <div className="card-actions">
                  <button className="btn btn-sm" onClick={() => { setSel({ ...p.selection }); toast.show('Preset loaded'); }}>Load</button>
                  <ConfirmButton label="Delete" onConfirm={() => { manager.deleteScenePreset(p.id); refresh(); }} />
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

// ── STORY STUDIO ─────────────────────────────────────────────────────────────
export function StoriesPage() {
  const [, force] = useState(0);
  const [editing, setEditing] = useState<Story | null>(null);
  const toast = useToast();
  const refresh = () => force(x => x + 1);

  const newStory = (): Story => ({
    id: uid(), ownerId: manager.user!.id, title: '', logline: '', genre: 'Sci-Fi', episodes: [],
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  });

  return (
    <div>
      <PageHead title="Story Studio" subtitle="Stories, episodes, scenes and dialogue"
        action={<button className="btn btn-primary" onClick={() => setEditing(newStory())}>+ New Story</button>} />
      {manager.data.stories.length === 0 ? (
        <EmptyState title="No stories yet" hint="Create a story and break it into episodes and scenes." />
      ) : (
        <div className="card-grid">
          {manager.data.stories.map(s => (
            <article key={s.id} className="card">
              <div className="card-body">
                <h3>{s.title || 'Untitled story'}</h3>
                <p className="muted">{s.logline}</p>
                <div className="tag-row"><Badge>{s.genre}</Badge><Badge>{s.episodes.length} episodes</Badge><Badge>{s.episodes.reduce((n, e) => n + e.scenes.length, 0)} scenes</Badge></div>
                <div className="card-actions">
                  <button className="btn btn-sm" onClick={() => setEditing({ ...s })}>Open</button>
                  <ConfirmButton label="Delete" onConfirm={() => { manager.deleteStory(s.id); refresh(); toast.show('Story deleted'); }} />
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
      {editing && <StoryEditor story={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); refresh(); }} />}
      <Toast msg={toast.msg} />
    </div>
  );
}

function StoryEditor({ story, onClose, onSaved }: { story: Story; onClose: () => void; onSaved: () => void }) {
  const [s, setS] = useState<Story>(story);
  const toast = useToast();
  const set = (p: Partial<Story>) => setS({ ...s, ...p });

  const addEpisode = () => set({ episodes: [...s.episodes, { id: uid(), title: `Episode ${s.episodes.length + 1}`, scenes: [] }] });
  const updateEpisode = (id: string, p: Partial<Episode>) => set({ episodes: s.episodes.map(e => e.id === id ? { ...e, ...p } : e) });
  const removeEpisode = (id: string) => set({ episodes: s.episodes.filter(e => e.id !== id) });
  const addScene = (epId: string) => updateEpisode(epId, { scenes: [...s.episodes.find(e => e.id === epId)!.scenes, { id: uid(), title: '', description: '', dialogue: '' }] });
  const updateScene = (epId: string, scId: string, p: Partial<StoryScene>) => {
    const ep = s.episodes.find(e => e.id === epId)!;
    updateEpisode(epId, { scenes: ep.scenes.map(sc => sc.id === scId ? { ...sc, ...p } : sc) });
  };
  const removeScene = (epId: string, scId: string) => {
    const ep = s.episodes.find(e => e.id === epId)!;
    updateEpisode(epId, { scenes: ep.scenes.filter(sc => sc.id !== scId) });
  };

  const exportStoryboard = () => {
    const lines: string[] = [`# ${s.title}`, s.logline, ''];
    s.episodes.forEach(ep => {
      lines.push(`## ${ep.title}`);
      ep.scenes.forEach(sc => {
        lines.push(`### ${sc.title}`);
        lines.push(sc.description);
        if (sc.dialogue) lines.push(`> ${sc.dialogue}`);
        lines.push('');
      });
    });
    downloadText(`${s.title || 'story'}-storyboard.md`, lines.join('\n'));
    toast.show('Storyboard exported');
  };

  return (
    <Modal title={s.title ? `Story — ${s.title}` : 'New Story'} onClose={onClose} wide>
      <div className="form-grid">
        <Field label="Title"><TextInput value={s.title} onChange={e => set({ title: e.target.value })} /></Field>
        <Field label="Genre"><TextInput value={s.genre} onChange={e => set({ genre: e.target.value })} /></Field>
        <Field label="Logline"><TextArea value={s.logline} onChange={e => set({ logline: e.target.value })} /></Field>
      </div>
      <div className="row-between">
        <h4>Episodes & scenes</h4>
        <button className="btn btn-sm" onClick={addEpisode}>+ Episode</button>
      </div>
      {s.episodes.map(ep => (
        <div key={ep.id} className="episode-box">
          <div className="row">
            <TextInput value={ep.title} onChange={e => updateEpisode(ep.id, { title: e.target.value })} />
            <button className="btn btn-sm" onClick={() => addScene(ep.id)}>+ Scene</button>
            <button className="btn btn-sm btn-danger" onClick={() => removeEpisode(ep.id)}>Remove</button>
          </div>
          {ep.scenes.map(sc => (
            <div key={sc.id} className="scene-box">
              <TextInput value={sc.title} onChange={e => updateScene(ep.id, sc.id, { title: e.target.value })} placeholder="Scene title" />
              <TextArea value={sc.description} onChange={e => updateScene(ep.id, sc.id, { description: e.target.value })} placeholder="Scene description…" />
              <TextArea value={sc.dialogue} onChange={e => updateScene(ep.id, sc.id, { dialogue: e.target.value })} placeholder="Dialogue…" />
              <button className="btn btn-sm btn-danger" onClick={() => removeScene(ep.id, sc.id)}>Remove scene</button>
            </div>
          ))}
        </div>
      ))}
      <div className="modal-actions">
        <button className="btn" onClick={exportStoryboard}>Export storyboard</button>
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" onClick={() => { if (s.title.trim()) { manager.saveStory(s); onSaved(); } else toast.show('Give the story a title.'); }}>Save Story</button>
      </div>
      <Toast msg={toast.msg} />
    </Modal>
  );
}

// ── PROJECTS ─────────────────────────────────────────────────────────────────
export function ProjectsPage() {
  const [, force] = useState(0);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const toast = useToast();
  const refresh = () => force(x => x + 1);

  const create = () => {
    if (!name.trim()) { toast.show('Name the project.'); return; }
    manager.saveProject({ id: uid(), ownerId: manager.user!.id, name, description: desc, characterIds: [], worldIds: [], storyIds: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    setName(''); setDesc(''); refresh(); toast.show('Project created');
  };

  return (
    <div>
      <PageHead title="Projects" subtitle="Group characters, worlds and stories into productions" />
      <div className="panel">
        <div className="row">
          <TextInput value={name} onChange={e => setName(e.target.value)} placeholder="Project name…" />
          <TextInput value={desc} onChange={e => setDesc(e.target.value)} placeholder="Description…" />
          <button className="btn btn-primary" onClick={create}>Create</button>
        </div>
      </div>
      {manager.data.projects.length === 0 ? (
        <EmptyState title="No projects yet" hint="Create your first production project." />
      ) : (
        <div className="card-grid">
          {manager.data.projects.map(p => (
            <article key={p.id} className="card">
              <div className="card-body">
                <h3>{p.name}</h3>
                <p className="muted">{p.description || '—'}</p>
                <div className="tag-row">
                  <Badge>{p.characterIds.length} characters</Badge>
                  <Badge>{p.worldIds.length} worlds</Badge>
                  <Badge>{p.storyIds.length} stories</Badge>
                </div>
                <div className="card-actions">
                  <ConfirmButton label="Delete" onConfirm={() => { manager.deleteProject(p.id); refresh(); }} />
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
