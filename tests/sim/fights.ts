// Measures how the army behaves, without judging it. The tests set the limits,
// and `node --experimental-strip-types tests/sim/fights.ts` prints the numbers.
import { Game } from '../../src/sim/index.ts';
import { anim } from '../../src/sim/state.ts';
import { Button as B, type UnitId, type Vec3 } from '../../src/shared/types.ts';
import type { Mission, TrucePose, Contingent } from '../../src/sim/index.ts';
import { arena, config, building, wall } from './arenas.ts';

const turn = (a: number) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
const pct = (v: number[], p: number) => (v.length ? [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(v.length * p))] : Infinity);

export interface Column {
  pose?: TrucePose;
  passive?: boolean;
  contingent?: Contingent;
  units?: UnitId[];
  seed?: number;
}
/** A column with its back to a rifle eight metres away. One aimed shot a second. */
export function backTurned({ pose, passive, contingent, units = ['manAtArms', 'levy', 'spearman'], seed = 5 }: Column) {
  const per = Math.ceil(60 / units.length);
  const g = new Game(config(seed), {
    capacity: 128,
    mission: arena({
      weapons: ['huntingRifle'],
      setup: units.map((unit, k) => ({
        spawn: { unit, count: per, at: [0, 0, -8 - k * 3] as Vec3, fixed: true, yaw: 0, pose, passive, contingent },
      })),
    }),
  });
  const a = g.s.army,
    v = a.view,
    n = v.count;
  const first = new Float64Array(n).fill(-1),
    yaw0 = Float32Array.from(v.yaw),
    x0 = Float32Array.from(v.x),
    z0 = Float32Array.from(v.z),
    dead0 = new Uint8Array(n);
  let shotAt = -1,
    facing = -1,
    running = 0,
    backs = 0,
    deaths = 0;
  const near: number[] = [];
  for (let t = 0; t < 210; t++) {
    const p = g.s.players[0],
      f = g.s.kit[0].frame;
    p.health = 100;
    p.ammo = 4;
    // Aim at the closest living back.
    let best = -1,
      d = Infinity;
    for (let i = 0; i < n; i++) {
      const r = a.hp[i] > 0 ? Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) : Infinity;
      if (r < d) {
        d = r;
        best = i;
      }
    }
    if (best >= 0) f.yaw = Math.atan2(p.position[0] - v.x[best], p.position[2] - v.z[best]);
    f.pitch = -0.04;
    f.buttons = t >= 30 && (t - 30) % 30 === 0 ? B.fire | B.aim : B.aim;
    const before = Float32Array.from(v.yaw);
    for (const e of g.tick().events) {
      if (e.type === 'shot' && shotAt < 0) {
        shotAt = t;
        for (let i = 0; i < n; i++) if (a.hp[i] > 0 && Math.hypot(v.x[i], v.z[i]) < 10) near.push(i);
      }
      if (e.type === 'soldierDeath') {
        const i = e.soldier - 1;
        dead0[i] = 1;
        deaths++;
        if (turn(before[i] - Math.atan2(v.x[i] - p.position[0], v.z[i] - p.position[2])) > Math.PI / 2) backs++;
      }
    }
    if (shotAt < 0) continue;
    for (let i = 0; i < n; i++) {
      if (first[i] >= 0 || dead0[i] || !a.hp[i]) continue;
      if (
        turn(v.yaw[i] - yaw0[i]) > 0.2 ||
        Math.hypot(v.x[i] - x0[i], v.z[i] - z0[i]) > 0.15 ||
        [anim.stagger, anim.flee, anim.kneel, anim.shieldWall].includes(v.anim[i])
      )
        first[i] = (t - shotAt) / 30;
    }
    if (t === shotAt + 30) {
      let yes = 0,
        run = 0,
        all = 0;
      for (let i = 0; i < n; i++) {
        if (!a.hp[i]) continue;
        all++;
        if (turn(v.yaw[i] - Math.atan2(v.x[i] - p.position[0], v.z[i] - p.position[2])) < 0.8) yes++;
        else if (v.anim[i] === anim.run) run++;
      }
      facing = yes / Math.max(1, all);
      running = run / Math.max(1, all);
    }
  }
  const times = near.filter((i) => !dead0[i]).map((i) => (first[i] < 0 ? Infinity : first[i]));
  return { near: times.length, median: pct(times, 0.5), slowest: pct(times, 1), facingAfterOneSecond: facing, runningAfterOneSecond: running, deaths, shotInTheBack: backs };
}

