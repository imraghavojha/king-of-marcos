import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import { turnTo } from '../../../src/sim/lure.ts';
import { anim } from '../../../src/sim/state.ts';
import { poses } from '../../../src/sim/roles.ts';
import { Button } from '../../../src/shared/types.ts';
import { UNITS } from '../../../src/shared/constants.ts';
import { wound } from '../../../src/sim/combat.ts';
import { GATES, onRing, PADS, RING, ringed } from './camp.ts';
import { BEAT, moment } from './moment.ts';
import { topple as recover } from '../../../src/shared/bodies.ts';
import { newMotion } from '../../../src/shared/movement.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { settle } from '../06-home-court/solid.ts';
import { areas, bowl, doors, east, local, north, outside, south } from './places.ts';
import { beside, champion, enter, watch } from './champion.ts';
import { audience, comes, descends, releaseGaze } from './king.ts';
import { circling, doors as doorways, endCharges, rider } from './riders.ts';
import { arrive, dismiss, file, letIn, station, type Through } from './waits.ts';
import { rolls, solid } from './siege.ts';
import { guardOf } from '../../../src/sim/pressure.ts';
import { clear, crowd, hush, please, stampede, turning, won } from './crowd.ts';
import { idle } from './idle.ts';
import { lines } from './lines.ts';

// The evening. It runs every tick, whichever act the players have walked into, and reads the world instead of a script:
// a round is over when nobody in it is left, the evening is over when something has broken it.

const CAVALRY = UNITS.indexOf('cavalry'),
  FLEES = poses.indexOf('flee'),
  GUARD = poses.indexOf('guard');
const say = (ctx: MissionContext, line: Action) => ctx.act(line);
const cue = (ctx: MissionContext, signal: string) => ctx.act({ signal });
/** True once, when a mark is this many seconds old. */
const due = (ctx: MissionContext, key: string, from: string, seconds: number) => {
  const t = since(ctx, from);
  return t >= seconds && mark(ctx, key);
};
const heard = (ctx: MissionContext, signal: string) =>
  host(ctx).events.some((e) => e.type === 'mission' && e.phase === signal);
const men = (ctx: MissionContext, unit: UnitId, at: Vec3, group: string, count = 1, yaw = east) =>
  ctx.act({ spawn: { unit, at, group, count, yaw, contingent: 'household' } });

export type Cause = 'breaker' | 'show' | 'box' | 'prisoners' | 'crowd' | 'champion' | 'left' | 'mast' | 'clock';
const CAUSES: Cause[] = ['breaker', 'show', 'box', 'prisoners', 'crowd', 'champion', 'left', 'mast', 'clock'];

/** Whatever it was, it cannot be put back. */
export function breakOut(ctx: MissionContext, cause: Cause) {
  if (!mark(ctx, 'broken')) return;
  releaseGaze(ctx);
  ctx.counters.cause = CAUSES.indexOf(cause);
  // Broken before its time, the evening does not end. It is all let loose together, with the doors shut.
  if ((ctx.counters.round ?? 0) < 4) ctx.counters.early = 1;
  cue(ctx, 'evening/breaks');
  cue(ctx, 'break/' + cause);
  hush(ctx, 0);
  // Broken early, the riders are let loose with everything else. The others who were waiting for their turn go home.
  dismiss(ctx, 9, ctx.counters.early ? 'r2' : undefined);
  if (cause === 'breaker') say(ctx, lines.dark);
  else if (cause === 'show') say(ctx, lines.early);
}
/** Seconds from the break until nothing but the tower is left. An early break has to be lived through first. */
const burnsAt = (ctx: MissionContext) => (ctx.counters.early ? 105 : 5);

// --- Below ---------------------------------------------------------------------------------------------------------

export const PRISONERS: [string, number, number][] = [
  ['ours/1', 67.9, 16.25], ['ours/2', 64.4, 12], ['ours/3', 62.2, 16.4], ['ours/4', 68.3, 12.4], ['ours/5', 65.2, 16.5], ['ours/6', 62, 11.7],
];
export const OTHERS: [string, number, number][] = [
  ['far/1', 63.6, 31], ['far/2', 66.4, 34.2], ['far/3', 67.8, 30.4], ['far/4', 62.6, 34.2],
];

export function untie(ctx: MissionContext) {
  if (!mark(ctx, 'untied')) return;
  ctx.act({ weaponsLowered: false });
  ctx.act({ setProp: 'cut', active: false });
}
function openGate(ctx: MissionContext) {
  if (!mark(ctx, 'gate')) return;
  ctx.act({ setProp: 'bars', active: false });
  cue(ctx, 'gate/opens');
}

function openMouth(ctx: MissionContext) {
  if (!mark(ctx, 'mouth')) return;
  ctx.act({ setProp: 'mouth', active: false });
  cue(ctx, 'mouth/opens');
}

