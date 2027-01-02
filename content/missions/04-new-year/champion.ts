import type { MissionContext } from '../../../src/sim/mission.ts';
import { Button, type PlayerState, type Vec3 } from '../../../src/shared/types.ts';
import { UNITS } from '../../../src/shared/constants.ts';
import { anim } from '../../../src/sim/state.ts';
import { poses } from '../../../src/sim/roles.ts';
import { hurt, wound } from '../../../src/sim/combat.ts';
import { heed } from '../../../src/shared/stride.ts';
import { more } from '../../../src/sim/bosses/way.ts';
import { gather, keep } from '../../../src/sim/legs.ts';
import { guardOf, knock, pushed, warned } from '../../../src/sim/pressure.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { GATES, PADS, RING, ringed } from './camp.ts';
import { bowl, east, local, north } from './places.ts';
import { hush, please } from './crowd.ts';
import { round, trips } from './riders.ts';
import { arrive, letIn, MOUNTS, unseen } from './waits.ts';
import { lines } from './lines.ts';

// CHAMPION.md is the design. Hits that count decide a phase and nothing else does: his health only shows how many are
// left. Whatever strikes him while he is not open rings on the plate.

/** Metres. */
const BLADE = 2.5;
const FULL = 1700,
  /** Hits on foot, and falls from the saddle. */
  HITS = 3,
  FALLS = 2,
  CAVALRY = UNITS.indexOf('cavalry');
const CIRCLE = 0,
  SALUTE = 1,
  CHARGE = 2,
  SPENT = 3,
  DOWN = 4,
  /** Through the gate, before anything else. */
  ENTERS = 5,
  /** On foot: down a line at somebody who keeps away, a shove for somebody who hammers at the plate, and a step back after the second wound. */
  RUSH = 6,
  SHOVES = 7,
  REELS = 8;
/** Where he keeps somebody while he looks at him: outside his own blade, metres. */
const MEASURE = 3.5;
export const CHOICES = ['none', 'shield', 'stakes', 'cloak', 'lance'] as const;

const cue = (ctx: MissionContext, signal: string) => ctx.act({ signal });
const find = (ctx: MissionContext) => {
  const a = host(ctx).s.army,
    group = a.groups.indexOf('champion');
  return a.boss.findIndex((b, k) => b > 0 && a.group[k] === group);
};
/** Where the first living man of a group is. */
export function first(ctx: MissionContext, name: string): Vec3 | null {
  const { hp, group, groups, view: v } = host(ctx).s.army,
    k = groups.indexOf(name),
    i = k < 0 ? -1 : group.findIndex((q, j) => q === k && hp[j] > 0);
  return i < 0 ? null : [v.x[i], v.y[i], v.z[i]];
}
/** Where he is while he lives. */
export function whereabouts(ctx: MissionContext): Vec3 | null {
  const i = find(ctx),
    { hp, view: v } = host(ctx).s.army;
  return i >= 0 && hp[i] > 0 ? [v.x[i], v.y[i], v.z[i]] : null;
}
const standing = (ctx: MissionContext) => ctx.players.filter((p) => p.health > 0);
const flat = (a: Vec3, x: number, z: number) => Math.hypot(a[0] - x, a[2] - z);
/** Whether the blow came from behind him, or from his left. */
const seen = (v: { x: ArrayLike<number>; z: ArrayLike<number>; yaw: ArrayLike<number> }, i: number, p: Vec3) => {
  const x = p[0] - v.x[i],
    z = p[2] - v.z[i],
    d = Math.hypot(x, z) || 1;
  return { front: (-x * Math.sin(v.yaw[i]) - z * Math.cos(v.yaw[i])) / d, right: (x * Math.cos(v.yaw[i]) - z * Math.sin(v.yaw[i])) / d };
};

/** What the four of them do with their hands, from the first round on. He has a good seat. */
export function watch(ctx: MissionContext) {
  const g = host(ctx),
    c = ctx.counters,
    round = c.round ?? 0;
  if (c.r4 !== undefined || c.broken !== undefined) return;
  if (round) for (const e of g.events) {
    if (e.type !== 'soldierDeath') continue;
    const key = e.cause === 'vehicle' ? 'stakes' : e.cause === 'bullet' ? 'shield' : e.cause === 'fire' || e.cause === 'blast' ? 'cloak' : '';
    if (key) c['saw/' + key] = (c['saw/' + key] ?? 0) + 1;
  }
  if (round >= 2 && mark(ctx, 'champion/watches')) {
    // Outside the south gate, on his horse, and he does not talk to anybody. waits.ts has put him there, if ever nobody was looking.
    if (find(ctx) < 0) ctx.act({ spawn: { unit: 'boss', boss: 'champion', role: 'mounted', at: unseen(ctx, MOUNTS.x, MOUNTS.z), group: 'champion', contingent: 'household', yaw: north, pose: 'guard', fixed: true } });
    cue(ctx, 'champion/watches');
  }
  const i = find(ctx),
    a = g.s.army;
  if (i < 0) return;
  const p = standing(ctx)[0];
  a.hp[i] = a.max[i] = FULL;
  a.passive[i] = 1;
  a.wind[i] = 0;
  if (p) a.view.yaw[i] = Math.atan2(a.view.x[i] - p.position[0], a.view.z[i] - p.position[2]);
}

/** His round begins, whether or not he has had time to watch. */
export function enter(ctx: MissionContext) {
  const c = ctx.counters,
    a = host(ctx).s.army;
  if (find(ctx) < 0) ctx.act({ spawn: { unit: 'boss', boss: 'champion', role: 'mounted', at: unseen(ctx, MOUNTS.x, MOUNTS.z), group: 'champion', contingent: 'household', yaw: north, fixed: true } });
  ctx.act({ group: 'champion', pose: 'join' });
  const i = find(ctx);
  a.hp[i] = a.max[i] = FULL;
  // The strongest thing he has seen, if he has seen anything twice.
  const saw = {
    shield: (c['saw/shield'] ?? 0) + (ctx.habit?.('far') > 0.5 ? 3 : 0),
    stakes: (c['saw/stakes'] ?? 0) + (ctx.habit?.('wheels') > 0.5 ? 3 : 0),
    cloak: (c['saw/cloak'] ?? 0) + (ctx.habit?.('blast') > 0.5 ? 3 : 0),
    lance: ctx.habit?.('still') > 0.5 ? 3 : 0,
  };
  const [name, n] = (Object.entries(saw) as [(typeof CHOICES)[number], number][]).sort((x, y) => y[1] - x[1])[0];
  c['ch/choice'] = n >= 2 ? CHOICES.indexOf(name) : 0;
  // Through the south gate, and not over the fence.
  c['ch/mode'] = ENTERS;
  c['ch/at'] = ctx.tick;
  if (!c['ch/choice']) return;
  cue(ctx, 'champion/choice/' + name);
  const truck = host(ctx).s.vehicles.find((v) => v.kind === 'pickup' && v.health > 0);
  if (name === 'stakes' && truck)
    for (const s of [-1, 1])
      {
        const [x, , z] = local([truck.position[0] + 2.6 * s, 0, truck.position[2] + 1.4 * s]);
        arrive(ctx, { unit: 'spearman', x, z, yaw: east, contingent: 'household' }, 'stakes');
      }
}
const choice = (ctx: MissionContext) => CHOICES[ctx.counters['ch/choice'] ?? 0];

