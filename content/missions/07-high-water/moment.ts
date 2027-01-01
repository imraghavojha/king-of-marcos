import { lines } from './lines.ts';
import type { Action, Big, MissionContext } from '../../../src/sim/mission.ts';
import type { PlayerState, Vec3, VehicleState } from '../../../src/shared/types.ts';
import { outline, withinVehicle } from '../../../src/shared/vehicle.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { across, along, areas, BANK, CROSSING, DECK, down, inBed, onPool, PIN, WAGON, wedges } from './places.ts';
import { toWorld } from '../../../src/shared/course.ts';
import { GONE, CLOSES, LANDS, WIDTH } from './course.ts';
import { calm, front, out, pull, unstack } from './dam.ts';
import { hurry, MEN } from './bed.ts';
import { holds as onWall } from './crown.ts';
import { strands } from './marooned.ts';
import { floats } from './life.ts';
import { wells } from './lake.ts';
import { pose, poses } from '../../../src/sim/roles.ts';

// The big moment. docs/SETPIECES.md says what it is for, PLAN.md where it sits in the evening.
//
// Somebody goes down into the mud and pulls the pin that holds the middle. The army that came to save its dam looks up past
// him, and turns. Everybody runs, and it does not matter any more on which side they were. The river has them all in the
// end, takes them the whole length of the bed, under two footbridges, and throws them onto the timber bridge the army built,
// which breaks under them length by length. A ranger they may have met has somebody by the collar. Then it is quiet.
type C = MissionContext;
/** Those on the wall and those who are out of the river's reach stay where they are, whoever runs. */
const holds = (g: ReturnType<typeof host>, i: number) => onWall(g, i) || strands(g, i);
const cue = (signal: string): Action => ({ signal });
const RUNS = poses.indexOf('flee'), LOOKS = poses.indexOf('spectate');
const alive = (p: PlayerState) => p.health > 0;
/** The river has him: `borne` on its way down, `swept` in the last metres to the bank. */
export const rides = (p: PlayerState) => p.stunt?.kind === 'borne' || p.stunt?.kind === 'swept';

/** Seconds after the dam breaks at which it strikes behind the wave: when it stands up in the gap, when it is over the heads, and when it is right behind him. */
export const STRIKES = [1.1, 5.4, 9.6], LAST_STRIKE = 2.2;
/** How far before him and how high over his feet the lens runs, and how far down it looks. The crest is in the upper third of the picture then, and he and the men behind him are below it. */
const OUT = 3.9, HIGH = 3.05, TILT = Math.tan(0.23);
/** The dam, and the few metres of mud in front of it where he stands between the river and the three hundred. */
const FACE: Vec3 = [464.2, -42.6, 45.1], FOOT: Vec3 = [7.5, 1.6, 6];
/** In front of the pin, side by side. The first one has it under his hands. */
const FEET: Vec3[] = [[464.2, -43.8, 47.6], [462.4, -43.8, 47.8], [466, -43.8, 47.8], [464.4, -43.8, 49.4]];
const OFF: Vec3[] = [0, 1.4, -1.4, 0.4].map((off, i) => inBed(6 + (i === 3 ? 1.6 : 0), off));
const PLANKS = [0, 1.2, -1, 0.4].map((x, i) => ({ on: 'adrift', at: [x, 0.1, i === 3 ? -0.8 : 0.3] as Vec3 }));
const ASHORE: Vec3[] = [across(BANK + 3, -42, 0), across(BANK + 3.2, -42, 1.6), across(BANK + 3.2, -42, -1.6), across(BANK + 4.4, -42, 0.4)];

/**
 * The look back: the lens rises behind them and has the whole valley, them below the middle of the picture, and in it the elms and the footbridge
 * with whoever saved himself there. Three metres to the east a cypress stands before it: tools/lab/zz-m7-lens.ts looked for this place.
 */
