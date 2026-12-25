import { describe, expect, it } from 'vitest';
import {
  createEmptyTracks,
  getBassMidi,
  getHumanizeOffsetSec,
  getStepDurationSec,
  getSwingOffsetSec,
  isTrackAudible,
  mutatePattern,
  nextStepVelocity,
} from '../../src/domain/beat.ts';
import { clonePresetPattern } from '../../src/domain/presets.ts';

describe('beat timing & groove math', () => {
  it('computes exact 16th-note duration at 120 BPM', () => {
    expect(getStepDurationSec(120)).toBeCloseTo(0.125, 6);
    expect(getStepDurationSec(90)).toBeCloseTo(60 / 90 / 4, 6);
  });

  it('applies MPC swing only to odd 0-based steps', () => {
    expect(getSwingOffsetSec(0, 90, 60)).toBe(0);
    expect(getSwingOffsetSec(2, 90, 60)).toBe(0);
    expect(getSwingOffsetSec(1, 90, 50)).toBe(0);
    expect(getSwingOffsetSec(1, 90, 62)).toBeGreaterThan(0);
    expect(getSwingOffsetSec(1, 90, 66)).toBeGreaterThan(
      getSwingOffsetSec(1, 90, 58)
    );
  });

  it('produces bounded humanize jitter and respects solo/mute', () => {
    expect(getHumanizeOffsetSec(3, 1, 0)).toBe(0);
    const j = getHumanizeOffsetSec(3, 1, 8);
    expect(Math.abs(j)).toBeLessThanOrEqual(0.008);

    const tracks = createEmptyTracks();
    expect(isTrackAudible(tracks, 'kick')).toBe(true);
    tracks[0]!.muted = true;
    expect(isTrackAudible(tracks, 'kick')).toBe(false);
    tracks[1]!.solo = true;
    expect(isTrackAudible(tracks, 'snare')).toBe(true);
    expect(isTrackAudible(tracks, 'chh')).toBe(false);
  });

  it('cycles velocity cleanly and clamps 808 MIDI range', () => {
    expect(nextStepVelocity(0)).toBe(2);
    expect(nextStepVelocity(2)).toBe(3);
    expect(nextStepVelocity(3)).toBe(1);
    expect(nextStepVelocity(1)).toBe(0);
    expect(getBassMidi(0, -12)).toBeGreaterThanOrEqual(28);
    expect(getBassMidi(11, 24)).toBeLessThanOrEqual(55);
  });

  it('mutates pattern without breaking snare backbeat', () => {
    const p = clonePresetPattern('boom-bap');
    const mutated = mutatePattern(p);
    const snare = mutated.tracks.find((t) => t.id === 'snare')!;
    expect(snare.steps[4]?.vel).toBe(3);
    expect(snare.steps[12]?.vel).toBe(3);
  });
});