const crowd: UnitId[] = ['levy', 'manAtArms', 'spearman', 'crossbowman', 'penitent', 'knight'];
function circleOf(players: number, units: UnitId[], seed = 9, r = 16) {
  return new Game(config(seed, players), {
    capacity: 128,
    mission: arena({
      weapons: ['pistol'],
      setup: Array.from({ length: 12 }, (_, k) => {
        const h = (k * Math.PI) / 6;
        return { spawn: { unit: units[k % units.length], count: 5, fixed: true, yaw: h, at: [Math.sin(h) * r, 0, Math.cos(h) * r] as Vec3 } };
      }),
    }),
  });
}
/** Sixty around a player who stands still or runs in circles. Health is topped up so the pressure can be read. */
export function surrounded(players = 1, units = crowd, { seconds = 20, difficulty = 'regular' as 'regular' | 'hard', moves = false, seed = 9, radius = 16 } = {}) {
  const g = circleOf(players, units, seed, radius),
    a = g.s.army,
    v = a.view;
  g.s.difficulty = difficulty;
  const hurtAt: [number, number, number][] = [],
    began = new Int32Array(v.count).fill(-1),
    unseen = new Uint8Array(v.count),
    warned = new Int32Array(v.count).fill(-999);
  let melee = 0,
    ranged = 0,
    shortest = Infinity,
    silent = 0,
    fromBehind = 0,
    closed = 0,
    ticks = 0,
    blows = 0,
    close = 0,
    front = 0;
  for (let t = 0; t < seconds * 30; t++) {
    for (const [k, p] of g.s.players.entries()) {
      p.health = 100;
      if (moves) Object.assign(g.s.kit[k].frame, { moveY: 1, yaw: t * 0.025 + k, buttons: t % 90 < 50 ? B.sprint : 0 });
    }
    const starts = Int32Array.from(began);
    const events = g.tick().events;
    const m = [0, 0, 0, 0],
      r = [0, 0, 0, 0];
    for (let i = 0; i < v.count; i++) {
      if (!a.wind[i]) {
        began[i] = -1;
        continue;
      }
      const k = g.playerIndex(a.target[i]);
      if (began[i] < 0) {
        began[i] = t;
        const p = g.s.players[k],
          dx = v.x[i] - p.position[0],
          dz = v.z[i] - p.position[2];
        unseen[i] = -dx * Math.sin(p.yaw) - dz * Math.cos(p.yaw) < 0 ? 1 : 0;
      }
      (v.unit[i] === 3 ? r : m)[k]++;
    }
    melee = Math.max(melee, ...m);
    ranged = Math.max(ranged, ...r);
    for (const e of events) {
      if (e.type === 'rangedWarning') warned[e.soldier - 1] = t;
      if (e.type !== 'playerHurt') continue;
      hurtAt.push([t, e.player, e.amount]);
      if (e.amount <= 3) continue;
      blows++;
      for (let i = 0; i < v.count; i++)
        if (starts[i] >= 0 && !a.wind[i] && v.unit[i] !== 3 && Math.hypot(v.x[i] - e.from[0], v.z[i] - e.from[2]) < 0.15) {
          shortest = Math.min(shortest, (t - starts[i]) / 30);
          if (unseen[i]) {
            fromBehind++;
            if (t - warned[i] > 60) silent++;
          }
        }
    }
    if (t < 150) continue;
    for (const p of g.s.players) {
      const sector = new Set<number>();
      for (let i = 0; i < v.count; i++) {
        const dx = v.x[i] - p.position[0],
          dz = v.z[i] - p.position[2];
        const d = Math.hypot(dx, dz);
        if (d < 8 && v.unit[i] !== 3) close++;
        else if (d > 10 && d < 26) front++;
        if (a.hp[i] > 0 && d < 3.6) sector.add(Math.floor((Math.atan2(dx, dz) / (Math.PI * 2) + 1) * 8) % 8);
      }
      ticks++;
      if (sector.size >= 6) closed++;
    }
  }
  let worst = 0,
    sum = 0;
  for (const [t, who, amount] of hurtAt) {
    sum += amount;
    let n = 0;
    for (const [u, w, x] of hurtAt) if (w === who && u >= t && u < t + 30) n += x;
    worst = Math.max(worst, n);
  }
  return {
    melee,
    ranged,
    worstSecond: worst,
    perSecond: +(sum / seconds / players).toFixed(1),
    blows,
    shortestTell: +shortest.toFixed(2),
    fromBehind,
    silent,
    within8: +(close / Math.max(1, ticks)).toFixed(1),
    front: +(front / Math.max(1, ticks)).toFixed(1),
    closedIn: +(closed / Math.max(1, ticks)).toFixed(2),
    shoves: g.s.counters['press/shove'] ?? 0,
    grabs: g.s.counters['press/grab'] ?? 0,
  };
}
/** Someone who stands in the thick of them for a moment and then runs for it, sprinting or diving. */
export function breakout(dive: boolean, seed = 9) {
  const g = circleOf(1, ['levy', 'manAtArms', 'spearman', 'levy', 'penitent', 'knight'], seed, 4.5),
    p = g.s.players[0],
    f = g.s.kit[0].frame;
  for (let t = 0; t < 45; t++) {
    p.health = 100;
    g.tick();
  }
  const [x, , z] = p.position;
  f.moveY = 1;
  const at: number[] = [];
  for (let t = 0; t < 90; t++) {
    p.health = Math.max(p.health, 100);
    f.buttons = B.sprint | (dive && t % 32 < 2 ? B.dive : 0);
    g.tick();
    if (t % 30 === 29) at.push(+Math.hypot(p.position[0] - x, p.position[2] - z).toFixed(1));
  }
  return at;
}
/** Shields against a rifle in the open: how straight and closed the line stays while its middle is shot out. */
export function shieldLine(seed = 3) {
  const g = new Game(config(seed), {
    capacity: 64,
    mission: arena({ setup: [{ spawn: { unit: 'manAtArms', count: 9, at: [0, 0, -18], fixed: true } }, { spawn: { unit: 'spearman', count: 6, at: [0, 0, -21], fixed: true } }] }),
  });
  const a = g.s.army,
    v = a.view;
  const line = () => {
    const x: number[] = [],
      z: number[] = [];
    for (let i = 0; i < 9; i++)
      if (a.hp[i] > 0) {
        x.push(v.x[i]);
        z.push(v.z[i]);
      }
    x.sort((p, q) => p - q);
    let gap = 0;
    for (let i = 1; i < x.length; i++) gap = Math.max(gap, x[i] - x[i - 1]);
    return { gap: +gap.toFixed(2), uneven: +(Math.max(...z) - Math.min(...z)).toFixed(2), front: +Math.max(...z).toFixed(1) };
  };
  const tick = (n: number) => {
    while (n--) {
      g.s.players[0].health = 100;
      g.tick();
    }
  };
  tick(110);
  const formed = line();
  // The middle of it falls.
  const order = [...Array(9).keys()].sort((p, q) => Math.abs(v.x[p]) - Math.abs(v.x[q]));
  for (const i of order.slice(0, 2)) a.hp[i] = 0;
  const broken = line();
  tick(60);
  return { formed, broken, closed: line(), walls: g.s.counters['wall/formed'] ?? 0 };
}
/** One room with a door, a window and a back door. Who gets in, and which way? */
export function house(seed = 2) {
  const H = 1.5,
    solid = { health: 1e6 },
    pane = (at: Vec3, yaw: number) => wall(at, [0.7, 0.7, 0.03], { kind: 'window', surface: 'glass', health: 40, yaw });
  const g = new Game(config(seed), {
    capacity: 64,
    mission: arena({
      start: [0, 0, 0],
      setup: [
        { spawn: { unit: 'levy', count: 24, at: [0, 0, 15], fixed: true } },
        { spawn: { unit: 'spearman', count: 6, at: [3, 0, 18], fixed: true } },
      ],
    }),
    buildings: [
      building(
        // South side: door in the middle.
        wall([-2.4, H, 4], [1.8, H, 0.1], solid),
        wall([2.4, H, 4], [1.8, H, 0.1], solid),
        // North side: back door, off centre.
        wall([-1.4, H, -4], [2.8, H, 0.1], solid),
        wall([3.6, H, -4], [0.6, H, 0.1], solid),
        // West side is closed. East has a window with a sill.
        wall([-4.2, H, 0], [4, H, 0.1], { ...solid, yaw: Math.PI / 2 }),
        wall([4.2, H, 2.35], [1.65, H, 0.1], { ...solid, yaw: Math.PI / 2 }),
        wall([4.2, H, -2.35], [1.65, H, 0.1], { ...solid, yaw: Math.PI / 2 }),
        wall([4.2, 0.4, 0], [0.7, 0.4, 0.1], { ...solid, yaw: Math.PI / 2 }),
        pane([4.2, 1.5, 0], Math.PI / 2),
      ),
    ],
  });
  const a = g.s.army,
    v = a.view,
    inside = new Uint8Array(v.count),
    by = { door: 0, back: 0, window: 0, other: 0 };
  let first = -1,
    waiting = 0;
  const fallen: [number, number][] = [];
  for (let t = 0; t < 900; t++) {
    for (const [at, i] of fallen) if (at === t) a.hp[i] = 0;
    const p = g.s.players[0];
    p.health = 100;
    p.position[0] = p.position[2] = 0;
    g.tick();
    for (let i = 0; i < v.count; i++) {
      const [x, z] = [v.x[i], v.z[i]];
      if (inside[i] || Math.abs(x) > 4 || Math.abs(z) > 3.8) continue;
      inside[i] = 1;
      if (first < 0) first = t / 30;
      // He defends himself, or only the first few would ever come.
      a.stun[i] = 0;
      fallen.push([t + 45, i]);
      by[z > 3 ? 'door' : z < -3 ? 'back' : x > 3 ? 'window' : 'other']++;
    }
  }
  for (let i = 0; i < v.count; i++) if (!inside[i]) waiting++;
  return { ...by, outside: waiting, first: +first.toFixed(1), broken: g.s.counters['ways/broken'] ?? 0 };
}

