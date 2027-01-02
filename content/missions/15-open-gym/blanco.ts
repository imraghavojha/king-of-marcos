import type { Act, Action, Beat, Mission, MissionContext } from '../../../src/sim/mission.ts';
import type { PlayerState, UnitId, Vec3 } from '../../../src/shared/types.ts';
import { UNITS } from '../../../src/shared/constants.ts';
import { PACE } from '../../../src/shared/gait.ts';
import { WEAPON_STATS } from '../../../src/shared/weapons.ts';
import { hurt as wound } from '../../../src/sim/combat.ts';
import { hidden } from '../../../src/sim/director.ts';
import { inside, polygon } from '../../../src/sim/region.ts';
import { pose, poses } from '../../../src/sim/roles.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { cast, doing, engage, one, rise, towards } from '../10-epiphany/cast.ts';
import { areas } from './places.ts';
import { walled } from './reins.ts';
import { fallen, scatter } from './works.ts';
import { before, cupboards, inHut, keeper, lastDoor, moved, pair, roles, waiting, yielded } from './stairs.ts';
import { remind, shout as now, tell, told, word } from './words.ts';

// The act "officers": up through Blanco Hall to the one rope that holds the banner. Outside it is a fight, inside it is a house full of
// people who do not know yet. They have a plan for the day somebody comes, and every way up is a hole in it. NOTES.md, "Officers".
// All memory is in the saved counters and the saved army, so a checkpoint and somebody who joins late see the same.
type C = MissionContext;
type Side = 'west' | 'east';
const FOREVER = 4e9;
const flat = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[2] - b[2]);
// ---- The house. Floors: cellar 17.95, garden 20.81, lawn 23.67, third 26.53, top 29.39, roof 32.25.
export const HOUSE = polygon([
  [-1269.5, 273.7], [-1257.5, 263.2], [-1220.2, 227.1], [-1226.9, 219.9], [-1234.9, 211], [-1240.7, 216.4], [-1236.6, 220.8], [-1239.8, 223.7], [-1243.8, 219.4], [-1272.9, 246.7], [-1278.5, 245.7], [-1279, 247.3], [-1298.6, 233.7],
  [-1302, 238.5], [-1305.5, 236.1], [-1302.2, 231.2], [-1321.5, 217.8], [-1320.7, 215.8], [-1328.8, 206.2], [-1331.1, 207.3], [-1347.6, 170.9], [-1353, 173.4], [-1354.8, 169.6], [-1349.5, 167.2], [-1352.7, 160.1], [-1361.7, 164.2], [-1372.5, 169.2],
  [-1348.7, 221.6], [-1346.2, 225.3], [-1342.2, 230], [-1338.7, 232.6], [-1291.8, 265.7], [-1278.5, 274.3],
], 27, 11);
const TOP = 29.39, ROOF = 32.25, FLOORS = [17.95, 20.81, 23.67, 26.53, TOP];
/** `well`: the open middle of a stair, from the top floor to the cellar. `stand`: where they hold its head. `out`: its hut on the roof. */
export const STAIRS: Record<Side, { well: Vec3; stack: Vec3; stand: Vec3[]; out: Vec3; foot: Vec3 }> = {
  west: { stack: [-1337.4, TOP, 224.7], well: [-1341.35, TOP, 225.2], out: [-1337.6, ROOF, 221.6], foot: [-1339.8, 23.67, 223.92], stand: [[-1339.6, TOP, 224.4], [-1340.8, TOP, 222.8], [-1338.8, TOP, 225.6], [-1338.6, TOP, 223.2], [-1340.2, TOP, 221.4], [-1338.1, TOP, 224.7], [-1338.4, TOP, 221.4]] },
  east: { stack: [-1273, TOP, 267.3], well: [-1274.25, TOP, 270.3], out: [-1275.4, ROOF, 266], foot: [-1274.33, 23.67, 268.25], stand: [[-1274.6, TOP, 268.5], [-1275.7, TOP, 268.9], [-1273.3, TOP, 268.4], [-1275.3, TOP, 267.3], [-1274, TOP, 267.2], [-1276.5, TOP, 267.7], [-1273, TOP, 266.5]] },
};
export const BUILDERS: Vec3 = [-1354.53, ROOF, 191.11];
export const PLACES = {
  /** The boy at the rail over the lounge, and the dinner bell ten metres behind him, on the landing of the front stair. He sees the door, but not who is under the gallery. */
  boy: [-1334.5, 26.53, 213] as Vec3, bell: [-1341.2, 26.53, 220.7] as Vec3,
  plan: [-1279.6, 26.53, 250.9] as Vec3, clerk: [-1277.2, 26.53, 250.5] as Vec3,
  switch: [-1363.59, 17.95, 174.3] as Vec3,
  /** Two strings with pans across the builders' stair, at these heights. */
  strings: [25, 27.9], shaft: [-1355.2, 25, 192] as Vec3,
  fire: [-1329, ROOF, 215.4] as Vec3, edge: [-1303.1, ROOF, 239.6] as Vec3, balcony: [-1303.58, TOP, 236.76] as Vec3,
  head: [-1318.6, ROOF, 245.4] as Vec3, warm: [-1316.6, ROOF, 241.4] as Vec3, siege: [-1322, 24, 255] as Vec3,
  /** Under the gallery: who comes in from the lawn has them before him. */
  foot: [[-1334.6, 23.67, 218.4], [-1332.7, 23.67, 219.8], [-1336.4, 23.67, 219.4], [-1334.2, 23.67, 221.2]] as Vec3[],
  mast: [[-1325, ROOF, 214.6], [-1328.6, ROOF, 214.8], [-1326.4, ROOF, 216.4], [-1323.4, ROOF, 216.4], [-1330.2, ROOF, 216.6], [-1328.2, ROOF, 218.2], [-1324.6, ROOF, 218.4]] as Vec3[],
  south: [[-1320, ROOF, 244.2], [-1322.2, ROOF, 242.6], [-1318, ROOF, 243], [-1324.2, ROOF, 241.2], [-1320.4, ROOF, 241.6], [-1316, ROOF, 245], [-1322.6, ROOF, 240]] as Vec3[],
  watch: [[-1322.4, TOP, 236.1], [-1321.2, TOP, 237], [-1322.5, TOP, 238], [-1325.2, TOP, 236.1], [-1323.8, TOP, 236.9], [-1326.2, TOP, 235.2], [-1324.4, TOP, 234.8]] as Vec3[],
};
/** Glass doors that stand open from the first second of the act: the middle portal, the back door by the east stair, the captain's balcony. */
export const OPEN: { id: string; at: Vec3; floor: number }[] = [
  { id: 'portal', at: [-1324.94, 24.89, 211.19], floor: 23.67 },
  { id: 'back', at: [-1279.8, 19.1, 273.12], floor: 17.95 },
  { id: 'balcony', at: [-1304.22, 30.54, 237.69], floor: TOP },
];
/** The door across the corridor of the top floor, halfway between the two stairs. The watch runs from one to the other through here, so they have left it open.
 *  Nobody goes through a shut door any more, and with this one shut they ran over the roof, or down to the lobby and up again. */
