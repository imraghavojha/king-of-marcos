// Ground that rises through the floors of the square, after the ground cuts. run.sh pavement
import { readFileSync } from 'node:fs';
import { GROUND_PATH, loadHeight } from '../../../../src/shared/height.ts';
import { World } from '../../../../src/sim/world.ts';
import { cutGround } from '../../../../src/shared/city-load.ts';
import { buildHero } from '../../buildings/hero.ts';
import { SLUGS } from './slugs.mjs';
const f = readFileSync(`assets/built/${GROUND_PATH}`), g = loadHeight(f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength));
for (const slug of SLUGS) {
  const { building, info, cuts } = await buildHero(slug, 0); cutGround(g, cuts); const w = new World([building]), found = [];
  for (const p of building.panels) if (p.kind === 'floor' && p.storey === 0 && p.half[0] > 0.8) for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) {
    const a = (i / 4.4) * p.half[0], b = (j / 4.4) * p.half[2], c = Math.cos(p.yaw), s = Math.sin(p.yaw), x = p.center[0] + a * c + b * s, z = p.center[2] - a * s + b * c, top = p.center[1] + p.half[1], h = g.heightAt(x, z, 'ground');
    if (h > top + 0.01 && h < top + 1.2) found.push([x, z, h - top, g.surfaceAt(x, z, 'ground')]);
  }
  if (found.length) { const most = found.sort((p, q) => q[2] - p[2])[0], X = found.map((q) => q[0]), Z = found.map((q) => q[1]); console.log(`${slug}: ${found.length} points, worst ${most[2].toFixed(2)} m of ${most[3]} at ${most[0].toFixed(1)}, ${most[1].toFixed(1)}; x ${Math.min(...X).toFixed(1)}..${Math.max(...X).toFixed(1)} z ${Math.min(...Z).toFixed(1)}..${Math.max(...Z).toFixed(1)}`); }
  else console.log(`${slug}: floors clear`);
}
