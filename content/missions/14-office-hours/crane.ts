import type { Block, CourseDef, Key } from '../../../src/shared/course.ts';
import type { Action, Big, MissionContext, Spot } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { pose, poses } from '../../../src/sim/roles.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { lines } from './lines.ts';

// From the open top floor of Sima Hall onto the load of the tower crane, out over the street, once round the mast while they shoot
// at it, and through the roll-up door into the forge. After the winch in Uncharted 4. The arc was measured in the real city.
type C = MissionContext;

// Mast and arm are drawn in src/client/stage/missions/14.ts, as lattice. Here they are only there to be hit.
/** The mast, on free ground beside Thornton House. The load hangs 66.7 m from it at first, and 70.6 m at the end. */
export const MAST: Vec3 = [-719, -1.4, 267];
export const JIB = 47;
const DECK = 25, OUT = -66.7, SIDE = -0.65;
export const seat = (x: number, z: number): Vec3 => [OUT + x, 0.02, SIDE + z];

const plank = (at: Vec3, half: Vec3, more: Partial<Block> = {}): Block => ({ at: [OUT + at[0], at[1], SIDE + at[2]], half, look: 'wood', surface: 'wood', ...more });
const steel = (at: Vec3, half: Vec3, more: Partial<Block> = {}): Block => ({ at: [OUT + at[0], at[1], SIDE + at[2]], half, look: 'steel', surface: 'metal', ...more });
const both = [-1, 1];
/** A bundle of beams with boards on it, 3.4 m wide and 4.8 long, and a low rail on three sides. The fourth is where one steps on. */
const load: Block[] = [
  plank([0, -0.08, 0], [1.7, 0.08, 2.4]), ...[-1.2, -0.4, 0.4, 1.2].map((x) => steel([x, -0.32, 0], [0.13, 0.17, 2.6])),
  // Two bars all round, not a board: whoever stands there wants to see what is below.
  ...[0.45, 0.92].flatMap((y) => [steel([1.64, y, 0], [0.03, 0.04, 2.4]), ...both.map((z) => steel([0, y, z * 2.36], [1.7, 0.04, 0.03]))]),
  // The gangway. It lies on the floor of the seventh storey until the load goes, and covers the gap that one would fall through.
  plank([-2.25, 0.015, 0], [0.75, 0.03, 1.3]),
  // Four chains from the corners to one hook. They lean inwards, so that nothing stands between a passenger and the view.
  ...both.flatMap((x) => both.map((z) => steel([x * 0.8, 2.3, z * 1.15], [0.018, 0.018, 2.68], { yaw: Math.atan2(x * 1.55, z * 2.25), pitch: 1.035 }))), steel([0, 4.75, 0], [0.16, 0.34, 0.16]),
];
const key = (t: number, yaw: number, down: number, tilt: number, reach = 0, ease?: Key['ease']): Key => ({
  // Outwards along the arm is where the load is, seen from the mast.
  t, turn: [yaw, tilt, 0], move: [-reach * Math.cos(yaw), down, reach * Math.sin(yaw)], ...(ease && { ease }),
});
/** Seconds after the brake lets go. `reach` is where the trolley runs on the arm: first towards the mast, out of the slot, and at the end outwards. */
const swing: Key[] = [
  key(0.9, 0, -0.12, 0.02, -2.5, 'fall'), key(2.6, 0.03, -1.6, -0.04, -9, 'linear'), key(6, 0.55, -3, 0.05, -6), key(9, 1.16, -4, -0.04, 0, 'linear'),
  // One of the two ropes goes. No drop here is faster than 15 metres a second, or the load leaves whoever stands on it behind in the air.
  key(9.7, 1.3, -6.6, 0.17, 0, 'fall'), key(10.4, 1.42, -5.7, 0.13, 0, 'stop'), key(14.6, 2.14, -6.3, 0.09, 0, 'linear'),
  // Above the trees until there. And then the drum of the winch slips, and there is no bottom to it.
  key(17, 2.57, -25, 0.05, 1, 'fall'), key(17.7, 2.7, -26, -0.05, 1, 'stop'),
  // A little farther out there, past the lamp on the kerb: it went through the rail.
  key(20.2, 3.155, -28.05, 0.003, 3.15, 'linear'), key(21, 3.3, -28.7, 0.02, 3.3, 'linear'),
  key(22.5, 3.56, -29.35, 0.02, 3.9, 'linear'), key(23.6, 3.66, -29.5, 0.09, 3.9, 'stop'),
];
const /** From here on it runs just above the street. */ LOW_AT = 19, PORCH_AT = 21.6, DOOR_AT = 22.2, HOME = 23.6;
const at0: Vec3 = [MAST[0], DECK, MAST[2]];
/** Where a point of the load is, `t` seconds after the brake, for ropes, lamps and shadows. */
export function loadAt(t: number, p: Vec3 = [OUT, 0, SIDE]): Vec3 {
  let from: Key = { t: 0, move: [0, 0, 0], turn: [0, 0, 0] }, to = from;
  for (const k of swing) { from = to; to = k; if (k.t >= t) break; }
  const span = to.t - from.t, u = span > 0 ? Math.max(0, Math.min(1, (t - from.t) / span)) : 1, k = to.ease === 'fall' ? u * u : to.ease === 'stop' ? u * (2 - u) : to.ease === 'linear' ? u : u * u * (3 - 2 * u), m = (n: number) => from.move![n] + (to.move![n] - from.move![n]) * k, a = from.turn![0] + (to.turn![0] - from.turn![0]) * k;
  return [at0[0] + m(0) + p[0] * Math.cos(a) + p[2] * Math.sin(a), at0[1] + m(1) + p[1], at0[2] + m(2) - p[0] * Math.sin(a) + p[2] * Math.cos(a)];
}
export const armAt = (t: number) => { const [x, , z] = loadAt(t); return Math.atan2(z - MAST[2], -(x - MAST[0])); };

