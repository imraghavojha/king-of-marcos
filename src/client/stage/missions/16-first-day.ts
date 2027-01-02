import type { Vec3 } from '../../../shared/types.ts';
import type { FirstDay } from '../../../../content/missions/16-first-day/index.ts';
import { placed } from '../../core/uses.ts';
import { beckon, FRIENDS, HEAP, helpers, here, REFUGE, CORNERED, runs, stands, WAYS } from '../../../../content/missions/16-first-day/friends.ts';
import { areas, bays, BRIDGES, CLASS, CLIMBS, CREST, CROSSING, LADDERS, LANDINGS, LAYS, ROOF_SEAT, SHAFT_YAW, towerWays } from '../../../../content/missions/16-first-day/places.ts';
import { STRIKES, POT_FLIES, POTS, RUN } from '../../../../content/missions/16-first-day/breach.ts';
import { tilt, tips } from '../../../../content/missions/16-first-day/ladders.ts';
import { KEGS, MAIN, TOLD } from '../../../../content/missions/16-first-day/wall.ts';
import { gives, shoved } from '../shove.ts';
import { crossingHorse } from '../crossing.ts';
import { boss } from '../lines.ts';
import type { Pose } from '../people.ts';
import { clamp, face, mix, shift, type Frame, type Score } from '../score.ts';
import type { Decals } from '../../render/decals.ts';
import { life } from './16-life.ts';
import { schoolbag } from '../film/scenes/lesson.ts';
import { CORNER, crowdOf, floor, taken, pictured, slope } from './16-crowd.ts';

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
// The archer comes up to the stakes on the free side of the player.
// Keep the same starting place for her fall when the planks break.
function onWalk(f: Frame, one: (typeof FRIENDS)[number], age = 0): Vec3 {
  const at = stands(one, 0);
  if (one.id !== 'player1' || !f.has('light/runs')) return at;
  const step = clamp((f.age('light/runs') - age - 0.25) / 1.65);
  return mix(at, [-318.9, -4.3, 48.65], step * step * (3 - 2 * step));
}

function friends(f: Frame, saved: FirstDay['homecoming']) {
  let step = 0;
  for (let i = 1; i <= WAYS.length; i++) if (f.has('friends/' + i)) step = i;
  const ages = WAYS.map((_, i) => (f.has('friends/' + (i + 1)) ? f.age('friends/' + (i + 1)) : -1)), fighting = f.has('quad/lamps');
  // In the breach: off the wall with everybody, among the others in the yard, and up on the heap.
  const heap = !step && f.has('breach/hand'), thrown = !step && f.has('wall/blown') ? f.age('wall/blown') : -1, busy = helpers(saved.freed).filter((_, n) => f.s.people?.some((p) => p.id === 'breach/' + n)).map((one) => one.id), crowd = crowdOf(f);
  // Begun again in the middle of it: whoever belongs on the heap by now is up there. For one picture they all stood in the yard, and in the next one on the heap, up to 35 m away.
  if (!step && crowd.late === undefined) { crowd.late = Math.max(0, thrown); if (thrown > 1 && heap) for (const one of FRIENDS) crowd.up.add(one.id); else if (thrown > 1) for (const id of busy) crowd.up.add(id); }
  for (const [k, one] of FRIENDS.entries()) {
    if (!here(one, saved.freed)) continue;
    // These two now cross from their original marks as simulation actors.
    // Do not keep a second copy below while they are on the steps.
    if (busy.includes(one.id) && (one.id === 'binder' || one.id === 'swimmer')) {
      crowd.up.add(one.id);
      continue;
    }
    // Nobody goes from one place to the other before anybody's eyes: down here he stays until no player has him in his picture, and up there he comes over the far side.
    if (thrown >= 0 && !crowd.up.has(one.id)) { const at = below(f, k, one.role, 'friend/' + one.id, one, thrown, saved.freed?.court !== false); if (!(heap || busy.includes(one.id)) || (at && pictured(f, at))) continue; crowd.up.add(one.id); crowd.all.delete('friend/' + one.id); if (!busy.includes(one.id)) crowd.climbs.set(one.id, f.s.tick + 9 * k); continue; }
    if (busy.includes(one.id)) continue;
    if (heap && crowd.climbs.has(one.id)) {
      const since = (f.s.tick - crowd.climbs.get(one.id)!) / 30, to = stands(one, HEAP), foot: Vec3 = [-308.1, 0, to[2] < 40 ? 38.3 : Math.min(45.2, to[2])], edge: Vec3 = to[2] < 40 ? [to[0], 0, 38.3] : to, first = Math.hypot(edge[0] - foot[0], edge[2] - foot[2]), rest = Math.hypot(to[0] - edge[0], to[2] - edge[2]);
      if (since < 0) continue;
      // Round the corner of Derrick and along the far side of the heap first.
      let way = since * 4.2, from = CORNERED[0], on: Vec3 | undefined;
      for (const next of [...CORNERED.slice(1), foot]) { const long = Math.hypot(next[0] - from[0], next[2] - from[2]); if (way < long) { on = next; break; } way -= long; from = next; }
      if (on) { const at = mix(from, on, way / Math.hypot(on[0] - from[0], on[2] - from[2])); at[1] = -7.8; f.actor('friend/' + one.id, one.role, at, 'run', face(from, on), { ground: true }); continue; }
      if (way < first + rest) {
        const flat = way < first, at = flat ? mix(foot, edge, way / first) : mix(edge, to, (way - first) / rest);
        at[1] = flat ? slope(at[0]) + 0.15 : slope(edge[0]) + ((to[1] - slope(edge[0])) * (way - first)) / rest + 0.15;
        f.actor('friend/' + one.id, one.role, at, 'run', flat ? face(foot, edge) : face(edge, to), { ground: true });
        continue;
      }
      crowd.climbs.delete(one.id);
    }
    const { at, from, to } = step ? runs(one, ages, k * 0.35) : { at: heap ? stands(one, f.has('breach/turns') ? REFUGE : HEAP) : onWalk(f, one), from: undefined, to: undefined }, moves = !!from && !!to, shot = f.recent('friend/' + one.id, 0.09), white = f.is('breach') && f.has('light/runs') && !f.has('wall/blown') ? f.s.objective?.target : undefined, east = face(at, areas.stockade.center) + Math.sin(k * 2.3) * 0.22;
    // Turn to the foot of the stair and lower the weapon before waving.
    const call = f.is('breach') && !f.has('light/runs') ? beckon(one.id, saved.freed, f.elapsed) : 0;
    if (call) {
      const swing = face(at, [-323, -6.4, 46]) - east, yaw = east + Math.atan2(Math.sin(swing), Math.cos(swing)) * call;
      f.actor('friend/' + one.id, one.role, at, call > 0.8 ? 'wave' : 'wait', yaw, { ground: true });
      f.put('arm/' + one.id, one.bow ? 'bow' : 'shotgun', f.at(at, 0.12 + 0.23 * call, 1.32 - 0.54 * call, -0.34 + 0.3 * call, yaw), { yaw: yaw + Math.PI / 2, ground: false, pitch: one.bow ? 0 : Math.PI / 2 * (1 - call) });
      continue;
    }
    // The two on the walk beside him have seen it first: an arm out, and they shout.
    const age = f.age('light/runs');
    const joins = one.id === 'player1' && age > 0.25 && age < 1.9;
    const points = !!white && one.id === 'forward' && age > 0.45 && age < 2.8;
    // On the heap they are down behind its edge until the tower lies there. Whoever has a player right beside him stays down: he would stand before the lens. They shoot from the knee, and every few seconds one of them loads.
    const crouches = heap && !moves && (!f.has('breach/look') || f.s.players.some((p) => Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) < 2.6)), loads = crouches && !shot && (f.t + k * 2.7) % 8.1 < 2.1;
    const low = crouches || (f.recent('quad/rise', 14) && !f.recent('quad/rise', 4)), yaw = joins ? face(one.at, at) : moves ? face(from, to) : white ? face(at, white) : east;
    const ducks = heap && !moves ? fromTheTower(f, k, one) : undefined;
    if (ducks) {
      const { at, yaw, drops } = ducks, low = 1.32 + (0.08 - 1.32) * drops * drops;
      f.actor('friend/' + one.id, one.role, at, ducks.pose, yaw, { ground: true });
      // Whoever puts his arms over his head lets go of what he held: it falls beside him and stays there.
      f.put('arm/' + one.id, one.bow ? 'bow' : k % 2 ? 'shotgun' : 'rifle', f.at(at, 0.12 + 0.24 * drops, low, -0.34 + 0.3 * drops, yaw), { yaw: yaw + Math.PI / 2 + 0.5 * drops, ground: false, pitch: one.bow ? 0 : (Math.PI / 2) * (1 - drops) });
      continue;
    }
    const does = heap && !moves ? onTheHeap(f, saved, one, at) : undefined;
    if (does) { f.actor('friend/' + one.id, one.role, does.at ?? at, does.pose, does.yaw ?? east, { ground: true }); continue; }
    f.actor('friend/' + one.id, one.role, at, joins ? 'walk' : moves ? 'run' : points ? 'point' : loads ? 'tend' : low ? 'hide' : !fighting && one.id === 'cook' ? 'work' : 'wait', yaw, { ground: true });
    if (points) continue;
    if (!fighting && one.id === 'cook') continue;
    const y = loads ? 0.5 : low && !moves ? 0.72 : 1.32;
    // When the tower lies there they shrink back and hold their heads, with both hands. What they shot with lies beside them then, and does not hang in the air at their ears.
    const down = heap && !moves && f.has('breach/look') && !f.recent('friend/' + one.id, 1.5) ? clamp(f.age('breach/look') / 0.35) : 0;
    // These three are drawn lying on their side, with the barrel along x: it points where he aims, sights up, and flat again when it lies.
    f.put('arm/' + one.id, one.bow ? 'bow' : k % 2 ? 'shotgun' : 'rifle', f.at(at, 0.12 + 0.24 * down, down ? 0.72 + (0.08 - 0.72) * down : y, -0.34 + 0.3 * down, yaw), { yaw: yaw + Math.PI / 2 + 0.5 * down, ground: false, pitch: one.bow || loads ? 0 : (Math.PI / 2) * (1 - down), ...(loads && !down && { roll: 0.5 }) });
    if (shot && !one.bow) {
      f.put('flash/' + one.id, 'flash', f.at(at, 0.12, y + 0.03, -1.05, yaw), { size: 0.5, yaw });
      f.light('shot/' + one.id, f.at(at, 0.1, y, -1.2, yaw), 420, 6, 0xffc27a);
    }
  }
}

