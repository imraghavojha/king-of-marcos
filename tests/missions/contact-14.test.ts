import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { fell } from '../../src/client/world/vegetation/felled.ts';
import { armAt, loadAt, seat } from '../../content/missions/14-office-hours/crane.ts';
import { FELLED } from '../../content/missions/14-office-hours/places.ts';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';
import type { Vec3 } from '../../src/shared/types.ts';

// Nobody goes through a wall, and nothing stands in somebody (docs/CONTACT.md). In the real town.
const at = async (id: string, act: string, where: Vec3) => {
  const o = (await levelFor(id))(), g = new Game({ seed: 1, mission: o.mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, o);
  g.s.next = act;
  const run = (seconds: number) => { for (let i = 0; i < seconds * 30; i++) { const p = g.s.players[0]; p.position = [...where]; p.velocity = [0, 0, 0]; p.health = 100; g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 }); g.tick(); } };
  run(0.2);
  assert.equal(g.s.objective?.id, act);
  g.runtime.act({ director: false });
  return { g, run };
};
test('14: the tower on the roof stays on its watch, also when something has woken it', async () => {
  const { g, run } = await at('14-office-hours', 'gun', [-716, 14, 98]), a = g.s.army, v = a.view, i = v.engine.subarray(0, v.count).indexOf(4), was = [v.x[i], v.z[i]];
  assert.ok(i >= 0);
  // Sample all four sides and the middle. The centre can be on the pavement
  // while a corner of the tower goes through the glazing behind it.
  const s = Math.sin(v.yaw[i]), c = Math.cos(v.yaw[i]);
  for (const u of [-2.2, 0, 2.2]) for (const l of [-2.65, 0, 2.65]) {
    const x = v.x[i] + u * c - l * s, z = v.z[i] - u * s - l * c;
    assert.ok(!g.world.blocked(x, v.y[i] + 0.45, z, 0.1, 4, true), `tower in wall at ${x}, ${z}`);
    assert.ok(!g.world.lot?.overlap(x, v.y[i] + 0.45, z, 0.1, 4), `tower in parked car at ${x}, ${z}`);
  }
  a.passive[i] = 0;
  run(6);
  assert.ok(Math.hypot(v.x[i] - was[0], v.z[i] - was[1]) < 0.3, `it has rolled ${Math.hypot(v.x[i] - was[0], v.z[i] - was[1]).toFixed(1)} m`);
  // Hitting a different target used to release the tower to chase the player.
  g.s.counters['gun/hits'] = g.s.time;
  a.passive[i] = 0;
  a.hp[i]--;
  run(18);
  assert.ok(Math.hypot(v.x[i] - was[0], v.z[i] - was[1]) < 0.3, 'the watch stays on the roof after the shot');
});

const PLANTS = 'assets/built/vegetation/';
test('14: the load of the crane goes through no tree and no bush', { skip: !existsSync(PLANTS + 'instances.bin') }, () => {
  const file = readFileSync(PLANTS + 'instances.bin'), raw = file[0] === 0x1f && file[1] === 0x8b ? gunzipSync(file) : file, b = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer;
  const count = new Uint32Array(b, 0, 4)[1], rows = new Float32Array(b, 16, count * 8), { variants } = JSON.parse(readFileSync(PLANTS + 'plants.json', 'utf8')) as { variants: { name: string; height: number }[] };
  // Each place in the list is really that of a plant.
  assert.equal(fell(rows, FELLED).length, FELLED.length);
  const hit = new Set<string>();
  for (let t = 14; t < 22.2; t += 0.05) {
    const at = loadAt(t, seat(0, 0)), a = armAt(t);
    for (let i = 0; i < rows.length; i += 8) {
      const dx = rows[i] - at[0], dz = rows[i + 2] - at[2];
      // The stem of it within the boards, and higher than the beams under them. A low plant right below them goes under.
      if (Math.abs(dx) > 4 || Math.abs(dz) > 4 || Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) > 1.7 || Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) > 2.4) continue;
      const { name, height } = variants[rows[i + 7]];
      if (rows[i + 4] > 0 && rows[i + 1] + height * rows[i + 5] > at[1] - 0.49) hit.add(`${name} at ${rows[i].toFixed(1)} ${rows[i + 2].toFixed(1)}`);
    }
  }
  assert.deepEqual([...hit], []);
});
