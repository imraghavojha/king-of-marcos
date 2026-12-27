// 9e7bad29 gait input only. Use today's contact, stagger and recovery rules.
export * from '../../src/shared/gait.ts';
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
/** Metres per second and second. */
export const PUSH = {
  /** Into a jog or a sprint, what is left of it at full sprint, and into a walk. */
  start: 8.5, late: 2.6, stroll: 4.3,
  /** The first step is a lean and not yet a push: so much of it from rest, all of it from `off` metres per second. Turning back he goes through this too, so there is a moment in which he hardly moves. */
  rest: 0.45, off: 1.2,
  /** Against the way he goes: letting go of the keys, or turning back. So much, and a little more for every metre per second he has. */
  brake: 7.2, harder: 0.05,
  /** Times the brake: when he pushes off the other way, and when it matters, that is aiming, shooting or going down behind cover. */
  back: 1.35, hurry: 1.6,
  /** Across it: how tight a bend can be. Radius = speed² / bend. */
  bend: 9,
};

/** Metres per second that are left to him right after a blow that was faster than he can run. */
const THROWN = 3;
/** What is left of the pace on stairs or a slope as steep as stairs, up and down: at a walk, a jog, a sprint. Down, everybody is careful. */
const CLIMB = [0.78, 0.62, 0.52], DESCEND = [0.72, 0.54, 0.37];
/** `rise`: metres up per metre forwards, `pace`: metres per second on the flat. */
export function steepness(rise: number, pace: number = PACE.jog) {
  const [walk, jog, sprint] = rise > 0 ? CLIMB : DESCEND, k = Math.max(0, Math.min(2, pace < PACE.jog ? (pace - PACE.walk) / (PACE.jog - PACE.walk) : 1 + (pace - PACE.jog) / (PACE.sprint - PACE.jog)));
  return 1 - (1 - (k < 1 ? walk + (jog - walk) * k : jog + (sprint - jog) * (k - 1))) * Math.min(1, Math.abs(rise) / 0.6);
}

/**
 * One step of the simulation from the speed he has to the one he wants. Legs can only push so hard, and how hard depends on the way:
 * least into a run that is already fast, most against it and across it. So speed builds up, runs out, and a fast man takes a wide bend.
 * `grip` is 1 on firm ground. `hurry`: he aims, shoots or goes down behind cover. Nobody may feel stuck under fire, so he starts at once and
 * stops in two steps instead of four. Nothing is remembered but the speed itself.
 */
export function drive(v: [number, number, number], wantX: number, wantZ: number, grip: number, dt: number, hurry = false) {
  const x = wantX - v[0], z = wantZ - v[2], far = Math.sqrt(x * x + z * z), now = Math.sqrt(v[0] * v[0] + v[2] * v[2]);
  if (far < 0.02) { v[0] = wantX; v[2] = wantZ; return; }
  // Faster than legs go he was thrown: a blow, a blast, a slide. Going that way anyway he runs it out, else he catches himself within a
  // step or two and does not skate.
  if (now > PACE.sprint * 1.06) {
    const goes = wantX * v[0] + wantZ * v[2] > 0.5 * now * PACE.jog, left = goes ? Math.max(PACE.sprint, now - 16 * dt) : Math.max(THROWN, now * 0.45);
    v[0] *= left / now; v[2] *= left / now; return;
  }
  const wants = Math.sqrt(wantX * wantX + wantZ * wantZ), begin = hurry ? 1 : PUSH.rest + (1 - PUSH.rest) * Math.min(1, now / PUSH.off);
  const push = (PUSH.stroll + (PUSH.start - PUSH.stroll) * Math.max(0, Math.min(1, (wants - PACE.walk) / (PACE.jog - PACE.walk)))) * begin;
  let most = wants > 0.05 ? push : PUSH.brake;
  if (now > 0.25) {
    const along = (x * v[0] + z * v[2]) / (far * now), on = along > 0 ? push + (PUSH.late - push) * Math.min(1, now / PACE.sprint) : (PUSH.brake + PUSH.harder * now) * (hurry ? PUSH.hurry : wants > 0.05 && wantX * v[0] + wantZ * v[2] < 0 ? PUSH.back : 1);
    most = 1 / Math.sqrt((along * along) / (on * on) + (1 - along * along) / (PUSH.bend * PUSH.bend));
  } else if (hurry) most = Math.max(most, PUSH.start);
  // The last of it comes softly, or he would jerk as he arrives at his pace.
  const step = Math.min(most * grip * dt, far * 0.5) / far;
  v[0] += x * step; v[2] += z * step;
}