const CRANE: Vec3 = [434, -34.5, 223], FIELD: Vec3 = [450, -41.6, 170];
/** In the water the lens is close behind him and a little above the surface. Below zero, `low` keeps it from dipping under with him. */
const SWIMS = { pull: 0.95, wider: 3, back: -0.8, low: -0.1 };
/** At the pin: beside him and low, with the wood and the jets behind him. Between him and the first rank, which stands at z 49.5. */
const BESIDE: Vec3 = [466.9, -42.35, 48.6];

/** Whoever hangs from the end of the ramp is seen from the water, with the ranger above him. Whoever is in it is seen from the pool too, over the reeds, with what is left of the bridge behind him. On the bank itself stand canes, higher than a man, on both sides of the bridge. */
const aloft = ([x, , z]: Vec3, hangs: boolean): Vec3 => { const { u, v } = onPool([x, 0, z]); return hangs ? across(u - 4.5, DECK + 0.5, v + (v > 3 ? 0.3 : 2.2)) : across(BANK - 5.5, -39.9, 6.5); };
/** On the bridge, whichever length of it. */
const onBridge = (p: PlayerState) => { const { u, v } = onPool(p.position); return alive(p) && !rides(p) && Math.abs(v) < WIDTH + 2.4 && u > -7 && u < BANK + 0.4 && p.position[1] > DECK - 1; };
/** On the grass behind the wall, on his own feet. */
export const onBank = (p: PlayerState) => { const { u } = onPool(p.position); return alive(p) && !p.stunt && u > BANK + 0.35 && u < BANK + 14 && p.position[1] > -42.6; };
export const pulled = (c: C) => c.used('pin') && !c.prop('pin')?.active;

/** The first one has landed, and the others with him, or two and a half seconds later. */
function landed(c: C) {
  const up = host(c).s.players.filter(alive), there = up.filter((p) => onBridge(p) || onPool(p.position).v > WIDTH + 0.6);   // or it has carried him through below
  if (there.length) mark(c, 'bridge/first');
  return (there.length > 0 && there.length === up.length) || since(c, 'bridge/first') > 2.5;
}

export const big: Big = {
  place: 'foot',
  steps: [
    {
      // Two jets keep the three hundred off him, and the third is still behind the wood.
      id: 'pin', matters: { at: FACE, half: FOOT, pull: 0.45, wider: 4 }, stand: FEET, lost: 14, men: 'busy',
      actions: [{ setProp: 'pin', active: true }, cue('pin/bare')],
    },
    {
      // It comes out, and nothing happens. Then everything on that side of him looks up.
      id: 'gives', after: 2, atMost: 24, when: pulled, matters: { at: FACE, half: FOOT, pull: 0.95, wider: 8, back: 0.8 }, lost: 14, men: 'flee',
      actions: [{ setProp: 'pin', active: false }],
    },
    {
      id: 'run', after: 4.4, matters: { at: FACE, half: FOOT, pull: 0.95, wider: 10, back: 0.8 }, stand: OFF, behind: 'shut', lost: 300, men: 'flee',
      actions: [cue('dam/lets'), { ladder: 'dam/west', state: 'topple' }, { ladder: 'dam/east', state: 'topple' }],
    },
    {
      id: 'swept', after: 2.8, atMost: 20, when: (c) => host(c).s.players.some(rides), matters: { at: inBed(60, 0, -41.8), half: [5, 2, 5], ...SWIMS }, lost: 400, men: 'flee',
      actions: [cue('wave/takes')],
    },
    {
      id: 'bridge', after: 2, atMost: 26, when: landed, matters: { at: across(BANK - 3, DECK + 0.2), half: [4.5, 1.3, 2], pull: 0.7, wider: 8, back: 0.6, low: -0.45 }, stand: PLANKS, late: PLANKS, lost: 34, men: 'flee',
      actions: [cue('bridge/breaks'), lines.floatingBridge, ...(['landing', 'middle', 'adrift', 'ramp'].map((piece) => ({ piece, do: 'start' as const })))],
    },
    {
      id: 'lookback', after: 5, atMost: 17, when: (c) => host(c).s.players.filter(alive).every(onBank), matters: { at: FIELD, half: [18, 2.9, 28], pull: 0.95, wider: 8, back: 0, stands: CRANE }, stand: ASHORE, lost: 9, lasts: 8,
      actions: [cue('moment/lookback')],
    },
  ],
};

