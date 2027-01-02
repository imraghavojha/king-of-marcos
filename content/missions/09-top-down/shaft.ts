import type { MissionContext } from '../../../src/sim/mission.ts';
import { pose } from '../../../src/sim/roles.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import { hurt, wound } from '../../../src/sim/combat.ts';
import { unit } from '../../../src/sim/state.ts';
import { crept } from '../../../src/shared/stride.ts';
import { eachSoldier, forget, host, mark, since } from '../06-home-court/host.ts';
import { building, CAUGHT, FAR, CLINGS, JAM, floorOf, inTower, levels, LIFTDOORS, moves, piles, RIDE, SHAFT, spot, STOP, storey, TO } from './places.ts';
import { stay, turn, walk } from './life.ts';
import { lines } from './lines.ts';
import { calm } from './voice.ts';
import { freeze } from './people.ts';
import { drop, living, standing } from './tower.ts';
import { hanging, LAST } from './cloth.ts';

// Three stones too many. What they take on five, four and three is the stairs, and the only thing that still goes down is the lift the
// Guild has hung on a rope, with a basket of trebuchet stones on the other end. They ride on its roof, and on four somebody loads it.
type C = MissionContext;
export const LOADS = ['load0', 'load1'];
/** Where the bales stand, in tower metres: at the far end of the red floor. */
export const BALES: [number, number][] = [[6.4, 2], [7.4, 4.3]];
/** And where they have to go, right in front of the shaft. */
export const LOADING: [number, number] = [SHAFT.x, 2.4];
/** Seconds until the house begins to help, between two hits, how long it slides, and how far, in metres. */
const HELPS = 9, EVERY = 4.5, SLIDES = 0.8, SLIP = 2.2;
/** That near it goes on. */
export const NEAR = 1.6;
/** Seconds in which somebody can take a third roll to a window. */
const THIRD = 20;
const PIECES = ['car', 'stones'], HEAP6 = piles.find((p) => p.level === 6)!.id;
/** Seconds of the ride in which the two of them are in the car, and in which one looks up. */
export const LOOK = [13.4, 16.6] as const;
const ENDS = RIDE[RIDE.length - 1][0];

export const cut = (c: C) => since(c, 'stairs/gone') >= 0;
export const riding = (c: C) => since(c, 'lift/go') >= 0 && since(c, 'lift/down') < 0;
/** Down, and out of it: the game is saved here, and nobody is to come back to life in the doorway of a lift. */
export const arrived = (c: C) => since(c, 'lift/down') > 12 || (since(c, 'lift/down') >= 0 && living(c).length > 0 && living(c).every((p) => {
  const [x, y] = inTower(p.position[0], p.position[2]);
  return p.stance !== 'air' && (y > SHAFT.front + 0.9 || y < SHAFT.back - 0.9 || Math.abs(x - SHAFT.x) > SHAFT.half + 0.8);
}));
/** How far down the roof of the car is, in metres. */
const depth = (c: C) => { const { course } = host(c).world, i = course!.piece('car'); return levels[4] - course!.pose(i).p[1]; };
/** That far in front of the flights nobody is over the hole, nor under what comes down on it. In tower metres. */
const CLEAR = 0.3;
/** On the roof of it, or in the air just above. */
const aboard = (c: C, p: PlayerState) => {
  const [x, y] = inTower(p.position[0], p.position[2]), up = p.position[1] - (levels[4] - depth(c));
  return Math.abs(x - SHAFT.x) < SHAFT.half + 0.1 && y > SHAFT.middle - 0.2 && y < SHAFT.front + 0.15 && up > -0.5 && up < 2.2;
};
/** Between the walls of a stairwell, where a flight can be missed, or on the first metre in front of it: whoever has just come up would be pushed back into the hole by the landing that comes down there. */
const onStairs = (p: PlayerState) => { const [x, y] = inTower(p.position[0], p.position[2]), n = floorOf(p); return n >= 3 && n <= 5 && y < CLEAR && y > -8.6 && ((x > -9.4 && x < -4.8) || (x > -1.2 && x < 3.4)); };