export const course: CourseDef = {
  pieces: [
    { id: 'mast', at: MAST, keys: [], blocks: [{ at: [0, 24.6, 0], half: [0.95, 24.6, 0.95], look: 'none', surface: 'metal' }, { at: [0, 0.6, 0], half: [2.6, 0.6, 2.6] }] },
    {
      id: 'arm', at: [MAST[0], JIB, MAST[2]], blocks: [{ at: [-36, 0.4, 0], half: [37, 0.35, 0.55], look: 'none', surface: 'metal' }, { at: [9, 0.4, 0], half: [9, 0.35, 0.55], look: 'none', surface: 'metal' }, { at: [15.5, -0.9, 0], half: [2, 1.3, 1], look: 'none' }, { at: [-2.2, -1.4, 0.2], half: [0.9, 1.1, 0.9], look: 'none' }],
      keys: swing.map(({ t, turn, ease }) => ({ t, turn: [turn![0], 0, 0] as Vec3, ...(ease && ease !== 'fall' && { ease }) })),
    },
    {
      id: 'load', at: at0, blocks: load, keys: swing,
      loose: [{ model: 'crate', at: [OUT + 1.1, 0, SIDE + 1.7], half: [0.35, 0.35, 0.35], grip: 0.11 }, { model: 'barrel', at: [OUT + 1.2, 0, SIDE - 1.8], half: [0.3, 0.45, 0.3], grip: 0.09 }],
      cues: [
        { t: 0, what: 'creak', at: [OUT, 4, SIDE], energy: 0.7 }, { t: 0.9, what: 'hit', at: [OUT, 4, SIDE], energy: 0.5 }, { t: 5.6, what: 'creak', at: [OUT, 4, SIDE], energy: 0.6 }, { t: 7.9, what: 'creak', at: [OUT, 4.8, SIDE], energy: 0.9 }, { t: 8.5, what: 'crack', at: [OUT, 4.8, SIDE], energy: 0.4 }, { t: 9, what: 'crack', at: [OUT, 4.6, SIDE], energy: 0.9 }, { t: 9.7, what: 'hit', at: [OUT, 0, SIDE], energy: 0.9 },
        { t: 12.6, what: 'creak', at: [OUT, 4, SIDE], energy: 0.7 }, { t: 14.6, what: 'crack', at: [OUT, 4.6, SIDE], energy: 0.8 }, { t: 17, what: 'hit', at: [OUT, 0, SIDE], energy: 0.9 }, { t: DOOR_AT, what: 'hit', at: [OUT, 0, SIDE - 2.4], energy: 1 }, { t: HOME, what: 'hit', at: [OUT, 0, SIDE], energy: 0.8 },
      ],
    },
    // The open side. Two bars stand upright beside it and fall shut as the load leaves.
    { id: 'bar', on: 'load', at: [OUT - 1.64, 0.92, SIDE + 2.3], blocks: [0, -0.47].map((z) => ({ at: [0, 2.3, z] as Vec3, half: [0.03, 2.3, 0.04] as Vec3, look: 'steel' as const, surface: 'metal' as const })), keys: [{ t: 0.55, turn: [0, -Math.PI / 2, 0], ease: 'slam' }] },
  ],
};

