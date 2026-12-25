import type { MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { anim } from '../../../src/sim/state.ts';
import { hurt, wound } from '../../../src/sim/combat.ts';
import { strikesAt, turn } from '../../../src/sim/front.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { GATES, RING, ringed, things } from './camp.ts';
import { bowl, east, local, north, south } from './places.ts';
import { please } from './crowd.ts';
import { inTower } from './siege.ts';

// Round two. They ride round and round along the fence and hurt nobody there. Then a horn, and one of them stops, and men
// throw torches down on both sides of the line he is going to take. Two seconds later he takes it. A horse cannot turn, and
// it does not jump a cart: whoever has one between himself and the rider has already won that pass.

/** Seconds from the horn to the first step of the horse. */
export const WARNING = 2.3;
/** Two lines at once, but only in the last wave. The props laneA0, laneB0, laneA1 and laneB1 say where they are. */
export const LANES = [0, 1] as const;
const DOORS: { at: [number, number]; gate: string; yaw: number }[] = [
  { at: [2, 82], gate: 'south', yaw: north }, { at: [-34, 14], gate: 'west', yaw: east }, { at: [14, -22], gate: 'north', yaw: south }, { at: [-30, 62], gate: 'south', yaw: east },
];
const cue = (ctx: MissionContext, signal: string) => ctx.act({ signal });

/** What brings a horse down: the carts and the stakes that stand inside the ring, and the tower once it lies there. */
const posts = things.filter((t) => (t.kind === 'wreck' || t.kind === 'stakes') && ringed(t.x, t.z) < 0.85);
export function trips(ctx: MissionContext, x: number, z: number): boolean {
  const [X, , Z] = local([x, 0, z]);
  return posts.some((t) => Math.hypot(t.x - X, t.z - Z) < 2.4) || inTower(ctx, x, z, 0.7);
}

export const doors = DOORS.length;
export function rider(ctx: MissionContext, i: number) {
  const door = DOORS[i];
  cue(ctx, 'door/' + i);
  ctx.act({ spawn: { unit: 'cavalry', at: bowl(...door.at), group: 'r2', yaw: door.yaw, contingent: 'orsola', fixed: true } });
  const a = host(ctx).s.army,
    n = a.view.count - 1;
  a.hp[n] = a.max[n] = 98;
  ctx.counters['way/' + a.view.id[n]] = GATES.findIndex((g) => g.name === door.gate);
}

/** From a point through another, seven metres on, or to the fence. */
function beyond(from: Vec3, through: Vec3): [number, number] {
  const [x, , z] = local(from),
    [tx, , tz] = local(through),
    d = Math.hypot(tx - x, tz - z) || 1,
    ux = (tx - x) / d,
    uz = (tz - z) / d;
  let k = d;
  while (k < d + 7 && ringed(x + ux * (k + 1), z + uz * (k + 1)) < 0.88) k += 1;
  return [x + ux * k, z + uz * k];
}

export function circling(ctx: MissionContext) {
  const g = host(ctx),
    c = ctx.counters,
    a = g.s.army,
    v = a.view,
    group = a.groups.indexOf('r2');
  if (group < 0 || c.balk) return;
  const alive: number[] = [];
  for (let i = 0; i < v.count; i++) if (a.group[i] === group && a.hp[i] > 0) alive.push(i);
  const go = (i: number, X: number, Z: number) => {
    a.orders[i] = 2;
    a.turnX[i] = X;
    a.turnZ[i] = Z;
    // He does not fence from the saddle. What he does is written on the ground in fire.
    a.wind[i] = 0;
    a.delay[i] = Math.max(a.delay[i], 25);
  };
  const crew = ctx.players.filter((p) => p.health > 0),
    lanes = LANES.filter((L) => !L || (c['r2/w1'] !== undefined && alive.length > 2)),
    busy = new Map<number, number>();
  for (const L of LANES) if (c['lane/who' + L] !== undefined) busy.set(c['lane/who' + L], L);

  // Whose turn is it?
  for (const L of lanes) {
    if (c['lane/who' + L] !== undefined || !crew.length || ctx.tick < (c['lane/next' + L] ?? c.pass ?? 0)) continue;
    const p = crew[(c.passes = (c.passes ?? 0) + 1) % crew.length];
    if (ringed(...(([x, , z]) => [x, z] as [number, number])(local(p.position))) > 1.02) continue;
    let who = -1,
      best = 0;
    for (const i of alive) {
      const d = Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]);
      // From far enough away to be seen, and not the same one twice.
      if ((c['way/' + v.id[i]] ?? 0) >= 0 || busy.has(v.id[i]) || d < 11 || c['lane/last'] === v.id[i]) continue;
      if (d > best) [who, best] = [i, d];
    }
    if (who < 0 && alive.length === 1 && Math.hypot(v.x[alive[0]] - p.position[0], v.z[alive[0]] - p.position[2]) > 11 && (c['way/' + v.id[alive[0]]] ?? 0) < 0) who = alive[0];
    // Two strike at him already: the next one's turn, or his a little later.
    if (who < 0 || !turn(g, who, p, 2)) continue;
    const from: Vec3 = [v.x[who], v.y[who], v.z[who]],
      // Somebody who has lost this round before, or lies there every time, they ride past. It is close enough for the stand.
      // Whoever has got behind a cart, as he was told, is ridden at straight through it.
      hides = posts.some((t) => { const [X, , Z] = local(p.position); return Math.hypot(t.x - X, t.z - Z) < 3; }),
      miss = !hides && (g.s.director.recovering || (c['fell/' + p.id] ?? 0) >= 2) ? 2.7 : 0,
      far = Math.hypot(p.position[0] - from[0], p.position[2] - from[2]) || 1,
      at: Vec3 = [p.position[0] + ((p.position[2] - from[2]) / far) * miss, p.position[1], p.position[2] - ((p.position[0] - from[0]) / far) * miss],
      [ex, ez] = beyond(from, at);
    c['lane/who' + L] = c['lane/last'] = v.id[who];
    c['lane/at' + L] = ctx.tick;
    c['lane/hit' + L] = 0;
    busy.set(v.id[who], L);
    ctx.act({ moveProp: 'laneA' + L, at: from });
    ctx.act({ moveProp: 'laneB' + L, at: bowl(ex, ez, 0.17) });
    for (const end of ['A', 'B']) ctx.act({ setProp: 'lane' + end + L, active: true });
    cue(ctx, 'rider/horn');
    cue(ctx, 'rider/lane' + L);
  }

  // Nobody has the room for it: whoever chases them along the fence is always close to all of them. After two seconds of that
  // the furthest one draws off across the ring, and there he turns. It used to stop the round until the clock ended it.
  if (busy.size || alive.some((i) => (c['way/' + v.id[i]] ?? 0) >= 0)) delete c['lane/quiet'];
  else c['lane/quiet'] ??= ctx.tick;
  const prey = ctx.tick - (c['lane/quiet'] ?? ctx.tick) > 60 ? crew.find((p) => ringed(...flat(local(p.position))) <= 1.02) : undefined,
    away = (i: number) => Math.hypot(v.x[i] - prey!.position[0], v.z[i] - prey!.position[2]),
    off = prey && alive.filter((i) => alive.length === 1 || c['lane/last'] !== v.id[i]).sort((p, q) => away(q) - away(p))[0];
  let n = 0;
  for (const i of alive) {
    n++;
    if (i === off) {
      const [x, , z] = local(prey!.position),
        at = Math.atan2(RING.z - z, RING.x - x);
      go(i, ...flat(bowl(RING.x + Math.cos(at) * RING.rx * 0.78, RING.z + Math.sin(at) * RING.rz * 0.78)));
      continue;
    }
    const id = v.id[i],
      key = 'way/' + id,
      way = c[key],
      [x, , z] = local([v.x[i], 0, v.z[i]]);
    if (way !== undefined && way >= 0) {
      // First through the gate, then inside it.
      const gate = GATES[way];
      if (ringed(x, z) < 0.9) c[key] = -1;
      else go(i, ...flat(bowl(gate.x + (RING.x - gate.x) * 0.28, gate.z + (RING.z - gate.z) * 0.28)));
      continue;
    }
    const L = busy.get(id);
    if (L !== undefined) {
      pass(ctx, i, L, go);
      continue;
    }
    const at = Math.atan2((z - RING.z) / RING.rz, (x - RING.x) / RING.rx) + 0.42,
      lane = 0.84 - (n % 3) * 0.05;
    go(i, ...flat(bowl(RING.x + Math.cos(at) * RING.rx * lane, RING.z + Math.sin(at) * RING.rz * lane)));
  }
  // A lane whose rider is gone is only a row of torches.
  for (const L of LANES) if (c['lane/who' + L] !== undefined && !alive.some((i) => v.id[i] === c['lane/who' + L])) close(ctx, L, alive.length);
}
const flat = ([x, , z]: Vec3): [number, number] => [x, z];

