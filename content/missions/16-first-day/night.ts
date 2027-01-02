import type { MissionContext, Spawn } from '../../../src/sim/mission.ts';
import type { UnitId, Vec3 } from '../../../src/shared/types.ts';
import { heroId, setPanels } from '../../../src/shared/city-load.ts';
import { launch, wound } from '../../../src/sim/combat.ts';
import { anim, unit } from '../../../src/sim/state.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { areas, bays, BRIDGES, DARK, FIRES, HILL_FROM, THEIRS, towerLong, towerSpeed, towerTurn, towerWays } from './places.ts';
import { calls, clings, deckClear, lands, lastLadders, drop, fighting, hush, ladders, most, pane, send, unseen } from './ladders.ts';
import { lines } from './lines.ts';

// The siege. It runs every tick and reads the world. All memory is in the saved counters, so any moment can be restarted.
type C = MissionContext;
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const later = (c: C, key: string, from: string, seconds: number) => since(c, from) >= seconds && mark(c, key);
const standing = (c: C) => c.players.filter((p) => p.health > 0);
const men = (c: C, unit: Spawn['unit'], at: Vec3 | string, group: string, count = 1, more: Partial<Spawn> = {}) =>
  c.act({ spawn: { unit, at, group, count, ...more } });

/** Slots in the army of a group, alive or not. */
export function slots(c: C, name: string) {
  const a = host(c).s.army, k = a.groups.indexOf(name), out: number[] = [];
  if (k > 0) for (let i = 0; i < a.view.count; i++) if (a.group[i] === k) out.push(i);
  return out;
}
/** Ranks that hear and see nothing but what this mission tells them. */
export function still(c: C) {
  if (!mark(c, 'still')) return;
  const { steady, calm } = host(c).s.army;
  for (const name of ['hill', 'mass0', 'mass1', 'mass2', 'mass3']) for (const i of slots(c, name)) [steady[i], calm[i]] = [4e9, 1];
  seat(c);
}
/** They are placed from below, on the bare earth. Walks, steps and paving lie on top of that, by up to a metre and a half: up with them, and nobody inside a wall. */
function seat(c: C) {
  const { s, world } = host(c), v = s.army.view;
  for (const i of slots(c, 'hill')) {
    const y = world.groundHeight(v.x[i], v.z[i], v.y[i] + 2.6);
    if (world.blocked(v.x[i], y, v.z[i], 0.25, 1.5) || world.groundHeight(v.x[i], v.z[i], y + 40) > y + 1) c.retire(v.id[i]);
    else v.y[i] = y;
  }
}
/** A cloud nobody sees through. It hangs where it is. */
export function dust(c: C, at: Vec3[], seconds: number, radius = 5) {
  const { smoke } = host(c).s;
  for (const [x, y, z] of at) if (smoke.length < 48) smoke.push({ soldier: 0, position: [x, y + 1.6, z], radius, ticks: Math.round(seconds * 30) });
}
/** Something that goes on burning. The game draws and spreads its own fire, and it lasts seven seconds. */
export function burn(c: C, at: Vec3, radius: number) {
  const { fires } = host(c).s;
  if (fires.length < 40 && !fires.some((f) => Math.hypot(f.position[0] - at[0], f.position[1] - at[1], f.position[2] - at[2]) < 1)) fires.push({ position: [...at], radius, ticks: 220 });
}
/** The clock runs on, never back. */
export function hour(c: C, to: number, perSecond: number) {
  const { s } = host(c);
  const now = s.hour ?? 0;
  if (now < to) s.hour = Math.min(to, now + perSecond / 30);
}

/** The last fire they have, above their stockade. */
export const SIGNAL: Vec3 = [-138.4, -4.2, 8];

// --- The wall ------------------------------------------------------------------------------------------------------

