import type { Beat, Lane } from '../music/beat.ts';
import type { LoopId } from '../music/loops.ts';
import type { InstrumentId, KitId } from '../music/sounds.ts';
import { INSTRUMENTS } from '../music/sounds.ts';
import { GUITAR_STRINGS, type GuitarShape } from '../music/theory.ts';
import { createMixer, type Mixer } from './mixer.ts';
import { loadPack, type SampleBank } from './samples.ts';
import { playStep, stepSeconds, type MutedParts } from './sequencer.ts';
import { endVoice, playDrum, playNote, type Voice } from './voices.ts';

const LOOKAHEAD_SECONDS = 0.16;
const TICK_MS = 40;

export interface PlayerSnapshot {
  playing: boolean;
  /** Set while the first sounds are being fetched. */
  loading: boolean;
  /** The Keys instruments come in a second, larger file. */
  instrumentsReady: boolean;
  error: string | null;
  /** Steps since play was pressed, or -1. */
  position: number;
  metronome: boolean;
  /** The count the metronome is on, 0 to 3, or -1 while it is off. */
  click: number;
  /** The metronome's own speed when it runs alone. null follows the beat. */
  metronomeBpm: number | null;
}

const STOPPED: PlayerSnapshot = {
  playing: false,
  loading: false,
  instrumentsReady: false,
  error: null,
  position: -1,
  metronome: false,
  click: -1,
  metronomeBpm: null,
};

/** A step that has just been scheduled. */
export interface StepEvent {
  n: number;
  time: number;
  beat: Beat;
}

/** Your own audio file, played in place of a beat. */
export interface OwnTrack {
  name: string;
  url: string;
  bpm: number;
}

/** Plays beats and live notes. React reads it with useSyncExternalStore. */
export class Player {
  /** Asked for on every step, so edits are heard at once. */
  getBeat: (() => Beat) | null = null;
  getMutes: () => MutedParts = () => ({});

  private snapshot = STOPPED;
  private readonly listeners = new Set<() => void>();
  private readonly stepListeners = new Set<(event: StepEvent) => void>();

  private ctx: AudioContext | null = null;
  private mixer: Mixer | null = null;
  private readonly bank: SampleBank = new Map();
  private core: Promise<void> | null = null;
  private instruments: Promise<void> | null = null;
  private readonly loops = new Map<LoopId, Promise<void>>();
  /** The last beat that was scheduled. It carries on while the next one's loop is fetched. */
  private sounding: Beat | null = null;

  private timer: number | undefined;
  private clickTimer: number | undefined;
  /** Changes when clicks stop, so late timers from before are ignored. */
  private clickRun = 0;
  private run = 0;
  private nextStep = 0;
  private nextTime = 0;

  private track: { info: OwnTrack; audio: HTMLAudioElement } | null = null;
  private chordVoices: Array<Voice | null> = [];
  private strings: Array<Voice | null> = [];

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = (): PlayerSnapshot => this.snapshot;

  onStep(listener: (event: StepEvent) => void): () => void {
    this.stepListeners.add(listener);
    return () => this.stepListeners.delete(listener);
  }

  private update(patch: Partial<PlayerSnapshot>): void {
    this.snapshot = { ...this.snapshot, ...patch };
    this.listeners.forEach((listener) => listener());
  }

  // ---------- loading ----------

  private openAudio(): { ctx: AudioContext; mixer: Mixer } {
    if (!this.ctx || !this.mixer) {
      this.ctx = new AudioContext();
      this.mixer = createMixer(this.ctx);
    }
    void this.ctx.resume();
    return { ctx: this.ctx, mixer: this.mixer };
  }