/** What those who stand up there do while he is not below them: they call him, they see what lies there. Nobody does one thing for longer than TURN seconds, and no two do the same. */
const CALLS: Pose[] = ['urge', 'mouth', 'point', 'head', 'beckon'], TURN = 3.6;
/**
 * The hand. The engine moves whoever pulls somebody up, and he was drawn as everybody is who is moved: he ran, and with the first step back he turned his back to the man in his hand. Now the nearest one looks
 * at him from the moment he is below, holds both arms out, bends down when he comes up, and stays turned to him until he stands. The others did nothing at all but hold their heads.
 */
export function reaches(f: Frame) {
  if (!f.is('breach') || f.age('breach/hold') > 0.8) return;
  const people = f.s.people ?? [], all = f.s.players.filter((p) => p.health > 0), hangs = (p: (typeof all)[number]) => !!p.stunt && ['hang', 'held', 'lift'].includes(p.stunt.kind), mine = new Map<string, (typeof all)[number]>();
  const up = people.filter((h) => h.id.startsWith('breach/') && h.position[1] > CREST.top - 0.6 && h.position[0] < CREST.at[0] + 0.6), far = (h: (typeof people)[number], p: (typeof all)[number]) => Math.hypot(h.position[0] - p.position[0], h.position[2] - p.position[2]);
  for (const p of all) {
    const has = up.find((h) => h.grip === p.id); if (has) { mine.set(has.id, p); continue; }
    if (!hangs(p) && (p.position[1] > CREST.top - 0.4 || p.position[0] < CREST.west - 3.5)) continue;
    const near = up.filter((h) => h.grip === undefined && !mine.has(h.id)).sort((a, b) => far(a, p) - far(b, p))[0]; if (near && far(near, p) < 4) mine.set(near.id, p);
  }
  for (const h of up) {
    const note = f.notes.find((n) => n.key === 'person:' + h.id), p = mine.get(h.id), k = Number(h.id.slice(7)); if (!note) continue;
    if (p) Object.assign(note, { pose: p.stunt?.kind === 'lift' ? 'haul' : 'carry', yaw: face(h.position, p.position), nerve: 'still' });
    // Whoever is still on his way up runs.
    else if (note.pose !== 'run') { const to = all.length ? all.reduce((a, b) => (far(h, b) < far(h, a) ? b : a)) : undefined; Object.assign(note, { pose: f.has('breach/hold') ? 'wait' : CALLS[(Math.floor(f.t / TURN + k * 0.2) + k) % CALLS.length], ...(to && { yaw: face(h.position, to.position) }) }); }
  }
}

/** Seconds before it strikes at which the first of them ducks. */
const DUCKS = 0.6;
/** These two are nearest to it, with their backs to it already: it throws them on their hands. */
const THROWN_DOWN = ['forward', 'swimmer'];
/**
 * The tower groans: one after the other they get up from behind the boards and look at it. It leans: whoever stands where it will lie runs, the last one late. It comes down: arms over the head, and two are
 * knocked over by the air it pushes before it. They get to their knees first, and then up. Undefined: he does what he does otherwise.
 */
export function fromTheTower(f: Frame, k: number, one: (typeof FRIENDS)[number]): { pose: Pose; at: Vec3; yaw: number; /** 0 in his hands, 1 it lies there. */ drops: number } | undefined {
  if (!f.has('breach/groans')) return undefined;
  const groans = f.age('breach/groans'), leans = f.has('breach/turns') ? f.age('breach/turns') : -1, tower = towerWays[0].at(-1)!, late = 0.2 + 0.11 * ((k * 5) % 8), home = stands(one, HEAP), safe = stands(one, REFUGE);
  if (groans < Math.max(late, onTheHeapStill(k, groans))) return undefined;
  const far = Math.hypot(safe[0] - home[0], safe[2] - home[2]), starts = 0.7 + 0.24 * ((k * 3) % 8), way = leans < 0 ? 0 : (leans - starts) * 3.8, runs = far > 0.3;
  if (leans < 0 || (runs && way <= 0) || (!runs && leans < STRIKES - DUCKS)) return { pose: (one.id === 'guard' || one.id === 'player1') && groans > late + 0.4 && groans < late + 2.2 ? 'point' : 'wait', at: home, yaw: face(home, tower), drops: 0 };
  if (runs && way < far) { const at = mix(home, safe, way / far); if (home[2] > 40) at[1] = slope(at[0]); at[1] += 0.15; return { pose: 'flee', at, yaw: face(home, safe), drops: 0 }; }
  const hit = leans - STRIKES, falls = THROWN_DOWN.includes(one.id), turns = falls ? face(home, safe) : face(safe, tower), ducks = -DUCKS + 0.09 * (k % 4),
    // Whoever has run crouches as soon as he is there, and his gun lies beside him from then on. It hung in the air at the height of his shoulder until the blow.
    drops = runs ? clamp((way - far) / 3.8 / 0.35) : clamp((hit - ducks) / 0.5);
  // Whoever has run for it throws himself down where he stops, and does not stand there to watch: the lens looks past the player from just behind those places, and four of them stood in it.
  if (runs && !falls && hit < 2.2 + 0.23 * (k % 5)) return { pose: hit > ducks && hit < 0.9 ? 'cower' : 'hide', at: safe, yaw: turns, drops };
  if (hit < ducks) return { pose: runs ? 'hide' : 'wait', at: safe, yaw: turns, drops };
  if (falls && hit > 0.05) {
    // It has pushed him half a metre, and the boards have held him.
    const u = clamp((hit - 0.05) / 0.5), slides = 0.5 * u * (2 - u), at: Vec3 = [safe[0] + (safe[0] - 0.5 > CREST.west + 0.2 ? -slides : 0), safe[1], safe[2]];
    if (hit < 3.4) return { pose: hit < 2.4 ? 'trip' : 'hide', at, yaw: turns, drops: 1 };
  }
  if (hit < 1.9 + 0.17 * (k % 5)) return { pose: 'startle', at: safe, yaw: turns, drops };
  return undefined;
}
/** Seconds after the groan until those two are back in their places of whom one had pulled the other out of it. */
const onTheHeapStill = (k: number, groans: number) => (k === 4 || k === 6 ? (groans < 3 ? 1.6 : 0) : 0);

