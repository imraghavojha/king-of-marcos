import { test } from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../../src/sim/world.ts';
import { Game } from '../../src/sim/index.ts';
import { askew, glide, slid } from '../../src/sim/slide.ts';
import { arena, building, config, wall } from './arenas.ts';

const solid = { health: 1e9 };
/** A long wall through the middle, turned by so many degrees, with a door if asked. */
function hall(degrees: number, door = 0): World {
  const yaw = (degrees * Math.PI) / 180;
  return new Game(config(1), { mission: arena({}), buildings: [building(wall([0, 1.5, 0], [8, 1.5, 0.12], { ...solid, yaw, ...(door ? { opening: [-door / 2, -1.5, door / 2, 0.9] as [number, number, number, number] } : {}) }))] }).world;
}
/** Along the wall, and away from its middle. */
const axes = (degrees: number) => { const a = (degrees * Math.PI) / 180; return { u: [Math.cos(a), -Math.sin(a)], v: [Math.sin(a), Math.cos(a)] }; };

test('whoever walks into a wall at any angle goes on along it', () => {
  for (const degrees of [0, 20, 45, 70, 90, 135]) {
    const w = hall(degrees), { u, v } = axes(degrees);
    for (const side of [1, -1]) {
      // Half forwards, half into the wall.
      const at = [v[0] * 0.42 * side + u[0], v[1] * 0.42 * side + u[1]],
        to = [at[0] + (u[0] - v[0] * side) * 0.06, at[1] + (u[1] - v[1] * side) * 0.06];
      assert.ok(w.blocked(to[0], 0, to[1], 0.28, 1.66), `${degrees}: he runs into it`);
      assert.ok(glide(w, w.stopped, at[0], 0, at[1], to[0], to[1], 0.28, 1.66), `${degrees}`);
      const along = (slid[0] - at[0]) * u[0] + (slid[1] - at[1]) * u[1],
        across = (slid[0] - at[0]) * v[0] + (slid[1] - at[1]) * v[1];
      assert.ok(along > 0.045, `${degrees}: ${along}`);
      assert.ok(Math.abs(across) < 1e-6);
      assert.ok(!w.blocked(slid[0], 0, slid[1], 0.28, 1.66));
    }
  }
});
test('in a narrow door that stands askew he goes on through it', () => {
  for (const degrees of [30, 45, 60]) {
    const w = hall(degrees, 0.9), { u, v } = axes(degrees);
    let [x, z] = [v[0] * 0.3 + u[0] * 0.12, v[1] * 0.3 + u[1] * 0.12];
    assert.ok(!w.blocked(x, 0, z, 0.28, 1.66));
    // He aims past the post, as somebody does who heads for the middle of a square of the map.
    for (let n = 0; n < 30; n++) {
      const X = x - v[0] * 0.05 + u[0] * 0.04, Z = z - v[1] * 0.05 + u[1] * 0.04;
      if (!w.blocked(X, 0, Z, 0.28, 1.66)) [x, z] = [X, Z];
      else if (glide(w, w.stopped, x, 0, z, X, Z, 0.28, 1.66) || askew(w, x, 0, z, X, Z, 0.28, 1.66)) [x, z] = [slid[0], slid[1]];
    }
    assert.ok(x * v[0] + z * v[1] < -0.4, `${degrees}: ${x * v[0] + z * v[1]}`);
  }
});
