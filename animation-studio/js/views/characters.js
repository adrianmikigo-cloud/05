// Character Studio — identity, visual bible, consistency profile, reference
// library, relationships and every appearance in the project.

import { icon } from '../icons.js';
import { esc, raw, toast, openModal, formValues, copyText } from '../ui.js';
import { VOICE_PRESETS, ACCENTS, PITCHES, SPEEDS } from '../generators.js';
import { characterAppearances } from '../model.js';
import { mutate, deleteCharacter, referenceReport } from '../state.js';
import { uid } from '../model.js';
import { pageHead, card, btn, empty, confirmDelete, field, hydrateThumbs, dropzone, wireDropzones, openAssetPicker } from './_shared.js';
import { routeTo } from '../app.js';
import { parseList } from '../utils.js';

export default {
  async render(root, { project: p, params }) {
    const selected = params.character ? p.characters.find((c) => c.id === params.character) : p.characters[0];

    root.innerHTML = `
      ${pageHead({
        title: 'Character Studio',
        sub: `${p.characters.length} characters · ${p.characters.filter((c) => c.designApproved).length} approved · ${p.characters.filter((c) => c.designLocked).length} locked`,
        actions: btn('New character', { action: 'new', iconName: 'plus', variant: 'primary' }),
      })}

      <div class="char-layout">
        <aside class="cast">
          ${p.characters.length ? p.characters.map((c) => {
            const appearances = characterAppearances(p, c.id);
            return `
              <button class="cast__item ${selected?.id === c.id ? 'is-active' : ''}" data-character="${esc(c.id)}">
                <span class="cast__art" data-thumb="${esc(c.primaryReferenceId ?? '')}">
                  ${!c.primaryReferenceId ? `<span class="cast__initial">${esc(c.name.slice(0, 1))}</span>` : ''}
                </span>
                <span class="cast__body">
                  <b>${esc(c.name)}</b>
                  <span>${esc(c.species || c.role)}</span>
                </span>
                <span class="cast__flags">
                  ${c.designApproved ? `<span class="dot dot--green" title="Design approved"></span>` : `<span class="dot dot--yellow" title="Design pending"></span>`}
                  ${c.designLocked ? icon('shield', 12) : ''}
                </span>
                <span class="cast__count">${appearances.length}</span>
              </button>`;
          }).join('') : empty('No characters', 'Every production starts with a cast.', btn('Create character', { action: 'new', variant: 'primary', size: 'sm' }))}
        </aside>

        <div class="char-detail">
          ${selected ? renderCharacter(p, selected) : ''}
        </div>
      </div>`;

    hydrateThumbs(root);
    if (selected) wireDropzones(root);

    root.addEventListener('click', async (event) => {
      const item = event.target.closest('[data-character]');
      if (item && !event.target.closest('[data-action]')) { routeTo('characters', { character: item.dataset.character }); return; }
      const actionEl = event.target.closest('[data-action]');
      if (!actionEl) return;
      const action = actionEl.dataset.action;

      if (action === 'new') { openCharacterForm(null); return; }
      if (!selected) return;

      if (action === 'edit') openCharacterForm(selected);
      if (action === 'save-inline') saveInlineFields(root, selected);
      if (action === 'delete') {
        confirmDelete({
          title: `Delete ${selected.name}?`,
          message: `${selected.name} will be removed from every scene, shot and dialogue line.`,
          detail: referenceReport('character', selected.id).join(' ') || 'No references found.',
          onConfirm: () => { deleteCharacter(selected.id); toast('Character deleted', 'success'); routeTo('characters'); },
        });
      }
      if (action === 'toggle-approved') {
        mutate((proj) => {
          const c = proj.characters.find((x) => x.id === selected.id);
          if (!c) return false;
          c.designApproved = !c.designApproved;
          return true;
        });
        toast(selected.designApproved ? 'Design approved' : 'Approval withdrawn', 'success');
      }
      if (action === 'toggle-locked') {
        mutate((proj) => {
          const c = proj.characters.find((x) => x.id === selected.id);
          if (!c) return false;
          c.designLocked = !c.designLocked;
          return true;
        });
        toast(selected.designLocked ? 'Design locked for production' : 'Design unlocked', 'success');
      }
      if (action === 'copy-profile') {
        copyText(selected.consistencyProfile || buildConsistencySentence(selected), 'Consistency sentence copied');
      }
      if (action === 'build-profile') {
        mutate((proj) => {
          const c = proj.characters.find((x) => x.id === selected.id);
          if (!c) return false;
          c.consistencyProfile = buildConsistencySentence(c);
          return true;
        });
        toast('Consistency sentence rebuilt from the visual bible', 'success');
      }
      if (action === 'set-primary') {
        openAssetPicker({
          title: `Primary reference for ${selected.name}`,
          onPick: (assetId) => {
            mutate((proj) => {
              const c = proj.characters.find((x) => x.id === selected.id);
              if (!c) return false;
              c.primaryReferenceId = assetId;
              if (!c.references.includes(assetId)) c.references.push(assetId);
              return true;
            });
            toast('Primary reference set', 'success');
          },
        });
      }
      if (action === 'add-reference') {
        openAssetPicker({
          title: `Add reference for ${selected.name}`,
          onPick: (assetId) => {
            mutate((proj) => {
              const c = proj.characters.find((x) => x.id === selected.id);
              if (!c || c.references.includes(assetId)) return false;
              c.references.push(assetId);
              if (!c.primaryReferenceId) c.primaryReferenceId = assetId;
              return true;
            });
          },
        });
      }
      if (action === 'remove-reference') {
        const assetId = actionEl.dataset.asset;
        mutate((proj) => {
          const c = proj.characters.find((x) => x.id === selected.id);
          if (!c) return false;
          c.references = c.references.filter((id) => id !== assetId);
          if (c.primaryReferenceId === assetId) c.primaryReferenceId = c.references[0] ?? null;
          return true;
        });
        toast('Reference removed', 'success', 1500);
      }
      if (action === 'add-relationship') openRelationshipDialog(p, selected);
      if (action === 'remove-relationship') {
        const index = Number(actionEl.dataset.index);
        mutate((proj) => {
          const c = proj.characters.find((x) => x.id === selected.id);
          if (!c) return false;
          c.relationships.splice(index, 1);
          return true;
        });
      }
      if (action === 'open-appearance') routeTo('scene-manager', { scene: actionEl.dataset.scene });
    });

    root.addEventListener('change', (event) => {
      const preset = event.target.closest('[data-voice-preset]');
      if (!preset || !selected) return;
      const voice = VOICE_PRESETS.find((v) => v.id === preset.value);
      if (!voice) return;
      mutate((proj) => {
        const c = proj.characters.find((x) => x.id === selected.id);
        if (!c) return false;
        c.voice = { ...c.voice, pitch: voice.pitch, tone: voice.tone, accent: voice.accent, speed: voice.speed, emotion: voice.emotion };
        return true;
      }, { silent: true });
      toast(`Voice direction set to “${voice.name}”`, 'success');
    });
  },
};

