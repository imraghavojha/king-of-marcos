import type { MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { UNITS } from '../../../src/shared/constants.ts';
import { ended, phaseOf } from '../../../src/sim/bosses/basis.ts';
import { rider, type Country } from '../../../src/sim/bosses/rider.ts';
import { planks, type Pen } from '../../../src/sim/bosses/works.ts';
import { hidden } from '../../../src/sim/director.ts';
import { inside } from '../../../src/sim/region.ts';
import { anim } from '../../../src/sim/state.ts';
import { pose } from '../../../src/sim/roles.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { bang, cast, doing, engage, hurt, leave, one, towards } from '../10-epiphany/cast.ts';
import { horse, lead, release } from './life.ts';
import { riding } from './ride.ts';
import { areas, LINE_YAW } from './places.ts';
import { over, standing } from './works.ts';
import { tell } from './words.ts';

// After the ride. First what the stampede has done, in front of whoever has started it: three knights who want their horses back, and
// nobody who shoots. Then their captain, who comes over the field by himself, stands there until he has been seen, and rides.
type C = MissionContext;
const flat = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[2] - b[2]);

// ---- Knights, chasing their own horses
const G = 'unhorsed', TAGS = ['loose/1', 'loose/2', 'loose/3'];
/** Where each horse runs to, one place after another, twelve metres and more in front of the end of the ride. They never cross each other, nor the two houses that stand out there. */
export const ROUNDS: Vec3[][] = [
  [[-1268, 21.9, -19], [-1275, 21.9, -10], [-1280, 22.1, -18]],
  [[-1283, 22.1, -24], [-1286, 22, -31], [-1281, 22, -35]],
  [[-1271, 22.1, -35], [-1262, 21.8, -34], [-1266, 21.9, -26]],
];
/** Seconds between two starts of a horse, and how many of them she runs. */
const TURN = 3.4, RUNS = 1.7;
const GONE: Vec3 = areas.meadow.center as Vec3;
const FAR = 62;
/** A horse and the man who wants her back. They run about out there before anybody comes: set down during the ride, where nobody looks. */
function strays(c: C, now: boolean) {
  const g = host(c), unseen = ([x, y, z]: Vec3) => c.players.every((p) => flat(p.position, [x, y, z]) > FAR) || hidden(g, x, y, z);
  ROUNDS.forEach(([at], k) => {
    const his: Vec3 = [at[0] + 3.6, at[1], at[2] + 2.2];
    if (c.counters[TAGS[k]] !== undefined || (!now && !(unseen(at) && unseen(his)))) return;
    mark(c, TAGS[k]);
    c.act({ vehicle: 'horse', at, yaw: 1 + k, tag: TAGS[k] });
    c.act(one(G, 'knight', his, 0));
    const v = g.s.army.view;
    c.counters[TAGS[k] + '/man'] = v.id[v.count - 1];
    engage(c, G);
  });
}
export function laugh(c: C) {
  // Not before the ride goes: until then nobody keeps them.
  if (riding(c) && over(c) && c.tick % 5 === 0) strays(c, false);
  if (c.id === 'field' && over(c) && c.elapsed > 0.2 && mark(c, 'laugh')) {
    strays(c, true);
    c.act({ spawn: { unit: 'levy', at: 'meadow', count: 6, group: 'chasers', contingent: 'orsola', pose: 'flee' } });
  }
  const t = since(c, 'laugh');
  if (t < 0) return;
  if (c.counters['laugh/over'] !== undefined) { leave(c, G, [GONE], 5); return; }
  const g = host(c), v = g.s.army.view, me = standing(c)[0]?.position;
  // Whoever has seen a herd come over the field has other worries than four people on horses.
  if (me && c.tick % 6 === 0) for (let i = 0; i < v.count; i++) if (g.s.army.hp[i] > 0 && !v.pose[i] && !v.engine[i] && flat([v.x[i], 0, v.z[i]], me) < 120) pose(g, i, 'flee');
  const own = cast(c, G), men = TAGS.map((tag) => own.find((i) => v.id[i] === c.counters[tag + '/man'])), horses = TAGS.map((tag) => horse(c, tag));
  // Not for long. When a line forms at the far end they give it up and run home, and so does everybody who is shot at.
  if (c.id !== 'field' || since(c, 'pass/forms') > 1 || hurt(c, G) || own.some((i) => bang(c, [v.x[i], v.y[i], v.z[i]], 14))) {
    mark(c, 'laugh/over');
    if (hurt(c, G)) for (let i = 0; i < v.count; i++) if (g.s.army.groups[g.s.army.group[i]] === G) pose(g, i, 'flee');
    horses.forEach(release);
    return;
  }
  horses.forEach((h, k) => {
    if (!h) return;
    const way = ROUNDS[k], s = t + k * 1.1, n = Math.floor(s / TURN), now = s - n * TURN, to = way[(n + 1) % way.length], i = men[k];
    // She runs, stands, and looks round for him. He is nearly there. She runs.
    if (now < RUNS) lead(c, h, to, 7.2); else lead(c, h, h.position as Vec3, 1, i === undefined ? undefined : [v.x[i], v.y[i], v.z[i]]);
    if (i === undefined || !v.pose[i]) return;
    const at: Vec3 = [v.x[i], v.y[i], v.z[i]], d = flat(at, h.position);
    if (d > 1.9) towards(c, i, [h.position[0] + ((at[0] - h.position[0]) / d) * 1.6, at[1], h.position[2] + ((at[2] - h.position[2]) / d) * 1.6], 4.6);
    else doing(c, i, n % 2 ? 'point' : 'stand', h.position as Vec3);
  });
}

