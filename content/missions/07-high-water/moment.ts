import type { Action, Big, MissionContext } from '../../../src/sim/mission.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { across, along, areas, BANK, CROSSING, DECK, down, inBed, onPool, PIN, WAGON, wedges } from './places.ts';
import { toWorld } from '../../../src/shared/course.ts';
import { GONE, CLOSES, LANDS, MAST, WIDTH } from './course.ts';
import { calm, front, out, pull, unstack } from './dam.ts';
import { hurry, MEN } from './bed.ts';
import { floats } from './life.ts';
import { pose, poses } from '../../../src/sim/roles.ts';

// The big moment. docs/SETPIECES.md says what it is for, PLAN.md where it sits in the evening.
//
// Somebody goes down into the mud and pulls the pin that holds the middle. The army that came to save its dam looks up past
// him, and turns. Everybody runs, and it does not matter any more on which side they were. The river has them all in the
// end, takes them the whole length of the bed, under two footbridges, and throws them onto the timber bridge the army built,
// which breaks under them length by length. A ranger they may have met has somebody by the collar. Then it is quiet.
type C = MissionContext;
const cue = (signal: string): Action => ({ signal });
const RUNS = poses.indexOf('flee'), LOOKS = poses.indexOf('spectate');
const alive = (p: PlayerState) => p.health > 0;
const rides = (p: PlayerState) => p.stunt?.kind === 'swept';

/** The dam, and the few metres of mud in front of it where he stands between the river and the three hundred. */
const FACE: Vec3 = [464.2, -42.6, 45.1], FOOT: Vec3 = [7.5, 1.6, 6];
/** In front of the pin, side by side. The first one has it under his hands. */
const FEET: Vec3[] = [[464.2, -43.8, 47.6], [462.4, -43.8, 47.8], [466, -43.8, 47.8], [464.4, -43.8, 49.4]];
const OFF: Vec3[] = [0, 1.4, -1.4, 0.4].map((off, i) => inBed(6 + (i === 3 ? 1.6 : 0), off));
const PLANKS = [0, 1.2, -1, 0.4].map((x, i) => ({ on: 'adrift', at: [x, 0.1, i === 3 ? -0.8 : 0.3] as Vec3 }));
const ASHORE: Vec3[] = [across(BANK + 3, -42, 0), across(BANK + 3.2, -42, 1.6), across(BANK + 3.2, -42, -1.6), across(BANK + 4.4, -42, 0.4)];

/** On the bridge, whichever length of it. */
const onBridge = (p: PlayerState) => { const { u, v } = onPool(p.position); return alive(p) && !rides(p) && Math.abs(v) < WIDTH + 2.4 && u > -7 && u < BANK + 0.4 && p.position[1] > DECK - 1; };
/** On the grass behind the wall, on his own feet. */
export const onBank = (p: PlayerState) => { const { u } = onPool(p.position); return alive(p) && !p.stunt && u > BANK + 0.35 && u < BANK + 14 && p.position[1] > -42.6; };
export const pulled = (c: C) => c.used('pin') && !c.prop('pin')?.active;

/** The first one has landed, and the others with him, or two and a half seconds later. */
function landed(c: C) {
  const up = host(c).s.players.filter(alive), there = up.filter(onBridge);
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
      id: 'swept', after: 2.2, atMost: 20, when: (c) => host(c).s.players.some(rides), matters: { at: inBed(60, 0, -41.8), half: [5, 2, 5], pull: 0.95, wider: 12, back: 0.8 }, lost: 400, men: 'flee',
      actions: [cue('wave/takes')],
    },
    {
      id: 'bridge', after: 2, atMost: 26, when: landed, matters: { at: across(BANK - 3, DECK + 0.2), half: [4.5, 1.3, 2], pull: 0.7, wider: 8, back: 0.6 }, stand: PLANKS, late: PLANKS, lost: 34, men: 'flee',
      actions: [cue('bridge/breaks'), ...(['landing', 'middle', 'adrift', 'ramp'].map((piece) => ({ piece, do: 'start' as const })))],
    },
    {
      id: 'lookback', after: 5, atMost: 17, when: (c) => host(c).s.players.filter(alive).every(onBank), matters: { at: across(0, -40.4, -5), half: [8, 2.9, 6], pull: 0.95, back: -0.2 }, stand: ASHORE, lost: 9, lasts: 8,
      actions: [cue('moment/lookback')],
    },
  ],
};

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
  const ranger = c.person('ranger'), safe = across(BANK + 2.4, -42, 3);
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
/** How many stay with them when the others run from the wall. For one or two it is a walk past men with something else on their minds. Three and four have
 * hands free while somebody saws: with one more for each of them the men with the hammers were all who stayed, and everybody who was after them had turned round. */
