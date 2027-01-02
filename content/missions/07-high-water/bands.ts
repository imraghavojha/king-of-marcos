import type { MissionContext } from '../../../src/sim/mission.ts';
import { registerPlan, type Band, type Plan } from '../../../src/sim/bands.ts';
import { anim } from '../../../src/sim/state.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { host } from '../06-home-court/host.ts';
import { along, crownY, damZ, down, inBed, wedges } from './places.ts';

// Three groups with an idea, all of them about this river. src/sim/BANDS.md says how a plan works, NOTES.md what each is for.

/** To which side of the bed a point lies: 1 to the left of the way the water runs, which is the east bank up here. */
const bankOf = (x: number, z: number, s: number) => { const p = down(s); return -(x - p.x) * p.dz + (z - p.z) * p.dx < 0 ? -1 : 1; };
/** On a bank, `back` metres behind its edge, `s` metres down the river. Null where a man cannot stand. */
function onBank(c: Band, s: number, side: number, back: number): Vec3 | null {
  const p = down(s), off = side * (p.half + back), x = p.x - p.dz * off, z = p.z + p.dx * off, y = c.g.world.groundHeight(x, z, -39.5);
  return y < -42.4 || c.g.land.near([x, y, z], 1.2) < 0 ? null : [x, y, z];
}

/**
 * Bolts across the water that is not there. A tall shield at the edge, crossbows behind it. They stay on their bank and keep
 * opposite whoever they want: they walk, stand, step out to both sides, shoot, and are gone again behind the shield.
 * It is broken by whoever kills the man with the shield, or comes over to their side.
 */
interface Bank { s: number; side: number; shots: number }
const bank: Plan<Bank> = {
  id: 'bank',
  roles: [
    { id: 'shield', units: ['pavise'], least: 1, most: 2 },
    { id: 'bow', units: ['crossbowman'], least: 1, most: 3 },
  ],
  begin(c) {
    const [x, , z] = c.centre(), { s } = along(x, z);
    return { s, side: bankOf(x, z, s), shots: 0 };
  },
  think(c, m) {
    const p = c.player.position, want = Math.max(10, Math.min(150, along(p[0], p[2]).s)), far = want - m.s;
    if (c.phase === 'form') { if (c.age > 60) c.enter('walk'); return; }
    if (c.phase === 'walk') {
      // Something drove them off. They go on from where they are, on whichever bank that is.
      const [x, , z] = c.centre(), here = along(x, z);
      if (Math.abs(here.s - m.s) > 14 && here.off > down(here.s).half) { m.s = here.s; m.side = bankOf(x, z, here.s); }
      const next = m.s + Math.max(-0.3, Math.min(0.3, far));
      if (Math.abs(far) > 3 && onBank(c, next, m.side, 1.4)) m.s = next;
      // Opposite him, or as near as this bank lets them.
      if ((Math.abs(far) < 9 || c.age > 210) && c.age > 60) c.enter('step-out');
    } else if (c.phase === 'step-out' && c.age > 36) { c.enter('volley'); m.shots++; }
    else if (c.phase === 'volley' && c.age > 60) c.enter('wind');
    else if (c.phase === 'wind' && c.age > 110) c.enter('walk');
  },
  place(c, i, m, out) {
    const shield = c.is(i, 'shield');
    if (!shield && !c.is(i, 'bow')) return false;
    // Somebody has come over. Then it is every man for himself.
    if (c.far(i) < 7) return false;
    const row = c.in(shield ? 'shield' : 'bow'), n = row.indexOf(i) - (row.length - 1) / 2, open = c.phase === 'step-out' || c.phase === 'volley';
    const at = onBank(c, m.s + n * (shield ? 1.3 : open ? 2.3 : 0.9) + (!shield && open && row.length === 1 ? 1.2 : 0), m.side, shield ? 1.2 : open ? 1.4 : 2.5);
    if (!at) return false;
    out.x = at[0]; out.z = at[2]; out.pace = open ? 3.4 : 2.2;
    if (shield) out.anim = c.phase === 'walk' ? undefined : anim.shieldWall;
  },
  strikes: (c, i) => !c.is(i, 'bow') || c.phase === 'volley' || c.far(i) < 7,
};
registerPlan(bank);

/** Seconds of hammering until a wedge is in again, and until one is that was only half out. */
export const DRIVES = 9, TAPS = 4;
/**
 * They want their dam back. One or two with a hammer and a new wedge, and whoever has a shield walks between them and the player.
 * It is broken by whoever kills the last man with a hammer. The others were only there for him. Whoever wants none of it lets them
 * hammer and takes another one.
 */
