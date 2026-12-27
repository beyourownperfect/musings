import type { RhymeWord } from './schema.ts';

/** What a word sounds like from the rhyme's point of view. */
export interface WordSounds {
  /** One vowel per syllable, first to last. */
  vowels: string[];
  /** Consonant that closes the last syllable; '' when it ends on a vowel. */
  coda: string;
}

/** Closing consonant of each dictionary family. */
const FAMILY_CODA: Record<string, string> = {
  AAL: 'l', AL: 'l', ALL: 'l', AAR: 'r', AR: 'r', IRE: 'r', AAT: 't', OT: 't',
  AAN: 'n', AAM: 'm', AM: 'm', AN: 'n', AAB: 'b', AAD: 'd', AAG: 'g', AG: 'g',
  AAK: 'k', AAS: 's', AAZ: 'z', AASH: 'sh', ASH: 'sh', OR: 'r', O: '', OON: 'n',
  UM: 'm', EEN: 'n', IN: 'n', IL: 'l', EEL: 'l', EET: 't', EE: '', EY: '',
  AI: '', IBE: 'b', AP: 'p', EX: 'ks', ESH: 'sh',
};

/** Families whose vowel differs from the broad one stored in the dictionary. */
const FAMILY_VOWEL: Record<string, string> = { ALL: 'aw', OT: 'aw', EX: 'eh' };

/**
 * Words whose spelling hides their sound: most longer English words, and the
 * dictionary's half rhymes, which close on a different consonant.
 */
const OVERRIDES: Record<string, string> = {
  hustle: 'a.a-l', bars: 'aa-rz', job: 'aw-b', mob: 'aw-b', squad: 'aw-d', applaud: 'a.aw-d',
  class: 'aa-s', brass: 'aa-s', glass: 'aa-s', pass: 'aa-s', tired: 'ai.a-rd', chot: 'o-t',
  rhythm: 'i.a-m', anthem: 'ae.a-m', broken: 'o.a-n', spoken: 'o.a-n',
  ride: 'ai-d', side: 'ai-d', check: 'eh-k', wreck: 'eh-k', next: 'eh-kst', text: 'eh-kst',
  recall: 'i.aw-l', install: 'i.aw-l', overall: 'o.a.aw-l', guitar: 'i.aa-r', radar: 'e.aa-r',
  superstar: 'oo.a.aa-r', avatar: 'a.a.aa-r', trigger: 'i.a-r', mirror: 'i.a-r', hustler: 'a.a-r',
  player: 'e.a-r', rapper: 'ae.a-r', chapter: 'ae.a-r', fire: 'ai.a-r', wire: 'ai.a-r',
  desire: 'i.ai.a-r', higher: 'ai.a-r', empire: 'eh.ai.a-r', admire: 'a.ai.a-r', entire: 'eh.ai.a-r',
  forgot: 'a.aw-t', jackpot: 'ae.aw-t', metaphor: 'eh.a.o-r', hardcore: 'aa.o-r', encore: 'aw.o-r',
  shadow: 'ae.o', window: 'i.o', echo: 'eh.o', hero: 'ee.o', zero: 'ee.o', tempo: 'eh.o',
  monsoon: 'aw.oo-n', balloon: 'a.oo-n', cartoon: 'aa.oo-n', assume: 'a.oo-m', consume: 'a.oo-m',
  perfume: 'a.oo-m', machine: 'a.ee-n', begin: 'i.i-n', within: 'i.i-n', refill: 'ee.i-l',
  uphill: 'a.i-l', reveal: 'i.ee-l', repeat: 'i.ee-t', concrete: 'aw.ee-t', elite: 'i.ee-t',
  legacy: 'eh.a.ee', energy: 'eh.a.ee', melody: 'eh.a.ee', therapy: 'eh.a.ee', clarity: 'ae.i.ee',
  og: 'o.ee', lowkey: 'o.ee', away: 'a.e', replay: 'ee.e', today: 'u.e', reply: 'i.ai',
  alibi: 'ae.i.ai', goodbye: 'u.ai', describe: 'i.ai-b', complex: 'aw.eh-ks', apex: 'e.eh-ks',
  reflex: 'ee.eh-ks', hashtag: 'ae.ae-g',
  // Hindi and Urdu words whose stress spelling drops a long vowel or a syllable.
  aasmaan: 'aa.a.aa-n', kainaat: 'aa.aa-t', mulaqaat: 'u.aa.aa-t', bazaar: 'aa.aa-r', dastaan: 'aa.aa-n',
  shabaash: 'aa.aa-sh', qanoon: 'aa.oo-n', gaur: 'au-r', daur: 'au-r', taur: 'au-r', aur: 'au-r',
  jugaad: 'u.aa-rd', halaat: 'aa.aa-t', baraat: 'aa.aa-t', raste: 'aa.e',
  fariyaad: 'a.i.aa-d', tanhai: 'a.ai', gully: 'a.ee', shaheen: 'aa.ee-n', beimaan: 'e.ee.aa-n',
};

const NUCLEUS = /aa|ee|oo|ai|au|a|e|i|o|u/;

function parseSounds(spec: string): WordSounds {
  const cut = spec.indexOf('-');
  const body = cut < 0 ? spec : spec.slice(0, cut);
  return { vowels: body.split('.'), coda: cut < 0 ? '' : spec.slice(cut + 1) };
}

/** Best guess for words friends type in, read straight from the spelling. */
function guessFromSpelling(word: string): WordSounds {
  const clean = word.toLowerCase().replace(/[^a-z ]/g, '');
  const vowels = clean.match(/aa|ee|ea|oo|ou|ai|ay|au|a|e|i|o|u|y$/g) ?? ['a'];
  const spelt: Record<string, string> = { ea: 'ee', ou: 'oo', ay: 'e', y: 'ee' };
  const mapped = vowels.map((v) => spelt[v] ?? v);
  const coda = /[bcdfghjklmnpqrstvwxz]*$/.exec(clean)?.[0] ?? '';
  if (coda === '') {
    const last = mapped.length - 1;
    // Final short letters are long in Hinglish spelling: "sapna", "gali".
    const finals: Record<string, string> = { a: 'aa', i: 'ee', u: 'oo' };
    mapped[last] = finals[mapped[last]!] ?? mapped[last]!;
  }
  return { vowels: mapped, coda: coda.replace('th', 't').replace('kh', 'k') };
}

const cache = new WeakMap<RhymeWord, WordSounds>();

export function soundsOf(word: RhymeWord): WordSounds {
  const hit = cache.get(word);
  if (hit) return hit;
  const sounds = compute(word);
  cache.set(word, sounds);
  return sounds;
}

function compute(word: RhymeWord): WordSounds {
  if (word.sounds) return parseSounds(word.sounds);
  if (word.isCustom) return guessFromSpelling(word.word);
  const override = OVERRIDES[word.word.toLowerCase()];
  if (override) return parseSounds(override);
  const parts = (word.stress ?? word.word).toLowerCase().split('-');
  const lead = parts.slice(0, -1).map((p) => NUCLEUS.exec(p)?.[0] ?? 'a');
  const last = FAMILY_VOWEL[word.rhymeKey] ?? word.vowelSound ?? 'a';
  return { vowels: [...lead, last], coda: FAMILY_CODA[word.rhymeKey] ?? '' };
}