const CORRIDOR: Vec3 = [-1305.1, 30.48, 244.72];
export const doorstep: Record<'portal' | 'back', Vec3> = { portal: [-1325.99, 23.67, 212.07], back: [-1279.7, 18, 275] };

// ---- Who lives there
/** The first of them has the stair tonight. */
const WATCH: UnitId[] = ['levy', 'knight', 'crossbowman', 'manAtArms', 'levy', 'crossbowman', 'manAtArms', 'levy'];
const MESS: [UnitId, Vec3][] = [['sergeant', [-1337.1, 23.67, 210.7]], ['knight', [-1335.4, 23.67, 212]], ['levy', [-1338.3, 23.67, 212.3]]];
const TABLE: Vec3 = [-1337, 23.67, 211.6];
const G = { watch: 'hall/watch', mess: 'hall/mess', boy: 'hall/boy', clerk: 'hall/clerk', edge: 'hall/edge', asleep: 'hall/asleep', head: 'hall/head' };
const looks = (at: Vec3, to: Vec3) => Math.atan2(at[0] - to[0], at[2] - to[2]);
/** Their captain is beaten, and whoever is still on the field runs home. The act begins 190 metres from the door, and after him nobody
 *  has a round left: so there is ammunition where they stand, and a horse for each. Not for somebody who is at the house already. */
const FIELD = 90;
export const afield = (p: PlayerState) => flat(p.position, doorstep.portal) > FIELD && !indoors(p);
const HERE = new Set(['colours', 'readmen', 'door']);
/** Leave the spare saddles on the Blanco side, clear of the line and the
 * last bend of the ride. Waiting for the duel to end put them among the crew. */
export function saddles(c: C) {
  if (!mark(c, 'hall/saddles')) return;
  const g = host(c);
  c.players.forEach((_, k) => {
    const x = -1262 - k * 3, z = 11, at: Vec3 = [x, g.world.groundHeight(x, z, 22.6), z];
    if (walled(g, ...at, looks(at, doorstep.portal)) || c.players.some(p => flat(p.position, at) < 62)) return;
    c.act({ vehicle: 'horse', at, yaw: looks(at, doorstep.portal), tag: 'hall/horse/' + (k + 1) });
  });
}
function respite(c: C) {
  const { land, s } = host(c), out = c.players.filter(up).filter(afield), v = s.army.view;
  // The men of this act are not from the field. Whoever comes from the captain has them in reach, and they ran as well.
  const ours = [...s.army.group.subarray(0, v.count)].flatMap((k, i) => (HERE.has(s.army.groups[k]) && s.army.hp[i] > 0 ? [[i, v.pose[i]] as const] : []));
  out.forEach((p, k) => {
    scatter(c, p.position, 110, 25);
    for (const [i, was] of ours) if (v.pose[i] !== was) pose(host(c), i, poses[was] || 'join');
    const [x, y, z] = p.position, d = flat(p.position, doorstep.portal), ahead = (by: number, side: number): Vec3 => [x + ((doorstep.portal[0] - x) * by - (doorstep.portal[2] - z) * side) / d, y, z + ((doorstep.portal[2] - z) * by + (doorstep.portal[0] - x) * side) / d];
    const put = (at: Vec3): Vec3 => { const i = land?.near(at, 12) ?? -1; return i < 0 ? at : land!.point(i); };
    c.act({ reward: 'ammo', at: put(ahead(3, 1.5)) }); c.act({ reward: 'ammo', at: put(ahead(5, -1.5)) });
    // A direct start at the hall has skipped the ride.
    if (c.counters['hall/saddles'] !== undefined || c.vehicle('hall/horse/' + (k + 1))) return;
    const spots = [[13, 6], [13, -6], [16, 9], [16, -9], [18, 3], [18, -3], [9, 11], [9, -11], [3, 13], [3, -13], [-6, 12], [-6, -12]].map(([by, side]) => put(ahead(by, k % 2 ? side : -side)));
    const free = spots.filter((q) => !walled(host(c), ...q, looks(q, doorstep.portal)) && !s.vehicles.some((h) => flat(h.position, q) < 2.5)), at = free.find((q) => hidden(host(c), ...q));
    if (!at) return;
    c.act({ vehicle: 'horse', at, yaw: looks(at, doorstep.portal), tag: 'hall/horse/' + (k + 1) });
  });
  // They do not come back. scatter() would call them after its time is up.
  if (out.length) delete c.counters.regroup;
}
/** Beside the open door, in its light. Whoever comes over the lawn is hurt, and the next kit lay behind a wall one floor up. */
export const DOORKIT: Vec3 = [-1323.6, 23.67, 208.6];
/** The field is over for everybody who is still on it, also for those who were never there: groups from the streets behind the gym came
 *  after the players, who turned round and fought them all the way back into the stable. */
function homewards(c: C) {
  const g = host(c), a = g.s.army, v = a.view;
  if (c.tick % 10) return;
  for (let i = 0; i < v.count; i++) {
    if (!(a.hp[i] > 0) || v.pose[i] || v.engine[i] || /^(hall|life)/.test(a.groups[a.group[i]] ?? '')) continue;
    if (flat([v.x[i], 0, v.z[i]], doorstep.portal) > FIELD + 40) pose(g, i, 'flee');
  }
}
function movein(c: C) {
  const m = host(c), n = Math.min(4, Math.max(1, c.players.length));
  respite(c);
  for (const o of OPEN) open(c, o.at);
  open(c, CORRIDOR);
  moved(c);
  const go = (group: string, unit: UnitId, at: Vec3, to: Vec3) => { const s = one(group, unit, at, looks(at, to)); if ('spawn' in s) s.spawn.contingent = 'household'; c.act(s); };
  go(G.watch, WATCH[0], STAIRS.west.stand[1], STAIRS.west.well);
  for (let k = 0; k < [3, 4, 5, 7][n - 1]; k++) go(G.watch, WATCH[k + 1], PLACES.watch[k], PLACES.watch[(k + 1) % 3]);
  for (const [unit, at] of MESS) go(G.mess, unit, at, TABLE);
  go(G.boy, 'levy', PLACES.boy, doorstep.portal);
  go(G.clerk, 'priest', PLACES.clerk, PLACES.plan);
  go(G.edge, 'crossbowman', PLACES.fire, PLACES.mast[0]);
  go(G.asleep, 'bearer', [-1325, ROOF, 214.6], areas.banner.center);
  go(G.head, 'manAtArms', PLACES.head, PLACES.siege);
  // Steps of the house's own stairs. As built, two shells at the men on the landing take a flight away, and with it the way up. In this
  // act they hold a magazine and more. A charge still brings one down.
  for (const side of ['west', 'east'] as const) for (const j of flights(c, side)) if (m.world.hp[j] > 0) m.world.hp[j] = Math.max(m.world.hp[j], FLIGHT);
  const v = m.s.army.view;
  for (const g of Object.values(G)) for (const i of cast(c, g)) v.y[i] = m.world.groundHeight(v.x[i], v.z[i], v.y[i] + 0.6);
  for (const g of Object.values(G)) engage(c, g);
}
const FLIGHT = 3200;
function flights(c: C, side: Side): number[] {
  const w = host(c).world, [x, , z] = STAIRS[side].well;
  return [...w.around(x, z, 3.5)].filter((j) => w.boxes[j].owner === j && w.boxes[j].panel.kind === 'stair');
}
/** Does this stair still go from here to the roof? */
const whole = (c: C, side: Side, y: number) => { const w = host(c).world; return flights(c, side).every((j) => w.hp[j] > 0 || w.boxes[j].panel.center[1] < y); };
function open(c: C, at: Vec3) {
  const w = host(c).world;
  for (const j of w.around(at[0], at[2], 0.5)) {
    const { panel, owner, b } = w.boxes[j];
    if (owner === j && w.hp[j] > 0 && panel.kind === 'door' && Math.abs(panel.center[1] - at[1]) < 0.4) c.act({ collapse: b, panels: [j - w.panelBase(b)!] });
  }
}