const WAVES: UnitId[][] = [
  // One with a crossbow in each: whoever stands in the open behind the wall has to look for a post.
  ['levy', 'spearman', 'crossbowman', 'manAtArms', 'levy', 'levy', 'penitent', 'levy'],
  ['manAtArms', 'spearman', 'crossbowman', 'levy', 'climber', 'spearman', 'levy'],
  ['penitent', 'levy', 'crossbowman', 'levy', 'firePot', 'levy', 'levy', 'penitent'],
  ['pavise', 'crossbowman', 'manAtArms', 'spearman', 'manAtArms', 'levy'],
];
function wave(c: C) {
  const n = (c.counters.waves = (c.counters.waves ?? 0) + 1) - 1, units = WAVES[n % WAVES.length];
  // The front first. Then every other time round one end of the buildings.
  const from = n % 2 ? (n % 4 === 1 ? 'flankNorth' : 'flankSouth') : 'field1';
  const [x, y, z] = areas[from].center, crew = c.players.length;
  const count = Math.min(most(c) - fighting(c), Math.round(units.length * (0.7 + 0.5 * (crew - 1))));
  // Those of the front run out of the strip nobody can see into, three abreast.
  const [[ax, ay, az], [bx, , bz]] = DARK, l = Math.hypot(bx - ax, bz - az), u = (bx - ax) / l, w = (bz - az) / l;
  const at = (i: number): Vec3 => {
    const row = Math.floor(i / (n % 2 ? 4 : 3)), side = ((i % 3) - 1) * 1.8, back = 3 - row * 1.9 + (i % 3) * 0.3;
    return n % 2 ? [x + (n % 3) * 1.3 + row * 1.9 + (i % 3) * 0.25, y, z - 3.4 + (i % 4) * 2.1 + (n % 5) * 0.35] : [ax + u * back - w * side, ay, az + w * back + u * side];
  };
  for (let i = 0; i < count; i++) {
    const unit = units[i % units.length];
    men(c, crew > 2 && unit === 'levy' ? (i % 2 ? 'manAtArms' : 'knight') : unit, at(i), 'assault', 1, { fixed: true });
  }
  c.act({ signal: 'assault/' + (from === 'field1' ? 'front' : from === 'flankNorth' ? 'north' : 'south') });
  mark(c, 'wave/' + n);
}

function fires(c: C) {
  const t = since(c, 'lamps') - 11, g = host(c);
  if (t < 0 || t > FIRES.length * 0.42 + 0.1) return;
  const k = Math.floor(t / 0.42);
  if (k >= FIRES.length || !mark(c, 'fire/' + k)) return;
  let [x, y, z] = FIRES[k];
  // It must frighten them, not decide anything.
  if (standing(c).some((p) => Math.hypot(p.position[0] - x, p.position[2] - z) < 6)) x += 9;
  const from: Vec3 = [HILL_FROM[0] + (k % 5) * 4, HILL_FROM[1], HILL_FROM[2] - 14 + ((k * 11) % 29)], flight = 5.4;
  launch(g, 'firePot', from, [(x - from[0]) / flight, (y - from[1]) / flight + 4.905 * flight, (z - from[2]) / flight], true, 46, 9.81, 'firePot', 3, 240);
}

