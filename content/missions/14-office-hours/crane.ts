import { TICK_RATE } from '../../../src/shared/constants.ts';
import { Course, toLocal, toWorld, type Block, type CourseDef, type Key } from '../../../src/shared/course.ts';
import type { Action, Big, MissionContext, Spot } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { pose, poses } from '../../../src/sim/roles.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { lines } from './lines.ts';

// From the open top floor of Sima Hall onto the load of the tower crane, out over the street, once round the mast while they shoot
// at it, and into the stone porch outside the forge. After the winch in Uncharted 4. The arc was measured in the real city.
type C = MissionContext;

// Mast and arm are drawn in src/client/stage/missions/14.ts, as lattice. Here they are only there to be hit.
/** The mast, on free ground beside Thornton House. The load hangs 66.7 m from it at first, and 70.4 m at the end. */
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
  ...[0.45, 0.92].flatMap((y) => [steel([1.64, y, 0], [0.03, 0.04, 2.4]), steel([0, y, -2.36], [1.7, 0.04, 0.03])]),
  // The gangway. It lies on the floor of the seventh storey until the load goes, and covers the gap that one would fall through.
  plank([-2.25, 0.015, 0], [0.75, 0.03, 1.3]),
  // Two spreader beams keep the slings vertical beside the riders. The
  // bridle only narrows above the beam tops, clear of a jump on the drop.
  ...both.flatMap(x => [
    ...both.map(z => steel([x * 1.6, 1.8, z * 2.29], [0.018, 1.8, 0.018])),
    steel([x * 1.6, 3.6, 0], [0.06, 0.08, 2.34]),
    steel([x * 0.8, 4.15, 0], [0.024, 0.024, Math.hypot(0.8, 0.55)], { yaw: x * Math.PI / 2, pitch: Math.atan2(0.55, 0.8) }),
  ]),
  steel([0, 4.75, 0], [0.16, 0.34, 0.16]),
];
const key = (t: number, yaw: number, down: number, tilt: number, reach = 0, ease: Key['ease'] = 'linear'): Key => ({
  // Outwards along the arm is where the load is, seen from the mast.
  t, turn: [yaw, tilt, 0], move: [-reach * Math.cos(yaw), down, reach * Math.sin(yaw)], ...(ease && { ease }),
});
// Distance at unit speed, accelerating uniformly from rest between a and b.
const ramp = (t: number, a: number, b: number) => t <= a ? 0 : t >= b ? t - (a + b) / 2 : (t - a) ** 2 / (2 * (b - a));

// The trolley runs in to clear the building, then pays out while the jib
// slews. The drum slipping must not interrupt either horizontal motion.
// Compute the machine path once, at simulation ticks. A kink as small as
// 0.17 m/s between two ticks can make the rider lose his footing.
const HIT_TICK = 653, IMPACT = HIT_TICK / TICK_RATE, HOME = IMPACT + 0.5;
const swing: Key[] = Array.from({ length: HIT_TICK }, (_, index) => {
  const t = (index + 1) / TICK_RATE;
  const first = 1.16 / (9 - 3.05), second = (2.14 - 1.16) / (14.6 - 9), last = (3.433 - 2.14) / (IMPACT - 14.6);
  const yaw = first * ramp(t, 1.4, 4.7) + (second - first) * ramp(t, 8.5, 9.5) + (last - second) * ramp(t, 14, 15.2);
  const reach = -4.8 * (ramp(t, 0, 1.25) - ramp(t, 1.9, 3.3))
    + 1.6 * (ramp(t, 3.4, 4.4) - ramp(t, 9.3, 10.35))
    + 0.52 * ramp(t, 14.3, 15.35);
  // One rope parts. The drum catches, slips again, then brakes above the road.
  const down = -0.48 * ramp(t, 0, 1) - 2.5 * ramp(t, 9, 9.4) + 2.9 * ramp(t, 9.55, 10.05)
    - 10 * (ramp(t, 14.5, 16.1) - ramp(t, 16.55, 18.15)) - 0.52 * ramp(t, 17.9, 18.5);
  const tilt = 0.04 * Math.sin(t * 1.23) + 0.17 * Math.exp(-((t - 9.95) ** 2) / 0.6);
  return key(t, yaw, down, tilt, reach);
});
// The steel reaches the porch between ticks 652 and 653. The beams bend
// on impact, then drag over the apron until the gate can drop.
swing.push(key(HOME, 3.458, -29.53, 0, 3.69, 'stop'));
const at0: Vec3 = [MAST[0], DECK, MAST[2]];
// One copy of the path for clients that know elapsed time but have no
// mission state. Use the same pitched transform for the hook and the boards.
const trajectory = new Course({ pieces: [{ id: 'load', at: at0, blocks: [], keys: swing }] });
trajectory.state.starts[0] = 1;
export function loadAt(t: number, p: Vec3 = [OUT, 0, SIDE]): Vec3 {
  return toWorld(trajectory.path(0, 1 + t * TICK_RATE), p);
}
export const armAt = (t: number) => { const [x, , z] = loadAt(t); return Math.atan2(z - MAST[2], -(x - MAST[0])); };

