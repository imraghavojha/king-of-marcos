import { wound } from '../../../src/sim/combat.ts';
import type { CourseDef, Key } from '../../../src/shared/course.ts';
import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { pose } from '../../../src/sim/roles.ts';
import { shock } from '../../../src/sim/shock.ts';
import { belt } from './ride.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { BENCH, furniture, room, yaw, GAP } from './places.ts';

// The violet sign over the door, and the two benches. The sign is the building's own: the men on the roof have it on ropes
// all evening. It leans, lies down on the roof, is dragged over the long table, and the roof was not made for that.
type C = MissionContext;
const from = room(0, 0), way = (x: number, depth: number, up: number): Vec3 => { const p = room(x, depth, up); return [p[0] - from[0], p[1] - from[1], p[2] - from[2]]; };
const FOOT: Vec3 = room(0, -9.49, 3.37);
/** Seconds between the last word at the table and the sign. Long enough for him to finish his sentence, for the men on the roof
 * to shout, and for everybody down there to hear that they have to get up, before anything falls. */
export const LEAD = 3.2;
/** Seconds after the start. From the roof giving way to the sign coming through are three and a half: whoever looked elsewhere needs up to
 * 2.3 of them to turn round (docs/SETPIECES.md, "How long a step has to be"). */
export const T = { roof: 3.7, through: 7.2, hangs: 7.9, tears: 11.4, down: 12.1 };
/** From the roof until here nobody says a word. Then there are 1.3 s left to hear that it is not done. */
export const YET = T.tears - 1.4;
const keys: Key[] = [
  { t: 0.5, turn: [0, -0.04, 0.01], ease: 'fall' }, { t: 2.6, turn: [0, -0.13, -0.01], ease: 'linear' },
  // Down on the roof, flat.
  { t: T.roof, turn: [0, -1.57, 0], move: way(-0.2, 0.2, 0.52), ease: 'fall' },
  // They have not let go yet: it slides on over the heads of everybody inside.
  { t: T.through, turn: [0.02, -1.6, 0], move: way(-1, 2.6, 0.44), ease: 'linear' },
  // Through. The far edge first, down to the floor, the near one caught on the edge of the roof.
  { t: T.hangs, turn: [0.05, -2.58, 0.03], move: way(-1, 4.1, -0.15), ease: 'fall' },
  { t: T.tears, turn: [0.02, -2.5, -0.02], move: way(-1, 3.8, -0.4), ease: 'linear' },
  // And the rest of it.
  { t: T.down, turn: [0.09, -1.93, 0.05], move: way(-1, 2.95, -1.75), ease: 'fall' },
];
/** One place on the floor, from either side. */
const gapLine = { id: 'gap', kind: 'squeeze' as const, speed: 1.2, shut: true, points: [room(1, -2.15), room(1.5, -3), GAP, room(2.1, -3), room(2.6, -2.15)] };
export const course: CourseDef = {
  pieces: [
    {
      id: 'sign', at: FOOT, yaw,
      from: { building: 1965, boxes: [{ at: room(0, -9.49, 5.07), half: [0.5, 0.5, 0.5], yaw }] },
      blocks: [{ at: [0, 1.7, 0], half: [2.18, 1.7, 0.29], look: 'none', surface: 'metal' }],
      keys,
      cues: [
        { t: 0, what: 'creak', at: [0, 0, 0], energy: 0.5 }, { t: 1.3, what: 'crack', at: [-1.6, 0.1, 0], energy: 0.3 }, { t: 2.4, what: 'creak', at: [1, 1, 0], energy: 0.7 },
        { t: T.roof, what: 'hit', at: [0, 1.8, 0], energy: 0.75 }, { t: 4.7, what: 'crack', at: [0, 2.4, 0], energy: 0.5 }, { t: 5.6, what: 'creak', at: [0, 2.2, 0], energy: 0.7 }, { t: 6.6, what: 'creak', at: [0, 2, 0], energy: 0.9 },
        { t: T.through, what: 'crack', at: [0, 2.8, 0], energy: 0.8 }, { t: T.hangs, what: 'hit', at: [0, 3.4, 0], energy: 0.9 },
        { t: 9, what: 'creak', at: [0, 1, 0], energy: 0.6 }, { t: 10.2, what: 'crack', at: [1.2, 0.2, 0], energy: 0.5 }, { t: T.down, what: 'hit', at: [0, 1.4, 0], energy: 1 },
      ],
    },
    // Only a frame to measure in: x across the hall, z towards the street.
    { id: 'board', at: from, yaw, keys: [], blocks: [{ at: [0, -3, 0], half: [0.1, 0.1, 0.1], look: 'none' }] },
    belt.piece,
  ],
  lines: [...([['left', BENCH.left, -2.75], ['right', BENCH.right, -0.1]] as const).map(([id, x, out]) => ({
    id: 'bench/' + id, kind: 'squeeze' as const, speed: 1.35,
    points: [room(id === 'left' ? x - 0.06 : -0.75, BENCH.from), room(x, -7.75), room(x, BENCH.to - 0.05), room(out, BENCH.to + (id === 'left' ? 0.65 : 0.35))],
  })), belt.line, gapLine],
};