const long = (way: Vec3[]) => way.slice(1).reduce((n, p, i) => n + flat(way[i], p), 0);
function towers(c: C) {
  const g = host(c), a = g.s.army, v = a.view, { counters } = c;
  if (counters.towers === undefined) return;
  towerWays.forEach((way, k) => {
    const [i] = slots(c, 'tower' + k), name = 'tower' + k;
    if (i === undefined || counters[name + '/down'] !== undefined) return;
    // Wet hide over green oak. Bullets do nothing. Whatever burns or bursts does.
    const hurt = (counters[name + '/hp'] ?? a.max[i]) - a.hp[i];
    if (hurt > 0 && hurt < 60) {
      a.hp[i] += hurt;
      counters.holes = (counters.holes ?? 0) + 1;
      if (counters.holes > 7 && counters.seen === undefined && mark(c, 'said/hide')) c.act(lines.hide);
    }
    // Outside wet hide, inside dry wood. Whatever bursts on it only stops those who push, five times. It burns when its bridge is down and one sees into it.
    const mouth = since(c, name + '/here') > 6 || counters.rack !== undefined;
    if (!mouth) {
      if (hurt >= 60 && (counters[name + '/hits'] ?? 0) < 5 && c.tick > (counters[name + '/stops'] ?? 0)) {
        counters[name + '/hits'] = (counters[name + '/hits'] ?? 0) + 1;
        counters[name + '/stops'] = c.tick + 90;
        c.act({ signal: name + '/stops' });
        if (counters.seen === undefined && mark(c, 'said/hide')) c.act(lines.hide);
      }
      a.hp[i] = a.max[i];
      a.burn[i] = 0;
    }
    if (a.hp[i] < a.max[i] * 0.7 || a.burn[i]) torch(c, k);
    counters[name + '/hp'] = a.hp[i];
    a.passive[i] = 1;
    a.wind[i] = a.burn[i] = 0;
    const burnt = since(c, name + '/burns');
    if ((burnt > 9.5 && (k === 1 || (c.id !== 'wall' && c.id !== 'breach'))) || a.hp[i] <= 0) {
      mark(c, name + '/burns');
      mark(c, name + '/down');
      if (a.hp[i] > 0) wound(g, i, a.hp[i], [4, -2, 0], 'crush');
      c.act({ piece: 'wagon' + k, do: 'remove' });
      c.act({ piece: 'axle' + k, do: 'remove' });
      c.act({ signal: name + '/falls' });
      return;
    }
    // Not once the white light is there: it burned beside the gate, and a flame before the lens hid everything for two seconds.
    if (burnt >= 0 && !c.big) for (const j of [0, 1, 2]) burn(c, [v.x[i] + (j - 1) * 1.3, v.y[i] + 2.2 + j * 3.2, v.z[i] + (j % 2) * 1.6 - 0.8], 1.6 + Math.min(1.2, burnt * 0.4));
    const total = long(way);
    let d = (counters[name] ??= total - towerLong[k]);
    const rolling = burnt < 0 && d < total && c.tick >= (counters[name + '/stops'] ?? 0);
    // The first step below already advances one tick. Hold the same pose through a stop.
    const course = g.world.course!, axle = course.piece('axle' + k);
    if (d < total) {
      if (!course.state.starts[axle]) course.state.starts[axle] = c.tick - 1;
      if (!rolling) course.state.starts[axle]++;
    }
    if (rolling) counters[name] = d += towerSpeed / 30;
    let rest = Math.max(0, d), n = 1;
    while (n < way.length - 1 && rest > flat(way[n - 1], way[n])) rest -= flat(way[n - 1], way[n++]);
    const from = way[n - 1], to = way[n], t = Math.min(1, rest / flat(from, to));
    v.x[i] = from[0] + (to[0] - from[0]) * t;
    v.z[i] = from[2] + (to[2] - from[2]) * t;
    // Its wheels climb a kerb, half a second for the highest.
    const ground = g.world.groundHeight(v.x[i], v.z[i], from[1] + (to[1] - from[1]) * t + 1);
    v.y[i] = Math.abs(ground - v.y[i]) < 0.7 ? v.y[i] + Math.max(-0.03, Math.min(0.03, ground - v.y[i])) : ground;
    // It swings round its bends. Two and a half seconds for the sharpest.
    const swing = Math.atan2(from[0] - to[0], from[2] - to[2]) - v.yaw[i];
    // The wheels stop together. Pivoting in place swings a corner through the stakes.
    if (rolling || d <= 0) v.yaw[i] = d <= 0 || Math.abs(swing) > 1.2 ? v.yaw[i] + swing : v.yaw[i] + Math.max(-towerTurn / 30, Math.min(towerTurn / 30, swing));
    if (d < total || burnt >= 0) return;
    if (mark(c, name + '/here')) {
      c.act({ piece: 'axle' + k, do: 'remove' });
      c.act({ piece: 'wagon' + k, do: 'start' });
      c.act({ signal: name + '/bridge' });
      if (!hush(c) && mark(c, 'said/bridge')) c.act(lines.bridge);
    }
    const here = since(c, name + '/here');
    // The leading boards reach the window before the first man does.
    if (here >= 1.5 && mark(c, name + '/glass')) pane(c, BRIDGES[k].top, true);
    // Out of the tower, over the bridge, onto the wall. For as long as it does not burn.
    const count = Math.min(3, most(c) - fighting(c));
    if (c.id === 'wall' && here > 1.6 && c.tick >= (counters[name + '/next'] ?? 0) && count > 0) {
      // If the hatch is in view wait for a clear turn, without holding up the siege.
      if (!deckClear(c, 4 + k, count)) { counters[name + '/next'] = c.tick + 12; return; }
      counters[name + '/next'] = c.tick + (c.players.length > 1 ? 7 : 10) * 30;
      send(c, 4 + k, count);
    }
  });
}
/** One of them has caught fire. */
export function torch(c: C, k: number) {
  if (!mark(c, 'tower' + k + '/burns')) return;
  c.act({ signal: 'tower' + k + '/burns' });
  // In that light they see what stands behind it.
  if (mark(c, 'seen')) c.act({ signal: 'quad/seen' });
}
function rockets(c: C) {
  const t = since(c, 'rack'), g = host(c);
  if (t < 0 || t > 6) return;
  const k = Math.floor(t / 0.24), from: Vec3 = [areas.rack.center[0] + 0.6, areas.rack.center[1] + 1.1, areas.rack.center[2]];
  if (k < 16 && mark(c, 'rocket/' + k)) {
    const [i] = slots(c, 'tower' + (k % 2)), v = g.s.army.view, live = i !== undefined && g.s.army.hp[i] > 0;
    const to: Vec3 = live ? [v.x[i], v.y[i] + 6 + (k % 5) * 0.9, v.z[i]] : [-280, -7, 24 + ((k * 7) % 22)], d = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]), s = d / 30;
    const off = Math.sin(k * 5.3) * (k > 9 ? 4 : 0.8);
    launch(g, 'rocket', from, [(to[0] - from[0]) / s, (to[1] - from[1]) / s + s * 3.5 + (k > 11 ? 5 : 0), (to[2] - from[2] + off) / s], false, 60, 7, 'firework', 3.4, 170);
    counters(c, 'arrives' + (k % 2), c.tick + Math.round(s * 30));
  }
  for (const j of [0, 1]) if (c.counters['arrives' + j] <= c.tick && slots(c, 'tower' + j).some((i) => g.s.army.hp[i] > 0)) torch(c, j);
}
const counters = (c: C, key: string, value: number) => { c.counters[key] ??= value; };