export function below(ctx: MissionContext) {
  const c = ctx.counters;
  if (mark(ctx, 'woke')) cue(ctx, 'film/below');
  const t = since(ctx, 'woke');
  if (heard(ctx, 'hands/free')) untie(ctx);
  if (heard(ctx, 'bars/rattle')) c.rattles = (c.rattles ?? 0) + 1;
  // Somebody who has been through it.
  if (t > 3 && (t > 9 || ctx.near('oldHand', 4)) && mark(ctx, 'talk')) say(ctx, lines.noise);
  if (due(ctx, 'talk/3', 'talk', 9)) say(ctx, lines.long);
  // Above them somebody else's turn ends.
  if (c.gate === undefined && t > 24 && mark(ctx, 'walter')) {
    cue(ctx, 'below/roar');
    say(ctx, lines.walter);
  }
  // The herald calls when he is ready, or the guard has had enough of the noise.
  if (c.gate === undefined) {
    if (c.rattles) {
      // First they rattle, and one sees it. Whoever goes on does not have to wait.
      mark(ctx, 'shaken');
      if (c.rattles > 1 || since(ctx, 'shaken') > 0.7) openGate(ctx);
    } else if (t > 38) {
      say(ctx, lines.bring);
      openGate(ctx);
    }
  }
  // Whoever comes up to the turn is taken through it: the sentry there goes ahead with his lantern and waits by the boards.
  if (c.gate !== undefined && ctx.players.some((p) => { const [x, y, z] = local(p.position); return p.health > 0 && x > 51 && y < 3 && z > 38; }) && mark(ctx, 'led')) cue(ctx, 'way/leads');
  if (c.gate !== undefined && c.tunnel === undefined && since(ctx, 'gate') > 5 && ctx.near('cell', 7) && mark(ctx, 'said/passage')) say(ctx, lines.walk);
  // By the boards he looks at whoever comes up to him, says what is what, and makes room. Not into another sentence, and each of the two once.
  if (c.led !== undefined && since(ctx, 'led') > 9 && ctx.players.some((p) => { const [x, y, z] = local(p.position); return p.health > 0 && y < 2 && Math.hypot(x - 43.6, z - 45.9) < 3.6; })) {
    if (c.mouth === undefined ? since(ctx, 'tunnel') > 4 && mark(ctx, 'guard/back') : since(ctx, 'mouth') > 1.6 && mark(ctx, 'guard/straight')) {
      cue(ctx, 'guard/speaks');
      say(ctx, c.mouth === undefined ? lines.stepBack : lines.straight);
    }
  }
  // The queue shuffles. What is waiting for it can be heard, and comes down as dust.
  for (const at of [15, 32]) if (c.gate !== undefined && c.mouth === undefined && since(ctx, 'gate') > at && mark(ctx, 'roar' + at)) cue(ctx, 'below/roar');
  // From whichever side somebody came into it.
  if (c.gate !== undefined && (ctx.near('tunnelStart', 3.4) || ctx.players.some((p) => p.health > 0 && inTunnel(p.position))) && mark(ctx, 'tunnel')) {
    cue(ctx, 'film/tunnel');
    cue(ctx, 'mouth/wait');
  }
  // Ten seconds in the dark behind it, with everybody else's breath. Then it goes up at once.
  if ((since(ctx, 'tunnel') > 10 || since(ctx, 'gate') > 32 || heard(ctx, 'mouth/shove')) && c.gate !== undefined) openMouth(ctx);
  if (c.untied === undefined && ctx.players.some((p) => p.health > 0 && inTunnel(p.position))) {
    say(ctx, lines.hands);
    cue(ctx, 'hands/cut');
    untie(ctx);
  }
}
const inTunnel = (at: Vec3) => {
  const [x, y, z] = local(at);
  return x < 51 && x > 38 && y < 2 && Math.abs(z - 46) < 3;
};
/** The far cell can be opened at any time. They are sensible people and wait for the right moment. */
function prisoners(ctx: MissionContext) {
  const c = ctx.counters;
  if (heard(ctx, 'far/open') && mark(ctx, 'freed')) {
    if (c.broken === undefined) say(ctx, lines.freed);
    please(ctx, 'blow', 0.5);
  }
  // They have said it themselves: they go when the players go, and that is not in the middle of anybody's fight. A kindness
  // never costs the evening. They are out of the cell when it breaks, and that is what it is worth.
  if (c.midnight === undefined || ctx.tick % 15) return;
  let near = false;
  for (const [k, [id]] of [...PRISONERS, ...OTHERS].entries()) {
    const h = ctx.person(id);
    if (!h) continue;
    // With the gates open they can find their own way to the yard. Stagger the two
    // files so an empty cell stops calling someone back into the burning stadium.
    // The clicker's lamp, held up at the door (life.ts), brings them at once.
    if (ctx.id === 'Out' && h.mode === 'wait' && since(ctx, 'leaving') > (c['count/lamp'] === undefined ? 8 : 1) + k * 0.65 && mark(ctx, 'yard/' + id)) {
      ctx.act({ person: id, to: bowl(84 + k % 2 * 1.3, 39.5 - Math.floor(k / 2) * 1.25), pace: 'run' });
      continue;
    }
    if (h.mode === 'wait' && c['yard/' + id] === undefined && ctx.near(h.position, 15)) {
      ctx.act({ person: id, mode: 'follow' });
      near = true;
    }
  }
  // Once one cell is following, name the other only while somebody
  // still waits there. A partial pickup in both cells is not a new turn.
  if (c.met !== undefined && c['said/otherCell'] === undefined) {
    const waitingIn = (group: typeof PRISONERS) => group.some(([id]) => ctx.person(id)?.mode === 'wait');
    if (waitingIn(PRISONERS) !== waitingIn(OTHERS) && waiting(ctx) && mark(ctx, 'said/otherCell')) say(ctx, lines.otherCell);
  }
  if (near) mark(ctx, 'met');
  else if (c.met === undefined && since(ctx, 'tm/done') > 4 && mark(ctx, 'said/them')) say(ctx, lines.them);
}

// --- The bowl ------------------------------------------------------------------------------------------------------

const LONGEST = [0, 80, 90, 92, 130];
const BREATH = 9;