/** Metres of room beside a car that lies in his way, and from which on he has got round that corner of it. */
const ROOM = 1.2, ROUND = 0.8;
/** The way to `to` on foot, round a car that lies across it: twelve metres of bus in the bed, and whoever ran after the arrow ran against its side for half a minute. */
function past(c: C, p: Vec3, to: Vec3): Vec3 {
  const g = host(c), v = g.s.vehicles.find((o) => Math.hypot(o.position[0] - p[0], o.position[2] - p[2]) < 20 && !clear(o, p, to));
  if (!v) return to;
  const { wide, front, back } = outline[v.kind], s = Math.sin(v.yaw), k = Math.cos(v.yaw);
  let best = to, least = Infinity;
  for (const u of [-wide - ROOM, wide + ROOM]) for (const w of [-front - ROOM, back + ROOM]) {
    const x = v.position[0] + u * k + w * s, z = v.position[2] - u * s + w * k, y = g.world.groundHeight(x, z, p[1] + 1.2), near = Math.hypot(x - p[0], z - p[2]), far = near + Math.hypot(x - to[0], z - to[2]);
    if (near < ROUND || far >= least || Math.abs(y - p[1]) > 1 || g.world.blocked(x, y, z, 0.35, 1.7) || !clear(v, p, [x, y, z])) continue;
    least = far; best = [x, y, z];
  }
  return best;
}
function clear(v: VehicleState, from: Vec3, to: Vec3) {
  const x = to[0] - from[0], z = to[2] - from[2], d = Math.hypot(x, z);
  // The first step does not count: he may be leaning on it.
  for (let at = 0.5; at < d; at += 0.5) if (withinVehicle(v, from[0] + (x * at) / d, from[2] + (z * at) / d, 0.4)) return false;
  return true;
}
/**
 * The last length goes under with its edge, and whoever had it in his hands went with it, four metres into the river bed. So
 * before that it is no edge any more: whoever still hangs there or stands on it goes where every swimmer goes, and the ranger gets off it.
 */
