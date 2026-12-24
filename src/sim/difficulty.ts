// What easy, regular and hard mean. The enemy decides better or worse. He never has more life, his blades
// and bolts never do more damage, and no warning is ever shorter than FLOOR.

export type TacticId = 'press' | 'waves' | 'pincer' | 'screen' | 'wait';

export interface Mind {
  // How they fight up close. These five were RULES in pressure.ts.
  /** Men who strike at one player at once, and who shoot at him at once. */
  melee: number;
  ranged: number;
  /** Most health one player can lose to blows and bolts in a second. */
  perSecond: number;
  /** Ticks between two blows and between two shots at the same player. */
  gap: number;
  shots: number;

  /** Coordination: what their officers can do with a group, and how many directions they use at once. */
  tactics: readonly TacticId[];
  /** Men in one group, and in the same measure the time until the next. Never more men in a minute: a bad officer sends them in driblets, a good one waits and sends them together. */
  mass: number;
  /** 0 to 1: how much of what is good about a plan they see. The rest is chance. */
  judgement: number;
  /** How often an officer orders the first thing that comes to his mind. */
  mistakes: number;
  /** Warnings: every wind-up times this. */
  windup: number;
  /** Ticks between a call and those it announces. */
  call: number;
  /** Patience: seconds they lie in wait before they come and look. */
  patience: number;
  /** Use of the ground: how much they prefer a way in that the players do not watch, 0 to 1. */
  ground: number;
  /** Supplies: ticks between two gifts while it is quiet and during a fight, and the men in the field. */
  gifts: readonly [quiet: number, fight: number];
  men: number;
  /** Learning: a habit counts from here on, 0 to 1, and so many answers are in the field at once. */
  notices: number;
  answers: number;
}

export const MINDS = {
  easy: {
    melee: 1, ranged: 1, perSecond: 30, gap: 38, shots: 110,
    tactics: ['press', 'waves'], mass: 0.75, judgement: 0.15, mistakes: 0.4, windup: 1.3, call: 150, patience: 12, ground: 0, gifts: [330, 840], men: 0.75, notices: 0.68, answers: 1,
  },
  regular: {
    melee: 2, ranged: 1, perSecond: 45, gap: 27, shots: 70,
    tactics: ['press', 'waves', 'pincer', 'screen', 'wait'], mass: 1, judgement: 0.6, mistakes: 0.18, windup: 1, call: 105, patience: 22, ground: 0.45, gifts: [450, 1200], men: 1, notices: 0.55, answers: 1,
  },
  hard: {
    melee: 3, ranged: 1, perSecond: 65, gap: 16, shots: 42,
    tactics: ['press', 'waves', 'pincer', 'screen', 'wait'], mass: 1.6, judgement: 1, mistakes: 0.04, windup: 0.88, call: 75, patience: 40, ground: 1, gifts: [600, 1650], men: 1.15, notices: 0.42, answers: 2,
  },
} as const satisfies Record<string, Mind>;
export type Level = keyof typeof MINDS;

/** 0.4 s. Nobody reacts to anything faster than 0.35 s, so nothing hits sooner. */
export const FLOOR = 12;
export const mind = (g: { s: { difficulty: Level } }): Mind => MINDS[g.s.difficulty];
/** Ticks between the first sign of a blow and the blow. */
export const windup = (g: { s: { difficulty: Level } }, ticks: number) => Math.max(FLOOR, Math.round(ticks * MINDS[g.s.difficulty].windup));