/** Both flights between five and three, a moment after the third hit and never under somebody's feet. Whoever does not want a third gets it over with after a while. */
export function stairs(c: C) {
  const times = c.counters['cloth/times'] ?? 0;
  if (cut(c)) return;
  // The siege continues even if the cloth was lost. Once someone has
  // reached five, a late strike can open the lift independently of the
  // volleys. Leave occupied flights and their landings completely intact.
  const occupied = living(c).some(onStairs);
  // A game can begin with the lift, without one volley before it: then nobody waits for two that never came, with a goal that offers nothing.
  const floors = living(c).map(floorOf), begun = c.id === 'lift' && !occupied && floors.includes(5) && !floors.includes(4);
  if ((begun || (c.id === 'cloth' && since(c, 'five/seen') > 55)) && (occupied || times < LAST - 1)) {
    if (mark(c, 'lift/strike')) c.act({ signal: 'stone/loose' });
    if (since(c, 'lift/strike') > 2.6 && mark(c, 'stairs/gone')) {
      mark(c, 'said/stairs');
      c.act({ signal: 'stone/hit' });
      c.act({ collapse: LIFTDOORS[5] });
    }
    return;
  }
  if (times < LAST - 1 || since(c, 'cloth/done') < 2.4 || occupied) return;
  if (times < LAST && (since(c, 'cloth/done') < THIRD || hanging(c))) return;
  // Somebody on four would be shut in there. The marker calls him up, and if he will not come he keeps the flight above him.
  const four = living(c).some((p) => floorOf(p) === 4), top = four ? levels[3] : levels[4];
  if ((four && since(c, 'cloth/done') < 22) || !mark(c, 'stairs/gone')) return;
  // Keep the pond stair and its exit open for anyone who misses the car.
  const together = c.players.length > 1;
  if (together) c.act({ collapse: piles.find(p => p.level === 4 && p.x < 0)!.id });
  const w = host(c).world;
  eachSoldier(c, (i, X, Y, Z) => { const [x, y] = inTower(X, Z), n = storey(Y); if (n >= 3 && (!together || x > -3) && Y < top - 0.3 && y < -1 && y > -8.4 && ((x > -9.3 && x < -4.9) || (x > -1.1 && x < 3.3))) wound(host(c), i, 1e4, [0, -6, 0], 'fall'); });
  drop(c, w.boxes.filter((q, i) => q.b === building && q.owner === i && q.panel.kind === 'stair' && q.panel.center[1] > levels[2] + 0.3 && q.panel.center[1] < top - 0.3 && inTower(q.panel.center[0], q.panel.center[2])[0] < 12 && (!together || inTower(q.panel.center[0], q.panel.center[2])[0] > -3)).map((q) => q.id));
  c.act({ signal: 'stone/hit' });
  c.act({ signal: 'five/stairs' });
  if (!four && !together) for (const piece of ['landing0', 'landing1']) c.act({ piece, do: 'start' });
  c.act({ collapse: LIFTDOORS[5] });
}

/** Bales that have to go on so that the car is heavier than the stones. Three and more weigh something themselves. */
export const wanted = (c: C) => (c.players.length > 2 ? 1 : 2);
export const loaded = (c: C) => LOADS.filter((id) => c.used(id)).length >= wanted(c);
export function liftGoal(c: C): string | Vec3 | null {
  const goal = host(c).s.objective;
  if (goal?.id === 'lift') goal.goal = riding(c) ? (jam(c) ? 'Free the hook' : '') :
    since(c, 'lift/down') >= 0 ? '' : !loaded(c) ? 'Load the lift' : !standing(c).some(p => aboard(c, p)) ? 'Board the lift' : c.used('brake') ? '' : 'Release the brake';
  if (riding(c)) return jam(c) ? spot(5, SHAFT.x, SHAFT.middle + 0.9, -CAUGHT) : null;
  if (since(c, 'lift/down') >= 0) return 'surgeon';
  if (!cut(c)) return 'loom';
  // Whoever has hold of one is sent to the shaft with it, everybody else to the next one.
  const ids = LOADS.filter((id) => !c.used(id)), next = ids.find((id) => !living(c).some((p) => p.dragging === id));
  return loaded(c) ? 'lift' : next === undefined || living(c).every((p) => p.dragging !== undefined) ? spot(5, ...LOADING) : [...c.prop(next)!.position];
}