/** Sends him to a place, or keeps him where he is. While he has an order the engine does not fence for him. */
function go(ctx: MissionContext, i: number, x: number, z: number) {
  const a = host(ctx).s.army;
  a.orders[i] = 2;
  a.turnX[i] = x;
  a.turnZ[i] = z;
  a.delay[i] = Math.max(a.delay[i], 20);
}
/** The same on the horse, round what stands in the ring. At the charge he does not, and it costs him a fall. */
function ride(ctx: MissionContext, i: number, x: number, z: number) {
  const { x: X, z: Z } = host(ctx).s.army.view, [fx, , fz] = local([X[i], 0, Z[i]]), [tx, , tz] = local([x, 0, z]), to = bowl(...round(fx, fz, tx, tz, ctx));
  go(ctx, i, to[0], to[2]);
}
function mode(ctx: MissionContext, to: number) {
  ctx.counters['ch/mode'] = to;
  ctx.counters['ch/at'] = ctx.tick;
}

/** The whole of him, once a tick. True when his part of the evening is over. */
export function champion(ctx: MissionContext): boolean {
  const g = host(ctx),
    c = ctx.counters,
    a = g.s.army,
    v = a.view,
    i = find(ctx);
  if (c['champion/dead'] !== undefined) return killed(ctx);
  if (i < 0) return true;
  // Whoever was in the middle of a swing when he knelt gets to stop.
  if (c.yield !== undefined && since(ctx, 'yield') < 5) {
    const at = g.events.findIndex((e) => e.type === 'soldierDeath' && e.soldier === v.id[i]);
    if (at >= 0) {
      g.events.splice(at, 1);
      g.s.kills--;
      v.anim[i] = anim.kneel;
    }
    a.hp[i] = c.champion = 240;
  }
  // Before he has knelt nothing kills him: blow() takes it back and counts it, if it counts.
  if (a.hp[i] <= 0 && c.yield !== undefined) {
    mark(ctx, 'champion/dead');
    cue(ctx, 'champion/dead');
    hush(ctx, 2.5);
    return false;
  }
  if (c.yield !== undefined) return lost(ctx, i);
  // He has been on his feet in that iron since before midnight mass. When it has gone on for too long it ends the same way.
  const worn = g.s.director.recovering ? 0.65 : 1;
  if (since(ctx, 'champion/foot') > 66 * worn && since(ctx, 'r4') > 108 * worn && c['ch/mode'] !== DOWN) {
    beaten(ctx, i, false);
    return false;
  }
  // Blows cost everybody else their nerve.
  a.morale[i] = 100;
  a.panic[i] = 0;
  const crew = standing(ctx);
  if (!crew.length) {
    if (a.hp[i] <= 0) blow(ctx, i);
    go(ctx, i, v.x[i], v.z[i]);
    return false;
  }
  // Somebody who does not lift a hand is not a fight. Twice he rides him down, and then he has seen enough of it.
  if (g.s.players.some((_, k) => g.s.kit[k].frame.buttons & (Button.fire | Button.melee | Button.throwItem))) mark(ctx, 'ch/fought');
  if (c['ch/fought'] === undefined && since(ctx, 'r4') > 6 && (c['ch/rode'] ?? 0) >= 2 - g.s.director.recovering && c['ch/mode'] !== CHARGE) {
    mark(ctx, 'yield');
    mark(ctx, 'left');
    cue(ctx, 'champion/refuses');
    ctx.act(lines.refuses);
    ctx.act({ group: 'champion', pose: 'guard' });
    ctx.act({ group: 'squires', pose: 'guard' });
    hush(ctx, 5);
    please(ctx, 'mercy', 0.5);
    return false;
  }
  if (v.flags[i] & 8) riding(ctx, i, crew);
  else {
    walking(ctx, i, crew);
    // The army can choose somebody behind him the instant he gets up.
    const was = c['ch/footYaw'] ?? v.yaw[i], off = v.yaw[i] - was;
    c['ch/footYaw'] = v.yaw[i] = was + Math.max(-0.16, Math.min(0.16, Math.atan2(Math.sin(off), Math.cos(off))));
  }
  a.hp[i] = Math.max(1, Math.round((FULL * (v.flags[i] & 8 ? FALLS * 2 + HITS - (c['ch/falls'] ?? 0) * 2 : HITS - (c['ch/hits'] ?? 0))) / (FALLS * 2 + HITS)));
  c.champion = a.hp[i];
  return false;
}

/** The one he rides at: whoever has hurt him last, or the nearest. He changes only after a pass. */
function quarry(ctx: MissionContext, crew: PlayerState[], x: number, z: number) {
  const c = ctx.counters;
  return crew.find((p) => p.id === c['ch/who']) ?? crew.reduce((a, b) => (flat(a.position, x, z) < flat(b.position, x, z) ? a : b));
}
/**
 * Where his line ends: eight metres behind the one he rode at, or at the fence, with the two metres in which half a ton comes to a stop. Any further and nobody on foot is there
 * before he has his weapon back.
 */
function across(x: number, z: number, at: Vec3): [number, number] {
  const [X, , Z] = local([x, 0, z]),
    [tx, , tz] = local(at),
    d = Math.hypot(tx - X, tz - Z) || 1;
  let k = d;
  while (k > 2 && ringed(X + ((tx - X) / d) * k, Z + ((tz - Z) / d) * k) > 0.9) k -= 0.5;
  while (k < d + 8 && ringed(X + ((tx - X) / d) * (k + 1), Z + ((tz - Z) / d) * (k + 1)) < 0.79) k += 1;
  const p = bowl(X + ((tx - X) / d) * k, Z + ((tz - Z) / d) * k);
  return [p[0], p[2]];
}