  private async loadCore(): Promise<boolean> {
    const { ctx } = this.openAudio();
    if (!this.core) {
      this.update({ loading: true, error: null });
      this.core = loadPack(ctx, this.bank, './sounds/core.json');
      this.core.catch(() => {
        this.core = null;
      });
    }
    try {
      await this.core;
      this.update({ loading: false });
      this.loadInstruments().catch(() => undefined);
      return true;
    } catch {
      this.update({ loading: false, error: 'The sounds could not load. Check your connection and press Play again.' });
      return false;
    }
  }

  private loadInstruments(): Promise<void> {
    const { ctx } = this.openAudio();
    if (!this.instruments) {
      this.instruments = loadPack(ctx, this.bank, './sounds/keys.json').then(() =>
        this.update({ instrumentsReady: true, error: null })
      );
      this.instruments.catch(() => {
        this.instruments = null;
        this.update({ error: 'The instruments could not load. Check your connection and try again.' });
      });
    }
    return this.instruments;
  }

  /** Fetches a beat's loop. Only two are kept, because a decoded loop is large for a phone. */
  private async loadLoop({ loop }: Beat): Promise<boolean> {
    if (!loop || this.bank.has(`loop_${loop}`)) return true;
    const { ctx } = this.openAudio();
    let loading = this.loops.get(loop);
    if (!loading) {
      this.update({ loading: true, error: null });
      loading = loadPack(ctx, this.bank, `./sounds/loops/${loop}.json`);
      this.loops.set(loop, loading);
    }
    try {
      await loading;
      for (const old of this.loops.keys()) {
        if (old === loop || old === this.sounding?.loop || old === this.getBeat?.().loop) continue;
        this.loops.delete(old);
        this.bank.delete(`loop_${old}`);
      }
      this.update({ loading: false });
      return true;
    } catch {
      this.loops.delete(loop);
      this.update({ loading: false, error: 'That beat could not load. Check your connection and try again.' });
      return false;
    }
  }

  /** The chosen beat, or the one before it until the chosen one's loop has arrived. */
  private beatToPlay(run: number): Beat | null {
    const wanted = this.getBeat?.();
    if (!wanted) return null;
    if (wanted.loop && !this.bank.has(`loop_${wanted.loop}`)) {
      if (!this.loops.has(wanted.loop)) {
        void this.loadLoop(wanted).then((ok) => {
          if (!ok && run === this.run) this.stop();
        });
      }
      return this.sounding;
    }
    this.sounding = wanted;
    return wanted;
  }

  /** Opens audio and fetches the instruments. Call it from a tap or key press. */
  async prepareInstruments(): Promise<boolean> {
    if (this.snapshot.instrumentsReady) {
      this.openAudio();
      return true;
    }
    if (!(await this.loadCore())) return false;
    try {
      await this.loadInstruments();
      return true;
    } catch {
      return false;
    }
  }

  // ---------- transport ----------

  async play(): Promise<void> {
    if (this.snapshot.playing) return;
    const run = ++this.run;
    this.stopClicks();
    this.update({ playing: true, position: -1, error: null });
    if (this.track) {
      await this.playTrack(run);
      return;
    }
    const beat = this.getBeat?.();
    const ready = (await this.loadCore()) && (!beat || (await this.loadLoop(beat)));
    if (run !== this.run) return;
    if (!ready || !this.ctx) {
      this.update({ playing: false });
      return;
    }
    this.sounding = null;
    this.nextStep = 0;
    this.nextTime = this.ctx.currentTime + 0.08;
    this.timer = window.setInterval(() => this.schedule(run), TICK_MS);
    this.schedule(run);
  }

  stop(): void {
    this.run++;
    window.clearInterval(this.timer);
    if (this.track) {
      this.track.audio.pause();
      this.track.audio.currentTime = 0;
    }
    this.update({ playing: false, loading: false, position: -1 });
    if (this.snapshot.metronome) this.startClicks();
  }

  toggle(): void {
    if (this.snapshot.playing) this.stop();
    else void this.play();
  }