/** A boy with a bucket. Nobody pays to watch the next one be short. It also keeps a checkpoint from saving a dying man. */
function water(ctx: MissionContext) {
  const { players, kit } = host(ctx).s;
  cue(ctx, 'moment/water');
  players.forEach((p, i) => {
    // The water reaches him where he fell. Keep his ground contact through the rise.
    if (p.health <= 0) {
      p.motion = newMotion();
      recover(p, 36, false);
      p.stance = 'dive';
      kit[i].rescue = 0;
      host(ctx).events.push({ type: 'playerRevived', player: p.id, by: null });
    }
    p.health = Math.max(p.health, 85);
    kit[i].self = true;
  });
}
function stiffen(ctx: MissionContext, name: string, health: number) {
  const a = host(ctx).s.army,
    group = a.groups.indexOf(name);
  for (let i = 0; i < a.view.count; i++)
    if (a.group[i] === group && a.hp[i] > 0) {
      a.hp[i] = (health * a.hp[i]) / a.max[i];
      a.max[i] = health;
    }
}
function goal(ctx: MissionContext) {
  const { objective } = host(ctx).s, c = ctx.counters;
  if (objective?.id !== 'The bowl') return;
  if (c.broken !== undefined) objective.goal = c.early ? 'Survive the riot' : undefined;
  else if (c['over/' + c.round] !== undefined || c.yield !== undefined) objective.goal = undefined;
  else if (c.round === 4) objective.goal = c['champion/foot'] === undefined ? 'Unhorse the Champion' : 'Strike after he swings';
  else if (c.round === 3) {
    const left = Number(!!ctx.prop('lashing0')?.active) + Number(!!ctx.prop('lashing1')?.active);
    objective.goal = left === 2 ? 'Cut both lit ropes' : left ? 'Cut the last rope' : c['tower/down'] === undefined ? 'Stop the siege tower' : undefined;
  } else if (c.round === 2) objective.goal = 'Unhorse the riders';
  else objective.goal = c['r1/c'] === undefined ? 'Fight the levy' : 'Defeat Sir Anselm';
}
function begin(ctx: MissionContext, round: number) {
  ctx.counters.round = round;
  goal(ctx);
  ctx.players.forEach((p) => delete ctx.counters['fell/' + p.id]);
  mark(ctx, 'r' + round);
  cue(ctx, 'round/' + round);
  // Whoever is still waiting for a round that is over.
  dismiss(ctx, round);
  // From here on somebody who has gone looking can end it.
  if (round === 1) for (const id of ['wire', 'mastWinch']) ctx.act({ setProp: id, active: true });
  if (round > 1) {
    water(ctx);
    ctx.act({ checkpoint: true });
  }
  if (round === 1) {
    ctx.act({ group: 'r1', pose: 'join' });
    say(ctx, lines.first);
    // Hungry, barefoot and holding it by the wrong end.
    stiffen(ctx, 'r1', 46);
  } else if (round === 2) {
    say(ctx, lines.saddles);
    ctx.act({ reward: 'heal', at: clear(ctx, 24, 50) });
  } else if (round === 3) {
    if (ctx.counters['tower/down'] === undefined) {
      say(ctx, lines.tower);
      cue(ctx, 'tower/rolls');
      mark(ctx, 'tower/rolls');
      ctx.act({ group: 'tower', pose: 'join' });
      // Green oak, and a great deal of rope.
      stiffen(ctx, 'tower', 1700);
      letIn(ctx, 'r3/a');
    }
    ctx.act({ reward: 'propane', at: clear(ctx, 33, 30) });
    ctx.act({ reward: 'poleaxe', at: clear(ctx, 30.4, 43) });
    ctx.act({ reward: 'heal', at: clear(ctx, 31, 24) });
  } else {
    ctx.act({ setProp: 'life/bet', active: false });
    say(ctx, lines.champion);
    cue(ctx, 'champion/enters');
    // The field is his. Everybody else who still has something in his hand goes home, wherever he is.
    const { army } = host(ctx).s,
      busy = new Set<number>();
    for (let i = 0; i < army.view.count; i++) if (army.hp[i] > 0 && !army.view.pose[i] && !army.view.engine[i]) busy.add(army.group[i]);
    for (const k of busy) if (!/^(champion|line|marshal|king|escort|tower)/.test(army.groups[k])) ctx.act({ group: army.groups[k], pose: 'flee' });
    // If it still stands, it stands there from now on, and its crew looks at him like everybody else.
    if (ctx.alive('tower')) ctx.act({ group: 'tower', pose: 'work' });
    enter(ctx);
    letIn(ctx, 'squires');
    ctx.act({ reward: 'heal', at: clear(ctx, 24, 34) });
    ctx.act({ reward: 'heal', at: clear(ctx, 30, 10) });
    ctx.act({ reward: 'crossbow', at: clear(ctx, 31.5, 47) });
  }
}
/** Men nobody has planned with, through a gate of the ring and never over the fence. waits.ts has the ones who stand there and wait. */
const push = (ctx: MissionContext, group: string, units: UnitId[], through: Through) => file(ctx, units, through).forEach((m) => arrive(ctx, m, group));
/** A lineman's pad held up by somebody who is not afraid of it. A horse is. */
function pads(ctx: MissionContext) {
  const g = host(ctx),
    c = ctx.counters,
    a = g.s.army,
    v = a.view;
  PADS.forEach(([x, z], k) => {
    const at = bowl(x, z),
      who = ctx.players.findIndex((p) => p.health > 0 && Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) < 1.9),
      up = who >= 0 && !!(g.s.kit[who].frame.buttons & (Button.use | Button.crouch));
    if (up !== !!c['pad/' + k]) {
      if (up) c['pad/' + k] = 1;
      else delete c['pad/' + k];
      cue(ctx, (up ? 'pad/up' : 'pad/down') + k);
    }
    if (!up) return;
    for (let i = 0; i < v.count; i++) {
      if (!(a.hp[i] > 0) || !(v.flags[i] & 8 || v.unit[i] === CAVALRY) || Math.hypot(v.x[i] - at[0], v.z[i] - at[2]) > 3.1) continue;
      cue(ctx, 'pad/hit' + k);
      wound(g, i, a.boss[i] ? 390 : a.hp[i], [Math.sin(v.yaw[i]) * -6, 6, Math.cos(v.yaw[i]) * -6], 'crush');
    }
  });
}

/** Drain covers in the turf. The Guild has a dog and six metres of chain under each. */
export const COVERS: [number, number][] = [[17, 14], [22, 41], [8, 49], [-2, 24], [0, 39], [25, 26]];
const CHAIN = 6;
function trapdoors(ctx: MissionContext) {
  const c = ctx.counters,
    a = host(ctx).s.army,
    v = a.view;
  // A chain is a rule: a circle, and nothing outside it.
  COVERS.forEach(([x, z], k) => {
    const group = a.groups.indexOf('chain/' + k);
    if (group < 0) return;
    const [X, , Z] = bowl(x, z);
    for (let i = 0; i < v.count; i++) {
      if (a.group[i] !== group || !(a.hp[i] > 0)) continue;
      const dx = v.x[i] - X,
        dz = v.z[i] - Z,
        d = Math.hypot(dx, dz);
      if (d <= CHAIN) continue;
      v.x[i] = X + (dx / d) * CHAIN;
      v.z[i] = Z + (dz / d) * CHAIN;
      // At the end of it he stands and shouts.
      if (v.anim[i] !== anim.attackLow && !a.stun[i]) v.anim[i] = anim.brace;
    }
  });
  const fighting = c.round === 4 && c.broken === undefined && c.yield === undefined && c['champion/dead'] === undefined;
  if (c.cover !== undefined) {
    // The lid takes 21 ticks. As it clears, the dog springs up out of the open square: standing on its lip all at once he came from nowhere.
    // The floor is closed under the picture of the hole, so his way up is given here and nobody's feet are asked.
    const left = c.coverAt - ctx.tick, rise = 12, group = 'chain/' + c.cover;
    if (left > rise) return;
    const [x, z] = COVERS[c.cover], at = bowl(x, z);
    if (left === rise && fighting) {
      ctx.act({ spawn: { unit: 'dog', at, group, contingent: 'guild', fixed: true, pose: 'guard' } });
    }
    const code = a.groups.indexOf(group);
    for (let i = 0; i < v.count; i++) {
      if (code < 0 || a.group[i] !== code || a.hp[i] <= 0 || a.thrown[i]) continue;
      const t = 1 - Math.max(0, left) / rise;
      v.x[i] = at[0];
      v.z[i] = at[2];
      v.y[i] = host(ctx).world.groundHeight(at[0], at[2], at[1] + 0.4) - 0.88 * (1 - t) ** 2 + 0.12 * Math.sin(Math.PI * t);
      a.vy[i] = 0;
      // Somebody stands right beside the hole: he still comes out of it first.
      if (left > 0 && !v.pose[i]) v.pose[i] = GUARD;
    }
    if (left > 0) return;
    if (!ctx.alive(group)) { delete c.cover; return; }
    if (!c['tame/' + c.cover]) ctx.act({ group, pose: fighting ? 'join' : 'flee' });
    cue(ctx, 'dog/' + c.cover);
    delete c.cover;
    return;
  }
  if (!fighting) return;
  const t = since(ctx, 'r4');
  if (t < 24 + (c.covers ?? 0) * 22 || (c.covers ?? 0) >= 6) return;
  // One after the other, whoever is on his feet.
  const up = ctx.players.filter((q) => q.health > 0),
    p = up[(c.covers ?? 0) % up.length];
  if (!p) return;
  // Always the one he is not looking at, and never one that is already open.
  let best = -1,
    least = Infinity;
  COVERS.forEach(([x, z], k) => {
    if (c['open/' + k]) return;
    const [X, , Z] = bowl(x, z),
      d = Math.hypot(X - p.position[0], Z - p.position[2]) || 1,
      facing = (-(X - p.position[0]) * Math.sin(p.yaw) - (Z - p.position[2]) * Math.cos(p.yaw)) / d,
      cost = facing * 12 + Math.abs(d - 5);
    if (cost < least) [best, least] = [k, cost];
  });
  c.covers = (c.covers ?? 0) + 1;
  c.cover = best;
  c.coverAt = ctx.tick + 32;
  c['open/' + best] = 1;
  cue(ctx, 'cover/' + best);
}

