import type { Line, Piece } from '../../../src/shared/course.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { cue, flat, move, nearest, on, pressed, up, type C } from '../06-home-court/small.ts';
import { areas, BOX, house, LAKE, pocket, POCKETS, STAGE, WALK_WAY } from './places.ts';
import { launch, take } from './quiet.ts';
import { lines } from './lines.ts';

// The theatre under the light. Forty years ago people sat here and looked at mermaids through glass. Somebody has been sitting in it
// since midnight and knocks. One dives from air to air, under their boats, and while one is down there something fetches the crew's own.
//
// The engine cannot dive yet (STATUS.md, Needs from others). Until it can, every breath is a line that carries: he steers to the
// left and to the right, and what he steers round is lamplight.

/** From one box to the next. Metres of the theatre, y under the surface. */
const line = (id: string, speed: number, width: number, points: Vec3[]): Line => ({ id, kind: 'sweep', speed, width, points: points.map(([x, y, z]) => house(x, y, z)) });
const [A, B, D] = POCKETS;
export const dives: Line[] = [
  // Down through the light, over the seats towards the stage, and round into the lamp box at the side.
  line('down', 2.7, 1.6, [[4.3, -1.4, -6.8], [3.4, -2.6, -4.6], [0.6, -3, -0.6], [-2.6, -3.1, 1.6], [-6, -2.8, 0.6], [A[0] + 0.3, -2.2, A[1] + 0.8], [A[0], -1.5, A[1]]]),
  // Over the rows: short, and their boats are above it.
  line('rows', 2.7, 2.6, [[A[0], -1.6, A[1]], [-6, -2.6, -2.2], [-2, -3, -0.6], [3, -3, 2.4], [6.8, -2.6, 5], [B[0], -1.5, B[1]]]),
  // Along the wall and through the pit in front of the stage: long and dark, and something lies in it.
  line('pit', 2.5, 0.7, [[A[0], -1.6, A[1]], [-9, -3, 1.4], [-8.4, -3.5, 5], [-4, -3.6, 6.8], [2, -3.6, 7.2], [6.4, -3.2, 7], [B[0], -1.5, B[1]]]),
  // Across the stage, from the prompter's side to the room behind it.
  line('stage', 2.6, 2.4, [[B[0], -1.6, B[1]], [6, -2.8, 8.4], [1.6, -2.9, 9.8], [-2.6, -2.9, 11], [D[0], -1.5, D[1]]]),
  // Back again for the trident, which lies in the middle of the stage.
  line('fetch', 2.5, 0.8, [[D[0], -1.6, D[1]], [-2.4, -3, 10.4], [1.4, -3.2, 9.4], [5.4, -3, 7.6], [B[0], -1.5, B[1]]]),
  // And out, when the thing behind the stage turns round.
  { id: 'current', kind: 'sweep', speed: 12, width: 2.2, points: [pocket(2), house(-7, -2.4, 18), ...([[618, -340], [606, -318], [598, -296], [604, -280], [622, -268], [648, -263], [676, -262], [694, -262]] as const).map(([x, z]): Vec3 => [x, LAKE - 2.3, z]), [705, LAKE - 1.3, -261.5]] },
];
const mass = (x: number, y: number, z: number, hx: number, hy: number, hz: number, look: 'wood' | 'steel' | 'concrete') => ({ at: [x, y, z] as Vec3, half: [hx, hy, hz] as Vec3, surface: look === 'steel' ? 'metal' as const : look, look });
/** Six rows of benches on the ground, a gangway through them, and the stage with its frame. Nobody has painted it since. */
export const theatre: Piece = {
  id: 'theatre', at: [645, LAKE, -375], yaw: STAGE, keys: [],
  blocks: [
    ...[-6.5, -4.7, -2.9, -1.1, 0.7, 2.5].flatMap((z) => [-3.6, 3.6].flatMap((x) => [mass(x, -3.72, z, 2.5, 0.05, 0.24, 'wood'), mass(x, -3.45, z - 0.26, 2.5, 0.22, 0.04, 'wood'), mass(x, -3.95, z, 2.2, 0.2, 0.06, 'concrete')])),
    mass(0, -3.8, 11, 5.4, 0.3, 3, 'wood'), mass(-5.6, -2.6, 8.3, 0.25, 1.5, 0.25, 'concrete'), mass(5.6, -2.6, 8.3, 0.25, 1.5, 0.25, 'concrete'), mass(0, -1.25, 8.3, 5.85, 0.2, 0.25, 'wood'),
  ],
};
/** Tin boxes with air in them, half out of the water. No boat sees in, and one leaves them only downwards. */
export const boxes: Piece = {
  id: 'boxes', at: [645, LAKE, -375], yaw: STAGE, keys: [],
  blocks: POCKETS.flatMap(([x, z]) => [
    ...([[BOX + 0.08, 0], [-BOX - 0.08, 0]] as const).map(([dx]) => ({ at: [x + dx, -0.25, z] as Vec3, half: [0.08, 1.4, BOX + 0.16] as Vec3, surface: 'metal' as const, look: 'steel' as const })),
    ...([BOX + 0.08, -BOX - 0.08] as const).map((dz) => ({ at: [x, -0.25, z + dz] as Vec3, half: [BOX, 1.4, 0.08] as Vec3, surface: 'metal' as const, look: 'steel' as const })),
    { at: [x, 1.2, z] as Vec3, half: [BOX + 0.16, 0.05, BOX + 0.16] as Vec3, surface: 'metal' as const, look: 'steel' as const },
  ]),
};