/** Wood that goes one bay after the other, from the middle. */
function rundown(c: C, building: number, panels: [number, number][], from: string, delay: number, middle: number, each = 0.3) {
  const t = since(c, from) - delay;
  if (t < 0 || t > 6) return;
  const order = [...panels].sort((p, q) => Math.abs(p[1] - middle) - Math.abs(q[1] - middle)), k = Math.floor(t / each);
  for (let j = 0; j <= Math.min(k, order.length - 1); j++) if (mark(c, `${from}/${building}/${order[j][0]}`)) c.act({ collapse: building, panels: [order[j][0]] });
}
let palisade: { index: unknown; id: number; panels: [number, number][]; rails: number[] } | undefined;
/** The part of the wall that belongs to the Quad itself. Read from the city, because its numbers change with every build. */
function theirWood(c: C) {
  const g = host(c);
  if (!g.cityIndex) return undefined;
  if (palisade?.index === g.cityIndex) return palisade;
  const id = heroId(g.cityIndex, 'quad-grounds'), base = g.world.panelBase(id);
  if (base === undefined) return undefined;
  const panels = setPanels(g.cityIndex, 'quad-grounds', 'wall').filter((p) => g.world.boxes[base + p].panel.surface === 'wood').map((p): [number, number] => [p, g.world.boxes[base + p].panel.center[2]]);
  // The two handrails on the steps in the middle of the gate, and the southern one of the stair in the yard: the logs of the gate fly into it. Whoever is thrown that way hung over it on his back and was set on his feet.
  const rails: number[] = [], { boxes } = g.world;
  for (let i = base; boxes[i]?.b === id && boxes[i].owner === i; i++) { const { kind, center: [x, , z] } = boxes[i].panel; if (kind === 'rail' && (Math.hypot(x + 317.8, z - 42.2) < 2 || Math.hypot(x + 323.4, z - 44.1) < 1.5)) rails.push(i - base); }
  return (palisade = { index: g.cityIndex, id, panels, rails });
}
/** Their wall stands until it goes. Fire pots burned the walk behind it in the first minute, and with it the only place from which two of the ladders can be reached. */
function stands(c: C) {
  const wood = theirWood(c), { world } = host(c), base = wood && world.panelBase(wood.id);
  if (!wood || base === undefined) return;
  for (const [p] of wood.panels) if (world.hp[base + p] > 0) world.hp[base + p] = world.boxes[base + p].panel.health;
}
/** The logs and the leaves are pieces of their own, see wall.ts. */
export function palisadeGoes(c: C) {
  const wood = since(c, 'open') < 8 ? theirWood(c) : undefined;
  // They stood alone in the gap afterwards, between the lens and the hand that reaches down.
  if (wood?.rails.length && mark(c, 'open/rails')) c.act({ collapse: wood.id, panels: wood.rails });
}
/** Both towers have had their say. What comes now is their last idea, and it has an act of its own. */
export const decided = (c: C) => c.counters.last !== undefined;

