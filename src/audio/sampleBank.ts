/**
 * Lazy-loaded local sample bank:
 * - Salamander Grand Piano V2/V3 (Yamaha C5, CC BY 3.0)
 * - FluidR3 GM Nylon Acoustic Guitar (MIT)
 * - Boochi44 Free Drum Samples (CC0 1.0 Public Domain)
 */

export const SALAMANDER_NOTES: Array<{ file: string; midi: number }> = [
  { file: 'C2.mp3', midi: 36 },
  { file: 'Ds2.mp3', midi: 39 },
  { file: 'Fs2.mp3', midi: 42 },
  { file: 'A2.mp3', midi: 45 },
  { file: 'C3.mp3', midi: 48 },
  { file: 'Ds3.mp3', midi: 51 },
  { file: 'Fs3.mp3', midi: 54 },
  { file: 'A3.mp3', midi: 57 },
  { file: 'C4.mp3', midi: 60 },
  { file: 'Ds4.mp3', midi: 63 },
  { file: 'Fs4.mp3', midi: 66 },
  { file: 'A4.mp3', midi: 69 },
  { file: 'C5.mp3', midi: 72 },
  { file: 'Ds5.mp3', midi: 75 },
  { file: 'Fs5.mp3', midi: 78 },
  { file: 'A5.mp3', midi: 81 },
  { file: 'C6.mp3', midi: 84 },
];

export const GUITAR_NOTES: Array<{ file: string; midi: number }> = [
  { file: 'E2.mp3', midi: 40 },
  { file: 'G2.mp3', midi: 43 },
  { file: 'Bb2.mp3', midi: 46 },
  { file: 'C3.mp3', midi: 48 },
  { file: 'Eb3.mp3', midi: 51 },
  { file: 'Gb3.mp3', midi: 54 },
  { file: 'A3.mp3', midi: 57 },
  { file: 'C4.mp3', midi: 60 },
  { file: 'Eb4.mp3', midi: 63 },
  { file: 'Gb4.mp3', midi: 66 },
  { file: 'A4.mp3', midi: 69 },
  { file: 'C5.mp3', midi: 72 },
  { file: 'E5.mp3', midi: 76 },
];

export type DrumSampleKey =
  | 'kick-vintage'
  | 'kick-punch'
  | 'kick-trap'
  | 'snare-vintage'
  | 'snare-bounce'
  | 'clap-vintage'
  | 'clap-tight'
  | 'rim'
  | 'chh-lofi'
  | 'ohh-lofi'
  | 'maraca'
  | 'low-tom'
  | 'cowbell'
  | 'bass-lofi';

const DRUM_SAMPLE_KEYS: DrumSampleKey[] = [
  'kick-vintage',
  'kick-punch',
  'kick-trap',
  'snare-vintage',
  'snare-bounce',
  'clap-vintage',
  'clap-tight',
  'rim',
  'chh-lofi',
  'ohh-lofi',
  'maraca',
  'low-tom',
  'cowbell',
  'bass-lofi',
];

export interface LoadedSampleBank {
  piano: Map<number, AudioBuffer>;
  guitar: Map<number, AudioBuffer>;
  drums: Map<DrumSampleKey, AudioBuffer>;
  ready: boolean;
  pianoReady: boolean;
  guitarReady: boolean;
  drumsReady: boolean;
}

export function createEmptySampleBank(): LoadedSampleBank {
  return {
    piano: new Map(),
    guitar: new Map(),
    drums: new Map(),
    ready: false,
    pianoReady: false,
    guitarReady: false,
    drumsReady: false,
  };
}

let cachedRawPiano: Map<number, ArrayBuffer> | null = null;
let cachedRawGuitar: Map<number, ArrayBuffer> | null = null;
let cachedRawDrums: Map<DrumSampleKey, ArrayBuffer> | null = null;
let loadingPromise: Promise<void> | null = null;

