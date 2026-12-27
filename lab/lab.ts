import {
  findRhymes, makeCouplet, makePatternRound, RHYME_BANK, type RhymeLength, type RoundOptions,
} from '../src/domain/hinglish/couplets.ts';
import { SOUNDALIKES } from '../src/domain/hinglish/newWords.ts';
import { RHYME_TYPES, type RhymeType } from '../src/domain/hinglish/rhymes.ts';
import { DEFAULT_FREESTYLE_SETTINGS, type RhymeWord } from '../src/domain/hinglish/schema.ts';

type Mode = 'couplet' | 'tail' | 'opener' | 'alike';
const MODES: Array<[Mode, string]> = [
  ['couplet', 'Setup and punchline'], ['tail', 'Same ending'], ['opener', 'Same opening'],
  ['alike', 'Soundalikes'],
];
const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;

let mode: Mode = 'couplet';
let types: readonly RhymeType[] = RHYME_TYPES;
let timer = 0;
let summary = '';
let redraw: () => void = () => {};
const recent: string[] = [];
const on = { hints: true, means: false, deva: false, slang: true };
const options = (): RoundOptions => ({
  settings: {
    ...DEFAULT_FREESTYLE_SETTINGS,
    includeSlang: on.slang,
    mixRatio: Number($<HTMLInputElement>('mix').value),
  },
  length: Number($<HTMLSelectElement>('len').value) as RhymeLength,
  types,
  recent: new Set(recent),
});

function el(tag: string, cls = '', text = ''): HTMLElement {
  const node = document.createElement(tag);
  node.className = cls;
  node.textContent = text;
  return node;
}

function meaning(w: RhymeWord): HTMLElement[] {
  const out: HTMLElement[] = [];
  if (on.deva && w.devanagari) out.push(el('span', 'mean deva', w.devanagari));
  if (on.means && w.meaning && w.meaning.toLowerCase() !== w.word.toLowerCase()) out.push(el('span', 'mean', w.meaning));
  return out;
}

function bar(label: string, ...parts: HTMLElement[]): HTMLElement {
  const row = el('div', 'bar');
  row.append(el('small', '', label), ...parts);
  return row;
}

function show(...nodes: HTMLElement[]): void {
  $('sheet').replaceChildren(...nodes);
}

const NONE = 'No words fit these options. Try fewer syllables or more rhyme types.';

function newCouplet(): void {
  const c = makeCouplet(options());
  if (!c) return show(el('p', '', NONE));
  recent.push(c.punchline.id);
  if (recent.length > 25) recent.shift();
  summary = `${c.punchline.word}: ${c.suggestions.map((s) => `${s.word.word} (${s.type})`).join(', ')}`;
  redraw = () => {
    const list = el('div', 'row chips');
    for (const s of c.suggestions) {
      const item = el('div', '', s.word.word);
      item.append(el('small', '', s.type), ...meaning(s.word).map((m) => el('small', m.className, m.textContent ?? '')));
      list.append(item);
    }
    show(
      bar('Punchline', el('span', 'word punch', c.punchline.word), ...meaning(c.punchline)),
      ...(on.hints ? [bar('Rhyme suggestions', list)] : [])
    );
  };
  redraw();
}

function newPattern(position: 'tail' | 'opener'): void {
  const r = makePatternRound(position, options());
  if (!r) return show(el('p', '', NONE));
  recent.push(r.words[0]!.id);
  if (recent.length > 25) recent.shift();
  summary = `${r.fixed}: ${r.words.map((s) => s.word).join(', ')}`;
  redraw = () =>
    show(...r.words.map((w, i) => {
      const word = el('span', 'word mid punch', w.word);
      const fixed = el('span', 'fix', r.fixed);
      return bar(`Line ${i + 1}`, ...(position === 'tail' ? [word, fixed] : [fixed, word]), ...meaning(w));
    }));
  redraw();
}

