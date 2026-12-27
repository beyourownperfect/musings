import { createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { Player, PlayerSnapshot } from '../audio/player.ts';
import { STEPS_PER_BAR } from '../music/beat.ts';

export const PlayerContext = createContext<Player | null>(null);

export function usePlayer(): Player {
  const player = useContext(PlayerContext);
  if (!player) throw new Error('PlayerContext is missing');
  return player;
}

/** Re-renders only when the selected value changes, not on every step. */
export function usePlayerState<T extends string | number | boolean | null>(select: (state: PlayerSnapshot) => T): T {
  const player = usePlayer();
  return useSyncExternalStore(player.subscribe, () => select(player.getSnapshot()));
}

export const useIsPlaying = (): boolean => usePlayerState((s) => s.playing);
/** Whole bars since play was pressed. 0 while stopped. */
export const useBars = (): number => usePlayerState((s) => Math.max(0, Math.floor(s.position / STEPS_PER_BAR)));
/** The step within the bar, or -1 while stopped. */
export const useStep = (): number => usePlayerState((s) => (s.position < 0 ? -1 : s.position % STEPS_PER_BAR));
/** 0 to 3, or -1 while stopped. */
export const useCount = (): number =>
  usePlayerState((s) => (s.position < 0 ? -1 : Math.floor((s.position % STEPS_PER_BAR) / 4)));

export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (listener: () => void) => {
      const media = window.matchMedia(query);
      media.addEventListener('change', listener);
      return () => media.removeEventListener('change', listener);
    },
    [query]
  );
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches);
}

/** Always holds the latest value, for callbacks that outlive a render. */
export function useLatest<T>(value: T): { readonly current: T } {
  const ref = useRef(value);
  ref.current = value;
  return ref;
}

/** A short message that clears itself. */
export function useToast(): [string | null, (message: string) => void] {
  const [toast, setToast] = useState<{ message: string } | null>(null);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);
  const show = useCallback((message: string) => setToast({ message }), []);
  return [toast?.message ?? null, show];
}

export function isTyping(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement ||
    (target instanceof HTMLInputElement && target.type !== 'range')
  );
}