async function fetchRawSamplesOnce(): Promise<void> {
  if (cachedRawPiano && cachedRawGuitar && cachedRawDrums) return;
  if (loadingPromise) return loadingPromise;

  loadingPromise = (async () => {
    const rawPiano = new Map<number, ArrayBuffer>();
    const rawGuitar = new Map<number, ArrayBuffer>();
    const rawDrums = new Map<DrumSampleKey, ArrayBuffer>();

    const base = import.meta.env.BASE_URL || './';
    const normBase = base.endsWith('/') ? base : `${base}/`;

    const drumTasks = DRUM_SAMPLE_KEYS.map(async (key) => {
      try {
        const res = await fetch(`${normBase}samples/drums/${key}.wav`);
        if (res.ok) rawDrums.set(key, await res.arrayBuffer());
      } catch {
        // graceful fallback
      }
    });

    const pianoTasks = SALAMANDER_NOTES.map(async ({ file, midi }) => {
      try {
        const res = await fetch(`${normBase}samples/piano/${file}`);
        if (res.ok) rawPiano.set(midi, await res.arrayBuffer());
      } catch {
        // graceful fallback
      }
    });

    const guitarTasks = GUITAR_NOTES.map(async ({ file, midi }) => {
      try {
        const res = await fetch(`${normBase}samples/guitar/${file}`);
        if (res.ok) rawGuitar.set(midi, await res.arrayBuffer());
      } catch {
        // graceful fallback
      }
    });

    await Promise.all([...drumTasks, ...pianoTasks, ...guitarTasks]);
    cachedRawDrums = rawDrums;
    cachedRawPiano = rawPiano;
    cachedRawGuitar = rawGuitar;
  })();

  return loadingPromise;
}

export async function loadSampleBankIntoContext(
  ctx: BaseAudioContext,
  bank: LoadedSampleBank,
  onProgress?: (state: { drumsReady: boolean; pianoReady: boolean; guitarReady: boolean }) => void
): Promise<LoadedSampleBank> {
  await fetchRawSamplesOnce();
  if (!cachedRawDrums || !cachedRawPiano || !cachedRawGuitar) return bank;

  await Promise.all(
    [...cachedRawDrums.entries()].map(async ([key, ab]) => {
      if (bank.drums.has(key)) return;
      try {
        bank.drums.set(key, await ctx.decodeAudioData(ab.slice(0)));
      } catch {
        // fallback
      }
    })
  );
  bank.drumsReady = bank.drums.size >= 4;
  onProgress?.({ drumsReady: bank.drumsReady, pianoReady: bank.pianoReady, guitarReady: bank.guitarReady });

  await Promise.all(
    [...cachedRawPiano.entries()].map(async ([midi, ab]) => {
      if (bank.piano.has(midi)) return;
      try {
        bank.piano.set(midi, await ctx.decodeAudioData(ab.slice(0)));
      } catch {
        // fallback
      }
    })
  );
  bank.pianoReady = bank.piano.size >= 4;

  await Promise.all(
    [...cachedRawGuitar.entries()].map(async ([midi, ab]) => {
      if (bank.guitar.has(midi)) return;
      try {
        bank.guitar.set(midi, await ctx.decodeAudioData(ab.slice(0)));
      } catch {
        // fallback
      }
    })
  );
  bank.guitarReady = bank.guitar.size >= 4;
  bank.ready = bank.drumsReady || bank.pianoReady || bank.guitarReady;
  onProgress?.({ drumsReady: bank.drumsReady, pianoReady: bank.pianoReady, guitarReady: bank.guitarReady });

  return bank;
}

export function findNearestSample(
  map: Map<number, AudioBuffer>,
  targetMidi: number
): { buffer: AudioBuffer; playbackRate: number; rootMidi: number } | null {
  if (map.size === 0) return null;
  let bestMidi = -1;
  let bestDist = Infinity;
  for (const midi of map.keys()) {
    const dist = Math.abs(midi - targetMidi);
    if (dist < bestDist) {
      bestDist = dist;
      bestMidi = midi;
    }
  }
  const buffer = map.get(bestMidi);
  if (!buffer) return null;
  return {
    buffer,
    playbackRate: Math.pow(2, (targetMidi - bestMidi) / 12),
    rootMidi: bestMidi,
  };
}