// ---- Eyes and ears
const up = (p: PlayerState) => p.health > 0;
/** Half a metre past the wall at least: whoever stands at a window or on a balcony is still out. */
export const indoors = (p: PlayerState) => { const [x, y, z] = p.position; return y < ROOF + 4 && [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].every(([a, b]) => inside(HOUSE, x + a, y + 0.5, z + b)); };
/** In the outline, and with the house above him. The outline reaches a metre beyond the south-east wall, and somebody who only leaned on it
 *  made the whole lawn believe that everybody was in. */
export const housed = (c: C) => (p: PlayerState) => indoors(p) && host(c).world.groundHeight(p.position[0], p.position[2], ROOF + 1.5) > TOP + 1;
/** For the arrow only: whoever stands in a window or a doorway keeps the one he had, or it would jump from the stair to the front door and back. */
function within(c: C, p: PlayerState) {
  const k = 'hall/within' + p.id, [x, y, z] = p.position, n = c.counters;
  if (housed(c)(p)) n[k] = 1;
  else if (n[k] && !(y < ROOF + 4 && [[1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]].some(([a, b]) => inside(HOUSE, x + a, y + 0.5, z + b)))) delete n[k];
  return !!n[k];
}
const low = (p: PlayerState) => p.stance === 'crouch' || p.stance === 'slide';
const dark = (c: C) => c.counters['hall/dark'] !== undefined;
interface Sound { at: Vec3; reach: number; /** Somebody dropped something. One goes and looks, and nobody rings a bell for that. */ odd?: true }
/** What was loud in this tick, and how far it carries on its own floor. One floor up or down it carries half as far, and only if it is a bang. */
function sounds(c: C): Sound[] {
  const out: Sound[] = [];
  for (const e of host(c).events) {
    if (e.type === 'shot') out.push({ at: [e.origin[0], e.origin[1] - 1.4, e.origin[2]], reach: e.weapon === 'knife' || e.weapon === 'poleaxe' ? 2 : e.weapon === 'crossbow' ? 6 : Math.max(30, WEAPON_STATS[e.weapon].noise) });
    else if (e.type === 'explosion') out.push({ at: e.position, reach: 90 });
    else if (e.type === 'clatter') out.push({ at: e.position, reach: 24, odd: true });
    else if (e.type === 'panelBreak') out.push({ at: e.point, reach: 26 });
  }
  for (const p of c.players) {
    if (!up(p) || low(p) || p.stance === 'air' || p.stance === 'mantle') continue;
    const speed = Math.hypot(p.velocity[0], p.velocity[2]);
    // Whoever sprints is heard through a door, whoever jogs across a room. 1.6 metres a second is a man who lives here.
    if (speed > PACE.jog + 1.6) out.push({ at: p.position, reach: 10 });
    else if (speed > PACE.walk + 0.9) out.push({ at: p.position, reach: 5 });
  }
  return out;
}
/** Within so many metres of the middle of a stair one stands on it, or at its rail. The open well carries every step to the top. */
const atWell = (a: Vec3, b: Vec3) => (['west', 'east'] as const).some((k) => flat(a, STAIRS[k].well) < 4.5 && flat(b, STAIRS[k].well) < 4.5);
const hears = (at: Vec3, s: Sound) => { const dy = Math.abs(s.at[1] - at[1]); if (s.reach > 4 && atWell(at, s.at) && dy < s.reach) return true; return dy < 2.4 ? flat(at, s.at) < s.reach : s.reach > 25 && dy < 4.4 && flat(at, s.at) < s.reach / 2; };
const place = (c: C, i: number): Vec3 => { const v = host(c).s.army.view; return [v.x[i], v.y[i], v.z[i]]; };
/** Straight ahead, on his own floor. Half as far when somebody crouches, and four metres in the dark. `down`: he looks over an edge, and leans so far over it. */
function sees(c: C, i: number, far: number, down: false | number = false): PlayerState | undefined {
  const g = host(c), v = g.s.army.view;
  return c.players.find((p) => {
    const dx = p.position[0] - v.x[i], dz = p.position[2] - v.z[i], d = Math.hypot(dx, dz), dy = p.position[1] - v.y[i];
    if (!up(p) || (down !== false ? dy > 1.5 : Math.abs(dy) > 2)) return false;
    if (Math.hypot(d, down !== false ? dy * 0.4 : 0) > (dark(c) && indoors(p) ? 4 : low(p) ? far * 0.5 : far)) return false;
    if (d > 1.2 && -dx * Math.sin(v.yaw[i]) - dz * Math.cos(v.yaw[i]) < d * 0.4) return false;
    const lean = down || 0;
    return !g.world.covered(v.x[i] - lean * Math.sin(v.yaw[i]), v.y[i] + 1.5, v.z[i] - lean * Math.cos(v.yaw[i]), p.position[0], p.position[1] + (low(p) ? 0.8 : 1.3), p.position[2]);
  });
}
/** He needs a moment. He turns his head before he is sure, and that is the moment to be gone again. */
function notices(c: C, i: number, far: number, heard: Sound[], down: false | number = false): boolean {
  const m = c.counters, key = 'hall/n/' + host(c).s.army.view.id[i], at = place(c, i), p = sees(c, i, far, down), before = m[key] ?? 0;
  if (heard.some((s) => !s.odd && hears(at, s))) { m[key] = 1; return true; }
  if (!p && !before) return false;
  const now = Math.max(0, Math.min(1, p ? before + 1 / (12 + 2.6 * flat(p.position, at)) : before - 1 / 75));
  if (now) m[key] = now; else delete m[key];
  if (p && now > 0.35) { if (before <= 0.35) cue(c, 'hall/hm'); doing(c, i, now > 0.7 ? 'point' : 'stand', p.position); }
  return now >= 1;
}
/** Something the picture has to know each time it happens. */
const cue = (c: C, signal: string) => c.act({ signal });