/** Between the rails, not just beside it. */
const on = (c: C, p: { position: Vec3; health: number }, way = 1.75) => {
  const t = c.piece('load'), [x, y, z] = loadAt(t), a = armAt(t), dx = p.position[0] - x, dz = p.position[2] - z;
  const across = dx * Math.cos(a) - dz * Math.sin(a);
  return p.health <= 0 || (across < 1.75 && across > -way && Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) < 2.45 && Math.abs(p.position[1] - y) < 1.2);
};
/** All who have come up are on it, or on the gangway. Nobody up there waits for a friend who is still down in the street. */
const aboard = (c: C) => {
  if (!c.players.some((p) => p.health > 0 && on(c, p, 2.9))) return false;
  // Five seconds of somebody standing on it are enough. The others are pulled on.
  const waited = (c.counters['crane/waits'] = (c.counters['crane/waits'] ?? 0) + 1);
  return waited > 150 || c.players.every((p) => on(c, p, 2.9) || p.position[1] < DECK - 6);
};
/** Breaks what stands in these circles. Everything by place, because panel numbers change with every build. */
function breaks(c: C, circles: readonly (readonly [number, number, number, number])[], kinds: string[]) {
  const w = host(c).world, broken = new Map<number, number[]>();
  for (const [x, y, z, r] of circles)
    for (const j of w.around(x, z, r)) {
      const { panel, owner, b } = w.boxes[j], [a, h, d] = panel.center;
      if (owner !== j || !(w.hp[j] > 0) || h > 0.6 || h < -5.3 || Math.hypot(a - x, d - z) > r || !(panel.furnishing || kinds.includes(panel.kind))) continue;
      broken.set(b, [...(broken.get(b) ?? []), j - w.panelBase(b)!]);
    }
  for (const [b, panels] of broken) c.act({ collapse: b, panels: [...new Set(panels)] });
}
/** Seconds the men in the street need to span and aim. Until then one sees them, and nothing flies. */
const SPANS = 2.8, RIDING = ['out', 'round', 'rope', 'street', 'in'];
/**
 * Whoever rides turns round for everybody who fights behind him, and then sees nothing of what is ahead. So nobody fights behind him: the
 * men in the house stand at its edge and look, and in the street there are the six ahead, until the load comes over them.
 */
function watchers(c: C) {
  const { s: { army } } = host(c), v = army.view;
  if (c.big === 'round') mark(c, 'crane/aims');
  if (c.big === 'street') mark(c, 'crane/drops');
  for (let i = 0; i < v.count; i++) {
    if (!(army.hp[i] > 0) || v.engine[i]) continue;
    const group = army.groups[army.group[i]], runs = group === 'street' ? since(c, 'crane/aims') > 6 : group === 'under' && since(c, 'crane/drops') > 1;
    if (group === 'street' && c.big === 'round' && since(c, 'crane/aims') < SPANS) { army.wind[i] = 0; army.delay[i] = Math.max(army.delay[i], 20); }
    if (group === 'street' || group === 'under') { if (runs && poses[v.pose[i]] !== 'flee') pose(host(c), i, 'flee'); continue; }
    // Once each: whoever is shot at after that has something against it.
    if (v.pose[i] || !mark(c, 'crane/looks/' + v.id[i])) continue;
    pose(host(c), i, 'guard');
    const [x, , z] = loadAt(c.piece('load'));
    v.yaw[i] = Math.atan2(v.x[i] - x, v.z[i] - z);
  }
}
/**
 * Over the rail and off it: he hangs on to it after all. There is nothing below but the end of the ride for him. In the street he lands at
 * once, and the load is at the door a second later: there it goes quicker, or whoever jumps off last stands outside and sees no finish.
 */
