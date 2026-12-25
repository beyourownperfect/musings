import {
  getBassMidi,
  getHumanizeOffsetSec,
  getStepDurationSec,
  getSwingOffsetSec,
  isTrackAudible,
  STEPS_PER_BAR,
  VELOCITY_GAIN,
  type PatternState,
} from '../domain/beat.ts';
import { createStudioBus } from './bus.ts';
import { createDrumSynth } from './drums.ts';
import { createInstrumentSynth } from './instruments.ts';
import { createEmptySampleBank, loadSampleBankIntoContext } from './sampleBank.ts';

function encodeWav16BitStereo(buffer: AudioBuffer): Blob {
  const numChannels = Math.min(2, buffer.numberOfChannels);
  const sampleRate = buffer.sampleRate;
  const numFrames = buffer.length;
  const bytesPerSample = 2;
  const dataSize = numFrames * numChannels * bytesPerSample;
  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true);  // PCM format
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * bytesPerSample, true);
  view.setUint16(32, numChannels * bytesPerSample, true);
  view.setUint16(34, 16, true); // 16-bit
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  const left = buffer.getChannelData(0);
  const right = numChannels > 1 ? buffer.getChannelData(1) : left;
  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    const l = Math.max(-1, Math.min(1, left[i] ?? 0));
    const r = Math.max(-1, Math.min(1, right[i] ?? 0));
    view.setInt16(offset, l < 0 ? l * 0x8000 : l * 0x7fff, true);
    offset += 2;
    if (numChannels > 1) {
      view.setInt16(offset, r < 0 ? r * 0x8000 : r * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

/**
 * Renders the full pattern + swing + DSP chain + piano loop offline into a crisp
 * stereo 16-bit 44.1 kHz `.wav` file directly in the browser.
 */
export async function exportPatternToWav(
  pattern: PatternState,
  repeatLoops = 2
): Promise<Blob> {
  const sampleRate = 44100;
  const stepSec = getStepDurationSec(pattern.bpm);
  const loopSteps = pattern.bars * STEPS_PER_BAR;
  const totalLoopSec = loopSteps * stepSec;
  const tailSec = 1.6; // let reverb & delay ring out naturally!
  const totalDurationSec = totalLoopSec * repeatLoops + tailSec;

  const offline = new OfflineAudioContext(
    2,
    Math.ceil(sampleRate * totalDurationSec),
    sampleRate
  );
  const bank = createEmptySampleBank();
  await loadSampleBankIntoContext(offline, bank);

  const bus = createStudioBus(offline, { withAnalyser: false });
  bus.setMix({
    masterVolume: pattern.masterVolume,
    drive: pattern.drive,
    reverbMix: pattern.reverbMix,
    delayMix: pattern.delayMix,
    djFilter: pattern.djFilter,
    vinylCrackle: pattern.vinylCrackle,
    bpm: pattern.bpm,
  });

  const drums = createDrumSynth(offline, bus, bank);
  const synth = createInstrumentSynth(offline, bus, bank);

  for (let loop = 0; loop < repeatLoops; loop++) {
    const loopStart = loop * totalLoopSec;

    for (let s = 0; s < loopSteps; s++) {
      const baseTime =
        loopStart + s * stepSec + getSwingOffsetSec(s, pattern.bpm, pattern.swing);

      pattern.tracks.forEach((track, trackIdx) => {
        if (!isTrackAudible(pattern.tracks, track.id)) return;
        const step = track.steps[s];
        if (!step || step.vel === 0) return;

        const hum = getHumanizeOffsetSec(s, trackIdx, pattern.humanizeMs);
        const ratchet = step.ratchet || 1;
        const subStepSec = stepSec / ratchet;

        for (let r = 0; r < ratchet; r++) {
          const hitTime = Math.max(0, baseTime + hum + r * subStepSec);
          const rollScale = ratchet > 1 ? 0.65 + (r / ratchet) * 0.35 : 1;
          drums.trigger(track.id, {
            time: hitTime,
            velocity: VELOCITY_GAIN[step.vel] * rollScale,
            gain: track.gain,
            pitch: track.pitch,
            decay: track.decay,
            tone: track.tone,
            clapVariant: pattern.clapVariant,
            percVariant: pattern.percVariant,
            rootKey: pattern.rootKey,
            bassMidi: getBassMidi(pattern.rootKey, step.noteOffset ?? 0),
            bassSlide: Boolean(step.slide),
            bassDurationSec: stepSec * 3.8,
            sidechainDuck: pattern.sidechainDuck,
          });
        }
      });
    }

    for (const ev of pattern.pianoEvents) {
      if (ev.startStep >= loopSteps) continue;
      const startTime = loopStart + ev.startStep * stepSec;
      synth.playTimedNote(
        ev.midi,
        pattern.voice,
        ev.velocity,
        startTime,
        ev.durationSteps * stepSec
      );
    }
  }

  const rendered = await offline.startRendering();
  return encodeWav16BitStereo(rendered);
}