function finished(ctx: MissionContext, round: number): boolean {
  const t = since(ctx, 'r' + round),
    c = ctx.counters;
  // Nobody has to win it. Somebody who has already lost it once has to stand it for half as long.
  // On foot and on his knees he is not sent home by the clock: champion() finds an end of its own.
  if (t > LONGEST[round] * (host(ctx).s.director.recovering ? (round < 3 ? 0.5 : 0.65) : 1) && (round < 4 || (c['champion/foot'] === undefined && c.yield === undefined))) return true;
  if (round === 1) {
    // Four pushes from different gates, each made of something else, then one man who asks.
    const few = ctx.players.length;
    for (const [k, late] of [[1, 14], [2, 28], [3, 42]] as const) {
      const before = k === 1 ? 'r1' : 'r1/' + (k - 1);
      if (c['r1/' + k] !== undefined || since(ctx, before) < 12 || (t < late && ctx.alive('r1') > few)) continue;
      letIn(ctx, `r1/${k}`);
      mark(ctx, 'r1/' + k);
      cue(ctx, 'gate/west');
      break;
    }
    if (((since(ctx, 'r1/3') > 5 && ctx.alive('r1') === 0) || t > 56) && mark(ctx, 'r1/c')) {
      // "Alone, please." Whoever stands there by himself gets him by himself: the levy goes back through the gates.
      if (few === 1 && ctx.alive('r1')) ctx.act({ group: 'r1', pose: 'flee' });
      letIn(ctx, 'anselm');
      // Two good hits, for a man with a knife who has waited for his moment.
      stiffen(ctx, 'anselm', 48);
      say(ctx, lines.duel);
    }
    // It is over when he is down, and the others go home with him.
    return since(ctx, 'r1/c') > 3 && ctx.alive('anselm') === 0;
  }
  if (round === 2) {
    if (due(ctx, 'said/wheels', 'r2', 38) && (ctx.vehicle('truck')?.health ?? 0) > 0 && !ctx.players.some((p) => p.vehicle !== null)) say(ctx, lines.wheels);
    // Out of the dark on every side, a second apart. Nobody knows where to look.
    const more = Math.floor(ctx.players.length / 2);
    for (const [k, late, n] of [[0, 0, 3 + more], [1, 40, 4 + more]] as const) {
      const key = 'r2/w' + k;
      if (k && c[key] === undefined && since(ctx, 'r2/w' + (k - 1)) > 20 && (t > late || ctx.alive('r2') <= 1)) {
        mark(ctx, key);
        if (k === 1) letIn(ctx, 'r2/dogs');
      } else if (!k) mark(ctx, key);
      const age = since(ctx, key);
      for (let i = 0; i < n; i++) if (age >= i && age < i + 2 && mark(ctx, key + '/' + i)) rider(ctx, (i + k) % doorways, k, i);
    }
    circling(ctx);
    return since(ctx, 'r2/w1') > 7 && ctx.alive('r2') === 0;
  }
  if (round === 3) {
    // The Guild has forty metres to walk from its gate. The climbers run ahead of it, so that somebody comes at him while the tower still rolls.
    if (t > 3 && mark(ctx, 'r3/b')) letIn(ctx, 'r3/b');
    // Nobody else is let in while the ring is still full of them.
    if (t > 50 && ctx.alive('r3') < 6 + 2 * ctx.players.length && mark(ctx, 'r3/c')) letIn(ctx, 'r3/c');
    if (due(ctx, 'said/foot', 'tower/there', 1.5) && ctx.alive('tower')) say(ctx, lines.foot);
    // It is over when it is lying down. That has been said, so it has to be true.
    return since(ctx, 'tower/down') > 6;
  }
  squires(ctx);
  comes(ctx);
  return champion(ctx) && descends(ctx);
}

/** The tower can go over at any time in the evening, by anybody's hand. What it lands on is gone. */
function tower(ctx: MissionContext) {
  const g = host(ctx),
    a = g.s.army,
    v = a.view,
    c = ctx.counters;
  if (c['tower/down'] === undefined) {
    const group = a.groups.indexOf('tower');
    let i = -1;
    for (let j = 0; j < v.count; j++) if (a.group[j] === group && v.engine[j]) i = j;
    if (i < 0 || a.hp[i] > 0) return;
    mark(ctx, 'tower/down');
    // It goes over to its own right. vehicles/siege.ts draws the same fall.
    c['tower/x'] = v.x[i] + Math.cos(v.yaw[i]) * 6.5;
    c['tower/z'] = v.z[i] - Math.sin(v.yaw[i]) * 6.5;
    c['tower/y'] = v.y[i];
    ctx.act({ piece: 'guild', do: 'remove' });
    if (c['tower/there'] !== undefined) ctx.act({ piece: 'guildWreck', do: 'start' });
    cue(ctx, 'tower/falls');
    for (const id of ['lashing0', 'lashing1', 'knot0', 'knot1']) ctx.act({ setProp: id, active: false });
    hush(ctx, 1.4);
    return;
  }
  if (due(ctx, 'tower/landed', 'tower/down', 2.1)) {
    const at: Vec3 = [c['tower/x'], c['tower/y'] + 0.9, c['tower/z']];
    cue(ctx, 'tower/lands');
    if (c.broken === undefined && ctx.players.some((p) => p.health > 0)) ctx.act({ checkpoint: true });
    ctx.act({ blast: at, radius: 5.5, kind: 'boulder', damage: 170 });
    topple(ctx, at, 6);
    if (c.broken === undefined) please(ctx, 'tower');
  }
  if (c.broken === undefined && due(ctx, 'said/fell', 'tower/down', 5)) say(ctx, lines.fell);
}
/** Takes away the stadium's own panels around a point, never the ground they stand on. */
function topple(ctx: MissionContext, at: Vec3, radius: number) {
  const w = host(ctx).world,
    found = new Map<number, number[]>();
  for (const i of w.around(at[0], at[2], radius)) {
    const { b, id, panel, owner } = w.boxes[i] as (typeof w.boxes)[number] & { owner: number };
    if (owner !== i || w.hp[i] <= 0 || b >= 30000 || panel.surface === 'grass') continue;
    if (Math.hypot(panel.center[0] - at[0], panel.center[2] - at[2]) > radius || Math.abs(panel.center[1] - at[1]) > radius + 3) continue;
    if (panel.half[1] < 0.35 && panel.center[1] < at[1] - 0.4) continue;
    found.set(b, [...(found.get(b) ?? []), id]);
  }
  for (const [building, panels] of found) ctx.act({ collapse: building, panels: panels.slice(0, 16) });
}

