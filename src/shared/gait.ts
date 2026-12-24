// How fast a player goes, how soon he gets there and how he comes to rest. The only place where these numbers stand: `walk` in movement.ts
// moves him by them on the host and on his own machine, soldiers and missions are scaled from them. Where they come from: docs/LOCOMOTION.md.
// Only + - * / and Math.sqrt here, which give the same last digit on every machine.

/** Metres per second. */
export const PACE = {
  /** Nothing is wrong, or he holds the key for it. */
  walk: 1.6,
  /** Danger: W alone. */
  jog: 3.5,
  sprint: 6,
  /** With the weapon at his cheek. */
  aim: 1.55,
  crouch: 1.5,
  /** Crouched and aiming. */
  creep: 1.05,
  /** On hands and knees, badly hurt. */
  crawl: 0.8,
};
/** What is left of a speed when he goes sideways and backwards. */
export const SIDEWAYS = 0.88, BACKWARDS = 0.72;

/** Metres per second and second. */
export const PUSH = {
  /** From standing, and what is left of it at full sprint. */
  start: 8.5, late: 2.6,
  /** Against the way he goes: letting go of the keys, or turning back. */
  brake: 8.5,
  /** Across it: how tight a bend can be. Radius = speed² / bend. */
  bend: 9,
};

/** The new way of moving is behind `?gait=2` until soldiers and missions fit it. */
export const gait = { on: false };
