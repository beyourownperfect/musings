import { useRef, type ReactNode } from 'react';
import { usePlayer, usePlayerState } from '../state/hooks.ts';
import { Button } from './controls.tsx';

/** Works out the speed from the gaps between taps. */
function useTapTempo(onBpm: (bpm: number) => void, [min, max]: readonly [number, number]): () => void {
  const taps = useRef<number[]>([]);
  return () => {
    const now = performance.now();
    const last = taps.current.at(-1);
    if (last !== undefined && now - last > 2000) taps.current = [];
    taps.current = [...taps.current, now].slice(-6);
    if (taps.current.length < 3) return;
    const average = (now - taps.current[0]!) / (taps.current.length - 1);
    onBpm(Math.round(Math.min(max, Math.max(min, 60_000 / average))));
  };
}

interface PlayerBarProps {
  /** What is playing, usually with a way to change it. */
  children: ReactNode;
  bpm: number;
  /** Slowest and fastest speed. */
  speeds: [min: number, max: number];
  onBpm: (bpm: number) => void;
  onOpenStudio: (() => void) | null;
}

export function PlayerBar({ children, bpm, speeds, onBpm, onOpenStudio }: PlayerBarProps) {
  const tap = useTapTempo(onBpm, speeds);
  return (
    <footer aria-label="Player" className="player-bar">
      <PlayButton play="Play" pause="Pause" />
      {children}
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
          min={speeds[0]}
          max={speeds[1]}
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

interface PhonePlayerBarProps {
  /** Shown above the buttons. */
  top: ReactNode;
  label?: string;
  children?: ReactNode;
}

export function PhonePlayerBar({ top, label = 'Play', children }: PhonePlayerBarProps) {
  return (
    <footer aria-label="Player" className="phone-bar">
      {top}
      <div className="phone-buttons">
        <PlayButton play={label} pause="Pause" />
        {children}
      </div>
    </footer>
  );
}