interface Crew { k: number; round?: Record<number, Detour> }
const holes = (c: Band) => [...[0, 2].filter((k) => c.g.runtime.used('wedge' + k) && !c.g.runtime.prop('wedge' + k)?.active), ...[0, 1, 2].filter((k) => half(c, k))];
/** Somebody has worked on it and gone away. */
const half = ({ g }: Band, k: number) => !!g.runtime.prop('wedge' + k)?.active && g.runtime.work('wedge' + k) > 0.15 && !g.s.players.some((p) => p.health > 0 && Math.hypot(p.position[0] - wedges[k][0], p.position[2] - wedges[k][2]) < 3.4);
/** He carries a timber, like everybody else here. */
const belongs = (c: Band) => c.g.s.counters['plank/' + c.player.id] !== undefined;
/** So far from the middle of the bed one walks on the grass, clear of the wall and of the trees behind it. */
const WALK = 13;
const less = ([x, , z]: Vec3, v: { x: ArrayLike<number>; z: ArrayLike<number> }, i: number): [number, number] => [x - v.x[i], z - v.z[i]];
/** Metres of height under which somebody is down in the bed and no longer on the bank. */
const LOW = -42.4;
/** Until when he follows the map, and the points of it that are left. `none`: the map had no way, and until then nobody asks it again. */
interface Detour { until: number; way: number[]; none?: true }
/**
 * What stands in his straight line, a trunk on the bank or a post on the crown, he goes round as the map knows it, for three seconds, and then he looks again.
 * Until 1 January he walked at it: trees were planted again, some of them on his line, and no wedge ever came back in.
 */