export function buildConsistencySentence(character) {
  const v = character.visual ?? {};
  const bits = [
    `${character.name}: ${character.species || 'character'}`,
    v.colors ? `colours ${v.colors}` : '',
    v.clothing ? `wearing ${v.clothing}` : '',
    v.proportions ? `proportions ${v.proportions}` : '',
    v.features ? `signature features: ${v.features}` : '',
  ].filter(Boolean);
  return `${bits.join('; ')}. Keep these details identical in every frame.`;
}

function renderCharacter(p, c) {
  const appearances = characterAppearances(p, c.id);
  const references = (c.references ?? []).map((id) => p.assets.find((a) => a.id === id)).filter(Boolean);
  const primary = p.assets.find((a) => a.id === c.primaryReferenceId);
  const voice = c.voice ?? {};

  return `
    <div class="char-banner">
      <div class="char-banner__art" data-thumb="${esc(c.primaryReferenceId ?? '')}">
        ${!c.primaryReferenceId ? `<span class="char-banner__initial">${esc(c.name.slice(0, 1))}</span>` : ''}
      </div>
      <div class="char-banner__info">
        <div class="char-banner__title">
          <h2>${esc(c.name)}</h2>
          <span class="pill pill--${c.designApproved ? 'green' : 'yellow'}"><i></i>${c.designApproved ? 'approved' : 'pending'}</span>
          ${c.designLocked ? `<span class="pill pill--violet"><i></i>locked</span>` : ''}
        </div>
        <p class="muted">${esc([c.species, c.age, c.gender, c.role].filter(Boolean).join(' · '))}</p>
        <div class="char-banner__actions">
          ${btn('Edit character', { action: 'edit', variant: 'ghost', size: 'sm', iconName: 'edit' })}
          ${btn(c.designApproved ? 'Withdraw approval' : 'Approve design', { action: 'toggle-approved', variant: c.designApproved ? 'ghost' : 'primary', size: 'sm', iconName: 'check' })}
          ${btn(c.designLocked ? 'Unlock' : 'Lock design', { action: 'toggle-locked', variant: 'ghost', size: 'sm', iconName: 'shield' })}
          <button class="icon-btn icon-btn--danger" data-action="delete" title="Delete character">${icon('trash', 14)}</button>
        </div>
      </div>
    </div>

    <div class="char-cols">
      <div class="stack">
        ${card({
          title: 'Consistency profile',
          sub: 'Paste this into every image prompt to keep the character on model.',
          actions: `${btn('Rebuild', { action: 'build-profile', variant: 'ghost', size: 'sm', iconName: 'wand' })}${btn('Copy', { action: 'copy-profile', variant: 'primary', size: 'sm', iconName: 'copy' })}`,
          body: `
            <textarea class="input input--code" rows="3" name="consistencyProfile" data-inline="${esc(c.id)}">${esc(c.consistencyProfile || '')}</textarea>
            <div class="field-row">
              <label class="field">
                <span class="field__label">Strictness</span>
                <select class="input" name="consistencyMode" data-inline="${esc(c.id)}">
                  ${['strict', 'balanced', 'loose'].map((m) => `<option value="${m}" ${c.consistencyMode === m ? 'selected' : ''}>${m}</option>`).join('')}
                </select>
              </label>
              <label class="field">
                <span class="field__label">Primary reference</span>
                <div class="inline-action">
                  <span>${esc(primary?.name ?? 'none')}</span>
                  ${btn('Set', { action: 'set-primary', variant: 'ghost', size: 'sm' })}
                </div>
              </label>
            </div>
            <p class="muted" style="font-size:12px">Locked designs cannot be changed by an Auto Episode run until you unlock them.</p>`,
        })}

        ${card({
          title: 'Reference library',
          sub: `${references.length} images attached`,
          actions: btn('Add', { action: 'add-reference', variant: 'ghost', size: 'sm', iconName: 'plus' }),
          body: `
            ${references.length ? `<div class="ref-grid">${references.map((asset) => `
              <figure class="ref-tile ${asset.id === c.primaryReferenceId ? 'is-primary' : ''}">
                <span class="ref-tile__art" data-thumb="${esc(asset.id)}"></span>
                <figcaption>
                  <span>${esc(asset.name)}</span>
                  <button class="icon-btn icon-btn--tiny icon-btn--danger" data-action="remove-reference" data-asset="${esc(asset.id)}" title="Remove">${icon('x', 11)}</button>
                </figcaption>
                ${asset.id === c.primaryReferenceId ? '<span class="ref-tile__flag">primary</span>' : ''}
              </figure>`).join('')}</div>`
              : `<p class="muted">No references yet. Upload a turnaround or pick one from the library.</p>`}
            ${dropzone({ id: 'char-refs', label: 'Upload character references', hint: 'Turnarounds, expression sheets, key poses', folder: 'CHARACTERS', links: { characterId: c.id } })}`,
        })}

        ${card({
          title: 'Visual bible',
          body: `
            <form class="form-grid form-grid--dense" data-visual-form>
              ${['head:Head shape', 'eyes:Eyes', 'nose:Nose & muzzle', 'mouth:Mouth', 'body:Body', 'proportions:Proportions', 'height:Height', 'clothing:Clothing', 'accessories:Accessories', 'colors:Colour palette', 'features:Signature features']
                .map((pair) => {
                  const [key, label] = pair.split(':');
                  return field({ label, name: key, value: c.visual?.[key] ?? '' });
                }).join('')}
            </form>
            <div class="card__foot-inline">${btn('Save visual bible', { action: 'save-inline', variant: 'primary', size: 'sm' })}</div>`,
        })}
      </div>

      <div class="stack">
        ${card({
          title: 'Personality & role',
          body: `
            <form class="form-grid" data-personality-form>
              ${field({ label: 'Personality', name: 'personality', value: c.personality, rows: 3 })}
              ${field({ label: 'Background', name: 'background', value: c.background, rows: 3 })}
              ${field({ label: 'Story function', name: 'storyFunction', value: c.storyFunction, rows: 2, hint: 'What this character does to the plot.' })}
              ${field({ label: 'Catchphrases', name: 'catchphrases', value: c.catchphrases, rows: 2 })}
            </form>
            <div class="card__foot-inline">${btn('Save', { action: 'save-inline', variant: 'ghost', size: 'sm' })}</div>`,
        })}

        ${card({
          title: 'Voice',
          sub: voice.name ? `Profile: ${voice.name}` : 'No voice profile yet',
          body: `
            <form class="form-grid form-grid--dense" data-voice-form>
              <label class="field">
                <span class="field__label">Preset</span>
                <select class="input" data-voice-preset>
                  <option value="">— apply a preset —</option>
                  ${VOICE_PRESETS.map((v) => `<option value="${v.id}">${v.name}</option>`).join('')}
                </select>
              </label>
              ${field({ label: 'Voice name', name: 'voiceName', value: voice.name })}
              ${field({ label: 'Pitch', name: 'pitch', value: voice.pitch, options: PITCHES })}
              ${field({ label: 'Speed', name: 'speed', value: voice.speed, options: SPEEDS })}
              ${field({ label: 'Accent', name: 'accent', value: voice.accent, options: ACCENTS })}
              ${field({ label: 'Tone', name: 'tone', value: voice.tone, placeholder: 'warm, dry, raspy' })}
              ${field({ label: 'Default emotion', name: 'emotion', value: voice.emotion })}
              ${field({ label: 'Direction notes', name: 'reference', value: voice.reference, rows: 2 })}
            </form>
            <div class="card__foot-inline">${btn('Save voice', { action: 'save-inline', variant: 'ghost', size: 'sm' })}</div>`,
        })}

        ${card({
          title: 'Relationships',
          actions: btn('Add', { action: 'add-relationship', variant: 'ghost', size: 'sm', iconName: 'plus' }),
          body: (c.relationships ?? []).length ? `
            <ul class="rel-list">
              ${c.relationships.map((rel, index) => {
                const other = p.characters.find((x) => x.id === rel.targetId);
                return `
                  <li>
                    <span class="rel-list__type">${esc(rel.type)}</span>
                    <b>${esc(other?.name ?? 'deleted character')}</b>
                    <p>${esc(rel.note || '')}</p>
                    <button class="icon-btn icon-btn--tiny icon-btn--danger" data-action="remove-relationship" data-index="${index}" title="Remove">${icon('x', 11)}</button>
                  </li>`;
              }).join('')}
            </ul>` : `<p class="muted">No relationships recorded.</p>`,
        })}

        ${card({
          title: 'Appearances',
          sub: `${appearances.length} scenes across the project`,
          flush: true,
          body: appearances.length ? `
            <div class="appearances">
              ${appearances.slice(0, 14).map((a) => `
                <button class="appearance" data-action="open-appearance" data-scene="${esc(a.scene.id)}">
                  <span class="appearance__ep">EP${String(a.episode.number).padStart(2, '0')}</span>
                  <span class="appearance__name">${esc(a.scene.name)}</span>
                  <span class="appearance__shots">${a.shots.length} shot${a.shots.length === 1 ? '' : 's'}</span>
                </button>`).join('')}
              ${appearances.length > 14 ? `<p class="muted" style="padding:10px 14px">and ${appearances.length - 14} more…</p>` : ''}
            </div>` : `<p class="muted" style="padding:14px">This character has not been cast in a scene yet.</p>`,
        })}

        ${card({
          title: 'Tags',
          body: `<form class="inline-tags" data-tags-form>
              <input class="input" name="tags" value="${esc((c.tags ?? []).join(', '))}" placeholder="lead, raccoon, optimist">
              ${btn('Save tags', { action: 'save-inline', variant: 'ghost', size: 'sm' })}
            </form>`,
        })}
      </div>
    </div>`;
}

