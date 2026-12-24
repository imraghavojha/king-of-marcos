import type { Game } from './index.ts';

// Easy, regular and hard have the same weapons, the same wounds and the same health on both sides. They differ in how
// well the army works together, and in how long it lets the players breathe. Warnings, blows and shots: pressure.ts.

export interface Level {
  /** Factor on men after the players at once. */
  men: number;
  /** Factor on the rest after a peak. */
  rest: number;
  /** How often somebody spoils the plan: leaves early, takes the wrong side. */
  clumsy: number;
  /** Two groups at once: never, once a fight has warmed up, or from the second on. Counted in encounters since the rest. */
  pairs: number;
  /** Seconds the second of two groups comes too late, at most. */
  late: number;
  /** They also come from where he does not look. */
  behind: boolean;
  /** Seconds between two gifts for a weak team: in a rest, in a fight. */
  gifts: readonly [number, number];
  /** Fights with evidence of a habit before they answer it. */
  evidence: number;
  /** While the players are meant to breathe, marksmen leave alone whoever has less health than this. */
  mercy: number;
  /** Metres to the gift at most. */
  giftWithin: number;
}
export const LEVELS = {
  easy: { men: 0.85, rest: 1.3, clumsy: 0.4, pairs: Infinity, late: 9, behind: false, evidence: 4, mercy: 65, gifts: [10, 25], giftWithin: 24 },
  regular: { men: 1, rest: 1, clumsy: 0.2, pairs: 3, late: 5, behind: true, evidence: 3, mercy: 45, gifts: [15, 40], giftWithin: 34 },
  hard: { men: 1.1, rest: 0.75, clumsy: 0.05, pairs: 1, late: 0, behind: true, evidence: 2, mercy: 0, gifts: [35, Infinity], giftWithin: 34 },
} as const satisfies Record<string, Level>;
const ORDER = ['easy', 'regular', 'hard'] as const;

/** How well they work together now. Every new try at an act takes one step down. */
export function levelOf(g: Game): Level {
  return LEVELS[ORDER[Math.max(0, ORDER.indexOf(g.s.difficulty) - g.s.acts.retries)]];
}
/** Only when they cannot get any clumsier do fewer of them come. */
export function menFactor(g: Game) {
  const over = Math.max(0, g.s.acts.retries - ORDER.indexOf(g.s.difficulty));
  return LEVELS[g.s.difficulty].men * Math.max(0.4, 0.75 ** over);
}
/** One more player brings a quarter more men. The rest of the difference is what they do. See choice.ts. */
export const crewFactor = (players: number) => 1 + 0.25 * (Math.max(1, players) - 1);