/**
 * With the flights gone nobody from four comes up any more, and what is left of seven and eight has no way down. Awake they still count,
 * and there was no room for the ones who can get here: the four from six came fifty seconds late, two floors further down, or not at all.
 */
function strands(c: C) {
  if (since(c, 'lift/go') >= 0 || c.tick % 15 !== 7) return;
  const { army: a } = host(c).s, v = a.view;
  for (let i = 0; i < v.count; i++) {
    if (!(a.hp[i] > 0) || v.pose[i] || v.engine[i] || v.y[i] < levels[2] + 1 || Math.hypot(...inTower(v.x[i], v.z[i])) > 26) continue;
    const n = storey(v.y[i]);
    if (n > 4 && n < 7) continue;
    if (c.looks([v.x[i], v.y[i] + 1.4, v.z[i]], 40)) freeze(c, i);
    else c.retire(v.id[i]);
  }
}

/** From six there are still two ways down to five: the pond stairs, and the hill stairs once somebody has pulled the rubble apart. */
const POND = -6.1, HILL = 2.1;
/** Seconds after the flights have gone. Three or four need one bale and not two, so for them the second lot is on its way SOONER. */
const SOONER = 7;
export const AFTER = [{ at: 2.5, units: ['manAtArms', 'levy', 'spearman', 'levy'] }, { at: 14, units: ['levy', 'engineer', 'manAtArms'] }] as const;
/**
 * Whoever has seen where the stone went runs down after them, and can be heard on the way. The second lot comes from the other side.
 * Three or four are with the bales on the hill side before anybody is down the pond stairs, and out of sight there: for them it is the other way round.
 */
function chase(c: C) {
  const t = since(c, 'stairs/gone');
  if (loaded(c) || !living(c).some((p) => floorOf(p) === 5)) return;
  for (const [lot, { at, units }] of AFTER.entries()) {
    const many = c.players.length > 2, k = many ? 1 - lot : lot, x = k ? HILL : POND, starts = many && lot ? at - SOONER : at;
    const signal = 'five/after/' + k;
    if (t < starts || t > starts + 25 || since(c, signal) >= 0) continue;
    // The ceiling hides them from five. Check every place for a friend
    // still upstairs, then let the whole group start at this stair. An
    // ordinary arrival can be redirected across the tower to the other one.
    const places = Array.from({ length: units.length + c.players.length - 1 }, (_, i) => spot(6, x + 0.8 * (i % 3) - 0.8, 0.5 + 0.8 * Math.floor(i / 3), 0.02));
    if (places.some((p) => c.sees(p, 40)) || !mark(c, signal)) continue;
    c.act({ signal });
    if (k) c.act({ collapse: HEAP6 });
    for (const [i, at] of places.entries()) c.act({ spawn: { unit: units[i % units.length], at, group: 'after', fixed: true, yaw: TO.hill, pose: 'guard' } });
    c.act({ group: 'after', pose: 'join' });
  }
}

export function lift(c: C) {
  stairs(c);
  porters(c);
  if (cut(c)) strands(c), chase(c);
  const prop = (id: string, active: boolean) => { const q = c.prop(id); if (q && !c.used(id) && q.active !== active) c.act({ setProp: id, active }); };
  const here = living(c).some((p) => floorOf(p) === 5), ready = cut(c) && since(c, 'lift/go') < 0;
  for (const id of LOADS) prop(id, ready && here && !loaded(c));
  if (ready && here && !loaded(c)) slide(c);
  if (ready && here) approach(c);
  prop('brake', ready && loaded(c) && standing(c).some((p) => aboard(c, p)));
  if (c.used('brake') && since(c, 'lift/go') < 0) return board(c);
  if (riding(c)) ride(c);
  else if (ready && loaded(c)) lose(c);
}
/**
 * The floor is askew, and with every hit a bale slides a bit further down it by itself. Whoever pulls is three times as fast, two are
 * faster still, and whoever does neither gets away too.
 */