/** On foot to any place in the house or on its roof. The way is looked for again now and then, from wherever he is. True when he is there. */
function march(c: C, i: number, to: Vec3, pace: number): boolean {
  const g = host(c), v = g.s.army.view, m = c.counters, key = 'hall/leg/' + v.id[i], { land } = g, at = place(c, i);
  if (g.s.army.stun[i] || g.s.army.vy[i]) return false;
  if (flat(at, to) < 0.35 && Math.abs(at[1] - to[1]) < 1) { delete m[key + '/x']; delete m[key + '/z']; return true; }
  if (m[key + '/x'] === undefined || (c.tick + i * 5) % 20 === 0) {
    const from = land?.near(at, 4) ?? -1, goal = from < 0 ? -1 : land!.near(to, 1.6, land!.part[from]);
    let next: number[] = [to[0], 0, to[2]];
    if (goal >= 0 && goal !== from) { land!.spread(from, 400, goal); const way = land!.route(goal); if (!way) { doing(c, i, 'stand'); return false; } if (way.length > 6 || way.length === 6 && flat(at, to) > 2) next = way.slice(3, 6); }
    else if (goal < 0) { doing(c, i, 'stand'); return false; }
    [m[key + '/x'], m[key + '/z']] = [next[0], next[2]];
  }
  if (towards(c, i, [m[key + '/x'], at[1], m[key + '/z']], pace)) { delete m[key + '/x']; delete m[key + '/z']; }
  return false;
}
/** Still on his feet and still ours: he has not been hit and is not in the fight. */
const ours = (c: C, group: string) => cast(c, group);
const awake = (c: C, group: string) => { const a = host(c).s.army; const k = a.groups.indexOf(group), out: number[] = []; if (k > 0) for (let i = 0; i < a.view.count; i++) if (a.group[i] === k && a.hp[i] > 0 && !a.view.pose[i]) out.push(i); return out; };
const living = (c: C, group: string) => [...ours(c, group), ...awake(c, group)];

// ---- 1. Somebody shouts, and the boy runs for the bell
/** Somebody knows. What he knows is where. */
function shout(c: C, at: readonly number[]) {
  if (mark(c, 'hall/shout')) cue(c, 'hall/shout');
  heardAt(c, at);
}
function heardAt(c: C, at: readonly number[]) { const m = c.counters; [m['hall/x'], m['hall/y'], m['hall/z'], m['hall/last']] = [at[0], at[1], at[2], c.tick]; }
const nearest = (c: C, at: Vec3) => c.players.filter(up).sort((a, b) => flat(a.position, at) - flat(b.position, at))[0]?.position ?? at;
function boy(c: C, heard: Sound[]) {
  const m = c.counters, [i] = ours(c, G.boy);
  if (i === undefined) { if (!living(c, G.boy).length && since(c, 'hall/shout') >= 0 && m['hall/bell'] === undefined && mark(c, 'hall/stopped')) cue(c, 'hall/stopped'); return; }
  if (m['hall/shout'] === undefined) {
    // He nods, and wakes up from it, and nods. Out of sixteen seconds he looks down into the lounge for six.
    const t = c.elapsed % 16;
    if (t < 10) { doing(c, i, 'sit', doorstep.portal); if (heard.some((s) => hears(place(c, i), { ...s, reach: s.reach * 0.7 }))) shout(c, nearest(c, place(c, i))); return; }
    if (m['hall/boy/n'] !== Math.floor(c.elapsed / 16)) { m['hall/boy/n'] = Math.floor(c.elapsed / 16); cue(c, 'hall/boy/wakes'); }
    doing(c, i, 'stand', doorstep.portal);
    if (notices(c, i, 15, heard, 0)) shout(c, nearest(c, place(c, i)));
    return;
  }
  const s = since(c, 'hall/shout');
  if (s < 1.8) { doing(c, i, 'stand', PLACES.bell); return; }
  if (m['hall/bell'] !== undefined) { doing(c, i, since(c, 'hall/bell') < 6 ? 'work' : 'duck', PLACES.bell); return; }
  if (m['hall/silent'] === undefined) {
    if (!march(c, i, PLACES.bell, 3.3)) return;
    if (!c.used('hall/hammer')) { ring(c); return; }
    mark(c, 'hall/silent'); cue(c, 'hall/silent'); tell(c, 'silent');
  }
  // No hammer. He looks for it, and then he has to go up and say it himself.
  if (since(c, 'hall/silent') < 5) { doing(c, i, 'work', PLACES.bell); return; }
  if (m['hall/told'] === undefined && march(c, i, STAIRS.west.stand[0], 3) && mark(c, 'hall/told')) { cue(c, 'hall/told'); mark(c, 'hall/up'); }
  else if (m['hall/told'] !== undefined) doing(c, i, 'duck');
}
function ring(c: C) {
  if (!mark(c, 'hall/bell')) return;
  mark(c, 'hall/up'); mark(c, 'hall/shout');
  cue(c, 'hall/bell'); tell(c, 'bell');
  for (const id of ['hall/bell', 'hall/hammer']) c.act({ setProp: id, active: false });
}