let lastAlike = -1;
function newAlike(): void {
  let i = lastAlike;
  while (i === lastAlike) i = Math.floor(Math.random() * SOUNDALIKES.length);
  lastAlike = i;
  const s = SOUNDALIKES[i]!;
  summary = `${s.hindi} / ${s.english}`;
  redraw = () =>
    show(
      bar('Line 1 ends on the Hindi word', el('span', 'word mid', s.hindi), el('span', 'mean', s.hindiMeaning)),
      bar('Line 2 ends on the English one', el('span', 'word punch', s.english))
    );
  redraw();
}

function next(): void {
  if (mode === 'couplet') newCouplet();
  else if (mode === 'alike') newAlike();
  else newPattern(mode);
}

function restartTimer(): void {
  window.clearInterval(timer);
  const secs = Number($<HTMLSelectElement>('secs').value);
  if (secs > 0) timer = window.setInterval(next, secs * 1000);
}

function lookUp(): void {
  const q = $<HTMLInputElement>('find').value.trim().toLowerCase();
  const out = $('found');
  if (!q) return out.replaceChildren();
  const w = RHYME_BANK.find((x) => x.word.toLowerCase() === q);
  if (!w) return out.replaceChildren(`"${q}" isn't in the list yet.`);
  const hits = findRhymes(w, { ...options(), types: RHYME_TYPES });
  if (hits.length === 0) return out.replaceChildren(`Nothing rhymes with ${w.word} at that length.`);
  out.replaceChildren(
    ...RHYME_TYPES.flatMap((type) => {
      const words = hits.filter((h) => h.type === type).slice(0, 40).map((h) => h.word.word);
      return words.length > 0 ? [el('p', '', `${type}: ${words.join(', ')}`)] : [];
    })
  );
}

const KEY = 'rhyme-tester-reports';
let reports: string[] = [];
try { reports = JSON.parse(localStorage.getItem(KEY) ?? '[]') as string[]; } catch { /* storage is off */ }
function saveReports(): void {
  try { localStorage.setItem(KEY, JSON.stringify(reports)); } catch { /* storage is off */ }
  $('reports').hidden = reports.length === 0;
  $('replist').replaceChildren(...reports.map((r) => el('p', '', r)));
}

for (const [id, label] of MODES) $('mode').append(new Option(label, id));
$('mode').onchange = () => { mode = $<HTMLSelectElement>('mode').value as Mode; next(); };
$('len').onchange = () => { next(); lookUp(); };

const CHOICES: Array<[string, readonly RhymeType[]]> = [
  ['Mix', RHYME_TYPES], ['Full', ['full']], ['Slant', ['slant']], ['Half', ['half']],
];
for (const [label, set] of CHOICES) {
  const b = el('button', '', label);
  b.setAttribute('aria-pressed', String(set === types));
  b.onclick = () => {
    types = set;
    for (const x of $('types').children) x.setAttribute('aria-pressed', String(x === b));
    next();
  };
  $('types').append(b);
}
for (const id of ['hints', 'means', 'deva', 'slang'] as const) {
  $(id).onclick = () => {
    on[id] = !on[id];
    $(id).setAttribute('aria-pressed', String(on[id]));
    if (id === 'slang') { next(); lookUp(); } else redraw();
  };
}
$('next').onclick = () => { next(); restartTimer(); };
$('secs').onchange = restartTimer;
$('mix').onchange = next;
$('find').oninput = lookUp;
$('flag').onclick = () => {
  if (summary && !reports.includes(summary)) reports.push(summary);
  saveReports();
  next();
};
$('clear').onclick = () => { reports = []; saveReports(); };
$('copy').onclick = () => {
  navigator.clipboard.writeText(reports.join('\n')).then(
    () => { $('copy').textContent = 'Copied'; },
    () => { $('copy').textContent = 'Select the text above to copy'; }
  );
};
$('bank').append(...RHYME_BANK.map((w) => {
  const o = document.createElement('option');
  o.value = w.word;
  return o;
}));
saveReports();
next();