/** In which box somebody is, or -1. */
export const boxOf = (p: PlayerState) => (p.position[1] > LAKE - 2.2 && p.position[1] < LAKE + 0.4 && !p.stunt ? POCKETS.findIndex((_, i) => flat(p.position, pocket(i)) < BOX + 0.5) : -1);
const lineOf = (c: C, p: PlayerState) => (p.stunt?.kind === 'swept' ? host(c).world.course!.def.lines![p.stunt.on].id : '');

/** Somebody lets go of the air. Whoever is right beside him goes with him. */
function breathe(c: C, prop: string, id: string) {
  const q = c.prop(prop)!, who = nearest(c, q.position, up(c).filter((p) => !p.stunt));
  if (pressed(c, prop) && who && flat(who.position, q.position) < 3) { c.act({ sweep: id, near: [...who.position], radius: 1.2 }); cue(c, 'dive/' + id); mark(c, 'dived/' + id); }
}
const IN: readonly (readonly [prop: string, line: string, pocket: number])[] = [['rows', 'rows', 0], ['pit', 'pit', 0], ['stage', 'stage', 1], ['fetch', 'fetch', 2]];
/** A boat right above the box, and somebody reaches for it from inside: they push him back down with the pole. */
function kept(c: C) {
  const { s } = host(c), k = c.counters;
  for (const p of up(c)) {
    const was = k['box/' + p.id];
    if (p.vehicle !== null && was >= 0) {
      const v = s.vehicles[p.vehicle], at = pocket(was);
      v.occupants = v.occupants.filter((id) => id !== p.id);
      p.vehicle = null;
      p.stance = 'stand';
      p.position = [...at];
      p.velocity = [0, 0, 0];
      cue(c, 'house/pole');
    } else k['box/' + p.id] = boxOf(p);
  }
}
export function breaths(c: C) {
  kept(c);
  for (const [prop, id, box] of IN) {
    breathe(c, prop, id);
    // While a hook feels about in the prompter's box nobody lets go of the air. And nobody goes for the trident before he knows of it.
    const wait = prop === 'stage' ? pole(c) : prop === 'fetch' ? since(c, 'say/iron') < 1 || c.counters.trident !== undefined : false;
    on(c, prop, !wait && up(c).some((p) => boxOf(p) === box));
  }
  up(c).forEach((p) => { const i = boxOf(p); if (i >= 0 && mark(c, `air/${p.id}/${i}`)) cue(c, 'house/air/' + i); });
}

