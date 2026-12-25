import {
  getBassMidi,
  getHumanizeOffsetSec,
  getStepDurationSec,
  getSwingOffsetSec,
  isTrackAudible,
  STEPS_PER_BAR,
  VELOCITY_GAIN,
  type InstrumentVoice,
  type PatternState,
  type TrackId,
} from '../domain/beat.ts';
import { createStudioBus, type StudioBus } from './bus.ts';
import { createDrumSynth, type DrumSynth } from './drums.ts';
import { createInstrumentSynth, type InstrumentSynth } from './instruments.ts';
import {
  createEmptySampleBank,
  loadSampleBankIntoContext,
  type LoadedSampleBank,
} from './sampleBank.ts';

export interface SchedulerCue {
  step: number;
  bar: number;
  beatInBar: number;
  time: number;
  isKick: boolean;
  isSnare: boolean;
  globalBar: number;
}

const LOOKAHEAD_MS = 25;
const SCHEDULE_AHEAD_SEC = 0.12;

function inferKitStyle(name: string, bpm: number): 'vintage' | 'bounce' | 'trap' {
  const lower = name.toLowerCase();
  if (lower.includes('trap') || lower.includes('drill') || bpm >= 125) return 'trap';
  if (lower.includes('gully') || lower.includes('cypher')) return 'bounce';
  return 'vintage';
}

export class MusingsAudioEngine {
  private ctx: AudioContext | null = null;
  private bus: StudioBus | null = null;
  private drums: DrumSynth | null = null;
  private synth: InstrumentSynth | null = null;
  private sampleBank: LoadedSampleBank = createEmptySampleBank();

  private isPlaying = false;
  private timerId: number | null = null;
  private currentStep = 0;
  private globalBarCount = 0;
  private nextStepTime = 0;
  private patternGetter: () => PatternState;
  private cueQueue: SchedulerCue[] = [];
  private meterData: Uint8Array<ArrayBuffer> = new Uint8Array(new ArrayBuffer(128));
  private countInRemaining = 0;
  private onCountInTick?: (beat: number) => void;
  private onTransportStart?: () => void;
  private onSampleStatus?: (status: {
    drumsReady: boolean;
    pianoReady: boolean;
    guitarReady: boolean;
  }) => void;

  constructor(
    patternGetter: () => PatternState,
    onSampleStatus?: (status: {
      drumsReady: boolean;
      pianoReady: boolean;
      guitarReady: boolean;
    }) => void
  ) {
    this.patternGetter = patternGetter;
    this.onSampleStatus = onSampleStatus;
  }

  public get currentTime(): number {
    return this.ctx?.currentTime ?? 0;
  }

  public get running(): boolean {
    return this.isPlaying;
  }

