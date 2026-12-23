// Street furniture of the square against the vehicle owner's parked cars. run.sh clash
import { readFileSync } from 'node:fs';
import { parkingBounds } from '../../../../src/shared/parked.ts';
import { NodeIO } from '@gltf-transform/core';
import { SLUGS } from './slugs.mjs';
import { buildHero } from '../../buildings/hero.ts';
const file = JSON.parse(readFileSync('assets/built/vehicles/parked.json')), cars = file.cars.filter((c) => Math.abs(c[1] + 181) < 115 && Math.abs(c[2] - 725) < 95); let hits = 0;
for (const slug of SLUGS) {
  const { building, info } = await buildHero(slug, 0), names = [];
  (await new NodeIO().read(`tools/city/heroes/${slug}/model.glb`)).getRoot().listScenes()[0].traverse((n) => { if (n.getExtras().panel) names.push(n.getName()); });
  building.panels.forEach((p, i) => {
    if (!/^(bed|gooseneck|newsbox|bagbin|loops|bench|parking_sign|railpost|sandwich|utility|lamppost|hurdle|spears|stall|load|brazier|car|balconypost|post)\./.test(names[i])) return;
    const r = Math.max(p.half[0], p.half[2]);
    for (const [m, x, z, yaw] of cars) {
      const b = parkingBounds[file.models[m]], c = Math.cos(yaw), s = Math.sin(yaw), steps = Math.ceil(r / 0.2);
      for (let k = -steps; k <= steps; k++) { const d = (k / steps) * p.half[0], X = p.center[0] + Math.cos(p.yaw) * d - x, Z = p.center[2] - Math.sin(p.yaw) * d - z, u = X * c - Z * s, v = X * s + Z * c; if (Math.abs(u) < b[0] + p.half[2] + 0.05 && v > b[2] - 0.05 - p.half[2] && v < b[3] + 0.05 + p.half[2]) { hits++; const o = info.origin, dx = p.center[0] - o[0], dz = p.center[2] - o[2], C = Math.cos(info.yaw), S = Math.sin(info.yaw); console.log(`${slug} ${names[i]} at ${(dx * C - dz * S).toFixed(1)}, ${(-(dx * S + dz * C)).toFixed(1)} meets a ${file.models[m]} at ${x}, ${z}`); break; } }
    }
  });
}
console.log(hits ? `${hits} clashes` : 'no clashes');
