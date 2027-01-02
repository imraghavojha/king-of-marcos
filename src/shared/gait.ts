// How fast a player goes, how soon he gets there and how he comes to rest. The only place where these numbers stand: `walk` in movement.ts
// moves him by them on the host and on his own machine, soldiers and missions are scaled from them. Where they come from: docs/LOCOMOTION.md.
// Only + - * / and Math.sqrt here, which give the same last digit on every machine.

/** Metres per second. */
export const PACE = {
  /** Nothing is wrong, or he holds the key for it. */
  walk: 1.6,
  /** Danger: W alone. */
  jog: 3.2,
  sprint: 5.2,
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

/**
 * Metres per second and second. A shooter answers at once: a jog is there 0.2 s after the key and gone 0.17 s after it, a sprint is there after 0.3 s
 * and stands after 0.24 s and half a metre, and not sooner: harder than that one sees it jerk his head (motion/leaps.test.ts). Until 1 January it was 0.65 and 0.4 s, and nearly a metre, for the weight of it: whoever let go beside an edge, a
 * rail or a corner was carried on, and an independent review refused it (docs/evidence/codex/review-movement-1.md). His weight is in what is
 * drawn (characters/mover) and not in the answer to the key. The Last of Us II takes about 0.75 s to come to rest, but its body and its place go
 * apart meanwhile (docs/LOCOMOTION-STUDY.md).
 */
export const PUSH = {
  /** Into a jog or a sprint, what is left of it above a jog, and into a walk. */
  start: 20, late: 17, stroll: 8,
  /** The first step is a lean and not yet a push: so much of it from rest, all of it from `off` metres per second. */
  rest: 0.6, off: 1.2,
  /** Against the way he goes: letting go of the keys, or turning back. So much, and a little more for every metre per second he has. */
  brake: 15, harder: 2.6,
  /** Times the brake: when he pushes off the other way, and when it matters, that is aiming, shooting or going down behind cover. */
  back: 1.1, hurry: 1.25,
  /** Across it: how tight a bend can be. Radius = speed² / bend: 0.7 m at a jog, 1.8 m at a sprint. */
  bend: 15,
};

/** Metres per second that are left to him right after a blow that was faster than he can run. */
const THROWN = 3;
/** What is left of the pace on stairs or a slope as steep as stairs, up and down: at a walk, a jog, a sprint. Down, everybody is careful. */
const CLIMB = [0.78, 0.62, 0.52], DESCEND = [0.72, 0.54, 0.37];

/**
 * Everybody moves this way, on the server and on every machine. Alone, `?gait=1` brings back the old one for a comparison; the simulation of
 * solo play runs in a worker that has the page's query as its name. In a room both sides have to agree to the last digit, so there it does nothing.
 */
const asked = globalThis as { location?: { search?: string }; name?: string }, query = `${asked.location?.search ?? ''}${typeof asked.name === 'string' ? asked.name : ''}`;
export const gait = { on: !/[?&]gait=1\b/.test(query) || /[?&](host|join)=/.test(query) };

/** What of his pace is left when he goes this way without turning his body: 1 forwards, 0 sideways, -1 backwards. */
export const facing = (along: number) => SIDEWAYS + ((along > 0 ? 1 : BACKWARDS) - SIDEWAYS) * along * along;
/** `rise`: metres up per metre forwards, `pace`: metres per second on the flat. */
export function steepness(rise: number, pace: number = PACE.jog) {
  const [walk, jog, sprint] = rise > 0 ? CLIMB : DESCEND, k = Math.max(0, Math.min(2, pace < PACE.jog ? (pace - PACE.walk) / (PACE.jog - PACE.walk) : 1 + (pace - PACE.jog) / (PACE.sprint - PACE.jog)));
  return 1 - (1 - (k < 1 ? walk + (jog - walk) * k : jog + (sprint - jog) * (k - 1))) * Math.min(1, Math.abs(rise) / 0.6);
}

/**
 * One step of the simulation from the speed he has to the one he wants. Legs can only push so hard, and how hard depends on the way:
 * least into a run that is already fast, most against it and across it. So speed builds up, runs out, and a fast man takes a wide bend.
 * `grip` is 1 on firm ground. `hurry`: he aims, shoots or goes down behind cover. Nobody may feel stuck under fire, so he starts at once and
 * stops harder still. Nothing is remembered but the speed itself.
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
    const along = (x * v[0] + z * v[2]) / (far * now);
    // Below a jog the first few strides do the work. Above it lengthen the stride
    // gradually. He plants hard on a reversal.
    const reverse = wants > 0.05 && wantX * v[0] + wantZ * v[2] < 0;
    const brake = (PUSH.brake + PUSH.harder * now) * (hurry ? PUSH.hurry : reverse ? PUSH.back : 1);
    const on = along > 0 ? Math.min(push, PUSH.late + (PUSH.start - PUSH.late) * Math.min(1, Math.max(0, (PACE.jog - now) / 0.37))) : brake;
    most = 1 / Math.sqrt((along * along) / (on * on) + (1 - along * along) / (PUSH.bend * PUSH.bend));
  } else if (hurry) most = Math.max(most, PUSH.start);
  // The last of it comes softly, or he would jerk as he arrives at his pace.
  const step = Math.min(most * grip * dt, far * 0.88) / far;
  v[0] += x * step; v[2] += z * step;
}

/** The speed he wants, in eighths of a metre per second, as one whole number. 0 is standing. */
export const packWish = (x: number, z: number) => { const a = Math.round(x * 8), b = Math.round(z * 8); return a || b ? (a + 64) * 128 + b + 64 : 0; };
export function wished(wish: number | undefined, out: { x: number; z: number }) { out.x = wish ? ((wish >> 7) - 64) / 8 : 0; out.z = wish ? ((wish & 127) - 64) / 8 : 0; }

/** One step of somebody who has been struck: three quarters of the speed is left, and his own will comes back slowly. */
/** Somebody who was thrown (sim/felled.ts), on the flat, as bodies.ts moves him: what rubs, what of it while only his feet drag, and what pulls him down. */
const RUBS = 0.6, DRAG = 0.7 * RUBS, FALLS = 9.81, SLAMS = 4, comes = (up: number) => (up + Math.sqrt(up * up + 1.6 * FALLS)) / FALLS;
/** Metres a throw takes him that begins with `speed` and `up`: in the air he keeps his speed, then his feet drag until his trunk is down, that costs him so much as goes into the ground, and the rest runs out. */
export const thrownFar = (speed: number, up: number) => {
  const air = (2 * up) / FALLS, less = DRAG * FALLS * (comes(up) - air), down = Math.max(0, speed - less), left = Math.max(0, down - RUBS * SLAMS);
  return speed * air + (speed * speed - down * down) / (2 * DRAG * FALLS) + (left * left) / (2 * RUBS * FALLS);
};
/** The speed that takes him so far. */
export const thrownBy = (metres: number, up: number) => {
  let low = 0, high = 40;
  for (let i = 0; i < 24; i++) { const v = (low + high) / 2; if (thrownFar(v, up) < metres) low = v; else high = v; }
  return metres > 0 ? high : 0;
};
export function stagger(v: [number, number, number], wantX: number, wantZ: number) { v[0] = v[0] * 0.73 + wantX * 0.05; v[2] = v[2] * 0.73 + wantZ * 0.05; }
/**
 * A push that he takes on his feet (sim/jostle.ts): no jerk as from a blow, but steps to catch himself. It lasts at most `steps`, and the speed he was
 * given runs out evenly meanwhile. `mark` + steps left stands in `motion.thrown`, so nothing else has to be sent. `sure`: with so few left he has
 * his balance again and may aim.
 */
export const REEL = { steps: 12, mark: 32, sure: 9 };
/** Steps he still reels, or 0. */
export const reeling = (thrown: number | undefined) => (thrown !== undefined && thrown > REEL.mark ? thrown - REEL.mark : 0);
/** What his keys count for in this step, 0 to 1. Less the harder he was pushed, and all of it again when he stands. */
export const willing = (thrown: number | undefined) => Math.max(0, 1 - reeling(thrown) / REEL.steps);
export function reel(v: [number, number, number], wantX: number, wantZ: number, thrown: number) {
  const left = reeling(thrown), k = (left - 1) / left, w = willing(thrown);
  v[0] = wantX * w + (v[0] - wantX * w) * k; v[2] = wantZ * w + (v[2] - wantZ * w) * k;
}
/** Metres that a push of so many metres per second takes somebody who wants to stand. */
export const reels = (speed: number, steps: number) => (speed * (steps - 1)) / 60;
/** All numbers that decide where a step ends. Part of what a page and a server compare before they play together, see PROTOCOL. */
export const FEEL = JSON.stringify([PACE, SIDEWAYS, BACKWARDS, PUSH, THROWN, REEL, CLIMB, DESCEND, gait.on]);
/** The speed of what carried him, in one whole number: `rode` in his motion. In 64ths of a metre per second, up to 32 each way: coarser, he would drift against the rail beside him while he is in the air. */
export const packRode = (x: number, z: number) => { const n = (q: number) => Math.max(1, Math.min(4095, Math.round(q * 64) + 2048)); return n(x) * 4096 + n(z); };