  private schedule(run: number): void {
    const { ctx, mixer, bank } = this;
    if (!ctx || !mixer || !this.getBeat) return;
    // After the tab has been asleep, carry on from now instead of rushing through missed steps.
    if (this.nextTime < ctx.currentTime - 0.3) this.nextTime = ctx.currentTime + 0.05;
    while (this.nextTime < ctx.currentTime + LOOKAHEAD_SECONDS) {
      const beat = this.beatToPlay(run);
      if (!beat) return;
      const event = { n: this.nextStep, time: this.nextTime, beat };
      playStep({ ctx, mixer, bank }, beat, event.n, event.time, this.getMutes());
      if (this.snapshot.metronome && event.n % 4 === 0) this.click((event.n / 4) % 4, event.time);
      this.stepListeners.forEach((listener) => listener(event));
      window.setTimeout(
        () => {
          if (run === this.run) this.update({ position: event.n });
        },
        Math.max(0, (event.time - ctx.currentTime) * 1000)
      );
      this.nextTime += stepSeconds(beat.bpm);
      this.nextStep++;
    }
  }

  // ---------- metronome ----------

  /** Clicks along with the band, or alone while the band is stopped. */
  setMetronome(on: boolean): void {
    if (on === this.snapshot.metronome) return;
    this.stopClicks();
    this.update({ metronome: on });
    if (on && !this.snapshot.playing) this.startClicks();
  }

  /** Heard from the next click. While the band plays, the clicks keep to the beat instead. */
  setMetronomeBpm(bpm: number): void {
    this.update({ metronomeBpm: bpm });
  }

  private startClicks(): void {
    const { ctx } = this.openAudio();
    let count = 0;
    let time = ctx.currentTime + 0.08;
    const schedule = (): void => {
      if (time < ctx.currentTime - 0.3) time = ctx.currentTime + 0.05;
      while (time < ctx.currentTime + LOOKAHEAD_SECONDS) {
        this.click(count, time);
        count = (count + 1) % 4;
        time += 60 / (this.snapshot.metronomeBpm ?? this.getBeat?.().bpm ?? 90);
      }
    };
    this.clickTimer = window.setInterval(schedule, TICK_MS);
    schedule();
  }

  private stopClicks(): void {
    window.clearInterval(this.clickTimer);
    this.clickRun++;
    this.update({ click: -1 });
  }

  /** One short tick, higher on the first count of the bar. */
  private click(count: number, time: number): void {
    const { ctx } = this;
    if (!ctx) return;
    const tone = ctx.createOscillator();
    const gain = ctx.createGain();
    tone.type = 'triangle';
    tone.frequency.value = count === 0 ? 1760 : 1175;
    gain.gain.setValueAtTime(count === 0 ? 0.5 : 0.32, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.05);
    tone.connect(gain).connect(ctx.destination);
    tone.start(time);
    tone.stop(time + 0.06);
    const run = this.clickRun;
    window.setTimeout(
      () => {
        if (run === this.clickRun && this.snapshot.metronome) this.update({ click: count });
      },
      Math.max(0, (time - ctx.currentTime) * 1000)
    );
  }

  /** The step, counted from the start, that is nearest to a moment in audio time. */
  stepAt(time: number, bpm: number): number {
    return Math.round(this.nextStep - (this.nextTime - time) / stepSeconds(bpm));
  }

  get now(): number {
    return this.ctx?.currentTime ?? 0;
  }

  // ---------- your own audio file ----------

  setTrack(info: OwnTrack | null): void {
    if (info && this.track?.info.url === info.url) {
      this.track.info = info;
      return;
    }
    if (this.track || info) this.stop();
    this.track = null;
    if (!info) return;
    const audio = new Audio(info.url);
    audio.loop = true;
    this.track = { info, audio };
  }

