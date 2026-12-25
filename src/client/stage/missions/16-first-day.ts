import type { Vec3 } from '../../../shared/types.ts';
import type { FirstDay } from '../../../../content/missions/16-first-day/index.ts';
import { FRIENDS, HEAP, helpers, STEPS, here, stands } from '../../../../content/missions/16-first-day/friends.ts';
import { areas, bays, CLASS, CLIMBS, CREST, LADDERS, LAYS, towerWays } from '../../../../content/missions/16-first-day/places.ts';
import { LANDED } from '../../../../content/missions/16-first-day/breach.ts';
import { KEGS, MAIN, TOLD } from '../../../../content/missions/16-first-day/wall.ts';
import { crossingHorse } from '../crossing.ts';
import { boss } from '../lines.ts';
import type { Pose } from '../people.ts';
import { clamp, face, mix, shift, type Frame, type Score } from '../score.ts';
import { life } from './16-life.ts';

// It lives here and not beside its picture in host-lamps.ts: that file loads the burning tower, and no test can load the pictures of that.
/** 0 closed to 1 wide open. */
export function opening(f: Frame): number {
  if (!f.is('hill', 'king') && !(f.is('class') && !f.has('class/fluorescents'))) return 0;
  const born = f.is('hill') ? Math.min(1, Math.max(0, f.age('sky/opens') / 6)) : 1;
  const shut = f.has('sky/closes') ? Math.min(1, f.age('sky/closes') / 4.4) : f.has('sky/thread') ? Math.min(0.86, f.age('sky/thread') / 4) : 0;
  return born * (1 - shut);
}

const flicker = (t: number, k = 0) => 0.84 + 0.1 * Math.sin(t * 11 + k * 3) + 0.06 * Math.sin(t * 27 + k * 5);
/** The fire itself comes from the simulation. This is the light of it. `far/`: seen from the other end of the Quad. */
const blaze = (f: Frame, key: string, at: Vec3, light: number, radius: number) =>
  f.light('far/' + key, f.at(at, 0, 1), light * flicker(f.t, at[0]), radius, 0xff8a34);

/** Everybody earlier missions set free, at the wall and then behind the players. */
function friends(f: Frame, saved: FirstDay['homecoming']) {
  let step = 0;
  for (let i = 1; i < STEPS.length; i++) if (f.has('friends/' + i)) step = i;
  const gone = step ? f.age('friends/' + step) : 99, fighting = f.has('quad/lamps');
  // In the breach: off the wall with everybody, into the gap behind the players, and up on the heap.
  const heap = !step && f.has('breach/hand'), thrown = !step && !heap && f.has('wall/blown') ? f.age('wall/blown') : -1, busy = f.s.people?.some((p) => p.id.startsWith('breach/')) ? helpers(saved.freed).map((one) => one.id) : [];
  for (const [k, one] of FRIENDS.entries()) {
    if (!here(one, saved.freed) || busy.includes(one.id)) continue;
    if (thrown >= 0) { flung(f, k, one.role, 'friend/' + one.id, stands(one, 0), thrown); continue; }
    const to = stands(one, heap ? HEAP : step), from = step > 1 ? stands(one, step - 1) : step ? stands(one, HEAP) : to, far = Math.hypot(to[0] - from[0], to[2] - from[2]);
    const t = far ? clamp((gone - k * 0.35) / (far / 3.4)) : 1, at = mix(from, to, t), shot = f.recent('friend/' + one.id, 0.09), white = f.is('breach') && f.has('light/runs') && !f.has('wall/blown') ? f.s.objective?.target : undefined, east = face(at, areas.stockade.center) + Math.sin(k * 2.3) * 0.22;
    // The two on the walk beside him have seen it first: an arm out, and they shout.
    const points = !!white && (one.id === 'forward' || one.id === 'player1') && f.age('light/runs') > 0.25 + k * 0.06;
    // On the heap they are down behind its edge until the tower lies there. Whoever has a player right beside him stays down: he would stand before the lens. They shoot from the knee, and every few seconds one of them loads.
    const crouches = heap && t === 1 && (!f.has('breach/look') || f.s.players.some((p) => Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) < 2.6)), loads = crouches && !shot && (f.t + k * 2.7) % 8.1 < 2.1;
    const low = crouches || (f.recent('quad/rise', 14) && !f.recent('quad/rise', 4)), yaw = t < 1 ? face(from, to) : white ? face(at, white) : east;
    f.actor('friend/' + one.id, one.role, at, t < 1 ? 'run' : points ? 'point' : loads ? 'tend' : low ? 'hide' : !fighting && one.id === 'cook' ? 'work' : 'wait', yaw, { ground: true });
    if (points) continue;
    if (!fighting && one.id === 'cook') continue;
    const y = loads ? 0.5 : low && t === 1 ? 0.72 : 1.32;
    f.put('arm/' + one.id, one.bow ? 'bow' : k % 2 ? 'shotgun' : 'rifle', f.at(at, 0.12, y, -0.34, yaw), { yaw, ground: false, ...(loads && { pitch: 0.5 }) });
    if (shot && !one.bow) {
      f.put('flash/' + one.id, 'flash', f.at(at, 0.12, y + 0.03, -1.05, yaw), { size: 0.5, yaw });
      f.light('shot/' + one.id, f.at(at, 0.1, y, -1.2, yaw), 420, 6, 0xffc27a);
    }
  }
}