/** What it does to the house: the roof over the table, and the thin walls of the washrooms, so that nothing stands between anybody and it. The same whether somebody sits under it or not. */
export function signTick(c: C) {
  const t = c.piece('sign');
  if (!t) return;
  const at = (key: string, when: number, ...actions: Action[]) => { if (t >= when && mark(c, key)) for (const a of actions) c.act(a); };
  at('sign/lean', 0.05, { signal: 'sign/lean' });
  at('sign/roof', T.roof, { signal: 'sign/roof' }, { collapse: 1965, panels: [88, 76, 77, 78, 79, 80, 81] });
  // Nobody in the hall is a soldier now: once when the roof comes in, and once more when the sign does. eater3 is the captain, behind the hole
  // for whoever stands where the moment puts him. The two who sit right beside that place keep theirs, so nobody comes between him and the hole.
  // All of them have their seats again before the rest of it falls (T.down). The men from the roof belong to the sign.
  for (const [key, when] of [['shock/roof', T.roof], ['shock/through', T.through - 0.12]] as const) if (t >= when && mark(c, key)) shock(host(c), { at: room(-0.4, -5.8), reach: 13, captain: 'eater3', still: ['eater1', 'eater6', 'mourner'], not: ['life/*', 'riggers', 'roofmen'] });
  at('sign/through', T.through - 0.12, { signal: 'sign/through' }, { collapse: 1965, panels: [89, 40, 41] });
  // Those who come down with it sit where they land, from the moment the floor is gone under them: none of them gets up and fights while it falls. They have had enough of signs.
  if (t >= T.roof && t < T.hangs + 0.8) seat(c);
  // It hangs over them now, and they have three seconds. Whoever stayed sat inside it afterwards.
  // Whoever sat right under it is under it now.
  if (t >= T.through + 0.2 && t < T.down + 1) under(c);
  at('sign/riggers', T.hangs + 0.8, { group: 'riggers', pose: 'flee' }, { group: 'roofmen', pose: 'flee' });
  // The front doors go too: a man who runs at the edge of an open one does not get round it.
  at('sign/down', T.down, { signal: 'sign/down' }, { collapse: 1965, panels: [72, 73] });
}
function under(c: C) {
  const g = host(c), a = g.s.army, v = a.view, w = g.world, group = a.groups.indexOf('riggers');
  for (let i = 0; i < v.count; i++)
    if (a.group[i] === group && a.hp[i] > 0 && (w.course?.overlap(v.x[i], v.y[i] + 0.2, v.z[i], 0.3, 1) ?? 0) > 0.08) wound(g, i, 999, [0, -4, 0], 'crush');
}
/** Whoever of the riggers has lost his pose with his floor. The others go on with their work until they fall too. */
function seat(c: C) {
  const g = host(c), a = g.s.army, v = a.view, group = a.groups.indexOf('riggers');
  for (let i = 0; i < v.count; i++) if (a.group[i] === group && a.hp[i] > 0 && !v.pose[i]) pose(g, i, 'sit');
}
/** What still carries a piece of the roof cannot be shot to bits. The building rests its roof on the screens and the screens on the
 * wooden counter, so half a magazine into the counter brought a ton of concrete down on whoever stood there, a minute after the
 * picture and without a word. The sign takes what it takes all the same: `collapse` asks nobody. */
export function propUp(c: C) {
  const w = host(c).world, base = w.panelBase(1965);
  if (base === undefined || (c.tick % 30 && c.elapsed > 0.1)) return;
  const holds = (i: number): boolean => w.boxes[i].above.some((j) => w.hp[j] > 0 && (w.boxes[j].panel.kind === 'roof' || holds(j)));
  for (let i = base; i < w.boxes.length && w.boxes[i].b === 1965; i++) if (w.hp[i] > 0 && w.hp[i] < FIRM && w.boxes[i].panel.kind !== 'roof' && holds(i)) w.hp[i] = FIRM;
}
const FIRM = 1e6;
/** Everybody jumps up: nobody sits on a bench any more, and there is none. */
export function upend(c: C) {
  if (!mark(c, 'upended')) return;
  for (const id of ['left', 'right']) c.act({ course: 'bench/' + id, open: false });
  c.act(furniture);
  c.act({ signal: 'booths/tip' });
}
/** The sign starts to come, whoever is to blame. */
export function letGo(c: C) {
  if (since(c, 'truce/end') >= LEAD && mark(c, 'sign/start')) c.act({ piece: 'sign', do: 'start' });
}