/** The squires have their own work: they keep whoever is not his quarry busy. No net and no hook in his round. */
function squires(ctx: MissionContext) {
  const c = ctx.counters,
    t = since(ctx, 'r4');
  // The squire has carried it past everybody. Somebody has to say why.
  if (c['ch/choice'] && due(ctx, 'said/studied', 'r4', 7)) say(ctx, lines.studied);
  for (const [k, at] of [[1, 34], [2, 80]] as const)
    if (t > at && c.yield === undefined && ctx.alive('squires') < 1 && mark(ctx, 'squires/' + k)) letIn(ctx, `squires/${k}`);
}

/**
 * A fair arena. Whoever has just been struck by somebody he could not see is not struck again before he has turned
 * round, a heavy blow is followed by a breath, and nobody mobs a man who has been down twice and does not hit back.
 */
function fair(ctx: MissionContext) {
  const g = host(ctx),
    c = ctx.counters,
    a = g.s.army,
    v = a.view;
  // The marshals and the spears at the wall keep people out of the seats. What happens in the ring is none of their business:
  // each of them asks that of the one in front of him, so one friend on the stairs does not open fire on three in the ring.
  // They keep the bow wound meanwhile. Set back to winding, they did nothing else for half a round.
  if (c.broken === undefined && ctx.tick % 10 === 0) {
    const inside = g.s.players.map((p) => p.health <= 0 || ringed(local(p.position)[0], local(p.position)[2]) < 1.25);
    for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && (inside[g.crowd.near[i]] ?? true) && /^(marshal|line)\//.test(a.groups[a.group[i]] ?? '')) a.aimAfter[i] = Math.max(a.aimAfter[i], ctx.tick + 25);
  }
  // Its foot is where it is weak, and where everybody has been told to go. It has no arms down there.
  for (let i = 0; i < v.count; i++)
    if (v.engine[i] && a.hp[i] > 0 && ctx.players.some((p) => p.health > 0 && Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]) < 4.5)) a.delay[i] = Math.max(a.delay[i], 20);
  for (const e of g.events) {
    if (e.type === 'playerDowned') {
      c['fell/' + e.player] = (c['fell/' + e.player] ?? 0) + 1;
      // The second of them on the grass, and the whole stand is on its feet. They all look up at it, and the others get to their friends.
      if (c.broken === undefined && ctx.players.length > 2 && ctx.players.filter((p) => p.health <= 0).length === 2)
        for (const p of g.s.players) if (p.health > 0) {
          const guard = guardOf(g, p);
          guard.strike = Math.max(guard.strike, ctx.tick + 150);
          guard.shot = Math.max(guard.shot, ctx.tick + 150);
        }
    }
    if (e.type !== 'playerHurt') continue;
    const p = g.s.players[g.playerIndex(e.player)];
    if (!p) continue;
    // It is a show. In the first round nobody has been told to kill them, and in the second only the horses have not been told.
    // Three and four have each other: they get less than half of that back.
    const held = c.broken !== undefined ? 0 : ([0, 0.6, 0.55, 0.5, 0.4][c.round ?? 0] ?? 0) * (ctx.players.length > 2 ? 0.4 : 1);
    if (held && p.health > 0) p.health = Math.min(100, p.health + Math.floor(e.amount * held));
    const ahead = (x: number, z: number) => {
        const X = x - p.position[0],
          Z = z - p.position[2];
        return (-X * Math.sin(p.yaw) - Z * Math.cos(p.yaw)) / (Math.hypot(X, Z) || 1) > 0.5;
      },
      blind = !ahead(e.from[0], e.from[2]),
      guard = guardOf(g, p),
      rest = (c['fell/' + p.id] ?? 0) >= 2 ? 110 : blind ? 90 : e.amount >= 20 ? 60 : 24;
    guard.strike = Math.max(guard.strike, ctx.tick + rest);
    // The same for bolts, and longer: whoever has been hit from somewhere has to be able to find out from where.
    if (blind || rest >= 100) guard.shot = Math.max(guard.shot, ctx.tick + 120);
    if (!blind && rest < 100) continue;
    for (let i = 0; i < v.count; i++) {
      if (!a.wind[i] || v.engine[i] || a.boss[i] || Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) > 7 || (rest < 100 && ahead(v.x[i], v.z[i]))) continue;
      a.wind[i] = 0;
      a.delay[i] = Math.max(a.delay[i], 45);
    }
  }
}

/** Water, paint and rolled-up shirts. A horse has not been told about any of them. */
function tricks(ctx: MissionContext) {
  const c = ctx.counters;
  const wet = heard(ctx, 'sprinkler/a') || heard(ctx, 'sprinkler/b'),
    paint = heard(ctx, 'striper/burst'),
    shirt = heard(ctx, 'cannon/fire');
  if (wet || paint) {
    c.balk = ctx.tick + 150;
    if (ctx.alive('r2')) {
      ctx.act({ group: 'r2', pose: 'guard' });
      cue(ctx, 'horses/balk');
      if ((c.balks = (c.balks ?? 0) + 1) < 3) please(ctx, 'balk');
    }
  }
  if (c.balk && ctx.tick >= c.balk) {
    delete c.balk;
    if (c.broken === undefined || c.midnight === undefined) ctx.act({ group: 'r2', pose: 'join' });
  }
  if (shirt && (c.shirts = (c.shirts ?? 0) + 1) <= 4) please(ctx, 'crash', 0.6);
  // A goalpost coming down is always worth looking at.
  for (const e of host(ctx).events) {
    if (e.type !== 'panelBreak') continue;
    const [x, , z] = local(e.point);
    const end = Math.abs(x) < 4 ? (Math.abs(z + 29) < 4 ? 'north' : Math.abs(z - 83) < 4 ? 'south' : '') : '';
    if (!end || !mark(ctx, 'goal/' + end)) continue;
    cue(ctx, 'goalpost/' + end);
    if (c.broken === undefined) please(ctx, 'crash');
  }
}

/** He came to be entertained and he has a kingdom to think of. Reaching him is king.ts; an arrow is something else. */
function king(ctx: MissionContext) {
  const c = ctx.counters;
  if (c['king/gone'] !== undefined) return;
  const [kx, ky, kz] = areas.throne.center;
  const shot = ctx.projectiles.some(
    (m) => !m.enemy && Math.hypot(m.position[0] - kx, m.position[1] - ky - 1, m.position[2] - kz) < 7,
  );
  if (!shot && c.midnight === undefined) return audience(ctx);
  releaseGaze(ctx);
  mark(ctx, 'king/gone');
  cue(ctx, 'king/leaves');
  if (c.midnight !== undefined) return;
  say(ctx, lines.king);
  hush(ctx, 5);
  ctx.act({ group: 'king', pose: 'join' });
  please(ctx, 'insult');
  // He goes up to the glass, and it goes on without him. A stray bolt does not end the Champion's fight.
  cue(ctx, 'king/press');
}

/** Sitting it out in a passage. Whoever is sent in comes from the end he is not looking at. */
function hiding(ctx: MissionContext) {
  const c = ctx.counters,
    alive = ctx.players.filter((p) => p.health > 0);
  if (!alive.length || alive.some((p) => local(p.position)[0] < 38)) {
    c.hid = ctx.tick;
    return;
  }
  c.hid ??= ctx.tick;
  if (ctx.tick - c.hid < 25 * 30) return;
  c.hid = ctx.tick;
  cue(ctx, 'hounds/loose');
  const from = local(alive[0].position)[2] > 20 ? 'tunnelA' : 'tunnelStart';
  ctx.act({ send: ['dog', 'dog'], from, contingent: 'orsola', group: 'hounds' });
}