function round({ g }: Band, i: number, m: Crew, out: { x: number; z: number }, goal: Vec3 | null) {
  const v = g.s.army.view, { land, world } = g, now = g.s.time, { [i]: on } = (m.round ??= {});
  if (on) {
    while (on.way.length && Math.hypot(on.way[0] - v.x[i], on.way[2] - v.z[i]) < 0.5) on.way.splice(0, 3);
    if (on.way.length && now < on.until) { out.x = on.way[0]; out.z = on.way[2]; return; }
    if (on.none && now < on.until) return;
    delete m.round[i];
  }
  const dx = out.x - v.x[i], dz = out.z - v.z[i], d = Math.hypot(dx, dz);
  let y = v.y[i], open = true;
  for (let t = 0.4; open && t <= Math.min(d, 1.6); t += 0.4) {
    const x = v.x[i] + (dx * t) / d, z = v.z[i] + (dz * t) / d, h = world.groundHeight(x, z, y + 0.5);
    open = Math.abs(h - y) < 0.5 && !world.blocked(x, h + 0.05, z, 0.3, 1.6);
    y = h;
  }
  if (open || d < 0.6) return;
  // On the crown there is nothing to go round but a brace, and the map knows a way over its edge. One step to the river's side of it.
  if (!goal) { out.z = damZ - 0.5; if (Math.abs(v.z[i] - out.z) > 0.25) out.x = v.x[i]; return; }
  const from = land.near([v.x[i], v.y[i], v.z[i]], 3), to = land.near(goal, 3);
  if (from >= 0 && to >= 0) land.spread(from, 110);
  const way = from >= 0 && to >= 0 ? Array.from(land.route(to) ?? []) : [];
  // The first of them is where he stands.
  if (way.length > 3) { m.round[i] = { until: now + 90, way: way.slice(3) }; out.x = way[3]; out.z = way[5]; }
  else m.round[i] = { until: now + 30, way: [], none: true };
}
const crew: Plan<Crew> = {
  id: 'wedge',
  roles: [
    { id: 'hammer', units: ['engineer', 'sapper'], least: 1, most: 2 },
    { id: 'cover', units: ['pavise', 'manAtArms'], most: 4 },
    // With three and four players: somebody has to keep the others busy.
    { id: 'chase', units: ['spearman'] },
  ],
  after: 'run',
  begin: (c) => ({ k: holes(c)[0] ?? -1 }),
  think(c, m) {
    const open = holes(c);
    for (const i of c.in('chase')) if (c.phase !== 'form' && !belongs(c)) c.send(i);
    if (!open.length || c.g.s.counters['dam/loose'] !== undefined) { m.k = -1; if (c.phase !== 'form') c.enter('stand'); return; }
    if (!open.includes(m.k)) m.k = open[0];
    // They do not fall in somewhere on the grass first. The shield is in front from the first step.
    if (c.phase === 'form') { if (c.age > 10) c.enter('walk'); return; }
    const near = c.in('hammer').some((i) => Math.hypot(c.g.s.army.view.x[i] - wedges[m.k][0], c.g.s.army.view.z[i] - (damZ - 0.3)) < 1.7 && !c.g.s.army.stun[i]);
    // Whoever stands beside him with a gun in his face keeps him from it.
    if (near && !c.in('hammer').some((i) => c.far(i) < 2.2)) c.enter('drive');
    else c.enter('walk');
  },
  place(c, i, m, out) {
    if (m.k < 0) return false;
    const [x] = wedges[m.k], p = c.player.position;
    if (c.is(i, 'hammer')) {
      const n = c.in('hammer').indexOf(i);
      const v = c.g.s.army.view, east = v.x[i] > x ? 1 : -1;
      out.x = x + n * 0.95; out.z = damZ - 0.3; out.pace = 3.6;
      // Along the top of the bank to the end of the crown, and then out on it: not in a straight line, there is a wall a metre high along the
      // whole bed, and whoever came up against it from below stood there for good. Round whoever is in the way.
      if (v.z[i] > damZ + 0.9 && Math.abs(v.x[i] - x) > 4) {
        const here = along(v.x[i], v.z[i]), side = Math.hypot(...less(inBed(here.s, WALK), v, i)) < Math.hypot(...less(inBed(here.s, -WALK), v, i)) ? WALK : -WALK;
        // He has been thrown down into the bed: up again by the way everybody takes.
        if (v.y[i] < LOW) return false;
        // Whoever stands in his way he passes seven metres off, on the side of the trees. Any closer, and he stops and waits for his turn to strike like everybody else.
        const him = along(p[0], p[2]), wide = Math.abs(him.off - WALK) < 5 && him.s < here.s + 3 && him.s > here.s - 13 ? 7.5 * Math.sign(side) : 0;
        const [bx, , bz] = inBed(Math.max(0, here.s - 4), side + wide), end = here.s < 6;
        // In the east the bus stands across the end of the crown, x 476 to 489, until somebody drives it: they turn in before its bumper.
        out.x = (end ? (east > 0 ? 475 - n * 0.95 : 447 - n * 0.95) : bx + n * 0.95 * east); out.z = end ? damZ - 0.5 : bz;
      }
      if (c.phase === 'drive') { out.yaw = Math.PI; out.anim = anim.operate; } else round(c, i, m, out, v.z[i] > damZ + 0.9 && Math.abs(v.x[i] - x) > 4 ? [v.x[i] > inBed(along(v.x[i], v.z[i]).s, 0)[0] ? 475 : 447, crownY, damZ - 0.5] : null);
      return;
    }
    if (!c.is(i, 'cover') || c.far(i) < 3) return false;
    // Between the hammer and the player, on the crown or beside it.
    const [hx, , hz] = c.centre(c.in('hammer')), d = Math.hypot(p[0] - hx, p[2] - hz) || 1, n = c.in('cover').indexOf(i) - (c.in('cover').length - 1) / 2;
    out.x = hx + ((p[0] - hx) / d) * 2.1 - ((p[2] - hz) / d) * n * 0.95; out.z = hz + ((p[2] - hz) / d) * 2.1 + ((p[0] - hx) / d) * n * 0.95;
    const y = c.g.world.groundHeight(out.x, out.z, crownY + 0.5);
    // Not over the side of it.
    if (y < crownY - 0.8 && hz > damZ - 4) { out.x = hx + Math.sign(p[0] - hx || 1) * (1.6 + 0.9 * Math.abs(n)); out.z = damZ - 0.4; }
    out.pace = 3.8;
    if (c.phase === 'drive') out.anim = anim.shieldWall;
  },
  // The dam is their errand, whether they see somebody or not. Without this they ran after a player out of sight, down into the bed, and never came up again.
  stays: (_, m) => m.k >= 0,
  strikes: (c, i) => !belongs(c) && (!c.is(i, 'hammer') || c.far(i) < 2.2),
};
registerPlan(crew);
/** The wedge that is in again now, or -1. */
export function driven(c: MissionContext) {
  const { s } = host(c), b = s.bands.find((o) => o.plan === 'wedge' && o.phase === 'drive' && s.time - o.since > (c.prop('wedge' + (o.state as Crew).k)?.active ? TAPS : DRIVES) * 30);
  return b ? (b.state as Crew).k : -1;
}

/**
 * A company comes up out of the ditch behind its cloth, close together, and stops where one can count them. Then they go in, two or
 * three at a time, for as long as the cloth is up. It is broken by whoever gets the man who carries it.
 */
interface Cloth { x: number; z: number; sent: number; way: number[]; at: number; next: number; /** Where the cloth has been, every metre and a half. */ trail: number[] }
/**
 * The way to the spot on the bank they are soonest at from which it is no more than sixteen metres to him, or not much more, by the map: pushed towards him in a straight line the cloth hung on the wall of the
 * house at (478, 153) until the end of the act.
 */