function slide(c: C) {
  const t = since(c, 'stairs/gone') - HELPS, k = t % EVERY;
  if (t < 0 || k > SLIDES) return;
  if (mark(c, 'lift/slid/' + Math.floor(t / EVERY))) c.act({ signal: 'five/askew' });
  const g = host(c), [X, , Z] = spot(5, ...LOADING);
  for (const id of LOADS) {
    const prop = c.prop(id);
    if (!prop?.active || c.used(id) || c.players.some((p) => p.dragging === id)) continue;
    const dx = X - prop.position[0], dz = Z - prop.position[2], d = Math.hypot(dx, dz), step = Math.min(d, SLIP / SLIDES / 30);
    prop.position = [prop.position[0] + (dx / d) * step, prop.position[1], prop.position[2] + (dz / d) * step];
    if (d - step < NEAR) g.runtime.activate(g.mission.props!.findIndex((q) => q.id === id));
  }
}
/** The bales are on. Whoever has not seen where they went looks for them on the stairs that are left, and nobody new comes: getting in is for holding one's breath. */
function lose(c: C) {
  if (mark(c, 'lift/lost')) c.act({ director: false });
  if (c.tick % 15) return;
  const { army: a } = host(c).s, v = a.view;
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.pose[i] && !v.engine[i] && v.y[i] > levels[3] - 0.5 && Math.hypot(...inTower(v.x[i], v.z[i])) < 24 && !c.sees([v.x[i], v.y[i], v.z[i]], 30)) c.retire(v.id[i]);
}
/** Where the guard stands on the roof of the lift, in tower metres: before the second bale. It used to be the very place of the bale. */
export const RIDES: [number, number] = [SHAFT.x + 1.2, SHAFT.front - 1.4];
// Send him to the open doorway while they load the bales. Only the
// last few steps, between the jambs, are on the roof of the lift.
function approach(c: C) {
  const guard = c.person('guard');
  if (!guard || since(c, 'guard/follows') < 0 || Math.abs(guard.position[1] - levels[4]) > 1.5) return;
  const g = host(c), [x, z] = inTower(guard.position[0], guard.position[2]);
  if (z < SHAFT.front + 1.5 && z > SHAFT.middle && Math.abs(x - SHAFT.x) < SHAFT.half - 0.15) {
    guard.mode = 'wait';
    if (g.s.errands.guard) { delete g.s.errands.guard; return; }
    if (moves(guard, spot(5, ...RIDES))) mark(c, 'lift/guard');
  } else if (mark(c, 'lift/called') || (!g.s.errands.guard && c.tick % 15 === 0)) {
    c.act({ person: 'guard', to: spot(5, SHAFT.x + 0.8, SHAFT.front + 0.6), pace: 'run' });
  }
}
/** Three metres a second. */
const BACKS = 0.1;
/**
 * The brake is off and the roof gives under them. Whoever of theirs has followed onto it gets back onto five before the gate shuts, round
 * whoever is in his way. They used to stop where they were and ride down among the four of them, with nothing to do. True when nobody is on it.
 */
