// Prompt Library — reusable templates with fill-in variables.

import { icon } from '../icons.js';
import { esc, raw, toast, openModal, formValues, copyText } from '../ui.js';
import { mutate } from '../state.js';
import { makePrompt, uid } from '../model.js';
import { pageHead, card, btn, empty, field, confirmDelete } from './_shared.js';
import { routeTo } from '../app.js';
import { fillTemplate, templateVars } from '../utils.js';
import { project } from '../state.js';
import { fillFromProject } from './image-prompts.js';

const CATEGORIES = ['image', 'animation', 'story', 'audio', 'thumbnail', 'publishing'];
const PLATFORMS = ['general', 'google-flow', 'dreamina'];

export default {
  async render(root, { project: p, params }) {
    const category = params.category ?? 'all';
    const list = category === 'all' ? p.prompts : p.prompts.filter((x) => x.category === category);
    const selected = params.prompt ? p.prompts.find((x) => x.id === params.prompt) : list[0];

    root.innerHTML = `
      ${pageHead({
        title: 'Prompt Library',
        sub: `${p.prompts.length} reusable prompts · ${p.prompts.reduce((n, x) => n + (x.variables ?? []).length, 0)} variables`,
        actions: btn('New prompt', { action: 'new', iconName: 'plus', variant: 'primary' }),
      })}

      <div class="promptlib">
        <aside class="stack">
          ${card({
            title: 'Categories',
            flush: true,
            body: `<div class="cat-list">
              <button class="cat ${category === 'all' ? 'is-active' : ''}" data-category="all">All prompts<b>${p.prompts.length}</b></button>
              ${CATEGORIES.map((cat) => `
                <button class="cat ${category === cat ? 'is-active' : ''}" data-category="${cat}">${esc(cat)}<b>${p.prompts.filter((x) => x.category === cat).length}</b></button>`).join('')}
            </div>`,
          })}
          ${card({
            title: 'Templates',
            flush: true,
            body: list.length ? `<div class="prompt-mini">
              ${list.map((pr) => `
                <button class="prompt-mini__item ${selected?.id === pr.id ? 'is-active' : ''}" data-prompt="${esc(pr.id)}">
                  <b>${esc(pr.name)}</b>
                  <span>${esc(pr.platform)} · ${(pr.variables ?? []).length} vars</span>
                </button>`).join('')}
            </div>` : `<p class="muted" style="padding:14px">No prompts in this category.</p>`,
          })}
        </aside>

        <div class="stack">
          ${selected ? renderPrompt(p, selected) : empty('No prompt selected', 'Create a template or pick one on the left.')}
        </div>
      </div>`;

    root.addEventListener('click', (event) => {
      const catBtn = event.target.closest('[data-category]');
      if (catBtn) { routeTo('prompts', { category: catBtn.dataset.category }); return; }
      const promptBtn = event.target.closest('[data-prompt]');
      if (promptBtn && !event.target.closest('[data-action]')) { routeTo('prompts', { prompt: promptBtn.dataset.prompt, category }); return; }

      const actionEl = event.target.closest('[data-action]');
      if (!actionEl) return;
      const action = actionEl.dataset.action;
      if (action === 'new') { openPromptForm(null); return; }
      if (!selected) return;
      if (action === 'edit') openPromptForm(selected);
      if (action === 'delete') {
        confirmDelete({
          title: `Delete “${selected.name}”?`,
          message: 'The template is removed. Text already copied elsewhere is unaffected.',
          onConfirm: () => { mutate((proj) => { proj.prompts = proj.prompts.filter((x) => x.id !== selected.id); }); toast('Prompt deleted', 'success'); routeTo('prompts', { category }); },
        });
      }
      if (action === 'duplicate') {
        const clone = structuredClone(selected);
        clone.id = uid('prompt');
        clone.name = `${selected.name} (copy)`;
        mutate((proj) => { proj.prompts.push(clone); });
        toast('Prompt duplicated', 'success');
        routeTo('prompts', { prompt: clone.id, category });
      }
      if (action === 'fill' || action === 'copy-filled') {
        const form = root.querySelector('[data-fill-form]');
        const values = form ? formValues(form) : {};
        const filled = fillTemplate(selected.template, values);
        const out = root.querySelector('[data-filled-out]');
        if (out) out.textContent = filled;
        if (action === 'copy-filled') copyText(filled, 'Filled prompt copied');
        else toast('Template filled from your values', 'success', 1500);
      }
      if (action === 'autofill') {
        const { filled } = fillFromProject(p, selected.template);
        const out = root.querySelector('[data-filled-out]');
        if (out) out.textContent = filled;
        toast('Filled with live project data', 'success', 1500);
      }
      if (action === 'to-composer') routeTo('image-prompts', {});
    });
  },
};

