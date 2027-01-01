// What the theatre draws and the town gave no body (src/shared/hung.json, tools/furniture/reach.mjs): stone posts on the bridges, the arcade before the brick, the scaffold on the boards,
// flats in the workshop, tables and chairs of the dressing rooms and the studio.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { inside } from '../../src/client/core/solid.ts';
import { Session } from '../../src/lab/session.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { levelFor } from '../../tools/lab/level.ts';
import hung from '../../src/shared/hung.json' with { type: 'json' };

const built = { skip: !existsSync('assets/built/city/buildings/index.json') }, THEATRE = 106;
const open = async () => new Session({ mission: '08-command-performance', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, (await levelFor('08-command-performance'))()).game.world;

test('mission 8: what stands in the theatre and before it is solid', built, async () => {
  const w = await open();
  const all: [string, Vec3][] = [
    ['a stone post of the west bridge', [84.72, -34.1, 268.34]],
    ['one of the north bridge', [139.19, -35.3, 196.7]],
    ['the first post of the arcade', [138.43, -34, 232.37]],
    ['a post that touches its arch', [136.31, -34, 233.41]],
    ['the scaffold on the boards', [139.11, -32.5, 255.1]],
    ['the rail with the ropes', [137.27, -34.7, 257.48]],
    ['a flat that leans in the workshop', [137.14, -33.7, 244.37]],
    ['the make-up table', [136.15, -34.9, 273.25]],
    ['the chair before it', [136.06, -35.28, 272.61]],
    ['a chair in the studio', [155.29, -35.28, 275.2]],
    ['one beyond the aisle', [157.55, -35.28, 274.87]],
    ['the table in the studio', [155.92, -34.9, 271.07]],
  ];
  for (const [what, at] of all) {
    assert.ok(w.blocked(...at, 0.05, 0.1), `${what}: somebody walks through it`);
    assert.ok(inside(w, at), `${what}: the lens goes into it`);
    for (let k = 0; k < 8; k++) {
      // From above all round: beside a chair stands the next one.
      const a = (k * Math.PI) / 4, d: Vec3 = [-Math.sin(a) * 0.6, -0.5, -Math.cos(a) * 0.6], far = Math.hypot(...d);
      assert.ok(w.ray(at[0] - d[0], at[1] - d[1], at[2] - d[2], d[0] / far, d[1] / far, d[2] / far, far) >= 0, `${what}: a shot goes through it from side ${k}`);
    }
  }
});

test('mission 8: behind the chairs of the studio one gets to the back door', built, async () => {
  // Three rows of nine stood before it, and the last one shut it. Two of each row are gone.
  const w = await open();
  for (let k = 0; k <= 30; k++) {
    const x = 156.13 + (k / 30) * 0.55, z = 272.5 + (k / 30) * 3.75, y = w.groundHeight(x, z, -34.9);
    assert.ok(!w.blocked(x, y + 0.02, z, 0.33, 1.75), `something stands in the aisle at ${x.toFixed(1)}, ${z.toFixed(1)}`);
  }
});

test('mission 8: a doorway is no wall', built, async () => {
  // The finder takes what is drawn in one piece for one box. A wall with a door in it is one piece, too, and twenty-nine of them would have been shut.
  const w = await open(), first = w.boxes.findIndex((b) => b.b === THEATRE), rows = hung[THEATRE].rows as unknown as [number, string, ...number[]][];
  let doors = 0;
  for (const b of w.boxes.slice(first).filter((b) => b.b === THEATRE && b.panel.opening)) {
    const { center: [X, Y, Z], yaw, opening } = b.panel, [x0, y0, x1, y1] = opening!, u = (x0 + x1) / 2, x = X + u * Math.cos(yaw), y = Y + (y0 + y1) / 2, z = Z - u * Math.sin(yaw);
    doors++;
    for (const [id, , a, h, c, hx, hy, hz, turn] of rows) {
      const p = (x - a) * Math.cos(turn) - (z - c) * Math.sin(turn), q = (x - a) * Math.sin(turn) + (z - c) * Math.cos(turn);
      assert.ok(Math.abs(p) > hx || Math.abs(y - h) > hy || Math.abs(q) > hz + 0.1, `a body on panel ${id} stands in the doorway of a wall at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    }
  }
  assert.ok(doors > 40, `${doors} doorways`);
});
