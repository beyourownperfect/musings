import { describe, expect, it } from 'vitest';
import { encodeWav } from '../../src/audio/exportWav.ts';
import { stepSeconds } from '../../src/audio/sequencer.ts';
import { fourBarTurn, RoundDeck, setupTurn } from '../../src/freestyle/rounds.ts';
import { languageOf } from '../../src/domain/hinglish/language.ts';
import { rhymeBetween } from '../../src/domain/hinglish/rhymes.ts';
import { DEFAULT_FREESTYLE_SETTINGS } from '../../src/domain/hinglish/schema.ts';
import { READY_BEATS } from '../../src/music/readyBeats.ts';
import { createLibrary, currentBeat, libraryReducer, type LibraryAction } from '../../src/state/library.ts';
import { takeToNotes } from '../../src/state/tuneRecorder.ts';

const run = (...actions: LibraryAction[]) => actions.reduce(libraryReducer, createLibrary());
const swing = (value: number, group?: string): LibraryAction => ({ type: 'edit', group, change: (b) => ({ ...b, swing: value }) });

describe('beat library', () => {
  it('undoes one slider drag in one step', () => {
    const before = currentBeat(createLibrary()).swing;
    const dragged = run(swing(51, 'swing'), swing(52, 'swing'), swing(53, 'swing'));
    expect(currentBeat(dragged).swing).toBe(53);
    expect(currentBeat(libraryReducer(dragged, { type: 'undo' })).swing).toBe(before);
  });

  it('never changes the ready beat itself', () => {
    const original = structuredClone(READY_BEATS[0]);
    run(swing(66));
    expect(READY_BEATS[0]).toEqual(original);
  });

  it('brings back a removed beat with undo', () => {
    const mine = { ...READY_BEATS[1]!, id: 'mine', name: 'Mine' };
    const removed = run({ type: 'add', beat: mine }, { type: 'remove', id: 'mine' });
    expect(currentBeat(removed).id).toBe(READY_BEATS[0]!.id);
    expect(currentBeat(libraryReducer(removed, { type: 'undo' })).name).toBe('Mine');
  });

  it('falls back to a ready beat when the saved one no longer exists', () => {
    expect(currentBeat(createLibrary({ currentId: 'deleted' })).id).toBe(READY_BEATS[0]!.id);
  });
});

describe('freestyle turns', () => {
  it('goes think, setup, punchline and changes player after two rounds', () => {
    const phases = [0, 1, 2, 3].map((bar) => setupTurn(bar, 2, 3).phase);
    expect(phases).toEqual(['think', 'think', 'line1', 'line2']);
    expect(setupTurn(7, 2, 3).player).toBe(0);
    expect(setupTurn(8, 2, 3).player).toBe(1);
    expect(setupTurn(0, 0, 1).phase).toBe('line1');
  });

  it('gives four bars each in the other practices', () => {
    expect(fourBarTurn(3, 2)).toMatchObject({ player: 0, nextPlayer: 1, left: { count: 1 } });
    expect(fourBarTurn(4, 2).player).toBe(1);
  });

  it('gives four big words and more small ones that rhyme, in both languages', () => {
    const deck = new RoundDeck({ settings: DEFAULT_FREESTYLE_SETTINGS, types: ['full', 'slant'] });
    for (let i = 0; i < 60; i++) {
      const { words, more } = deck.fourBarsAt(i)!;
      expect(words).toHaveLength(4);
      expect(more.length, words[0]!.word).toBeGreaterThanOrEqual(3);
      expect(new Set([...words, ...more]).size).toBe(words.length + more.length);
      expect(new Set([...words, ...more].map(languageOf)).size).toBe(2);
      for (const w of more) expect(words.some((big) => rhymeBetween(big, w) !== null)).toBe(true);
    }
    expect(deck.fourBarsAt(3)).toBe(deck.fourBarsAt(3));
  });

  it('keeps a dealt round and does not repeat words soon', () => {
    const deck = new RoundDeck({ settings: DEFAULT_FREESTYLE_SETTINGS, types: ['full', 'slant', 'half'] });
    const words = Array.from({ length: 30 }, (_, i) => deck.at(i)?.punchline.id);
    expect(deck.at(3)?.punchline.id).toBe(words[3]);
    expect(new Set(words).size).toBe(30);
  });
});

describe('recording a tune', () => {
  it('snaps to steps, keeps how long keys were held, and drops notes outside the take', () => {
    const six = stepSeconds(90);
    const at = (step: number): number => step * six;
    const notes = takeToNotes(
      [
        { midi: 60, start: at(15), end: at(16) },
        { midi: 62, start: at(16), end: at(20) },
        { midi: 64, start: at(38), end: null },
        { midi: 65, start: at(80), end: at(81) },
      ],
      (time) => Math.round(time / six),
      16,
      90,
      at(40)
    );
    expect(notes).toEqual([
      [0, 0, 62, 4],
      [1, 6, 64, 2],
    ]);
  });
});

describe('WAV files', () => {
  it('writes a stereo 16-bit header and limits loud samples', async () => {
    const channel = new Float32Array([0, 2, -2]);
    const blob = encodeWav({ length: 3, sampleRate: 44100, getChannelData: () => channel });
    const view = new DataView(await blob.arrayBuffer());
    expect(view.byteLength).toBe(44 + 12);
    expect([view.getUint16(22, true), view.getUint32(24, true), view.getUint32(40, true)]).toEqual([2, 44100, 12]);
    expect([view.getInt16(48, true), view.getInt16(52, true)]).toEqual([32767, -32768]);
  });
});