// ---- 2. The mess, the clerk, the roof
function mess(c: C, heard: Sound[]) {
  const men = ours(c, G.mess), m = c.counters;
  if (!men.length) return;
  if (men.length < living(c, G.mess).length || men.some((i) => notices(c, i, 10, heard))) { shout(c, nearest(c, TABLE)); rise(c, G.mess); return; }
  if (m['hall/bell'] === undefined) { men.forEach((i) => { if (!(m['hall/n/' + host(c).s.army.view.id[i]] > 0.35)) doing(c, i, 'eat', TABLE); }); return; }
  // "The mess holds the door." They stand under the gallery and look out. Whoever is upstairs already is not their business.
  if (mark(c, 'hall/mess/up')) cue(c, 'hall/mess/up');
  men.forEach((i, k) => { if (march(c, i, PLACES.foot[k], 2.4) && !(m['hall/n/' + host(c).s.army.view.id[i]] > 0.35)) doing(c, i, 'salute', doorstep.portal); });
}
function clerk(c: C, heard: Sound[]) {
  const [i] = ours(c, G.clerk), m = c.counters;
  if (c.used('hall/plan') && mark(c, 'hall/plan')) { cue(c, 'hall/plan'); tell(c, 'plan'); }
  if (i === undefined) return;
  // The pins first, and the paper after them. He has no sword and wants none.
  if (m['hall/burns'] === undefined) { if (m['hall/up'] === undefined && !notices(c, i, 8, heard)) { if (!(m['hall/n/' + host(c).s.army.view.id[i]] > 0.35)) doing(c, i, 'work', PLACES.plan); return; } mark(c, 'hall/burns'); cue(c, 'hall/burns'); if (m['hall/up'] === undefined) shout(c, nearest(c, PLACES.clerk)); }
  const s = since(c, 'hall/burns');
  if (s > 14 && m['hall/plan'] === undefined && mark(c, 'hall/burnt')) { cue(c, 'hall/burnt'); c.act({ setProp: 'hall/plan', active: false }); }
  doing(c, i, s < 14 && m['hall/plan'] === undefined ? 'work' : 'duck', PLACES.plan);
}
/** On his knees at the parapet, and half over it. He sees the lawn, the chests and the upper balcony, but not who sits at the back of the lower one. */
const LEAN = 1.9;
/** Seconds of his round: at the fire, along the edge, over the balconies, and back. */
const ROUND = { fire: 14, there: 48, looks: 57, back: 91 };
function roof(c: C, heard: Sound[]) {
  const m = c.counters, busy = (i: number) => m['hall/n/' + host(c).s.army.view.id[i]] > 0.35;
  const [i] = ours(c, G.edge), [z] = ours(c, G.asleep), [h] = ours(c, G.head);
  const alarm = (k: number, group: string) => { shout(c, nearest(c, place(c, k))); mark(c, 'hall/up'); rise(c, group, k); };
  const calm = m['hall/up'] === undefined;
  // One of theirs is on his knees at the door. Nobody does anything until that is over, unless somebody shoots.
  if (waiting(c)) {
    if (heard.some((s) => s.reach > 20 && s.at[1] > ROOF - 1)) { for (const g of [G.edge, G.asleep, G.head]) rise(c, g); return; }
    for (const g of [G.edge, G.asleep, G.head]) for (const k of ours(c, g)) doing(c, k, 'salute', STAIRS.west.out);
    return;
  }
  if (i !== undefined) {
    const t = c.elapsed % ROUND.back, there = t >= ROUND.there && t < ROUND.looks;
    if (notices(c, i, there ? 13 : 11, heard, there && LEAN)) alarm(i, G.edge);
    else if (!busy(i)) {
      if (!calm) { if (march(c, i, PLACES.mast[1], 2.6)) doing(c, i, 'salute', STAIRS.west.out); }
      else if (t < ROUND.fire) { if (march(c, i, PLACES.fire, 1.4)) doing(c, i, 'stand', areas.banner.center); }
      else if (t < ROUND.looks) { if (march(c, i, PLACES.edge, 1.4)) { doing(c, i, 'kneel', PLACES.balcony); if (there && m['hall/looks'] !== Math.floor(c.elapsed / ROUND.back)) { m['hall/looks'] = Math.floor(c.elapsed / ROUND.back); cue(c, 'hall/edge/looks'); } } }
      else march(c, i, PLACES.fire, 1.4);
    }
  }
  // It is his banner, and he sleeps under it.
  if (z !== undefined) { if (heard.some((s) => hears(place(c, z), { ...s, reach: s.reach * 0.4 })) || c.players.some((p) => up(p) && !low(p) && flat(p.position, place(c, z)) < 1.8 && Math.abs(p.position[1] - ROOF) < 1.5) || !calm) { if (calm) alarm(z, G.asleep); else if (!notices(c, z, 12, heard)) doing(c, z, 'salute', STAIRS.west.out); else rise(c, G.asleep); } else doing(c, z, 'sit'); }
  // Twelve seconds down their own stair, twelve at the fire with his back to it. The bell calls him to the mast, and then nobody looks down there.
  if (h !== undefined) {
    if (notices(c, h, 13, heard, 0)) alarm(h, G.head);
    else if (!busy(h)) {
      if (!calm) { if (march(c, h, PLACES.mast[2], 2.6)) doing(c, h, 'salute', STAIRS.west.out); }
      else if (c.elapsed % 24 < 12) { if (march(c, h, PLACES.head, 1.4)) doing(c, h, 'stand', PLACES.siege); }
      else if (march(c, h, PLACES.warm, 1.4)) doing(c, h, 'stand', PLACES.fire);
    }
  }
}

