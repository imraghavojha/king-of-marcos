import { TICK_DT } from '../../../src/shared/constants.ts';
import type { Action, MissionContext } from '../../../src/sim/mission.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { pose, poses } from '../../../src/sim/roles.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { areas, hall, OLD_MAIN, PANES, shotAt, targets, TURN } from './places.ts';

// The machines: the bell, the boiler, the store and the gun. All memory is in the saved counters.
type C = MissionContext;
const flat = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[2] - b[2]);
/** Everybody within `r` metres runs, and nobody new comes for `calm` seconds. */
export function scatter(c: C, at: Vec3, r: number, calm: number) {
  const g = host(c), { s } = g, v = s.army.view;
  for (let i = 0; i < v.count; i++) if (s.army.hp[i] > 0 && !v.engine[i] && Math.hypot(v.x[i] - at[0], v.z[i] - at[2]) < r) pose(g, i, 'flee');
  s.acts.calmUntil = Math.max(s.acts.calmUntil, s.time + calm * 30);
  c.counters.regroup = s.time + calm * 30;
}
/** Nobody runs for ever. When the calm is over they come back, instead of standing in a heap at the end of a corridor. */
export function regroup(c: C) {
  const g = host(c), { s } = g, v = s.army.view;
  if (c.counters.regroup === undefined || s.time < c.counters.regroup) return;
  delete c.counters.regroup;
  for (let i = 0; i < v.count; i++) if (s.army.hp[i] > 0 && v.pose[i] === poses.indexOf('flee')) pose(g, i, 'join');
}

/** Doors the Guild has taken off: they carry long things. Found by place, because panel numbers change with every build of the house. */
const DOORS: Vec3[] = [
  // Main doors, both roll-up doors of the makerspace, loading dock, Woods stair, bicycle porch, and the two into the corridor.
  [-623.6, -3.7, 217], [-626.4, -3.7, 219.4], [-641.2, -3.3, 226.3], [-654.5, -3.3, 238.1], [-679.9, -3.1, 225.5], [-676.3, -3.9, 236.2], [-618.2, -3.9, 203.2], [-649.3, -3.6, 214], [-669.2, -3.6, 231.7],
];
export function doors(c: C) {
  // Until the crane has been through one of them, or somebody has got further some other way, every door is barred.
  if ((c.id === 'site' && c.counters['crane/in'] === undefined) || !mark(c, 'doors')) return;
  const w = host(c).world;
  for (const [x, y, z] of DOORS)
    for (const j of w.around(x, z, 1.5)) {
      const { panel, owner, b } = w.boxes[j];
      if (panel.kind !== 'door' || owner !== j || !(w.hp[j] > 0) || Math.hypot(panel.center[0] - x, panel.center[1] - y, panel.center[2] - z) > 1) continue;
      c.act({ collapse: b, panels: [j - w.panelBase(b)!] });
    }
}

// ---- What they can still make. Each workshop that is gone is missing in every fight after it.
export const forging = (c: C) => c.counters['boiler/burst'] === undefined;
export const printing = (c: C) => !c.used('printers');
export const stored = (c: C) => c.counters['store/gone'] === undefined;

/** Two blows and a pause, as long as the fire burns. It rests while they talk at the bench. A sound and not a beat: as a beat it kept everybody quiet who waited for a pause. */
export function hammer(c: C) {
  if ((c.id === 'site' || (c.id === 'forge' && (c.big === '' || c.big === 'over'))) && forging(c) && c.tick % 72 === 66) c.act({ signal: 'forge/hammer' });
}