// --- 1. On horse ---------------------------------------------------------------------------------------------------

function riding(ctx: MissionContext, i: number, crew: PlayerState[]) {
  const g = host(ctx),
    c = ctx.counters,
    v = g.s.army.view,
    x = v.x[i],
    z = v.z[i],
    age = ctx.tick - (c['ch/at'] ?? ctx.tick),
    p = quarry(ctx, crew, x, z),
    long = choice(ctx) === 'lance';
  const struck = blow(ctx, i);
  if (c['ch/mode'] === ENTERS) {
    const [X, , Z] = local([x, 0, z]), gate = GATES.find((q) => q.name === 'south')!, before = Z > gate.z + 2;
    if (ringed(X, Z) < 0.88 || age > 420) return mode(ctx, CIRCLE);
    // First in front of it, then in between its posts.
    const to = before && (Math.abs(X - gate.x) > 1.6 || Z > gate.z + 6) ? bowl(gate.x, gate.z + 4) : bowl(gate.x + 0.8, gate.z - 7);
    return go(ctx, i, to[0], to[2]);
  }
  if (c['ch/mode'] === CIRCLE) {
    // Whoever has climbed over the fence is not in it. He waits in the middle, and four thousand people say what they think.
    const [hx, , hz] = local(p.position);
    if (ringed(hx, hz) > 1.02) {
      const mid = bowl(RING.x, RING.z);
      ride(ctx, i, mid[0], mid[2]);
      if (age % 240 === 200) {
        if (c.broken === undefined) cue(ctx, 'champion/waits');
        please(ctx, 'idle', 2);
      }
      return;
    }
    // To the fence, as far from him as the ring allows, and round to face him.
    const [px, , pz] = local(p.position),
      away = Math.atan2(RING.z - pz, RING.x - px),
      end = bowl(RING.x + Math.cos(away) * RING.rx * 0.76, RING.z + Math.sin(away) * RING.rz * 0.76);
    ride(ctx, i, end[0], end[2]);
    if (age > 30 && (Math.hypot(end[0] - x, end[2] - z) < 3 || age > 250) && flat(p.position, x, z) > 9) mode(ctx, SALUTE);
    return;
  }
  if (c['ch/mode'] === SALUTE) {
    if (age === 1) cue(ctx, 'champion/salute');
    go(ctx, i, x, z);
    const face = Math.atan2(x - p.position[0], z - p.position[2]), off = Math.abs(Math.atan2(Math.sin(face - v.yaw[i]), Math.cos(face - v.yaw[i])));
    v.yaw[i] = face;
    // First he pulls up and brings her round. The lance comes down when she stands with her head to them.
    if (age === 1) c['ch/wheel'] = 0;
    if (age > 1 && off > 0.3 && (c['ch/wheel'] = (c['ch/wheel'] ?? 0) + 1) < 80) c['ch/at']++;
    // The lance comes down for as long as somebody needs to see it and to move.
    if (age < 38) return;
    // Twice to the same side, and that is where he rides. He shows it: the lance goes over to the other hand.
    const d = flat(p.position, x, z) || 1,
      side = Math.abs(c['ch/side'] ?? 0) >= 2 ? Math.sign(c['ch/side']) * 1.7 : 0,
      nx = (p.position[2] - z) / d,
      nz = -(p.position[0] - x) / d;
    c['ch/tx'] = p.position[0] + nx * side;
    c['ch/tz'] = p.position[2] + nz * side;
    c['ch/px'] = p.position[0];
    c['ch/pz'] = p.position[2];
    if (side) cue(ctx, 'champion/reads');
    c['ch/ran'] = 0;
    c['ch/near'] = Number(against(ctx, x, z));
    [c['ch/ex'], c['ch/ez']] = across(x, z, [c['ch/tx'], 0, c['ch/tz']]);
    cue(ctx, 'champion/charge');
    mode(ctx, CHARGE);
    return;
  }
  if (c['ch/mode'] === CHARGE) {
    go(ctx, i, c['ch/ex'], c['ch/ez']);
    // He cannot turn, and whatever is made of wood does not get out of his way.
    for (const q of crew) {
      const near = flat(q.position, x, z);
      if (near > (long ? 2.7 : 2.1) || c['ch/ran'] || q.vehicle !== null || seen(v, i, q.position).front < -0.2 || Math.abs(q.position[1] - v.y[i]) > 1.8) continue;
      if (q.motion?.ticks && (q.motion.action === 'dive' || q.motion.action === 'roll')) continue;
      c['ch/ran'] = 1;
      c['ch/rode'] = (c['ch/rode'] ?? 0) + 1;
      // The first one that meets somebody shows what it is. It does not kill.
      hurt(g, q, mark(ctx, 'ch/met/' + q.id) ? Math.max(1, Math.min(27, q.health - 25)) : 27, [x, v.y[i] + 1.6, z], true, true);
      cue(ctx, 'champion/hits');
    }
    // What stands beside her when she sets off does not bring her down, only what she runs into.
    if (c['ch/near'] && !against(ctx, x, z)) c['ch/near'] = 0;
    if (fallen(ctx, i, x, z, !c['ch/near'])) return fall(ctx, i);
    if (Math.hypot(c['ch/ex'] - x, c['ch/ez'] - z) > 2 && age < 200) return;
    // Which way did he go? Two times is a habit.
    const lx = c['ch/ex'] - c['ch/px'],
      lz = c['ch/ez'] - c['ch/pz'],
      l = Math.hypot(lx, lz) || 1,
      off = ((p.position[0] - c['ch/px']) * lz - (p.position[2] - c['ch/pz']) * lx) / l;
    if (Math.abs(off) > 0.9) c['ch/side'] = Math.sign(off) === Math.sign(c['ch/side'] ?? 0) ? c['ch/side'] + Math.sign(off) : Math.sign(off);
    // A horse under that much iron does not do this all night. After a minute it goes down by itself, at the end of its line.
    if (since(ctx, 'r4') > 60 * (g.s.director.recovering ? 0.65 : 1)) return fall(ctx, i);
    // The long lance is in the wood of the fence, and he has to get it out.
    c['ch/for'] = long ? 115 : 84;
    cue(ctx, 'champion/spent');
    delete c['ch/who'];
    mode(ctx, SPENT);
    return;
  }
  // Spent at the fence, or hanging in the saddle after a fall.
  go(ctx, i, x, z);
  if (c['ch/mode'] === DOWN) v.anim[i] = anim.stagger;
  if (struck && !c['ch/paid']) {
    c['ch/paid'] = 1;
    c['ch/who'] = struck.id;
    cue(ctx, 'champion/hit');
    please(ctx, 'fall', 0.7);
    if ((c['ch/fence'] = (c['ch/fence'] ?? 0) + 1) >= 2) {
      c['ch/fence'] = 0;
      return fall(ctx, i);
    }
  }
  if (age > (c['ch/for'] ?? 66)) {
    c['ch/paid'] = 0;
    mode(ctx, CIRCLE);
  }
}
/** Carts, stakes, a car, and the tower where it lies: the same that brings any other horse down. */
const against = (ctx: MissionContext, x: number, z: number) => trips(ctx, x, z) || host(ctx).s.vehicles.some((q) => q.kind !== 'horse' && Math.hypot(q.position[0] - x, q.position[2] - z) < 3.4);
/** Pads, wet grass, the wreck, the truck. Any of them is heavier than he is. */
function fallen(ctx: MissionContext, i: number, x: number, z: number, runs: boolean) {
  const g = host(ctx),
    c = ctx.counters;
  if (g.events.some((e) => e.type === 'mission' && e.phase.startsWith('pad/hit'))) return true;
  if (PADS.some(([X, Z], k) => c['pad/' + k] && flat(bowl(X, Z), x, z) < 3.2)) return true;
  if (c.balk && c.balk > ctx.tick) return true;
  if (g.events.some((e) => e.type === 'explosion' && Math.hypot(e.position[0] - x, e.position[2] - z) < e.radius)) return choice(ctx) !== 'cloak';
  return runs && against(ctx, x, z);
}
function fall(ctx: MissionContext, i: number) {
  const c = ctx.counters;
  c['ch/falls'] = (c['ch/falls'] ?? 0) + 1;
  please(ctx, 'fall');
  if (c['ch/falls'] < FALLS) {
    cue(ctx, 'champion/reels');
    c['ch/for'] = 90;
    c['ch/paid'] = 1;
    mode(ctx, DOWN);
    // What has been won stays won.
    ctx.act({ checkpoint: true });
    return;
  }
  mark(ctx, 'champion/foot');
  const { x, y, z, yaw } = host(ctx).s.army.view;
  ctx.act({ moveProp: 'freed', at: [x[i], y[i], z[i]] });
  ctx.act({ moveProp: 'freedTo', at: [x[i] - Math.sin(yaw[i]) * 3, y[i], z[i] - Math.cos(yaw[i]) * 3] });
  ctx.act({ boss: 'champion', role: 'foot' });
  cue(ctx, 'champion/foot');
  ctx.act(lines.onFoot);
  c['ch/hits'] = c['ch/let'] = 0;
  ctx.act({ checkpoint: true });
  lay(ctx, i);
}