// ---- 3. The captain's watch: they take the stair that is loud, and there is only one of them
const BOW = UNITS.indexOf('crossbowman'), LEVY = UNITS.indexOf('levy');
type Post = Side | 'mast' | 'south';
export const POSTS: Post[] = ['west', 'east', 'mast', 'south'];
const spots = (p: Post) => (p === 'mast' ? PLACES.mast : p === 'south' ? PLACES.south : STAIRS[p].stand);
/** Where they are now, or on their way to. */
export const post = (c: C): Post | null => { const k = c.counters['hall/post']; return k === undefined ? null : POSTS[k]; };
const sideOf = (x: number, z: number): Side => (Math.hypot(x - STAIRS.west.well[0], z - STAIRS.west.well[2]) < Math.hypot(x - STAIRS.east.well[0], z - STAIRS.east.well[2]) ? 'west' : 'east');
/** He looks down the well, and then he goes and warms his hands, and comes back. Unless something fell over somewhere. */
export const DUTY = { looks: 11, round: 27, fire: [-1334, TOP, 226] as Vec3 };
function duty(c: C, i: number, heard: Sound[]) {
  const m = c.counters, odd = heard.find((s) => s.odd && Math.abs(s.at[1] - TOP) < 2.4 && flat(s.at, place(c, i)) < s.reach);
  if (odd) { [m['hall/odd/x'], m['hall/odd/y'], m['hall/odd/z'], m['hall/odd']] = [...odd.at, c.tick]; cue(c, 'hall/odd'); }
  const s = since(c, 'hall/odd');
  if (s >= 0 && s < 16) { const at: Vec3 = [m['hall/odd/x'], m['hall/odd/y'], m['hall/odd/z']]; if (s < 0.8) doing(c, i, 'stand', at); else if (march(c, i, at, 1.6)) doing(c, i, 'kneel', at); return; }
  const looking = c.elapsed % DUTY.round < DUTY.looks;
  if (march(c, i, looking ? STAIRS.west.stand[1] : DUTY.fire, 1.5)) doing(c, i, looking ? 'kneel' : 'stand', looking ? STAIRS.west.well : [DUTY.fire[0] + 2, TOP, DUTY.fire[2] + 1.6]);
}
function watch(c: C, heard: Sound[]) {
  const m = c.counters, men = ours(c, G.watch), v = host(c).s.army.view;
  // Those who lost whoever they were after go back to the head of the stair.
  for (const i of awake(c, G.watch)) {
    const key = 'hall/lost/' + v.id[i], at = place(c, i), p = c.players.find((q) => up(q) && Math.abs(q.position[1] - at[1]) < 7 && flat(q.position, at) < 26 && !host(c).world.covered(at[0], at[1] + 1.5, at[2], q.position[0], q.position[1] + 1.2, q.position[2]));
    if (p) { heardAt(c, p.position); delete m[key]; continue; }
    m[key] ??= c.tick;
    if (since(c, key) > 6) { delete m[key]; delete m['hall/n/' + v.id[i]]; pose(host(c), i, 'patrol'); [host(c).s.army.steady[i], host(c).s.army.calm[i]] = [FOREVER, 1]; }
  }
  if (m['hall/up'] === undefined) {
    if (awake(c, G.watch).length || men.some((i) => notices(c, i, 9, heard, v.unit[i] === LEVY && 0))) { shout(c, nearest(c, PLACES.watch[0])); mark(c, 'hall/up'); }
    else { const [first] = living(c, G.watch).sort((a, b) => a - b); men.forEach((i) => { if (m['hall/n/' + v.id[i]] > 0.35) return; if (i === first && v.unit[i] === LEVY) duty(c, i, heard); else doing(c, i, i === first + 1 ? 'stand' : 'talk', PLACES.watch[i === first + 1 ? 1 : 0]); }); return; }
  }
  if (mark(c, 'hall/watch/up')) cue(c, 'hall/watch/up');
  roles(c, living(c, G.watch));
  // Bangs, breaking glass, pans, a bottle that somebody threw. They go by the ear, and that can be used.
  const loud = heard.find((s) => s.reach > 20 && inside(HOUSE, s.at[0], Math.min(s.at[1], ROOF), s.at[2]));
  if (loud) heardAt(c, loud.at);
  const crash = since(c, 'hall/crash');
  const top = c.players.some((p) => up(p) && p.position[1] > ROOF - 0.8 && !inHut(p) && inside(HOUSE, p.position[0], ROOF, p.position[2]));
  const want: Post = c.work('rope') > 0.02 || (top && since(c, 'hall/last') < 12) ? 'mast' : crash >= 0 && crash < 40 ? 'south' : m['hall/x'] === undefined ? 'west' : sideOf(m['hall/x'], m['hall/z']);
  const now = post(c);
  // Somebody has to hear it, say it and be believed. That is five seconds.
  if (now === null || (want !== now && (since(c, 'hall/post/at') > 5 || want === 'mast'))) { m['hall/post'] = POSTS.indexOf(want); m['hall/post/at'] = c.tick; delete m['hall/there']; cue(c, 'hall/post/' + want); }
  const at = post(c)!;
  men.forEach((i) => {
    const key = 'hall/down/' + v.id[i];
    if (m[key] !== undefined) return;
    const loudSide = at === 'west' || at === 'east' ? at : null;
    if (keeper(c, i, loudSide, march, PLACES.mast[0]) || pair(c, i, loudSide, march)) return;
    // On the stair they look down into the well.
    const holds = m['hall/there'] !== undefined;
    if (notices(c, i, v.unit[i] === BOW ? 20 : holds ? 7 : 11, heard.filter((s) => s.reach > 20 && flat(s.at, place(c, i)) < 9), holds && 0)) { heardAt(c, nearest(c, place(c, i))); rise(c, G.watch, i); return; }
    if (m['hall/n/' + v.id[i]] > 0.35) return;
    const k = living(c, G.watch).sort((a, b) => a - b).indexOf(i);
    if (march(c, i, spots(at)[Math.max(0, k) % spots(at).length], 3.5)) { doing(c, i, 'salute', at === 'west' || at === 'east' ? STAIRS[at].well : at === 'south' ? PLACES.siege : STAIRS.west.out); if (m['hall/there'] === undefined) m['hall/there'] = c.tick; }
  });
  casks(c, at);
}

// ---- 4. Casks down the well
/** Creaking, then it goes over the rail. It bounces from rail to rail, so whoever walks along the wall only has the noise of it. */
export const CASK = { every: 8, warns: 1.3, most: 5, falls: 1.6, reach: 1.55, harm: 26 };
function casks(c: C, at: Post) {
  const m = c.counters;
  for (const side of ['west', 'east'] as const) {
    const key = 'hall/cask/' + side, { well } = STAIRS[side], t = since(c, key + '/at');
    const below = c.players.filter((p) => up(p) && flat(p.position, well) < 3.4 && p.position[1] < TOP - 1.6 && indoors(p));
    if (t >= CASK.warns && t < CASK.warns + CASK.falls) {
      const s = t - CASK.warns, y = TOP + 1 - 4.905 * s * s, y1 = TOP + 1 - 4.905 * (s - 1 / 30) ** 2;
      for (const p of below) if (flat(p.position, well) < CASK.reach && p.position[1] + 1.4 > y && p.position[1] + 1.4 <= (s < 1 / 30 ? 99 : y1)) wound(host(c), p, CASK.harm, [well[0], p.position[1] + 3, well[2]]);
    }
    if (at !== side || m['hall/there'] === undefined || !below.length || (m[key] ?? 0) >= CASK.most || (t >= 0 && t < CASK.every)) continue;
    // Somebody has to stand there to push.
    if (!ours(c, G.watch).some((i) => flat(place(c, i), well) < 4.6 && Math.abs(place(c, i)[1] - TOP) < 0.6)) continue;
    m[key] = (m[key] ?? 0) + 1; m[key + '/at'] = c.tick;
    cue(c, key); now(c, 'casks');
  }
}

// ---- 5. The light
function light(c: C) {
  const m = c.counters, { s } = host(c), v = s.army.view;
  if (c.used('hall/switch') && !c.prop('hall/switch')?.active && mark(c, 'hall/dark')) { cue(c, 'hall/dark'); tell(c, 'dark'); heardAt(c, m['hall/x'] === undefined ? STAIRS.west.foot : [m['hall/x'], m['hall/y'], m['hall/z']]); }
  if (!dark(c)) return;
  s.lightsOut = 20;
  // Two of the watch have to go and look for the switch, five floors down. Then there are two fewer at the stair.
  const gone = ours(c, G.watch).filter((i) => m['hall/down/' + v.id[i]] !== undefined);
  if (since(c, 'hall/dark') > 5 && mark(c, 'hall/sent/' + m['hall/dark'])) {
    const free = ours(c, G.watch).filter((i) => m['hall/down/' + v.id[i]] === undefined).reverse().slice(0, 2);
    for (const i of free) m['hall/down/' + v.id[i]] = c.tick;
    if (free.length) cue(c, 'hall/lantern');
  }
  for (const [k, i] of gone.entries()) if (march(c, i, k ? [PLACES.switch[0] + 1.1, PLACES.switch[1], PLACES.switch[2] + 0.9] : PLACES.switch, 2.3)) {
    doing(c, i, 'work', PLACES.switch);
    m['hall/finds'] ??= c.tick;
    if (since(c, 'hall/finds') > 3) { delete m['hall/dark']; delete m['hall/finds']; s.lightsOut = 0; cue(c, 'hall/light'); c.act({ setProp: 'hall/switch', active: true }); return; }
  }
}
/** Those with the lantern look around on their way, and stay at the switch. "So that it does not happen again." */
function lantern(c: C, heard: Sound[]) {
  const m = c.counters, v = host(c).s.army.view;
  for (const i of ours(c, G.watch)) if (m['hall/down/' + v.id[i]] !== undefined) {
    if (notices(c, i, 9, heard)) { shout(c, nearest(c, place(c, i))); rise(c, G.watch, i); }
    else if (!dark(c) && !(m['hall/n/' + v.id[i]] > 0.35) && march(c, i, [PLACES.switch[0] + 1.4 * (1 + (i % 2)), PLACES.switch[1], PLACES.switch[2] + 1.2], 1.4)) doing(c, i, 'salute', [-1356, 17.95, 180]);
  }
}