/** Nobody kneels there for half a minute: when they come one stands up and points into the dark, two throw what burns, and in the breath between them one drags another who was hit out of it. Undefined: he does what he does otherwise. */
function onTheHeap(f: Frame, saved: FirstDay['homecoming'], one: (typeof FRIENDS)[number], at: Vec3): { pose: Pose; at?: Vec3; yaw?: number } | undefined {
  const over = f.has('breach/groans') ? f.age('breach/groans') : -1;
  if (!f.has('breach/rush1') || over > 3) return undefined;
  const free = (q: (typeof FRIENDS)[number]) => here(q, saved.freed) && !f.s.people?.some((p) => p.id.startsWith('breach/') && Math.hypot(p.position[0] - stands(q, HEAP)[0], p.position[2] - stands(q, HEAP)[2]) < 0.6);
  // Whoever has a player right beside him stays down: he would stand before the lens.
  if (!free(one) || f.s.players.some((p) => Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) < 2.6)) return undefined;
  const south = FRIENDS.filter((q, k) => k % 2 === 0 && free(q)), north = FRIENDS.filter((q, k) => k % 2 === 1 && free(q)), rush = f.has('breach/rush2') ? f.age('breach/rush2') : f.age('breach/rush1'), rest = f.age('breach/breath');
  // The two pots, one from each end of the heap: lit, up over the shoulder, gone.
  for (const [j, side] of [south, north].entries()) if (over < 0 && side[0] === one) {
    const t = rush - (POTS[j].at - POT_FLIES);
    if (t > -1.5 && t < 0) { f.put('heap/jar' + j, 'fireJar', f.at(at, 0.24, 1.5 + 0.35 * clamp((t + 0.5) * 2), 0.05, face(at, POTS[j].to as Vec3)), { ground: false }); f.put('heap/jarFire' + j, 'torchFire', f.at(at, 0.24, 1.68 + 0.35 * clamp((t + 0.5) * 2), 0.05, face(at, POTS[j].to as Vec3)), { size: 0.22 }); }
    if (t > -1.5 && t < 0.7) return { pose: t > -0.5 ? 'wave' : 'wait', yaw: face(at, POTS[j].to as Vec3) };
  }
  // He has seen them first.
  if (over < 0 && north[1] === one && rush > 0.15 && rush < 2.4) return { pose: rush < 1.5 ? 'point' : 'urge', yaw: -Math.PI / 2 };
  // One of the two in the south was hit. The other one has him under the arms, and stays with him.
  const [helps, hurt] = [south[1], south[2]];
  if (hurt && rest > -0.01 && f.has('breach/breath') && (one === helps || one === hurt)) {
    const a = stands(helps, HEAP), b = stands(hurt, HEAP), way = face(a, b), since = over < 0 ? rest : rest - over, u = clamp((since - 1) / 2.2), back = 0.55 * u * u * (3 - 2 * u), lies = shift(b, 0, 0); lies[0] += Math.sin(way) * back; lies[2] += Math.cos(way) * back;
    // When the tower groans both go back to their places, on their own feet.
    if (over >= 0) {
      const at = one === hurt ? lies : mix(a, [lies[0] + Math.sin(way) * 0.8, lies[1], lies[2] + Math.cos(way) * 0.8], clamp(since / 0.9)), own = one === hurt ? b : a, far = Math.hypot(at[0] - own[0], at[2] - own[2]), v = far > 0.01 ? (over * 1.2) / far : 1;
      return v < 1 ? { pose: 'walk', at: mix(at, own, v), yaw: face(at, own) } : undefined;
    }
    if (one === hurt) return { pose: rest < 0.5 ? 'trip' : u < 1 ? 'hauled' : 'lie', at: lies, yaw: way + Math.PI };
    const goes = clamp(rest / 0.9), reach = 0.8, to: Vec3 = [lies[0] + Math.sin(way) * reach, lies[1], lies[2] + Math.cos(way) * reach];
    return { pose: goes < 1 ? 'run' : u < 1 ? 'haul' : 'tend', at: mix(a, to, goes), yaw: way };
  }
  return undefined;
}
/** The jars in the air. They land where the simulation lets them burst. */
function pots(f: Frame) {
  for (const [j, { to }] of POTS.entries()) {
    const t = f.age('heap/pot' + j) / POT_FLIES; if (!f.has('heap/pot' + j) || t < 0 || t > 1) continue;
    const from: Vec3 = j ? [-311.2, -3.95, 46.3] : [-314, -3.95, 36.8], [x, , z] = mix(from, [to[0], 0, to[2]], t), y = from[1] + (-7.8 - from[1]) * t + 4 * 1.5 * t * (1 - t);
    f.put('heap/flies' + j, 'fireJar', [x, y, z], { yaw: 1, pitch: t * 9, ground: false }); f.put('heap/fliesFire' + j, 'torchFire', [x, y + 0.12, z], { size: 0.34 });
    f.light('heap/fliesLight' + j, [x, y, z], 150, 7, 0xff9a48);
  }
}