function saveInlineFields(root, character) {
  const gather = (selector) => {
    const node = root.querySelector(selector);
    return node ? formValues(node) : {};
  };
  const visual = gather('[data-visual-form]');
  const personality = gather('[data-personality-form]');
  const voiceForm = gather('[data-voice-form]');
  const tags = gather('[data-tags-form]');
  const direct = [...root.querySelectorAll('[data-inline]')].reduce((acc, node) => {
    acc[node.name] = node.value;
    return acc;
  }, {});

  mutate((proj) => {
    const c = proj.characters.find((x) => x.id === character.id);
    if (!c) return false;
    if (Object.keys(visual).length) {
      for (const [key, value] of Object.entries(visual)) {
        if (key in c.visual) c.visual[key] = value;
      }
    }
    Object.assign(c, {
      personality: personality.personality ?? c.personality,
      background: personality.background ?? c.background,
      storyFunction: personality.storyFunction ?? c.storyFunction,
      catchphrases: personality.catchphrases ?? c.catchphrases,
    });
    if (Object.keys(voiceForm).length) {
      c.voice = {
        ...c.voice,
        name: voiceForm.voiceName ?? c.voice.name,
        pitch: voiceForm.pitch ?? c.voice.pitch,
        speed: voiceForm.speed ?? c.voice.speed,
        accent: voiceForm.accent ?? c.voice.accent,
        tone: voiceForm.tone ?? c.voice.tone,
        emotion: voiceForm.emotion ?? c.voice.emotion,
        reference: voiceForm.reference ?? c.voice.reference,
      };
    }
    if (tags.tags != null) c.tags = parseList(tags.tags);
    if (direct.consistencyProfile != null) c.consistencyProfile = direct.consistencyProfile;
    if (direct.consistencyMode != null) c.consistencyMode = direct.consistencyMode;
    return true;
  });
  toast('Character saved', 'success', 1700);
}