function clears(c: C) {
  const g = host(c), a = g.s.army, v = a.view, off = (i: number) => 'lift/off/' + v.id[i];
  let free = true;
  for (let i = 0; i < v.count; i++) {
    if (!(a.hp[i] > 0) || v.engine[i] || Math.abs(v.y[i] - levels[4]) > 1.2) continue;
    const [x, y] = inTower(v.x[i], v.z[i]), side = Math.abs(x - SHAFT.x);
    if (side > SHAFT.half + 0.1 || y < SHAFT.middle - 0.2 || y > SHAFT.front + 1.6) {
      // The others stop as well. Nobody comes on while he gets off.
      if ((!v.pose[i] || since(c, off(i)) >= 0) && side < 9 && y > SHAFT.front && y < 9) { freeze(c, i); delete c.counters[off(i)]; }
      continue;
    }
    if (y < SHAFT.front + 0.3) free = false;
    if (mark(c, off(i)) && a.exiting[i]) {
      // Already let go (`lose`), and the way he was given leads through the shaft.
      let code = a.groups.indexOf('after');
      if (code < 0) code = a.groups.push('after') - 1;
      a.group[i] = code;
      a.exiting[i] = a.herd[i] = 0;
    }
    if (a.stun[i] || a.thrown[i]) continue;
    const ahead = Math.atan2(Math.max(-1.3, Math.min(1.3, x - SHAFT.x)) + SHAFT.x - x, SHAFT.front + 2.4 - y);
    const way = [0, 0.6, -0.6, 1.2, -1.2].map((turns): [number, number] => [x + Math.sin(ahead + turns) * BACKS, y + Math.cos(ahead + turns) * BACKS]).find(([X, Y]) => {
      const [px, , pz] = spot(5, X, Y), closer = (qx: number, qz: number) => { const d = Math.hypot(qx - px, qz - pz); return d < 0.6 && d < Math.hypot(qx - v.x[i], qz - v.z[i]); };
      if (living(c).some((p) => closer(p.position[0], p.position[2])) || g.world.blocked(px, levels[4] + 0.15, pz, 0.28, 1.5)) return false;
      for (let j = 0; j < v.count; j++) if (j !== i && a.hp[j] > 0 && Math.abs(v.y[j] - v.y[i]) < 1 && closer(v.x[j], v.z[j])) return false;
      return true;
    });
    stay(c, i, way ? 'run' : 'idle', 0.05);
    if (!way) continue;
    turn(c, i, way);
    [v.x[i], , v.z[i]] = spot(5, ...way);
  }
  return free;
}
/** Wait for the crew at the gate, then let late arrivals take the stairs. */
function board(c: C) {
  // It was released, and everybody has stepped off again or lies on it: an empty lift went down by itself, and that was the ride.
  if (!standing(c).some((p) => aboard(c, p))) return forget(c, 'lift/ready');
  mark(c, 'lift/ready');
  const out = living(c).filter((p) => !aboard(c, p)), waits = since(c, 'lift/ready');
  if (out.length && waits < 9) return;
  const guard = c.person('guard');
  if (guard && since(c, 'guard/follows') >= 0 && since(c, 'lift/guard') < 0) {
    if (Math.abs(guard.position[1] - levels[4]) < 1.5 && waits < 9) return;
    mark(c, 'lift/missed');
  }
  mark(c, 'lift/clears');
  if (!clears(c) && since(c, 'lift/clears') < 3) return;
  mark(c, 'lift/go');
  c.act({ signal: 'lift/go' });
  for (const piece of [...PIECES, 'gate']) c.act({ piece, do: 'start' });
  // Nobody comes after them in there, and they do not shoot at each other through a grating.
  c.act({ weaponsLowered: true });
  c.act({ director: false });
}
/**
 * What else there is to ride past, in seconds of the ride. A hit on the house loosens a stone up in the shaft: it can be heard for
 * more than two seconds before it lands on one half of the roof. The younger of the two on four has heard it too, comes to look, and has them right
 * in front of him, eye to eye. And at the bottom somebody forces the doors from outside.
 */