// --- 2. On foot ----------------------------------------------------------------------------------------------------

/** On his back. Three seconds, and everybody watches what is done with them. */
function lay(ctx: MissionContext, i: number) {
  const a = host(ctx).s.army;
  a.wind[i] = 0;
  a.view.anim[i] = anim.knockdown;
  ctx.counters['ch/footYaw'] = a.view.yaw[i];
  ctx.counters['ch/paid'] = 0;
  cue(ctx, 'champion/down');
  mode(ctx, DOWN);
}
function walking(ctx: MissionContext, i: number, crew: PlayerState[]) {
  const g = host(ctx),
    c = ctx.counters,
    a = g.s.army,
    v = a.view,
    age = ctx.tick - (c['ch/at'] ?? ctx.tick);
  const struck = blow(ctx, i);
  if (c['ch/mode'] === DOWN) {
    go(ctx, i, v.x[i], v.z[i]);
    a.wind[i] = 0;
    // The back hits the turf at 0.55 s. Leave him there another half second, then
    // give the whole get-up take its 57 ticks within the original three seconds.
    v.anim[i] = age < 33 ? anim.knockdown : anim.getUp;
    const p = quarry(ctx, crew, v.x[i], v.z[i]).position;
    // Keep the shoulder on the ground until his weight is back on his knees.
    const was = c['ch/footYaw'] ?? v.yaw[i];
    v.yaw[i] = age < 70 ? was : Math.atan2(v.x[i] - p[0], v.z[i] - p[2]);
    if (struck && !c['ch/paid']) {
      // It counts. Nobody who saw it will forget it either.
      c['ch/paid'] = 1;
      please(ctx, 'foul');
      cue(ctx, 'champion/foul');
      if (counted(ctx, i, struck)) return;
    }
    if (age < 90) return;
    const kept = !c['ch/paid'] && !crew.some((p) => flat(p.position, v.x[i], v.z[i]) < 2.6);
    if (kept) {
      please(ctx, 'duel', 0.7);
      cue(ctx, 'champion/risen');
      if ((c['ch/let'] = (c['ch/let'] ?? 0) + 1) >= 2) return beaten(ctx, i, true);
    }
    measure(ctx, i);
    a.delay[i] = 24;
    return;
  }
  if (c['ch/mode'] === SPENT) {
    stand(ctx, i);
    // Kicked off his balance he staggers first. Otherwise he leans on the blade.
    v.anim[i] = c['ch/kicked'] && age < 16 ? anim.stagger : anim.brace;
    if (struck) {
      // Hit twice after the same swing, and the next one is not a swing.
      c['ch/same'] = (c['ch/same'] ?? 0) + 1;
      return wounded(ctx, i, struck);
    }
    if (age < (c['ch/stuck'] ?? (choice(ctx) === 'shield' ? 76 : 60))) return;
    return measure(ctx, i);
  }
  // A dog on its chain has him by the leg.
  if (struck && struck.harried) return wounded(ctx, i, struck);
  if (c['ch/mode'] === RUSH) return rush(ctx, i, crew, age);
  if (c['ch/mode'] === SHOVES) return shoves(ctx, i, crew, age);
  if (c['ch/mode'] === REELS) {
    const p = quarry(ctx, crew, v.x[i], v.z[i]).position;
    tread(ctx, i, v.x[i] - p[0], v.z[i] - p[2], 1.4);
    stand(ctx, i, p);
    v.anim[i] = anim.stagger;
    if (age < 16) return;
    measure(ctx, i);
    c['ch/calm'] = ctx.tick;
    return;
  }
  // He does not leave the ring for anybody.
  const [px, , pz] = local(quarry(ctx, crew, v.x[i], v.z[i]).position);
  if (ringed(px, pz) > 1.06) {
    const mid = bowl(RING.x, RING.z);
    a.wind[i] = 0;
    c.swing = 0;
    go(ctx, i, mid[0], mid[2]);
    if (ctx.tick % 240 === 0) {
      if (c.broken === undefined) cue(ctx, 'champion/waits');
      please(ctx, 'idle', 2);
    }
    return;
  }
  const was = c.swing ?? 0;
  // The one that is meant has not come, because nobody is there any more: he begins again.
  if (a.wind[i] || !(c.feinted || c['ch/twice'])) c['ch/idle'] = ctx.tick;
  else if (ctx.tick - (c['ch/idle'] ?? ctx.tick) > 40) {
    c.feinted = 0;
    measure(ctx, i);
  }
  if (!a.wind[i] && !was && !c.feinted && !c['ch/twice'] && looks(ctx, i, crew)) return;
  if (was && kicked(ctx, i, crew, was)) return;
  if (a.orders[i] === 2) a.orders[i] = 0;
  const swing = a.wind[i];
  // The second of two comes from below.
  if (swing && c['ch/twice']) v.anim[i] = anim.attackLow;
  c.swing = swing;
  if (swing > was) {
    // The army gives every blow the time for one step aside. His blade is longer than that.
    const longer = more(BLADE) - heed();
    a.windup[i] += longer;
    c.swing = a.wind[i] += longer;
    // A true one has a shout. A feint has none. It is for whoever has hit him twice the same way, for whoever is gone before the
    // blade comes down, and now and then for everybody.
    c['ch/swings'] = (c['ch/swings'] ?? 0) + 1;
    c.feint = !c.feinted && !c['ch/twice'] && ((c['ch/same'] ?? 0) >= 2 || (c['ch/early'] ?? 0) >= 2 || c['ch/swings'] % 4 === 3) ? 1 : 0;
    c['ch/bolted'] = 0;
    if (!c.feint) cue(ctx, 'champion/shout');
  } else if (c.feint && swing && swing < was && was - 0 <= a.windup[i] * 0.4) {
    // The arm stops. The next one comes at once, and that one is meant.
    a.wind[i] = 0;
    c.swing = 0;
    c.feint = 0;
    c.feinted = 1;
    c['ch/same'] = Math.min(1, c['ch/same'] ?? 0);
    c['ch/early'] = 0;
    a.delay[i] = 9;
    again(ctx, crew, 9);
    cue(ctx, 'champion/feint');
  } else if (was && !swing) {
    c.feinted = 0;
    c['ch/early'] = c['ch/bolted'] ? (c['ch/early'] ?? 0) + 1 : 0;
    // With two wounds on him one swing is not enough any more. The second comes out of the first, and has a shout of its own.
    if ((c['ch/hits'] ?? 0) === HITS - 1 && !c['ch/twice']) {
      c['ch/twice'] = 1;
      a.delay[i] = 8;
      again(ctx, crew, 8);
      return;
    }
    delete c['ch/twice'];
    cue(ctx, 'champion/open');
    mode(ctx, SPENT);
  } else if (swing && swing > a.windup[i] * 0.45) {
    // Whoever is off at the first twitch is read.
    const p = quarry(ctx, crew, v.x[i], v.z[i]), q = p.position, d = flat(q, v.x[i], v.z[i]) || 1;
    if ((p.motion?.ticks && (p.motion.action === 'dive' || p.motion.action === 'roll')) || ((q[0] - v.x[i]) * p.velocity[0] + (q[2] - v.z[i]) * p.velocity[2]) / d > 2.4) c['ch/bolted'] = 1;
  }
}

