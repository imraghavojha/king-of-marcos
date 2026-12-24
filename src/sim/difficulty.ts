import type { Game } from './index.ts';

// What easy, regular and hard mean: the enemy decides better or worse. He never has more life and his weapons never do
// more damage. How many strike at once, and how long a warning lasts (never under 0.35 s), is in RULES in pressure.ts.
// The table with the reasons is in choice/README.md, the proof in tests/sim/choice-level.test.ts.

export type TacticId = 'press' | 'waves' | 'pincer' | 'screen' | 'wait';

export interface Mind {
  /** Coordination: what their officers can do with a group. */
  tactics: readonly TacticId[];
  /** Men in one group, and in the same measure the time until the next. Never more men in a minute: a bad officer sends them in driblets, a good one waits and sends them together. */
  mass: number;
  /** Groups with a plan of their own at the same time. */
  bands: number;
  /** 0 to 1: how much of what is good about an idea they see. The rest is chance. */
  judgement: number;
  /** 0 to 1: how often an officer orders the first thing that comes to his mind, and how often one man spoils a plan. */
  clumsy: number;
  /** Ticks between a call and those it announces. */
  call: number;
  /** Seconds they lie in wait, or for each other. */
  patience: number;
  /** Use of the ground: how much they prefer a way in that nobody watches, 0 to 1. Below 0.1 they never come from behind. */
  ground: number;
  /** Supplies for the players: ticks between two gifts while it is quiet, and during a fight. */
  gifts: readonly [quiet: number, fight: number];
  /** Length of a rest, and men in the field, as a share of what the act says. */
  rest: number;
  men: number;
  /** A habit is answered from here on, 0 to 1. */
  notices: number;
}

const ALL = ['press', 'waves', 'pincer', 'screen', 'wait'] as const;
export const MINDS = {
  easy: { tactics: ['press', 'waves'], mass: 0.75, bands: 1, judgement: 0.15, clumsy: 0.4, call: 147, patience: 12, ground: 0, gifts: [330, 840], rest: 1.3, men: 0.85, notices: 0.68 },
  regular: { tactics: ALL, mass: 1, bands: 1, judgement: 0.6, clumsy: 0.2, call: 105, patience: 22, ground: 0.45, gifts: [450, 1200], rest: 1, men: 1, notices: 0.55 },
  hard: { tactics: ALL, mass: 1.6, bands: 2, judgement: 1, clumsy: 0.05, call: 75, patience: 40, ground: 1, gifts: [600, 1650], rest: 0.75, men: 1.1, notices: 0.42 },
} as const satisfies Record<string, Mind>;
const LEVELS = ['easy', 'regular', 'hard'] as const;

/** Whoever has to begin an act again faces the same men with a worse officer. From the second time on there are fewer of them too. */
export function mind(g: Game): Mind {
  const level = LEVELS.indexOf(g.s.difficulty) - (g.s.acts.retries ? 1 : 0);
  return MINDS[LEVELS[Math.max(0, level)]];
}
/** Share of the men an act allows. One more player means a quarter more men, and otherwise other ideas. */
export function strengthOf(g: Game) {
  const crew = Math.max(1, g.s.players.filter((p) => p.health > 0).length);
  return MINDS[g.s.difficulty].men * (1 + 0.25 * (crew - 1)) * Math.max(0.4, 0.67 ** Math.max(0, g.s.acts.retries - 1));
}