function holds(c: C, t: number) {
  host(c).s.players.forEach((p, i) => {
    const key = 'crane/off/' + p.id, n = c.counters;
    if (p.health <= 0 || on(c, p)) { delete n[key]; return; }
    n[key] = (n[key] ?? 0) + 1;
    if (n[key] < (t > LOW_AT ? 9 : 24)) return;
    delete n[key];
    p.position = loadAt(t, seat(i % 2 ? 0.7 : -0.7, i > 1 ? 1 : -1));
    p.velocity = [0, 0, 0];
    host(c).events.push({ type: 'brought', player: p.id, yaw: p.yaw });
  });
}
/** What the load does to the house it comes through. */
export function crane(c: C) {
  const t = c.piece('load');
  if (RIDING.includes(c.big)) {
    watchers(c);
    if (t > 3 && t < DOOR_AT + 0.4) holds(c, t);
  }
  // Nobody goes on without somebody who lies on the floor up there, or has not made up their mind. The others have pulled them on.
  if (c.big === 'out' && t < 3) {
    const { s } = host(c), goes = mark(c, 'crane/goes');
    s.players.forEach((p, i) => {
      const here = { position: p.position, health: 1 };
      if (on(c, here) || !(p.stance === 'downed' || (goes && p.position[1] > DECK - 6))) return;
      p.position = loadAt(t, seat(i % 2 ? 0.7 : -0.7, i > 1 ? 1 : -1));
      p.velocity = [0, 0, 0];
      host(c).events.push({ type: 'brought', player: p.id, yaw: p.yaw });
    });
  }
  if (t > 14.8 && t < 17 && mark(c, 'crane/low')) c.act({ signal: 'crane/low' });
  // The stone porch in front of the door first: it goes through one corner of it.
  if (t > PORCH_AT && mark(c, 'crane/porch')) {
    breaks(c, [[-652.7, -2.6, 244.5, 1], [-655.2, -2.6, 243.1, 1], [-649.5, -2.6, 241.6, 1]], ['wall']);
    c.act({ blast: [-652.4, -3.2, 243.6], radius: 3, damage: 20, kind: 'boulder' });
  }
  if (t < DOOR_AT - 0.35 || !mark(c, 'crane/in')) return;
  breaks(c, [[-654.5, -3.3, 238.1, 3.6], [-655.5, -4, 235.5, 3.4], [-657.5, -4, 232.4, 3.8]], ['door', 'window', 'partition']);
  c.act({ signal: 'crane/in' });
  c.act({ blast: [-655, -4.4, 236.4], radius: 4.5, damage: 60, kind: 'boulder' });
}
/** With several on it, the middle between them: two who want the same place push each other, and whoever does not get it turns away. */
function between(c: C): Vec3 {
  const riders = c.players.filter((p) => on(c, p)), sum = (k: number) => riders.reduce((n, p) => n + p.position[k], 0) / riders.length;
  const at = loadAt(c.piece('load'), seat(1, 0.2));
  return riders.length > 1 ? [sum(0), at[1], sum(2)] : at;
}
/** The marker: during the ride the place at the front of the load, so that whoever is there has nothing to walk to and looks. Once it has stopped, its hook. Without one they look for the next thing to do, and that is behind them; and every way off the load leads back through the house. */
export const bound = (c: C): Vec3 | null => (c.big === 'quiet' ? loadAt(HOME, [OUT, 4.75, SIDE]) : RIDING.includes(c.big) ? between(c) : null);
/** Seconds on the load after the last step, so that nobody stands on a floor that is not there any more. */
export const landed = (c: C) => since(c, 'crane/in') > 2;

