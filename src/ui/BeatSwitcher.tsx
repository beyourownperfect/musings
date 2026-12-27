import { useState } from 'react';

export interface BeatChoice {
  id: string;
  name: string;
}

interface BeatSwitcherProps {
  beats: BeatChoice[];
  /** null while your own audio file plays. */
  currentId: string | null;
  name: string;
  onPick: (id: string) => void;
}

/** Arrows step through the beats; the name opens the whole list. */
export function BeatSwitcher({ beats, currentId, name, onPick }: BeatSwitcherProps) {
  const [open, setOpen] = useState(false);
  const step = (by: 1 | -1): void => {
    const at = beats.findIndex((b) => b.id === currentId);
    const next = at < 0 ? 0 : (at + by + beats.length) % beats.length;
    onPick(beats[next]!.id);
  };
  return (
    <div className="beat-switcher" onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
      <button type="button" className="arrow" aria-label="Previous beat" onClick={() => step(-1)}>
        ‹
      </button>
      <button type="button" className="switcher-name" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span>Beat</span>
        <b>{name}</b>
      </button>
      <button type="button" className="arrow" aria-label="Next beat" onClick={() => step(1)}>
        ›
      </button>
      {open && (
        <div role="group" aria-label="All beats" className="switcher-list">
          {beats.map((beat) => (
            <button
              key={beat.id}
              type="button"
              aria-pressed={beat.id === currentId}
              onClick={() => {
                onPick(beat.id);
                setOpen(false);
              }}
            >
              {beat.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
