import { describe, expect, it } from 'vitest';
import {
  buildChordPads,
  isNoteInScale,
  midiToFreq,
  midiToName,
  PROGRESSION_RECIPES,
  SCALES,
} from '../../src/domain/musicTheory.ts';

describe('musicTheory utilities (Major & Minor triads only)', () => {
  it('converts MIDI note numbers to exact concert pitch', () => {
    expect(midiToFreq(69)).toBeCloseTo(440, 6);
    expect(midiToFreq(60)).toBeCloseTo(261.6256, 3);
    expect(midiToName(60)).toBe('C4');
    expect(midiToName(48)).toBe('C3');
  });

  it('exposes ONLY Major and Minor scales', () => {
    expect(Object.keys(SCALES).sort()).toEqual(['major', 'minor']);
    expect(isNoteInScale(64, 0, 'major')).toBe(true); // E natural
    expect(isNoteInScale(63, 0, 'major')).toBe(false);
    expect(isNoteInScale(63, 0, 'minor')).toBe(true); // Eb
    expect(isNoteInScale(64, 0, 'minor')).toBe(false);
  });

  it('builds pure Major and Minor triads accurately', () => {
    const cMaj = buildChordPads(0, 'major');
    expect(cMaj.map((p) => p.name)).toEqual([
      'C',
      'Dm',
      'Em',
      'F',
      'G',
      'Am',
      'Bdim',
    ]);
    expect(cMaj.every((p) => p.midiNotes.length === 3)).toBe(true);

    const cMin = buildChordPads(0, 'minor');
    expect(cMin.map((p) => p.name)).toEqual([
      'Cm',
      'Ddim',
      'D#',
      'Fm',
      'Gm',
      'G#',
      'A#',
    ]);
  });

  it('ensures every progression recipe targets valid Major/Minor degrees', () => {
    for (const r of PROGRESSION_RECIPES) {
      expect(['major', 'minor']).toContain(r.scale);
      expect(r.degrees.every((d) => d >= 0 && d <= 6)).toBe(true);
    }
  });
});