/** He stays where he is, with his face where it was, or turned to somebody. The army's own orders would turn him to the north meanwhile. */
function stand(ctx: MissionContext, i: number, to?: Vec3) {
  const a = host(ctx).s.army, v = a.view;
  a.wind[i] = 0;
  go(ctx, i, v.x[i], v.z[i]);
  v.yaw[i] = to ? Math.atan2(v.x[i] - to[0], v.z[i] - to[2]) : ctx.counters['ch/footYaw'] ?? v.yaw[i];
}
/** One tick of a way of his own, whichever way he looks. False when something stands there. */
function tread(ctx: MissionContext, i: number, dx: number, dz: number, pace: number, left?: number) {
  const g = host(ctx), v = g.s.army.view, far = Math.hypot(dx, dz) || 1, speed = gather(g, i, dx, dz, Math.min(5.5, pace), left),
    X = v.x[i] + ((dx / far) * speed) / 30, Z = v.z[i] + ((dz / far) * speed) / 30, y = g.world.groundHeight(X, Z, v.y[i] + 0.4);
  if (Math.abs(y - v.y[i]) > 0.42 || g.world.blocked(X, y, Z, 0.34, 1.75)) return false;
  // placed: one step of his own, after the line above has asked the ground and the walls.
  [v.x[i], v.y[i], v.z[i]] = [X, y, Z];
  keep(g, i, (dx / far) * speed, (dz / far) * speed);
  return true;
}
/** Back to looking. The better they are, the shorter he looks. */
function measure(ctx: MissionContext, i: number) {
  const c = ctx.counters, a = host(ctx).s.army;
  a.orders[i] = 0;
  a.delay[i] = 10;
  for (const k of ['ch/stuck', 'ch/kicked', 'ch/calm', 'ch/twice']) delete c[k];
  c['ch/off'] = c['ch/rings'] = 0;
  mode(ctx, CIRCLE);
}
/** The next one may come as soon as the arm is free, also where the army would give them a pause. */
function again(ctx: MissionContext, crew: PlayerState[], ticks: number) {
  for (const p of crew) {
    const guard = guardOf(host(ctx), p);
    guard.strike = Math.min(guard.strike, ctx.tick + ticks);
  }
}
/** A wound. The first puts him on his back, after the second he gives a step and comes on, the third is the last. */
function wounded(ctx: MissionContext, i: number, p: PlayerState) {
  if (counted(ctx, i, p)) return;
  if (ctx.counters['ch/hits'] === HITS - 1) mode(ctx, REELS);
  else lay(ctx, i);
}
/**
 * Between two swings: he keeps them at the end of his blade, goes round them and looks for the moment. True while he does. Whoever hammers
 * at the plate meanwhile is shoved off, and at whoever keeps away he runs.
 */
