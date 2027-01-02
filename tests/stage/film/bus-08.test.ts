import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';

// The big trees of the theatre's own model (tools/city/heroes/theatre-center/model.mjs, `planks`), south of the pond: drawn and without a body. In the picture of 1 January
// the bus drove through the first one, and for 0.4 s there was nothing but boards.
const PLANKS = [[124.42, 321.75], [109.68, 310.79], [94.94, 299.81]] as const;

// The last film of mission 8 is taken inside the bus while it drives them home. It stood still at a young tree after three seconds, 1 January.
test('the bus of 8 rolls as long as the film in it lasts', { skip: !existsSync(new URL('../../../assets/built', import.meta.url)) }, async () => {
  const { Session } = await import('../../../src/lab/session.ts'), { levelFor } = await import('../../../tools/lab/level.ts'), id = '08-command-performance';
  const s = new Session({ mission: id, act: 'page', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] } as never, (await levelFor(id))());
  const bus = () => s.game.s.vehicles.findLast((v) => v.kind === 'bus')!, health = bus().health;
  let clear = 99;
  for (let i = 0; i < 13 * 30; i++) {
    s.step([{ seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }] as never);
    const b = bus(), [x, y, z, w] = b.rotation, yaw = Math.atan2(2 * (x * z + w * y), 1 - 2 * (y * y + x * x));
    for (const [px, pz] of PLANKS) { const dx = px - b.position[0], dz = pz - b.position[2]; clear = Math.min(clear, Math.hypot(Math.max(0, Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) - 1.27), Math.max(0, Math.abs(dx * Math.sin(yaw) + dz * Math.cos(yaw)) - 6.1))); }
    if (i > 60) assert.ok(Math.abs(bus().speed) > 3, `it rolls at ${(i / 30).toFixed(1)} s, ${bus().position.map((v) => v.toFixed(1))}`);
  }
  assert.equal(bus().health, health, 'and touches nothing');
  assert.ok(clear > 2, `a trunk 1.3 m thick stands beside its wall, never in it: ${clear.toFixed(2)} m`);
});

// The bushes beside the road are no bodies: the bus drove through them, and for a third of a second of the film a hedge stood in the face of whoever reads.
test('no plant stands where the bus of 8 drives in its film', { skip: !existsSync(new URL('../../../assets/built', import.meta.url)) }, async () => {
  const { readFileSync } = await import('node:fs'), { gunzipSync } = await import('node:zlib'), { fell } = await import('../../../src/client/world/vegetation/felled.ts');
  const { default: mission } = await import('../../../content/missions/08-command-performance/index.ts');
  const file = gunzipSync(readFileSync(new URL('../../../assets/built/vegetation/instances.bin', import.meta.url))), count = file.readUInt32LE(4), rows = new Float32Array(file.buffer.slice(file.byteOffset + 16, file.byteOffset + 16 + count * 32));
  // Where it drives since 2 January, a picture every half second.
  const way = [[142, 324], [141, 324.3], [139, 324.6], [137, 325.4], [134, 326.2], [132, 327.2], [129, 327.8], [127, 328.2], [124, 328.5], [122, 328.4], [120, 328], [117, 327.5], [115, 326.9], [112, 326.2], [110, 325.6], [108, 324.6], [105, 323.5], [103, 322.4], [101, 321.2], [99, 320.1], [97, 318.9], [95, 317.6], [93, 316.2], [90, 314.8], [88, 313.3]];
  const through = () => { const found: string[] = []; for (let i = 0; i < rows.length; i += 8) { const x = rows[i], z = rows[i + 2]; if (x < 84 || x > 148 || z < 305 || z > 332 || rows[i + 4] < 0.1) continue;
    if (way.slice(1).some(([bx, bz], k) => { const [ax, az] = way[k], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - t * dx, z - az - t * dz) < 2; })) found.push(`${x.toFixed(1)}, ${z.toFixed(1)}`); } return found; };
  assert.ok(through().length > 3, 'the town has them there'); fell(rows, (mission as { felled?: readonly (readonly [number, number])[] }).felled); assert.deepEqual(through(), []);
});

// The seats of the bus are drawn by `pair` in tools/models/vehicles/others.py. People sat between two rows, and the back of the seat before them came out of their chests up to the chin.
test('whoever rides home in 8 sits on a seat of the bus and not in its back', async () => {
  const { readFileSync } = await import('node:fs'), { SEATS } = await import('../../../content/missions/08-command-performance/places.ts');
  const model = readFileSync(new URL('../../../tools/models/vehicles/others.py', import.meta.url), 'utf8'), rows = model.match(/for z in np\.arange\((-?[\d.]+), ([\d.]+), ([\d.]+)\):\s+if abs\(z - aF\)/), side = model.match(/pair\(-([\d.]+), z\)/), half = model.match(/for d in \(-([\d.]+), [\d.]+\):/);
  assert.ok(rows && side && half, 'the model still has its rows where this looks for them');
  const [first, , apart] = rows.slice(1).map(Number), middle = Number(side[1]), d = Number(half[1]);
  for (const [x, , z] of SEATS) {
    const row = (z - first) / apart; assert.ok(Math.abs(row - Math.round(row)) * apart < 0.05, `a row at ${z}`);
    assert.ok(Math.min(Math.abs(Math.abs(x) - middle - d), Math.abs(Math.abs(x) - middle + d)) < 0.05, `a seat at ${x}`);
  }
});

// For two seconds the grab rail of the seat across the aisle stood in the lens, cut open, over the face of whoever reads.
test('the lens of the last film of 8 keeps clear of every rail, pole and seat of the bus', async () => {
  const { page } = await import('../../../src/client/stage/film/scenes/command-performance.ts');
  type P = readonly [number, number, number];
  // By the numbers of `pair` and the poles in tools/models/vehicles/others.py: lines with what is round them, metres.
  const lines: [P, P, number][] = [];
  for (const z of [-2.5, -1.68, -0.86]) for (const s of [-1, 1]) {
    lines.push([[s * 0.34, 1.32, z + 0.22], [s * 0.34, 1.67, z + 0.29], 0.014], [[s * 0.34, 1.67, z + 0.29], [s * 1.16, 1.67, z + 0.29], 0.014]);
    for (const x of [0.33, 0.535, 0.74, 0.985, 1.19]) lines.push([[s * x, 1.04, z + 0.15], [s * x, 1.64, z + 0.25], 0.045]);
  }
  for (const z of [-3.9, -2.9, -1.2]) for (const x of [-0.34, 0.34]) lines.push([[x, 0.62, z], [x, 2.9, z], 0.016]);
  const from = (p: P, [a, b, r]: [P, P, number]) => { const d = [0, 1, 2].map((i) => b[i] - a[i]), t = Math.max(0, Math.min(1, d.reduce((n, v, i) => n + v * (p[i] - a[i]), 0) / d.reduce((n, v) => n + v * v, 0))); return Math.hypot(...[0, 1, 2].map((i) => p[i] - a[i] - t * d[i])) - r; };
  const eye = page.shots[0].eye as unknown as [number, P][];
  for (let t = 0; t <= 14; t += 0.1) {
    const n = Math.max(1, eye.findIndex(([at]) => at >= t)), [t0, a] = eye[n - 1], [t1, b] = eye[n], k = (t - t0) / (t1 - t0), at = [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * k) as unknown as P, near = Math.min(...lines.map((l) => from(at, l)));
    assert.ok(near > 0.1, `at ${t.toFixed(1)} s it is ${near.toFixed(2)} m from the nearest, at ${at.map((v) => v.toFixed(2))}`);
  }
});