/** What is thrown over the low wall in the south lies deeper. */
const yard = (x: number, z: number) => (z > 46.6 ? -7 : floor(x));
/** Whom the blow throws off the wall with him, and where each of them comes down: on the paving and on the landing, where there is room to lie. The third number is the z of his place among the others later, if it is another. The player goes back to the heap along z 44 to 45: `player1` got up in that way, and he went through him. */
const LANDS: Record<string, [number, number, number?]> = { guard: [-321.1, 40.7], forward: [-326.65, 42.4], player1: [-321, 42.9, 44.9] };
/** They lie in the yard, get to their knees, stand up, and are then among the others. Whoever stood further back stays on his feet, and two of those run for help. Returns where he is, unless he is out of sight. */
function below(f: Frame, k: number, role: string, key: string, one: (typeof FRIENDS)[number], age: number, court: boolean): Vec3 | undefined {
  const from = onWalk(f, one, age), lands = LANDS[one.id], crowd = crowdOf(f), others = taken(f);
  if (!lands) {
    // These two had gone round the corner long ago when it began again.
    if ((crowd.late ?? 0) > 6 && (one.id === 'cook' || one.id === 'groundsman')) return undefined;
    if (one.id !== 'cook' && one.id !== 'groundsman') { f.actor(key, role, from, 'hide', face(from, areas.stockade.center), { ground: true }); return from; }
    // Help the forward on the landing. Come from the terrace on foot,
    // away from the stairs that the crew use to get back to the breach.
    if (one.id === 'groundsman' && court && !f.has('breach/meet')) {
      const [x, z] = LANDS.forward;
      const q = crowd.go(key, age < 0.45 ? { x: from[0], z: from[2] } : { x: x - 0.45, z: z - 0.85, from: { x: from[0], z: from[2] } }, others);
      const at: Vec3 = [q.x, floor(q.x) + 0.12, q.z], close = Math.hypot(q.x - x, q.z - z) < 1.25;
      f.actor(key, role, at, close ? 'tend' : q.speed > 0.6 ? 'run' : 'wait', close ? face(at, [x, floor(x), z]) : q.yaw, { ground: true });
      return at;
    }
    // 0.9 m further east than the corner: the groundsman's straight way led through the elm at (-339.7, 34.8).
    // The cook stands behind the soup, and the table is four metres long: first round its near end, then to the corner. Straight on he ran through it.
    const stood = crowd.all.get(key), behind = one.id === 'cook' && (!stood || (stood.x < -345.3 && stood.z > 44)), corner = behind ? { x: -344.9, z: 45.7 } : { x: CORNER.x - 0.6 * k + 0.9, z: CORNER.z - 5 };
    const q = crowd.go(key, age < 0.5 + 0.3 * k ? { x: from[0], z: from[2] } : { ...corner, from: { x: from[0], z: from[2] } }, others);
    if (q.z < 33) return undefined;
    const at: Vec3 = [q.x, floor(q.x) + 0.12, q.z]; f.actor(key, role, at, q.speed > 0.6 ? 'run' : 'wait', q.speed > 0.6 ? q.yaw : -Math.PI / 2, { ground: true });
    return at;
  }
  const to: Vec3 = [lands[0], floor(lands[0]), lands[1]], air = clamp(age / 0.95);
  // It takes his feet away at once, and he is down flat by the time he strikes the ground: as `trip`, tipped over, he crossed the yard standing, landed on his soles and fell over a second later.
  // He turns onto his back in the air, and stays on it. Tipped by hand he was drawn standing for the whole flight, stood in the yard, and lay down two seconds late.
  // What falls is the middle of him: standing it is a metre above his feet, lying it isn't.
  // Keep her where she landed. A prone body cannot step out of the camera's way.
  if (age < 1.75 || (one.id === 'forward' && f.age('breach/silence') < 1.3 + 0.35 * k)) { const turned = clamp(age / 0.55), at = mix(from, to, air); at[1] += 4.43 * air * (1 - air) + 0.85 * (turned * turned * (3 - 2 * turned) - air) + 0.12 * air; f.actor(key, role, at, 'lie', face(to, from) + 0.5 * Math.sin(k * 3), { fall: 0.02 + 0.6 * Math.sin(air * 3.14), ground: air === 1 }); return at; }
  // Thrown five metres nobody stands there a second later as if nothing had been.
  const up = f.age('breach/silence') - 1.3 - 0.35 * k, back = f.age('breach/meet') - 0.4 - 0.25 * k, x = f.s.players.length ? Math.min(...f.s.players.map((p) => p.position[0])) : to[0];
  const q = crowd.go(key, back < 0 ? { x: to[0], z: to[2] } : { x: Math.min(to[0], x - 3.4 - (k % 2) * 0.8), z: lands[2] ?? to[2] }, others), at: Vec3 = [q.x, floor(q.x) + 0.12, q.z], runs = back >= 0 && q.speed > 0.6;
  f.actor(key, role, at, runs ? (q.speed > 1.9 ? 'run' : 'walk') : !f.has('breach/silence') || up < 0 ? 'lie' : up < 1.2 ? 'hide' : back < 0 ? 'cough' : 'carry', runs ? q.yaw : back < 0 ? face(to, from) + 0.5 * Math.sin(k * 3) : -Math.PI / 2, { ground: true });
  return at;
}
const CLOTHES = ['student', 'neighbour', 'roommate', 'mechanic', 'student', 'cook', 'owner', 'neighbour', 'roommate', 'student', 'prisoner', 'neighbour', 'student', 'mechanic'];
/** One way with a sack, in seconds: up to the heap, down with it, back. */
const LANES = [40.3, 41.25, 42.7, 43.6], HAUL = [2.6, 1.1, 2.1] as const, ROUND = HAUL[0] + HAUL[1] + HAUL[2] + 0.5;
/** While they fight up there, the town holds the heap from behind: seven at the boards, four who bring sacks, three who pack them in. Nobody looks on. */
export function works(k: number, t: number): { at: Vec3; pose: Pose; yaw: number; sack?: boolean } {
  const east = -Math.PI / 2;
  // Their hands are 0.6 m in front of them, and there the boards begin.
  if (k < 7) return { at: [CREST.west - 0.66, -7.2, 39 + k], pose: 'push', yaw: east + 0.08 * Math.sin(k * 3) };
  if (k > 10) return { at: [CREST.west - 1.4, -7.2, [39.45, 42, 44.5][k - 11]], pose: 'tend', yaw: east + 0.3 * Math.sin(k * 5) };
  // Each has a lane of his own, between what is left of the gate, and as far as the step in the yard.
  const u = (t + (k - 7) * (ROUND / 4)) % ROUND, z = LANES[k - 7], far: Vec3 = [CREST.west - 7.1, -6.4, z], near: Vec3 = [CREST.west - 1.9, -7.2, z];
  if (u < HAUL[0]) return { at: mix(far, near, u / HAUL[0]), pose: 'carry', yaw: east, sack: true };
  if (u < HAUL[0] + HAUL[1]) return { at: near, pose: 'tend', yaw: east };
  const back = clamp((u - HAUL[0] - HAUL[1]) / HAUL[2]);
  return { at: mix(near, far, back), pose: back < 1 ? 'run' : 'tend', yaw: back < 1 ? -east : east };
}
/** What they do in the crush: most shove, some reach for somebody, one calls the others. */
const SHOVES: Pose[] = ['push', 'carry', 'push', 'urge', 'carry'];
/** A town that comes running. They were behind the houses all night, and now they are behind you, and then beside you. */
function ours(f: Frame) {
  if (!f.is('breach', 'quad') || !f.has('breach/meet')) return;
  const all = f.s.players.filter((p) => p.health > 0), up = f.age('breach/hold'), crowd = crowdOf(f), done = f.is('quad');
  if (!all.length) return;
  const mean = all.reduce((n, p) => n + p.position[0], 0) / all.length, pressing = f.has('crush/comes'), others = taken(f);
  // Those behind are out of the way when the first one is about to hang there, not half a second later.
  const hang = f.has('breach/hand') || (pressing && all.some((p) => p.position[0] > CREST.west - 3.6));
  // They hold from behind, and nobody runs in among the enemy: the foremost of those is as far as they go.
  const front = pressing && up < 0 ? Math.min(0, ...others.filter((o) => o.foe).map((o) => o.x)) : 0;
  // The tower comes over: nobody carries on with his work under it.
  const leans = f.has('breach/turns') ? f.age('breach/turns') : -1, tower = towerWays[0].at(-1)!;
  for (const [k, role] of CLOTHES.entries()) {
    const key = 'ours/' + k, lane = (k % 7) - 3, row = Math.floor(k / 7), job = up >= 0 && !done && !f.has('breach/look') ? works(k, leans > 1 ? f.t - (leans - 1) : f.t) : undefined;
    let x: number, z: number, yaw = -Math.PI / 2 + 0.2 * Math.sin(k * 3);
    // Back the way they came. Clear the stair rails before turning
    // north behind Derrick, regardless of which way anyone is looking.
    if (done) {
      const old = crowd.all.get(key);
      if (!old) continue;
      // Feed the gap in the wreckage from the middle of each row.
      const order = row * 7 + [4, 2, 0, 1, 3, 5, 6][k % 7];
      const t = f.elapsed - order * 0.33, stepOut = row === 1 && t < 0.65;
      const align = old.x > -317.15 && Math.abs(old.z - 42.25) > 0.25;
      x = t <= 0 ? old.x : align || stepOut ? -315.25 : CORNER.x - (k % 3) * 0.9;
      z = t <= 0 || stepOut ? old.z : old.x > -321 ? 42.25 : old.x > -336.4 ? 42.9 + lane * 0.78 : CORNER.z + 0.9 * Math.floor(k / 3);
    }
    // Once the tower lies there they stand up and look, like everybody.
    else if (up >= 0) [x, z] = job ? [job.at[0], job.at[2]] : [CREST.west - 1.2 - row * 1.1, 40.4 + (k % 7) * 0.85];
    else {
      // They stood in two lines like railings. In the crush each stands as far in as he dares, and leans in and gives way again in his own time.
      const deep = pressing ? 0.75 * ((k * 3) % 5) / 4 + 0.3 * Math.sin(f.t * (1.1 + 0.13 * (k % 4)) + k * 2.3) : 0;
      x = Math.min(mean - 1 - row * 1.05 - deep, front - 0.75 - row * 1.05 - Math.max(0, deep), -316.2); z = 43 + lane * 0.88 + (pressing ? 0.34 : 0.2) * Math.sin(k * 4.7);
      // The lens hangs behind him, wherever he looks, a little to the right. Nobody stands in between. Where they hang beside each other nobody can step
      // aside without being in the way of the next one: there they go back, behind the lens. So does whoever has no room left beside it.
      const free = hang ? 1.6 : 1.2, x0 = x, z0 = z;
      // Whoever hangs is turned to the edge, wherever he looked a moment before: both ways are kept free.
      for (const p of all) for (const to of hang ? [p.yaw, -Math.PI / 2] : [p.yaw]) {
        const bx = Math.sin(to), bz = Math.cos(to), dx = x - p.position[0] - 0.25 * bz, dz = z - p.position[2] + 0.25 * bx, along = dx * bx + dz * bz, side = dx * bz - dz * bx;
        if (along < 0 || along > 5 || Math.abs(side) >= free) continue;
        const out = (side < 0 ? -free : free) - side, z1 = z - out * bx;
        if (hang || z1 < 40.3 || z1 > 45.7) { x = x0 - 5; z = z0; } else { x += out * bz; z = z1; }
      }
    }
    const q = crowd.go(key, { x, z, ...(f.age('breach/meet') < 3 && { from: { x: CORNER.x - (k % 3) * 0.9, z: CORNER.z + 2.4 - 0.8 * Math.floor(k / 3) } }), pace: 4.6 + 0.09 * ((k * 5) % 7) }, others), there = Math.hypot(q.x - x, q.z - z) < 0.45, at: Vec3 = [q.x, floor(q.x) + 0.12, q.z];
    let pose: Pose = q.speed > 1.9 ? 'run' : q.speed > 0.6 ? 'walk' : pressing && up < 0 ? SHOVES[(k * 3) % SHOVES.length] : 'wait';
    if (q.speed > 0.6) yaw = q.yaw;
    if (job) {
      if (job.sack || pose === 'wait') pose = 'carry';
      if (job.sack) yaw = job.yaw;
      else if (there && (q.speed < 0.6 || job.pose === 'run')) [pose, yaw] = [q.speed < 0.6 && job.pose === 'run' ? 'carry' : job.pose, job.yaw];
      if (leans > 0.6 + 0.13 * (k % 6) && q.speed < 0.6 && !job.sack) [pose, yaw] = [leans > STRIKES - 0.6 + 0.08 * (k % 5) ? 'startle' : 'wait', face(at, tower)];
      if (job.sack) f.put('heap/sack' + k, 'flourSack', f.at(at, 0.02, 0.98, -0.38, yaw), { yaw });
    }
    f.actor(key, role, at, pose, yaw, { ground: true });
  }
  // What they have brought so far. It lies at the foot of the heap, more of it every few seconds.
  if (up >= 0) for (let k = 0; k < Math.min(9, 2 + Math.floor(up / 5)); k++) f.put('heap/laid' + k, 'flourSack', [CREST.west - 0.34 - (k % 2) * 0.1, -7.2 + Math.floor(k / 6) * 0.2, 38.9 + (k % 6) * 1.7 + Math.floor(k / 6) * 0.8], { yaw: 1.57 + 0.3 * Math.sin(k * 5), ground: k < 6 });
}
/** Where the work lamps hang: on Derrick's north wall and on Evans, across the yard. */
const WORK: Vec3[] = [[-329.2, 1.6, 39.02], [-324.5, 1.6, 53.52]];
/** Cold light for a moment that would otherwise be nothing but fire: the white one they carry, our own lamps, and a grey morning behind the dust. */
function breach(f: Frame) {
  if (!f.is('breach')) return;
  const lies = f.age('light/falls'), out = f.has('light/runs') && !f.has('wall/blown'), at = f.has('wall/goes') ? RUN[RUN.length - 1] : f.s.objective?.target;
  // At the end it lies at the foot of the wall, behind the logs, and shines through between them.
  if (out && at) {
    const down = (lies >= 0 && lies < 1.1) || f.has('wall/goes');
    const a = f.s.soldiers;
    let carrier = -1, last = -1;
    if (!down) for (const [key, tick] of f.cues) if (key.startsWith('light/bearer/') && tick >= last) {
      carrier = a.id.indexOf(Number(key.slice(13))); last = tick;
    }
    const held = carrier >= 0 && carrier < a.count;
    const flame = held ? f.at([a.x[carrier], a.y[carrier], a.z[carrier]], 0.34, 1.87, -0.28, a.yaw[carrier]) : f.at(at, 0.3, down ? 0.25 : 2.05);
    f.put('far/white', 'flash', flame, { size: 1.15 + 0.14 * Math.sin(f.t * 31), yaw: f.t * 3 });
    f.put('far/wick', 'torchFire', flame, { size: down ? 0.27 : 0.52 });
    f.light('far/whiteLight', f.at(flame, 0, 0.3), (f.has('wall/goes') ? 1500 : 3400) * flicker(f.t), 26, 0xe4eeff);
  }
  const blown = f.age('wall/blown'), begun = f.age('wall/goes') - TOLD;
  // About one stop less than a fire gives elsewhere: the paving is pale, and shields and faces in front of it kept no colour.
  if (blown > 0.4) f.put('far/hearth', 'glare', [-316, -6, 43], { role: 'hearth', size: 0.45 });
  // Eight of them in two seconds between two houses: with all their light the whole picture was cream, and nobody saw the wall break.
  if (f.has('wall/goes') && blown < 3) f.put('far/glare', 'glare', [-316, -6, 43], { size: 0.12 });
  if (begun >= 0 && blown < 14) blast(f, begun, blown);
  if (blown < 0) return;
  // Two work lamps, high up on the houses left and right of the yard, both on the crest and on nothing else: over the heads of whoever is in the yard, on the
  // backs of whoever stands on the heap, and in the faces of those who come up. The fire is to the south, so each side has its own colour, and the walls stay dark.
  for (const [i, at] of WORK.entries()) {
    const aim: Vec3 = [CREST.at[0] - 0.7, CREST.top + 0.6, 41.8], to = aim.map((v, k) => v - at[k]) as Vec3, far = Math.hypot(...to), dir = to.map((v) => v / far) as Vec3;
    f.put('far/workHead' + i, 'workLampHead', at, { yaw: face(at, aim) });
    f.put('far/work' + i, 'light', shift(mix(at, aim, 0.3 / far), 0, 0.12), { cd: 1700, radius: 40, color: 0xd6e4ff, dir, angle: 0.48 });
  }
  // And the one by Derrick's door, on the back of whoever is in the yard.
  const door: Vec3 = [-331.5, -1.6, 48], down: Vec3 = [-325, -5.4, 42.8], far = Math.hypot(...down.map((v, k) => v - door[k]));
  f.put('far/door', 'light', door, { cd: 1100, radius: 22, color: 0xd6e4ff, dir: down.map((v, k) => (v - door[k]) / far) as Vec3, angle: 0.5, shadow: f.has('breach/hold') ? false : undefined });
  thin();
  pots(f);
  // The breath between the two rushes. The tower flares up, and for three seconds one sees all those who are standing there.
  const flares = f.age('breach/breath');
  if (f.has('breach/breath') && flares < 5) f.light('far/flare', [-297, 3, 34], 2500 * clamp(flares / 0.3) * Math.exp(-Math.max(0, flares - 2.4) * 1.4) * flicker(f.t), 48, 0xff9a48);
  // The powder fires last only seconds. The broken ends of the timbers
  // smoulder into flame behind the leading files, clear of the handholds.
  const catches = clamp((blown - 3) / 2), dies = f.has('breach/hand') ? clamp(f.age('breach/hand') / 3) : 0;
  const heat = catches * (1 - dies);
  if (heat > 0) {
    const edge: Vec3 = [CREST.at[0] + 1.15, CREST.top, 38.5];
    f.put('heap/embersN', 'blaze', edge, { size: heat * 1.65 });
    f.put('heap/embersS', 'blaze', [edge[0], edge[1], 46.95], { size: heat * 1.4 });
    blaze(f, 'splinters', edge, 480 * heat, 12);
  }
  // What burns on at both ends of the heap and out in the field. It is the only warm light there is, and it comes from things one sees.
  for (const [i, [at, size]] of FIRES.entries()) if (blown > 0.4 + i * 0.3) f.put('heap/fire' + i, 'blaze', at, { size: size * clamp((blown - 0.4) / 2) + 0.2 });
}
/** Where it burns on afterwards. Never where somebody has to stand: the simulation knows nothing of these. */
// And never at a wall: a hand before the bricks it made a round yellow spot on them, and one saw no fire.
const FIRES: [Vec3, number][] = [[[-308.4, -7.3, 35.6], 1.5], [[-300.5, -8.05, 45.9], 1.3]];
interface Bit { model: 'wallStake' | 'wallStakeHalf' | 'gateBoard' | 'gateSplinter'; from: Vec3; v: Vec3; at: number; turn: Vec3; yaw: number }
/** Where a piece is after so many seconds of flight, and when it comes down. What would fall on the terrace beside him stays below its edge. */
const flown = (b: Bit, u: number): Vec3 => [b.from[0] + b.v[0] * u, b.from[1] + b.v[1] * u - 4.905 * u * u, Math.max(37.4, Math.min(52, b.from[2] + b.v[2] * u))];
const lands = (b: Bit) => { let end = 0.1; while (end < 2.6) { const [x, y, z] = flown(b, end); if (y <= yard(x, z) + 0.1) break; end += 0.02; } return end; };
/**
 * A whole stake is a log a foot thick, and it stops people. Nine of the thirteen came to lie across the terrace, where a moment later the crowd, his friends and he
 * himself run. So the blow takes them over its edge down into the yard, and there they lie along it.
 */