const THROUGH: Vec3 = [-654.1, -3.55, 235.95];
export const course: CourseDef = {
  pieces: [
    { id: 'mast', at: MAST, keys: [], blocks: [{ at: [0, 24.6, 0], half: [0.95, 24.6, 0.95], look: 'none', surface: 'metal' }, { at: [0, 0.6, 0], half: [2.6, 0.6, 2.6] }] },
    {
      id: 'arm', at: [MAST[0], JIB, MAST[2]], blocks: [{ at: [-36, 0.4, 0], half: [37, 0.35, 0.55], look: 'none', surface: 'metal' }, { at: [9, 0.4, 0], half: [9, 0.35, 0.55], look: 'none', surface: 'metal' }, { at: [15.5, -0.9, 0], half: [2, 1.3, 1], look: 'none' }, { at: [-2.2, -1.4, 0.2], half: [0.9, 1.1, 0.9], look: 'none' }],
      keys: swing.map(({ t, turn, ease }) => ({ t, turn: [turn![0], 0, 0] as Vec3, ...(ease && ease !== 'fall' && { ease }) })),
    },
    {
      id: 'load', at: at0, blocks: load, keys: swing, braceAt: THROUGH,
      loose: [{ model: 'crate', at: [OUT + 1.1, 0, SIDE + 1.7], half: [0.35, 0.35, 0.35], grip: 0.11 }, { model: 'barrel', at: [OUT + 1.2, 0, SIDE - 1.8], half: [0.3, 0.45, 0.3], grip: 0.09 }],
      cues: [
        { t: 0, what: 'creak', at: [OUT, 4, SIDE], energy: 0.7 }, { t: 0.9, what: 'hit', at: [OUT, 4, SIDE], energy: 0.5 }, { t: 5.6, what: 'creak', at: [OUT, 4, SIDE], energy: 0.6 }, { t: 7.9, what: 'creak', at: [OUT, 4.8, SIDE], energy: 0.9 }, { t: 8.5, what: 'crack', at: [OUT, 4.8, SIDE], energy: 0.4 }, { t: 9, what: 'crack', at: [OUT, 4.6, SIDE], energy: 0.9 }, { t: 9.7, what: 'hit', at: [OUT, 0, SIDE], energy: 0.9 },
        { t: 12.6, what: 'creak', at: [OUT, 4, SIDE], energy: 0.7 }, { t: 14.6, what: 'crack', at: [OUT, 4.6, SIDE], energy: 0.8 }, { t: 17, what: 'hit', at: [OUT, 0, SIDE], energy: 0.9 }, { t: IMPACT, what: 'hit', at: [OUT, 0, SIDE + 2.4], energy: 1 },
      ],
    },
    // Keep the leading rail under his hands through the stop. It folds
    // outward onto the apron once the weight is off it.
    {
      id: 'gate', on: 'load', at: [OUT, 0, SIDE + 2.36],
      blocks: [
        ...[0.45, 0.92].map((y): Block => ({ at: [0, y, 0], half: [1.6, 0.04, 0.03], look: 'steel', surface: 'metal' })),
        ...both.map((side): Block => ({ at: [side * 1.56, 0.46, 0], half: [0.035, 0.46, 0.035], look: 'steel', surface: 'metal' })),
      ],
      keys: [{ t: HOME + 0.9 }, { t: HOME + 1.55, turn: [0, 2.12, 0], ease: 'fall' }],
    },
    // A steel tread covers the 4 cm lip from the porch to the workshop.
    // Without it the toe hits the sill before the foot reaches the slab.
    { id: 'sill', at: [-654.5, -5.075, 238.17], yaw: -2.412, keys: [], blocks: [{ at: [0, 0, 0], half: [2.05, 0.035, 0.72], look: 'steel', surface: 'metal' }] },
    // The boarding rail drops just inside the sling, 22 cm in from
    // the deck edge, so a rider on the gangway side can brace on it.
    { id: 'bar', on: 'load', at: [OUT - 1.48, 0.92, SIDE + 2.3], blocks: [0, -0.47].map((z) => ({ at: [0, 2.3, z] as Vec3, half: [0.03, 2.3, 0.04] as Vec3, look: 'steel' as const, surface: 'metal' as const })), keys: [{ t: 0.55, turn: [0, -Math.PI / 2, 0], ease: 'slam' }] },
  ],
};