// ---- The bell
/** A smith runs for it when they notice somebody. Eight seconds, and he can be stopped by killing whoever stands there. */
export function bell(c: C) {
  // While they talk at the bench nobody runs for it, and afterwards bench.ts says what happens.
  if (c.id !== 'forge' || c.counters['bn/begins'] !== undefined || c.used('bell') || c.counters['bell/rung'] !== undefined || !c.seen || c.elapsed < 4) return;
  if (mark(c, 'bell/seen')) c.act({ signal: 'bell/runs' });
  if (since(c, 'bell/seen') < 8 || !c.alive('bellmen')) return;
  mark(c, 'bell/rung');
  for (const a of [{ signal: 'bell/rung' }, { director: true }, { send: ['levy', 'spearman', 'levy', 'manAtArms'], from: 'carts' }] satisfies Action[]) c.act(a);
}

// ---- The boiler
export const FUSE = 7;
export function boiler(c: C) {
  if (!c.used('chain')) return;
  const fuse = c.counters['bn/short'] !== undefined ? 3 : FUSE;
  if (mark(c, 'boiler/opened')) {
    c.act({ signal: 'boiler/valve' });
    // The pressure builds where the boiler stands. The common blow list
    // exposes the last two seconds of the fuse to every nearby actor.
    c.act({ blow: 'forge', out: areas.forge.center, in: fuse + TICK_DT, radius: 7.5, force: 0.9, kind: 'wave', far: 35, speed: 60 });
    c.act({ person: 'classmate', to: 'courtDoor', pace: 'run' });
    scatter(c, areas.forge.center, 14, FUSE + 6);
  }
  if (since(c, 'boiler/opened') > fuse && mark(c, 'boiler/burst')) {
    c.act({ signal: 'boiler/burst' });
    c.act({ blast: 'forge', radius: 7.5, damage: 130, kind: 'propane' });
  }
}

// ---- The store
function windowBroken(c: C) {
  if (c.tick % 5) return false;
  const w = host(c).world;
  // By place, because panel numbers change with every build of the house. The first time all of them must be whole.
  return PANES.some(([x, y, z]) => w.around(x, z, 0.6).some((j) => { const { panel, owner } = w.boxes[j], [a, b, d] = panel.center; return owner === j && panel.surface === 'glass' && !(w.hp[j] > 0) && Math.hypot(a - x, b - y, d - z) < 0.4; }));
}
/** Glass is thin. Whatever breaks it, a shot or a brick or a grenade, reaches what stands behind it. */
export function store(c: C) {
  if (c.counters['store/gone'] !== undefined) {
    // One drum after another.
    for (const [k, t] of [0.35, 0.8, 1.5].entries())
      if (since(c, 'store/gone') > t && mark(c, 'store/' + k)) c.act({ blast: hall((k - 1) * 4.5, 0.5, 0.8), radius: 5 + k, damage: 110, kind: 'propane' });
    return;
  }
  // From inside: the tap on the big drum, and seven seconds.
  if (c.used('tap') && mark(c, 'tap/open')) {
    c.act({ signal: 'store/tap' });
    // Like the boiler crew, clear the room when the fuse starts. Otherwise
    // the men guarding the drums throw fire into their own powder.
    scatter(c, areas.store.center, 14, FUSE + 6);
  }
  if (!c.used('drums') && since(c, 'tap/open') < FUSE && !windowBroken(c)) return;
  mark(c, 'store/gone');
  c.act({ signal: 'store/gone' });
  for (const id of ['drums', 'tap']) c.act({ setProp: id, active: false });
  c.act({ blast: 'store', radius: 7, damage: 260, kind: 'firePot' });
  scatter(c, areas.store.center, 26, 12);
}

