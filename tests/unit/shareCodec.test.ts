import { describe, expect, it } from 'vitest';
import { createEmptyTracks } from '../../src/domain/beat.ts';
import { clonePresetPattern } from '../../src/domain/presets.ts';
import {
  decodePatternFromHash,
  encodePatternToHash,
} from '../../src/domain/shareCodec.ts';

describe('shareCodec URL hash round-trip', () => {
  it('encodes and decodes a full beat + piano pattern losslessly', () => {
    const original = clonePresetPattern('delhi-trap');
    const hash = encodePatternToHash(original);
    expect(hash.startsWith('m=')).toBe(true);

    const decoded = decodePatternFromHash(`#${hash}`, createEmptyTracks());
    expect(decoded).not.toBeNull();
    expect(decoded?.bpm).toBe(original.bpm);
    expect(decoded?.scale).toBe(original.scale);
    expect(decoded?.pianoEvents.length).toBe(original.pianoEvents.length);
    const origKick = original.tracks.find((t) => t.id === 'kick')!;
    const decKick = decoded!.tracks.find((t) => t.id === 'kick')!;
    expect(decKick.steps[0]?.vel).toBe(origKick.steps[0]?.vel);
  });

  it('returns null safely on corrupt hashes', () => {
    expect(decodePatternFromHash('#m=not-valid-base64!!!', createEmptyTracks())).toBeNull();
    expect(decodePatternFromHash('#other=123', createEmptyTracks())).toBeNull();
  });
});