/** Wait for feet on boards. A bystander on the other side of the open
 * gangway, or a friend down in the street, is free to go by road. */
function aboard(c: C) {
  const g = host(c), deck = g.world.course!, load = deck.piece('load');
  const upstairs = g.s.players.filter(p => p.health > 0 && p.position[1] > DECK - 6);
  const riding = upstairs.filter(p => {
    if (deck.under(p.position, c.tick) !== load) return false;
    const [x, , z] = toLocal(deck.pose(load, c.tick), p.position);
    return Math.abs(x - OUT) < 1.55 && Math.abs(z - SIDE) < 2.3;
  });
  if (!riding.length) { delete c.counters['crane/waits']; return false; }
  mark(c, 'crane/waits');
  return riding.length === upstairs.length || since(c, 'crane/waits') >= 5;
}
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
/** Only the crane moves by order. Its floor, rails and gravity decide who rides. */
export function crane(c: C) {
  const t = c.piece('load');
  if (RIDING.includes(c.big)) watchers(c);
  if (c.big === 'hook') {
    // Whoever is knocked down the stair again looks where he goes. Up there the view is led to the load once more.
    const up = c.players.some((p) => p.health > 0 && p.position[1] > 24) ? 1 : 0;
    if ((c.counters['crane/led'] ?? 1) !== up) { c.counters['crane/led'] = up; c.act({ gaze: up ? { step: 'hook', ...RIG, pull: 1, wider: 3 } : null }); }
  }
  if (t > 14.8 && t < 17 && mark(c, 'crane/low')) c.act({ signal: 'crane/low' });
  // The stone porch in front of the door first: it goes through one corner of it.
  if (t > IMPACT - 0.17 && mark(c, 'crane/porch')) {
    breaks(c, [[-652.7, -2.6, 244.5, 1], [-655.2, -2.6, 243.1, 1], [-649.5, -2.6, 241.6, 1]], ['wall']);
    c.act({ blast: [-652.4, -3.2, 243.6], radius: 3, damage: 20, kind: 'boulder' });
  }
  if (t < IMPACT + 0.12 || !mark(c, 'crane/in')) return;
  breaks(c, [[-654.5, -3.3, 238.1, 3.6], [-655.5, -4, 235.5, 3.4], [-657.5, -4, 232.4, 3.8]], ['door', 'window', 'partition']);
  c.act({ signal: 'crane/in' });
  c.act({ blast: [-655, -4.4, 236.4], radius: 4.5, damage: 60, kind: 'boulder' });
}
// Look down the opening, never up at the hook or back at the moving rail.
// The same sightline continues as the rider starts walking.
export const bound = (c: C): Vec3 | null => {
  // His momentum takes him past the rail marker when the beams strike.
  // Show the opening then, or he turns back to the place he was bracing.
  if (c.big === 'quiet' || (c.big === 'in' && c.piece('load') >= IMPACT)) return THROUGH;
  return RIDING.includes(c.big) ? loadAt(c.piece('load'), seat(1.1, 0.15)) : null;
};