  public async ensureContext(): Promise<AudioContext> {
    if (!this.ctx) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtor({ latencyHint: 'interactive' });

      const nav = navigator as unknown as { audioSession?: { type: string } };
      if (nav.audioSession) {
        try {
          nav.audioSession.type = 'playback';
        } catch {
          // unsupported browser
        }
      }

      this.bus = createStudioBus(this.ctx, { withAnalyser: true });
      this.drums = createDrumSynth(this.ctx, this.bus, this.sampleBank);
      this.synth = createInstrumentSynth(this.ctx, this.bus, this.sampleBank);
      if (this.bus.analyser) {
        this.meterData = new Uint8Array(
          new ArrayBuffer(this.bus.analyser.frequencyBinCount)
        );
      }
      this.syncMix();

      // Begin lazy-loading real acoustic Yamaha C5 piano + CC0 vintage drums immediately!
      void loadSampleBankIntoContext(this.ctx, this.sampleBank, (st) => {
        this.onSampleStatus?.(st);
      });
    }

    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
    return this.ctx;
  }

  public syncMix(): void {
    if (!this.bus) return;
    const p = this.patternGetter();
    this.bus.setMix({
      masterVolume: p.masterVolume,
      drive: p.drive,
      reverbMix: p.reverbMix,
      delayMix: p.delayMix,
      djFilter: p.djFilter,
      vinylCrackle: p.vinylCrackle,
      bpm: p.bpm,
    });
  }

  public async start(opts?: {
    withCountIn?: boolean;
    onCountInTick?: (beat: number) => void;
    onTransportStart?: () => void;
  }): Promise<void> {
    const ctx = await this.ensureContext();
    this.stop();
    this.syncMix();
    this.drums?.reset();
    this.currentStep = 0;
    this.globalBarCount = 0;
    this.cueQueue = [];
    this.countInRemaining = opts?.withCountIn ? 4 : 0;
    this.onCountInTick = opts?.onCountInTick;
    this.onTransportStart = opts?.onTransportStart;
    this.nextStepTime = ctx.currentTime + 0.04;
    this.isPlaying = true;
    this.bus?.setVinylRunning(true);

    this.timerId = window.setInterval(() => this.schedulerTick(), LOOKAHEAD_MS);
    this.schedulerTick();
  }

  public stop(): void {
    this.isPlaying = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    this.bus?.setVinylRunning(false);
    this.synth?.allNotesOff();
    this.cueQueue = [];
    this.countInRemaining = 0;
  }

  public drainReadyCues(cueOffsetMs = 0): SchedulerCue[] {
    if (!this.ctx || this.cueQueue.length === 0) return [];
    const targetTime = this.ctx.currentTime - cueOffsetMs / 1000;
    const ready: SchedulerCue[] = [];
    while (this.cueQueue.length > 0 && this.cueQueue[0]!.time <= targetTime) {
      ready.push(this.cueQueue.shift()!);
    }
    return ready;
  }

  public getLiveBarProgress(cueOffsetMs = 0): {
    step: number;
    bar: number;
    barProgress: number;
    globalBar: number;
  } | null {
    if (!this.isPlaying || !this.ctx) return null;
    const p = this.patternGetter();
    const stepSec = getStepDurationSec(p.bpm);
    const now = this.ctx.currentTime - cueOffsetMs / 1000;
    const stepsAhead = (this.nextStepTime - now) / stepSec;
    const totalSteps = p.bars * STEPS_PER_BAR;
    const rawStep =
      (((this.currentStep - stepsAhead) % totalSteps) + totalSteps) % totalSteps;
    const step = Math.floor(rawStep);
    const bar = Math.floor(step / STEPS_PER_BAR);
    const barProgress = ((rawStep % STEPS_PER_BAR) / STEPS_PER_BAR + 1) % 1;
    return { step, bar, barProgress, globalBar: this.globalBarCount };
  }

  public getMeterLevel(): number {
    const analyser = this.bus?.analyser;
    if (!analyser) return 0;
    analyser.getByteTimeDomainData(this.meterData);
    let sumSq = 0;
    for (let i = 0; i < this.meterData.length; i++) {
      const sample = ((this.meterData[i] ?? 128) - 128) / 128;
      sumSq += sample * sample;
    }
    const rms = Math.sqrt(sumSq / this.meterData.length);
    return Math.min(1, rms * 2.6);
  }

  /** Triggers a drum hit synchronously when AudioContext is already live. */
  public previewTrack(trackId: TrackId, velocity = 0.88): void {
    const fire = (ctx: AudioContext) => {
      const p = this.patternGetter();
      const track = p.tracks.find((t) => t.id === trackId);
      if (!track || !this.drums) return;
      this.drums.trigger(trackId, {
        time: ctx.currentTime,
        velocity,
        gain: track.gain,
        pitch: track.pitch,
        decay: track.decay,
        tone: track.tone,
        clapVariant: p.clapVariant,
        percVariant: p.percVariant,
        rootKey: p.rootKey,
        bassMidi: getBassMidi(p.rootKey, 0),
        bassDurationSec: getStepDurationSec(p.bpm) * 3.5,
        sidechainDuck: p.sidechainDuck,
        kitStyle: inferKitStyle(p.name, p.bpm),
      });
    };
    if (this.ctx && this.ctx.state === 'running') {
      fire(this.ctx);
      return;
    }
    void this.ensureContext().then(fire);
  }

  /** Fires a piano note synchronously when AudioContext is already running (prevents fast-tap noteOff race!). */
  public noteOn(
    midi: number,
    voice?: InstrumentVoice,
    velocity = 0.78,
    voiceId?: string
  ): void {
    const p = this.patternGetter();
    if (this.ctx && this.ctx.state === 'running' && this.synth) {
      this.synth.noteOn(midi, voice ?? p.voice, velocity, this.ctx.currentTime, voiceId);
      return;
    }
    void this.ensureContext().then((ctx) => {
      this.synth?.noteOn(midi, voice ?? p.voice, velocity, ctx.currentTime, voiceId);
    });
  }

  public noteOff(midi: number, voiceId?: string): void {
    if (!this.ctx) return;
    this.synth?.noteOff(midi, voiceId, this.ctx.currentTime);
  }

  public allNotesOff(): void {
    if (!this.ctx) return;
    this.synth?.allNotesOff(this.ctx.currentTime);
  }

  public playChord(
    midiNotes: number[],
    voice?: InstrumentVoice,
    velocity = 0.62,
    durationSec = 1.25,
    strumMs = 18
  ): void {
    const fire = (ctx: AudioContext) => {
      const p = this.patternGetter();
      const start = ctx.currentTime;
      midiNotes.forEach((m, i) => {
        this.synth?.playTimedNote(
          m,
          voice ?? p.voice,
          velocity * (0.94 + (i % 2) * 0.06),
          start + (i * strumMs) / 1000,
          durationSec
        );
      });
    };
    if (this.ctx && this.ctx.state === 'running') {
      fire(this.ctx);
      return;
    }
    void this.ensureContext().then(fire);
  }

  public getQuantizedPlayheadStep(): number {
    const p = this.patternGetter();
    const total = p.bars * STEPS_PER_BAR;
    const raw = this.getLiveBarProgress(0);
    if (!raw) return 0;
    const pos = raw.bar * STEPS_PER_BAR + raw.barProgress * STEPS_PER_BAR;
    return Math.round(pos) % total;
  }

  private playClick(time: number, accent: boolean): void {
    if (!this.ctx || !this.bus) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(accent ? 1240 : 820, time);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(accent ? 0.3 : 0.16, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.04);
    osc.connect(g);
    g.connect(this.bus.drumsInput);
    osc.start(time);
    osc.stop(time + 0.05);
  }

  private schedulerTick(): void {
    if (!this.ctx || !this.isPlaying) return;
    const p = this.patternGetter();
    const stepSec = getStepDurationSec(p.bpm);
    const totalSteps = p.bars * STEPS_PER_BAR;
    const kitStyle = inferKitStyle(p.name, p.bpm);

    while (this.nextStepTime < this.ctx.currentTime + SCHEDULE_AHEAD_SEC) {
      if (this.countInRemaining > 0) {
        const beatNum = 5 - this.countInRemaining;
        this.playClick(this.nextStepTime, beatNum === 1);
        this.onCountInTick?.(beatNum);
        this.countInRemaining -= 1;
        this.nextStepTime += stepSec * 4;
        if (this.countInRemaining === 0) {
          this.onTransportStart?.();
        }
        continue;
      }

      const stepIndex = this.currentStep % totalSteps;
      const swingSec = getSwingOffsetSec(stepIndex, p.bpm, p.swing);
      const baseTime = this.nextStepTime + swingSec;

      let stepHasKick = false;
      let stepHasSnare = false;

      p.tracks.forEach((track, trackIdx) => {
        if (!isTrackAudible(p.tracks, track.id)) return;
        const step = track.steps[stepIndex];
        if (!step || step.vel === 0) return;

        if (track.id === 'kick') stepHasKick = true;
        if (track.id === 'snare') stepHasSnare = true;

        const hum = getHumanizeOffsetSec(stepIndex, trackIdx, p.humanizeMs);
        const ratchet = step.ratchet || 1;
        const subStepSec = stepSec / ratchet;

        for (let r = 0; r < ratchet; r++) {
          const hitTime = Math.max(this.ctx!.currentTime, baseTime + hum + r * subStepSec);
          const rollScale = ratchet > 1 ? 0.65 + (r / ratchet) * 0.35 : 1;
          const vel = VELOCITY_GAIN[step.vel] * rollScale;
          this.drums?.trigger(track.id, {
            time: hitTime,
            velocity: vel,
            gain: track.gain,
            pitch: track.pitch,
            decay: track.decay,
            tone: track.tone,
            clapVariant: p.clapVariant,
            percVariant: p.percVariant,
            rootKey: p.rootKey,
            bassMidi: getBassMidi(p.rootKey, step.noteOffset ?? 0),
            bassSlide: Boolean(step.slide),
            bassDurationSec: stepSec * 3.8,
            sidechainDuck: p.sidechainDuck,
            kitStyle,
          });
        }
      });

      for (const ev of p.pianoEvents) {
        if (ev.startStep >= totalSteps) continue;
        if (ev.startStep >= stepIndex && ev.startStep < stepIndex + 1) {
          const frac = ev.startStep - stepIndex;
          const eventTime = Math.max(this.ctx.currentTime, baseTime + frac * stepSec);
          this.synth?.playTimedNote(
            ev.midi,
            p.voice,
            ev.velocity,
            eventTime,
            ev.durationSteps * stepSec
          );
        }
      }

      this.cueQueue.push({
        step: stepIndex,
        bar: Math.floor(stepIndex / STEPS_PER_BAR),
        beatInBar: Math.floor((stepIndex % STEPS_PER_BAR) / 4),
        time: baseTime,
        isKick: stepHasKick,
        isSnare: stepHasSnare,
        globalBar: this.globalBarCount,
      });

      const prevBar = Math.floor(stepIndex / STEPS_PER_BAR);
      this.currentStep = (stepIndex + 1) % totalSteps;
      const nextBar = Math.floor(this.currentStep / STEPS_PER_BAR);
      if (this.currentStep === 0 || nextBar !== prevBar) {
        if (this.currentStep % STEPS_PER_BAR === 0) {
          this.globalBarCount += 1;
        }
      }
      this.nextStepTime += stepSec;
    }
  }
}
