import { rel, todayIso } from './dates.js';

// Space colours: all bright enough to read on the dark background, and none is the lime accent.
export const PALETTE = [
  { hex: '#6E8BFF', name: 'Blue' },
  { hex: '#4FD1D9', name: 'Teal' },
  { hex: '#4FD18B', name: 'Green' },
  { hex: '#FFD84F', name: 'Yellow' },
  { hex: '#FF9B50', name: 'Orange' },
  { hex: '#FF6B6B', name: 'Red' },
  { hex: '#FF7AA8', name: 'Pink' },
  { hex: '#B68CFF', name: 'Purple' },
];
export const COLORS = ['#6E8BFF', '#FF9B50', '#4FD18B', '#B68CFF', '#FF7AA8', '#4FD1D9', '#FFD84F', '#FF6B6B'];

// Time a task takes, in work days.
// xs = under an hour (an hour is about 1/8 of a work day).
export const SIZE_DAYS = { xs: 0.1, easy: 0.4, med: 1, hard: 2.5 };
export const SIZE_NEXT = { xs: 'easy', easy: 'med', med: 'hard', hard: 'xs' };
export const SIZE_NAME = { xs: 'Under an hour', easy: 'A few hours', med: 'About a day', hard: '2–3 days' };
export const SIZE_BARS = { xs: 1, easy: 2, med: 3, hard: 4 };
export const SIZE_COLOR = { xs: '#4FD1D9', easy: '#4FD18B', med: '#FFC24B', hard: '#FF6B6B' };
export const BAR_COLOR = ['#4FD1D9', '#4FD18B', '#FFC24B', '#FF6B6B'];

const WILD = [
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
  { text: 'Twenty bucks and a bus ticket is a perfectly good plan.', by: 'to done.' },
  { text: 'Say yes now. Panic about logistics later.', by: 'to done.' },
  { text: 'Nobody ever told a great story about the day they played it safe.', by: 'to done.' },
  { text: 'Your inbox will survive. The sunset won’t wait.', by: 'to done.' },
  { text: 'Clear the list, pack the bag, go find the edge of the map.', by: 'to done.' },
  { text: 'Small tasks today, big mountains tomorrow.', by: 'to done.' },
  { text: 'Feral focus until five. Then pure chaos.', by: 'to done.' },
  { text: 'You are one ticked box closer to a one-way ticket.', by: 'to done.' },
  { text: 'Brave is just scared with its shoes on.', by: 'to done.' },
  { text: 'Wander first. Explain later.', by: 'to done.' },
  { text: 'The best views come after the hardest climbs.', by: 'Proverb' },
  { text: 'Not all who hesitate get to go.', by: 'to done.' },
  { text: 'Do it scared. Do it badly. Just do it today.', by: 'to done.' },
  { text: 'Plot twist: you actually finish everything.', by: 'to done.' },
];