function aside(b: Bit): Bit {
  if (b.model !== 'wallStake' && b.model !== 'wallStakeHalf') return b;
  const at = { ...b, v: [...b.v] as Vec3 };
  while (flown(at, lands(at))[2] < 47.7 && at.v[2] < 20) at.v[2] += 0.2;
  // `blast` turns it by 0.6 a second on its way.
  at.yaw = Math.PI / 2 + ((b.yaw % 0.7) - 0.35) - 0.6 * lands(at);
  return at;
}
/** Whole stakes, boards of the leaves and splinters. A few with every crack, nearly all of them when it goes. */
const BITS: Bit[] = Array.from({ length: 46 }, (_, k): Bit => {
  const a = Math.sin(k * 12.9898) * 43758.5453, r = (n: number) => { const x = Math.sin(a + n * 78.233) * 9973.13; return x - Math.floor(x); }, early = k >= 32, model = early ? (k % 3 ? 'gateSplinter' : 'gateBoard') : k < 7 ? 'wallStake' : k < 13 ? 'wallStakeHalf' : k < 25 ? 'gateBoard' : 'gateSplinter';
  const heavy = model === 'wallStake' ? 0.62 : model === 'wallStakeHalf' ? 0.8 : 1, z = 38.6 + r(1) * 9.6;
  return { model, from: [-317.6 - 0.02 * (z - 42), -6.6 + r(2) * 3.1, z], v: early ? [-2.4 - 3.4 * r(3), 1.6 + 2.6 * r(4), (r(5) - 0.5) * 3] : [-(4.5 + 8.5 * r(3)) * heavy, (3.6 + 5.6 * r(4)) * heavy, ((z - 43) * 0.28 + (r(5) - 0.5) * 4.6) * heavy], at: early ? KEGS[k % KEGS.length] + 0.03 : MAIN + 0.02 + 0.1 * r(6), turn: [Math.round((r(7) - 0.5) * 5) * Math.PI, 0, Math.round((r(8) - 0.5) * 3) * Math.PI], yaw: r(9) * 6.28 };
}).map(aside);
/**
 * Every explosion leaves three marks on the ground, one inside the other, and here eight of them go off on the same few metres. Of all those only the largest
 * at each place is seen, but each is drawn over the whole of the picture when he climbs across them: that took 8 ms. So a mark that lies inside a larger one goes.
 */