  private async playTrack(run: number): Promise<void> {
    const { track } = this;
    if (!track) return;
    try {
      await track.audio.play();
    } catch {
      if (run === this.run) this.update({ playing: false, error: 'That file could not be played. Try an MP3 or WAV.' });
      return;
    }
    if (run !== this.run) return;
    this.timer = window.setInterval(() => {
      const position = Math.floor(track.audio.currentTime / stepSeconds(track.info.bpm));
      if (position !== this.snapshot.position) this.update({ position });
    }, TICK_MS);
  }

  // ---------- playing by hand ----------

  async tapDrum(kit: KitId, lane: Lane): Promise<void> {
    if (!(await this.loadCore()) || !this.ctx || !this.mixer) return;
    playDrum(this.ctx, this.mixer, this.bank, kit, lane, this.ctx.currentTime + 0.01, 1);
  }

  /** Starts a note that rings until releaseNote. Resolves to null if the sounds are not there. */
  async startNote(instrument: InstrumentId, midi: number, loudness: number): Promise<Voice | null> {
    if (!(await this.prepareInstruments()) || !this.ctx || !this.mixer) return null;
    return playNote(this.ctx, this.mixer.live, this.bank, {
      instrument,
      midi,
      loudness,
      time: this.ctx.currentTime + 0.003,
    });
  }

  releaseNote(voice: Voice | null, instrument: InstrumentId): void {
    if (this.ctx) endVoice(voice, this.ctx.currentTime, INSTRUMENTS[instrument].release);
  }

  /** Plays a chord and lets the last one go, the way a pianist lifts their fingers. */
  playChord(instrument: InstrumentId, notes: readonly number[], loudness: number, time = this.now + 0.004): void {
    const { ctx, mixer, bank } = this;
    if (!ctx || !mixer) return;
    this.chordVoices.forEach((voice) => endVoice(voice, time + 0.03, 0.12));
    this.chordVoices = notes.map((midi, i) =>
      playNote(ctx, mixer.live, bank, {
        instrument,
        midi,
        time: time + i * 0.007 + Math.random() * 0.005,
        loudness: loudness * (0.94 + Math.random() * 0.1),
      })
    );
  }

  strum(shape: GuitarShape, direction: 'down' | 'up', loudness: number, time = this.now + 0.004): void {
    const { ctx, mixer, bank } = this;
    if (!ctx || !mixer) return;
    const played = shape.flatMap((fret, string) => (fret === null ? [] : [{ string, fret }]));
    // An up-strum usually catches only the thinner strings.
    const order = direction === 'up' ? played.reverse().slice(0, 4) : played;
    const gap = direction === 'up' ? 0.011 : 0.016;
    order.forEach(({ string, fret }, i) => {
      const at = time + i * gap * (0.85 + Math.random() * 0.3);
      endVoice(this.strings[string], at, 0.02);
      this.strings[string] = playNote(ctx, mixer.live, bank, {
        instrument: 'acoustic',
        midi: GUITAR_STRINGS[string]! + fret,
        time: at,
        loudness: loudness * (0.92 - i * 0.035 + Math.random() * 0.07),
      });
    });
    shape.forEach((fret, string) => {
      if (fret !== null) return;
      endVoice(this.strings[string], time, 0.03);
      this.strings[string] = null;
    });
  }

  pluck(shape: GuitarShape, string: number): void {
    const { ctx, mixer, bank } = this;
    const fret = shape[string];
    if (!ctx || !mixer || fret === null || fret === undefined) return;
    const time = ctx.currentTime + 0.003;
    endVoice(this.strings[string], time, 0.02);
    this.strings[string] = playNote(ctx, mixer.live, bank, {
      instrument: 'acoustic',
      midi: GUITAR_STRINGS[string]! + fret,
      time,
      loudness: 0.8,
    });
  }

  /** Every sound a beat needs, for exporting it. */
  async getSamples(beat: Beat): Promise<SampleBank | null> {
    const ready = (await this.prepareInstruments()) && (await this.loadLoop(beat));
    return ready ? this.bank : null;
  }
}
