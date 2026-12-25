/**
 * Generates a smooth, warm stereo convolution reverb impulse response procedurally.
 * Zero external download, damped high end so tails sound like a real studio room.
 */
export function createStudioImpulse(
  ctx: BaseAudioContext,
  durationSec = 1.9,
  decay = 2.6
): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * durationSec);
  const impulse = ctx.createBuffer(2, length, sampleRate);

  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    let lpState = 0;
    const preDelaySamples = Math.floor(sampleRate * (ch === 0 ? 0.011 : 0.015));

    for (let i = 0; i < length; i++) {
      if (i < preDelaySamples) {
        data[i] = 0;
        continue;
      }
      const pos = (i - preDelaySamples) / (length - preDelaySamples);
      const env = Math.pow(1 - pos, decay);
      // Warm white noise with gentle one-pole low-pass damping that darkens over time
      const white = Math.random() * 2 - 1;
      const coeff = 0.28 * (1 - pos * 0.55) + 0.05;
      lpState += coeff * (white - lpState);

      // Subtle early-reflection taps for natural room depth
      let early = 0;
      if (i === Math.floor(sampleRate * 0.023)) early = ch === 0 ? 0.35 : 0.2;
      if (i === Math.floor(sampleRate * 0.041)) early = ch === 0 ? 0.18 : 0.32;
      if (i === Math.floor(sampleRate * 0.067)) early = 0.14;

      data[i] = (lpState * env * 0.78 + early) * (pos < 0.02 ? pos / 0.02 : 1);
    }
  }
  return impulse;
}

/** Creates a shared white noise buffer (2 seconds) for snares, hats, claps & shakers. */
export function createNoiseBuffer(ctx: BaseAudioContext, seconds = 2.0): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buf;
}

/** Creates a gentle analog-style vinyl crackle buffer with sparse micro-pops. */
export function createVinylCrackleBuffer(ctx: BaseAudioContext, seconds = 6.0): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    let hissLp = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      hissLp = hissLp * 0.92 + white * 0.08;
      // Sparse vinyl dust pop
      const r = Math.random();
      const pop = r > 0.99965 ? (Math.random() * 2 - 1) * 0.95 : r > 0.9985 ? (Math.random() * 2 - 1) * 0.2 : 0;
      data[i] = hissLp * 0.16 + pop;
    }
  }
  return buf;
}

/** Generates a warm soft-clipping tanh saturation curve. */
export function createSaturationCurve(driveAmount = 0.3): Float32Array<ArrayBuffer> {
  const samples = 1024;
  const curve = new Float32Array(new ArrayBuffer(samples * 4));
  const k = 1 + Math.max(0, Math.min(1, driveAmount)) * 8.5;
  const norm = Math.tanh(k);
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / (samples - 1) - 1;
    // Slight asymmetric harmonic bias gives subtle tube/tape even harmonics
    curve[i] = (Math.tanh(k * (x + 0.03 * x * x)) / norm) * 0.96;
  }
  return curve;
}