function letRampGo(c: C) {
  const { s, world } = host(c), course = world.course;
  if (!course) return;
  const begun = course.state.starts[course.piece('ramp')], age = (s.time - begun) / 30;
  if (!begun || age < GONE.ramp - 2.9 || age > GONE.ramp) return;
  // Straight back over the planks. The engine's way for him would be round, through the water.
  const ranger = c.person('ranger'), safe = across(BANK + 2.4, -42, 0.9);
  if (ranger && onPool(ranger.position).u < BANK + 1.5 && onPool(ranger.position).u > 0) {
    const [x, y, z] = ranger.position, d = Math.hypot(safe[0] - x, safe[2] - z), k = Math.min(1, 0.21 / d), X = x + (safe[0] - x) * k, Z = z + (safe[2] - z) * k;
    delete s.errands.ranger;
    ranger.position = [X, world.groundHeight(X, Z, y + 0.9), Z];
  }
  if (course.state.shut.includes('ramp')) return;
  for (const p of s.players) if (p.stunt ? p.stunt.on === 0 && ['hang', 'held', 'lift', 'grip'].includes(p.stunt.kind) : course.under(p.position, s.time) === course.piece('ramp')) {
    const hung = p.stunt;
    delete p.stunt;
    if (hung) p.stance = 'air';
    // Whoever only stands on it goes alone: friends beside him on the bank are safe already.
    if (alive(p)) c.act({ sweep: 'ashore', near: [...p.position], radius: hung ? 3 : 1 });
  }
  c.act({ course: 'ramp', open: false });
}
/** Everything in it that is not a step. */
export function moment(c: C) {
  const g = host(c), { s } = g, m = c.counters, step = c.big;
  if (c.id === 'water' && mark(c, 'water')) {
    // Whoever built it knows what it does next, and does not stay on top of it.
    const a = s.army, v = a.view;
    for (let i = MEN; i < v.count; i++) if (a.hp[i] > 0 && !holds(g, i) && !v.engine[i] && v.z[i] < 66 && v.x[i] > 420 && v.x[i] < 512) pose(g, i, 'flee');
    c.act(cue('crew/runs'));
    // Somebody begins here, without the acts before it.
    wedges.forEach((_, k) => { if (!out(c, k)) pull(c, 'wedge' + k); });
    if (m['bed/turned'] === undefined) hurry(c, 24);
  }
  // The wall groans, and whoever has eyes looks for the way out. A few stay with him, one more for each player: the drum and the
  // last pin are walks past men with something else on their minds, not another battle.
  if ((c.id === 'drum' || (c.id === 'dam' && c.elapsed > 4) || (c.id === 'water' && !step)) && c.tick % 45 === 0) {
    const a = s.army, v = a.view, near = (i: number) => Math.min(...s.players.map((p) => Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]))), up: number[] = [];
    for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !holds(g, i) && !v.pose[i] && !v.engine[i] && near(i) < 70 && (i >= MEN || c.id === 'water')) up.push(i);
    // At the dam those with the hammers stay before all others.
    const first = (i: number) => near(i) - (a.groups[a.group[i]] === 'crew' ? 99 : 0);
    up.sort((i, j) => first(i) - first(j));
    // The posts on the banks stand where they were put. Nobody walks past them, and they shoot only at whoever is heard.
    const stays = (group: string) => group === 'crew' || group === 'nestEast' || (group === 'nest' && c.id === 'dam');
    for (const i of up.slice((c.id === 'water' ? 2 : 1) + s.players.length)) if (!stays(a.groups[a.group[i]])) pose(g, i, 'flee');
  }
  letRampGo(c);
  // Nor does anybody hold on to a length that goes under. The river has him again, and takes him to the bank.
  for (const id of ['landing', 'middle', 'adrift'] as const) if (c.piece(id) > GONE[id] - 1.5 && m['lip/' + id] === undefined) { m['lip/' + id] = c.tick; c.act({ course: 'lip/' + id, open: false }); }
  // The pin is out: from here on nobody is told to pull it. While he ran from the wave it stood there again, with a mark towards the bridge.
  if (((step && step !== 'pin') || pulled(c)) && s.objective?.id === 'water' && s.objective.goal) s.objective.goal = undefined;
  if (!step || step === 'over') return;
  if (c.tick % 30 === 7) unstack(c);
  // It hurts, and it does not kill. Nobody lies on the ground during the one thing everybody has to see.
  for (const p of s.players) if (alive(p)) p.health = Math.max(p.health, floats(c, p.id));
  // Two jets as thick as a man on both sides of him. Whoever was at his throat goes back to the others.
  if ((step === 'pin' || step === 'gives') && c.tick % 10 === 0) {
    const a = s.army, v = a.view;
    for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !holds(g, i) && !v.engine[i] && !v.pose[i] && v.y[i] < -41 && v.z[i] < 84 && v.z[i] > 30 && Math.abs(v.x[i] - PIN[0]) < 30) pose(g, i, 'flee');
  }
  // It stays there while the first jet goes over his head: from his shoulder it would climb onto the dam.
  const his = step === 'pin' || (step === 'gives' && since(c, 'gives') <= 1.9) ? s.players.find((p) => alive(p) && Math.hypot(p.position[0] - PIN[0], p.position[2] - PIN[2]) < 3.6) : undefined;
  if (his) c.act({ gaze: { step, at: [PIN[0] - 0.6, -42.5, PIN[2]], half: [3.5, 1.3, 2], pull: 1, wider: 0, back: 0, stands: BESIDE } });
  if (step === 'gives') {
    const t = since(c, 'gives');
    mark(c, 'gives');
    if (mark(c, 'dam/goes')) for (const a of [cue('dam/burst'), cue('wave/birds'), { director: false }] as Action[]) c.act(a);
    if (t > 1.9 && mark(c, 'bed/rout')) c.act(cue('bed/turns'));
    if (t > 4.1 && mark(c, 'dam/breaks')) { c.act(cue('dam/breaks')); for (const stream of ['river', 'piles']) c.act({ stream, do: 'start' }); }
    if (t > 1.9) before(c, leads(c), 0);
    return;
  }
  if (since(c, 'dam/breaks') < 0) return;
  // Everybody hears it. Those on the banks and on the footbridges want to be higher up, and nobody has an eye for a swimmer.
  if (c.tick % 15 === 0 && step !== 'lookback') {
    const a = s.army, v = a.view;
    for (let i = MEN; i < v.count; i++) if (a.hp[i] > 0 && !holds(g, i) && !v.engine[i] && !a.boss[i] && v.pose[i] !== RUNS && v.pose[i] !== LOOKS && v.z[i] > 30 && v.z[i] < 250 && along(v.x[i], v.z[i]).off < 45) pose(g, i, 'flee');
    // A patrol that got out of its way would go on with its round now, along a river that takes three hundred men, and all of
    // them towards the same point.
    for (const q of s.acts.squads) if (!q.awake && q.going === 'walk' && v.z[q.first] > 30 && v.z[q.first] < 250 && along(v.x[q.first], v.z[q.first]).off < 90) { q.going = undefined; q.way = []; }
  }
  // ---- It takes whoever it reaches, on the bank as well as in the bed
  const at = front(c), lead = 5.5;
  if (step === 'run' || step === 'swept') s.players.forEach((p) => {
    if (p.stunt?.kind === 'borne') mark(c, 'wave/took');
    if (!alive(p) || p.stunt || m['took/' + p.id] !== undefined && since(c, 'took/' + p.id) < 1.2) return;
    const { s: here, off } = along(p.position[0], p.position[2]), d = down(here);
    if (here > at + lead || onBridge(p) || off < d.half) return;
    // In the bed the river takes him by itself. Whoever stands on the bank is struck by it and thrown in.
    m['took/' + p.id] = c.tick;
    const X = d.x + d.dx * 6 - p.position[0], Z = d.z + d.dz * 6 - p.position[2], far = Math.hypot(X, Z) || 1, hard = Math.min(11, 4 + far * 0.6);
    c.act({ throw: [(X / far) * hard, 3, (Z / far) * hard], player: p.id });
  });
  // The standard comes down in front of the first of them.
  const first = Math.max(...s.players.filter(alive).map((p) => along(p.position[0], p.position[2]).s), 0);
  if ((first > 30 || at > 38) && mark(c, 'mast/falls')) { c.act({ piece: 'mast', do: 'start' }); c.act(cue('mast/falls')); }
  // The storm shows it: three times on the way, never two within three seconds, and the wave stands black before the sky with its torn edge white.
  // src/client/stage/missions/07.ts lets it strike behind the wave, wherever that is.
  const broke = since(c, 'dam/breaks');
  STRIKES.forEach((t, k) => { if (step === 'run' && broke > t && broke < t + 1 && since(c, 'wave/took') < 0 && mark(c, 'strike/' + k)) c.act(cue('storm/strikes/' + k)); });
  if (step === 'lookback') mark(c, 'lookback');
  if (step === 'lookback' && since(c, 'lookback') > LAST_STRIKE && mark(c, 'strike/last')) c.act(cue('storm/last'));
  if (at > CROSSING - 5 && mark(c, 'bridge/west')) { c.act({ piece: 'west', do: 'start' }); c.act(cue('bridge/struck')); }
  if (step === 'run' || step === 'swept') look(c, first, at);
  if (step === 'lookback') { if (mark(c, 'river/still')) for (const stream of ['river', 'piles']) c.act({ stream, do: 'stop' }); calm(c); wells(c); }
  // Whoever is off it and at the wall is seen from the bank: at his shoulder the lens would be between him and the wall. It stays there until the look back.
  if (step === 'bridge') {
    const up = s.players.filter(alive), hangs = up.find((p) => p.stunt && !rides(p) && onPool(p.position).u > 4), wet = up.find((p) => rides(p) && since(c, 'big/ashore') >= 0);
    // While anybody still stands on it the scene is about the bridge. From the fall to the look back the lens stands apart, also in the second in which nobody has him.
    if (up.some(onBridge) && !hangs && !wet) delete m['big/aloft'];
    else if (hangs || wet) m['big/aloft'] = up.some(onBridge) && up.length > 1 ? 0 : hangs ? 1 : 2;
    const seen = hangs ?? wet ?? up[0], how = m['big/aloft'];
    c.act({ gaze: !how || !seen ? { step, at: across(BANK - 3, DECK + 0.2), half: [4.5, 1.3, 2], pull: 0.7, wider: 8, back: 0.6, low: -0.45 } : { step, at: [seen.position[0], Math.max(-42.2, seen.position[1] + 0.9), seen.position[2]], half: [1.2, 1, 1.2], pull: 1, wider: 4, back: 0, stands: aloft(seen.position, how === 1) } });
  }
  // Its first rush is past the bridge once everybody is there. Whoever falls off now is not torn away from the end of the ramp and the hand above it.
  if (step === 'bridge' && !s.players.some((p) => alive(p) && p.stunt?.kind === 'borne' && onPool(p.position).v < -6) && mark(c, 'river/slow')) { c.act({ stream: 'river', do: 'start', speed: 0.25 }); c.act({ stream: 'piles', do: 'stop' }); }
  if (step === 'bridge') s.players.forEach((p) => {
    // Off it, and in the river: against the bank with him.
    const key = 'wet/' + p.id, { u } = onPool(p.position);
    if (!alive(p) || (p.stunt && p.stunt.kind !== 'borne') || u > BANK || p.position[1] > -42.9 || onPool(p.position).v < -6) { delete m[key]; return; }
    m[key] ??= c.tick;
    if (since(c, key) > 0.7) { delete m[key]; mark(c, 'big/ashore'); c.act({ sweep: 'ashore', near: [...p.position], radius: 1.2 }); }
  });
}
/**
 * The lens runs four metres before him, a little to the side and a metre above the heads, and looks back and down: he fills the lower half of the picture, and what is behind him
 * stands over him. It goes by where he is and not by the middle of the bed: in the bend at the wagon, where he runs six metres out, it had lost him.
 */