// ---- 6. Pans on a string, across the builders' stair
function strings(c: C, heard: Sound[]) {
  const { shaft } = PLACES, m = c.counters;
  if (c.used('hall/strings') && mark(c, 'hall/strings')) cue(c, 'hall/strings');
  if (m['hall/strings'] !== undefined) return;
  for (const p of c.players) {
    if (!up(p) || flat(p.position, shaft) > 3) continue;
    if (p.position[1] > 23.4) tell(c, 'pans');
    // Slowly, one foot after the other, and nothing rings. Whoever runs up has all of them round his ankles.
    // A step, and not the one moment in which he stands up from a ledge.
    const step = 'hall/step/' + p.id;
    if (p.stance !== 'stand' || Math.hypot(p.velocity[0], p.velocity[2]) < PACE.walk + 0.4) { m[step] = 0; continue; }
    if ((m[step] = (m[step] ?? 0) + 1) < 3) continue;
    PLACES.strings.forEach((y, k) => { if (Math.abs(p.position[1] - y) < 0.35 && mark(c, 'hall/pans/' + (k + 1))) { cue(c, 'hall/pans/' + (k + 1)); const at: Vec3 = [shaft[0], y, shaft[2]]; heard.push({ at, reach: 34 }); shout(c, at); } });
  }
}

// ---- 7. Their own stair, over the service road
function siege(c: C, heard: Sound[]) {
  if (c.counters['hall/crash'] !== undefined) return;
  const w = host(c).world;
  // Six legs, three pairs. One of them is enough.
  const legs = w.around(PLACES.siege[0], PLACES.siege[2], 9).filter((j) => { const b = w.boxes[j]; return b.owner === j && b.panel.kind === 'column' && b.panel.half[1] > 4.5 && b.panel.half[0] < 0.25; });
  if (!legs.length || legs.every((j) => w.hp[j] > 0)) return;
  mark(c, 'hall/crash'); cue(c, 'hall/crash'); tell(c, 'crash');
  heard.push({ at: PLACES.siege, reach: 40 });
  // From the yard to the captain's bed everybody hears that. No bell is needed.
  mark(c, 'hall/up');
}

// ---- 8. Those outside do not come in
/** "The house holds its stairs, the lawn holds the doors." Once everybody is inside they stop where they are, and wait for whoever comes out again. */
function threshold(c: C) {
  const { s } = host(c), a = s.army, v = a.view, m = c.counters, alive = c.players.filter(up), all = alive.length > 0 && alive.every(housed(c)), some = alive.some(housed(c));
  if (some && mark(c, 'hall/in')) { cue(c, 'hall/in'); }
  if (all) m['hall/all'] ??= c.tick; else delete m['hall/all'];
  const shut = since(c, 'hall/all') > 1;
  // Whoever loses the fight at the door begins again before the lawn, and not with 190 m of field.
  if (!some && c.elapsed > 3 && m['hall/bell'] === undefined && alive.some((p) => flat(p.position, doorstep.portal) < 75) && mark(c, 'hall/near')) c.act({ checkpoint: true });
  // Whoever falls on the stair begins again in the house, and not with the ride across the field.
  if (shut && mark(c, 'hall/saved')) c.act({ checkpoint: true });
  for (let i = 0; i < v.count; i++) {
    if (!(a.hp[i] > 0) || v.engine[i] || a.boss[i] || inside(HOUSE, v.x[i], Math.min(v.y[i], ROOF), v.z[i])) continue;
    const key = 'hall/bag/' + v.id[i];
    if (shut && !v.pose[i] && m[key] === undefined) { m[key] = 1; pose(host(c), i, 'guard'); a.calm[i] = 1; v.yaw[i] = looks([v.x[i], 0, v.z[i]], doorstep.portal); if (mark(c, 'hall/bag')) cue(c, 'hall/bag'); }
    else if (!all && m[key] !== undefined) {
      // These men were already fighting. A quiet exit may be too far
      // from their cover to wake an ordinary sentry.
      delete m[key];
      if (v.pose[i] === poses.indexOf('guard')) pose(host(c), i, 'join');
    }
  }
}

/** Everything the house does. Runs while the act runs, until the banner falls. */
export function hall(c: C) {
  if (c.id !== 'officers' || fallen(c)) return;
  if (mark(c, 'hall/moved in')) movein(c);
  homewards(c);
  // The glass of the three doors is not a noise. It has been lying there since this morning.
  const heard = since(c, 'hall/moved in') < 1 ? [] : sounds(c).filter((s) => flat(s.at, areas.portal.center) < 130), m = c.counters;
  if (c.used('hall/bell') && m['hall/bell'] === undefined) { heardAt(c, PLACES.bell); ring(c); }
  strings(c, heard); siege(c, heard);
  cupboards(c); lastDoor(c);
  mess(c, heard); boy(c, heard); clerk(c, heard);
  if (yielded(c, [G.edge, G.asleep, G.head, G.watch])) { threshold(c); return; }
  roof(c, heard); lantern(c, heard); watch(c, heard); light(c); threshold(c);
}
/** The door that stands open and is nearer, then the stair, floor by floor (with the plan in hand the one that nobody holds), then the rope. */
export function beacon(c: C): Vec3 | string | null {
  if (fallen(c)) return null;
  const alive = c.players.filter(up), high = alive.find((p) => p.position[1] > ROOF - 0.8 && !(inHut(p) && (before(c, 'west', p) || before(c, 'east', p))) && inside(HOUSE, p.position[0], ROOF, p.position[2])), p = high ?? alive.find((q) => within(c, q)) ?? alive[0] ?? c.players[0];
  if (high || !p) return 'banner';
  if (!within(c, p)) return flat(p.position, doorstep.back) + 12 < flat(p.position, doorstep.portal) ? doorstep.back : doorstep.portal;
  const side = sideOf(p.position[0], p.position[2]), held = post(c);
  const other = side === 'west' ? 'east' : 'west', y = p.position[1], broken = !whole(c, side, y) && whole(c, other, y);
  const stair = STAIRS[broken || (c.counters['hall/plan'] !== undefined && held === side && whole(c, other, y)) ? other : side];
  // Floor by floor. A light three ceilings up says nothing about where the stair is: first to it, then up to the next landing, then out.
  const floor = FLOORS.reduce((a, b) => (Math.abs(b - p.position[1]) < Math.abs(a - p.position[1]) ? b : a)), near = flat(p.position, stair.well) < 3.4;
  const next = near ? FLOORS.find((y) => y > p.position[1] + 0.7) : floor;
  if (next === undefined || p.position[1] > TOP + 0.9) return before(c, stair === STAIRS.west ? 'west' : 'east', p) ?? stair.out;
  return [stair.foot[0], next, stair.foot[2]];
}