export const staying = (act: string, players: number) => (players > 2 && act !== 'water' ? 4 * players : (act === 'water' ? 2 : 1) + players);
/** Everything in it that is not a step. */
export function moment(c: C) {
  const g = host(c), { s } = g, m = c.counters, step = c.big;
  if (c.id === 'water' && mark(c, 'water')) {
    // Whoever built it knows what it does next, and does not stay on top of it.
    const a = s.army, v = a.view;
    for (let i = MEN; i < v.count; i++) if (a.hp[i] > 0 && !v.engine[i] && v.z[i] < 66 && v.x[i] > 420 && v.x[i] < 512) pose(g, i, 'flee');
    c.act(cue('crew/runs'));
    // Somebody begins here, without the acts before it.
    wedges.forEach((_, k) => { if (!out(c, k)) pull(c, 'wedge' + k); });
    if (m['bed/turned'] === undefined) hurry(c, 24);
  }
  // The wall groans, and whoever has eyes looks for the way out. A few stay with him, one more for each player: the drum and the
  // last pin are walks past men with something else on their minds, not another battle.
  if ((c.id === 'drum' || (c.id === 'dam' && c.elapsed > 4) || (c.id === 'water' && !step)) && c.tick % 45 === 0) {
    const a = s.army, v = a.view, near = (i: number) => Math.min(...s.players.map((p) => Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]))), up: number[] = [];
    for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.pose[i] && !v.engine[i] && near(i) < 70 && (i >= MEN || c.id === 'water')) up.push(i);
    // Those far off run too. They were counted as if they were after somebody, and whoever was sent for against three or four found no room and never came.
    if (c.id !== 'water' && s.players.length > 2) for (let i = MEN; i < v.count; i++) if (a.hp[i] > 0 && !v.pose[i] && !v.engine[i] && near(i) >= 70) pose(g, i, 'flee');
    // At the dam those with the hammers stay before all others.
    const first = (i: number) => near(i) - (a.groups[a.group[i]] === 'crew' ? 99 : 0);
    up.sort((i, j) => first(i) - first(j));
    // The posts on the banks stand where they were put. Nobody walks past them, and they shoot only at whoever is heard.
    const stays = (group: string) => group === 'crew' || group === 'nestEast' || (group === 'nest' && c.id === 'dam');
    for (const i of up.slice(staying(c.id, s.players.length))) if (!stays(a.groups[a.group[i]])) pose(g, i, 'flee');
  }
  letRampGo(c);
  if (!step || step === 'over') return;
  if (c.tick % 30 === 7) unstack(c);
  // It hurts, and it does not kill. Nobody lies on the ground during the one thing everybody has to see.
  for (const p of s.players) if (alive(p)) p.health = Math.max(p.health, floats(c, p.id));
  // Two jets as thick as a man on both sides of him. Whoever was at his throat goes back to the others.
  if ((step === 'pin' || step === 'gives') && c.tick % 10 === 0) {
    const a = s.army, v = a.view;
    for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.engine[i] && !v.pose[i] && v.y[i] < -41 && v.z[i] < 84 && v.z[i] > 30 && Math.abs(v.x[i] - PIN[0]) < 30) pose(g, i, 'flee');
  }
  if (step === 'gives') {
    const t = since(c, 'gives');
    mark(c, 'gives');
    if (mark(c, 'dam/goes')) for (const a of [cue('dam/burst'), cue('wave/birds'), { director: false }] as Action[]) c.act(a);
    if (t > 1.9 && mark(c, 'bed/rout')) c.act(cue('bed/turns'));
    if (t > 4.1 && mark(c, 'dam/breaks')) c.act(cue('dam/breaks'));
    return;
  }
  if (since(c, 'dam/breaks') < 0) return;
  // Everybody hears it. Those on the banks and on the footbridges want to be higher up, and nobody has an eye for a swimmer.
  if (c.tick % 15 === 0 && step !== 'lookback') {
    const a = s.army, v = a.view;
    for (let i = MEN; i < v.count; i++) if (a.hp[i] > 0 && !v.engine[i] && !a.boss[i] && v.pose[i] !== RUNS && v.pose[i] !== LOOKS && v.z[i] > 30 && v.z[i] < 250 && along(v.x[i], v.z[i]).off < 45) pose(g, i, 'flee');
    // A patrol that got out of its way would go on with its round now, along a river that takes three hundred men, and all of
    // them towards the same point.
    for (const q of s.acts.squads) if (!q.awake && q.going === 'walk' && v.z[q.first] > 30 && v.z[q.first] < 250 && along(v.x[q.first], v.z[q.first]).off < 90) { q.going = undefined; q.way = []; }
  }
  // ---- It takes whoever it reaches, on the bank as well as in the bed
  const at = front(c), lead = 5.5;
  if (step === 'run' || step === 'swept') s.players.forEach((p) => {
    if (!alive(p) || p.stunt || m['took/' + p.id] !== undefined && since(c, 'took/' + p.id) < 1.2) return;
    const here = along(p.position[0], p.position[2]).s;
    if (here > at + lead || onBridge(p)) return;
    m['took/' + p.id] = c.tick;
    mark(c, 'wave/took');
    // It is told now and happens twelve ticks later. He does not stand still for that.
    c.act({ sweep: 'wave', near: p.position.map((v, n) => v + (n === 1 ? 0 : p.velocity[n] * 0.4)) as Vec3, radius: 3.4 });
  });
  // The standard comes down in front of the first of them.
  const first = Math.max(...s.players.filter(alive).map((p) => along(p.position[0], p.position[2]).s), 0);
  if ((first > 30 || at > 38) && mark(c, 'mast/falls')) { c.act({ piece: 'mast', do: 'start' }); c.act(cue('mast/falls')); }
  if (at > CROSSING - 5 && mark(c, 'bridge/west')) { c.act({ piece: 'west', do: 'start' }); c.act(cue('bridge/struck')); }
  if (step === 'run' || step === 'swept') look(c, first);
  if (step === 'lookback') calm(c);
  if (step === 'bridge') s.players.forEach((p) => {
    // Off it, and in the river: against the bank with him.
    const key = 'wet/' + p.id, { u } = onPool(p.position);
    if (!alive(p) || p.stunt || u > BANK || p.position[1] > -42.9) { delete m[key]; return; }
    m[key] ??= c.tick;
    if (since(c, key) > 0.7) { delete m[key]; c.act({ sweep: 'ashore', near: [...p.position], radius: 1.2 }); }
  });
}
/**
 * What it is about, from second to second. Whoever stands still looks at the dam that comes down on him. Whoever runs is in
 * the middle of an army that runs, and then under its standard. Whoever swims sees what comes next: round the bend, under
 * the footbridge, through the narrows, and then the planks.
 */