/** Ground of the yard behind the wall: flat in the middle, up again towards the terrace, down to the gate. */
const yard = (x: number, z: number) => (z > 46.6 ? -7 : x < -324.4 ? -6.4 + clamp((-324.4 - x) / 2) : x < -319 ? -6.4 : -6.4 - clamp((x + 319) / 2));
/** The blow has everybody who stood on the wall, not only him. They lie in the yard, get up, and stumble back to the others. */
function flung(f: Frame, k: number, role: string, key: string, from: Vec3, age: number) {
  // Those further back stay on their feet, and are behind the players by the time the crowd comes.
  if (from[0] < -323) return;
  const x = -322.6 - ((k * 1.7) % 4.4), z = k % 2 ? 39.9 + ((k * 0.9) % 1.5) : 45.2 + ((k * 0.7) % 1.1), to: Vec3 = [x, yard(x, z), z], air = clamp(age / 0.95), at = mix(from, to, air), back = f.age('breach/meet') - 0.4 - 0.25 * k, yaw = face(to, from) + 0.5 * Math.sin(k * 3);
  at[1] += 6.4 * air * (1 - air);
  if (back < 0) return void f.actor(key, role, at, air < 1 ? 'trip' : f.age('breach/silence') > 0.5 + 0.3 * k ? 'cough' : 'lie', yaw, { ground: air === 1, ...(air < 1 && { pitch: 0.9 * Math.sin(air * 3.14) }) });
  const gone = mix(to, [-338, -5.4, z], clamp(back / 4.2)); gone[1] = yard(gone[0], z);
  if (back < 4.2) f.actor(key, role, gone, 'run', Math.PI / 2, { ground: true });
}
const CLOTHES = ['student', 'neighbour', 'roommate', 'mechanic', 'student', 'cook', 'owner', 'neighbour', 'roommate', 'student', 'prisoner', 'neighbour', 'student', 'mechanic'];
/** One way with a sack, in seconds: up to the heap, down with it, back. */
const LANES = [40, 41.3, 42.6, 44.5], HAUL = [2.6, 1.1, 2.1] as const, ROUND = HAUL[0] + HAUL[1] + HAUL[2] + 0.5;
/** While they fight up there, the town holds the heap from behind: seven at the boards, four who bring sacks, three who pack them in. Nobody looks on. */
export function works(k: number, t: number): { at: Vec3; pose: Pose; yaw: number; sack?: boolean } {
  const east = -Math.PI / 2;
  // Their hands are 0.6 m in front of them, and there the boards begin.
  if (k < 7) return { at: [CREST.west - 0.66, -7.2, 38.7 + k * 1.3], pose: 'push', yaw: east + 0.08 * Math.sin(k * 3) };
  if (k > 10) return { at: [CREST.west - 1.05, -7.2, 39.35 + (k - 11) * 2.6], pose: 'tend', yaw: east + 0.3 * Math.sin(k * 5) };
  // Each has a lane of his own, between what is left of the gate, and as far as the step in the yard.
  const u = (t + (k - 7) * (ROUND / 4)) % ROUND, z = LANES[k - 7], far: Vec3 = [CREST.west - 7.1, -6.4, z], near: Vec3 = [CREST.west - 1.9, -7.2, z];
  if (u < HAUL[0]) return { at: mix(far, near, u / HAUL[0]), pose: 'carry', yaw: east, sack: true };
  if (u < HAUL[0] + HAUL[1]) return { at: near, pose: 'tend', yaw: east };
  const back = clamp((u - HAUL[0] - HAUL[1]) / HAUL[2]);
  return { at: mix(near, far, back), pose: back < 1 ? 'run' : 'tend', yaw: back < 1 ? -east : east };
}
/** A town that comes running. They were behind the houses all night, and now they are behind you, and then beside you. */
function ours(f: Frame) {
  if (!f.is('breach') || !f.has('breach/meet')) return;
  const all = f.s.players.filter((p) => p.health > 0), came = f.age('breach/meet'), up = f.age('breach/hold');
  if (!all.length) return;
  const mean = all.reduce((n, p) => n + p.position[0], 0) / all.length, pressing = f.has('crush/comes');
  for (const [k, role] of CLOTHES.entries()) {
    const lane = (k % 7) - 3, row = Math.floor(k / 7), sway = 0.14 * Math.sin(f.t * 1.6 + k * 2.1);
    let at: Vec3, pose: Pose = pressing ? 'carry' : 'run', yaw = -Math.PI / 2 + 0.2 * Math.sin(k * 3);
    if (up >= 0) {
      const job = f.has('breach/look') ? undefined : works(k, f.t);
      // Once the tower lies there they stand up and look, like everybody.
      at = job?.at ?? [CREST.west - 1.2 - row * 1.1, -7.2, 38.8 + (k % 7) * 1.25];
      pose = job?.pose ?? 'wait';
      yaw = job?.yaw ?? yaw;
      if (job?.sack) f.put('heap/sack' + k, 'flourSack', f.at(at, 0.02, 0.98, -0.38, yaw), { yaw });
    } else {
      const x = Math.min(mean - 1 - row * 1.05, -347 + came * 6.2 - (k % 3) * 0.7), z = 42.8 + lane * 1.05 + 0.3 * Math.sin(k * 4.7) + sway;
      at = [x, -5.4, z];
      if (all.some((p) => Math.hypot(p.position[0] - x, p.position[2] - z) < 0.7)) at[0] -= 0.7;
      // The lens hangs behind him, wherever he looks, a little to the right. Nobody stands in between. Where they hang beside each other nobody can step
      // aside without being in the way of the next one: there they go back, behind the lens.
      const hang = f.has('breach/hand'), free = hang ? 1.6 : 1.2;
      for (const p of all) {
        const bx = Math.sin(p.yaw), bz = Math.cos(p.yaw), dx = at[0] - p.position[0] - 0.25 * bz, dz = at[2] - p.position[2] + 0.25 * bx, along = dx * bx + dz * bz, side = dx * bz - dz * bx;
        if (along < 0 || along > 5 || Math.abs(side) >= free) continue;
        const out = (side < 0 ? -free : free) - side;
        if (hang) { at[0] += 5 * bx; at[2] += 5 * bz; } else { at[0] += out * bz; at[2] -= out * bx; }
      }
    }
    f.actor('ours/' + k, role, at, pose, yaw, { ground: true });
  }
  // What they have brought so far. It lies at the foot of the heap, more of it every few seconds.
  if (up >= 0) for (let k = 0; k < Math.min(9, 2 + Math.floor(up / 5)); k++) f.put('heap/laid' + k, 'flourSack', [CREST.west - 0.34 - (k % 2) * 0.1, -7.2 + Math.floor(k / 6) * 0.2, 38.9 + (k % 6) * 1.7 + Math.floor(k / 6) * 0.8], { yaw: 1.57 + 0.3 * Math.sin(k * 5), ground: k < 6 });
}
/** Where the work lamps hang: on Derrick's north wall and on Evans, across the yard. */
const WORK: Vec3[] = [[-329.2, 1.6, 39.02], [-324.5, 1.6, 53.52]];
/** Cold light for a moment that would otherwise be nothing but fire: the white one they carry, our own lamps, and a grey morning behind the dust. */
function breach(f: Frame) {
  if (!f.is('breach')) return;
  const lies = f.age('light/falls'), out = f.has('light/runs') && !f.has('wall/blown'), at = f.s.objective?.target;
  if (out && at) {
    const down = lies >= 0 && lies < 1.1;
    f.put('far/white', 'flash', f.at(at, 0.3, down ? 0.25 : 2.05), { size: 0.85 + 0.14 * Math.sin(f.t * 31), yaw: f.t * 3 });
    f.light('far/whiteLight', f.at(at, 0.3, down ? 0.5 : 2.4), 3400 * flicker(f.t), 26, 0xe4eeff);
  }
  const blown = f.age('wall/blown'), begun = f.age('wall/goes') - TOLD;
  if (begun >= 0 && blown < 14) blast(f, begun, blown);
  if (blown < 0) return;
  // Two work lamps, high up on the houses left and right of the yard, both on the crest and on nothing else: over the heads of whoever is in the yard, on the
  // backs of whoever stands on the heap, and in the faces of those who come up. The fire is to the south, so each side has its own colour, and the walls stay dark.
  for (const [i, at] of WORK.entries()) {
    const aim: Vec3 = [CREST.at[0] - 0.7, CREST.top + 0.6, 42.2], to = aim.map((v, k) => v - at[k]) as Vec3, far = Math.hypot(...to), dir = to.map((v) => v / far) as Vec3;
    f.put('far/workHead' + i, 'workLampHead', at, { yaw: face(at, aim) });
    f.put('far/work' + i, 'light', shift(mix(at, aim, 0.3 / far), 0, 0.12), { cd: 3300, radius: 40, color: 0xd6e4ff, dir, angle: 0.47 });
  }
  // And the one by Derrick's door, on the back of whoever is in the yard.
  const door: Vec3 = [-331.5, -1.6, 48], down: Vec3 = [-325, -5.4, 42.8], far = Math.hypot(...down.map((v, k) => v - door[k]));
  f.put('far/door', 'light', door, { cd: 1100, radius: 22, color: 0xd6e4ff, dir: down.map((v, k) => (v - door[k]) / far) as Vec3, angle: 0.5 });
  // What burns on at both ends of the heap and out in the field. It is the only warm light there is, and it comes from things one sees.
  for (const [i, [at, size]] of FIRES.entries()) if (blown > 0.4 + i * 0.3) f.put('heap/fire' + i, 'blaze', at, { size: size * clamp((blown - 0.4) / 2) + 0.2 });
}
/** Where it burns on afterwards. Never where somebody has to stand: the simulation knows nothing of these. */
const FIRES: [Vec3, number][] = [[[-311.2, -6.6, 48.6], 1.1], [[-308.4, -7.3, 35.6], 1.5], [[-305.6, -7.5, 47.2], 1.3]];
interface Bit { model: 'wallStake' | 'wallStakeHalf' | 'gateBoard' | 'gateSplinter'; from: Vec3; v: Vec3; at: number; turn: Vec3; yaw: number }
/** Whole stakes, boards of the leaves and splinters. A few with every crack, nearly all of them when it goes. */
const BITS: Bit[] = Array.from({ length: 46 }, (_, k): Bit => {
  const a = Math.sin(k * 12.9898) * 43758.5453, r = (n: number) => { const x = Math.sin(a + n * 78.233) * 9973.13; return x - Math.floor(x); }, early = k >= 32, model = early ? (k % 3 ? 'gateSplinter' : 'gateBoard') : k < 7 ? 'wallStake' : k < 13 ? 'wallStakeHalf' : k < 25 ? 'gateBoard' : 'gateSplinter';
  const heavy = model === 'wallStake' ? 0.62 : model === 'wallStakeHalf' ? 0.8 : 1, z = 38.6 + r(1) * 9.6;
  return { model, from: [-317.6 - 0.02 * (z - 42), -6.6 + r(2) * 3.1, z], v: early ? [-2.4 - 3.4 * r(3), 1.6 + 2.6 * r(4), (r(5) - 0.5) * 3] : [-(4.5 + 8.5 * r(3)) * heavy, (3.6 + 5.6 * r(4)) * heavy, ((z - 43) * 0.28 + (r(5) - 0.5) * 4.6) * heavy], at: early ? KEGS[k % KEGS.length] + 0.03 : MAIN + 0.02 + 0.1 * r(6), turn: [Math.round((r(7) - 0.5) * 5) * Math.PI, 0, Math.round((r(8) - 0.5) * 3) * Math.PI], yaw: r(9) * 6.28 };
});
/** The wall breaks: one keg after the other behind the logs, light through every gap, then all of it, with the fire behind it and not before it. */
function blast(f: Frame, t: number, blown: number) {
  for (const [k, b] of BITS.entries()) {
    const age = t - b.at; if (age < 0) continue;
    // Down to where the ground is under it. What would come down on the terrace beside him stays below its edge.
    const land = (u: number): Vec3 => [b.from[0] + b.v[0] * u, b.from[1] + b.v[1] * u - 4.905 * u * u, Math.max(37.4, Math.min(52, b.from[2] + b.v[2] * u))];
    let end = 0.1; while (end < 2.6) { const [x, y, z] = land(end); if (y <= yard(x, z) + 0.1) break; end += 0.02; }
    const u = Math.min(age, end), [x, y, z] = land(u), left = 1 - u / end, slid = clamp((age - end) * 3), thick = b.model === 'wallStake' || b.model === 'wallStakeHalf' ? 0.13 : 0.03, floor = yard(x, z) + thick;
    f.put('fly/' + k, b.model, [x + b.v[0] * 0.07 * slid * (2 - slid), age >= end ? floor + 0.1 * Math.max(0, Math.sin(Math.min(1, (age - end) * 4) * Math.PI)) : Math.max(floor, y), z], { yaw: b.yaw + 0.6 * u, pitch: b.turn[0] * left, roll: b.turn[2] * left });
  }
  // Behind the logs: it comes through the gaps between them, and lights nobody's face but his.
  let glow = 0; for (const [k, at] of KEGS.entries()) glow += (t >= at ? 1 : 0) * (0.5 + 0.12 * k) * Math.exp(-(t - at) * 5);
  if (t < MAIN + 0.1) f.light('far/kegs', [-315.4, -6, 42.6 + Math.sin(Math.floor(t * 6))], 2600 * Math.min(1.4, glow), 24, 0xffa050);
  if (blown >= 0 && blown < 6) f.light('far/blown', [-313.8, -4.6 + Math.min(1.4, blown * 2), 42.8], 5200 * Math.exp(-blown * 5) + 900 * Math.exp(-blown * 0.7) * flicker(f.t), 34, 0xff9a48);
}