/** Whoever was told to run is gone once he is far enough from everybody. The engine does the running. */
export function retreat(c: C) {
  if (c.tick % 10) return;
  const { s } = host(c), a = s.army, v = a.view, FLEEING = 7, up = standing(c),
    // From the heap of the breach one watches them run.
    out = c.big === 'turns' || c.big === 'look' ? 120 : 58;
  for (let i = 0; i < v.count; i++)
    if (a.hp[i] > 0 && v.pose[i] === FLEEING && !a.boss[i] && !up.some((p) => Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]) < out)) c.retire(v.id[i]);
}
/** Volleys from the existing archers in the field, aimed at the tops
 * of the stakes. A shield or a post can catch them before they arrive. */
function coverWall(c: C) {
  const elapsed = c.tick - c.counters['breach/lit'];
  if (!(elapsed > 0) || elapsed % 54 !== 12) return;
  const g = host(c), a = g.s.army, v = a.view, round = Math.floor(elapsed / 54);
  let sent = 0;
  for (let j = 0; j < v.count && sent < 4; j++) {
    const i = (j + round * 37) % v.count;
    if (!(a.hp[i] > 0) || v.unit[i] !== unit.longbowman || !a.groups[a.group[i]]?.startsWith('mass') || v.z[i] < 14 || a.stun[i]) continue;
    const x = -317.2, z = 46.2 + ((sent * 5 + round * 3) % 11) * 0.54;
    const from: Vec3 = [v.x[i], v.y[i] + 1.46, v.z[i]], t = Math.hypot(x - from[0], z - from[2]) / 34;
    launch(g, 'arrow', from, [(x - from[0]) / t, (-3 - from[1]) / t + 4.905 * t, (z - from[2]) / t], true, 5, 9.81, undefined, 0, 100, v.id[i]);
    sent++;
  }
}
/** Act 1, until the wall is decided. In later acts only what has begun goes on. */
export function wall(c: C) {
  const { counters } = c, mine = c.id === 'wall';
  still(c);
  retreat(c);
  if (counters.stockade === undefined) burn(c, SIGNAL, 2.4);
  if (!mine && c.id !== 'breach' && counters.open === undefined && mark(c, 'late')) for (let k = 0; k < 4; k++) c.act({ group: 'mass' + k, pose: 'flee' });
  if (counters.open === undefined) stands(c);
  const goal = host(c).s.objective;
  if (goal?.id === 'wall') goal.goal = counters.lamps === undefined
    ? undefined
    : c.prop('rack')?.active && counters.seen === undefined ? 'Fire the rockets' : 'Hold the wall';
  if (mine && counters.lamps === undefined) {
    if (c.elapsed > 7 && mark(c, 'said/soup')) c.act(lines.soup);
    if (c.elapsed > 13 && mark(c, 'said/basket')) c.act(lines.basket);
    const out = standing(c).some((p) => p.position[0] > -309);
    if (c.used('basket') || c.noise > 60 || out || c.elapsed > 22) {
      mark(c, 'lamps');
      c.act({ setProp: 'basket', active: false });
      c.act({ signal: 'quad/lamps' });
    }
    return;
  }
  const t = since(c, 'lamps');
  if (t < 0) return;
  if (mine) burn(c, [areas.basket.center[0], areas.basket.center[1] + 0.8, areas.basket.center[2]], 0.6);
  fires(c);
  towers(c);
  rockets(c);
  palisadeGoes(c);
  clings(c);
  lands(c);
  if (!mine) {
    if (c.id === 'breach' && (!c.big || c.big === 'light') && counters['lad/over'] === undefined) {
      lastLadders(c);
      if (c.big === 'light') coverWall(c);
    } else if (mark(c, 'lad/over')) drop(c);
    return;
  }
  if (later(c, 'said/lamps', 'lamps', 1.6)) c.act(lines.lamps);
  if (later(c, 'said/count', 'lamps', 8.6)) c.act(lines.count);
  if (later(c, 'rise', 'lamps', 10.6)) c.act({ signal: 'quad/rise' });
  if (later(c, 'said/down', 'lamps', 14.5)) c.act(lines.down);
  if (later(c, 'said/gate', 'wave/0', 5)) c.act(lines.gate);
  // One wave when the last one is nearly gone, and not later than half a minute after it.
  const n = counters.waves ?? 0, last = n ? since(c, 'wave/' + (n - 1)) : 99, calm = since(c, 'seen'), breath = calm >= 0 && calm < 9;
  // First over the palisade, then at the house, until all four stand. They have five seconds of their way behind the corner.
  // Beside the towers only two.
  const order = counters.towers === undefined ? [2, 0, 3, 1].filter((_, j) => t > 6 + j * 7) : c.players.length > 1 ? [3, 0, 2] : [3, 0];
  ladders(c, !breath ? order : []);
  if (t > 11 && !breath && last > (c.players.length > 2 ? 9 : 12) && fighting(c) <= most(c) - 4 && (n % 2 || unseen(c, 'wave', () => DARK.concat([[-283.8, -9.6, 14.8]])))) wave(c);
  if (counters.towers === undefined && t > 78) {
    mark(c, 'towers');
    // The scripted route and bridge crew own both towers throughout the assault.
    c.act({ signal: 'towers/roll' });
    c.act({ reward: 'ammo', at: 'rack' });
    c.act({ checkpoint: true });
  }
  if (later(c, 'said/towers', 'towers', 3)) c.act(lines.towers);
  // First the bridge comes down and they fight on the wall. Then somebody remembers what he has saved: a way out nobody needed before.
  const bridge = Math.max(since(c, 'tower0/here'), since(c, 'tower1/here'));
  const burnt = [0, 1].every((k) => counters['tower' + k + '/burns'] !== undefined);
  if ((bridge > 14 || since(c, 'towers') > 80) && !burnt && !hush(c) && mark(c, 'rack/ready')) {
    c.act({ setProp: 'rack', active: true });
    c.act(lines.rack);
  }
  if (c.used('rack') && mark(c, 'rack')) c.act({ signal: 'rack/lit' });
  if (later(c, 'said/seen', 'seen', 2.6)) c.act(lines.seen);
  // Fire has decided the towers, or the towers have had their say. Then the last idea they have.
  const stuck = Math.min(since(c, 'tower0/here'), since(c, 'tower1/here'));
  if ((burnt && since(c, 'seen') > 9 && [0, 1].every((k) => since(c, 'tower' + k + '/burns') > 6)) || stuck > 55 || since(c, 'towers') > 150) mark(c, 'last');
}
/** Where act 1 is to be looked for just now. */
/** Under the walk behind the wall. The marker leads back out over the beam: straight on to the yard are only posts and boards. */
const below = ([x, y, z]: Vec3) => y < -5.4 && x > -319.5 && x < -317.4 && z > 46.1 && z < 52.8, OUT_OF_IT: Vec3 = [-318.8, -6.3, 44.2];
export function atWall(c: C): Vec3 | null {
  const { counters } = c, up = c.players.filter((p) => p.health > 0);
  if (up.length && up.every((p) => below(p.position))) return OUT_OF_IT;
  // Before the mechanic has spoken there is soup, and people one knows, and nothing to walk to.
  if (counters.lamps === undefined) return counters['said/basket'] === undefined ? null : areas.basket.center;
  if (counters.towers !== undefined && counters['rack/ready'] !== undefined && !c.used('rack') && counters.seen === undefined) return areas.rack.center;
  const call = calls(c);
  return call ?? areas.yard.center;
}