export const DROPS = 22.4, LANDS = 25.2, PEERS = 25.6, HANDS = ENDS - 5.4;
/** The middle of what the stone hits, from the middle of the shaft, how far it reaches, and what it does. */
export const HIT = { x: 0.9, y: -2.75, reach: 0.85, damage: 28 };
const FACE: [number, number] = [-2.3, -1.05];
function falls(c: C, t: number) {
  const n = c.counters;
  if (t >= DROPS && t < LANDS && mark(c, 'lift/pebbles')) {
    // On whichever side more of them are. One step is enough.
    n['lift/side'] = living(c).filter((p) => aboard(c, p)).reduce((sum, p) => sum + Math.sign(inTower(p.position[0], p.position[2])[0] - SHAFT.x), 0) < 0 ? 0 : 1;
    c.act({ signal: 'stone/hit' });
    c.act({ signal: 'lift/pebbles/' + n['lift/side'] });
  }
  if (t < LANDS || since(c, 'lift/pebbles') < 0 || !mark(c, 'lift/stone')) return;
  c.act({ signal: 'lift/stone' });
  const x = SHAFT.x + (n['lift/side'] ? HIT.x : -HIT.x);
  for (const p of living(c)) {
    const [X, Y] = inTower(p.position[0], p.position[2]);
    if (!aboard(c, p) || Math.hypot(X - x, Y - HIT.y) > HIT.reach) continue;
    // It hurts, and it does not kill: nobody can run anywhere in there.
    hurt(host(c), p, Math.min(HIT.damage, Math.max(0, p.health - 5)), [p.position[0], p.position[1] + 2, p.position[2]]);
    p.floored = 24;
  }
}
/** Three. The doors give a hand's breadth at a time, and there are hands in the gap. They are bandaged. */
const AJAR: [number, number][] = [[-4.4, -0.8], [-1.6, -0.8]];
function hands(c: C, t: number) {
  if (t < HANDS || !mark(c, 'lift/hands')) return;
  c.act({ signal: 'lift/hands' });
}
/** Two of those who can stand up. They step aside when it opens, and sit down again where they have sat. */
function porters(c: C) {
  const t = since(c, 'lift/hands'), n = c.counters, a = host(c).s.army, v = a.view, code = a.groups.indexOf('wounded');
  if (t < 0 || t > 40 || code < 0 || since(c, 'ward/shot') >= 0) return;
  if (t === 0) {
    let k = 0;
    for (let i = 0; i < v.count && k < 2; i++) if (a.group[i] === code && a.hp[i] > 0 && v.unit[i] !== unit.surgeon) [n[`lift/porter/${k}`], n[`lift/porter/${k}/x`], n[`lift/porter/${k}/y`]] = [v.id[i], ...inTower(v.x[i], v.z[i])], k++;
  }
  for (const k of [0, 1]) {
    const key = 'lift/porter/' + k, i = n[key] === undefined ? -1 : v.id.indexOf(n[key]);
    if (i < 0 || !(a.hp[i] > 0)) continue;
    const open = since(c, 'lift/down');
    if (open < 3) {
      if (!walk(c, i, 3, AJAR[k])) continue;
      stay(c, i, open < 0 ? 'operate' : 'flinch');
      turn(c, i, [SHAFT.x, SHAFT.front - 1]);
    } else if (walk(c, i, 3, [n[key + '/x'], n[key + '/y']])) {
      pose(host(c), i, 'sit');
      a.calm[i] = 1;
      delete n[key];
    }
  }
}