export function openCharacterForm(existing) {
  const editing = Boolean(existing);
  openModal({
    title: editing ? `Edit ${existing.name}` : 'New character',
    size: 'md',
    render: () => `
      <form class="form-grid" data-char-form>
        ${field({ label: 'Name', name: 'name', value: existing?.name ?? '', required: true })}
        ${field({ label: 'Species', name: 'species', value: existing?.species ?? '', placeholder: 'raccoon, human, robot…' })}
        ${field({ label: 'Age', name: 'age', value: existing?.age ?? '' })}
        ${field({ label: 'Gender', name: 'gender', value: existing?.gender ?? '' })}
        ${field({ label: 'Role', name: 'role', value: existing?.role ?? 'Supporting', options: ['Lead', 'Co-lead', 'Supporting', 'Antagonist', 'Antagonist / softie', 'Wildcard', 'Cameo', 'Background'] })}
        ${field({ label: 'Personality', name: 'personality', value: existing?.personality ?? '', rows: 3 })}
        ${field({ label: 'Background', name: 'background', value: existing?.background ?? '', rows: 3 })}
        ${field({ label: 'Signature colours', name: 'colors', value: existing?.visual?.colors ?? '', placeholder: 'fur #8c93a3, apron #f5f1e6' })}
      </form>`,
    onMount: (api, root) => {
      api.setFooter(`<button class="btn btn--ghost" data-cancel>Cancel</button><button class="btn btn--primary" data-ok>${editing ? 'Save' : 'Create'}</button>`);
      root.querySelector('[data-cancel]').addEventListener('click', () => api.close(null));
      root.querySelector('[data-ok]').addEventListener('click', () => {
        const values = formValues(root.querySelector('[data-char-form]'));
        if (!values.name.trim()) { toast('Character needs a name', 'error'); return; }
        if (editing) {
          mutate((proj) => {
            const c = proj.characters.find((x) => x.id === existing.id);
            if (!c) return false;
            Object.assign(c, {
              name: values.name.trim(), species: values.species, age: values.age, gender: values.gender,
              role: values.role, personality: values.personality, background: values.background,
            });
            c.visual.colors = values.colors;
            return true;
          });
          toast('Character updated', 'success');
          api.close(true);
        } else {
          const created = mutate((proj) => {
            const character = {
              id: uid('ch'), name: values.name.trim(), species: values.species, age: values.age, gender: values.gender,
              role: values.role, personality: values.personality, background: values.background,
              storyFunction: '', catchphrases: '', relationships: [],
              voice: { name: values.name.trim(), pitch: 'medium', tone: '', accent: 'neutral', speed: 'normal', emotion: '', reference: '', sampleAssetId: null },
              visual: {
                head: '', eyes: '', nose: '', mouth: '', body: '', proportions: '', height: '',
                clothing: '', accessories: '', colors: values.colors, features: '',
              },
              references: [], primaryReferenceId: null, designApproved: false, designLocked: false,
              consistencyMode: 'strict', consistencyProfile: '', notes: '', tags: [],
            };
            proj.characters.push(character);
            return character;
          });
          api.close(created);
          toast('Character created', 'success');
          if (created) routeTo('characters', { character: created.id });
        }
      });
    },
  });
}

