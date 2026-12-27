import { describe, expect, it } from 'vitest';
import { PATTERN_STEPS, stepLevel, withStep } from '../../src/music/beat.ts';
import { speedRange } from '../../src/music/loops.ts';
import { practiceBeat } from '../../src/music/practice.ts';
import { READY_BEATS } from '../../src/music/readyBeats.ts';
import { beatFromHash, beatToHash } from '../../src/music/shareLink.ts';
import { chordsInKey, guitarShape, GUITAR_STRINGS, isMinorKind, keyOf, noteName, pitchClass } from '../../src/music/theory.ts';
import {
  beatFromDraft,
  FEELS,
  isPadStage,
  isStageDone,
  MOODS,
  newDraft,
  PHRASES,
  STAGES,
  targetPads,
  tuneFor,
} from '../../src/music/tutorial.ts';

describe('ready beats', () => {
  it('have their own names and stay in the 60 to 100 BPM range', () => {
    expect(new Set(READY_BEATS.map((b) => b.id)).size).toBe(READY_BEATS.length);
    for (const beat of READY_BEATS) {
      expect(beat.bpm).toBeGreaterThanOrEqual(60);
      expect(beat.bpm).toBeLessThanOrEqual(100);
    }
  });

  it('no two sound the same', () => {
    expect(new Set(READY_BEATS.map((b) => JSON.stringify([b.loop, b.drums]))).size).toBe(READY_BEATS.length);
  });
});

describe('loops', () => {
  const at = (bpm: number) => ({ ...READY_BEATS.find((b) => b.loop === 'influence')!, bpm });

  it('move to the next key when they are sped up like a record', () => {
    expect(keyOf(at(90)).name).toBe('A minor');
    expect(keyOf(at(95)).name).toBe('B♭ minor');
    expect(keyOf(at(80)).name).toBe('G minor');
  });

  it('start at a speed they can play', () => {
    for (const beat of READY_BEATS) {
      const [min, max] = speedRange(beat);
      expect(beat.bpm).toBeGreaterThanOrEqual(min);
      expect(beat.bpm).toBeLessThanOrEqual(max);
    }
  });

  it('give way to plain drums when you practise in another key', () => {
    const band = practiceBeat(at(90), { root: 0, minor: false, progression: 0 });
    expect(band.loop).toBeNull();
    expect(band.drums.kick).toMatch(/[1-5]/);
  });
});

describe('drum patterns', () => {
  it('changes one step and fills in an empty lane', () => {
    const pattern = withStep('', 5, 3);
    expect(pattern).toHaveLength(PATTERN_STEPS);
    expect(stepLevel(pattern, 5)).toBe(3);
    expect(stepLevel(pattern, 4)).toBe(0);
  });
});

describe('share links', () => {
  it('bring back the same beat, with Hindi in the name', () => {
    const beat = { ...READY_BEATS[2]!, name: 'मेरी बीट 🔥' };
    expect(beatFromHash(beatToHash(beat))).toEqual(beat);
  });

  it.each(['', '#', '#beat=', '#beat=%%%', '#beat=e30', `#beat=${btoa('{"id":"x","bpm":9999}')}`])('ignores a bad link: %s', (hash) => {
    expect(beatFromHash(hash)).toBeNull();
  });
});

const names = (root: number, minor: boolean): string[] =>
  chordsInKey(root, minor).map((c) => noteName(c.root, false) + (isMinorKind(c.kind) ? 'm' : ''));

describe('keys and chords', () => {
  it('gives the chords a guitar player expects', () => {
    expect(names(0, false)).toEqual(['C', 'Dm', 'Em', 'F', 'G', 'Am']);
    expect(names(7, false)).toEqual(['G', 'Am', 'Bm', 'C', 'D', 'Em']);
  });

  it('uses the open C and G shapes', () => {
    expect(guitarShape(0, false)).toEqual([null, 3, 2, 0, 1, 0]);
    expect(guitarShape(7, false)).toEqual([3, 2, 0, 0, 0, 3]);
  });

  it('every guitar shape holds only the notes of its chord', () => {
    for (let root = 0; root < 12; root++) {
      for (const minor of [false, true]) {
        const allowed = [0, minor ? 3 : 4, 7].map((n) => pitchClass(root + n));
        const played = guitarShape(root, minor).flatMap((fret, i) => (fret === null ? [] : [pitchClass(GUITAR_STRINGS[i]! + fret)]));
        expect(new Set(played), `${noteName(root, false)} ${minor ? 'minor' : 'major'}`).toEqual(new Set(allowed));
      }
    }
  });

  it('spells flat keys with flats', () => {
    const key = keyOf({ root: 5, mode: 'dorian', shift: 0, loop: null, bpm: 90 });
    expect(key.usesFlats).toBe(true);
    expect(noteName(10, key.usesFlats)).toBe('B♭');
  });
});

describe('beat tutorial', () => {
  it('can be finished with every feel by following the rings', () => {
    FEELS.forEach((_, feel) => {
      const draft = { ...newDraft('Test'), feel };
      STAGES.forEach(({ id }, stage) => {
        draft.stage = stage;
        if (isPadStage(id)) {
          expect(isStageDone(draft)).toBe(false);
          draft.pads = { ...draft.pads, [id]: targetPads(draft, id) };
        }
        if (id === 'chords') draft.mood = 0;
        if (id === 'bass') draft.bassMove = 0;
        if (id === 'tune') draft.voice = 1;
        expect(isStageDone(draft), `${feel} ${id}`).toBe(true);
      });
      const beat = beatFromDraft(draft);
      expect(beat.name).toBe('Test');
      expect(beat.drums.kick).toMatch(/[1-5]/);
    });
  });

  it('only uses chord notes in its tunes', () => {
    for (const { chords } of MOODS) {
      PHRASES.forEach((_, phrase) => {
        for (const [bar, , midi] of tuneFor(chords, phrase)) {
          expect(chords[bar % 4]!.notes.map(pitchClass)).toContain(pitchClass(midi));
        }
      });
    }
  });
});