function wall(f: Frame) {
  const lit = f.has('quad/lamps');
  // Our own fire, a pot on it, and light on faces. The only warm thing on this side.
  f.put('soup', 'mess', f.at('soup', 0.9, 0, 0.4), { ground: true });
  f.put('soupFire', 'flame', f.at('soup', 0.9, 0.12, 0.4), { size: 1.1 * flicker(f.t) });
  f.light('soupLight', f.at('soup', 0.7, 1.1, 0.2), 150 * flicker(f.t, 2), 9, 0xff9a48);
  f.lamp('stepLamp', [-339.4, -3.7, 41], true, 60);
  // Somebody beside him puts a coat over it as soon as the white one is seen.
  if (!f.has('wall/goes')) f.lamp('gateLamp', [-319.1, -4.3, 52.6], !f.is('breach') || !f.has('light/runs'), 45);
  f.put('basket', 'watchBasket', f.at('basket', 0, 0), { ground: true });
  if (lit) blaze(f, 'basket', f.at('basket', 0, 0.9), 130, 11);
  else f.light('match', f.at('basket', 0, 1.3), 70, 3, 0xffc27a);
  f.put('rack', 'rockets', f.at('rack', 0, -0.9), { yaw: -1.57, size: 1.15, ground: true });
  if (f.active('rack')) f.light('rackLight', f.at('rack', 0, 0.7), 90, 4, 0xffb25c);
  if (f.recent('rack/lit', 4.4)) {
    f.put('rackFlash', 'flash', f.at('rack', 0.7, 1.1), { size: 0.9 + 0.5 * Math.sin(f.t * 40), yaw: -1.57 });
    f.light('rackBurn', f.at('rack', 0.8, 1.2), 1700 * (0.6 + 0.4 * Math.sin(f.t * 47)), 22, 0xffd6a0);
  }
  // Five of them along the foot of the wall, and one goes off after the other.
  for (const [i, z] of [41.2, 43, 44.6, 46.2, 42.1].entries()) if (!f.has('wall/goes') || f.age('wall/goes') - TOLD < KEGS[i]) f.put('keg' + i, 'powderKeg', [-316 + 0.02 * (z - 42), -7.4 + (i === 4 ? 0.6 : 0), z], { yaw: i * 1.4, ground: i !== 4 });
}

