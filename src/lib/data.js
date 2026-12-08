import { rel, todayIso } from './dates.js';

export const COLORS = ['#6E8BFF', '#FF9B50', '#4FD18B', '#B68CFF', '#FF7AA8', '#4FD1D9'];

// Time a task takes, in work days.
export const SIZE_DAYS = { easy: 0.4, med: 1, hard: 2.5 };
export const SIZE_NEXT = { easy: 'med', med: 'hard', hard: 'easy' };
export const SIZE_NAME = { easy: 'A few hours', med: 'About a day', hard: '2–3 days' };
export const SIZE_BARS = { easy: 1, med: 2, hard: 3 };
export const SIZE_COLOR = { easy: '#4FD18B', med: '#FFC24B', hard: '#FF6B6B' };

export const QUOTES = [
  { text: 'Life is either a daring adventure or nothing.', by: 'Helen Keller' },
  { text: 'Book the flight. Figure out the rest mid-air.', by: 'to done.' },
  { text: 'A ship in harbour is safe, but that is not what ships are built for.', by: 'John A. Shedd' },
  { text: 'Scared? Good. That means it counts.', by: 'to done.' },
  { text: 'Only those who will risk going too far can possibly find out how far one can go.', by: 'T. S. Eliot' },
  { text: 'Comfort zones are where dreams go to take naps.', by: 'to done.' },
  { text: 'Fortune favours the bold.', by: 'Latin proverb' },
  { text: 'Be the plot twist nobody saw coming.', by: 'to done.' },
  { text: 'The cure for anything is salt water: sweat, tears or the sea.', by: 'Isak Dinesen' },
  { text: 'Finish the list. The mountain is not going to climb itself.', by: 'to done.' },
  { text: 'Adventure is worthwhile in itself.', by: 'Amelia Earhart' },
  { text: 'Get lost on purpose. The map is just a suggestion.', by: 'to done.' },
  { text: 'I am not afraid of storms, for I am learning how to sail my ship.', by: 'Louisa May Alcott' },
  { text: 'Collect stamps in your passport, not dust on your dreams.', by: 'to done.' },
  { text: 'Because it is there.', by: 'George Mallory, on why climb Everest' },
  { text: 'Do the boring stuff fast so you can do the wild stuff longer.', by: 'to done.' },
];

export function uid(prefix = 'id') {
  return prefix + '_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
}

export function newTask(text, due = '', extra = {}) {
  return { id: uid('t'), text, due, done: false, doneAt: null, note: '', size: 'med', ...extra };
}

function T(text, due, size = 'med', done = false, note = '') {
  return newTask(text, due, { size, done, doneAt: done ? (due && due <= todayIso() ? due : todayIso()) : null, note });
}

function P(name, tasks) {
  const open = tasks.filter((t) => !t.done).sort((a, b) => ((a.due || '9999') < (b.due || '9999') ? -1 : 1));
  return { id: uid('pr'), name, tasks: [...open, ...tasks.filter((t) => t.done)] };
}

export function sampleData() {
  return {
    version: 1,
    sample: true,
    pages: [
      { id: uid('sp'), name: 'Architecture', color: COLORS[0], projects: [
        P('Hotel Redevelopment', [T('Revise lobby renders for client deck', rel(1), 'easy', false, 'Client wants warmer lighting and more greenery in the lounge.'), T('Send material board to client', rel(6), 'hard'), T('Facade study options', rel(-4), 'hard', true)]),
        P('Campus Toilet Upgrade', [T('Toilet type schedule for tender', rel(2), 'med'), T('Mark up Level 3 ceiling plan', rel(-1), 'easy'), T('Coordinate M&E with consultant', rel(5), 'easy'), T('Site walkthrough photos', rel(-3), 'med', true)]),
        P('School Masterplan', [T('Stage 2 technical proposal draft', rel(0), 'med'), T('Fee breakdown', rel(3), 'easy'), T('Massing options x3', rel(-2), 'med', true)]),
      ] },
      { id: uid('sp'), name: 'Tuition Centre', color: COLORS[1], projects: [
        P('Sec 3 Math', [T('Mark Term 4 worksheets', rel(-2), 'easy'), T('Prep quadratics slides', rel(1), 'easy'), T('Call parent re: makeup lesson', rel(0), 'med', true)]),
        P('Admin & Billing', [T('Send January invoices', rel(10), 'easy'), T('Renew tutor contracts', rel(14), 'hard')]),
        P('2027 Timetable', [T('Draft Term 1 schedule', rel(0), 'easy'), T('Post enrolment on Instagram', rel(-1), 'easy', true)]),
      ] },
      { id: uid('sp'), name: 'Personal', color: COLORS[2], projects: [
        P('Adventures', [T('Book flights for Nepal trek', rel(4), 'easy', false, 'Check Kathmandu flights + trekking permit.'), T('Research skydiving spots', '')]),
        P('Home', [T('Buy plants for balcony', rel(5), 'easy'), T('Laundry', rel(0), 'easy', true)]),
      ] },
    ],
  };
}

// Same spaces and projects, no tasks.
export function stripTasks(d) {
  return { ...d, sample: false, pages: d.pages.map((p) => ({ ...p, projects: p.projects.map((pr) => ({ ...pr, tasks: [] })) })) };
}

export function emptyData() {
  return {
    version: 1,
    sample: false,
    pages: [
      { id: uid('sp'), name: 'Work', color: COLORS[0], projects: [{ id: uid('pr'), name: 'My first project', tasks: [] }] },
      { id: uid('sp'), name: 'Personal', color: COLORS[2], projects: [{ id: uid('pr'), name: 'Life admin', tasks: [] }] },
    ],
  };
}

// Most urgent first: earliest due date (overdue rises to the top), then bigger jobs,
// then undated tasks. Ties keep their current order. Done tasks go last, latest first.
const SIZE_RANK = { hard: 0, med: 1, easy: 2 };
export function byUrgency(a, b) {
  if (a.done !== b.done) return a.done ? 1 : -1;
  if (a.done) return (b.doneAt || '').localeCompare(a.doneAt || '');
  const da = a.due || '9999-99-99';
  const db = b.due || '9999-99-99';
  if (da !== db) return da < db ? -1 : 1;
  return SIZE_RANK[a.size || 'med'] - SIZE_RANK[b.size || 'med'];
}