const floor: Spot[] = [[-791.2, 25, 266.8], [-792.4, 25, 268.6], [-792.6, 25, 270.4], [-792.3, 25, 271.6]], seats: Spot[] = [[-0.6, -0.6], [0.5, 0.7], [-0.5, 1.2], [0.5, -1.2]].map(([x, z]) => ({ on: 'load', at: seat(x, z) }));
const RIG = { on: 'load', at: [OUT, 2.3, SIDE] as Vec3, half: [1.8, 2.5, 2.4] as Vec3 };
const shooter = (at: Vec3, count = 1): Action => ({ spawn: { unit: 'crossbowman', at, count, group: 'street', contingent: 'guild', fixed: true } });
/** What a passenger looks at. The mast stays in the middle of the circle they ride. */
const MIDDLE = { at: [MAST[0], 26, MAST[2]] as Vec3, half: [5, 15, 5] as Vec3 };
export const ride: Big = {
  place: 'boarding', pass: true,
  // Free to take the road until a rider starts the load. From there
  // through the landing every step belongs to the same moving crane.
  holds: (c) => RIDING.includes(c.big) || c.big === 'quiet',
  late: seats,
  steps: [
    // It hangs there, half a metre off the edge, with nothing under it for thirty metres.
    { id: 'hook', behind: 'below', matters: { ...RIG, pull: 1, wider: 3 }, stand: floor, late: floor, men: 'flee', actions: [{ signal: 'crane/hangs' }] },
    // Those who come up the stairs behind them are too late.
    { id: 'out', after: 5.5, when: aboard, atMost: Infinity, behind: 'building', matters: { ...MIDDLE, pull: 1, wider: 10 }, stand: seats, men: 'busy', actions: [{ piece: 'load', do: 'start' }, { piece: 'arm', do: 'start' }, { piece: 'bar', do: 'start' }, { piece: 'gate', do: 'start' }, { signal: 'crane/out' }, lines.brake, { spawn: { unit: 'manAtArms', at: [-803, 25, 282], count: 3, fixed: true, group: 'behind', contingent: 'guild', pose: 'guard' } }] },
    // Whoever stands on it sees nothing that is under it. So everything they are to see is ahead, on the arc, a good fifty metres away.
    { id: 'round', after: 4.6, matters: { at: [-680, 10, 319], half: [15, 12, 9], pull: 1, wider: 8 }, stand: seats, actions: [shooter([-688, -8.1, 318], 2), shooter([-682, -8.3, 324], 2), shooter([-676, -6.9, 312], 2), { signal: 'crane/shot' }, lines.shoot] },
    // One hears it before one sees it, up at the hook. Then the torn end lashes across the deck between them, whichever way they look.
    { id: 'rope', after: 4.4, matters: { on: 'load', at: [OUT, 1.4, SIDE + 10], half: [2.3, 1, 2.9], pull: 0.35, wider: 1 }, stand: seats, behind: 'fallenEast', men: 'flee', actions: [{ signal: 'crane/rope' }, lines.rope, { spawn: { unit: 'levy', at: [-662, -8.2, 292], count: 5, fixed: true, group: 'under', contingent: 'guild' } }] },
    // And then all of it goes down, towards the street. From the moment it falls, not before: until then there is nothing to see there.
    { id: 'street', after: 6, matters: { on: 'load', at: [OUT, 1, SIDE + 11], half: [3, 2, 2], pull: 0.4, wider: 1 }, stand: seats, men: 'flee' },
    { id: 'in', after: 4.6, matters: { at: THROUGH, half: [2, 1.5, 2], pull: 0.5, wider: 1 }, stand: seats, men: 'flee', actions: [lines.into] },
    // Through the broken doorway, pick up the tables beyond the forge.
    { id: 'quiet', after: 5.6, matters: { at: THROUGH, half: [2, 1.5, 2], pull: 0.5, wider: 1 }, men: 'flee', stand: [[-655.5, -5, 230.6], [-653.6, -5, 231.8], [-657.6, -5, 229.4], [-652.2, -5, 230.4]], lasts: 6, actions: [{ signal: 'crane/home' }] },
  ],
};