/** He has gone down. In the early rounds, and for anybody who has already lost one, they are
 * told to stand back and let him get up. It is a show, and the evening has to go on. */
function count(ctx: MissionContext) {
  const c = ctx.counters,
    { army, kit, director } = host(ctx).s,
    v = army.view,
    down = ctx.players.length > 0 && ctx.players.every((p) => p.health <= 0);
  if (down && c.counting === undefined && ((c.round ?? 0) < 3 || c.midnight !== undefined || director.recovering > 0)) {
    c.counting = ctx.tick;
    c.standing = 0;
    c.falls = (c.falls ?? 0) + (c.midnight !== undefined ? 1 : 0);
    const awake = new Set<number>();
    for (let i = 0; i < v.count; i++) if (army.hp[i] > 0 && !v.pose[i] && !v.engine[i] && !(v.flags[i] & 16)) awake.add(army.group[i]);
    for (const k of awake) {
      c['held/' + army.groups[k]] = 1;
      ctx.act({ group: army.groups[k], pose: 'guard' });
    }
    cue(ctx, 'crowd/count');
  }
  if (c.counting === undefined) return;
  // Two seconds on his feet, or everybody gets tired of waiting.
  if (down) for (const k of kit) k.self = true;
  // Four people on the grass cannot pull each other up. Somebody from the front row does it.
  if (down && ctx.players.length > 1 && ctx.tick - c.counting > 42) {
    const p = ctx.players.find((q) => q.stance === 'downed');
    if (p) {
      p.health = 50;
      p.motion = newMotion();
      recover(p, 36, false);
      p.stance = 'dive';
      host(ctx).events.push({ type: 'playerRevived', player: p.id, by: null });
    }
  }
  c.standing = down ? 0 : (c.standing ?? 0) + 1;
  if (c.standing < 60 && ctx.tick - c.counting < 540) return;
  delete c.counting;
  for (const key of Object.keys(c))
    if (key.startsWith('held/')) {
      delete c[key];
      // After midnight nobody is paid any more. Whoever has seen somebody get up three times has seen enough and goes home,
      // so a player who will not fight is never ground down in a doorway. Others still come.
      ctx.act({ group: key.slice(5), pose: c.midnight !== undefined && ((c.falls ?? 0) >= 3 || director.recovering > 0) ? 'flee' : 'join' });
    }
}

export function field(ctx: MissionContext) {
  goal(ctx);
  const c = ctx.counters;
  if (c.broken !== undefined) return;
  if (mark(ctx, 'field')) {
    untie(ctx);
    openGate(ctx);
    openMouth(ctx);
    cue(ctx, 'stadium/cheer');
    cue(ctx, 'crowd/roar');
  }
  hiding(ctx);
  if (due(ctx, 'said/hear', 'field', 0.6)) say(ctx, lines.hear);
  if (due(ctx, 'said/law', 'field', 4.6)) say(ctx, lines.law);
  // Rounds begin with a checkpoint, so somebody has to be standing.
  if (!ctx.players.some((p) => p.health > 0)) return;
  const round = c.round ?? 0,
    t = since(ctx, 'field');
  if (!round) {
    // In the lamp pool the three challengers turn towards the newcomer.
    // One after another they brace and show the bare-handed shove before
    // the herald releases them. Until then nobody takes a hit.
    const g = host(ctx), a = g.s.army, v = a.view, group = a.groups.indexOf('r1');
    const entrant = ctx.players.find(p => p.health > 0);
    if (entrant) for (let i = 0; i < v.count; i++) {
      if (a.group[i] !== group || !v.pose[i] || a.hp[i] <= 0 || a.stun[i] || a.thrown[i]) continue;
      turnTo(g, i, Math.atan2(v.x[i] - entrant.position[0], v.z[i] - entrant.position[2]), 0.12);
      const beat = (t + 3 - (v.id[i] % 3) * 0.65) % 3;
      v.anim[i] = beat < 0.7 ? anim.shove : anim.brace;
      v.phase[i] = beat < 0.7 ? beat / 0.7 : 0;
    }
    // He gets to look at it. If he walks towards them he has looked.
    // They are three metres from the tunnel. He gets one look at the stand.
    // The herald gets to say why they are here before anybody runs at them.
    if (t > 10.5 || (t > 6 && ctx.players.some((p) => p.health > 0 && local(p.position)[0] < 26))) begin(ctx, 1);
    return;
  }
  // Somebody has raised a hand against the king. What was planned for the evening is not needed any more.
  if (c['ch/now'] && round < 4) {
    endCharges(ctx);
    for (const group of ['r1', 'r2', 'r2/dogs', 'r3', 'tower']) if (ctx.alive(group)) ctx.act({ group, pose: group === 'tower' ? 'work' : 'flee' });
    for (let k = round; k < 4; k++) mark(ctx, 'over/' + k);
    begin(ctx, 4);
    return;
  }
  const over = 'over/' + round;
  if (c[over] === undefined) {
    if (!finished(ctx, round)) return;
    mark(ctx, over);
    cue(ctx, 'round/over');
    if (round === 2) endCharges(ctx);
    if (round === 3) for (const id of ['lashing0', 'lashing1', 'knot0', 'knot1']) ctx.act({ setProp: id, active: false });
    // Whoever is left of it walks out through the nearest gate. What was asked for has been done.
    if (round < 4) for (const group of ['r1', 'anselm', 'r2', 'r2/dogs', 'r3']) if (ctx.alive(group)) ctx.act({ group, pose: 'flee' });
    return;
  }
  if (round < 4) {
    // While there is still time to walk there.
    if (round === 1 && since(ctx, over) > 4 && mark(ctx, 'said/cart')) say(ctx, lines.cart);
    if (since(ctx, over) > BREATH) begin(ctx, round + 1);
  } else breakOut(ctx, c.freed !== undefined ? 'prisoners' : c['champion/dead'] !== undefined || c.yield !== undefined ? 'champion' : 'clock');
}

// --- The break-out --------------------------------------------------------------------------------------------------

/** The three places it hits on the way down the stand, from the deck to the grass. */
const MAST: [number, number, number][] = [[-64, 58, 12], [-57, 50, 8.6]];