function near(c: Band, m: Cloth) {
  const { land, world } = c.g, p = c.player.position, from = land.near([m.x, world.groundHeight(m.x, m.z, -39), m.z], 3);
  if (from < 0) return;
  const n = land.spread(from, 110);
  // In metres: the map counts steps, and a slanting one is as good as a straight one to it.
  const long = new Map<number, number>([[from, 0]]);
  let best = -1, d = Infinity;
  for (let k = 0; k < n; k++) {
    const j = land.reached[k], i = land.from[j];
    if (i >= 0 && j !== from) long.set(j, (long.get(i) ?? 0) + Math.hypot(land.x[j] - land.x[i], land.z[j] - land.z[i]));
    const e = (long.get(j) ?? 0) + 3 * Math.max(0, Math.hypot(land.x[j] - p[0], land.z[j] - p[2]) - 16);
    if (e < d - 0.01 && land.y[j] > LOW) { d = e; best = j; }
  }
  m.way = best < 0 ? [] : Array.from(land.route(best) ?? []);
  m.at = 3;
}
const cloth: Plan<Cloth> = {
  id: 'cloth',
  roles: [
    { id: 'cloth', units: ['bearer'], least: 1, most: 1 },
    { id: 'man', units: ['manAtArms', 'spearman', 'levy', 'penitent', 'hookman'], least: 2 },
  ],
  after: 'run',
  begin(c) { const [x, , z] = c.centre(c.in('cloth')); return { x, z, sent: 0, way: [], at: 0, next: 0, trail: [x, z] }; },
  think(c, m) {
    const p = c.player.position, v = c.g.s.army.view, d = Math.hypot(p[0] - m.x, p[2] - m.z);
    if (c.phase === 'form') { if (c.age > 60) c.enter('walk'); return; }
    if (d > 13) {
      if (c.g.s.time >= m.next) { m.next = c.g.s.time + 90; near(c, m); }
      if (m.at < m.way.length) {
        const X = m.way[m.at], Z = m.way[m.at + 2], e = Math.hypot(X - m.x, Z - m.z), k = Math.min(1, 0.32 / Math.max(e, 0.001));
        m.x += (X - m.x) * k; m.z += (Z - m.z) * k;
        if (e < 0.32) m.at += 3;
        if (Math.hypot(m.x - m.trail[m.trail.length - 2], m.z - m.trail[m.trail.length - 1]) > 1.5) m.trail.push(m.x, m.z);
      }
    }
    // Somebody below them in the bed is reached over its edge, once they stand there.
    const ready = p[1] < LOW ? m.at >= m.way.length && c.age > 45 : d < 16;
    if (c.phase === 'walk' && c.age > 45 && (ready || c.age > 240)) c.enter('go');
    // Whoever is down with him stays down there: up again it is three hundred metres.
    else if (c.phase === 'go' && c.age > 150) { for (const i of c.in('man')) if (v.y[i] > LOW) c.call(i); c.enter('walk'); m.sent = 0; }
    if (c.phase !== 'go') return;
    for (const i of c.in('man')) if (m.sent < 3 && (p[1] > LOW || v.y[i] < LOW || c.far(i) < 8) && c.send(i)) m.sent++;
  },
  place(c, i, m, out) {
    const p = c.player.position, d = Math.hypot(p[0] - m.x, p[2] - m.z) || 1, fx = (p[0] - m.x) / d, fz = (p[2] - m.z) / d;
    out.pace = 2.4;
    // Whoever has fallen behind comes the way the cloth went. In a straight line he walks against the house it has gone round.
    const v = c.g.s.army.view, off = (k: number) => Math.hypot(m.trail[k] - v.x[i], m.trail[k + 1] - v.z[i]);
    if (Math.hypot(m.x - v.x[i], m.z - v.z[i]) > 6 && v.y[i] > LOW) {
      let k = 0;
      for (let q = 2; q < m.trail.length; q += 2) if (off(q) <= off(k)) k = q;
      k = Math.min(m.trail.length - 2, k + 10);
      out.x = m.trail[k]; out.z = m.trail[k + 1]; out.pace = 3.2;
      return;
    }
    if (c.is(i, 'cloth')) { out.x = m.x - fx * 1.5; out.z = m.z - fz * 1.5; return; }
    if (!c.is(i, 'man')) return false;
    const n = c.in('man').indexOf(i), row = Math.floor(n / 4), side = (n % 4) - 1.5;
    // Two or three at a time over the edge, 1.2 m down, straight towards him. The map knows no way there but the ramp at the lower bridge.
    if (c.phase === 'go' && n < 3 && p[1] < LOW && d < 40) { const on = Math.min(12, d - 3); out.x = m.x + fx * on - fz * side; out.z = m.z + fz * on + fx * side; return; }
    out.x = m.x - fx * row * 1.3 - fz * side * 0.95; out.z = m.z - fz * row * 1.3 + fx * side * 0.95;
  },
  strikes: (c, i) => c.phase === 'go' || c.far(i) < 5,
};
registerPlan(cloth);
