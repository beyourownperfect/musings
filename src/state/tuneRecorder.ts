import { useCallback, useEffect, useRef, useState } from 'react';
import type { Player } from '../audio/player.ts';
import { STEPS_PER_BAR, type Note } from '../music/beat.ts';
import { stepSeconds } from '../audio/sequencer.ts';

export const TAKE_BARS = 4;
const TAKE_STEPS = TAKE_BARS * STEPS_PER_BAR;

export interface PlayedNote {
  midi: number;
  /** Audio time in seconds. */
  start: number;
  end: number | null;
}

/** Snaps what was played to the beat. Notes outside the take are left out. */
export function takeToNotes(
  played: readonly PlayedNote[],
  stepOf: (time: number) => number,
  startStep: number,
  bpm: number,
  finishedAt: number
): Note[] {
  return played.flatMap(({ midi, start, end }): Note[] => {
    const step = stepOf(start) - startStep;
    if (step < 0 || step >= TAKE_STEPS) return [];
    const length = Math.round(((end ?? finishedAt) - start) / stepSeconds(bpm));
    return [[Math.floor(step / STEPS_PER_BAR), step % STEPS_PER_BAR, midi, Math.min(64, Math.max(1, length))]];
  });
}

export type RecorderState = { status: 'off' } | { status: 'waiting' } | { status: 'recording'; bar: number };

/** Records four bars of live notes, starting on the next bar line. */
export function useTuneRecorder(player: Player, onTake: (notes: Note[]) => void) {
  const [state, setState] = useState<RecorderState>({ status: 'off' });
  const take = useRef<{ startStep: number | null; played: PlayedNote[] } | null>(null);
  const finish = useRef(onTake);
  finish.current = onTake;

  useEffect(
    () =>
      player.onStep(({ n, beat }) => {
        const current = take.current;
        if (!current) return;
        current.startStep ??= (Math.floor(n / STEPS_PER_BAR) + 1) * STEPS_PER_BAR;
        const step = n - current.startStep;
        if (step >= 0 && step < TAKE_STEPS && step % STEPS_PER_BAR === 0) {
          setState({ status: 'recording', bar: step / STEPS_PER_BAR + 1 });
        }
        // Wait a moment past the end, because steps are scheduled slightly ahead of what is heard.
        if (step < TAKE_STEPS + 2) return;
        take.current = null;
        setState({ status: 'off' });
        const stepOf = (time: number): number => player.stepAt(time, beat.bpm);
        finish.current(takeToNotes(current.played, stepOf, current.startStep, beat.bpm, player.now));
      }),
    [player]
  );

  const cancel = useCallback(() => {
    take.current = null;
    setState({ status: 'off' });
  }, []);

  // Pressing Pause ends the take.
  useEffect(
    () =>
      player.subscribe(() => {
        if (take.current && !player.getSnapshot().playing) cancel();
      }),
    [player, cancel]
  );

  const start = useCallback(() => {
    void player.play();
    take.current = { startStep: null, played: [] };
    setState({ status: 'waiting' });
  }, [player]);

  /** Notes a key going down. Call the result when it comes up. */
  const noteDown = useCallback(
    (midi: number): (() => void) => {
      const note: PlayedNote = { midi, start: player.now, end: null };
      take.current?.played.push(note);
      return () => {
        note.end = player.now;
      };
    },
    [player]
  );

  return { state, start, cancel, noteDown };
}