const high = (at: Vec3, by: number): Vec3 => [at[0], at[1] + by, at[2]];
export const hallProps: NonNullable<Mission['props']> = [
  { id: 'hall/bell', at: high(PLACES.bell, 1.9), via: 'shot', radius: 0.5, actions: [] },
  { id: 'hall/hammer', says: 'Take the hammer', at: high(PLACES.bell, 1), via: 'use', radius: 2, work: 0.5, actions: [] },
  { id: 'hall/plan', says: 'Take the plan', at: high(PLACES.plan, 1), via: 'use', radius: 2.4, work: 1, actions: [] },
  { id: 'hall/switch', says: 'Switch the light off', at: high(PLACES.switch, 1.2), via: 'use', radius: 2.2, work: 1.2, actions: [] },
  { id: 'hall/strings', says: 'Cut the strings', at: high(PLACES.shaft, 0), via: 'use', radius: 2.4, work: 1.4, actions: [] },
];
const on = (c: C, y: number) => c.players.find((p) => up(p) && housed(c)(p) && Math.abs(p.position[1] - y) < 1.2);
/** `first` and `last`: what goes on in every act of this mission, before and after its own. */
export const officers = (first: Beat[], last: Beat[]): Act => ({
  id: 'officers',
  goal: 'Reach the war banner',
  // Only after the captain. Whoever walked up the hill from the gym was here at once, and never saw the ride, the line or him.
  enter: 'done',
  region: ['blanco', 'heights'],
  // Whoever is on this lawn stands there because their plan says so. Nobody else comes.
  quiet: true,
  entranceBoundary: HOUSE,
  beacon,
  arrive: [
    { setProp: 'rope', active: true }, { weather: 'clear', hour: 16.7 }, { reward: 'ammo', at: 'touch' }, { reward: 'ammo', at: 'lawn' }, { reward: 'heal', at: 'lawn' }, { reward: 'heal', at: DOORKIT }, { reward: 'ammo', at: 'siege' }, { reward: 'heal', at: 'siege' }, { reward: 'ammo', at: 'mess' },
    { reward: 'ammo', at: [-1337.6, 26.53, 218] }, { reward: 'heal', at: [-1336.6, 23.67, 221.6] }, { reward: 'bottle', at: [-1334.2, 23.67, 208.8] }, { reward: 'bottle', at: [-1335.8, 26.53, 212.4] }, { reward: 'bottle', at: [-1276.4, 23.67, 262.4] }, { reward: 'heal', at: [-1282.4, 26.53, 252.6] }, { reward: 'ammo', at: [-1318.8, 29.39, 232] },
  ],
  population: [
    { id: 'colours', kind: 'guard', pastime: true, at: 'fire', count: [3, 4, 5, 6], units: ['manAtArms', 'spearman', 'levy'], contingent: 'household' },
    // On the way everybody takes. Two streets further east nobody met them, and the ride up to the house was half a minute with nobody in it.
    // Put them at the junction before play. From the field the whole slope can be in view, too late to bring them in.
    { id: 'readmen', kind: 'patrol', pastime: true, at: areas.slope.center, count: [2, 3, 4, 5], units: ['spearman', 'levy', 'crossbowman'] },
    { id: 'door', kind: 'guard', pastime: true, at: 'portal', count: [2, 2, 3, 4], units: ['spearman', 'manAtArms'], contingent: 'household' },
    { id: 'mounts', kind: 'horses', at: 'circle', count: [2, 2, 3, 4] },
  ],
  beats: [
    ...first,
    { id: 'hall', when: (c) => (hall(c), false), actions: [] },
    // The marker lies on the foot of the stair from the first step into the house. Somebody has to say so, or it is a light behind a wall.
    word('stairs', (c) => since(c, 'hall/in') > 0.4 && !!on(c, 23.67) && flat(on(c, 23.67)!.position, STAIRS.west.foot) > 5 && sideOf(on(c, 23.67)!.position[0], on(c, 23.67)!.position[2]) === 'west', 8),
    word('stairsBack', (c) => since(c, 'hall/in') > 0.4 && !told(c, 'stairs') && !!on(c, 17.95) && flat(on(c, 17.95)!.position, doorstep.back) < 6, 8),
    word('mast', (c) => !fallen(c) && !!on(c, ROOF), 12),
    // What it is for comes before how to get in.
    word('home', (c) => c.elapsed > 2 && c.players.some((p) => up(p) && afield(p)), 5),
    word('banner', (c) => !fallen(c) && c.elapsed > 2 && c.players.some((p) => up(p) && !housed(c)(p) && flat(p.position, doorstep.portal) < 130), 20),
    word('door', (c) => told(c, 'banner') && !!c.near(doorstep.portal, 40) && !c.players.some(housed(c)), 12),
    word('back', (c) => !!c.near(doorstep.back, 22) && !c.players.some(housed(c)), 6),
    word('quiet', (c) => since(c, 'hall/in') > 1.5 && c.counters['hall/shout'] === undefined && c.counters['hall/up'] === undefined && !!on(c, 23.67), 8),
    word('bag', (c) => since(c, 'hall/bag') > 6 && !!on(c, 23.67) && (c.counters['hall/bell'] === undefined || told(c, 'casks')), 10),
    ...last,
  ],
  nudge: (c) => {
    if (fallen(c)) return [];
    if (on(c, ROOF)) return remind(c, 'mast');
    if (!c.players.some(housed(c))) return remind(c, 'idleDoor');
    const lower = on(c, 17.95);
    if (lower && flat(lower.position, doorstep.back) < 8) return remind(c, 'stairsBack');
    return remind(c, told(c, 'stairs') ? 'idleHall' : 'stairs');
  },
  // Until they have looked, and somebody has said what everybody sees.
  done: (c) => since(c, 'banner/down') > 5.5,
});