function renderPrompt(p, prompt) {
  const vars = templateVars(prompt.template);
  return `
    ${card({
      title: prompt.name,
      sub: `${prompt.category} · ${prompt.platform}`,
      actions: `${btn('Duplicate', { action: 'duplicate', variant: 'ghost', size: 'sm', iconName: 'copy' })}
                ${btn('Edit', { action: 'edit', variant: 'ghost', size: 'sm', iconName: 'edit' })}
                <button class="icon-btn icon-btn--danger" data-action="delete" title="Delete">${icon('trash', 14)}</button>`,
      body: `
        <pre class="prompt-out prompt-out--code">${esc(prompt.template)}</pre>
        <div class="var-chips">
          ${vars.length ? vars.map((v) => `<span class="mini-chip">{${esc(v)}}</span>`).join('') : '<span class="muted">No variables — this template is fully literal.</span>'}
        </div>
        ${(prompt.tags ?? []).length ? `<div class="var-chips" style="margin-top:8px">${prompt.tags.map((t) => `<span class="mini-chip mini-chip--muted">#${esc(t)}</span>`).join('')}</div>` : ''}`,
    })}

    ${card({
      title: 'Fill the variables',
      sub: 'Values stay in this form only — nothing is stored until you copy.',
      body: vars.length ? `
        <form class="form-grid form-grid--dense" data-fill-form>
          ${vars.map((v) => field({ label: `{${v}}`, name: v, value: '' })).join('')}
        </form>
        <div class="card__foot-inline">
          ${btn('Fill', { action: 'fill', variant: 'primary', size: 'sm', iconName: 'wand' })}
          ${btn('Auto-fill from project', { action: 'autofill', variant: 'ghost', size: 'sm', iconName: 'bolt' })}
          ${btn('Copy result', { action: 'copy-filled', variant: 'ghost', size: 'sm', iconName: 'copy' })}
        </div>
        <pre class="prompt-out prompt-out--tight" data-filled-out>${esc(prompt.example || 'Fill the form and press “Fill” to preview the result.')}</pre>`
        : `<pre class="prompt-out prompt-out--tight" data-filled-out>${esc(prompt.template)}</pre>`,
    })}`;
}

function openPromptForm(existing) {
  openModal({
    title: existing ? 'Edit prompt' : 'New prompt template',
    size: 'md',
    render: () => `
      <form class="form-grid" data-prompt-form>
        ${field({ label: 'Name', name: 'name', value: existing?.name ?? '', required: true })}
        ${field({ label: 'Category', name: 'category', value: existing?.category ?? 'image', options: CATEGORIES })}
        ${field({ label: 'Platform', name: 'platform', value: existing?.platform ?? 'general', options: PLATFORMS })}
        ${field({ label: 'Template', name: 'template', value: existing?.template ?? '', rows: 6, attrs: 'class="span-2"', hint: 'Use {curly_braces} for variables — they are detected automatically.' })}
        ${field({ label: 'Example result', name: 'example', value: existing?.example ?? '', rows: 2, attrs: 'class="span-2"' })}
        ${field({ label: 'Tags', name: 'tags', value: (existing?.tags ?? []).join(', '), attrs: 'class="span-2"' })}
      </form>`,
    onMount: (api, root) => {
      api.setFooter(`<button class="btn btn--ghost" data-cancel>Cancel</button><button class="btn btn--primary" data-ok>${existing ? 'Save' : 'Create'}</button>`);
      root.querySelector('[data-cancel]').addEventListener('click', () => api.close(null));
      root.querySelector('[data-ok]').addEventListener('click', () => {
        const values = formValues(root.querySelector('[data-prompt-form]'));
        if (!values.name.trim()) { toast('Give the prompt a name', 'error'); return; }
        const vars = templateVars(values.template);
        if (existing) {
          mutate((proj) => {
            const target = proj.prompts.find((x) => x.id === existing.id);
            if (!target) return false;
            Object.assign(target, {
              name: values.name.trim(), category: values.category, platform: values.platform,
              template: values.template, example: values.example, variables: vars,
              tags: values.tags.split(',').map((t) => t.trim()).filter(Boolean),
            });
            return true;
          });
          api.close(true);
          toast('Prompt saved', 'success');
          routeTo('prompts', { prompt: existing.id });
        } else {
          const created = mutate((proj) => {
            const prompt = makePrompt({
              id: uid('prompt'), name: values.name.trim(), category: values.category,
              platform: values.platform, template: values.template, variables: vars,
              example: values.example, tags: values.tags.split(',').map((t) => t.trim()).filter(Boolean),
            });
            proj.prompts.push(prompt);
            return prompt;
          });
          api.close(created);
          toast('Prompt created', 'success');
          if (created) routeTo('prompts', { prompt: created.id });
        }
      });
    },
  });
}