// ---- The gun
export const turned = (c: C) => (c.counters['gun/turn'] ?? 0) / 30;
export const fired = (c: C) => c.counters['gun/fired'] !== undefined;
const running = (c: C) => c.counters['gun/runs'] === 1;
/** Index of what the barrel points at now, or -1. */
export function aimed(c: C) {
  const t = turned(c);
  return targets.findIndex((x, i) => t >= x.from && t < (targets[i + 1]?.from ?? Infinity));
}
const bearing = (to: Vec3) => Math.atan2(areas.gun.center[0] - to[0], areas.gun.center[2] - to[2]);
/** Yaw of the barrel. It swings from Old Main to the south and on to the west, and rests a while on each target. */
export function barrel(t: number) {
  const stops = [{ yaw: bearing(OLD_MAIN), from: 0, to: 0 }, ...targets.map((x) => ({ yaw: bearing(x.at), from: x.from, to: x.to }))];
  let k = stops.length - 1;
  while (k > 0 && t < stops[k].from) k--;
  const a = stops[k], b = stops[k + 1];
  if (!b || t <= a.to) return a.yaw;
  const f = (t - a.to) / (b.from - a.to), way = Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw));
  return a.yaw + way * f;
}
export function gun(c: C) {
  const g = host(c), { counters: n } = c, v = g.s.army.view, at = areas.hoist.center;
  if (fired(c)) return;
  if (running(c)) {
    n['gun/turn'] = Math.min(TURN * 30, (n['gun/turn'] ?? 0) + 1);
    // One man at the chain is enough to stop it, once he has had two thirds of a second with it. Running past is not enough.
    let there = false;
    for (let i = 0; i < v.count && !there; i++)
      there = g.s.army.hp[i] > 0 && !v.pose[i] && !v.engine[i] && Math.abs(v.y[i] - at[1]) < 2 && Math.hypot(v.x[i] - at[0], v.z[i] - at[2]) < 1.7;
    n['gun/held'] = Math.max(0, (n['gun/held'] ?? 0) + (there ? 1 : -0.5));
    if (n['gun/held'] > 20) {
      n['gun/held'] = n['gun/runs'] = 0;
      c.act({ setProp: 'hoist', active: true });
      c.act({ signal: 'gun/jam' });
      mark(c, 'gun/jammed');
    }
    if (turned(c) >= TURN) n['gun/runs'] = 0;
  } else if (c.id === 'gun' && turned(c) < TURN && !c.prop('hoist')?.active && n['gun/lit'] === undefined) {
    n['gun/runs'] = 1;
    mark(c, 'gun/first');
    c.act({ signal: 'gun/turns' });
  }
  // Nobody stands in front of it. As it swings, a whole side of the lawn runs, and comes back when it has passed.
  if (running(c) && c.tick % 10 === 0) {
    const way = barrel(turned(c) + 1), [gx, , gz] = areas.gun.center;
    let ran = false;
    for (let i = 0; i < v.count; i++) {
      if (!(g.s.army.hp[i] > 0) || v.engine[i] || v.pose[i] === poses.indexOf('flee')) continue;
      const dx = v.x[i] - gx, dz = v.z[i] - gz, d = Math.hypot(dx, dz);
      if (d < 5 || d > 75 || (-dx * Math.sin(way) - dz * Math.cos(way)) / d < 0.94) continue;
      pose(g, i, 'flee');
      ran = true;
    }
    if (ran) {
      n.regroup = Math.max(n.regroup ?? 0, g.s.time + 150);
      mark(c, 'gun/ran');
    }
  }
  const yaw = barrel(turned(c)), [x, y, z] = areas.gun.center;
  c.act({ moveProp: 'aim', at: [x - Math.sin(yaw) * 20, y + 1.6, z - Math.cos(yaw) * 20] });
  const k = aimed(c);
  if (k >= 0 && !c.used('fuse') && c.counters['gun/lit'] === undefined && !c.prop('fuse')?.active) c.act({ setProp: 'fuse', active: true });
  // Nobody names a target once it is lit.
  if (k >= 0 && n['gun/lit'] === undefined) mark(c, 'on/' + targets[k].id);
  // All the way round, and everybody has his hands full. Then somebody else does it.
  if (turned(c) >= TURN && mark(c, 'gun/round')) c.act({ person: 'classmate', to: 'fuse', pace: 'run' });
  if (since(c, 'gun/round') > 13 && !c.used('fuse') && n['way/lights'] === undefined && n['gun/lit'] === undefined) {
    const h = c.person('classmate'), [x,y,z] = areas.fuse.center;
    if (h && !h.down && Math.hypot(h.position[0]-x, h.position[1]-y, h.position[2]-z) < 2.2) mark(c, 'fuse/hers');
    else delete n['fuse/hers'];
  }
  if (!c.used('fuse') && since(c, 'fuse/hers') < 1.6) return;
  if (mark(c, 'gun/lit')) {
    n['gun/runs'] = 0;
    // Read the same aim point as the stage, including at a tie between stops.
    n['gun/at'] = targets.indexOf(shotAt(bearing(c.prop('aim')!.position)));
    c.act({ signal: 'gun/lit' });
    c.act({ setProp: 'hoist', active: false });
    c.act({ setProp: 'fuse', active: false });
    scatter(c, areas.gun.center, 16, 9);
  }
  if (since(c, 'gun/lit') < 2.2) return;
  mark(c, 'gun/fired');
  scatter(c, areas.gun.center, 24, 9);
  c.act({ signal: 'film/recoil' });
  c.act({ signal: 'gun/fired' });
}
/** The rooftop watch is a fixed target. A shot at the wagons or camp
 * must not send it rolling off its roof towards the trees in the street. */