function pass(ctx: MissionContext, i: number, L: number, go: (i: number, X: number, Z: number) => void) {
  const g = host(ctx),
    c = ctx.counters,
    a = g.s.army,
    v = a.view,
    age = (ctx.tick - c['lane/at' + L]) / 30,
    end = ctx.prop('laneB' + L)!.position,
    x = v.x[i],
    z = v.z[i];
  if (c['lane/spent' + L] !== undefined) {
    // He has gone past, and has to stop the horse before he can turn it. That is when it can be reached.
    go(i, x, z);
    if (since(ctx, 'lane/spent' + L) > 2.8) close(ctx, L, ctx.alive('r2'));
    return;
  }
  const whom = c['lane/hit' + L] ? undefined : ctx.players.find((p) => p.id === a.target[i] && p.health > 0);
  if (whom) strikesAt(g, i, whom, 2);
  if (age < WARNING) {
    go(i, x, z);
    v.yaw[i] = Math.atan2(x - end[0], z - end[2]);
    return;
  }
  if (mark(ctx, 'lane/rode' + L)) cue(ctx, 'rider/rides' + L);
  go(i, end[0], end[2]);
  if (age > WARNING + 0.35 && trips(ctx, x, z)) {
    cue(ctx, 'rider/falls');
    wound(g, i, a.hp[i], [Math.sin(v.yaw[i]) * -6, 5, Math.cos(v.yaw[i]) * -6], 'crush');
    return;
  }
  for (const p of ctx.players) {
    const dx = p.position[0] - x,
      dz = p.position[2] - z,
      d = Math.hypot(dx, dz);
    if (p.health <= 0 || p.vehicle !== null || c['lane/hit' + L] || d > 1.95 || Math.abs(p.position[1] - v.y[i]) > 1.7) continue;
    if ((-dx * Math.sin(v.yaw[i]) - dz * Math.cos(v.yaw[i])) / (d || 1) < 0.1) continue;
    if (p.motion?.ticks && (p.motion.action === 'dive' || p.motion.action === 'roll')) continue;
    c['lane/hit' + L] = 1;
    v.anim[i] = anim.thrust;
    hurt(g, p, 26, [x, v.y[i] + 1.6, z], true, true);
  }
  if (Math.hypot(end[0] - x, end[2] - z) > 1.8 && age < WARNING + 6) return;
  // Not a scratch on anybody. The people nearest to it have seen how close it was.
  if (!c['lane/hit' + L]) {
    please(ctx, 'blow', 0.5);
    // Stepping out of the way of a lance is not standing about.
    c.busy = ctx.tick;
  }
  mark(ctx, 'lane/spent' + L);
}
function close(ctx: MissionContext, L: number, left: number) {
  const c = ctx.counters;
  for (const key of ['who', 'at', 'hit', 'spent', 'rode']) delete c['lane/' + key + L];
  for (const end of ['A', 'B']) ctx.act({ setProp: 'lane' + end + L, active: false });
  c['lane/next' + L] = ctx.tick + 30 * Math.max(1.6, 5 - left);
}