/** Lies on the ground until it is raised, leans, and goes over backwards with everybody on it when it is pushed. */
function ladders(f: Frame) {
  for (let k = 0; k < LADDERS; k++) {
    const { run, top } = CLIMBS[k], foot = run.at(-1)!, up = f.age(`ladder/${k}/up`), down = f.age(`ladder/${k}/falls`);
    if (up < 0) continue;
    const falls = down >= 0 && down < up, far = Math.hypot(top[0] - foot[0], top[2] - foot[2]), high = top[1] - foot[1], lean = Math.atan2(far, high);
    if (falls && down > 14) continue;
    const u = clamp(up / 1.7), v = falls ? clamp(down / 1.25) : 0;
    // Minus is towards the wall.
    const pitch = falls ? -lean + (1.52 + lean) * v * v : 1.5 - (1.5 + lean) * u * u * (3 - 2 * u);
    f.put('siegeLadder' + k, 'ladder', foot, { yaw: face(foot, top), pitch, height: Math.hypot(far, high) + 0.35, ground: true });
  }
}

function towers(f: Frame) {
  const a = f.s.soldiers, found: Vec3[] = [];
  // While the white light runs the fire has sunk into the wood for a moment, and in the breach it never outshines the rest.
  const only = f.is('breach') ? (f.has('light/runs') && !f.has('wall/blown') ? 0.16 : 0.4) : 1;
  for (let i = 0; i < a.count; i++) if (a.engine?.[i] === 4) found.push([a.x[i], a.y[i], a.z[i]]);
  // From the breach on there is only the second one among the soldiers. The first is a piece of the course: with the light of the one hanging on the
  // wreck of the other, on the heap, the whole breach was orange.
  const late = f.is('breach', 'quad'), falls = f.age('breach/turns');
  if (late) {
    if (f.is('breach')) {
      const [x, y, z] = towerWays[0].at(-1)!, left = falls < 0 ? 1 : 1 - clamp(falls / LANDED);
      f.light('far/torch0', [x + 1.5, y + 10, z - 1], 1300 * (only / 0.4) * (0.15 + 0.85 * left) * flicker(f.t), 44, 0xff6f28);
    }
    const wreck = found.find((at) => at[1] > -30), down = f.has('wall/blown') || f.is('quad');
    if (wreck) f.light('far/torch1', down ? [wreck[0] + 11, wreck[1] + 2.4, wreck[2]] : f.at(wreck, 0, 9), (down ? 200 : 900 * only) * flicker(f.t, 1), down ? 14 : 20, 0xff6f28);
    return;
  }
  for (const k of [0, 1]) {
    const at = found[k], burnt = f.age('tower' + k + '/burns');
    if (!at) continue;
    if (burnt < 0) {
      f.light('far/tower' + k, f.at(at, 0, 9.4), 330 * flicker(f.t, k), 14, 0xff7a30);
      f.light('far/foot' + k, f.at(at, -3.4, 1.7), 200, 8, 0xff8a40);
      continue;
    }
    const grown = clamp(burnt / 2.6), down = f.has('tower' + k + '/falls'), low = down ? 0.35 : 1;
    // The torch that shows what stands behind it.
    f.light('far/torch' + k, f.at(at, 0, 8 * low + 1), 3600 * grown * (down ? 0.3 : 1) * flicker(f.t, k), 56, 0xff6f28);
  }
}