function looks(ctx: MissionContext, i: number, crew: PlayerState[]): boolean {
  const g = host(ctx), c = ctx.counters, a = g.s.army, v = a.view, x = v.x[i], z = v.z[i], p = quarry(ctx, crew, x, z), q = p.position, d = flat(q, x, z) || 1;
  if ((c['ch/rings'] ?? 0) >= 2) {
    mode(ctx, SHOVES);
    return true;
  }
  c['ch/off'] = d > 5.5 && p.vehicle === null ? (c['ch/off'] ?? 0) + (p.aiming ? 2 : 1) : 0;
  // The same for whoever only ever walks backwards: he does not trot after anybody round the ring.
  const after = c['ch/calm'] !== undefined && ctx.tick - c['ch/calm'] > 75 && d > 2.9 && p.vehicle === null;
  if ((c['ch/off'] > 66 || after) && d < 13 && Math.abs(q[1] - v.y[i]) < 1) {
    mode(ctx, RUSH);
    return true;
  }
  if (c['ch/calm'] === undefined) {
    c['ch/calm'] = ctx.tick + Math.round((c['ch/hits'] === HITS - 1 ? 16 : 34 + ((ctx.tick * 7) % 23)) * (warned(g, 30) / warned({ s: { difficulty: 'regular' } } as typeof g, 30)));
    c['ch/round'] = -(c['ch/round'] ?? 1);
  }
  if (ctx.tick >= c['ch/calm'] || d > 7) {
    if (a.orders[i] === 2) a.delay[i] = 0;
    return false;
  }
  // Round them, and not into the fence or a cart.
  const ux = (x - q[0]) / d, uz = (z - q[2]) / d, out = Math.max(-1.6, Math.min(1.6, (MEASURE - d) * 1.6)), side = c['ch/round'] * (1.5 - 0.5 * Math.abs(out)),
    dx = ux * out - uz * side, dz = uz * out + ux * side, [X, , Z] = local([x + dx, 0, z + dz]);
  const free = ringed(X, Z) < 0.9 && !against(ctx, x + dx * 0.6, z + dz * 0.6) && tread(ctx, i, dx, dz, Math.hypot(dx, dz), 9);
  if (!free) c['ch/round'] = -c['ch/round'];
  stand(ctx, i, q);
  v.anim[i] = free ? anim.walk : anim.brace;
  return true;
}
/** Somebody kicks at him while his arm is up. In a true swing his weight is on the way and he has nothing to stand on. In a feint he has waited for that. */
function kicked(ctx: MissionContext, i: number, crew: PlayerState[], was: number): boolean {
  const g = host(ctx), c = ctx.counters, a = g.s.army, v = a.view;
  // Too early and he still stands on both feet: it only rings.
  const by = was < a.windup[i] * 0.45 && crew.find((p) => {
    const k = g.s.kit[g.playerIndex(p.id)];
    return k.meleeTick === g.s.time && k.frame.buttons & Button.sprint && flat(p.position, v.x[i], v.z[i]) < 2.3 && seen(v, i, p.position).front > 0.3;
  });
  if (!by) return false;
  a.wind[i] = c.swing = c.feinted = 0;
  delete c['ch/twice'];
  c['ch/who'] = by.id;
  if (c.feint) {
    c.feint = 0;
    mode(ctx, SHOVES);
    return true;
  }
  c['ch/kicked'] = 1;
  c['ch/stuck'] = 52;
  // That works once. The next time he waits for the foot.
  c['ch/same'] = 2;
  cue(ctx, 'champion/off');
  please(ctx, 'fall', 0.5);
  stand(ctx, i);
  mode(ctx, SPENT);
  return true;
}
/** With the hilt and the shoulder. It moves somebody more than it hurts him, and then he has room to swing. */
function shoves(ctx: MissionContext, i: number, crew: PlayerState[], age: number) {
  const g = host(ctx), c = ctx.counters, v = g.s.army.view, x = v.x[i], z = v.z[i];
  stand(ctx, i, quarry(ctx, crew, x, z).position);
  v.anim[i] = anim.shove;
  v.phase[i] = Math.min(1, age / 18);
  if (age === 1) cue(ctx, 'champion/answers');
  if (age === 10) for (const p of crew) {
    if (p.vehicle !== null || flat(p.position, x, z) > 2.2 || seen(v, i, p.position).front < 0.3 || Math.abs(p.position[1] - v.y[i]) > 1.2 || dodges(p)) continue;
    hurt(g, p, 6, [x, v.y[i] + 1.3, z], false, true);
    knock(p, p.position[0] - x, p.position[2] - z, 7);
    pushed(g, p);
  }
  if (age < 18) return;
  measure(ctx, i);
  c['ch/calm'] = ctx.tick + 6;
}
const dodges = (p: PlayerState) => !!p.motion?.ticks && (p.motion.action === 'dive' || p.motion.action === 'roll');
/**
 * Down a line that is fixed before he starts, blade first. Past somebody who has stepped off it he has to pull it out of the turf, and
 * carts and stakes stop him as they have stopped his horse.
 */