// ---- Their captain, the Horse of Saint Orsola. The fight is src/sim/bosses/rider.ts.
/**
 * Four racks of lances on the field, with timber round them. There the captain fetches the next one, and there a wound is bound.
 * All of them are 5 m or more from the way of the ride (ride.ts) and of the herd (herd.ts).
 */
const PENS = ([[-1262, 26], [-1250, -28], [-1284, 2], [-1218, 26]] as const).map(([x, z], n): Pen => ({ id: 150001 + n, at: [x, 21.7, z], yaw: Math.atan2(x + 1212, z) }));
export const timber = PENS.map(planks);
/** He comes out of the dust the herd has left, and stops where the line stood. */
export const COMES: Vec3 = [-1328, 22, -56], STOPS: Vec3 = [-1290, 21.96, -28];
/** Seconds for which he stands there and is looked at, and after which nobody waits for a way that is shut. */
const LOOKS = 3.4, LATEST = 9;
const COUNTRY: Country = {
  at: COMES, yaw: LINE_YAW, field: { center: [-1242, 21.9, 0], radius: 44 },
  // In at the front, across the courts, out at the back. Measured for a horse, with every door as it stands.
  through: [[-1105.5, 20.5, 35], [-1110.8, 21.1, 44], [-1114.5, 21.1, 51.2], [-1097.3, 21.1, 85.7], [-1073.5, 21.1, 112.5], [-1067.5, 21.1, 111.5], [-1057.8, 21.1, 101], [-1054, 21, 99], [-1051, 20.7, 101.7], [-1040.5, 20.4, 109.5]],
  inside: (at) => inside(areas.gym, at[0], at[1], at[2]), kennel: areas.shed.center as Vec3, tag: 'orsola/horse', pens: PENS,
};
const slot = (c: C) => { const i = c.counters['boss/rider/slot'], a = host(c).s.army; return i !== undefined && a.hp[i] > 0 ? i : -1; };
/** On horseback, or on foot if he has none, over the grass. True when he is there. */
function trots(c: C, i: number, to: Vec3, pace: number): boolean {
  const g = host(c), v = g.s.army.view, d = Math.hypot(to[0] - v.x[i], to[2] - v.z[i]), k = Math.min(1, pace / 30 / Math.max(d, 0.01));
  const turn = Math.atan2(v.x[i] - to[0], v.z[i] - to[2]) - v.yaw[i];
  if (d < 0.6) { v.anim[i] = anim.mounted; return true; }
  v.yaw[i] += Math.max(-0.16, Math.min(0.16, Math.atan2(Math.sin(turn), Math.cos(turn))));
  const x = v.x[i] + (to[0] - v.x[i]) * k, z = v.z[i] + (to[2] - v.z[i]) * k;
  [v.x[i], v.y[i], v.z[i]] = [x, g.world.groundHeight(x, z, v.y[i] + 0.7), z];
  v.anim[i] = anim.mountedCharge;
  v.phase[i] = (v.phase[i] + (pace / 30) * 0.19) % 1;
  return false;
}
/**
 * From three players on. Whoever is within his reach is their captain's, and no bow on the field means him. They keep to those who stay
 * away from it. Five of them shot into it from all sides at 50 m, at whoever was looking at his lance. `i`: where the captain stands in the army.
 */