function stockade(f: Frame) {
  const age = f.age('stockade/falls'), open = age >= 0 || f.is('hill', 'king');
  for (const [i, { at: [x, y, z], long, yaw }] of bays.entries()) {
    const order = Math.abs(z - bays[4].at[2]) / 3.08, t = !open ? 0 : age < 0 ? 1 : clamp((age - 0.4 - order * 0.55) / 1.5), fall = t * t;
    for (const s of long > 2 ? [-0.62, 0.62] : [0]) f.put(`far/bay${i}${s}`, 'stockade', f.at([x, y, z], s * long, -fall * 0.9, 0, yaw), { yaw: yaw + 0.12 * Math.sin(i * 3) * fall, roll: 0, pitch: (i % 3 ? 1 : -1) * 1.46 * fall });
  }
  // The gate in the middle of it, seen from behind, and the bar that somebody lifts out of its hooks. It goes down with its bay.
  if (!f.is('king')) {
    const west = Math.PI / 2, foot = f.at('bar', 1.72, -0.88), fall = !open ? 0 : age < 0 ? 1 : clamp((age - 0.4) / 1.5) ** 2;
    f.put('gate', 'stockadeGate', f.at(foot, 0, -fall * 0.9), { yaw: west, pitch: 1.46 * fall });
    f.put('gateBar', 'doorBar', open ? f.at(foot, 0.3, 0.06, -0.9, west) : f.at(foot, 0, 0.98, -0.06, west), { yaw: open ? west + 0.35 : west, pitch: open ? 1.57 : 0 });
  }
  const at: Vec3 = [-138.4, -4.2, 8];
  // The last fire they have. It is the only thing at that end of the Quad.
  if (!f.is('king')) {
    // On a beam rammed into the ground behind the logs.
    f.put('far/mast', 'longBar', f.at(at, 0, -3.05), { roll: Math.PI / 2 });
    f.put('far/basket', 'watchBasket', f.at(at, 0, -1.5), { size: 1.6 });
    // From our wall one looks at the outside of their logs. With the light behind them there was a piece of fire in the sky, and nothing that carried it.
    blaze(f, 'signal', f.is('wall', 'breach') ? f.at(at, -9.4, 1.6) : at, open ? 200 : 1500, open ? 12 : 34);
  }
  if (f.is('quad') && !open) {
    for (const s of [-1, 1]) f.put('grip' + s, 'rope', f.at('engine', s * 1.2, 0.9, 1.4), { pitch: 1.2 });
    f.light('engineLight', f.at('engine', 0.6, 2.4), 260 * flicker(f.t), 9, 0xffa050);
  }
}