function breaking(ctx: MissionContext) {
  const c = ctx.counters;
  if (c.broken === undefined) return;
  const t = since(ctx, 'broken'),
    cause = CAUSES[c.cause];
  if (cause === 'breaker' && mark(ctx, 'dark')) {
    cue(ctx, 'stadium/dark');
    ctx.act({ send: ['lantern', 'lantern', 'lantern'], from: 'westDoorA', contingent: 'lantern', group: 'lanterns' });
  }
  // A delayed grille drop or charge belongs to the riot, even if the way only clears later.
  if (c.early && ctx.id === 'The bowl') loose(ctx, t, cause);
  // Then the ring is on fire, and there is one way that is not.
  if (t >= burnsAt(ctx) && ctx.players.some((p) => p.health > 0)) mark(ctx, 'burns');
  if (c.midnight !== undefined) stampede(ctx, Math.max(0, since(ctx, 'midnight') - BEAT.mast));
}
/** The act of the tower. moment.ts has its steps, this is what the rest of the building does meanwhile. */
export function climbing(ctx: MissionContext) {
  const c = ctx.counters;
  // Begun from the lab, or from anywhere else that knows nothing of the evening before it.
  if (c.broken === undefined) {
    c.round ??= 4;
    breakOut(ctx, 'clock');
    untie(ctx);
  }
  if (mark(ctx, 'ring/burns')) {
    endCharges(ctx);
    cue(ctx, 'ring/burns');
    // They have been told to be somewhere else. Even he has.
const { army } = host(ctx).s,
      awake = new Set<number>();
    for (let i = 0; i < army.view.count; i++) if (army.hp[i] > 0 && !army.view.pose[i]) awake.add(army.group[i]);
    for (const k of awake) if (c.spared === undefined || army.groups[k] !== 'champion') ctx.act({ group: army.groups[k], pose: 'flee' });
    for (const [id] of GRILLES) ctx.act({ setProp: id, active: false });
    openMouth(ctx);
    say(ctx, lines.up);
  }
  // Nobody stands at the foot of a ladder and fights while the ground is burning.
  if (!ctx.big)
    for (const p of ctx.players) {
      const guard = guardOf(host(ctx), p);
      guard.strike = guard.shot = Math.max(guard.strike, ctx.tick + 30);
    }
  const objective = host(ctx).s.objective;
  if (objective?.id === 'The tower' && ctx.big && ctx.big !== 'climb')
    objective.goal = ['thousands', 'tunnel', 'look back'].includes(ctx.big) ? 'Follow the crowd' : undefined;
  moment(
    ctx,
    () => {
      mark(ctx, 'midnight');
      ctx.act({ weather: 'clear', hour: 0 });
      cue(ctx, 'stadium/salvo');
      for (const door of ['bars', 'farBars', 'back', 'farBack']) ctx.act({ setProp: door, active: false });
    },
  );
  if (c['tm/mast'] !== undefined && mark(ctx, 'mast/snaps')) fell(ctx);
  if (c['tm/rows'] !== undefined && mark(ctx, 'mast/hit0')) for (const [x, z, y] of MAST) topple(ctx, bowl(x, z, y), 3.4);
  if (c['tm/tips'] !== undefined && since(ctx, 'tm/tips') > 0.3 && mark(ctx, 'dark')) cue(ctx, 'stadium/dark');
}
export const burning = (ctx: MissionContext) => ctx.counters.burns !== undefined;
export const ashore = (ctx: MissionContext) => ctx.big === 'over';
const GRILLES = [['grilleA', 42.4, -6], ['grilleB', 42.4, 46], ['grilleS', 0, 88.4]] as const;
/** The worst version of the evening: every fight that had not been fought, at once, with the gates down. */
function loose(ctx: MissionContext, t: number, cause: Cause) {
  const c = ctx.counters;
  if (cause === 'show' && t > 2.5 && mark(ctx, 'show')) {
    cue(ctx, 'stadium/salvo');
    ctx.act({ blast: 'rockets', radius: 6, kind: 'firework', damage: 120 });
  }
  for (const [id, x, z] of GRILLES) {
    const at = bowl(x, z);
    // Never on top of anybody.
    if (c['shut/' + id] === undefined && t > 1.5 && !ctx.near(at, 2.6) && mark(ctx, 'shut/' + id)) {
      ctx.act({ setProp: id, active: true });
      cue(ctx, 'grille/falls');
    }
  }
  const fought = c.round ?? 0;
  if (t > 4 && fought < 2) {
    for (let i = 0; i < 4; i++) if (t > 4 + i && mark(ctx, 'loose/r' + i)) rider(ctx, i, i > 2 ? 1 : 0, i > 2 ? 2 : i);
  }
  if (t > 9) dismiss(ctx);
  if (t > 16 && c['tower/down'] === undefined && fought < 3 && mark(ctx, 'loose/tower')) {
    ctx.act({ group: 'tower', pose: 'join' });
    stiffen(ctx, 'tower', 1700);
    push(ctx, 'r3', ['manAtArms', 'crossbowman', 'manAtArms'], 'north');
    cue(ctx, 'tower/rolls');
    mark(ctx, 'tower/rolls');
  }
  if (t > 30 && c.r4 === undefined && mark(ctx, 'loose/champion')) {
    enter(ctx);
    cue(ctx, 'champion/enters');
  }
  if (c['loose/champion'] !== undefined) champion(ctx);
  // Men with lamps, who like the dark, and always from the side with nobody on it.
  const party = Math.floor((t - 10) / 20);
  if (party >= 0 && party < 8 && mark(ctx, 'loose/l' + party))
    push(ctx, 'lanterns', party % 2 ? ['lantern', 'penitent', 'manAtArms'] : ['lantern', 'lantern', 'spearman'], (['west', 'south', 'north'] as const)[party % 3]);
  circling(ctx);
}
/** The bank and its pole go as one. moment.ts drops their double from the same place, and leaves the stump. */
function fell(ctx: MissionContext) {
  const g = host(ctx),
    at = bowl(-73, 68);
  for (const b of g.world.boxes)
    if (b.b < 30000 && Math.hypot(b.panel.center[0] - at[0], b.panel.center[2] - at[2]) < 1.2 && (b.panel.kind === 'column' || b.panel.center[1] > 0) && b.panel.half[1] > 1.2)
      ctx.act({ collapse: b.b, panels: [b.id] });
}

