import type { MissionContext } from '../../../src/sim/mission.ts';
import { pose } from '../../../src/sim/roles.ts';
import { newMotion } from '../../../src/shared/movement.ts';
import type { PlayerState, Vec3 } from '../../../src/shared/types.ts';
import { wound } from '../../../src/sim/combat.ts';
import { crept } from '../../../src/shared/stride.ts';
import { eachSoldier, host, mark, since } from '../06-home-court/host.ts';
import { building, CAUGHT, FAR, CLINGS, JAM, floorOf, inTower, levels, LIFTDOORS, RIDE, SHAFT, spot, STOP, storey, TO } from './places.ts';
import { stay, turn, walk } from './life.ts';
import { lines } from './lines.ts';
import { calm } from './voice.ts';
import { freeze } from './people.ts';
import { drop, living } from './tower.ts';
import { hanging, LAST } from './cloth.ts';

// Three stones too many. What they take on five, four and three is the stairs, and the only thing that still goes down is the lift the
// Guild has hung on a rope, with a basket of trebuchet stones on the other end. They ride on its roof, and on four somebody loads it.
type C = MissionContext;
export const LOADS = ['load0', 'load1'];
/** Where the bales stand, in tower metres: at the far end of the red floor. */
export const BALES: [number, number][] = [[6.4, 2], [7.4, 4.3]];
/** And where they have to go, right in front of the shaft. */
export const LOADING: [number, number] = [SHAFT.x, 1];
/** Seconds until the house begins to help, between two hits, how long it slides, and how far, in metres. */
const HELPS = 9, EVERY = 4.5, SLIDES = 0.8, SLIP = 2.2;
/** That near it goes on. */
export const NEAR = 1.6;
/** Seconds in which somebody can take a third roll to a window. */
const THIRD = 20;
const PIECES = ['car', 'stones'];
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
  if (cut(c) || times < LAST - 1 || since(c, 'cloth/done') < 2.4 || living(c).some(onStairs)) return;
  if (times < LAST && (since(c, 'cloth/done') < THIRD || hanging(c))) return;
  // Somebody on four would be shut in there. The marker calls him up, and if he will not come he keeps the flight above him.
  const four = living(c).some((p) => floorOf(p) === 4), top = four ? levels[3] : levels[4];
  if ((four && since(c, 'cloth/done') < 22) || !mark(c, 'stairs/gone')) return;
  const w = host(c).world;
  eachSoldier(c, (i, X, Y, Z) => { const [x, y] = inTower(X, Z), n = storey(Y); if (n >= 3 && Y < top - 0.3 && y < -1 && y > -8.4 && ((x > -9.3 && x < -4.9) || (x > -1.1 && x < 3.3))) wound(host(c), i, 1e4, [0, -6, 0], 'fall'); });
  drop(c, w.boxes.filter((q, i) => q.b === building && q.owner === i && q.panel.kind === 'stair' && q.panel.center[1] > levels[2] + 0.3 && q.panel.center[1] < top - 0.3 && inTower(q.panel.center[0], q.panel.center[2])[0] < 12).map((q) => q.id));
  c.act({ signal: 'stone/hit' });
  c.act({ signal: 'five/stairs' });
  if (!four) for (const piece of ['landing0', 'landing1']) c.act({ piece, do: 'start' });
  c.act({ collapse: LIFTDOORS[5] });
}

/** Bales that have to go on so that the car is heavier than the stones. Three and more weigh something themselves. */
export const wanted = (c: C) => (c.players.length > 2 ? 1 : 2);
const loaded = (c: C) => LOADS.filter((id) => c.used(id)).length >= wanted(c);
export function liftGoal(c: C): string | Vec3 | null {
  if (riding(c)) return jam(c) ? spot(5, SHAFT.x, SHAFT.middle + 0.9, -CAUGHT) : null;
  if (since(c, 'lift/down') >= 0) return 'surgeon';
  if (!cut(c)) return 'loom';
  // Whoever has hold of one is sent to the shaft with it, everybody else to the next one.
  const ids = LOADS.filter((id) => !c.used(id)), next = ids.find((id) => !living(c).some((p) => p.dragging === id));
  return loaded(c) ? 'lift' : next === undefined || living(c).every((p) => p.dragging !== undefined) ? spot(5, ...LOADING) : [...c.prop(next)!.position];
}

