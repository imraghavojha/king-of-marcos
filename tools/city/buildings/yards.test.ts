import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { cutGround, INDEX_PATH } from '../../../src/shared/city-load.ts';
import { GROUND_PATH, loadHeight } from '../../../src/shared/height.ts';
import { Button, type Vec3 } from '../../../src/shared/types.ts';
import { Game } from '../../../src/sim/index.ts';
import { loadCity } from './compile.ts';
import { generate, type Generated } from './grammar.ts';
import { AREAS, HOMES } from './variety.ts';

// Can people get through the yards? On blocks along the mission streets a flood fill with the game's own collision
// says where a player and a soldier could go from the road. Then a real player walks and climbs some of those ways.
const { buildings, middles, site } = await loadCity();
const file = (path: string) => { const b = readFileSync(new URL(`../../../assets/built/${path}`, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const ground = loadHeight(file(GROUND_PATH));
cutGround(ground, JSON.parse(readFileSync(new URL(`../../../assets/built/${INDEX_PATH}`, import.meta.url), 'utf8')).cuts ?? []);
const made = new Map<number, Generated>(), make = (i: number) => made.get(i) ?? (made.set(i, generate(buildings[i], i, site(i))), made.get(i)!);

const WIDE = 34, INNER = 24, STEP = 0.5, SOLDIER = 0.42, TURNS = Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4);
interface Spot { at: Vec3; from: Spot | null; climbed: boolean }
interface Block { area: string; middle: readonly number[]; homes: number[]; game: Game }

function blockAt(area: string, seed: number): Block {
  const middle = middles[seed], near = buildings.map((_, i) => i).filter((i) => !buildings[i].underground && Math.hypot(middles[i][0] - middle[0], middles[i][1] - middle[1]) < WIDE + 25);
  const game = new Game({ mission: 'test', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, { ground, buildings: near.map((i) => make(i).building) });
  return { area, middle, homes: near.filter((i) => HOMES.has(make(i).look.family) && Math.hypot(middles[i][0] - middle[0], middles[i][1] - middle[1]) < INNER), game };
}
/** Four blocks for every area: the homes with most homes around them, well apart. */
const blocks = Object.entries(AREAS).flatMap(([area, [x0, x1, z0, z1]]) => {
  const inside = buildings.map((_, i) => i).filter((i) => { const [x, z] = middles[i]; return !buildings[i].underground && x > x0 && x < x1 && z > z0 && z < z1 && ['house', 'apartment', 'mobile_home'].includes(buildings[i].use); });
  const crowd = inside.map((i) => [i, inside.filter((j) => Math.hypot(middles[i][0] - middles[j][0], middles[i][1] - middles[j][1]) < 40).length] as const).filter(([, n]) => n > 4).sort((p, q) => q[1] - p[1] || p[0] - q[0]);
  const picked: number[] = [];
  for (const [i] of crowd) if (picked.length < 4 && picked.every((j) => Math.hypot(middles[i][0] - middles[j][0], middles[i][1] - middles[j][1]) > 130)) picked.push(i);
  return picked.map((i) => blockAt(area, i));
});

/** Everywhere somebody can get to from the road. With `climbs` he also pulls himself up, as movement.ts lets a player. */
function flood({ game: { world }, middle }: Block, step: number, radius: number, tall: number, climbs: boolean): Map<string, Spot> {
  const seen = new Map<string, Spot>(), queue: Spot[] = [], key = ([x, y, z]: Vec3) => `${Math.round(x / STEP)},${Math.round(z / STEP)},${Math.round(y / 0.8)}`;
  const visit = (at: Vec3, from: Spot | null, climbed: boolean) => { const k = key(at); if (seen.has(k)) return; const s = { at, from, climbed }; seen.set(k, s); queue.push(s); };
  const n = Math.round(WIDE / STEP), X = Math.round(middle[0] / STEP) * STEP, Z = Math.round(middle[1] / STEP) * STEP;
  for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) {
    const x = X + a * STEP, z = Z + b * STEP, y = world.groundHeight(x, z, ground.heightAt(x, z, 'ground') + 0.3);
    if (site(0).roadGap(x, z) < 0 && site(0).owner(x, z) < 0 && !world.blocked(x, y, z, radius, tall)) visit([x, y, z], null, false);
  }
  // Courts of flats lie too far from a street for that. There people come in from every side.
  if (!queue.length) for (let a = -n; a <= n; a++) for (const [p, q] of [[a, -n], [a, n], [-n, a], [n, a]]) {
    const x = X + p * STEP, z = Z + q * STEP, y = world.groundHeight(x, z, ground.heightAt(x, z, 'ground') + 0.3);
    if (site(0).owner(x, z) < 0 && !world.blocked(x, y, z, radius, tall)) visit([x, y, z], null, false);
  }
  for (let i = 0; i < queue.length; i++) {
    const s = queue[i], [x, y, z] = s.at;
    for (const turn of TURNS) {
      const dx = -Math.sin(turn), dz = -Math.cos(turn), far = STEP * (Math.abs(dx * dz) > 0.1 ? Math.SQRT2 : 1), to: Vec3 = [Math.round((x + dx * far) / STEP) * STEP, 0, Math.round((z + dz * far) / STEP) * STEP];
      if (Math.abs(to[0] - X) > WIDE || Math.abs(to[2] - Z) > WIDE) continue;
      to[1] = world.groundHeight(to[0], to[2], y + step);
      // Every quarter of the stride, because a way that brushes the corner of a bin is no way for somebody who walks straight on.
      const clear = () => [0.25, 0.5, 0.75].every((t) => { const px = x + (to[0] - x) * t, pz = z + (to[2] - z) * t; return !world.blocked(px, Math.max(world.groundHeight(px, pz, y + step), y - 0.05), pz, radius, tall); });
      if (y - to[1] < 3 && !world.blocked(to[0], Math.max(to[1], y - 0.05), to[2], radius, tall) && !world.blocked(...to, radius, tall) && clear()) { visit(to, s, false); continue; }
      if (!climbs) continue;
      // Hands find the edge, or not, within a few centimetres. Only what works from a little nearer and farther counts.
      const reach = (off: number) => { const X0 = x + dx * off, Z0 = z + dz * off; let top = world.groundHeight(X0 + dx * 0.86, Z0 + dz * 0.86, y + 1.94); for (let d = 0.3; d < 0.86; d += 0.09) top = Math.max(top, world.groundHeight(X0 + dx * d, Z0 + dz * d, y + 1.94)); return top; };
      const tx = x + dx * 0.86, tz = z + dz * 0.86, top = reach(0);
      if (top <= y + 0.39 || Math.abs(reach(0.06) - top) > 0.12 || Math.abs(reach(-0.06) - top) > 0.12) continue;
      // Straight up beside it first, then across.
      if ([0.25, 0.5, 0.75, 1].some((t) => world.blocked(x, y + (top - y) * t, z, 0.36, 1.75) || world.blocked(x + dx * 0.86 * t, top, z + dz * 0.86 * t, 0.36, 1.75))) continue;
      const land = world.groundHeight(tx, tz, top + 0.05);
      if (y - land < 3 && !world.blocked(tx, land, tz, radius, tall)) visit([tx, land, tz], s, true);
    }
  }
  return seen;
}

/** Sends a real player along a way that the flood found. Returns where he got stuck, or null. */
function walk({ game }: Block, goal: Spot): Vec3 | null {
  const way: Spot[] = []; for (let s: Spot | null = goal; s; s = s.from) way.unshift(s);
  const p = game.s.players[0]; let seq = 0;
  p.position = [...way[0].at]; p.velocity = [0, 0, 0]; p.motion = undefined;
  const send = (yaw: number, moveY: number, buttons = 0) => { game.input(0, { seq: seq++, moveX: 0, moveY, buttons, yaw, pitch: 0, weaponSlot: 0 }); game.tick(); p.health = 100; };
  for (let i = 1; i < way.length; i++) {
    const to = way[i].at, last = way[i - 1].at, turn = Math.atan2(last[0] - to[0], last[2] - to[2]);
    if (way[i].climbed) {
      for (let k = 0; k < 14 && Math.hypot(last[0] - p.position[0], last[2] - p.position[2]) > 0.12; k++) send(Math.atan2(p.position[0] - last[0], p.position[2] - last[2]), 0.35);
      const there = () => Math.abs(p.position[1] - to[1]) < 0.6 && Math.hypot(p.position[0] - to[0], p.position[2] - to[2]) < 0.7;
      // He walks up to it, jumps, and if his hands miss the edge he comes a little closer and tries again.
      for (let go = 0; go < 4 && (go === 0 || !there()); go++) {
        for (let k = 0; k < (go ? 5 : 0); k++) send(turn, 0.4);
        for (let k = 0; k < 6; k++) send(turn, 0);
        send(turn, 0, Button.jump);
        for (let k = 0; k < 40; k++) send(turn, 0);
      }
      if (!there()) { if (process.env.WHY) console.log('climb', last.map((n) => +n.toFixed(2)).join(), '>', to.map((n) => +n.toFixed(2)).join(), 'at', p.position.map((n) => +n.toFixed(2)).join()); return [...p.position]; }
      continue;
    }
    let near = Infinity, wait = 0;
    while (wait < 40) {
      const dx = to[0] - p.position[0], dz = to[2] - p.position[2], d = Math.hypot(dx, dz);
      if (d < 0.2) break;
      if (d < near - 0.02) { near = d; wait = 0; } else wait++;
      send(Math.atan2(-dx, -dz), Math.min(1, d + 0.1));
    }
    if (wait >= 40) { if (process.env.WHY) console.log('leg', i, 'of', way.length, way.slice(Math.max(0, i - 2), i + 2).map((q) => q.at.map((n) => +n.toFixed(2)).join()).join(' > '), 'at', p.position.map((n) => +n.toFixed(2)).join(), p.stance, near); return [...p.position]; }
  }
  return Math.abs(p.position[1] - goal.at[1]) < 0.7 ? null : [...p.position];
}
const inner = (b: Block, x: number, z: number) => Math.hypot(x - b.middle[0], z - b.middle[1]) < INNER;

test('players and soldiers get into every yard and out of it again', () => {
  let open = 0, player = 0, soldier = 0, walks = 0; const stuck: string[] = [];
  for (const b of blocks) {
    const { world } = b.game, on = flood(b, 0.39, 0.34, 1.75, false), army = flood(b, SOLDIER, 0.28, 1.66, false), has = (m: Map<string, Spot>, x: number, y: number, z: number) => [0, -1, 1].some((n) => m.has(`${Math.round(x / STEP)},${Math.round(z / STEP)},${Math.round(y / 0.8) + n}`));
    let here = 0, got = 0; const yards: Spot[] = [];
    for (let a = -INNER; a <= INNER; a += STEP) for (let c = -INNER; c <= INNER; c += STEP) {
      const x = Math.round((b.middle[0] + a) / STEP) * STEP, z = Math.round((b.middle[1] + c) / STEP) * STEP;
      if (!inner(b, x, z) || site(0).owner(x, z) >= 0 || site(0).roadGap(x, z) < 1) continue;
      const y = world.groundHeight(x, z, ground.heightAt(x, z, 'ground') + 0.3);
      if (world.blocked(x, y, z, 0.34, 1.75)) continue;
      here++;
      if (has(on, x, y, z)) { got++; if (site(0).roadGap(x, z) > 14) { const s = on.get(`${Math.round(x / STEP)},${Math.round(z / STEP)},${Math.round(y / 0.8)}`); if (s) yards.push(s); } }
      if (has(army, x, y, z)) soldier++;
    }
    open += here; player += got;
    if (got < here * 0.9) stuck.push(`${b.area} ${b.middle.map(Math.round)}: only ${Math.round((got / here) * 100)}% of the open ground`);
    for (let i = 0; i < 6 && yards.length; i++) { const goal = yards[Math.floor((yards.length * (i + 0.5)) / 6)], end = walk(b, goal); walks++; if (end) stuck.push(`${b.area}: a player stops at ${end.map((n) => n.toFixed(1))} on the way to ${goal.at.map((n) => n.toFixed(1))}`); }
  }
  console.log(`${blocks.length} blocks, ${Math.round(open * STEP * STEP)} m2 of open ground: a player reaches ${((player / open) * 100).toFixed(1)}%, a soldier ${((soldier / open) * 100).toFixed(1)}%; ${walks} walks into back yards, ${stuck.length} problems`);
  for (const s of stuck) console.log(s);
  assert.ok(blocks.length >= 16 && walks > 80);
  assert.ok(player > open * 0.97 && soldier > open * 0.97 && stuck.length <= walks * 0.03, stuck.join('\n'));
});

test('low roofs can be climbed by whoever looks for the way', () => {
  let homes = 0, up = 0, tried = 0, made = 0; const failed: string[] = [];
  for (const b of blocks) {
    const spots = [...flood(b, 0.39, 0.34, 1.75, true).values()];
    for (const i of b.homes) {
      homes++;
      const roof = spots.filter((s) => s.at[1] > buildings[i].groundY + 2.1 && site(0).owner(s.at[0], s.at[2]) === i);
      if (!roof.length) continue;
      up++;
      // The first way up, then two others: a house counts when one of them works.
      tried++; const end = [0, 0.4, 0.8].map((t) => roof[Math.floor(t * roof.length)]).reduce<Vec3 | null | undefined>((was, goal) => (was === null ? null : walk(b, goal)), undefined); if (end) failed.push(`${buildings[i].id} at ${end.map((n) => n.toFixed(1))}, wanted ${roof[0].at.map((n) => n.toFixed(1))}`); else made++;
    }
  }
  console.log(`${homes} homes: ${up} have a roof that can be reached from the yard; a player tried ${tried} and got up ${made}`);
  for (const f of failed) console.log(f);
  // The flood only says where to look. What counts is where a real player stood on the roof in the end.
  assert.ok(homes > 30 && made >= homes * 0.2);
});

test('garages without doors are open from end to end', () => {
  let n = 0, clear = 0;
  for (let i = 0; i < buildings.length && n < 40; i++) {
    const b = buildings[i], area = site(i).place.area;
    if (b.underground || area < 26 || area > 95 || !['shed', 'garage', 'house'].includes(b.use)) continue;
    const g = make(i); if (!g.through) continue;
    n++;
    const { world } = new Game({ mission: 'test', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, { ground, buildings: [g.building] }), gaps = g.building.panels.filter((p) => p.kind === 'wall' && p.storey === 0 && p.opening && p.opening[2] - p.opening[0] > 1.7);
    // From one gap to the other: is there a line of free floor between them?
    const [p, q] = [gaps[0], gaps[gaps.length - 1]], out = (w: typeof p): [number, number] => { const s = Math.sin(w.yaw), c = Math.cos(w.yaw); return [w.center[0] - s * 1.1, w.center[2] - c * 1.1]; };
    const [a, c] = [out(p), out(q)], seen = new Set<string>(), queue: Vec3[] = [[a[0], world.groundHeight(a[0], a[1], b.groundY + 1), a[1]]]; let hit = false;
    // Nobody may walk round the outside, so the flood stays between the two gaps.
    const L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
    for (let k = 0; k < queue.length && !hit; k++) for (const turn of TURNS) {
      const [x, y, z] = queue[k], X = x - Math.sin(turn) * 0.3, Z = z - Math.cos(turn) * 0.3, Y = world.groundHeight(X, Z, y + 0.39), id = `${Math.round(X * 5)},${Math.round(Z * 5)}`, inside = site(i).owner(X, Z) === i, end = Math.min(Math.hypot(X - a[0], Z - a[1]), Math.hypot(X - c[0], Z - c[1]));
      if (seen.has(id) || (!inside && end > 1.3) || world.blocked(X, Y, Z, 0.33, 1.75)) continue;
      seen.add(id); queue.push([X, Y, Z]); if (Math.hypot(X - c[0], Z - c[1]) < 0.4) hit = true;
    }
    if (hit && gaps.length > 1 && L > 2) clear++; else console.log(`closed: ${b.id} ${middles[i].map(Math.round)}, ${gaps.length} gaps`);
  }
  console.log(`${n} open garages, ${clear} can be walked through`);
  assert.ok(n >= 25 && clear >= n * 0.92);
});