/** Sixty men on the far side of a wall with one door. Counts those who go nowhere for four seconds. */
export function doorway(seconds = 24) {
  const g = new Game(config(4), {
    capacity: 128,
    mission: arena({
      start: [0, 0, 6],
      setup: [{ spawn: { unit: 'levy', count: 40, at: [6, 0, -10], fixed: true } }, { spawn: { unit: 'manAtArms', count: 20, at: [-7, 0, -10], fixed: true } }],
    } as Partial<Mission>),
    buildings: [building(wall([-6.7, 1.5, 0], [6, 1.5, 0.09], { health: 1e6 }), wall([6.7, 1.5, 0], [6, 1.5, 0.09], { health: 1e6 }))],
  });
  const a = g.s.army,
    v = a.view;
  let stuck = 0,
    windows = 0;
  let X = Float32Array.from(v.x),
    Z = Float32Array.from(v.z);
  for (let t = 1; t <= seconds * 30; t++) {
    g.s.players[0].health = 100;
    g.tick();
    if (t % 120) continue;
    const q = g.s.players[0].position;
    for (let i = 0; i < v.count; i++) {
      // Waiting in the front where he can see the player is a decision, not a fault.
      if (!a.hp[i] || Math.hypot(v.x[i] - q[0], v.z[i] - q[2]) < 5 || !g.world.covered(v.x[i], v.y[i] + 1.6, v.z[i], q[0], q[1] + 1.4, q[2])) continue;
      windows++;
      if (Math.hypot(v.x[i] - X[i], v.z[i] - Z[i]) < 0.5) stuck++;
    }
    X = Float32Array.from(v.x);
    Z = Float32Array.from(v.z);
  }
  return { stuckShare: +(stuck / Math.max(1, windows)).toFixed(3), stuck, windows };
}

if (process.argv[1]?.endsWith('fights.ts')) {
  console.log('column, guard pose', backTurned({ pose: 'guard' }));
  console.log('column, passive', backTurned({ passive: true }));
  for (const contingent of ['pilgrims', 'redBoar', 'lantern'] as const) console.log('column,', contingent, backTurned({ pose: 'guard', contingent }));
  for (const n of [1, 2, 4]) console.log('surrounded, players', n, surrounded(n));
  console.log('in the thick of it', surrounded(1, undefined, { radius: 4.5, seconds: 8 }));
  console.log('surrounded, hard', surrounded(1, undefined, { difficulty: 'hard' }));
  console.log('surrounded, running', surrounded(1, undefined, { moves: true }));
  console.log('breaking out, metres after 1, 2, 3 s: sprint', breakout(false), 'dive', breakout(true));
  console.log('shield line', shieldLine());
  console.log('house', house());
  console.log('doorway', doorway());
}
