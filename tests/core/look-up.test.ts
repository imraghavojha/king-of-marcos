import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ChaseCamera } from '../../src/client/core/camera.ts';
import { settings } from '../../src/client/core/settings.ts';
import { createSim } from '../../src/sim/index.ts';
import type { PlayerState } from '../../src/shared/types.ts';

// Flat ground, a ceiling at `top`, and nothing else.
const place = (top: number) => ({ distance: Infinity, blocked: (_x: number, y: number, _z: number, _r = 0, h = 0) => y < -0.01 || y + h > top, groundHeight: () => 0, terrainRay: () => Infinity, waterHeight: () => -Infinity,
  ray(_x: number, y: number, _z: number, _dx: number, dy: number, _dz: number, limit: number) { const d = dy < -1e-9 ? -y / dy : dy > 1e-9 ? (top - y) / dy : Infinity; this.distance = d >= 0 && d <= limit ? d : Infinity; } });

test('he looks up: the lens stays over his knees and his head stays in the picture', async () => {
  settings.fov = 60; const him = (await createSim({ mission: 'none', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] })).tick().snapshot.players[0];
  for (const top of [Infinity, 3]) for (const stance of ['stand', 'crouch'] as const) for (const aiming of [false, true]) for (const up of [0.4, 0.8, 1.3]) {
    const cam = new ChaseCamera(), me = { ...structuredClone(him), vehicle: null, velocity: [0, 0, 0], stance, aiming } as PlayerState; let p = [0, 0, 0], r = [0, 0];
    const glass = { fov: 60, near: 0.08, aspect: 16 / 9, position: { fromArray(a: number[]) { p = [...a]; } }, rotation: { set(x: number, y: number) { r = [x, y]; } }, updateProjectionMatrix() {}, updateMatrixWorld() {} };
    for (let i = 0; i < 180; i++) {
      cam.pitch = Math.min(up, i / 30); cam.update(1 / 60, me, [0, 0, 0], place(top) as never, glass as never); if (i < 90) continue;
      const text = `${stance}${aiming ? ', aims' : ''}, ${up} up, ceiling ${top}, picture ${i}`; assert.ok(p[1] > (stance === 'crouch' ? 0.38 : 0.55), `${text}: the lens is ${p[1].toFixed(2)} m over the floor`);
      const [x, y] = r, f = [-Math.sin(y) * Math.cos(x), Math.sin(x), -Math.cos(y) * Math.cos(x)], over = [Math.sin(y) * Math.sin(x), Math.cos(x), Math.cos(y) * Math.sin(x)], to = [-p[0], (stance === 'crouch' ? 1.1 : 1.65) - p[1], -p[2]], dot = (a: number[]) => a[0] * to[0] + a[1] * to[1] + a[2] * to[2], high = dot(over) / dot(f) / Math.tan((glass.fov * Math.PI) / 360);
      assert.ok(dot(f) > 0 && Math.abs(high) < 0.9, `${text}: his head stands at ${high.toFixed(2)} of half the picture`);
    }
  }
});