export function leaves(c: C, i: number) {
  const g = host(c), a = g.s.army, v = a.view;
  if (i < 0 || g.s.players.length < 3 || c.tick % 10) return;
  const his = g.s.players.map((p) => Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]) < REACH);
  for (let k = 0; k < v.count; k++) if (v.unit[k] === BOW && a.hp[k] > 0 && his[g.crowd.near[k]]) a.aimAfter[k] = Math.max(a.aimAfter[k], c.tick + 25);
}
const BOW = UNITS.indexOf('crossbowman'), REACH = 22;
export function captain(c: C) {
  const n = c.counters;
  if (c.id !== 'duel' && !(c.id === 'field' && since(c, 'pass/over') >= 0)) return;
  if (mark(c, 'captain/in')) { rider(c, COUNTRY); c.act({ signal: 'captain/comes' }); return; }
  if (n['captain/there'] === undefined) {
    const i = slot(c);
    if (i < 0 || trots(c, i, STOPS, 8) || since(c, 'captain/in') > LATEST) mark(c, 'captain/there');
    return;
  }
  // He waits until they have looked.
  if (c.id !== 'duel' || since(c, 'captain/there') < LOOKS || n['duel/enough'] !== undefined) return;
  leaves(c, slot(c));
  rider(c, COUNTRY);
  if (phaseOf(c, 'rider') === 2 && n['boss/rider/thrownAt'] === c.tick) tell(c, 'thrown', 3);
  held(c);
  if (beaten(c)) {
    const how = ended(c, 'rider');
    // The campaign remembers it (campaign.ts): tomorrow morning he does not stand on their field as if nothing had happened.
    if (mark(c, 'duel/won')) { c.act({ signal: how === 'yields' ? 'orsola/paroled' : 'orsola/dead' }); if (how === 'yields') tell(c, 'beaten', 4); }
    return;
  }
  if (!tired(c)) return;
  // Without his horse he has nothing left to ride off on.
  if (phaseOf(c, 'rider') === 2) return yields(c);
  mark(c, 'duel/enough');
  c.act({ signal: 'captain/leaves' });
  c.act({ group: 'rider/dogs', pose: 'flee' });
  tell(c, 'leaves', 4);
}
const yields = (c: C) => { c.counters['boss/rider/end'] = 1; c.counters['boss/rider/endAt'] = c.tick; c.act({ signal: 'rider/end/yields' }); };
/** Somebody is in her saddle, or has stood at her bridle for three seconds. He sees it, and that is the end of it: nobody waits until he has whistled twice. */
const HOLDS = 3;
function held(c: C) {
  const n = c.counters, h = phaseOf(c, 'rider') === 2 && !beaten(c) ? horse(c, 'orsola/horse') : undefined;
  if (!h || h.health <= 0 || since(c, 'boss/rider/thrownAt') < 2) { delete n['captain/held']; return; }
  if (h.occupants.length) return yields(c);
  if (!standing(c).some((p) => flat(p.position, h.position) < 2.4)) { delete n['captain/held']; return; }
  mark(c, 'captain/held');
  if (since(c, 'captain/held') > HOLDS) yields(c);
}
/** Nobody has to win it. After a hundred seconds he has made his point, and sooner if he has already ridden them down twice. */
const tired = (c: C) => since(c, 'captain/there') > [100, 70, 45, 24][Math.min(3, host(c).s.acts.retries)];
export const beaten = (c: C) => ended(c, 'rider') !== null;
/** He turns his horse and rides home, wherever they are by then. */
export function parting(c: C) {
  if (c.counters['duel/enough'] === undefined || c.counters['captain/gone'] !== undefined) return;
  const i = slot(c);
  if (i >= 0 && !trots(c, i, GONE, 10.5) && since(c, 'duel/enough') < 25) return;
  mark(c, 'captain/gone');
  if (i >= 0) host(c).runtime.retire(host(c).s.army.view.id[i]);
}
/** The act ends when everybody has seen how it ended. */
export const settled = (c: C) => since(c, 'duel/won') > 3.5 || since(c, 'duel/enough') > 5;
/** Once she runs free, it is her that matters. Whoever holds her bridle has won. */
export const mare = (c: C): Vec3 | null => {
  if (phaseOf(c, 'rider') !== 2 || beaten(c)) return null;
  const h = horse(c, 'orsola/horse');
  return h && h.health > 0 ? [...h.position] as Vec3 : null;
};
/** Has she been frightened by one of them, and not only by his own falcon? */
export const frightened = (c: C) => (c.counters['boss/rider/rears'] ?? 0) > 0;
/** Something loud for each of them, where they stand when he comes. */
export function arm(c: C) {
  if (since(c, 'captain/in') < 0.2 || !mark(c, 'captain/bottles')) return;
  const { land } = host(c);
  for (const p of standing(c)) for (const [dx, dz] of [[2.4, 1], [-1.6, 2.6]]) {
    const at: Vec3 = [p.position[0] + dx, p.position[1], p.position[2] + dz], i = land?.near(at, 8) ?? -1;
    c.act({ reward: 'bottle', at: i < 0 ? at : land!.point(i) });
  }
}