const TWO = [0, 1].map((k) => 'lift/loader/' + k), IN: [number, number][] = [[-3.7, -2.9], [-2.3, -2.7]], EDGE: [number, number] = [-3.5, -1], OUT: [number, number][] = [[-4.6, 3.6], [-1.4, 3.8]];
const who = (c: C, k: number) => {
  const a = host(c).s.army, code = a.groups.indexOf(TWO[k]);
  if (code >= 0) for (let i = 0; i < a.view.count; i++) if (a.group[i] === code) return a.hp[i] > 0 ? i : -1;
  return -1;
};
function ride(c: C) {
  const t = c.piece('car'), fast = since(c, 'lift/heard') >= 0, guard = c.person('guard');
  if (t > 0.1 && mark(c, 'lift/doors')) {
    c.act({ collapse: LIFTDOORS[4] });
    TWO.forEach((group, k) => c.act({ spawn: { unit: k ? 'levy' : 'engineer', at: spot(4, ...OUT[k]), group, fixed: true, pose: 'work', yaw: TO.back } }));
  }
  // Whoever was after them on four, five and six has lost them. Nobody looks into a lift shaft.
  if (t < 2) clears(c);
  else if (mark(c, 'lift/stands')) {
    // Whoever has found no way past the others stops where he is, on five.
    const { view: v, hp } = host(c).s.army;
    for (let i = 0; i < v.count; i++) if (hp[i] > 0 && v.pose[i] === 4 && since(c, 'lift/off/' + v.id[i]) >= 0) freeze(c, i);
  }
  if (!fast) {
    const { army: a } = host(c).s, v = a.view;
    for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.pose[i] && !v.engine[i] && v.y[i] > levels[3] - 0.5 && Math.abs(v.x[i] - spot(5, -3, -2)[0]) < 22 && Math.abs(v.z[i] - spot(5, -3, -2)[2]) < 22) {
      freeze(c, i);
    }
  }
  // Whoever missed it takes his own way down. Never snap him from
  // another floor onto a moving lift in front of its passengers.
  if (guard && since(c, 'guard/follows') >= 0 && since(c, 'lift/missed') < 0) {
    guard.mode = 'wait';
    guard.position = spot(5, ...RIDES, -depth(c));
  }
  if (!fast && t < ENDS) loaders(c, t);
  if (!fast) falls(c, t), caught(c, t), hands(c, t);
  if (fast && since(c, 'lift/heard') > 0.9 && mark(c, 'lift/cut')) {
    c.act({ signal: 'lift/cut' });
    for (const piece of PIECES) c.act({ piece, do: 'then' });
  }
  if (fast ? since(c, 'lift/cut') < 2.6 || depth(c) < FAR - 0.05 : t < ENDS + 0.6) return;
  mark(c, 'lift/down');
  c.act({ signal: 'lift/down' });
  c.act({ piece: 'gate', do: 'remove' });
  c.act({ collapse: LIFTDOORS[3] });
  c.act({ director: true });
  for (const group of TWO) { const i = who(c, TWO.indexOf(group)); if (i >= 0 && !fast) c.retire(host(c).s.army.view.id[i], true); }
  if (guard && since(c, 'guard/follows') >= 0) c.act({ person: 'guard', mode: 'follow' });
}
/** The basket hangs on the mesh beside them. Somebody has to push it off, without a word, while the two on four wonder what that was. */
export const jam = (c: C) => since(c, 'lift/jam') >= 0 && since(c, 'lift/free') < 0 && since(c, 'lift/heard') < 0;
function caught(c: C, t: number) {
  if (t >= JAM && mark(c, 'lift/jam')) c.act({ signal: 'lift/jam' });
  const q = c.prop('hook');
  if (q && !c.used('hook') && q.active !== jam(c)) c.act({ setProp: 'hook', active: jam(c) });
  if (t < JAM || !(c.used('hook') || t > JAM + CLINGS - 0.6) || !mark(c, 'lift/free')) return;
  c.act({ signal: 'lift/free' });
  if (q?.active) c.act({ setProp: 'hook', active: false });
  // Nothing moves while it hangs, so the clock of the pieces can jump to just before it goes on.
  // Never before the first tick: a start of 0 means it has not begun. In a game that begins in this act it then hangs a little longer.
  const { course } = host(c).world;
  if (t < JAM + CLINGS - 0.6) for (const piece of PIECES) course!.state.starts[course!.piece(piece)] = Math.max(1, c.tick - Math.round((JAM + CLINGS - 0.4) * 30));
}
/** Two men who think the lift has been sent for them. They bring a chest in, put it down, one of them wonders about the light, and they knock. */
function loaders(c: C, t: number) {
  const men = [who(c, 0), who(c, 1)], v = host(c).s.army.view, stopped = Math.abs(depth(c) - STOP) < 0.05;
  if (men.some((i) => i >= 0 && host(c).s.army.hp[i] < host(c).s.army.max[i])) return hears(c, men);
  const stuck = since(c, 'lift/jam'), down = stuck > 5 && stuck < 9, looks = (t > LOOK[0] && t < LOOK[1]) || down;
  men.forEach((i, k) => {
    if (i < 0) return;
    // They have not seen anybody, however near that is. Standing a metre over somebody's head is what this is about.
    const { army: a } = host(c).s;
    if (a.view.pose[i] !== 4) pose(host(c), i, 'work');
    a.calm[i] = a.passive[i] = 1;
    a.startle[i] = 0;
    // What was that? One of them comes back to the edge, with the lamp, and looks after it.
    if (k && t > PEERS && !(stuck > 9.4)) {
      if (!walk(c, i, 4, FACE)) return;
      turn(c, i, [SHAFT.x, SHAFT.front - 1.2]);
      const eyes = living(c).some((p) => aboard(c, p) && Math.abs(p.position[1] + (p.stance === 'crouch' ? 1 : 1.55) - levels[3] - 1.3) < 1.1);
      if (eyes && t < JAM && mark(c, 'lift/face')) c.act({ signal: 'lift/face' });
      // Too surprised to shout. And when the other one asks what there is he does not say anything.
      const saw = since(c, 'lift/face');
      stay(c, i, saw >= 0 && saw < 1.4 ? 'flinch' : 'idle');
      if (down) turn(c, i, EDGE);
      return;
    }
    if (t > JAM) {
      if (k || stuck < 2.4 || stuck > 9.4) return walk(c, i, 4, OUT[k]) && stay(c, i, 'idle');
      if (walk(c, i, 4, EDGE)) stay(c, i, down ? 'point' : 'idle'), turn(c, i, IN[1]);
      return;
    }
    if (!stopped || t < 6.4) return stay(c, i, 'idle'), turn(c, i, IN[k]);
    if (t < 18) {
      if (!walk(c, i, 4, IN[k])) return;
      v.y[i] = levels[3];
      if (t < 11.5) return stay(c, i, 'kneel');
      if (k === 0 && looks) return stay(c, i, 'point');
      return stay(c, i, t > 17 ? 'operate' : 'idle');
    }
    if (!walk(c, i, 4, OUT[k])) return;
    stay(c, i, 'idle');
    turn(c, i, IN[k]);
  });
  if (stopped && t > 6.4 && mark(c, 'lift/stops')) c.act({ signal: 'lift/stops' });
  if (t > 11.2 && mark(c, 'lift/chest')) c.act({ signal: 'lift/chest' });
  if (looks && !down && mark(c, 'lift/looks')) c.act({ signal: 'lift/looks' });
  if (down && mark(c, 'lift/lamp')) c.act({ signal: 'lift/lamp' });
  if (t > 17 && mark(c, 'lift/knock')) c.act({ signal: 'lift/knock' });
  // He looks straight up through the grating. Whoever keeps still is a sack of flour.
  const loud = living(c).some((p) => aboard(c, p) && (c.posture(p.id) === 'fire' || c.posture(p.id) === 'melee' || (looks && (down ? stuck > 6 : t > LOOK[0] + 0.7) && Math.hypot(p.velocity[0], p.velocity[2]) > (p.stance === 'crouch' ? crept(1.6) : 0.8))));
  if (loud && ((t > 6.4 && t < 21) || (since(c, 'lift/face') >= 0 && t < JAM) || (stuck >= 0 && stuck < 12))) hears(c, men);
}
/** They run out from under it and one of them lets go of the brake. It is not a long way, but it is a quick one. */
function hears(c: C, men: number[]) {
  if (!mark(c, 'lift/heard')) return;
  c.act({ signal: 'lift/heard' });
  c.act({ weaponsLowered: false });
  men.forEach((i, k) => {
    if (i < 0) return;
    pose(host(c), i, 'join');
  });
}

