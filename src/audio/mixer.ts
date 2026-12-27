import { LANES, type Lane } from '../music/beat.ts';

const LANE_PAN: Record<Lane, number> = {
  kick: 0,
  snare: 0.04,
  hat: 0.22,
  openHat: 0.25,
  clap: 0.34,
  percHigh: -0.32,
  percLow: -0.12,
};

/** The mixing desk: where each sound goes in, and the controls a beat can move. */
export interface Mixer {
  lanes: Record<Lane, AudioNode>;
  record: BiquadFilterNode;
  chords: AudioNode;
  lead: AudioNode;
  bass: AudioNode;
  /** What the player performs by hand. */
  live: AudioNode;
  /** Vinyl crackle goes straight here. */
  master: GainNode;
  /** Dips briefly on every kick, so the kick is heard through the record. */
  duck: GainNode;
  roomSend: GainNode;
  echoSend: GainNode;
  echoDelay: DelayNode;
  muffle: BiquadFilterNode;
  crackle: AudioBuffer;
}

export function createMixer(ctx: BaseAudioContext): Mixer {
  const gain = (value: number): GainNode => {
    const node = ctx.createGain();
    node.gain.value = value;
    return node;
  };
  const lowpass = (frequency: number): BiquadFilterNode => {
    const node = ctx.createBiquadFilter();
    node.type = 'lowpass';
    node.Q.value = 0.4;
    node.frequency.value = frequency;
    return node;
  };

  // Output: master, muffle, gentle compression, then soft clipping like a tape machine.
  const master = gain(0.8);
  const muffle = lowpass(18000);
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -12;
  compressor.ratio.value = 2.4;
  compressor.attack.value = 0.012;
  compressor.release.value = 0.2;
  const tape = ctx.createWaveShaper();
  tape.curve = tapeCurve();
  tape.oversample = '2x';
  master.connect(muffle).connect(compressor).connect(tape).connect(ctx.destination);

  // Reverb
  const room = ctx.createConvolver();
  room.buffer = roomImpulse(ctx);
  const roomSend = gain(0);
  roomSend.connect(room).connect(master);

  // Echo
  const echoSend = gain(0);
  const echoDelay = ctx.createDelay(2);
  const echoTone = lowpass(2200);
  const echoRepeat = gain(0.34);
  echoSend.connect(echoDelay).connect(echoTone).connect(echoRepeat).connect(echoDelay);
  echoTone.connect(master);

  const drums = gain(1);
  drums.connect(master);
  const drumRoom = gain(0.16);
  drums.connect(drumRoom).connect(roomSend);
  const lanes = {} as Record<Lane, AudioNode>;
  for (const lane of LANES) {
    const pan = ctx.createStereoPanner();
    pan.pan.value = LANE_PAN[lane];
    pan.connect(drums);
    lanes[lane] = pan;
  }

  const duck = gain(1);
  duck.connect(master);
  const record = lowpass(18000);
  record.connect(duck);
  const chords = lowpass(9000);
  chords.connect(duck);
  chords.connect(roomSend);

  const lead = lowpass(9000);
  lead.connect(master);
  lead.connect(roomSend);
  lead.connect(echoSend);

  const bass = gain(1);
  bass.connect(master);

  const live = gain(0.9);
  live.connect(master);
  live.connect(echoSend);
  live.connect(gain(0.16)).connect(room);

  return {
    lanes,
    record,
    chords,
    lead,
    bass,
    live,
    master,
    duck,
    roomSend,
    echoSend,
    echoDelay,
    muffle,
    crackle: vinylCrackle(ctx),
  };
}

function tapeCurve(): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(2049);
  for (let i = 0; i < curve.length; i++) curve[i] = Math.tanh((i / 1024 - 1) * 1.15) * 1.02;
  return curve;
}

function roomImpulse(ctx: BaseAudioContext): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * 1.6);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    let smooth = 0;
    for (let i = 0; i < length; i++) {
      smooth += (Math.random() * 2 - 1 - smooth) * 0.45;
      const fadeIn = i < 500 ? i / 500 : 1;
      data[i] = smooth * Math.pow(1 - i / length, 3.4) * fadeIn;
    }
  }
  return buffer;
}

function vinylCrackle(ctx: BaseAudioContext): AudioBuffer {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let hum = 0;
  for (let i = 0; i < data.length; i++) {
    hum = hum * 0.97 + (Math.random() * 2 - 1) * 0.03;
    const pop = Math.random() < 0.00018 ? (Math.random() * 2 - 1) * 0.3 : 0;
    data[i] = hum * 0.04 + pop;
  }
  return buffer;
}
