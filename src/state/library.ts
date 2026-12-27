import type { Beat } from '../music/beat.ts';
import { READY_BEATS } from '../music/readyBeats.ts';

const MAX_UNDO = 40;

type Beats = Pick<Library, 'mine' | 'edits' | 'currentId' | 'bpm'>;

export interface Library {
  /** Beats made or saved by the player, newest first. */
  mine: Beat[];
  /** Changed versions of beats, by id. */
  edits: Record<string, Beat>;
  currentId: string;
  /** Speed right now. It becomes part of the beat on the next edit or save. */
  bpm: number;
  undo: Beats[];
  /** Lets one drag of a slider count as one step back. */
  lastEdit: string | null;
}

export type LibraryAction =
  | { type: 'pick'; id: string }
  | { type: 'setBpm'; bpm: number }
  /** Consecutive edits with the same `group` are undone together. */
  | { type: 'edit'; change: (beat: Beat) => Beat; group?: string }
  | { type: 'add'; beat: Beat }
  | { type: 'remove'; id: string }
  | { type: 'undo' };

export function createLibrary(saved: Partial<Beats> = {}): Library {
  const library: Library = {
    mine: saved.mine ?? [],
    edits: saved.edits ?? {},
    currentId: saved.currentId ?? READY_BEATS[0]!.id,
    bpm: 0,
    undo: [],
    lastEdit: null,
  };
  return { ...library, bpm: saved.bpm ?? currentBeat(library).bpm };
}

export function findBeat({ edits, mine }: Pick<Library, 'edits' | 'mine'>, id: string): Beat {
  return edits[id] ?? mine.find((b) => b.id === id) ?? READY_BEATS.find((b) => b.id === id) ?? READY_BEATS[0]!;
}

/** The beat that is selected, at the speed it is playing. */
export function currentBeat(library: Library): Beat {
  const beat = findBeat(library, library.currentId);
  return library.bpm > 0 ? { ...beat, bpm: library.bpm } : beat;
}

function remember(library: Library): Beats[] {
  const { mine, edits, currentId, bpm } = library;
  return [...library.undo, { mine, edits, currentId, bpm }].slice(-MAX_UNDO);
}

export function libraryReducer(library: Library, action: LibraryAction): Library {
  switch (action.type) {
    case 'pick':
      return { ...library, currentId: action.id, bpm: findBeat(library, action.id).bpm, lastEdit: null };
    case 'setBpm':
      return { ...library, bpm: action.bpm };
    case 'edit': {
      const beat = action.change(currentBeat(library));
      const continues = action.group !== undefined && action.group === library.lastEdit;
      return {
        ...library,
        edits: { ...library.edits, [beat.id]: beat },
        undo: continues ? library.undo : remember(library),
        lastEdit: action.group ?? null,
      };
    }
    case 'add':
      return {
        ...library,
        mine: [action.beat, ...library.mine],
        currentId: action.beat.id,
        bpm: action.beat.bpm,
        undo: remember(library),
        lastEdit: null,
      };
    case 'remove': {
      const { [action.id]: _removed, ...edits } = library.edits;
      const next = {
        ...library,
        mine: library.mine.filter((b) => b.id !== action.id),
        edits,
        undo: remember(library),
        lastEdit: null,
      };
      if (library.currentId !== action.id) return next;
      const fallback = READY_BEATS[0]!;
      return { ...next, currentId: fallback.id, bpm: findBeat(next, fallback.id).bpm };
    }
    case 'undo': {
      const previous = library.undo.at(-1);
      if (!previous) return library;
      return { ...library, ...previous, undo: library.undo.slice(0, -1), lastEdit: null };
    }
  }
}