export function liftTalk(c: C) {
  // Whoever is further down already has lost nothing, and has no lift to look at.
  const t = since(c, 'stairs/gone'), him = since(c, 'guard/follows') >= 0, there = living(c).some((p) => floorOf(p) === 5);
  if (there && t > 1.6 && t < 8 && calm(c, 0) && mark(c, 'said/stairs')) c.act(lines.stairs);
  if (t > 5 && calm(c, 1.5) && since(c, 'lift/go') < 0 && there && mark(c, 'said/lift')) c.act(him ? lines.lift : lines.liftAlone);
  if (there && t > 9.5 && (calm(c, 2.5) || t > 18) && wanted(c) && !loaded(c) && mark(c, 'said/heavy')) c.act(lines.heavy);
  if (since(c, 'lift/go') > 1.2 && mark(c, 'said/hush')) c.act(him ? lines.hush : lines.hushAlone);
  if (riding(c) && since(c, 'lift/heard') < 0 && c.piece('car') > 24.5 && mark(c, 'said/chest')) c.act(lines.chest);
  if (since(c, 'lift/jam') > 0.7 && jam(c) && mark(c, 'said/jam')) c.act(lines.jam);
  if (since(c, 'lift/heard') > 0.2 && mark(c, 'said/caught')) c.act(lines.caught);
}
