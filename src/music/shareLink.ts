import { BeatSchema, type Beat } from './beat.ts';

const PARAM = 'beat';

/** Packs a whole beat into the part of a link after "#". Nothing is uploaded. */
export function beatToHash(beat: Beat): string {
  const bytes = new TextEncoder().encode(JSON.stringify(beat));
  const binary = Array.from(bytes, (b) => String.fromCharCode(b)).join('');
  const code = btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
  return `#${PARAM}=${code}`;
}

/** Reads a beat back from a link. Returns null for anything that isn't a valid beat. */
export function beatFromHash(hash: string): Beat | null {
  const code = new URLSearchParams(hash.replace(/^#/, '')).get(PARAM);
  if (!code) return null;
  try {
    const binary = atob(code.replaceAll('-', '+').replaceAll('_', '/'));
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return BeatSchema.parse(JSON.parse(new TextDecoder().decode(bytes)));
  } catch {
    return null;
  }
}