// Each person gets their own order: same day, different quote for different people.
function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function personalSeed(id) {
  if (id) return hashStr(id);
  try {
    let s = localStorage.getItem('todone.seed');
    if (!s) { s = Math.random().toString(36).slice(2); localStorage.setItem('todone.seed', s); }
    return hashStr(s);
  } catch { return 0; }
}
const CALM = [
  { text: 'A journey of a thousand miles begins with a single step.', by: 'Lao Tzu' },
  { text: 'Adopt the pace of nature: her secret is patience.', by: 'Ralph Waldo Emerson' },
  { text: 'Slow is fine. Stopped is fine too, for a bit.', by: 'to done.' },
  { text: 'One thing at a time. That one first.', by: 'to done.' },
  { text: 'Breathe out. The list will still be here in a minute.', by: 'to done.' },
  { text: 'Quiet progress is still progress.', by: 'to done.' },
  { text: 'Do less, but do it with your whole attention.', by: 'to done.' },
  { text: 'You don’t have to rush to arrive.', by: 'to done.' },
  { text: 'Clear desk, clear head, clear day.', by: 'to done.' },
  { text: 'Not everything urgent is important. Choose.', by: 'to done.' },
  { text: 'Rest is part of the work, not a break from it.', by: 'to done.' },
  { text: 'Today only needs today’s effort.', by: 'to done.' },
];
const FOCUS = [
  { text: 'Well begun is half done.', by: 'Aristotle' },
  { text: 'Well done is better than well said.', by: 'Benjamin Franklin' },
  { text: 'Lost time is never found again.', by: 'Benjamin Franklin' },
  { text: 'Start before you feel ready. Ready is a myth.', by: 'to done.' },
  { text: 'Eat the hardest task first. Dessert later.', by: 'to done.' },
  { text: 'Finished beats perfect every single time.', by: 'to done.' },
  { text: 'Phone face down. Timer on. Go.', by: 'to done.' },
  { text: 'Small wins, stacked daily, become big ones.', by: 'to done.' },
  { text: 'Decide once. Then stop deciding and do.', by: 'to done.' },
  { text: 'Motivation follows action, not the other way round.', by: 'to done.' },
  { text: 'Your future self is watching. Make it proud.', by: 'to done.' },
  { text: 'Ten focused minutes beat an hour of half-trying.', by: 'to done.' },
];
const KIND = [
  { text: 'You’re doing better than your to-do list says.', by: 'to done.' },
  { text: 'Progress, not perfection.', by: 'to done.' },
  { text: 'Be as kind to yourself as you are to your friends.', by: 'to done.' },
  { text: 'Unfinished is not the same as failed.', by: 'to done.' },
  { text: 'Some days the win is just showing up. That counts.', by: 'to done.' },
  { text: 'You’re allowed to move a task to tomorrow.', by: 'to done.' },
  { text: 'Celebrate the ticked boxes, not just the empty ones.', by: 'to done.' },
  { text: 'Hard days end too.', by: 'to done.' },
  { text: 'Drink water. Stretch. Then the next thing.', by: 'to done.' },
  { text: 'You don’t have to earn rest.', by: 'to done.' },
  { text: 'Gentle and consistent beats harsh and burnt out.', by: 'to done.' },
  { text: 'Look how far you’ve already come.', by: 'to done.' },
];
const FUNNY = [
  { text: 'Today’s plan: be productive. Backup plan: snacks.', by: 'to done.' },
  { text: 'Adulting is just answering emails until you die. Answer one.', by: 'to done.' },
  { text: 'You can’t spell “procrastinate” without “later”. Okay you can. Do it now anyway.', by: 'to done.' },
  { text: 'Your to-do list called. It misses you.', by: 'to done.' },
  { text: 'Coffee first. Opinions second. Tasks third.', by: 'to done.' },
  { text: 'Tick a box. Feel like a god. Repeat.', by: 'to done.' },
  { text: 'Be the reason the group chat says “wait you already did it?”', by: 'to done.' },
  { text: 'Nothing is impossible. Some things are just due Friday.', by: 'to done.' },
  { text: 'Work hard so your future dog can live a better life.', by: 'to done.' },
  { text: 'If it takes two minutes, do it. If it takes two hours, snack first.', by: 'to done.' },
  { text: 'Stressed is just desserts spelled backwards. Coincidence? Yes.', by: 'to done.' },
  { text: 'Plot twist: the email was easy.', by: 'to done.' },
];

// Quote vibes people pick when they join.
export const VIBES = [
  { id: 'wild', name: 'Wild & adventurous', blurb: 'Travel, risk, say yes to chaos', quotes: WILD },
  { id: 'focus', name: 'Focus & hustle', blurb: 'Get it done, no excuses', quotes: FOCUS },
  { id: 'calm', name: 'Calm & grounded', blurb: 'Slow down, one thing at a time', quotes: CALM },
  { id: 'kind', name: 'Kind & gentle', blurb: 'Go easy on yourself', quotes: KIND },
  { id: 'funny', name: 'Make me laugh', blurb: 'Silly, a little unhinged', quotes: FUNNY },
];
export const QUOTES = WILD;

export function quoteFor(seed, dayN, shift = 0, vibes) {
  const picked = VIBES.filter((v) => (vibes && vibes.length ? vibes : ['wild']).includes(v.id));
  const pool = (picked.length ? picked : [VIBES[0]]).flatMap((v) => v.quotes);
  const n = pool.length;
  // A different step per person walks through every quote before repeating.
  const steps = [1, 3, 7, 9, 11, 13, 17, 19, 21, 23, 27, 29].filter((k) => gcd(k, n) === 1);
  const step = steps[seed % steps.length] || 1;
  const i = (((seed % n) + (dayN + shift) * step) % n + n) % n;
  return pool[i];
}
function gcd(a, b) { return b ? gcd(b, a % b) : a; }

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

// The old built-in starter spaces with nothing added. Treated as blank so new people never see them.
export function isUntouchedStarter(d) {
  const sig = (x) => x.pages.map((p) => p.name + ':' + p.projects.map((pr) => pr.name).join(',')).join('|');
  const anyTasks = d.pages.some((p) => p.projects.some((pr) => pr.tasks.length));
  return !anyTasks && d.pages.length > 0 && sig(d) === sig(sampleData());
}

export function emptyData() {
  return { version: 1, sample: false, pages: [] };
}

// Most urgent first: earliest due date (overdue rises to the top), then bigger jobs,
// then undated tasks. Ties keep their current order. Done tasks go last, latest first.
const SIZE_RANK = { hard: 0, med: 1, easy: 2, xs: 3 };
export function byUrgency(a, b) {
  if (a.done !== b.done) return a.done ? 1 : -1;
  if (a.done) return (b.doneAt || '').localeCompare(a.doneAt || '');
  const da = a.due || '9999-99-99';
  const db = b.due || '9999-99-99';
  if (da !== db) return da < db ? -1 : 1;
  return SIZE_RANK[a.size || 'med'] - SIZE_RANK[b.size || 'med'];
}