/** The way home. It stands over the roof, and everybody looks at it. */
function sky(f: Frame) {
  if (!f.has('sky/opens') && !f.is('king')) return;
  // host-lamps.ts draws it. This is what it does to the roof and to faces.
  const open = opening(f);
  f.light('far/skyLight', f.at('crack', 0, 14), 26000 * open, 80, 0xbfe6ff);
  f.light('far/skyRoof', f.at('crack', -3, 1.6), 4200 * open, 15, 0xc8ecff);
}

const WARD: [number, number, number, number][] = [[-23, 0.02, -5, 0.4], [-19.5, 0.02, -8.6, 1.9], [-15.5, 0.02, -9.6, -1.1], [-12, 0.02, -8.7, 1.8], [-8, 0.02, -10.6, -1.2], [-3, 0.02, -9.8, 1.7], [2, 0.02, -12, -1.3], [7, 0.02, -11.2, 1.8], [-3.6, 0.02, -2, 0.2], [-0.6, 0.02, 1, 2.8], [-20, 4.97, -5.2, 0.6], [-17, 4.97, -9.4, 1.9], [-12, 4.97, -8.9, 1.7], [-6, 4.97, -9.7, -1.4], [3, 4.97, -10.4, 1.7]];
/** A school with wounded men along the walls. Nobody looks up for long. */
function house(f: Frame) {
  for (const [i, [x, y, z, yaw]] of WARD.entries()) {
    f.actor('ward' + i, i % 4 === 3 ? 'neighbour' : 'prisoner', [x, y, z], i % 5 === 4 ? 'wrap' : i % 3 ? 'sit' : 'hide', yaw, { ground: true });
    if (i % 3 !== 1) f.put('bed' + i, 'sheet', [x + 0.5, y + 0.05, z], { pitch: 1.55, size: 0.6 });
    if (i % 3 === 0) f.lamp('wardLamp' + i, [x + 0.7, y + 0.02, z + 0.5], true, 260);
  }
  for (const [i, at] of ([[-22.8, 1.9, -12], [-20.9, 6.8, -8.3], [-22.4, 6.8, 3], [-24.5, 12.6, -7.9], [-4, 12.8, -10.6], [-14, 12.8, -12]] as Vec3[]).entries()) f.light('up' + i, at, 1300, 9, i > 2 ? 0xdcecff : 0xffcf96);
}
function king(f: Frame, saved: FirstDay['homecoming']) {
  house(f);
  const progress = f.s.objective?.progress ?? 0, i = boss(f.s, 'king'), a = f.s.soldiers, alive = i >= 0 && !f.has('king/dead');
  for (const s of [-1, 1]) for (let j = 0; j < 6; j++) f.put(`deck${s}${j}`, 'ridgeDeck', f.at('walk', s * (2.3 + j * 2), 6.125, 0, 0.133), { yaw: 0.133 });
  for (const m of ['rope', 'king'] as const) f.put('post/' + m, 'linePost', f.at(m, 0, -0.15, 0.6));
  if (alive) {
    const at: Vec3 = [a.x[i], a.y[i], a.z[i]];
    f.light('kingRim', f.at(at, 0.9, 1.8, 0.8), 900, 4, 0xbfe2ff);
  }
  // What he does not need any more: gloves, helmet, sword. They stay where he has put them.
  LAYS.forEach((at, k) => {
    if (f.age('king/lays/' + k) < 1.1) return;
    if (k === 0) for (const s of [-1, 1]) f.put('king/glove' + s, 'glove', f.at(at, 0.1 * s, 0.02, 0.05 * s), { yaw: 0.7 * s, ground: true });
    else f.put('king/laid' + k, k === 1 ? 'helmet' : 'laid', at, { yaw: 0.6 + k, ground: true });
  });
  if (!f.has('rope/out')) return;
  f.light('ropeGlow', f.at('rope', 0, 1.3, 0.6), 160, 3.4, 0xffca79);
  f.put('hold', 'heldLine', f.at('rope', 0, 0.006 * Math.sin(f.t * 9) - 0.1, 0.6));
  f.put('skyLine', 'line', f.at('king', 0, 1.15, 0.6), { yaw: 0.132 });
  // Those he has set free stand beside it, in two files, and take hold behind him one after the other. Where hardly anybody was freed, his men fill up.
  const theirs = FRIENDS.filter((one) => here(one, saved.freed)), pulls = progress > 0 && progress < 1, yaws = face(f.at('rope'), f.at('crack'));
  for (let k = 0; k < Math.max(3, theirs.length); k++) {
    const one = theirs[k], took = one ? f.age('rope/with/' + one.id) : pulls ? 9 : -1, t = took < 0 ? 0 : clamp(took / 0.7), side = k % 2 ? 1 : -1, back = -1.5 - k * 0.38;
    f.actor(one ? 'friend/' + one.id : 'hand' + k, one?.role ?? (k === 1 ? 'neighbour' : 'prisoner'), f.at('rope', back, 0.02, 0.45 - (back + 1.5) * 0.134 + side * (0.62 - 0.3 * t)), t === 1 && pulls ? 'pull' : 'wait', yaws, { ground: true });
  }
  if (f.recent('sky/arrows-rise', 4)) for (let j = 0; j < 12; j++) f.put('shaft' + j, 'arrow', f.at('king', j * 1.3 - 5, 12 * clamp((f.age('sky/arrows-rise') - 0.16 * j) / 2), 1.6 * Math.cos(j)), { roll: 0.15 * Math.sin(j) });
  const from = f.at('rope', 1.2), to = f.at('crack'), yaw = face(from, to), t = clamp(f.age('sky/litter') / 5);
  if (f.has('sky/litter') && t < 1) {
    const at = mix(from, to, t);
    f.put('litter', 'litter', f.at(at, 0, 0.95), { yaw });
    f.actor('patient', 'prisoner', f.at(at, 0.72, 1.1, 0, yaw), 'wait', yaw + 1.57, { roll: -1.57 });
    for (const s of [-1, 1]) f.actor('bearer' + s, 'prisoner', f.at(at, 0, 0, 1.3 * s, yaw), 'carry', yaw);
  }
  crossingHorse(f, from, to);
}