export function lift(c: C) {
  stairs(c);
  const prop = (id: string, active: boolean) => { const q = c.prop(id); if (q && !c.used(id) && q.active !== active) c.act({ setProp: id, active }); };
  const here = living(c).some((p) => floorOf(p) === 5), ready = cut(c) && since(c, 'lift/go') < 0;
  for (const id of LOADS) prop(id, ready && here && !loaded(c));
  if (ready && here && !loaded(c)) slide(c);
  prop('brake', ready && loaded(c) && living(c).some((p) => aboard(c, p)));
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
  for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.pose[i] && !v.engine[i] && v.y[i] > levels[3] - 0.5 && Math.hypot(...inTower(v.x[i], v.z[i])) < 24 && !c.looks([v.x[i], v.y[i] + 1.4, v.z[i]], 30)) c.retire(v.id[i]);
}
/** It does not leave without anybody. Whoever dawdles is pulled on by the collar. */
function board(c: C) {
  mark(c, 'lift/ready');
  const out = living(c).filter((p) => !aboard(c, p)), waits = since(c, 'lift/ready');
  if (out.length && waits < 9) return;
  out.forEach((p, i) => pull(c, p, spot(5, SHAFT.x - 0.9 + 0.6 * i, SHAFT.front - 1.2, 0.06)));
  mark(c, 'lift/go');
  c.act({ signal: 'lift/go' });
  for (const piece of [...PIECES, 'gate']) c.act({ piece, do: 'start' });
  // Nobody comes after them in there, and they do not shoot at each other through a grating.
  c.act({ weaponsLowered: true });
  c.act({ director: false });
}
function pull(c: C, p: PlayerState, at: Vec3) {
  p.position = at;
  p.velocity = [0, 0, 0];
  p.stance = 'crouch';
  p.motion = newMotion();
  delete p.stunt;
  delete c.counters['air/' + p.id];
}

const TWO = [0, 1].map((k) => 'lift/loader/' + k), IN: [number, number][] = [[-3.7, -2.9], [-2.3, -2.7]], EDGE: [number, number] = [-3.5, -1], OUT: [number, number][] = [[-4.6, 3.6], [-1.4, 3.8]];
const who = (c: C, k: number) => {
  const a = host(c).s.army, code = a.groups.indexOf(TWO[k]);
  if (code >= 0) for (let i = 0; i < a.view.count; i++) if (a.group[i] === code) return a.hp[i] > 0 ? i : -1;
  return -1;
};
/** The gate is shut. A body that walks against it would be pushed out on whichever side is nearer, so they are kept on this one. */
function keep(c: C) {
  for (const p of living(c)) {
    const [x, y] = inTower(p.position[0], p.position[2]), up = p.position[1] - (levels[4] - depth(c));
    if (p.stunt || Math.abs(x - SHAFT.x) > SHAFT.half + 0.3 || Math.abs(up) > 2.4 || y > SHAFT.front + 0.9 || y < SHAFT.middle - 0.6) continue;
    const X = Math.max(SHAFT.x - SHAFT.half + 0.42, Math.min(SHAFT.x + SHAFT.half - 0.42, x)), Y = Math.max(SHAFT.middle + 0.5, Math.min(SHAFT.front - 0.55, y));
    if (X === x && Y === y) continue;
    [p.position[0], , p.position[2]] = spot(5, X, Y);
    p.velocity[0] = p.velocity[2] = 0;
  }
}
function ride(c: C) {
  keep(c);
  const t = c.piece('car'), fast = since(c, 'lift/heard') >= 0, guard = c.person('guard');
  if (t > 0.1 && mark(c, 'lift/doors')) {
    c.act({ collapse: LIFTDOORS[4] });
    TWO.forEach((group, k) => c.act({ spawn: { unit: k ? 'levy' : 'engineer', at: spot(4, ...OUT[k]), group, fixed: true, pose: 'work', yaw: TO.back } }));
  }
  // Whoever was after them on four, five and six has lost them. Nobody looks into a lift shaft.
  if (!fast) {
    const { army: a } = host(c).s, v = a.view;
    for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.pose[i] && !v.engine[i] && v.y[i] > levels[3] - 0.5 && Math.abs(v.x[i] - spot(5, -3, -2)[0]) < 22 && Math.abs(v.z[i] - spot(5, -3, -2)[2]) < 22) {
      freeze(c, i);
    }
  }
  // He stands beside them, wherever that is by now.
  if (guard && since(c, 'guard/follows') >= 0) {
    guard.mode = 'wait';
    guard.position = spot(5, SHAFT.x + 1.2, SHAFT.front - 2.7, -depth(c));
  }
  if (!fast && t < ENDS) loaders(c, t);
  if (!fast) caught(c, t);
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
  for (const group of TWO) { const i = who(c, TWO.indexOf(group)); if (i >= 0 && !fast) c.retire(host(c).s.army.view.id[i]); }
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
  if (loud && ((t > 6.4 && t < 21) || (stuck >= 0 && stuck < 12))) hears(c, men);
}
/** They run out from under it and one of them lets go of the brake. It is not a long way, but it is a quick one. */
function hears(c: C, men: number[]) {
  if (!mark(c, 'lift/heard')) return;
  c.act({ signal: 'lift/heard' });
  c.act({ weaponsLowered: false });
  men.forEach((i, k) => {
    if (i < 0) return;
    const v = host(c).s.army.view;
    [v.x[i], v.y[i], v.z[i]] = spot(4, OUT[k][0], -0.6, 0.02);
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
