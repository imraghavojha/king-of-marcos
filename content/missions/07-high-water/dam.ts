import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { sewellStage, type Flood } from '../../../src/shared/height.ts';
import { ANIMS } from '../../../src/shared/constants.ts';
import { hurt, wound } from '../../../src/sim/combat.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { settle } from '../06-home-court/solid.ts';
import { pose } from '../../../src/sim/roles.ts';
import { along, areas, bays, DAM, down, FULL, wedges } from './places.ts';
import { lines } from './lines.ts';

/**
 * Three wedges hold the river. The first one out wakes everybody. After the second it goes by itself in 25 seconds, or at
 * once with the third. Then five seconds in which every man in the bed looks up, and then the water.
 * Order and times from docs/references/war-films.md, 5.
 */
type C = MissionContext;
export const PATIENCE = 25, WARNING = 5;
/** A crest that stands a metre over the lawns, so that it looks over the edge at whoever is up there. */
export const closed: Flood = { startZ: 42, endZ: 265, frontZ: 32, drawdown: 3, crest: 2.7 };
const cue = (signal: string): Action => ({ signal });
const stagger = ANIMS.indexOf('stagger'), knocked = ANIMS.indexOf('knockdown');

export const out = (c: C, k: number) => c.used('wedge' + k) && !c.prop('wedge' + k)?.active;
export const gone = (c: C) => since(c, 'dam/goes') >= 0;
export const broken = (c: C) => since(c, 'dam/breaks') >= 0;
/** The front has left the park. */
export const over = (c: C) => since(c, 'wave/over') >= 0;
const count = (c: C) => wedges.filter((_, k) => out(c, k)).length;
/** The nearest one that still holds. */
export function next(c: C): Vec3 | null {
  if (gone(c)) return null;
  const p = c.players.find((q) => q.health > 0)?.position ?? areas.crown.center;
  const left = wedges.filter((_, k) => !out(c, k)).sort((a, b) => Math.hypot(a[0] - p[0], a[2] - p[2]) - Math.hypot(b[0] - p[0], b[2] - p[2]));
  return left[0] ?? null;
}

function pull(c: C, k: number) {
  const g = host(c), i = g.mission.props!.findIndex((p) => p.id === 'wedge' + k);
  if (!out(c, k)) g.runtime.activate(i);
}
/** An explosion at the dam does the work of a hammer. A bullet does not. */
function blasts(c: C) {
  const w = host(c).world, base = w.panelBase(DAM);
  if (base === undefined || broken(c)) return;
  bays.forEach((at, k) => {
    const key = 'bay/' + k, was = c.counters[key] ?? FULL, now = w.hp[base + k];
    if (was - now > 120 || now <= 0) {
      const near = wedges.map((p, n) => [Math.abs(p[0] - at[0]), n]).filter(([, n]) => !out(c, n)).sort((a, b) => a[0] - b[0])[0];
      if (near && since(c, 'blasted') < 0) { c.counters.blasted = c.tick; pull(c, near[1]); }
    }
    c.counters[key] = now;
  });
  if (since(c, 'blasted') > 0.5) delete c.counters.blasted;
}
/** Nobody is there, and one of the crew is alive: they drive it back in. */
function mend(c: C) {
  if (count(c) !== 1 || c.near('crown', 26) || c.near('foot', 26)) { delete c.counters.mend; return; }
  c.counters.mend ??= c.tick;
  if (since(c, 'mend') < 40 || !c.alive('crew')) return;
  delete c.counters.mend;
  wedges.forEach((_, k) => { if (out(c, k)) { c.counters['mended/' + k] = (c.counters['mended/' + k] ?? 0) + 1; delete c.counters['work/wedge' + k]; c.act({ setProp: 'wedge' + k, active: true }); c.act(cue('dam/mended' + k)); } });
  c.act(lines.back);
}

export function dam(c: C) {
  settle(host(c).world, host(c).mission.structures, host(c).s.props);
  if (over(c)) return;
  blasts(c);
  const n = count(c);
  wedges.forEach((_, k) => { if (out(c, k) && mark(c, 'jet/' + k + '/' + (c.counters['mended/' + k] ?? 0))) c.act(cue('dam/jet' + k)); });
  if (n >= 1 && mark(c, 'dam/first')) {
    for (const a of [cue('drum/stops'), cue('horn'), { group: 'crew', pose: 'join' }] as Action[]) c.act(a);
    // They have seen it. The whole body turns round and comes for its dam.
    mark(c, 'bed/turned');
  }
  // Whoever fell in behind the dam is wearing twenty kilos of iron.
  if (c.tick % 30 === 0) {
    const g = host(c), a = g.s.army, v = a.view;
    for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && v.z[i] < 43.4 && v.z[i] > 0 && v.x[i] > 452 && v.x[i] < 476 && v.y[i] < -42.35) wound(g, i, 45, [0, -1, 0], 'fall');
  }
  if (!gone(c)) mend(c);
  if (n >= 2 && mark(c, 'dam/second')) c.act(cue('dam/groan'));
  if ((n >= 3 || since(c, 'dam/second') > PATIENCE) && mark(c, 'dam/goes')) {
    for (const k of [0, 1, 2]) { if (!out(c, k)) c.act({ setProp: 'wedge' + k, active: false }); }
    // Said to whoever is down there. If nobody is, somebody only hears it.
    const below = c.players.some((p) => p.health > 0 && p.position[1] < -41.9);
    for (const a of [cue('wave/birds'), below ? lines.run : lines.birds, { director: false }] as Action[]) c.act(a);
  }
  if (!gone(c)) return;
  if (since(c, 'dam/goes') > WARNING && mark(c, 'dam/breaks')) {
    for (const a of [cue('dam/breaks'), { ladder: 'dam/west', state: 'topple' }, { ladder: 'dam/east', state: 'topple' }] as Action[]) c.act(a);
    for (const k of [0, 1, 2]) c.act({ setProp: 'wedge' + k, active: false });
  }
  if (!broken(c)) return;
  // It is solid while the prop of the same name is active, here and on every screen. The stage draws how it goes.
  const age = since(c, 'dam/breaks');
  if (age > 0.3 && c.prop('dam')?.active) c.act({ setProp: 'dam', active: false });
  release(c, age);
}

