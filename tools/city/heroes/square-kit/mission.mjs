// Do mission 10's marks, ladders and party walls fit the finished square? run.sh mission
import { readFileSync } from 'node:fs';
import { World } from '../../../../src/sim/world.ts';
import { GROUND_PATH, loadHeight } from '../../../../src/shared/height.ts';
import { cutGround } from '../../../../src/shared/city-load.ts';
import { buildHero } from '../../buildings/hero.ts';
import * as M from '../../../../content/missions/10-epiphany/places.ts';
const f = readFileSync(`assets/built/${GROUND_PATH}`), g = loadHeight(f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength)), all = [];
for (const [i, slug] of ['courthouse', 'square-nw', 'square-ne'].entries()) { const h = await buildHero(slug, i); cutGround(g, h.cuts); all.push(h.building); }
const w = new World(all, g); let bad = 0;
for (const [name, a] of Object.entries(M.areas)) {
  if (/^(wall|awning)/.test(name)) continue;
  const [x, y, z] = a.center, h = w.groundHeight(x, z, y + 1), shut = w.blocked(x, h, z, 0.33, 1.74);
  if (Math.abs(h - y) > 0.5 || shut) { bad++; console.log(`  ${name}: floor here is ${h.toFixed(2)}, the mark says ${y}${shut ? ', and something stands on it' : ''}`); }
}
for (const l of M.ladders ?? []) { const [x, y, z] = l.foot; for (let up = 0; up < l.height; up += 0.1) if (w.blocked(x, y + up, z, 0.31, 1.75)) { bad++; console.log(`  ladder ${l.id} is blocked ${up.toFixed(1)} m up`); break; } }
const near = (q) => w.boxes.filter((b) => ['wall', 'parapet', 'door'].includes(b.panel.kind) && Math.hypot(b.panel.center[0] - q[0], b.panel.center[1] - q[1], b.panel.center[2] - q[2]) < 0.5).length;
for (const [name, list] of Object.entries({ lookout: M.lookout, wall1: M.walls?.[0], wall2: M.walls?.[1], wall3: M.walls?.[2] })) if (Array.isArray(list?.[0])) { const n = list.map(near); if (n.some((k) => !k)) { bad++; console.log(`  ${name}: ${n.filter((k) => !k).length} of ${n.length} points find no wall`); } }
console.log(bad ? `${bad} to move` : 'all marks fit');