/** Before anybody is on the grass a dark stadium is only an inconvenience. Men come with lanterns and put it right. */
function flicker(ctx: MissionContext) {
  ctx.counters.flicker = ctx.tick + 18 * 30;
  cue(ctx, 'stadium/dark');
  say(ctx, lines.dark);
  openGate(ctx);
  ctx.act({ send: ['lantern', 'lantern'], from: 'tunnelA', contingent: 'lantern', group: 'lanterns' });
}
/** Walking off is allowed. It is not a way out: everybody else is still in there, and there are horses. */
function strays(ctx: MissionContext) {
  const c = ctx.counters,
    gone = ctx.players.filter((p) => p.health > 0 && outside(p.position));
  if (!gone.length) {
    return;
  }
  c.strayed = (c.strayed ?? 0) + 1;
  mark(ctx, 'said/gone');
  // Every party that comes is bigger than the last one.
  if (c.strayed % 660 === 45) {
    const n = Math.floor(c.strayed / 660),
      hunt: UnitId[] = ['cavalry', 'netter', 'dog'];
    if (n > 0) hunt.push('cavalry', 'dog');
    if (n > 1) hunt.push('cavalry', 'dog');
    ctx.act({ send: hunt, from: gone[0].position, contingent: 'orsola', group: 'hunt', horn: true });
  }
  if (due(ctx, 'said/leave', 'said/gone', 26)) say(ctx, lines.leave);
  // Nets and knockdowns use the same rescue and recovery as the fight on the grass.
  // A runner may take the outside route. Let the guards follow instead of resetting the party.
}
/** Whoever has gone home is gone, once nobody can see him walk. */
function home(ctx: MissionContext) {
  const { army } = host(ctx).s,
    v = army.view,
    at = bowl(RING.x, RING.z);
  for (let i = 0; i < v.count; i++) {
    if (army.hp[i] <= 0 || v.pose[i] !== FLEES || army.boss[i] || Math.hypot(v.x[i] - at[0], v.z[i] - at[2]) < 105) continue;
    if (ctx.players.every((p) => Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) > 60)) ctx.retire(v.id[i]);
  }
}
/** Everything that is true of the whole evening, wherever anybody is. */
export function evening(ctx: MissionContext) {
  const g = host(ctx),
    c = ctx.counters;
  // A checkpoint clears the stage. Tell it again what is already so.
  if (g.events.some((e) => e.type === 'mission' && e.phase === 'restore')) {
    standing(ctx);
    // A save can catch somebody with twenty left and a horse on the way. Whoever starts again starts on his feet, with time to look.
    const { army, players } = g.s,
      v = army.view;
    for (const p of players) if (p.health > 0) p.health = Math.max(80, p.health);
    for (let i = 0; i < v.count; i++) if (army.hp[i] > 0 && !v.pose[i]) army.delay[i] = Math.max(army.delay[i], 60 + (v.look[i] % 60));
  }
  settle(g.world, doors, g.s.props);
  if (c.broken === undefined) {
    if (heard(ctx, 'breaker/pulled')) {
      // Early in the evening they light their lanterns and go on. Later there is nobody left who would fetch one.
      if ((c.round ?? 0) > 2) breakOut(ctx, 'breaker');
      else flicker(ctx);
    }
    if (c.flicker && ctx.tick >= c.flicker) {
      c.flicker = 0;
      ctx.act({ setProp: 'breaker', active: true });
      for (const on of ['stadium/relay', 'stadium/floodlights']) cue(ctx, on);
    }
    if (heard(ctx, 'wire/live')) breakOut(ctx, 'show');
    if (heard(ctx, 'mast/loose')) breakOut(ctx, 'mast');
    strays(ctx);
  }
  station(ctx);
  count(ctx);
  idle(ctx);
  clock(ctx);
  prisoners(ctx);
  watch(ctx);
  fair(ctx);
  beside(ctx);
  tricks(ctx);
  pads(ctx);
  trapdoors(ctx);
  if (ctx.tick % 45 === 0) home(ctx);
  rolls(ctx);
  tower(ctx);
  solid(ctx);
  king(ctx);
  crowd(ctx, (c.round ?? 0) > 0 && c['over/' + c.round] === undefined && c.yield === undefined);
  // While the Champion is in the ring nobody in the stand does anything but look. What they do about it comes after.
  if ((c.round !== 4 || c['over/4'] !== undefined || c.broken !== undefined) && turning(ctx)) breakOut(ctx, 'crowd');
  breaking(ctx);
}
/** 23:41 when they wake, midnight at midnight. In between it runs as fast as the evening does. */
function clock(ctx: MissionContext) {
  const c = ctx.counters,
    s = host(ctx).s;
  if (c.midnight !== undefined || ctx.tick % 30) return;
  const round = c.round ?? 0,
    from = [0, 0.12, 0.34, 0.58, 0.78, 0.97],
    done = c['over/' + round] !== undefined ? 1 : round ? Math.min(1, since(ctx, 'r' + round) / LONGEST[round]) : Math.min(1, ctx.tick / 30 / 110);
  let at = from[round] + (from[round + 1] - from[round]) * done;
  if (c.broken !== undefined) {
    c.clock ??= at;
    at = c.clock + (0.98 - c.clock) * Math.min(1, since(ctx, 'broken') / burnsAt(ctx));
  }
  s.hour = 23.69 + 0.309 * at;
}
function standing(ctx: MissionContext) {
  const c = ctx.counters;
  if (c.dark !== undefined) cue(ctx, 'stadium/dark');
  else for (const on of ['stadium/relay', 'stadium/floodlights']) cue(ctx, on);
  if (c['king/gone'] !== undefined) cue(ctx, 'king/gone');
  if (c['mast/hit0'] !== undefined) cue(ctx, 'mast/down');
}

/** On the way out there is still somebody who has not heard that it is over. */
export function leaving(ctx: MissionContext) {
  const c = ctx.counters;
  if (c.broken === undefined) breakOut(ctx, 'left');
  if (!mark(ctx, 'leaving')) return;
  untie(ctx);
  // However somebody got here, it is after midnight and every door is open.
  mark(ctx, 'midnight');
  for (const id of ['bars', 'farBars', 'back', 'farBack', 'mouth', 'grilleA', 'grilleB', 'grilleS']) ctx.act({ setProp: id, active: false });
  // The rounds nobody fought are waiting at the doors.
  if (c.r2 === undefined && c['loose/r0'] === undefined) ctx.act({ send: ['cavalry', 'cavalry'], from: 'northYard', contingent: 'orsola', horn: true });
}
/** Of the ten who were locked up, how many are out with somebody or right behind him. */
export function together(ctx: MissionContext): number {
  return [...PRISONERS, ...OTHERS].filter(([id]) => {
    const h = ctx.person(id);
    return h && (outside(h.position) || h.mode === 'follow' && ctx.players.some((p) => p.health > 0 && outside(p.position) && Math.hypot(p.position[0] - h.position[0], p.position[2] - h.position[2]) < 30));
  }).length;
}
/** The evening is won by getting people out of the building, not by crossing a line. */
export function away(ctx: MissionContext): boolean {
  if (ctx.id !== 'Out') return false;
  // Let a runner turn back for them, but never pin the party to a doorway for a missing follower.
  const alive = ctx.players.filter(p => p.health > 0);
  const out = alive.filter(p => outside(p.position));
  // Give the last rescuer the full ten seconds, including after a return for friends.
  if (out.length && out.length === alive.length) mark(ctx, 'outsideSince');
  else delete ctx.counters.outsideSince;
  if (!out.length) return false;
  // One beat for the door to open and the guides to appear, even on a late join.
  const ok = since(ctx, 'leaving') > 0.3 && (together(ctx) >= 7 || since(ctx, 'outsideSince') >= 10);
  // No fireworks. What comes now begins in silence: road.ts.
  if (ok) mark(ctx, 'away');
  return ok;
}
/** Where they are waiting, until some of them are with you. */
export function waiting(ctx: MissionContext): Vec3 | null {
  const people = [...PRISONERS, ...OTHERS].map(([id]) => ctx.person(id)).filter((h) => !!h);
  if (ctx.counters.outsideSince !== undefined || people.filter((h) => h.mode === 'follow').length >= 7) return null;
  const h = people.find((q) => q.mode === 'wait' && ctx.counters['yard/' + q.id] === undefined);
  return h ? h.position : null;
}
export { won };