export function keeps(c: C) {
  const g = host(c), a = g.s.army, v = a.view;
  for (let i = 0; i < v.count; i++) {
    if (v.engine[i] !== 4 || a.hp[i] <= 0 || a.groups[a.group[i]] !== 'watch') continue;
    if (!a.passive[i] || poses[v.pose[i]] !== 'guard') pose(g, i, 'guard');
  }
}
/** What the ball does. It arrives a third of a second later, and then it goes on. */
export function impact(c: C) {
  if (!fired(c)) return;
  const age = since(c, 'gun/fired'), k = c.counters['gun/at'] ?? 0, target = targets[k], [x, y, z] = target.at;
  if (age > 0.3 && mark(c, 'gun/hits')) {
    c.act({ signal: 'gun/hits' });
    c.act({ blast: target.at, radius: 8, damage: 400, kind: 'dynamite' });
    if (target.id === 'watch') {
      const a = host(c).s.army, i = a.view.engine.subarray(0, a.view.count).indexOf(4);
      if (i >= 0 && a.hp[i] > 0) c.act({ blast: [a.view.x[i], a.view.y[i] + 3, a.view.z[i]], radius: 6, damage: 9000, kind: 'boulder' });
    }
    scatter(c, target.at, 34, 14);
  }
  // Powder does not go off once.
  for (const [i, t] of [0.9, 1.5, 2.4].entries())
    if (age > t && target.id !== 'watch' && mark(c, 'gun/after' + i)) c.act({ blast: [x + (i - 1) * 3.4, y, z + ((i * 7) % 3) - 1], radius: 6, damage: 200, kind: 'propane' });
}

/** It is over: whoever is still after them gives up. */
export function calm(c: C) {
  const g = host(c), v = g.s.army.view;
  for (let i = 0; i < v.count; i++) if (g.s.army.hp[i] > 0 && !v.engine[i] && flat([v.x[i], 0, v.z[i]], areas.door.center) < 90) pose(g, i, 'flee');
  g.s.missiles.length = 0;
}
/** The last second. Nobody can hurt anybody any more: the near ones run, the others stand where they are and look. */
export function peace(c: C, at: Vec3, near: number) {
  const g = host(c), { s } = g, v = s.army.view;
  delete c.counters.regroup;
  for (let i = 0; i < v.count; i++) if (s.army.hp[i] > 0 && !v.engine[i]) pose(g, i, Math.hypot(v.x[i] - at[0], v.z[i] - at[2]) < near ? 'flee' : 'guard');
  s.missiles.length = 0;
  s.acts.calmUntil = s.time + 3000;
}