let marks: Decals | null = null, asked = false, looked = -1;
function thin() {
  if (typeof document === 'undefined') return;
  if (!asked) { asked = true; void import('../../render/api.ts').then(({ render }) => { marks = render.decals; }); }
  if (!marks || marks.version === looked) return;
  const { data } = marks, SCORCH = 4, found: number[] = [], kept: number[] = [];
  for (let i = 0; i < marks.count; i++) { const o = i * 12; if (data[o + 8] === SCORCH && data[o + 3] > 0 && data[o] > -322 && data[o] < -298 && data[o + 2] > 32 && data[o + 2] < 52) found.push(o); }
  for (const o of found.sort((a, b) => data[b + 3] - data[a + 3])) {
    if (kept.some((k) => Math.hypot(data[o] - data[k], data[o + 2] - data[k + 2]) < data[k + 3] * 0.9 && Math.abs(data[o + 1] - data[k + 1]) < 1)) marks.remove(o / 12); else kept.push(o);
  }
  looked = marks.version;
}
/** The wall breaks: one keg after the other behind the logs, light through every gap, then all of it, with the fire behind it and not before it. */
function blast(f: Frame, t: number, blown: number) {
  for (const [k, b] of BITS.entries()) {
    const age = t - b.at; if (age < 0) continue;
    const end = lands(b);
    const u = Math.min(age, end), [x, y, z] = flown(b, u), left = 1 - u / end, slid = clamp((age - end) * 3), thick = b.model === 'wallStake' || b.model === 'wallStakeHalf' ? 0.13 : 0.03, floor = yard(x, z) + thick;
    f.put('fly/' + k, b.model, [x + b.v[0] * 0.07 * slid * (2 - slid), age >= end ? floor + 0.1 * Math.max(0, Math.sin(Math.min(1, (age - end) * 4) * Math.PI)) : Math.max(floor, y), z], { yaw: b.yaw + 0.6 * u, pitch: b.turn[0] * left, roll: b.turn[2] * left });
  }
  // Behind the logs: it comes through the gaps between them, and lights nobody's face but his.
  let glow = 0; for (const [k, at] of KEGS.entries()) glow += (t >= at ? 1 : 0) * (0.5 + 0.12 * k) * Math.exp(-(t - at) * 5);
  if (t < MAIN + 0.1) f.light('far/kegs', [-315.4, -6, 42.6 + Math.sin(Math.floor(t * 6))], 1300 * Math.min(1.4, glow), 18, 0xffa050);
  if (blown >= 0 && blown < 6) f.light('far/blown', [-313.8, -4.6 + Math.min(1.4, blown * 2), 42.8], 1500 * Math.exp(-blown * 6) + 420 * Math.exp(-blown * 0.8) * flicker(f.t), 26, 0xff9a48);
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
  // The blow throws it across the yard. Where it stood it was in the middle of his way through the crush, and between the lens and his legs.
  // It lies beside the lane in which they run from the tower (z 40.4 and north of it): it is solid now.
  const rolls = f.has('wall/blown') ? clamp((f.age('wall/blown') - 0.15) / 0.7) : 0, stood = areas.basket.center, basket = mix(stood, [-319.7, stood[1], 39.1], rolls); basket[1] += 2.2 * rolls * (1 - rolls);
  f.put('basket', 'watchBasket', basket, { ground: rolls === 0 || rolls === 1, yaw: rolls * 4 });
  if (lit) blaze(f, 'gateBasket', [basket[0], basket[1] + 0.9, basket[2]], 130 + 540 * clamp(1 - f.age('quad/lamps') / 4), 11);
  else {
    // Soup first. When the mechanic calls, pick out the unlit rim and
    // the paving next to it, without showing the signal fire too soon.
    const target = f.s.objective?.target;
    const asked = f.active('basket') && target && Math.hypot(target[0] - stood[0], target[2] - stood[2]) < 1;
    f.light('match', f.at(stood, -1.4, 1.3), asked ? 420 : 70, asked ? 6 : 3, 0xffc27a);
  }
  f.put('rack', 'rockets', f.at('rack', 0, -0.9), { yaw: -1.57, size: 1.15, ground: true });
  if (f.active('rack')) f.light('rackLight', f.at('rack', 0, 0.7), 890 * flicker(f.t), 9, 0xffb25c);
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
    const falls = down >= 0 && down < up, far = Math.hypot(top[0] - foot[0], top[2] - foot[2]), high = top[1] - foot[1], lean = tilt(k);
    if (falls && down > 14) continue;
    const u = clamp(up / 1.7);
    // Minus is towards the wall.
    const height = Math.hypot(far, high) + 0.35, rises = 1.5 - (1.5 + lean) * u * u * (3 - 2 * u), yaw = face(foot, top);
    // His hands are on a rung at breast height, its head goes out with them, and from there it falls by itself.
    f.handled('siegeLadder' + k, 'ladder', { use: 'ladder' + k, done: falls, ...shoved(height, height - 0.3), pose: (n) => ({ position: foot, yaw, pitch: falls ? Math.max(tips(k, down)[0], gives(height, n) - lean) : rises + (u < 1 ? 0 : gives(height, n)) }) }, { height, ground: true });
  }
}

/** The hinged leaf reaches 3.45 m. The rest slides out of the tower,
 * overlapping the leaf by 40 cm before the first man comes across. */
function gangway(f: Frame, k: number, towers: Vec3[]) {
  const age = f.age('tower' + k + '/bridge'), { dock, floor } = BRIDGES[k];
  // A friend joining after the bridge opened missed the signal.
  const t = age < 0 && towers.some(([x, , z]) => Math.hypot(x - dock[0], z - dock[2]) < 0.0001) ? 1.6 : age;
  if (t < 0.85) return;
  const { hinge, top, pitch, length } = BRIDGES[k], yaw = face(hinge, top);
  const u = clamp((t - 0.85) / 0.7), size = Math.max(1, (length - 3.05) / 2.54);
  const along = length * u * u * (3 - 2 * u) - size * 1.27;
  const dropped = Math.max(0, f.age('tower' + k + '/falls'), f.age(k ? 'wall/blown' : 'breach/turns'));
  const boards = Math.floor(1.1 / (size * 0.215));
  for (let j = 0; j < boards; j++) {
    const fall = Math.max(0, dropped - j * 0.034);
    const at = shift(hinge, (j - (boards - 1) / 2) * size * 0.213,
      -along * Math.sin(pitch) - size * 0.044, -along * Math.cos(pitch), yaw);
    const rest = floor + size * 0.044, drop = 4.905 * fall * fall;
    const flatten = clamp(drop / Math.max(0.1, at[1] - rest));
    at[1] = Math.max(rest, at[1] - drop);
    f.put(`gangway/${k}/${j}`, 'plank', at, { size, yaw, pitch: -pitch * (1 - flatten) });
  }
}

