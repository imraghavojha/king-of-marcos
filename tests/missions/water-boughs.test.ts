import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { fell } from '../../src/client/world/vegetation/felled.ts';
import { trimCrowns } from '../../src/client/world/vegetation/trimmed.ts';
import { LAKE } from '../../content/missions/07-high-water/basin.ts';
import mission from '../../content/missions/07-high-water/index.ts';
import { CLEARED, MOORED, SLIP, spots, TREES } from '../../content/missions/07-high-water/lakeside.ts';
import { berth } from '../../content/missions/07-high-water/pontoon.ts';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';

// The boat has a roof 2.4 m over the water, and the lake stands three metres deep among trees. Every branch as the shader puts it (materials.ts), in the space she needs.
const FILES = 'assets/built/vegetation/', skip = !existsSync(FILES + 'instances.bin');
type Part = { pos: Float32Array; index: Uint32Array };
interface Kind { name: string; lods: Record<'bark' | 'leaf', [number, number]>[] }
const bytes = (name: string) => { const b = readFileSync(FILES + name), u = b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b; return u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength) as ArrayBuffer; };
const WIDE = 1.55, LOW = LAKE - 0.3, HIGH = LAKE + 2.4;
function inTheWay(felled: typeof mission.felled) {
  const info = JSON.parse(readFileSync(FILES + 'plants.json', 'utf8')) as { bark: { vertices: number; indices: number }; leaf: { vertices: number; indices: number }; variants: Kind[] }, body = bytes('plants.bin');
  let at = 0;
  const part = ({ vertices: n, indices }: { vertices: number; indices: number }): Part => { const pos = new Float32Array(body, at, n * 3), index = new Uint32Array(body, at + n * 28, indices); at += n * 28 + indices * 4; return { pos, index }; };
  const parts = { bark: part(info.bark), leaf: part(info.leaf) }, file = bytes('instances.bin'), [, count, trees] = new Uint32Array(file, 0, 4), rows = new Float32Array(file, 16, count * 8);
  assert.equal(at, body.byteLength);
  trimCrowns(rows, trees);
  const gone = fell(rows, felled);
  // Once round the lake, and beside the drifting bus.
  const place = (id: string) => { const s = spots.find((q) => q.id === id)!; return [s.at[0], s.at[2]] as const; };
  const round = [MOORED, place('horse'), place('roof'), place('post'), place('bus'), place('table'), place('drum'), place('rice'), SLIP], drift = Array.from({ length: 59 }, (_, k) => { const b = berth(85 + 2 * k); return [b.x, b.z] as const; });
  const legs = [round, drift].flatMap((way) => way.slice(1).map((b, k) => [way[k], b] as const));
  const off = (x: number, z: number) => Math.min(...legs.map(([[a, c], [d, e]]) => { const u = d - a, v = e - c, t = Math.max(0, Math.min(1, ((x - a) * u + (z - c) * v) / (u * u + v * v))); return Math.hypot(x - a - u * t, z - c - v * t); }));
  const hit = new Map<number, string>();
  for (let i = 0; i < trees; i++) {
    const [x, y, z, turn, wide, high, seed, kind] = rows.subarray(i * 8, i * 8 + 8);
    if (!wide || off(x, z) > 12) continue;
    const packed = Math.floor(seed), b = Math.floor(packed / 64), lx = (packed - b * 64 - 32) / 32, lz = (b - 32) / 32, s = Math.sin(turn), c = Math.cos(turn), seen = new Set<string>();
    let n = 0;
    for (const what of ['bark', 'leaf'] as const) {
      const [from, much] = info.variants[kind].lods[1][what], { pos, index } = parts[what];
      for (const j of new Set(index.subarray(from, from + much))) {
        const px = pos[j * 3] * wide, py = pos[j * 3 + 1] * high, pz = pos[j * 3 + 2] * wide, h = Math.max(0, py), lean = (h * h) / (h + 3);
        if (y + py > LOW && y + py < HIGH && off(x + px * c + pz * s + lx * lean, z - px * s + pz * c + lz * lean) < WIDE) { n++; seen.add(what); }
      }
    }
    if (n > 8) hit.set(i, `${info.variants[kind].name} at ${x.toFixed(1)}, ${z.toFixed(1)}: ${n} of its ${[...seen]}`);
  }
  return { gone, hit, rows };
}
test('no bough and no trunk hangs where the roof of the boat goes, round the lake and beside the bus', { skip }, () => {
  const { gone, hit } = inTheWay(mission.felled);
  assert.equal(gone.length, CLEARED.length, 'each of them is a tree of the town');
  // The tall elm keeps its place: two men hold on to it.
  assert.deepEqual([...hit.values()].filter((s) => !s.startsWith('elm at 456.1, 188.9')), []);
});
test('each of the eight would be in the way, and none of them is one that somebody holds on to', { skip }, () => {
  const { hit, rows } = inTheWay([]), names = [...hit.keys()].map((i) => [rows[i * 8], rows[i * 8 + 2]]);
  for (const [x, z] of CLEARED) assert.ok(names.some(([a, b]) => Math.hypot(a - x, b - z) < 0.5), `${x}, ${z}`);
  for (const { at } of TREES) for (const [x, z] of CLEARED) assert.ok(Math.hypot(at[0] - x, at[2] - z) > 3);
});
test('what is not drawn is not solid either', { skip }, async () => {
  const g = new Game({ seed: 1, mission: '07-high-water', players: [{ id: 0, name: '', character: 'raghav' }] }, (await levelFor('07-high-water'))());
  for (const [x, z] of CLEARED) assert.ok(!g.world.blocked(x, g.world.groundHeight(x, z), z, 0.3, 1.6), `${x}, ${z}`);
});