/** The front runs at 12 m/s. It strikes everybody once, by how deep they stand, and takes some of them with it for a while. */
function release(c: C, age: number) {
  const g = host(c), a = g.s.army, v = a.view, { ground } = g.world;
  const ticks = Math.round(age * 30), flood = { ...sewellStage({ ...closed }, ticks, 0) }, last = 32 + Math.max(0, ticks - 1) * 0.4;
  const settled = flood.drawdown === 0;
  c.act({ flood: settled ? flood : { ...flood, crest: closed.crest } });
  if (!ground) return;
  if (settled) {
    if (mark(c, 'wave/over')) c.act(cue('wave/after'));
    // Whoever is still in it does not get out by himself.
    for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.engine[i] && v.y[i] < -42.3 && Math.abs(v.z[i] - 150) < 116 && ground.waterLevel(v.x[i], v.z[i]) - v.y[i] > 0.5) wound(g, i, 9999, [0, 1, 1], 'fall');
    return;
  }
  const front = flood.frontZ, passed = (z: number) => z > last - 3 && z <= front - 3;
  if (front > 60 && mark(c, 'wave/front')) c.act(cue('wave/front'));
  if (front > 100 && mark(c, 'wave/hits')) c.act(cue('wave/hits'));
  for (let i = 0; i < v.count; i++) {
    if (a.hp[i] <= 0 || v.engine[i] || v.x[i] < 335 || v.x[i] > 490 || v.y[i] > -41.75) continue;
    const z = v.z[i];
    if (z > front - 3 || z < front - 34) continue;
    const { s, off } = along(v.x[i], z), way = down(s);
    if (off > way.half + 1.5) continue;
    if (passed(z) && i % 5 < 3) { wound(g, i, 9999, [way.dx * 7, 3.4, way.dz * 7], 'fall'); continue; }
    // The others go with it: arms, a shield, gone, there again.
    a.passive[i] = 1;
    const to = down(s + 9.5 / 30), side = 0.05 * Math.sin(i * 5 + c.tick * 0.2);
    v.x[i] += to.x - way.x + side * way.dz;
    v.z[i] += to.z - way.z - side * way.dx;
    const level = ground.waterLevel(v.x[i], v.z[i]);
    // Washed up against the wall, where there is no water to carry him.
    if (!Number.isFinite(level)) { wound(g, i, 9999, [way.dx * 3, 1, way.dz * 3], 'fall'); continue; }
    v.y[i] = level - 1.05 + 0.28 * Math.sin(c.tick * 0.31 + i);
    v.yaw[i] += 0.16 * Math.sin(i);
    v.anim[i] = (c.tick + i * 5) % 34 < 17 ? stagger : knocked;
    v.phase[i] = ((c.tick + i * 3) % 30) / 30;
    if ((c.tick + i * 7) % 47 === 0) wound(g, i, 9999, [way.dx * 5, 2, way.dz * 5], 'fall');
  }
  for (const p of g.s.players) if (p.health > 0 && p.vehicle === null && passed(p.position[2])) {
    const d = ground.waterLevel(p.position[0], p.position[2]) - p.position[1];
    if (d > 0.6 && p.health > 1) hurt(g, p, Math.min(p.health - 1, d > 1.1 ? 45 : 20), [p.position[0], p.position[1], p.position[2] - 3]);
  }
}
/** Nobody gives an order any more. Those further off sit down where they are, the others go. Asked again and again, because habit is strong. */
export function calm(c: C) {
  const g = host(c), a = g.s.army, v = a.view;
  g.s.missiles.length = 0;
  if (c.tick % 8) return;
  for (let i = 0; i < v.count; i++) {
    if (a.hp[i] <= 0 || v.engine[i] || a.boss[i] || (v.pose[i] && since(c, 'calm/' + 0) >= 0)) continue;
    const far = Math.min(...c.players.map((p) => Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2])));
    // Nobody sits down on somebody else.
    let taken = false;
    for (let j = 0; j < i && !taken; j++) taken = a.hp[j] > 0 && Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j]) < 0.5;
    pose(g, i, far > 13 && i % 3 && !taken ? 'sit' : 'flee');
  }
  mark(c, 'calm/0');
}
