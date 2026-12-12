// Production Calendar — tasks and scheduled episodes across the month.

import { icon } from '../icons.js';
import { esc, raw, toast, openModal, formValues } from '../ui.js';
import { allEpisodes, findEpisode } from '../model.js';
import { mutate } from '../state.js';
import { uid } from '../model.js';
import { pageHead, card, btn, empty, field, confirmDelete } from './_shared.js';
import { formatDate, pad2 } from '../utils.js';

const STAGES = ['story', 'design', 'storyboard', 'images', 'animation', 'audio', 'editing', 'continuity', 'publishing'];
const PRIORITIES = ['low', 'normal', 'high'];

export default {
  async render(root, { project: p, params }) {
    const monthOffset = Number(params.month ?? 0);
    const base = new Date();
    base.setDate(1);
    base.setMonth(base.getMonth() + monthOffset);
    const year = base.getFullYear();
    const month = base.getMonth();
    const monthName = base.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
    const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const tasks = p.tasks ?? [];
    const episodes = allEpisodes(p);
    const today = new Date();
    const iso = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

    const byDate = new Map();
    const push = (date, item) => {
      if (!date) return;
      if (!byDate.has(date)) byDate.set(date, []);
      byDate.get(date).push(item);
    };
    for (const task of tasks) if (task.due) push(task.due, { type: 'task', ...task });
    for (const ep of episodes) if (ep.publishing?.scheduledFor) push(ep.publishing.scheduledFor, { type: 'episode', id: ep.id, title: ep.publishing.title || ep.name, priority: 'normal' });

    const open = tasks.filter((t) => !t.done);
    const overdue = open.filter((t) => t.due && t.due < iso(today));
    const thisWeek = open.filter((t) => {
      if (!t.due) return false;
      const diff = (new Date(t.due) - today) / 86400000;
      return diff >= 0 && diff <= 7;
    });

    const cells = [];
    for (let i = 0; i < firstWeekday; i++) cells.push('<div class="cal-cell cal-cell--empty"></div>');
    for (let day = 1; day <= daysInMonth; day++) {
      const date = `${year}-${pad2(month + 1)}-${pad2(day)}`;
      const entries = byDate.get(date) ?? [];
      const isToday = date === iso(today);
      cells.push(`
        <div class="cal-cell ${isToday ? 'is-today' : ''}">
          <span class="cal-cell__num">${day}</span>
          <div class="cal-cell__items">
            ${entries.slice(0, 3).map((entry) => entry.type === 'episode'
              ? `<a class="cal-item cal-item--ep" href="#/publishing?episode=${esc(entry.id)}" title="${esc(entry.title)}">${icon('youtube', 10)} ${esc(entry.title.slice(0, 18))}</a>`
              : `<button class="cal-item cal-item--${esc(entry.priority)} ${entry.done ? 'is-done' : ''}" data-task="${esc(entry.id)}" title="${esc(entry.title)}">${esc(entry.title.slice(0, 18))}</button>`).join('')}
            ${entries.length > 3 ? `<span class="cal-cell__more">+${entries.length - 3}</span>` : ''}
          </div>
        </div>`);
    }

    const sorted = [...open].sort((a, b) => String(a.due ?? '9999').localeCompare(String(b.due ?? '9999')));

    root.innerHTML = `
      ${pageHead({
        title: 'Production Calendar',
        sub: `${open.length} open tasks · ${overdue.length} overdue · ${episodes.filter((e) => e.publishing?.scheduledFor).length} episodes scheduled`,
        actions: btn('New task', { action: 'new-task', iconName: 'plus', variant: 'primary' }),
      })}

      <div class="two-col two-col--wide-left">
        <div class="stack">
          ${card({
            title: monthName,
            className: 'cal-card',
            actions: `<div class="cal-nav">
              <button class="icon-btn" data-month="-1" title="Previous month">${icon('arrowLeft', 13)}</button>
              <button class="chip" data-month="0">Today</button>
              <button class="icon-btn" data-month="1" title="Next month">${icon('arrowRight', 13)}</button>
            </div>`,
            body: `
              <div class="cal-head">
                ${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => `<span>${d}</span>`).join('')}
              </div>
              <div class="cal-grid">${cells.join('')}</div>
              <div class="cal-legend">
                <span><i class="cal-dot cal-dot--high"></i>High priority</span>
                <span><i class="cal-dot cal-dot--normal"></i>Normal</span>
                <span><i class="cal-dot cal-dot--low"></i>Low</span>
                <span><i class="cal-dot cal-dot--ep"></i>Scheduled upload</span>
              </div>`,
          })}

          ${card({
            title: 'Task board',
            sub: 'Grouped by stage.',
            body: `<div class="task-board">
              ${STAGES.map((stage) => {
                const items = tasks.filter((t) => t.stage === stage);
                return `
                  <div class="task-col">
                    <header><b>${esc(stage)}</b><span>${items.filter((t) => !t.done).length}/${items.length}</span></header>
                    ${items.map((task) => `
                      <div class="task-card ${task.done ? 'is-done' : ''}">
                        <label class="task-card__check">
                          <input type="checkbox" data-toggle-task="${esc(task.id)}" ${task.done ? 'checked' : ''}>
                        </label>
                        <div class="task-card__body" data-edit-task="${esc(task.id)}">
                          <b>${esc(task.title)}</b>
                          <span>${esc(task.due ? formatDate(task.due) : 'no date')} · ${esc(task.priority)}</span>
                        </div>
                        <button class="icon-btn icon-btn--tiny" data-delete-task="${esc(task.id)}" title="Delete">${icon('x', 11)}</button>
                      </div>`).join('') || '<p class="task-col__empty">—</p>'}
                  </div>`;
              }).join('')}
            </div>`,
          })}
        </div>

        <div class="stack">
          <div class="stats stats--compact stats--stack">
            <div class="stat ${overdue.length ? 'stat--warn' : ''}"><span class="stat__value">${overdue.length}</span><span class="stat__label">Overdue</span></div>
            <div class="stat"><span class="stat__value">${thisWeek.length}</span><span class="stat__label">Due this week</span></div>
            <div class="stat"><span class="stat__value">${tasks.filter((t) => t.done).length}</span><span class="stat__label">Completed</span></div>
          </div>

          ${card({
            title: 'Next up',
            flush: true,
            body: sorted.length ? `<div class="upnext">
              ${sorted.slice(0, 10).map((task) => {
                const late = task.due && task.due < iso(today);
                const episode = task.episodeId ? findEpisode(p, task.episodeId)?.episode : null;
                return `
                  <div class="upnext__row ${late ? 'is-late' : ''}">
                    <span class="upnext__date">${esc(task.due ? formatDate(task.due) : '—')}</span>
                    <span class="upnext__body"><b>${esc(task.title)}</b><span>${esc(task.stage)}${episode ? ` · EP${episode.number}` : ''}</span></span>
                    <span class="priority priority--${esc(task.priority)}">${esc(task.priority)}</span>
                  </div>`;
              }).join('')}
            </div>` : `<p class="muted" style="padding:14px">Nothing scheduled.</p>`,
          })}

          ${card({
            title: 'Scheduled uploads',
            flush: true,
            body: episodes.filter((e) => e.publishing?.scheduledFor).length ? `<div class="upnext">
              ${[...episodes].filter((e) => e.publishing?.scheduledFor).sort((a, b) => a.publishing.scheduledFor.localeCompare(b.publishing.scheduledFor)).map((ep) => `
                <a class="upnext__row" href="#/publishing?episode=${esc(ep.id)}">
                  <span class="upnext__date">${esc(formatDate(ep.publishing.scheduledFor))}</span>
                  <span class="upnext__body"><b>${esc(ep.name)}</b><span>EP${String(ep.number).padStart(2, '0')} · ${esc(ep.status)}</span></span>
                  ${icon('chevron', 12)}
                </a>`).join('')}
            </div>` : `<p class="muted" style="padding:14px">No uploads scheduled.</p>`,
          })}
        </div>
      </div>`;

    root.addEventListener('click', (event) => {
      const monthBtn = event.target.closest('[data-month]');
      if (monthBtn) {
        const value = Number(monthBtn.dataset.month);
        routeTo('calendar', { month: value === 0 ? 0 : monthOffset + value });
        return;
      }
      const actionEl = event.target.closest('[data-action]');
      if (actionEl?.dataset.action === 'new-task') openTaskForm(null);
      const taskBtn = event.target.closest('[data-task]');
      if (taskBtn) openTaskForm(tasks.find((t) => t.id === taskBtn.dataset.task));
      const editBtn = event.target.closest('[data-edit-task]');
      if (editBtn) openTaskForm(tasks.find((t) => t.id === editBtn.dataset.editTask));
      const deleteBtn = event.target.closest('[data-delete-task]');
      if (deleteBtn) {
        mutate((proj) => { proj.tasks = proj.tasks.filter((t) => t.id !== deleteBtn.dataset.deleteTask); });
        toast('Task deleted', 'success', 1400);
        routeTo('calendar', { month: monthOffset });
      }
    });

    root.addEventListener('change', (event) => {
      const toggle = event.target.closest('[data-toggle-task]');
      if (!toggle) return;
      mutate((proj) => {
        const task = proj.tasks.find((t) => t.id === toggle.dataset.toggleTask);
        if (!task) return false;
        task.done = toggle.checked;
        return true;
      });
      routeTo('calendar', { month: monthOffset });
    });
  },
};

