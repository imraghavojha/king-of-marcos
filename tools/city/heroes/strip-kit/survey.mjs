// Verify the stored local rings, including the hand-selected facade rotations.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';
const root = new URL('../', import.meta.url);
const survey = new Map(JSON.parse(readFileSync('data/geo/buildings.json')).map((b) => [b.id, b]));
const seen = new Set();
for (const slug of readdirSync(root)) {
  const path = new URL(slug + '/hero.json', root);
  if (!/^(lake|strip|river)-/.test(slug) || !existsSync(path)) continue;
  const { footprints, replaces, origin, yaw } = JSON.parse(readFileSync(path));
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  for (const [i, key] of replaces.entries()) {
    assert(!seen.has(key), slug + ' reuses ' + key);
    seen.add(key);
    const ring = survey.get(key).footprint[0];
    assert.equal(footprints[i].length, ring.length);
    for (const [k, [x, z]] of ring.entries()) {
      const [u, v] = footprints[i][k];
      const delta = Math.hypot(origin[0] + c * u - s * v - x, origin[2] - s * u - c * v - z);
      assert(delta < 0.002, slug + ' vertex ' + k + ' missed survey by ' + delta);
    }
  }
}
console.log(seen.size, 'unique footprint claims verified');
