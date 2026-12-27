import { useRef, type ReactNode } from 'react';
import type { Beat } from '../music/beat.ts';
import { keyOf } from '../music/theory.ts';
import { usePlayer, usePlayerState } from '../state/hooks.ts';
import { Button } from './controls.tsx';

const SLOWEST = 60;

/** Works out the speed from the gaps between taps. */
function useTapTempo(onBpm: (bpm: number) => void, max: number): () => void {
  const taps = useRef<number[]>([]);
  return () => {
    const now = performance.now();
    const last = taps.current.at(-1);
    if (last !== undefined && now - last > 2000) taps.current = [];
    taps.current = [...taps.current, now].slice(-6);
    if (taps.current.length < 3) return;
    const average = (now - taps.current[0]!) / (taps.current.length - 1);
    onBpm(Math.round(Math.min(max, Math.max(SLOWEST, 60_000 / average))));
  };
}

interface PlayerBarProps {
  name: string;
  /** null for your own audio file, which has no known key. */
  beat: Beat | null;
  bpm: number;
  maxBpm: number;
  onBpm: (bpm: number) => void;
  onOpenStudio: (() => void) | null;
}

export function PlayerBar({ name, beat, bpm, maxBpm, onBpm, onOpenStudio }: PlayerBarProps) {
  const tap = useTapTempo(onBpm, maxBpm);
  return (
    <footer aria-label="Player" className="player-bar">
      <PlayButton play="Play" pause="Pause" />
      <div className="player-now">
        <b>{name}</b>
        <span>
          {beat?.chords ? `${keyOf(beat).name}, ` : ''}
          {bpm} BPM
        </span>
      </div>
      {onOpenStudio && (
        <Button size="small" onClick={onOpenStudio}>
          Open in studio
        </Button>
      )}
      <label className="player-speed">
        Slow
        <input
          type="range"
          aria-label="Speed"
          min={SLOWEST}
          max={maxBpm}
          value={bpm}
          onChange={(e) => onBpm(Number(e.target.value))}
        />
        Fast
      </label>
      <Button size="small" onClick={tap} title="Tap along with the beat to set the speed">
        Tap the speed
      </Button>
    </footer>
  );
}

function PlayButton({ play, pause }: { play: string; pause: string }) {
  const player = usePlayer();
  const playing = usePlayerState((s) => s.playing);
  const loading = usePlayerState((s) => s.loading);
  return (
    <Button look="primary" className="play" onClick={() => player.toggle()}>
      {loading ? 'Loading' : playing ? pause : play}
    </Button>
  );
}

export function PhonePlayerBar({ name, label = 'Play', children }: { name: ReactNode; label?: string; children?: ReactNode }) {
  return (
    <footer aria-label="Player" className="phone-bar">
      {typeof name === 'string' ? <span>{name}</span> : name}
      <div className="phone-buttons">
        <PlayButton play={label} pause="Pause" />
        {children}
      </div>
    </footer>
  );
}
