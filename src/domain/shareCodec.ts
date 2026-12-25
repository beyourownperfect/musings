import { PatternStateSchema, type PatternState } from './beat.ts';

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i] ?? 0);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64: string): Uint8Array {
  const normalized = b64.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Encodes a PatternState into a compact URL-safe string with no backend required.
 * Drops silent step fields so URLs stay manageable for WhatsApp / Discord sharing.
 */
export function encodePatternToHash(pattern: PatternState): string {
  const sparse = {
    v: 1,
    p: {
      ...pattern,
      tracks: pattern.tracks.map((t) => ({
        id: t.id,
        m: t.muted ? 1 : 0,
        g: Math.round(t.gain * 100) / 100,
        pi: t.pitch,
        dc: t.decay,
        tn: t.tone,
        st: t.steps
          .map((s, idx) =>
            s.vel > 0
              ? [idx, s.vel, s.ratchet, s.noteOffset ?? 0, s.slide ? 1 : 0]
              : null
          )
          .filter((x): x is number[] => x !== null),
      })),
    },
  };
  const json = JSON.stringify(sparse);
  const bytes = new TextEncoder().encode(json);
  return `m=${toBase64Url(bytes)}`;
}

export function decodePatternFromHash(
  hash: string,
  fallbackTracks: PatternState['tracks']
): PatternState | null {
  try {
    const clean = hash.replace(/^#/, '');
    const match = clean.match(/(?:^|&)m=([A-Za-z0-9\-_]+)/);
    if (!match?.[1]) return null;
    const bytes = fromBase64Url(match[1]);
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as {
      v?: number;
      p?: Record<string, unknown> & {
        tracks?: Array<{
          id: string;
          m?: number;
          g?: number;
          pi?: number;
          dc?: number;
          tn?: number;
          st?: number[][];
        }>;
      };
    };
    if (parsed.v !== 1 || !parsed.p || !Array.isArray(parsed.p.tracks)) {
      return null;
    }

    const rebuiltTracks = fallbackTracks.map((base) => {
      const compact = parsed.p?.tracks?.find((t) => t.id === base.id);
      if (!compact) return base;
      const steps = base.steps.map(() => ({
        vel: 0 as 0 | 1 | 2 | 3,
        ratchet: 1 as 1 | 2 | 3 | 4,
        noteOffset: 0,
        slide: false,
      }));
      for (const tuple of compact.st ?? []) {
        const idx = tuple[0] ?? -1;
        if (idx >= 0 && idx < steps.length) {
          const velRaw = tuple[1] ?? 0;
          const rRaw = tuple[2] ?? 1;
          steps[idx] = {
            vel: (velRaw === 1 || velRaw === 2 || velRaw === 3 ? velRaw : 0) as 0 | 1 | 2 | 3,
            ratchet: (rRaw === 2 || rRaw === 3 || rRaw === 4 ? rRaw : 1) as 1 | 2 | 3 | 4,
            noteOffset: tuple[3] ?? 0,
            slide: tuple[4] === 1,
          };
        }
      }
      return {
        ...base,
        muted: compact.m === 1,
        gain: compact.g ?? base.gain,
        pitch: compact.pi ?? base.pitch,
        decay: compact.dc ?? base.decay,
        tone: compact.tn ?? base.tone,
        steps,
      };
    });

    const candidate = {
      ...parsed.p,
      tracks: rebuiltTracks,
    };
    const validated = PatternStateSchema.safeParse(candidate);
    return validated.success ? validated.data : null;
  } catch {
    return null;
  }
}