/** The first time in the second box: they have heard something, and put a boat hook through the hole in its lid. */
function pole(c: C) {
  const there = up(c).filter((p) => boxOf(p) === 1), k = c.counters;
  if (there.length && k['house/pole'] === undefined && c.alive('over0') + c.alive('over1') > 0) { mark(c, 'house/pole'); cue(c, 'house/pole'); }
  const t = since(c, 'house/pole');
  if (t > 3.4 && mark(c, 'house/pole/2')) cue(c, 'house/pole');
  return t >= 0 && t < 6.5;
}

// ---- Above
/** They have come for the one who rang, and feel for him with poles. Up and down over the whole length of it, one after the other. */
const OVER: Vec3[][] = [[house(-1, 0, -21), house(-0.4, 0, 21), house(3, 0, 21), house(2.6, 0, -21)], [house(2.8, 0, 20), house(2.4, 0, -20), house(-1.4, 0, -20), house(-0.6, 0, 20)]];
/** Metres from the middle of a boat within which its lamp reaches the ground, and how long he can be in it. */
const LAMP = 2.7, LONG = 0.4;
export function over(c: C) {
  const k = c.counters;
  // Not before somebody is under water and cannot see where they come from.
  if (k['house/over'] === undefined && since(c, 'dived/down') < 0) return;
  if (mark(c, 'house/over')) OVER.forEach((route, i) => {
    launch(c, 'over' + i, route[0], STAGE + (i ? 0 : Math.PI), ['lantern', 'lantern'], 'work');
    c.act({ patrol: 'over' + i, route: [...route.slice(1), route[0]], speed: 1.9 });
  });
  for (const p of up(c)) {
    const id = lineOf(c, p), key = 'lit/' + p.id;
    if (id !== 'rows' && id !== 'stage' && id !== 'fetch') { delete k[key]; continue; }
    const lamp = [0, 1].some((i) => { const v = c.vehicle('over' + i); return v && v.health > 0 && v.held === undefined && c.alive('over' + i) > 0 && flat(v.position, p.position) < LAMP; });
    k[key] = lamp ? (k[key] ?? 0) + 1 : 0;
    if (k[key] !== Math.round(LONG * 30) || (since(c, 'prod/' + p.id) >= 0 && since(c, 'prod/' + p.id) < 3)) continue;
    k['prod/' + p.id] = c.tick;
    p.health = Math.max(12, p.health - 16);
    cue(c, 'house/prods');
    if (mark(c, 'say/prods')) c.act(lines.prods);
  }
}