function look(c: C, first: number) {
  const { s } = host(c), riders = s.players.filter(rides), view = { pull: 0.95, wider: 12, back: 0.8 };
  if (c.big === 'run') {
    // The gap with the river standing in it, higher than the wall was. Whoever has already got away from it looks where he runs.
    if (first < 5 || (first < 11 && since(c, 'dam/breaks') < 1.8)) c.act({ gaze: { step: 'run', at: [FACE[0], -42.1, FACE[2]], half: [7.5, 2.1, 6], ...view } });
    else if (first < WAGON - 26 || first > WAGON + 4) { const d = down(first + 9); c.act({ gaze: { step: 'run', at: [d.x, -41.9, d.z], half: [6, 2.2, 9.5], ...view } }); }
    else c.act({ gaze: { step: 'run', on: 'mast', at: [0, MAST - 3, 0], half: [1.6, 2.6, 0.7], ...view } });
    return;
  }
  const u = riders.length ? riders.reduce((n, p) => n + along(p.position[0], p.position[2]).s, 0) / riders.length : first, near = u > 150, to = down(Math.min(CROSSING, u + 13));
  c.act({ gaze: { step: 'swept', at: near ? across(LANDS + 3, DECK + 0.6) : [to.x, -41.6, to.z], half: near ? [5, 1.7, 3] : [4.5, 2.2, 4.5], ...view } });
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
    if (s > 34 && p[1] < -42.2) return inBed(s - 14, down(s - 14).half - 2, p[1]);
    return s > 34 ? (p[2] > 76 ? [480.5, -41.5, Math.min(84, p[2] - 8)] : [478.5, -41.5, 62]) : PIN;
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