function lesson(f: Frame, saved: FirstDay['homecoming']) {
  const { yaw } = CLASS, freed = saved.freed ?? {}, age = f.age('class/bag-under-chair'), down = age < 0 ? 0 : clamp((age - 3.4) / 1.6);
  f.put('lesson', 'firstLesson', CLASS.board, { yaw });
  f.light('window', f.at(CLASS.free, 2.4, 2.4, 2.6), 1500, 9, 0xffe2b4);
  f.light('front', f.at(CLASS.own, -1.6, 2.7), 1300, 9, 0xf2f6ff);
  for (const [i, t] of [0.12, 0.38, 0.64, 0.9].entries()) f.light('hallway' + i, f.at('corridor', 31 * t, 2.5, -4.1 * t), 700, 8, 0xf4f7ff);
  f.actor('teacher', 'owner', CLASS.teacher, age > 9.5 ? 'wave' : 'read', yaw + Math.PI, { ground: true });
  if (age < 9) f.put('book', 'ledger', f.at(CLASS.teacher, 0.2, 1.16, 0.2), { pitch: -0.6, size: 0.7 });
  const cast: [keyof NonNullable<FirstDay['homecoming']['freed']>, string][] = [['court', 'neighbour'], ['river', 'student'], ['theatre', 'owner'], ['square', 'student'], ['binder', 'roommate'], ['kitchen', 'cook']];
  for (const [i, at] of CLASS.others.entries()) if (freed[cast[i][0]] !== false && !(i === 0 && f.s.players.length > 3)) f.actor('mate' + i, cast[i][1], at, i === 1 ? 'write' : 'sit', yaw, { ground: true });
  // The seat that is free. A bag is on it until somebody asks.
  const free = CLASS.free;
  f.put('bag', 'bag', f.at(free, 0.4 * Math.sin(down * Math.PI), 0.46 * (1 - down), -0.3 * down, yaw), { roll: 0.2 * down });
  if (age < 0) f.actor('late', 'student', f.at(areas.door.center, 1.6, 0, 0.4), 'wait', yaw, { ground: true });
  else {
    const t = clamp((age - 0.6) / 2.4), sit = clamp((age - 6.6) / 0.8), stand = f.at(free, -0.75, 0, -0.1, yaw), from = f.at(areas.door.center, 0.4);
    f.actor('stranger', 'student', sit ? mix(stand, free, sit) : mix(from, stand, t), sit === 1 ? 'sit' : t < 1 ? 'walk' : 'wait', t < 1 ? face(from, stand) : yaw, { ground: true });
  }
  // People on their way to other rooms.
  if (age < 0) for (let i = 0; i < 6; i++) {
    const t = (f.t / 17 + i * 0.171) % 1, a = f.at('corridor', 5 - i, 0, i % 2 ? 0.55 : -0.5), b = f.at('corridor', 31, 0, (i % 2 ? 0.55 : -0.5) - 3.4), back = i % 2 === 1, at = mix(back ? b : a, back ? a : b, t);
    f.actor('walker' + i, ['student', 'roommate', 'neighbour', 'student', 'mechanic', 'roommate'][i], at, 'walk', back ? face(b, a) : face(a, b), { ground: true });
    if (i % 2) f.put('books' + i, 'ledger', f.at(at, 0.2, 1.05, -0.2), { pitch: -0.9, size: 0.7 });
  }
}
/** What the film between the hill and the corridor needs: swords in wet grass, where men were. */
function swords(f: Frame) {
  if (!f.has('film/swords') || f.age('film/swords') > 22) return;
  for (let i = 0; i < 46; i++) f.put('far/sword' + i, 'laid', [-14 + (i % 9) * 3.1 + Math.sin(i * 5) * 1.1, -0.62, 11.5 + Math.floor(i / 9) * 1.7 + Math.cos(i * 3) * 0.6], { yaw: i * 2.4, ground: true });
}

export const firstDay: Score = (f) => {
  const saved = (f.m as FirstDay).homecoming ?? {};
  life(f);
  if (f.is('wall', 'breach', 'quad')) {
    friends(f, saved);
    ours(f);
    breach(f);
    towers(f);
    ladders(f);
    stockade(f);
    if (f.s.players.some((p) => p.position[0] < -230)) wall(f);
  } else if (f.is('hill')) stockade(f);
  if (f.is('hill', 'king') || (f.is('class') && !f.has('class/fluorescents'))) sky(f);
  if (f.is('king')) king(f, saved);
  if (f.is('class', 'complete')) {
    swords(f);
    lesson(f, saved);
  }
};