// ---- Below
/** What lies in the pit, and at last turns round. */
export const COIL: Vec3 = house(-1, -3.9, 7);
/** Real iron, from the mermaid show. */
export const TRIDENT: Vec3 = house(1.4, -3.6, 9.4);
/** Where the one sits who knocks. */
export const SEAT: Vec3 = pocket(2, 0.9, 0.9);
/** Seconds from the open grate until the lake goes with it. */
const TURNS = 6;
export function knocks(c: C) {
  const k = c.counters, there = up(c).some((p) => boxOf(p) === 2);
  k.knocks ??= c.tick;
  if (mark(c, 'swimmer/sits')) move(c, 'swimmer', SEAT);
  if (!there && k['house/found'] === undefined && (c.tick - k.knocks) % 210 === 60) cue(c, 'house/knock');
  // Whoever brushes past it in the dark has woken it a little. It is nearer later on.
  for (const p of up(c)) if (lineOf(c, p) === 'pit' && flat(p.position, COIL) < 2.5 && mark(c, 'house/touch')) cue(c, 'house/touch');
  if (there && mark(c, 'house/found')) { cue(c, 'house/found'); c.act(lines.real); }
  const t = since(c, 'house/found');
  if (t > 3.2 && mark(c, 'say/shoes')) c.act(lines.shoes);
  if (t > 6.2 && mark(c, 'say/foot')) c.act(lines.foot);
  if (t > 9.6 && mark(c, 'say/iron')) c.act(lines.iron);
  for (const p of up(c)) if (p.stunt?.kind === 'swept' && flat(p.position, TRIDENT) < 1.5 && t > 9.6 && mark(c, 'trident')) cue(c, 'house/trident');
  on(c, 'grate', k.trident !== undefined && there && !c.used('grate'));
  // The plan was to come up again and row away. Then something above them bumps against wood that is theirs.
  if (since(c, 'trident') > 2 && mark(c, 'house/boat')) cue(c, 'deep/bumps');
  const s = since(c, 'house/boat');
  for (const at of [1.1, 2.1]) if (s > at && mark(c, 'house/boat/' + at)) cue(c, 'deep/bumps');
  // It waits until somebody is on his way over the stage again and sees it.
  if (s > 3 && (up(c).some((p) => lineOf(c, p) === 'stage') || there && s > 8) && mark(c, 'house/sinks')) sinks(c);
  if (there && since(c, 'house/sinks') > 4 && mark(c, 'say/ours')) c.act(lines.ours);
  if (c.used('grate') && mark(c, 'house/free')) { cue(c, 'house/free'); c.act(lines.turns); }
  const f = since(c, 'house/free');
  if (f > 2.5 && mark(c, 'house/wakes')) cue(c, 'house/wakes');
  if (f > TURNS) out(c);
}
/** Their own boat comes down through the light and sets itself on the stage. */
function sinks(c: C) {
  const v = c.vehicle('glass');
  cue(c, 'house/sinks');
  // And one of those with the lamps. The other one goes home.
  take(c, 'over0');
  c.act({ group: 'over1', pose: 'spectate' });
  c.act({ patrol: 'over1', route: [areas.bend.center], speed: 4 });
  if (!v || !(v.health > 0) || v.occupants.length) return;
  v.health = 0;
  v.held = 0;
  v.position = [v.position[0], -900, v.position[2]];
}
/** Everybody goes with it, wherever he is by now. */
function out(c: C) {
  if (mark(c, 'house/current')) { cue(c, 'house/current'); for (const i of [0, 1]) c.act({ group: 'over' + i, pose: 'flee' }); }
  const t = since(c, 'house/current');
  if (t > 6) return;
  for (const p of up(c)) if (p.vehicle === null && !p.stunt && flat(p.position, areas.theatre.center) < 26 && c.tick % 20 === 0) c.act({ sweep: 'current', near: [...p.position], radius: 1.5 });
}
/** Whoever sits in a box while the others are already somewhere else is not left there. */
export function forgotten(c: C) { if (c.tick % 60 === 0) for (const p of up(c)) if (boxOf(p) >= 0) c.act({ sweep: 'current', near: [...p.position], radius: 1.5 }); }

/** The next air, or the way down to it. For whoever leaves by boat after all, the narrows. */
export function wayDown(c: C): Vec3 {
  const boxed = up(c).map(boxOf).filter((i) => i >= 0), swept = up(c).map((p) => lineOf(c, p)).filter(Boolean);
  if (swept.includes('current') || c.counters['house/current'] !== undefined) return [WALK_WAY[0][0], LAKE + 0.4, WALK_WAY[0][1]];
  const lead = up(c)[0];
  if (lead && lead.vehicle !== null && flat(lead.position, areas.theatre.center) > 85) return areas.bend.center;
  const iron = c.counters.trident !== undefined;
  if (boxed.includes(2) && since(c, 'say/iron') > 1 && !iron) return pocket(1);
  if (boxed.includes(2) || swept.includes('stage')) return pocket(2);
  if (swept.includes('fetch')) return pocket(1);
  if (boxed.includes(1) || swept.includes('rows') || swept.includes('pit')) return boxed.includes(1) ? pocket(2) : pocket(1);
  return boxed.includes(0) ? pocket(1) : swept.includes('down') ? pocket(0) : areas.spring.center;
}