function openTaskForm(task) {
  const editing = Boolean(task);
  openModal({
    title: editing ? 'Edit task' : 'New task',
    size: 'sm',
    render: () => `
      <form class="form-grid" data-task-form>
        ${field({ label: 'Title', name: 'title', value: task?.title ?? '', required: true, attrs: 'class="span-2"' })}
        ${field({ label: 'Stage', name: 'stage', value: task?.stage ?? 'story', options: STAGES })}
        ${field({ label: 'Priority', name: 'priority', value: task?.priority ?? 'normal', options: PRIORITIES })}
        ${field({ label: 'Due date', name: 'due', value: task?.due ?? '', type: 'date', attrs: 'class="span-2"' })}
      </form>`,
    onMount: (api, root) => {
      api.setFooter(`<button class="btn btn--ghost" data-cancel>Cancel</button><button class="btn btn--primary" data-ok>${editing ? 'Save' : 'Create'}</button>`);
      root.querySelector('[data-cancel]').addEventListener('click', () => api.close(null));
      root.querySelector('[data-ok]').addEventListener('click', () => {
        const values = formValues(root.querySelector('[data-task-form]'));
        if (!values.title.trim()) { toast('Task needs a title', 'error'); return; }
        mutate((proj) => {
          if (editing) {
            const target = proj.tasks.find((t) => t.id === task.id);
            if (!target) return false;
            Object.assign(target, values);
            return true;
          }
          proj.tasks.push({
            id: uid('task'), title: values.title.trim(), stage: values.stage, priority: values.priority,
            due: values.due, episodeId: null, done: false, createdAt: new Date().toISOString(),
          });
          return true;
        });
        api.close(true);
        toast(editing ? 'Task saved' : 'Task created', 'success');
        routeTo('calendar', {});
      });
    },
  });
}
