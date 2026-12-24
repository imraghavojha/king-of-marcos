// node --experimental-strip-types tests/sim/film/run.ts [seconds]
// Finds room for the sixty, lets the bot fight them on the real city, and counts what looks stupid.
import { readFileSync, writeFileSync } from 'node:fs';
import { Game } from '../../../src/sim/index.ts';
import { cutGround, INDEX_PATH, tilePath } from '../../../src/shared/city-load.ts';
import { GROUND_PATH, loadHeight } from '../../../src/shared/height.ts';
import { PARKED_PATH } from '../../../src/shared/parked.ts';
import { missionTiles } from '../../../src/shared/mission-tiles.ts';
import { ANIMS, UNITS } from '../../../src/shared/constants.ts';
import { Button as B, type Vec3 } from '../../../src/shared/types.ts';
import { groups as sixty, host, places, scene } from './scenes.ts';
import { makeBot } from './bot.js';

const root = 'assets/built/', bytes = (p: string) => Uint8Array.from(readFileSync(root + p)).buffer;
const city = JSON.parse(readFileSync(root + INDEX_PATH, 'utf8')), parked = JSON.parse(readFileSync(root + PARKED_PATH, 'utf8'));
const groups = process.argv.includes('--host') ? host : sixty;
const seconds = Number(process.argv[2] ?? 60), only = process.argv[3];
for (const place of Object.keys(places) as (keyof typeof places)[]) {
  if (only && only !== place) continue;
  const build = (spots: Vec3[][]) => {
    const mission = scene(place, spots, groups), ground = loadHeight(bytes(GROUND_PATH));
    cutGround(ground, city.cuts ?? []);
    return new Game({ mission: mission.id, seed: 5, players: [{ id: 0, character: 'raghav', name: '' }] }, { mission, ground, parked, cityIndex: city, tiles: missionTiles(city, mission).map((t) => bytes(tilePath(t))) });
  };
  const empty = build(groups.map((g) => g.units.map(() => places[place].start))), w = empty.world, q = empty.s.players[0].position, flow = empty.crowd.flows[0];
  flow.update(w, ...q);
  const spots: Vec3[][] = groups.map((g, i) => {
    // The host comes from one side, the sixty from everywhere.
    const wanted = groups === host ? 1.2 + (i - 3) * 0.33 : i * 2.4 + 0.5;
    let found: Vec3[] = [];
    for (let t = 0; t < 400 && found.length < g.units.length; t++) {
      const h = wanted + Math.sin(t * 12.9) * (0.2 + t * 0.008), r = 17 + (i % 3) * 3 + Math.max(0, i - 3) * 4 + Math.cos(t * 7.1) * (3 + t * 0.03), cx = q[0] + Math.sin(h) * r, cz = q[2] + Math.cos(h) * r;
      found = [];
      for (let j = 0; j < 110 && found.length < g.units.length; j++) {
        const a = j * 2.4, d = 0.72 * Math.sqrt(j) * 1.25, x = cx + d * Math.cos(a), z = cz + d * Math.sin(a), y = w.groundHeight(x, z, q[1] + 1.5);
        if (Math.abs(y - q[1]) < 1.6 && !w.blocked(x, y, z, 0.4, 1.9) && flow.distance(x, y, z) > 0 && w.ray(x, y + 1.8, z, 0, 1, 0, 30) < 0) found.push([+x.toFixed(2), +y.toFixed(2), +z.toFixed(2)]);
      }
    }
    if (found.length < g.units.length) throw new Error(`${place}: no room for group ${i}`);
    return found;
  });
  writeFileSync(`/tmp/kom-spots-${place}.json`, JSON.stringify(spots));
  const g = build(spots), a = g.s.army, v = a.view, p = g.s.players[0], bot = makeBot();
  let yaw = p.yaw, pitch = 0, X = Float32Array.from(v.x), Z = Float32Array.from(v.z), hits = 0, taken = 0, ignored = 0, melee = 0, worst = 0, ms = 0, path = 0;
  const log: number[][] = [], stuck: Record<string, number> = {}, ways: Record<string, number> = {}, near = new Uint16Array(v.count), was = [...p.position];
  let inView = 0, windows = 0, closed = 0, most = 0, within8 = 0, waits = 0, stacked = 0, pairs = 0;
  const line: string[] = [];
  for (let t = 0; t < seconds * 30; t++) {
    const o = bot(p, v, { sprint: B.sprint, dive: B.dive, aim: B.aim, fire: t < 75 ? 0 : B.fire, melee: B.melee });
    yaw += o.turn; pitch = Math.max(-0.6, Math.min(0.5, pitch + o.tilt));
    Object.assign(g.s.kit[0].frame, { moveX: t < 60 ? 0 : o.moveX, moveY: t < 60 ? 0 : o.moveY, yaw, pitch, buttons: o.buttons });
    const from = performance.now(), { events } = g.tick(); ms = Math.max(ms, t > 60 ? performance.now() - from : 0);
    path += Math.hypot(p.position[0] - was[0], p.position[2] - was[2]); was[0] = p.position[0]; was[2] = p.position[2];
    for (const e of events) if (e.type === 'playerHurt') { hits++; taken += e.amount; log.push([t, e.amount]); }
    let m = 0; const around = new Set<number>();
    for (let i = 0; i < v.count; i++) {
      if (!(a.hp[i] > 0)) continue;
      if (a.wind[i] && v.unit[i] !== 3) m++;
      const dx = v.x[i] - p.position[0], dz = v.z[i] - p.position[2], d = Math.hypot(dx, dz);
      if (d < 3.6) around.add(Math.floor((Math.atan2(dx, dz) / 6.2832 + 1) * 8) % 8);
      // Two metres away and neither looking at him nor doing anything about him.
      const facing = Math.abs(Math.atan2(Math.sin(v.yaw[i] - Math.atan2(dx, dz)), Math.cos(v.yaw[i] - Math.atan2(dx, dz)))) < 1;
      near[i] = d < 2.2 && Math.abs(v.y[i] - p.position[1]) < 1 && !facing && !a.panic[i] && !a.stun[i] ? near[i] + 1 : 0;
      if (near[i] === 30) ignored++;
    }
    for (let i = 0; i < v.count; i++) {
      if (!(a.hp[i] > 0)) continue;
      const d = Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]);
      if (d < 40 && Math.abs(Math.atan2(Math.sin(p.yaw - Math.atan2(p.position[0] - v.x[i], p.position[2] - v.z[i])), Math.cos(p.yaw - Math.atan2(p.position[0] - v.x[i], p.position[2] - v.z[i])))) < 0.75) inView++;
      if (d < 8) within8++; else if (d > 10 && d < 26) waits++;
      if (d < 30 && t % 10 === 0) for (let j = 0; j < i; j++) if (a.hp[j] > 0 && Math.abs(v.y[i] - v.y[j]) < 1) { const r = Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j]); if (r < 1) pairs++; if (r < 0.35) stacked++; }
    }
    melee = Math.max(melee, m); most = Math.max(most, around.size); if (around.size >= 6) closed++;
    if (t % 90 === 89) { let c = 0, f = 0, up = 0; for (let i = 0; i < v.count; i++) if (a.hp[i] > 0) { const d = Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]); if (d < 4) c++; else if (d < 12) f++; if (!v.pose[i]) up++; } line.push(`${c}/${f}/${up}`); }
    if (t % 120 === 119) {
      for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.pose[i] && Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) > 6) { windows++; if (Math.hypot(v.x[i] - X[i], v.z[i] - Z[i]) < 0.6) { const key = `${UNITS[v.unit[i]]}/${ANIMS[v.anim[i]]}`; stuck[key] = (stuck[key] ?? 0) + 1; } }
      X = Float32Array.from(v.x); Z = Float32Array.from(v.z);
    }
  }
  if (process.argv.includes('--field')) {
    const f = g.crowd.flows[0], [px, py, pz] = p.position, cols = g.world.columns!;
    f.update(g.world, px, py, pz); f.layers?.expand();
    let reached = 0; for (const c of f.cost) if (c >= 0) reached++;
    console.log('player', p.position.map((n) => +n.toFixed(2)), p.stance, 'reached cells', reached, 'blocked', g.world.blocked(px, py, pz, 0.31, 1.75), 'swimming', p.swimming);
    for (let dz = -2; dz <= 2; dz++) console.log([-2, -1, 0, 1, 2].map((dx) => { const x = Math.floor(px) + dx + 0.5, z = Math.floor(pz) + dz + 0.5, k = cols.get(g.world, x, z), l = cols.match(k, py, 1.1); return (l < 0 ? 'none' : cols.height(k, l).toFixed(2)).padStart(8); }).join(''));
  }
  if (process.argv.includes('--between')) for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.pose[i]) {
    const dx = p.position[0] - v.x[i], dz = p.position[2] - v.z[i], d = Math.hypot(dx, dz), found: string[] = [];
    let from = 0;
    for (let n = 0; n < 4; n++) { const j = g.world.ray(v.x[i] + (dx / d) * from, v.y[i] + 0.7, v.z[i] + (dz / d) * from, dx / d, 0, dz / d, d - from); if (j < 0) break; const b = g.world.boxes[j].panel; found.push(`${b.kind}/${b.surface} b${g.world.boxes[j].b} top+${(b.center[1] + b.half[1] - v.y[i]).toFixed(1)} at ${(from + g.world.distance).toFixed(0)} m`); from += g.world.distance + 0.5; }
    console.log(UNITS[v.unit[i]], d.toFixed(0) + ' m', 'route', g.crowd.flows[0].distance(v.x[i], v.y[i], v.z[i]), found.join(' | ') || 'nothing');
  }
  // Who is left, and what is he doing instead of fighting?
  if (process.argv.includes('--left')) for (let i = 0; i < v.count; i++) if (a.hp[i] > 0) {
    const d = Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]);
    console.log(UNITS[v.unit[i]], ANIMS[v.anim[i]], 'pose', v.pose[i], d.toFixed(0) + ' m', 'dy', (v.y[i] - p.position[1]).toFixed(1), 'jam', a.jam[i], 'sentry', a.sentry[i], 'detour', a.detour[i], 'panic', a.panic[i], 'morale', a.morale[i].toFixed(0), 'orders', a.orders[i], 'gap', a.gap[i], 'hold', a.hold[i], 'route', g.crowd.flows[0].distance(v.x[i], v.y[i], v.z[i]));
  }
  for (const [t] of log) worst = Math.max(worst, log.filter(([u]) => u >= t && u < t + 30).reduce((n, e) => n + e[1], 0));
  for (const [k, n] of Object.entries(g.s.counters)) if (/press|wall|ways|nerve|front|courage/.test(k)) ways[k] = n;
  const still = Object.values(stuck).reduce((x, y) => x + y, 0);
  console.log(place, { kills: g.s.kills, left: g.runtime.remaining(), hits, perSecond: +(taken / seconds).toFixed(1), worstSecond: worst, melee, closedIn: +(closed / seconds / 30).toFixed(2), walked: Math.round(path), inView: +(inView / seconds / 30).toFixed(1), within8: +(within8 / seconds / 30).toFixed(1), at10to25: +(waits / seconds / 30).toFixed(1), stacked: +(stacked / Math.max(1, pairs)).toFixed(3), ignoredAt2m: ignored, stuckShare: +(still / Math.max(1, windows)).toFixed(3), stuck, ways, worstTickMs: +ms.toFixed(1), 'every 3 s: within 4 m / 12 m / awake': line.join(' ') });
}