function before(c: C, him: PlayerState | undefined, at: number) {
  if (!him) return;
  const [x, y, z] = him.position, { s } = along(x, z), way = down(s + 2), l = down(s + OUT), w = down(Math.max(0, Math.min(at, s) + 1)), took = since(c, 'wave/took');
  const from = (d: typeof l, X: number, Z: number) => -(X - d.x) * d.dz + (Z - d.z) * d.dx, his = from(down(s), x, z);
  // Beside his line, on the side of the middle, so that what comes is not hidden behind his back.
  const X = x + way.dx * OUT + way.dz * 0.5 * Math.sign(his), Z = z + way.dz * OUT - way.dx * 0.5 * Math.sign(his), off = from(l, X, Z);
  // And round the war wagon, on the side on which he passes it: through it one sees beams and no wave.
  const beside = 2.6 * Math.max(0, Math.min(1, 1 - (Math.abs(s + OUT - WAGON) - 3) / 3)), sideOf = Math.sign(off || his || 1), to = beside > Math.abs(off) ? sideOf * beside : off, out = Math.max(1 - l.half, Math.min(l.half - 1, to)) - off;
  // When it has him the lens goes up, and the crest rolls through below it.
  const lens: Vec3 = [X - l.dz * out, Math.max(-40.7, y + HIGH) + (took > 0 ? Math.min(1.3, took * 3.2) : 0), Z + l.dx * out];
  const far = at > -1 ? [w.x - w.dz * his * 0.7, w.z + w.dx * his * 0.7] : [FACE[0], FACE[2]], dx = far[0] - lens[0], dz = far[1] - lens[2], hx = x - lens[0], hz = z - lens[2];
  // Never more than fifteen degrees past him, whatever the river does behind him.
  const turn = Math.atan2(hx * dz - hz * dx, hx * dx + hz * dz), k = Math.max(-0.26, Math.min(0.26, turn)), long = Math.hypot(dx, dz) / (Math.hypot(hx, hz) || 1), C = Math.cos(k) * long, S = Math.sin(k) * long;
  c.act({ gaze: { step: c.big, at: [lens[0] + hx * C - hz * S, Math.max(-43.4, lens[1] - TILT * Math.hypot(dx, dz)), lens[2] + hz * C + hx * S], half: [w.half, 1.6, 3], pull: 1, wider: 2, back: 0, stands: lens } });
}
/** The first of those who run, or of those it has, if nobody runs. */
const leads = (c: C) => host(c).s.players.filter(alive).sort((a, b) => Number(rides(a)) - Number(rides(b)) || along(b.position[0], b.position[2]).s - along(a.position[0], a.position[2]).s)[0];
/**
 * What it is about, from second to second. Whoever runs from it has it in the picture: he comes towards the lens with
 * the dam and then the wave behind him, and his keys mean what they meant. Whoever swims looks over the water, at the wave that rolls on ahead of him with everything it took, and then at the planks.
 */