function rush(ctx: MissionContext, i: number, crew: PlayerState[], age: number) {
  const g = host(ctx), c = ctx.counters, v = g.s.army.view, x = v.x[i], z = v.z[i], p = quarry(ctx, crew, x, z), tell = warned(g, 24);
  if (age <= tell) {
    if (age === 1) cue(ctx, 'champion/rush');
    stand(ctx, i, age < tell - 6 ? p.position : undefined);
    v.anim[i] = anim.brace;
    if (age !== tell - 6) return;
    const d = flat(p.position, x, z) || 1;
    c['ch/ex'] = x + ((p.position[0] - x) / d) * (d + 3.5);
    c['ch/ez'] = z + ((p.position[2] - z) / d) * (d + 3.5);
    c['ch/ran'] = 0;
    c['ch/near'] = Number(against(ctx, x, z));
    return;
  }
  const dx = c['ch/ex'] - x, dz = c['ch/ez'] - z, left = Math.hypot(dx, dz), near = crew.some((q) => flat(q.position, x, z) < 3.4);
  const free = left < 0.35 || tread(ctx, i, dx, dz, 6.6, left + 1);
  stand(ctx, i, left > 0.35 ? [c['ch/ex'], 0, c['ch/ez']] : undefined);
  v.anim[i] = near || c['ch/ran'] || left < 3 ? anim.thrust : anim.run;
  v.phase[i] = Math.min(1, (v.phase[i] || 0) + (near ? 0.09 : 0.02));
  for (const q of crew) {
    if (c['ch/ran'] || q.vehicle !== null || dodges(q) || flat(q.position, x, z) > 1.5 || seen(v, i, q.position).front < 0.35 || Math.abs(q.position[1] - v.y[i]) > 1.2) continue;
    c['ch/ran'] = 1;
    hurt(g, q, 22, [x, v.y[i] + 1.3, z], true, true);
    knock(q, dx, dz, 9, 1);
    pushed(g, q);
  }
  if (c['ch/near'] && !against(ctx, x, z)) c['ch/near'] = 0;
  if (!free || (!c['ch/near'] && against(ctx, x, z))) return wounded(ctx, i, p);
  const [X, , Z] = local([x, 0, z]);
  const [EX, , EZ] = local([c['ch/ex'], 0, c['ch/ez']]);
  // At the fence he stops, but only if it is before him and not behind.
  if (left > 0.35 && (ringed(X, Z) < 0.95 || ringed(EX, EZ) < ringed(X, Z)) && age < tell + 90) return;
  c['ch/stuck'] = c['ch/ran'] ? 34 : 78;
  cue(ctx, 'champion/open');
  mode(ctx, SPENT);
}
/** One that counts. True when it was the last. */
function counted(ctx: MissionContext, i: number, p: PlayerState) {
  const c = ctx.counters;
  c['ch/who'] = p.id;
  c['ch/hits'] = (c['ch/hits'] ?? 0) + 1;
  cue(ctx, 'champion/hit');
  please(ctx, 'fall');
  if (c['ch/hits'] < HITS) return false;
  beaten(ctx, i, false);
  return true;
}
/** Whoever has done it: the one whose shot went where he was hit, or who struck just now from beside him. Fire, a dog, a car: the nearest. */
function striker(ctx: MissionContext, i: number): PlayerState | undefined {
  const g = host(ctx), v = g.s.army.view, far = (p: PlayerState) => flat(p.position, v.x[i], v.z[i]), all = [...standing(ctx)].sort((p, q) => far(p) - far(q));
  const passes = (o: Vec3, d: Vec3) => { const x = v.x[i] - o[0], y = v.y[i] + 1 - o[1], z = v.z[i] - o[2], t = x * d[0] + y * d[1] + z * d[2]; return t > 0 ? Math.hypot(x - d[0] * t, z - d[2] * t) : 99; };
  const shots = g.events.flatMap((e) => (e.type === 'shot' && e.weapon !== 'knife' && e.weapon !== 'poleaxe' && passes(e.origin, e.direction) < 1.2 ? [e] : [])).sort((e, f) => passes(e.origin, e.direction) - passes(f.origin, f.direction));
  const struck = (p: PlayerState) => { const k = g.s.kit[g.playerIndex(p.id)]; return !!k && k.meleeTick >= 0 && g.s.time - k.meleeTick < 2 && far(p) < 3.6; };
  return all.find((p) => p.id === shots[0]?.shooter) ?? all.find(struck) ?? all[0];
}
/**
 * Did anything reach him this tick, and does it count? Everything else is taken back, also a stab that would have been
 * his last: he has as many lives as CHAMPION.md says, whatever is left of his health.
 */
function blow(ctx: MissionContext, i: number): (PlayerState & { harried?: boolean }) | null {
  const g = host(ctx),
    c = ctx.counters,
    a = g.s.army,
    v = a.view,
    id = v.id[i],
    before = c.champion ?? FULL;
  const at = g.events.findIndex((e) => e.type === 'soldierDeath' && e.soldier === id);
  const lostSome = at >= 0 || a.hp[i] < before;
  if (!lostSome) return null;
  if (at >= 0) {
    g.events.splice(at, 1);
    g.s.kills--;
    v.anim[i] = anim.stagger;
  }
  a.hp[i] = before;
  // A friend in front of his shield has nothing to do with a shot that finds the other side.
  const near = striker(ctx, i);
  if (!near) return null;
  const [x, , z] = local([v.x[i], 0, v.z[i]]),
    harried = a.groups.some((name, k) => name.startsWith('chain/') && a.group.some((q, j) => q === k && a.hp[j] > 0 && Math.hypot(v.x[j] - v.x[i], v.z[j] - v.z[i]) < 2.2)),
    // The tall shield has one side. A shot that finds the other one is as good as a blow.
    bare = choice(ctx) === 'shield' && seen(v, i, near.position).right < -0.45,
    open = c['ch/mode'] === SPENT || c['ch/mode'] === DOWN || harried || bare;
  void x;
  void z;
  if (!open) {
    // Plate: he does not even turn his head. A blow that only rings must not hold him up either.
    a.stun[i] = a.flinch[i] = 0;
    a.vx[i] = a.vz[i] = 0;
    if (c['ch/mode'] !== DOWN) a.wind[i] = Math.max(a.wind[i], c.swing ?? 0);
    // And the arm that is on its way stays on its way, also in the picture.
    if (c.swing && !(v.flags[i] & 8)) v.anim[i] = anim.attackHigh;
  }
  // Whoever goes on hammering at it gets an answer.
  if (!open && !(v.flags[i] & 8) && !(c.swing ?? 0) && flat(near.position, v.x[i], v.z[i]) < 2.6) {
    c['ch/rings'] = ctx.tick - (c['ch/rung'] ?? -99) < 75 ? (c['ch/rings'] ?? 0) + 1 : 1;
    c['ch/rung'] = ctx.tick;
    if (c['ch/rings'] >= 2) c['ch/who'] = near.id;
  }
  if (open) return Object.assign(Object.create(near) as PlayerState, { harried });
  if (ctx.tick > (c.rang ?? 0)) {
    c.rang = ctx.tick + 20;
    cue(ctx, 'shield/sparks');
  }
  return null;
}