const floor: Spot[] = [[-791.2, 25, 266.8], [-792.4, 25, 268.6], [-792.6, 25, 270.4], [-792.3, 25, 271.6]], seats: Spot[] = [[-0.6, -0.6], [0.5, 0.7], [-0.5, 1.2], [0.5, -1.2]].map(([x, z]) => ({ on: 'load', at: seat(x, z) }));
const RIG = { on: 'load', at: [OUT, 2.3, SIDE] as Vec3, half: [1.8, 2.5, 2.4] as Vec3 };
const shooter = (at: Vec3, count = 1): Action => ({ spawn: { unit: 'crossbowman', at, count, group: 'street', contingent: 'guild', fixed: true } });
/** What a passenger looks at. The mast stays in the middle of the circle they ride. */
const MIDDLE = { at: [MAST[0], 26, MAST[2]] as Vec3, half: [5, 15, 5] as Vec3 };
export const ride: Big = {
  place: 'top',
  late: seats,
  steps: [
    // It hangs there, half a metre off the edge, with nothing under it for thirty metres.
    { id: 'hook', behind: 'below', matters: { ...RIG, pull: 1, wider: 3 }, stand: floor, late: floor, men: 'flee', actions: [{ signal: 'crane/hangs' }, lines.step] },
    // Those who come up the stairs behind them are too late.
    { id: 'out', after: 5.5, when: aboard, atMost: 13, behind: 'building', matters: { ...MIDDLE, pull: 1, wider: 10 }, stand: seats, men: 'busy', actions: [{ piece: 'load', do: 'start' }, { piece: 'arm', do: 'start' }, { piece: 'bar', do: 'start' }, { signal: 'crane/out' }, lines.brake, { spawn: { unit: 'manAtArms', at: [-803, 25, 282], count: 3, fixed: true, group: 'behind', contingent: 'guild', pose: 'guard' } }] },
    // Whoever stands on it sees nothing that is under it. So everything they are to see is ahead, on the arc, a good fifty metres away.
    { id: 'round', after: 4.6, matters: { at: [-680, 10, 319], half: [15, 12, 9], pull: 1, wider: 8 }, stand: seats, actions: [shooter([-688, -8.1, 318], 2), shooter([-682, -8.3, 324], 2), shooter([-676, -6.9, 312], 2), { signal: 'crane/shot' }, lines.shoot] },
    // One hears it before one sees it, up at the hook. Then the torn end lashes across the deck between them, whichever way they look.
    { id: 'rope', after: 4.4, matters: { on: 'load', at: [OUT, 2.9, SIDE], half: [2.3, 3, 2.9], pull: 1, wider: 9 }, stand: seats, behind: 'fallenEast', men: 'flee', actions: [{ signal: 'crane/rope' }, lines.rope, { spawn: { unit: 'levy', at: [-662, -8.2, 292], count: 5, fixed: true, group: 'under', contingent: 'guild' } }] },
    // And then all of it goes down, towards the street. From the moment it falls, not before: until then there is nothing to see there.
    { id: 'street', after: 6, matters: { at: [-658, 2, 287], half: [12, 11, 9], pull: 1, wider: 6 }, stand: seats, men: 'flee' },
    { id: 'in', after: 4.6, matters: { at: [-654, -1.5, 238.5], half: [5.5, 5, 8], pull: 1, wider: 4 }, stand: seats, men: 'flee', actions: [lines.into] },
    // Through the broken doorway, pick up the tables beyond the forge.
    { id: 'quiet', after: 5.6, matters: { at: [-652.4, -3.9, 225.2], half: [1.8, 2, 2.4], pull: 1, wider: 2 }, men: 'flee', stand: [[-655.5, -5, 230.6], [-653.6, -5, 231.8], [-657.6, -5, 229.4], [-652.2, -5, 230.4]], lasts: 6, actions: [{ signal: 'crane/home' }] },
  ],
};
