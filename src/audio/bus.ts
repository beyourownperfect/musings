import {
  createNoiseBuffer,
  createSaturationCurve,
  createStudioImpulse,
  createVinylCrackleBuffer,
} from './impulse.ts';

export interface StudioBus {
  drumsInput: GainNode;
  bassDuckInput: GainNode;
  keysInput: GainNode;
  reverbSend: GainNode;
  delaySend: GainNode;
  noiseBuffer: AudioBuffer;
  analyser: AnalyserNode | null;
  masterGain: GainNode;
  triggerSidechain: (time: number, amount: number) => void;
  setMix: (opts: {
    masterVolume: number;
    drive: number;
    reverbMix: number;
    delayMix: number;
    djFilter: number;
    vinylCrackle: number;
    bpm: number;
  }) => void;
  setVinylRunning: (running: boolean) => void;
  dispose: () => void;
}

export function createStudioBus(
  ctx: BaseAudioContext,
  opts: { withAnalyser: boolean; destination?: AudioNode }
): StudioBus {
  const noiseBuffer = createNoiseBuffer(ctx, 2.0);
  const impulse = createStudioImpulse(ctx, 1.9, 2.6);
  const vinylBuf = createVinylCrackleBuffer(ctx, 6.0);

  // Inputs
  const drumsInput = ctx.createGain();
  drumsInput.gain.value = 0.95;

  const bassDuckInput = ctx.createGain();
  bassDuckInput.gain.value = 0.95;

  const keysInput = ctx.createGain();
  keysInput.gain.value = 0.9;

  // Drum Bus Compressor — slow-ish attack lets kick transients punch through!
  const drumComp = ctx.createDynamicsCompressor();
  drumComp.threshold.value = -16;
  drumComp.knee.value = 10;
  drumComp.ratio.value = 3.5;
  drumComp.attack.value = 0.018;
  drumComp.release.value = 0.14;

  // Warm soft-clip tape saturator (4x oversample prevents aliasing)
  const saturator = ctx.createWaveShaper();
  saturator.curve = createSaturationCurve(0.28);
  saturator.oversample = '4x';

  // Sidechain duck gain node for 808 sub
  const duckGain = ctx.createGain();
  duckGain.gain.value = 1.0;

  // Keys subtle high-pass so chords never fight the 808 sub
  const keysHpf = ctx.createBiquadFilter();
  keysHpf.type = 'highpass';
  keysHpf.frequency.value = 95;
  keysHpf.Q.value = 0.65;

  // Reverb send/return
  const reverbSend = ctx.createGain();
  reverbSend.gain.value = 0.28;
  const convolver = ctx.createConvolver();
  convolver.buffer = impulse;
  const reverbTone = ctx.createBiquadFilter();
  reverbTone.type = 'lowpass';
  reverbTone.frequency.value = 4600;
  const reverbReturn = ctx.createGain();
  reverbReturn.gain.value = 0.65;

  // Tempo-synced ping-pong tape delay
  const delaySend = ctx.createGain();
  delaySend.gain.value = 0.18;
  const delayL = ctx.createDelay(1.5);
  const delayR = ctx.createDelay(1.5);
  delayL.delayTime.value = 0.375;
  delayR.delayTime.value = 0.25;
  const delayFbL = ctx.createGain();
  const delayFbR = ctx.createGain();
  delayFbL.gain.value = 0.34;
  delayFbR.gain.value = 0.3;
  const delayFilter = ctx.createBiquadFilter();
  delayFilter.type = 'lowpass';
  delayFilter.frequency.value = 2600;
  const panL = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  const panR = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  if (panL) panL.pan.value = -0.58;
  if (panR) panR.pan.value = 0.58;

  // DJ Low-Pass / Verse Filter (sweepable live!)
  const djFilter = ctx.createBiquadFilter();
  djFilter.type = 'lowpass';
  djFilter.frequency.value = 20000;
  djFilter.Q.value = 0.85;

  // Sub-rumble HPF
  const rumbleHpf = ctx.createBiquadFilter();
  rumbleHpf.type = 'highpass';
  rumbleHpf.frequency.value = 30;
  rumbleHpf.Q.value = 0.7;

  // Vinyl Crackle loop (only connected during playback or subtle ambience)
  const vinylGain = ctx.createGain();
  vinylGain.gain.value = 0;
  let vinylSource: AudioBufferSourceNode | null = null;
  const vinylFilter = ctx.createBiquadFilter();
  vinylFilter.type = 'bandpass';
  vinylFilter.frequency.value = 2800;
  vinylFilter.Q.value = 0.5;

  // Master Volume & True-Peak Safety Limiter (-1 dBFS)
  const masterGain = ctx.createGain();
  masterGain.gain.value = 0.82;

  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -1.5;
  limiter.knee.value = 0;
  limiter.ratio.value = 18;
  limiter.attack.value = 0.002;
  limiter.release.value = 0.075;

  const analyser = opts.withAnalyser && 'createAnalyser' in ctx
    ? (ctx as AudioContext).createAnalyser()
    : null;
  if (analyser) {
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.78;
  }

  // Wire drum path
  drumsInput.connect(drumComp);
  drumComp.connect(saturator);
  saturator.connect(djFilter);

  // Wire 808 path through sidechain duck directly to filter (clean un-squashed sub!)
  bassDuckInput.connect(duckGain);
  duckGain.connect(djFilter);

  // Wire keys path
  keysInput.connect(keysHpf);
  keysHpf.connect(djFilter);

  // Wire reverb send
  reverbSend.connect(convolver);
  convolver.connect(reverbTone);
  reverbTone.connect(reverbReturn);
  reverbReturn.connect(djFilter);

  // Wire ping-pong delay send
  delaySend.connect(delayFilter);
  delayFilter.connect(delayL);
  delayL.connect(delayFbL);
  delayFbL.connect(delayR);
  delayR.connect(delayFbR);
  delayFbR.connect(delayL);

  if (panL && panR) {
    delayL.connect(panL);
    delayR.connect(panR);
    panL.connect(djFilter);
    panR.connect(djFilter);
  } else {
    delayL.connect(djFilter);
    delayR.connect(djFilter);
  }

  // Wire vinyl crackle
  vinylFilter.connect(vinylGain);
  vinylGain.connect(rumbleHpf);

  // Master chain
  djFilter.connect(rumbleHpf);
  rumbleHpf.connect(masterGain);
  masterGain.connect(limiter);

  const outDest = opts.destination ?? ctx.destination;
  if (analyser) {
    limiter.connect(analyser);
    analyser.connect(outDest);
  } else {
    limiter.connect(outDest);
  }

  const startVinyl = () => {
    if (vinylSource) return;
    vinylSource = ctx.createBufferSource();
    vinylSource.buffer = vinylBuf;
    vinylSource.loop = true;
    vinylSource.connect(vinylFilter);
    vinylSource.start();
  };

  const stopVinyl = () => {
    if (!vinylSource) return;
    try {
      vinylSource.stop();
      vinylSource.disconnect();
    } catch {
      // ignore already stopped
    }
    vinylSource = null;
  };

  let lastDrive = 0.28;
  let lastVinylTarget = 0;

  return {
    drumsInput,
    bassDuckInput,
    keysInput,
    reverbSend,
    delaySend,
    noiseBuffer,
    analyser,
    masterGain,
    triggerSidechain(time: number, amount: number) {
      if (amount <= 0.01) return;
      const depth = Math.max(0.18, 1 - amount * 0.72);
      const g = duckGain.gain;
      g.cancelScheduledValues(time);
      g.setValueAtTime(1.0, time);
      g.linearRampToValueAtTime(depth, time + 0.008);
      g.exponentialRampToValueAtTime(1.0, time + 0.16);
    },
    setMix({ masterVolume, drive, reverbMix, delayMix, djFilter: filterVal, vinylCrackle, bpm }) {
      const now = ctx.currentTime;
      masterGain.gain.setTargetAtTime(masterVolume, now, 0.02);
      reverbSend.gain.setTargetAtTime(reverbMix * 0.85, now, 0.03);
      delaySend.gain.setTargetAtTime(delayMix * 0.65, now, 0.03);

      // Exponential sweep from 240Hz warm verse underwater -> 20kHz open
      const clampedF = Math.max(0, Math.min(1, filterVal));
      const freq = 240 * Math.pow(20000 / 240, clampedF);
      djFilter.frequency.setTargetAtTime(freq, now, 0.025);
      djFilter.Q.setTargetAtTime(clampedF < 0.92 ? 2.4 : 0.7, now, 0.03);

      if (Math.abs(drive - lastDrive) > 0.015) {
        lastDrive = drive;
        saturator.curve = createSaturationCurve(drive);
      }

      // Sync delay to dotted 8th & quarter note
      const beatSec = 60 / Math.max(50, Math.min(200, bpm));
      delayL.delayTime.setTargetAtTime(Math.min(1.4, beatSec * 0.75), now, 0.05);
      delayR.delayTime.setTargetAtTime(Math.min(1.4, beatSec * 0.5), now, 0.05);

      lastVinylTarget = vinylCrackle * 0.24;
      if (vinylSource) {
        vinylGain.gain.setTargetAtTime(lastVinylTarget, now, 0.06);
      }
    },
    setVinylRunning(running: boolean) {
      const now = ctx.currentTime;
      if (running && lastVinylTarget > 0.002) {
        startVinyl();
        vinylGain.gain.setTargetAtTime(lastVinylTarget, now, 0.12);
      } else {
        vinylGain.gain.setTargetAtTime(0, now, 0.08);
        if (!running) {
          stopVinyl();
        }
      }
    },
    dispose() {
      stopVinyl();
      drumsInput.disconnect();
      bassDuckInput.disconnect();
      keysInput.disconnect();
      limiter.disconnect();
    },
  };
}