function look(c: C, first: number, at: number) {
  const { s } = host(c), riders = s.players.filter(rides);
  // For a moment after it has him the lens stays before him: he goes under in full view, and it turns round while he is under.
  if (c.big === 'run' || since(c, 'wave/took') < 0.7) {
    // The gap with the river standing in it, higher than the wall was, and then what comes out of it, all the way until it has him. Whoever only stood there is seen going under.
    before(c, leads(c), at);
    return;
  }
  const u = riders.length ? riders.reduce((n, p) => n + along(p.position[0], p.position[2]).s, 0) / riders.length : first, near = u > 150, to = down(Math.min(CROSSING, Math.max(u + 13, Math.min(at, u + 18))));
  c.act({ gaze: { step: c.big, at: near ? across(LANDS + 3, DECK + 0.6) : [to.x, -41.6, to.z], half: near ? [5, 1.7, 3] : [4.5, 2.2, 4.5], ...SWIMS } });
}
/** Where the arrow points while it lasts. */
export function pointer(c: C): Vec3 | null {
  if (c.big === '') {
    // From the wagon round along the east bank, not through them.
    const first = host(c).s.players.filter(alive).sort((a, b) => a.position[2] - b.position[2])[0], p = first?.position;
    // No bus gets up there. Whoever still sits in it is shown where to get out: beside it, towards the dam.
    const ride = first && first.vehicle !== null && host(c).s.vehicles.find((v) => v.id === first.vehicle);
    if (ride) return [ride.position[0], ride.position[1], ride.position[2] - 4];
    if (!p) return PIN;
    const { s } = along(p[0], p[2]);
    // Whoever stands in the bed goes up it, close under the east bank. The bank is a wall there: an arrow that pointed over it left people standing below it for minutes.
    if (s > 34 && p[1] < -42.2) return past(c, p, inBed(s - 14, down(s - 14).half - 2, p[1]));
    return s > 34 ? past(c, p, p[2] > 76 ? [480.5, -41.5, Math.min(84, p[2] - 8)] : [478.5, -41.5, 62]) : PIN;
  }
  if (c.big === 'pin') return PIN;
  if (c.big === 'over' || c.big === 'lookback') return null;
  if (c.big === 'bridge') {
    // First onto the length that floats. When it has come round to the ramp, over that.
    const { course: k } = host(c).world, i = k!.piece('adrift'), pose = k!.poseAt(i, host(c).s.time);
    return k!.age(i, host(c).s.time) < CLOSES ? toWorld(pose, [0.4, 0.1, 0]) : across(BANK + 3, -42, 0.5);
  }
  const p = host(c).s.players.find(alive)?.position ?? areas.foot.center, { s } = along(p[0], p[2]);
  return inBed(Math.min(CROSSING, s + 26), 0);
}