// --- The Quad ------------------------------------------------------------------------------------------------------

/** It still stands there and can throw. */
export const engineStands = (c: C) => { const [i] = slots(c, 'gun'); return i !== undefined && host(c).s.army.hp[i] > 0; };
const broken = (c: C) => {
  const { world } = host(c), base = world.panelBase(THEIRS);
  return base === undefined ? 0 : bays.filter((_, i) => world.hp[base + i] <= 0).length;
};
export function quad(c: C) {
  const g = host(c), a = g.s.army, v = a.view, { counters } = c, [x, y, z] = bays[4].at;
  if (c.id !== 'quad' && counters.stockade === undefined) return;
  const [i] = slots(c, 'gun');
  if (i !== undefined && a.hp[i] > 0) {
    if (!(v.flags[i] & 16)) {
      // Nobody serves it. It stands on its bed and waits for somebody with an idea.
      [v.x[i], , v.z[i]] = areas.engine.center;
      a.wind[i] = 0;
      a.delay[i] = 2;
      a.passive[i] = 1;
    } else if (mark(c, 'gun/ours')) c.act(lines.engineOurs);
    for (const stone of g.s.missiles) {
      if (stone.kind !== 'boulder' || stone.enemy || stone.ticks !== 209 || Math.hypot(stone.from[0] - v.x[i], stone.from[2] - v.z[i]) > 1) continue;
      const dx = x - stone.position[0], dz = z - stone.position[2];
      const dot = (stone.velocity[0] * dx + stone.velocity[2] * dz) / (Math.hypot(dx, dz) * Math.hypot(stone.velocity[0], stone.velocity[2]) || 1);
      if (dot < 0.965) {
        if (mark(c, 'said/miss')) c.act(lines.miss);
        continue;
      }
      // The range ropes are still on it. Whoever points it at the fire hits the fire.
      const t = 2.9;
      stone.velocity = [dx / t, (y - stone.position[1]) / t + 4.905 * (t + 1 / 30), dz / t];
    }
  }
  // A single bay that is shot out can be walked through at once, so it lies at once.
  if (counters.stockade === undefined) {
    const base = g.world.panelBase(THEIRS);
    if (base !== undefined) bays.forEach((_, k) => { if (g.world.hp[base + k] <= 0 && mark(c, 'stockade/bay/' + k)) c.act({ signal: 'stockade/bay/' + k }); });
  }
  // The engine, powder, or lifting the gate bar by hand.
  // The gate is the middle bay. Shot out of its posts it is as open as without its bar.
  if ((broken(c) >= 2 || counters['stockade/bay/4'] !== undefined || c.used('bar')) && mark(c, 'stockade')) {
    c.act({ setProp: 'bar', active: false });
    // Damage can open the gate after the beacon was sampled this tick.
    if (g.s.objective?.id === 'quad') g.s.objective.target = atQuad(c);
    c.act({ signal: 'stockade/falls' });
    dust(c, Array.from({ length: 14 }, (_, k): Vec3 => [x - 4 + (k % 3) * 5, y, -3 + Math.floor(k / 3) * 5.4]), 11, 5.5);
    c.act({ group: 'bows', pose: 'flee' });
  }
  if (counters.stockade !== undefined) rundown(c, THEIRS, bays.map((p, k) => [k, p.at[2]]), 'stockade', 0.4, z);
  if (later(c, 'said/fell', 'stockade', 4)) c.act(lines.fell);
}
/**
 * It is the last fire they have, and they stand in front of it. A wall of shields first, then bows beside it. When the ones in front have
 * fallen, others step into the gap, three times. Whoever comes from behind, or with the engine, has only their backs.
 */
export function keepers(c: C) {
  const { counters } = c, n = counters.keepers ?? 0;
  if (counters.stockade !== undefined || n > 3 || c.tick < (counters['keepers/next'] ?? 0) || !c.near('stockade', 62)) return;
  counters.keepers = n + 1;
  counters['keepers/next'] = c.tick + (n ? 24 : 9) * 30;
  c.act({ encounter: { band: n === 1 ? 'archers' : 'shields', goal: 'hold', from: 'stockade' } });
}
/** The signal fire gives the direction from the breach. The visible bar on this side of the gate is the way through. */
export function atQuad(c: C): Vec3 {
  const { counters } = c;
  const o = host(c).s.objective;
  if (counters.stockade !== undefined) {
    if (o?.id === 'quad') o.goal = undefined;
    return areas.behind.center;
  }
  if (c.id === 'quad' && c.near('stockade', 16)) {
    if (o?.id === 'quad') o.goal = 'Lift the gate bar';
    if (mark(c, 'said/beam')) c.act(c.players.length > 1 ? lines.beam : lines.beamAlone);
  }
  return areas.bar.center;
}
export const openQuad = (c: C) => since(c, 'stockade') > 5.5;
