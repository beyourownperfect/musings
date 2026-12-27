import { makeCouplet, type Couplet, type RoundOptions } from '../domain/hinglish/couplets.ts';

const REMEMBERED_WORDS = 40;

/**
 * Deals rounds of words. A round stays the same once dealt, so the screen can
 * ask for it on every step, and it can look ahead to the next word.
 */
export class RoundDeck {
  private readonly rounds: Array<Couplet | null> = [];
  private readonly recent: string[] = [];

  constructor(private readonly options: Omit<RoundOptions, 'recent'>) {}

  at(index: number): Couplet | null {
    while (this.rounds.length <= index) {
      const couplet = makeCouplet({ ...this.options, recent: new Set(this.recent) });
      if (couplet) this.recent.push(couplet.punchline.id);
      if (this.recent.length > REMEMBERED_WORDS) this.recent.shift();
      this.rounds.push(couplet);
    }
    return this.rounds[index]!;
  }
}

export type Phase = 'idle' | 'think' | 'line1' | 'line2';
const ROUNDS_PER_TURN = 2;
const BARS_PER_TURN = 4;

export interface Turn {
  /** Which round of words to show. */
  round: number;
  player: number;
  nextPlayer: number;
  /** For example "Round 1 of 2" or "3 bars left". */
  left: { kind: 'round'; number: number; of: number } | { kind: 'bars'; count: number };
}

/** Setup and punchline: some bars to think, then a line each for the setup and the punchline. */
export function setupTurn(bars: number, thinkBars: number, players: number): Turn & { phase: Exclude<Phase, 'idle'> } {
  const cycle = thinkBars + 2;
  const round = Math.floor(bars / cycle);
  const bar = bars % cycle;
  const turn = Math.floor(round / ROUNDS_PER_TURN);
  return {
    round,
    phase: bar < thinkBars ? 'think' : bar === thinkBars ? 'line1' : 'line2',
    player: turn % players,
    nextPlayer: (turn + 1) % players,
    left: { kind: 'round', number: (round % ROUNDS_PER_TURN) + 1, of: ROUNDS_PER_TURN },
  };
}

/** The other practices: four bars each. */
export function fourBarTurn(bars: number, players: number): Turn {
  const turn = Math.floor(bars / BARS_PER_TURN);
  return {
    round: turn,
    player: turn % players,
    nextPlayer: (turn + 1) % players,
    left: { kind: 'bars', count: BARS_PER_TURN - (bars % BARS_PER_TURN) },
  };
}