function towers(f: Frame) {
  const a = f.s.soldiers, found: Vec3[] = [];
  // While the white light runs the fire has sunk into the wood for a moment, and in the breach it never outshines the rest.
  const only = f.is('breach') ? (f.has('light/runs') && !f.has('wall/blown') ? 0.16 : 0.4) : 1;
  for (let i = 0; i < a.count; i++) if (a.engine?.[i] === 4) found.push([a.x[i], a.y[i], a.z[i]]);
  for (const k of [0, 1]) gangway(f, k, found);
  // From the breach on there is only the second one among the soldiers. The first is a piece of the course: with the light of the one hanging on the
  // wreck of the other, on the heap, the whole breach was orange.
  const late = f.is('breach', 'quad'), falls = f.age('breach/turns');
  if (late) {
    if (f.is('breach')) {
      const [x, y, z] = towerWays[0].at(-1)!, left = falls < 0 ? 1 : 1 - clamp(falls / STRIKES);
      // No farther than the heap: at 44 m it lit the trees and houses behind it as well.
      f.light('far/torch0', [x + 1.5, y + 10, z - 1], 150 * (only / 0.4) * (0.15 + 0.85 * left) * flicker(f.t), 24, 0xff6f28);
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
    const order = Math.abs(z - bays[4].at[2]) / 3.08, own = f.age('stockade/bay/' + i), late = !open ? 0 : age < 0 ? 1 : clamp((age - 0.4 - order * 0.55) / 1.5), t = Math.max(late, own < 0 ? 0 : clamp(own / 0.9)), fall = t * t;
    for (const s of long > 2 ? [-0.62, 0.62] : [0]) f.put(`far/bay${i}${s}`, 'stockade', f.at([x, y, z], s * long, -fall * 0.9, 0, yaw), { yaw: yaw + 0.12 * Math.sin(i * 3) * fall, roll: 0, pitch: (i % 3 ? 1 : -1) * 1.46 * fall });
  }
  // The gate in the middle of it, seen from behind, and the bar that somebody lifts out of its hooks. It goes down with its bay.
  if (!f.is('king')) {
    const west = Math.PI / 2, foot = f.at(areas.bar.center, 1.72, -0.88), fall = !open ? 0 : age < 0 ? 1 : clamp((age - 0.4) / 1.5) ** 2;
    f.put('gate', 'stockadeGate', f.at(foot, 0, -fall * 0.9), { yaw: west, pitch: 1.46 * fall });
    // It went out in the picture in which the bar came free, and nobody saw what he did with it.
    const lit = !open ? +f.active('bar') : age < 0 ? 0 : 1 - clamp((age - 1.6) / 2.4);
    if (lit > 0) f.light('gateHandle', f.at(foot, -1.15, 1.48), 830 * lit * flicker(f.t), 6, 0xffca79);
    // Lifted out of its hooks, towards whoever lifts it, and from his hands to the ground before his feet. If the engine breaks the gate, the bar goes down in its hooks with it.
    if (f.has('bar/lifted') || !open) f.handled('gateBar', 'doorBar', {
      use: 'bar', done: f.has('bar/lifted'), hold: [[-0.72, -0.075, 0], [0.72, -0.075, 0]], rail: true, round: [1, 0, 0], under: true, part: 0.2, seconds: 1.1,
      pose: (k) => { const up = clamp(k / 0.2), out = clamp((k - 0.15) / 0.35), down = clamp((k - 0.35) / 0.65), high = 0.98 + 0.14 * up; return { position: f.at(foot, 0.04 * down, high + (0.08 - high) * down * down, -0.06 - 0.36 * out, west), yaw: west + 0.09 * down }; },
    });
    else f.put('gateBar', 'doorBar', placed({ position: f.at(foot, 0, -fall * 0.9), yaw: west, pitch: 1.46 * fall }, [0, 0.98, -0.06]), { yaw: west, pitch: 1.46 * fall });
  }
  const at: Vec3 = [-138.4, -4.2, 8];
  // The last fire they have. It is the only thing at that end of the Quad.
  if (!f.is('king')) {
    // On a beam rammed into the ground behind the logs.
    f.put('far/mast', 'longBar', f.at(at, 0, -3.05), { roll: Math.PI / 2 });
    f.put('far/basket', 'watchBasket', f.at(at, 0, -1.5), { size: 1.6 });
    // From our wall one looks at the outside of their logs. With the light behind them there was a piece of fire in the sky, and nothing that carried it.
    if (!open) blaze(f, 'signal', f.is('wall', 'breach') ? f.at(at, -9.4, 1.6) : at, 1500, 34);
  }
  // Beyond the breach the signal is still 150 metres off. Keep a
  // lantern on the approach to the ammunition, then light the open
  // side of the engine between the two camps.
  // Leave the lamps in place when the fighting moves up the hill.
  const crossing = f.is('quad') && !open;
  // What the last of them has passed goes down behind him, or it calls him back.
  const last = Math.min(...f.s.players.filter((p) => p.health > 0).map((p) => p.position[0])), still = (x: number) => crossing && last < x + 7;
  // From the rubble of the breach none of these can be seen. Two on that
  // line, one at its foot and one where the camps open.
  f.lamp('quadFoot', [-291, -8.52, 37], true, still(-291) ? 420 : 80);
  f.lamp('quadLine', [-268, -9.62, 30], true, still(-268) ? 520 : 80);
  f.lamp('quadPowder', [-273.2, -9.79, 20.4], true, still(-273.2) ? 480 : 95);
  f.lamp('quadCooks', [-244.1, -10.09, 18.3], true, still(-244.1) ? 650 : 120);
  f.lamp('quadSmiths', [-176.7, -9.91, 11.7], true, still(-176.7) ? 900 : 140);
  if (crossing) {
    for (const s of [-1, 1]) f.put('grip' + s, 'rope', f.at('engine', s * 1.2, 0.9, 1.4), { pitch: 1.2 });
    f.light('engineLight', f.at('engine', 0.6, 2.4, -1), (still(f.at('engine')[0]) ? 800 : 140) * flicker(f.t), 9, 0xffa050);
  }
}

const hillLamps: Vec3[] = [
  [-137, -8.68, 5.45], [-124, -6.24, 5.45], [-104, -3.58, 5.45], [-96, -2.93, 3.45],
  [-78, -1.92, 1.45], [-60, -0.76, -1.55], [-52, -0.85, -2.55], [-40, -0.85, -4.55], [-31, 0, -8.65],
];

/** The way home. It stands over the roof, and everybody looks at it. */
function sky(f: Frame) {
  if (!f.has('sky/opens') && !f.is('king')) return;
  // host-lamps.ts draws it. This is what it does to the roof and to faces.
  const open = opening(f);
  f.light('far/skyLight', f.at('crack', 0, 14), 26000 * open, 80, 0xbfe6ff);
  f.light('far/skyRoof', f.at('crack', -3, 1.6), 4200 * open, 15, 0xc8ecff);
}

// The hall bends past the arch. Keep each bed in the wall recesses, with the
// patients looking into the aisle and the lamps alongside them on the floor.
const WARD: [number, number, number, number][] = [
  [-23.85, 0.02, -6.1, -0.25], [-19.5, 0.02, -10.6, -2.82], [-16.8, 0.02, -10.9, 2.95],
  [-12, 0.02, -7.5, 0.28], [-9.2, 0.02, -11.9, -2.78], [-2.9, 0.02, -8.6, -0.24],
  [2.4, 0.02, -13.6, 2.98], [7, 0.02, -10, 0.34],
  [-3.6, 0.02, -2, 0.2], [-0.6, 0.02, 1, 2.8],
  [-20, 4.97, -5.2, 0.6], [-17, 4.97, -10.6, -2.9], [-12, 4.97, -7.7, 0.2],
  [-5.9, 4.97, -8.6, -0.2], [3.1, 4.97, -9.8, 0.27],
];
/** A school with wounded men along the walls. Nobody looks up for long. */
function house(f: Frame) {
  for (const [i, [x, y, z, yaw]] of WARD.entries()) {
    f.actor('ward' + i, i % 4 === 3 ? 'neighbour' : 'prisoner', [x, y, z], i % 5 === 4 ? 'wrap' : i % 3 ? 'sit' : 'hide', yaw, { ground: true });
    if (i % 3 !== 1) f.put('bed' + i, 'sheet', [x, y + 0.05, z], { yaw: 0.133, pitch: 1.55, size: 0.6 });
    if (i % 3 === 0) f.lamp('wardLamp' + i, [x + 0.72, y + 0.02, z - 0.1], true, 260);
  }
  for (const [i, at] of ([[-22.8, 1.9, -12], [-20.9, 6.8, -8.3], [-22.4, 6.8, 3], [-24.5, 12.6, -7.9], [-4, 12.8, -10.6], [-14, 12.8, -12]] as Vec3[]).entries()) f.light('up' + i, at, 1300, 9, i > 2 ? 0xdcecff : 0xffcf96);
}
function post(name: 'rope' | 'king'): Vec3 {
  const [x, , z] = areas[name].center;
  return [x, 23.22, z + 0.6];
}

// The hand line bends round the first knot and straightens towards the tail.
// These are the three spans at hand height on the heldLine prop.
function grip(at: Vec3, d: number): Vec3 {
  const y = d < 1.7 ? 1 : d < 3 ? 1 - 0.02 * (d - 1.7) / 1.3 : 0.98 - 0.03 * (d - 3) / 1.3;
  const z = d < 1.7 ? -0.21 - 0.15 * (d - 0.6) / 1.1 : -0.36 + 0.17 * (d - 1.7) / 1.3;
  return [at[0] - d, at[1] + y, at[2] + z];
}

function king(f: Frame, saved: FirstDay['homecoming']) {
  house(f);
  const progress = f.s.objective?.progress ?? 0, i = boss(f.s, 'king'), a = f.s.soldiers, alive = i >= 0 && !f.has('king/dead');
  f.put('deck', 'ridgeDeck', f.at('walk', 0, 6.125), { yaw: 0.133 });
  f.put('roofSeat', 'slatBench', ROOF_SEAT.origin, { yaw: ROOF_SEAT.yaw });
  for (const m of ['rope', 'king'] as const) f.put('post/' + m, 'linePost', post(m));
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
  // They wait in line on the boards while the players climb to the roof.
  procession(f);
  if (f.is('king') && !f.has('rope/out')) {
    f.light('firstRung', f.at('ladder', -0.8, 2.3, 0.5), 950, 7, 0xffca79);
    f.light('lastRung', f.at('ladder', 0, 21), 1700, 9, 0xbfe2ff);
  }
  if (!f.has('rope/out')) return;
  if (f.active('bench') && !f.has('sky/arrows-rise')) f.light('benchGlow', f.at('bench', 0, 1.4), 330, 3, 0xffd89e);
  f.light('ropeGlow', f.at(areas.rope.center, 0, 1.3, 0.6), f.has('sky/arrows-rise') ? 160 : 640, 3.4, 0xffca79);
  const base = post('rope'), held = f.at(base, 0, 0.006 * Math.sin(f.t * 9));
  f.put('hold', 'heldLine', held);
  const pin = post('king');
  // Once the opening shuts, its end of the line loses support. Leave
  // the other ending taut: holding on deliberately keeps a thread open.
  const loose = Math.max(0, f.age('sky/closes'));
  const tip = Math.max(CROSSING[1][1] + 0.055 - (pin[1] + 1.07), 4.5 - 4.905 * loose * loose);
  for (const [key, a, b] of [['shortLine', base, pin], ['skyLine', pin, areas.crack.center]] as const) {
    const dx = b[0] - a[0], dz = b[2] - a[2], rise = key === 'skyLine' ? tip : 0;
    f.put(key, 'line', f.at(a, 0, 1.07), { yaw: Math.atan2(-dz, dx), roll: Math.atan2(rise, Math.hypot(dx, dz)), size: Math.hypot(dx, dz, rise) / 23 });
  }
  // When nobody takes the rope, the crew work it themselves. The personal
  // replies still belong to the player who actually holds on.
  const theirs = FRIENDS.filter((one) => here(one, saved.freed));
  const alone = f.has('bench') || !f.has('sky/arrows-rise');
  const released = f.has('sky/closes') || f.has('sky/thread');
  for (let k = 0; k < Math.max(3, theirs.length); k++) {
    const one = theirs[k], side = k % 2 ? 1 : -1, d = 1.03 + k * 0.425;
    const age = one ? f.age('rope/with/' + one.id) : -1;
    const take = age >= 0 ? age : alone || !one ? progress * 26 - k * 0.27 : f.age('sky/litter') - k * 0.26;
    const reach = clamp(take / 0.7), pulling = reach === 1 && !released;
    const hands = grip(held, d), at: Vec3 = [hands[0] - 0.23, base[1], hands[2] + side * (0.64 - 0.24 * reach)];
    f.actor(one ? 'friend/' + one.id : 'hand' + k, one?.role ?? (k === 1 ? 'neighbour' : 'prisoner'), at,
      pulling ? 'pull' : 'wait', face(at, hands), {
        nerve: 'still',
        ...(pulling && { leftHand: grip(held, d + 0.105 * side), rightHand: grip(held, d - 0.105 * side) }),
      });
  }
  if (f.recent('sky/arrows-rise', 4)) for (let j = 0; j < 12; j++) f.put('shaft' + j, 'arrow', f.at('king', j * 1.3 - 5, 12 * clamp((f.age('sky/arrows-rise') - 0.16 * j) / 2), 1.6 * Math.cos(j)), { roll: 0.15 * Math.sin(j) });
}

function procession(f: Frame) {
  const [from, to] = CROSSING, yaw = face(from, to), t = clamp(f.age('sky/litter') / 5);
  if (t < 1) {
    const at = mix(from, to, t);
    // The pad is at +0.75 along the bed. The patient's origin is at his
    // feet, so pitch him back along the poles, with his face to the sky.
    const bed = f.at(at, 0, 0.95);
    f.put('litter', 'litter', bed, { yaw });
    f.actor('patient', 'prisoner', f.at(bed, 0, 0.19, -0.89, yaw), 'wait', yaw, { pitch: Math.PI / 2 });
    for (const s of [-1, 1]) f.actor('bearer' + s, 'prisoner', f.at(at, 0, 0, 1.3 * s, yaw), 'carry', yaw, {
      leftHand: f.at(bed, -0.311, 0, 1.12 * s, yaw), rightHand: f.at(bed, 0.311, 0, 1.12 * s, yaw),
    });
  }
  crossingHorse(f, from, to);
}

function lesson(f: Frame, saved: FirstDay['homecoming']) {
  const { yaw } = CLASS, freed = saved.freed ?? {}, age = f.age('class/bag-under-chair');
  f.put('lesson', 'firstLesson', CLASS.board, { yaw: yaw - Math.PI });
  f.light('window', f.at(CLASS.free, 2.4, 2.4, 2.6), 1500, 9, 0xffe2b4);
  if (age < 0) f.light('yourSeat', f.at('seat', 0, 1.6), 440, 2.8, 0xffe2b4);
  f.light('front', f.at(CLASS.own, -1.6, 2.7), 1300, 9, 0xf2f6ff);
  // The first fluorescent is directly across from the open classroom.
  // Light from the room spills through the door and picks out the turn.
  f.light('hallway0', f.at('turn201', 0, 2.5), 1150, 8, 0xf4f7ff);
  f.light('lesson/door', f.at('door', 0, 1.94), 1600, 6, 0xffe2b4);
  for (const [i, t] of [0.38, 0.64, 0.9].entries()) f.light('hallway' + (i + 1), f.at('corridor', 31 * t, 2.5, -4.1 * t), 520, 8, 0xf4f7ff);
  f.actor('teacher', 'owner', CLASS.teacher, age > 9.5 ? 'wave' : 'read', yaw + Math.PI, { ground: true });
  if (age < 9) f.put('book', 'ledger', f.at(CLASS.teacher, 0.2, 1.16, 0.2), { pitch: -0.6, size: 0.7 });
  const cast: [keyof NonNullable<FirstDay['homecoming']['freed']>, string][] = [['court', 'neighbour'], ['river', 'student'], ['theatre', 'owner'], ['square', 'student'], ['binder', 'roommate'], ['kitchen', 'cook']];
  for (const [i, at] of CLASS.others.entries()) if (freed[cast[i][0]] !== false && !(i === 0 && (f.s.players.length > 3 || (age >= 0 && f.s.players.some((p) => Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) < 0.5))))) f.actor('mate' + i, cast[i][1], at, i === 1 ? 'write' : 'sit', yaw, { ground: true });
  // The seat that is free. A bag is on it until somebody asks.
  const free = CLASS.free;
  f.put('bag', 'bag', f.at(CLASS.own, ...schoolbag(age), yaw), { yaw });
  // From behind the back row, then along the centre aisle. Enter the chair from its open side.
  const from = f.at(free, -4.5, 0, 1.65, yaw), corner = f.at(free, -0.89, 0, 1.65, yaw), stand = f.at(free, -0.89, 0, -0.09, yaw);
  const t = clamp(age / 2.3), u = clamp((age - 2.3) / 1.1), sit = clamp((age - 6.45) / 0.92);
  const at = t < 1 ? mix(from, corner, t) : u < 1 ? mix(corner, stand, u) : mix(stand, free, sit);
  const turn = clamp((age - 2.12) / 0.34) - clamp((age - 3.2) / 0.35) + clamp((age - 6.24) / 0.55);
  f.actor('late', 'student', at, sit === 1 ? 'sit' : age < 0 || (u === 1 && !sit) ? 'wait' : 'walk',
    yaw - Math.PI / 2 * (1 - turn), { ground: true });
  // People on their way to other rooms.
  if (age < 0) for (let i = 0; i < 6; i++) {
    // To the end of it, a look at the number of the room, and back: whoever began again at the other end was suddenly there, before everybody's eyes.
    // They keep to the right, and cross over where they turn.
    const u = (f.t / 17 + i * 0.171 + (i % 2)) % 2, back = u >= 1, w = (u % 1) * 1.08;
    const t = clamp(w), over = clamp((w - 1) / 0.08), side = (back ? 1 : -1) * (1 - 2 * over) * 0.52;
    const a = CLASS.hall(12 + i, side), b = CLASS.hall(-11.2, side), at = mix(a, b, back ? 1 - t : t);
    const goes = (back ? face(b, a) : face(a, b)) + (back ? -1 : 1) * Math.PI / 2 * (over ? 1 : 0);
    f.actor('walker' + i, ['student', 'roommate', 'neighbour', 'student', 'mechanic', 'roommate'][i], at, 'walk', goes, { ground: true, ...(i % 2 && { rightHand: f.at(at, 0.17, 1.02, -0.3, goes) }) });
    // Under his arm, and it turns with him.
    if (i % 2) f.put('books' + i, 'ledger', f.at(at, 0.17, 1.06, -0.24, goes), { yaw: goes, pitch: -0.9, size: 0.7 });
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
    reaches(f);
    // Keep the simulation key for the handholds, but draw the person who
    // will take up arms in exactly this spot once the last player is up.
    if (f.is('breach') && f.s.people?.length) helpers(saved.freed).forEach((one, i) => {
      const hand = f.notes.find(n => n.key === 'person:breach/' + i), key = 'friend/' + one.id;
      if (hand && !f.notes.some(n => n.key === key)) {
        hand.actorKey = key;
        hand.role = one.role;
      }
    });
    ours(f);
    breach(f);
    towers(f);
    ladders(f);
    stockade(f);
    if (f.s.players.some((p) => p.position[0] < -230)) wall(f);
  } else if (f.is('hill')) {
    stockade(f);
    // When the signal dies the lamps beside the open aisle lead up the flights to the west door.
    const last = Math.min(...f.s.players.filter((p) => p.health > 0).map((p) => p.position[0]));
    for (const [i, lamp] of hillLamps.entries()) f.lamp('hill/aisle/' + i, lamp, lamp[0] > last - 6, 480);
    // They stay where they are. From the hill one can still see them.
    if (f.has('friends/1')) friends(f, saved);
  }
  if (f.is('hill', 'king') || (f.is('class') && !f.has('class/fluorescents'))) sky(f);
  if (f.is('king', 'class', 'complete')) {
    f.put('landing/ward', 'wardLanding', LANDINGS[0].origin, { yaw: SHAFT_YAW });
    f.put('landing/attic', 'atticLanding', LANDINGS[1].origin, { yaw: SHAFT_YAW });
  }
  if (f.is('king')) king(f, saved);
  if (f.is('class', 'complete')) {
    swords(f);
    lesson(f, saved);
  }
};
