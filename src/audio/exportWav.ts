import { STEPS_PER_BAR, type Beat } from '../music/beat.ts';
import { LOOPS } from '../music/loops.ts';
import { createMixer } from './mixer.ts';
import type { SampleBank } from './samples.ts';
import { playStep, stepSeconds } from './sequencer.ts';

const SAMPLE_RATE = 44100;
/** Lets the reverb and echo ring out at the end. */
const TAIL_SECONDS = 1.6;

/** Renders a beat to a 16-bit stereo WAV, faster than real time. */
export async function exportBeatToWav(beat: Beat, bank: SampleBank): Promise<Blob> {
  const bars = beat.loop ? LOOPS[beat.loop].bars : 16;
  const six = stepSeconds(beat.bpm);
  const steps = bars * STEPS_PER_BAR;
  const ctx = new OfflineAudioContext(2, Math.ceil((steps * six + TAIL_SECONDS) * SAMPLE_RATE), SAMPLE_RATE);
  const studio = { ctx, mixer: createMixer(ctx), bank };
  for (let n = 0; n < steps; n++) playStep(studio, beat, n, n * six);
  return encodeWav(await ctx.startRendering());
}

export function encodeWav(buffer: Pick<AudioBuffer, 'length' | 'sampleRate' | 'getChannelData'>): Blob {
  const channels = 2;
  const bytesPerFrame = channels * 2;
  const dataSize = buffer.length * bytesPerFrame;
  const view = new DataView(new ArrayBuffer(44 + dataSize));
  const text = (offset: number, value: string): void => {
    [...value].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)));
  };
  text(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  text(8, 'WAVE');
  text(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, channels, true);
  view.setUint32(24, buffer.sampleRate, true);
  view.setUint32(28, buffer.sampleRate * bytesPerFrame, true);
  view.setUint16(32, bytesPerFrame, true);
  view.setUint16(34, 16, true);
  text(36, 'data');
  view.setUint32(40, dataSize, true);

  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);
  for (let i = 0; i < buffer.length; i++) {
    view.setInt16(44 + i * 4, toInt16(left[i]!), true);
    view.setInt16(46 + i * 4, toInt16(right[i]!), true);
  }
  return new Blob([view.buffer], { type: 'audio/wav' });
}

function toInt16(sample: number): number {
  const s = Math.max(-1, Math.min(1, sample));
  return s < 0 ? s * 0x8000 : s * 0x7fff;
}
