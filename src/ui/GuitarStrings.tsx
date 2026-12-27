import { useRef, type PointerEvent } from 'react';
import { STRING_NAMES, type GuitarShape } from '../music/theory.ts';

/** Six strings to drag across. Each string sounds as the pointer crosses it. */
export function GuitarStrings({ shape, onPluck }: { shape: GuitarShape; onPluck: (string: number) => void }) {
  const last = useRef<number | null>(null);

  const cross = (e: PointerEvent<HTMLDivElement>): void => {
    const box = e.currentTarget.getBoundingClientRect();
    const string = Math.min(5, Math.max(0, Math.floor(((e.clientY - box.top) / box.height) * 6)));
    if (string === last.current) return;
    // A fast drag can skip strings between two events, so play every one on the way.
    const from = last.current ?? string;
    const step = Math.sign(string - from);
    if (step === 0) onPluck(string);
    else for (let s = from + step; s !== string + step; s += step) onPluck(s);
    last.current = string;
  };

  return (
    <div
      className="strings"
      role="img"
      aria-label="Six guitar strings. Drag across them to strum."
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        last.current = null;
        cross(e);
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) cross(e);
      }}
    >
      {STRING_NAMES.map((name, i) => (
        <div key={name} className={shape[i] === null ? 'is-muted' : undefined}>
          <span>{name}</span>
          <i style={{ height: 1 + (6 - i) * 0.6 }} />
        </div>
      ))}
    </div>
  );
}
