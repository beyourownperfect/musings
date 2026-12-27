import type { PointerEvent } from 'react';
import { noteName, pitchClass } from '../music/theory.ts';

const WHITE = [0, 2, 4, 5, 7, 9, 11, 12];
const BLACK = [1, 3, 6, 8, 10];
const WHITE_WIDTH = 100 / WHITE.length;

/** Letter keys for one octave, laid out like a piano on a laptop keyboard. */
export const TYPING_KEYS = ['a', 'w', 's', 'e', 'd', 'f', 't', 'g', 'y', 'h', 'u', 'j', 'k'];

interface PianoKeysProps {
  /** The lowest note, a C. */
  from: number;
  usesFlats: boolean;
  /** Pitch classes to colour as sounding. */
  lit: readonly number[];
  /** Pitch classes of the chord to play next to the beat. */
  guide: readonly number[];
  /** Pitch classes marked with a dot because they fit the key. */
  safe: readonly number[];
  showLetters: boolean;
  onDown: (id: string, midi: number, loudness: number) => void;
  onUp: (id: string) => void;
}

export function PianoKeys({ from, usesFlats, lit, guide, safe, showLetters, onDown, onUp }: PianoKeysProps) {
  const renderKey = (offset: number, isBlack: boolean) => {
    const midi = from + offset;
    const pitch = pitchClass(midi);
    const name = noteName(pitch, usesFlats);
    const down = (e: PointerEvent<HTMLButtonElement>): void => {
      // Touch keeps a pointer on the key it started on. Let go, so sliding off ends the note.
      if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
      const box = e.currentTarget.getBoundingClientRect();
      const depth = Math.min(1, Math.max(0, (e.clientY - box.top) / box.height));
      onDown(`pointer-${e.pointerId}`, midi, 0.58 + 0.34 * depth);
    };
    const up = (e: PointerEvent): void => onUp(`pointer-${e.pointerId}`);
    return (
      <button
        key={offset}
        type="button"
        className={[
          isBlack ? 'black-key' : 'white-key',
          lit.includes(pitch) ? 'is-lit' : guide.includes(pitch) ? 'is-guide' : '',
          safe.includes(pitch) ? 'is-safe' : '',
        ].join(' ')}
        style={
          isBlack
            ? { left: `${(WHITE.filter((w) => w < offset).length - 0.3) * WHITE_WIDTH}%`, width: `${WHITE_WIDTH * 0.6}%` }
            : undefined
        }
        aria-label={offset === 12 ? `${name} high` : name}
        onPointerDown={down}
        onPointerUp={up}
        onPointerLeave={up}
        onPointerCancel={up}
        onContextMenu={(e) => e.preventDefault()}
      >
        <i aria-hidden="true" />
        <b>{name}</b>
        {showLetters && <span>{TYPING_KEYS[offset]!.toUpperCase()}</span>}
      </button>
    );
  };
  return (
    <div className="piano" role="group" aria-label="One octave of piano keys">
      {WHITE.map((offset) => renderKey(offset, false))}
      {BLACK.map((offset) => renderKey(offset, true))}
    </div>
  );
}