function openRelationshipDialog(p, character) {
  const others = p.characters.filter((c) => c.id !== character.id);
  openModal({
    title: `Add relationship for ${character.name}`,
    size: 'sm',
    render: () => `
      ${others.length ? `<form class="form-grid" data-rel-form>
        ${field({ label: 'Other character', name: 'targetId', value: '', options: others.map((c) => ({ value: c.id, label: c.name })) })}
        ${field({ label: 'Type', name: 'type', value: 'Friend', options: ['Friend', 'Best friend', 'Rival', 'Family', 'Mentor', 'Student', 'Uneasy ally', 'Fascinated by', 'Respects', 'Studies', 'Owes money to'] })}
        ${field({ label: 'Note', name: 'note', value: '', rows: 2, placeholder: 'How do they treat each other?' })}
      </form>` : `<p class="muted">There is only one character in the project — add another first.</p>`}`,
    onMount: (api, root) => {
      api.setFooter(`<button class="btn btn--ghost" data-cancel>Cancel</button><button class="btn btn--primary" data-ok ${others.length ? '' : 'disabled'}>Add</button>`);
      root.querySelector('[data-cancel]').addEventListener('click', () => api.close(null));
      root.querySelector('[data-ok]').addEventListener('click', () => {
        const form = root.querySelector('[data-rel-form]');
        if (!form) return api.close(null);
        const values = formValues(form);
        mutate((proj) => {
          const c = proj.characters.find((x) => x.id === character.id);
          if (!c) return false;
          c.relationships.push({ targetId: values.targetId, type: values.type, note: values.note });
          return true;
        });
        api.close(true);
        toast('Relationship added', 'success', 1600);
      });
    },
  });
}
