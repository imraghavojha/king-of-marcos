import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';

// The last film of mission 8 is taken inside the bus while it drives them home. It stood still at a young tree after three seconds, 1 January.
test('the bus of 8 rolls as long as the film in it lasts', { skip: !existsSync(new URL('../../../assets/built', import.meta.url)) }, async () => {
  const { Session } = await import('../../../src/lab/session.ts'), { levelFor } = await import('../../../tools/lab/level.ts'), id = '08-command-performance';
  const s = new Session({ mission: id, act: 'page', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] } as never, (await levelFor(id))());
  const bus = () => s.game.s.vehicles.findLast((v) => v.kind === 'bus')!, health = bus().health;
  for (let i = 0; i < 13 * 30; i++) {
    s.step([{ seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }] as never);
    if (i > 60) assert.ok(Math.abs(bus().speed) > 3, `it rolls at ${(i / 30).toFixed(1)} s, ${bus().position.map((v) => v.toFixed(1))}`);
  }
  assert.equal(bus().health, health, 'and touches nothing');
});

// The bushes beside the road are no bodies: the bus drove through them, and for a third of a second of the film a hedge stood in the face of whoever reads.
test('no plant stands where the bus of 8 drives in its film', { skip: !existsSync(new URL('../../../assets/built', import.meta.url)) }, async () => {
  const { readFileSync } = await import('node:fs'), { gunzipSync } = await import('node:zlib'), { fell } = await import('../../../src/client/world/vegetation/felled.ts');
  const { default: mission } = await import('../../../content/missions/08-command-performance/index.ts');
  const file = gunzipSync(readFileSync(new URL('../../../assets/built/vegetation/instances.bin', import.meta.url))), count = file.readUInt32LE(4), rows = new Float32Array(file.buffer.slice(file.byteOffset + 16, file.byteOffset + 16 + count * 32));
  // Where it drove on 1 January, a picture every half second.
  const way = [[142, 324], [140.4, 323.9], [136, 323.3], [131.1, 322.6], [126.1, 322.3], [121.1, 322.1], [116.1, 321.4], [111.2, 320.5], [106.3, 319.6], [101.4, 318.7], [96.8, 317], [92.5, 314.4], [88.3, 311.7]];
  const through = () => { const found: string[] = []; for (let i = 0; i < rows.length; i += 8) { const x = rows[i], z = rows[i + 2]; if (x < 84 || x > 148 || z < 305 || z > 330 || rows[i + 4] < 0.1) continue;
    if (way.slice(1).some(([bx, bz], k) => { const [ax, az] = way[k], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - t * dx, z - az - t * dz) < 2; })) found.push(`${x.toFixed(1)}, ${z.toFixed(1)}`); } return found; };
  assert.ok(through().length > 3, 'the town has them there'); fell(rows, (mission as { felled?: readonly (readonly [number, number])[] }).felled); assert.deepEqual(through(), []);
});