// --- 3. When he has lost -------------------------------------------------------------------------------------------

function beaten(ctx: MissionContext, i: number, unhurt: boolean) {
  const a = host(ctx).s.army;
  mark(ctx, 'yield');
  if (unhurt) mark(ctx, 'unhurt');
  a.orders[i] = 0;
  a.wind[i] = 0;
  ctx.act({ group: 'champion', pose: 'sit' });
  ctx.act({ group: 'squires', pose: 'guard' });
  cue(ctx, 'moment/yield');
  ctx.act(unhurt ? lines.helmet : lines.yield);
  hush(ctx, 7);
}
const DOOM = 'doom';
function lost(ctx: MissionContext, i: number): boolean {
  const g = host(ctx),
    c = ctx.counters,
    a = g.s.army,
    v = a.view,
    t = since(ctx, 'yield'),
    him: Vec3 = [v.x[i], v.y[i], v.z[i]];
  if (c.spared !== undefined || c.left !== undefined) return since(ctx, c.spared !== undefined ? 'spared' : 'left') > (c.spared !== undefined ? 11 : 4);
  // One blow is enough now, and it is theirs to give.
  if (a.hp[i] < (c.champion ?? 1)) {
    wound(g, i, a.hp[i], [0, 1, 0], 'melee');
    return false;
  }
  // He stays where he knelt, whatever goes on around him.
  a.passive[i] = v.pose[i] = 1;
  a.orders[i] = a.wind[i] = a.stun[i] = 0;
  a.vx[i] = a.vz[i] = 0;
  v.anim[i] = anim.kneel;
  if (t > 2.5 && mark(ctx, 'king/hand')) {
    if (c['king/gone'] === undefined) {
      cue(ctx, 'king/hand');
      ctx.act(lines.ask);
    }
    letIn(ctx, 'doom');
  }
  // Nobody else fights either while it is being decided, also those who have only now come through the gate, and whoever is left of an earlier round.
  a.groups.forEach((name, k) => {
    if (name === 'champion' || name === DOOM) return;
    for (let j = 0; j < v.count; j++) if (a.group[j] === k && a.hp[j] > 0 && !v.pose[j]) {
      v.pose[j] = poses.indexOf('guard');
      a.wind[j] = 0;
    }
  });
  const doom = a.groups.indexOf(DOOM);
  let arrived = false;
  if (doom >= 0 && c.spared === undefined)
    for (let k = 0; k < v.count; k++) {
      if (a.group[k] !== doom || a.hp[k] <= 0) continue;
      const d = Math.hypot(v.x[k] - him[0], v.z[k] - him[2]) || 1;
      if (d < 2.7) arrived = true;
      a.orders[k] = 2;
      a.turnX[k] = him[0] + ((v.x[k] - him[0]) / d) * 2;
      a.turnZ[k] = him[2] + ((v.z[k] - him[2]) / d) * 2;
      a.delay[k] = Math.max(a.delay[k], 15);
    }
  const beside = standing(ctx).filter((p) => flat(p.position, him[0], him[2]) < 2.4);
  if ((arrived || t > 11) && beside.length) {
    mark(ctx, 'spared');
    for (let k = 0; k < v.count; k++) if (a.group[k] === doom) a.orders[k] = 0;
    ctx.act({ group: 'champion', pose: 'join' });
    a.passive[i] = 1;
    cue(ctx, 'champion/spared');
    ctx.act(lines.spared);
    please(ctx, 'mercy', 1.6);
    return false;
  }
  if ((arrived && t > 14) || t > 20) {
    // They take him by the arms. He goes with them, and does not look at anybody.
    mark(ctx, 'left');
    cue(ctx, 'champion/taken');
    ctx.act({ group: 'champion', pose: 'flee' });
    ctx.act({ group: DOOM, pose: 'flee' });
    please(ctx, 'idle', 3);
  }
  return false;
}
function killed(ctx: MissionContext) {
  if (since(ctx, 'champion/dead') >= 2.6 && mark(ctx, 'said/killed')) {
    ctx.act(lines.killed);
    please(ctx, 'kill');
  }
  return since(ctx, 'champion/dead') > 5;
}
/** From then on he is on their side, for as long as the evening lasts. He goes where they go, and strikes whoever strikes them. */
export function beside(ctx: MissionContext) {
  const g = host(ctx),
    c = ctx.counters;
  if (c.spared === undefined) return;
  const i = find(ctx),
    a = g.s.army,
    v = a.view,
    p = standing(ctx)[0];
  if (i < 0 || a.hp[i] <= 0 || !p) return;
  a.passive[i] = 0;
  v.pose[i] = 0;
  a.panic[i] = 0;
  a.hp[i] = a.max[i];
  a.wind[i] = 0;
  a.delay[i] = 60;
  let foe = -1,
    best = 9;
  for (let k = 0; k < v.count; k++) {
    if (k === i || a.hp[k] <= 0 || v.pose[k] || a.passive[k] || v.engine[k] || a.panic[k]) continue;
    const d = Math.min(flat(p.position, v.x[k], v.z[k]), Math.hypot(v.x[k] - v.x[i], v.z[k] - v.z[i]));
    if (d < best) [foe, best] = [k, d];
  }
  const behind: [number, number] = [p.position[0] + Math.sin(p.yaw + 0.7) * 2.6, p.position[2] + Math.cos(p.yaw + 0.7) * 2.6];
  if (foe < 0) return Math.hypot(v.x[i] - behind[0], v.z[i] - behind[1]) > 2 ? go(ctx, i, ...behind) : go(ctx, i, v.x[i], v.z[i]);
  const d = Math.hypot(v.x[foe] - v.x[i], v.z[foe] - v.z[i]);
  if (d > 1.9) return go(ctx, i, v.x[foe], v.z[foe]);
  go(ctx, i, v.x[i], v.z[i]);
  v.yaw[i] = Math.atan2(v.x[i] - v.x[foe], v.z[i] - v.z[foe]);
  if (ctx.tick < (c['ch/next'] ?? 0)) {
    if (ctx.tick > c['ch/next'] - 22) v.anim[i] = anim.attackHigh;
    return;
  }
  c['ch/next'] = ctx.tick + 48;
  wound(g, foe, v.unit[foe] === CAVALRY ? 80 : 130, [Math.sin(v.yaw[i]) * -5, 1, Math.cos(v.yaw[i]) * -5], 'melee');
}
void Button;
