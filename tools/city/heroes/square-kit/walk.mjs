// Where can a soldier (radius 0.33) and a player get to? Flood-fills from the street with the simulation's own World.
// node --experimental-strip-types tools/city/heroes/square-kit/walk.mjs <slug ...>
import { readFileSync, existsSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { World } from '../../../../src/sim/world.ts';
import { GROUND_PATH, loadHeight } from '../../../../src/shared/height.ts';
import { Structure, cutGround } from '../../../../src/shared/city-load.ts';
import { buildHero } from '../../buildings/hero.ts';
const f = readFileSync(`assets/built/${GROUND_PATH}`), ground = loadHeight(f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength));
const S = 0.3;
for (const slug of process.argv.slice(2)) {
  const { building, info, sets, cuts } = await buildHero(slug, 0); cutGround(ground, cuts);
  const bare = process.env.FREE === '1', w = new World([building], ground);
  if (bare) for (const runs of Object.values(sets)) for (const [a, n] of runs) for (let i = a; i < a + n; i++) w.hp[i] = 0;
  const { min, max } = building, pad = 5, x0 = min[0] - pad, z0 = min[2] - pad, nx = Math.ceil((max[0] - min[0] + 2 * pad) / S), nz = Math.ceil((max[2] - min[2] + 2 * pad) / S);
  const seen = new Map(), queue = [], key = (i, j, y) => (i + j * nx) * 256 + Math.round((y - info.origin[1] + 6) * 2.5);
  const add = (i, j, from) => {
    if (i < 0 || j < 0 || i >= nx || j >= nz) return;
    const x = x0 + i * S, z = z0 + j * S, y = w.groundHeight(x, z, from + 0.39);
    if (y < from - 0.6 || seen.has(key(i, j, y)) || seen.has(key(i, j, y + 0.2)) || w.blocked(x, y, z, 0.33, 1.74)) return;
    seen.set(key(i, j, y), [x, y, z]); queue.push([i, j, y]);
  };
  for (let i = 0; i < nx; i += 4) for (const j of [1, nz - 2]) add(i, j, w.groundHeight(x0 + i * S, z0 + j * S, 1e3));
  for (let n = 0; n < queue.length; n++) { const [i, j, y] = queue[n]; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) add(i + a, j + b, y); }
  const cells = [...seen.values()], path = new URL(`../${slug}/places.json`, import.meta.url);
  const { places, routes } = existsSync(path) ? JSON.parse(readFileSync(path)) : { places: [], routes: [] };
  const names = []; if (true) (await new NodeIO().read(`tools/city/heroes/${slug}/model.glb`)).getRoot().listScenes()[0].traverse((n) => { if (n.getExtras().panel) names.push(n.getName()); });
  const lost = places.filter((p) => p.kind !== 'mark' && p.kind !== 'breach' && !cells.some((c) => Math.hypot(c[0] - p.at[0], c[2] - p.at[2]) < 0.75 && Math.abs(c[1] - p.at[1]) < 0.6));
  const levels = {}; for (const c of cells) { const k = Math.round((c[1] - info.origin[1]) * 2) / 2; levels[k] = (levels[k] ?? 0) + S * S; }
  console.log(`${slug}: ${cells.length} cells, ${places.length - lost.length} of ${places.length} places reached. Walkable m2 by height: ${Object.entries(levels).filter(([, a]) => a > 6).sort((a, b) => a[0] - b[0]).map(([k, a]) => `${k}:${a.toFixed(0)}`).join(' ')}`);
  const who = (x, y, z) => building.panels.flatMap((p, i) => { if (w.hp[i] <= 0) return []; const keep = Float32Array.from(w.hp); w.hp.fill(0); w.hp[i] = keep[i]; const hit = w.blocked(x, y, z, 0.33, 1.74); w.hp.set(keep); return hit ? [names[i]] : []; });
  for (const p of lost) {
    console.log(`  cannot reach ${p.name} at ${p.at.join(', ')}`);
    const door = process.env.WHY && p.kind === 'room' && places.find((q) => q.name === `${p.name}, street door`);
    if (door) { let y = door.at[1]; for (let i = 0; i <= 40; i++) { const x = door.at[0] + (p.at[0] - door.at[0]) * i / 40, z = door.at[2] + (p.at[2] - door.at[2]) * i / 40; y = w.groundHeight(x, z, y + 0.39); if (w.blocked(x, y, z, 0.33, 1.74)) { console.log(`     stopped after ${i}/40 at ${[x, y, z].map((v) => v.toFixed(2))} by ${who(x, y, z).join(', ')}`); break; } } }
  }
  if (process.env.WHY) building.panels.forEach((p, i) => {          // every flight, half a metre past both ends
    if (p.kind !== 'stair') return; const L = p.half[2] * Math.cos(p.pitch) + 0.5, sy = Math.sin(p.yaw), cy = Math.cos(p.yaw), rise = Math.tan(p.pitch); let y = null;
    for (let t = L * -Math.sign(rise || 1) * -1, n = 0; n <= 60; n++) { const d = t * (1 - n / 30), x = p.center[0] + sy * d, z = p.center[2] + cy * d, guess = p.center[1] - rise * d; y ??= guess + 0.5; const g = w.groundHeight(x, z, y + 0.39); if (Math.abs(g - y) < 1.2) y = g; if (w.blocked(x, y, z, 0.33, 1.74)) { console.log(`  flight ${names[i]} blocked at ${n}/60, ${x.toFixed(2)} ${y.toFixed(2)} ${z.toFixed(2)} by ${who(x, y, z).join(', ') || 'terrain'}`); break; } }
  });
  // Each party wall, once broken, must let a soldier through from one shop to the next.
  for (const p of places.filter((q) => q.kind === 'breach')) {
    const id = names.indexOf(p.panel), hp = w.hp[id]; w.hp[id] = 0; const c = Math.cos(info.yaw), s = Math.sin(info.yaw), stop = [];
    for (const way of [1, -1]) { let y = p.at[1]; for (let d = 0; d <= 1.3; d += 0.08) { const x = p.at[0] + way * d * c, z = p.at[2] - way * d * s; y = w.groundHeight(x, z, y + 0.39); if (w.blocked(x, y, z, 0.33, 1.74)) { stop.push(`${d.toFixed(1)} m ${way > 0 ? 'left' : 'right'}: ${who(x, y, z).join(', ')}`); break; } } }
    if (stop.length) console.log(`  breach ${p.name} (${p.panel}) is blocked ${stop.join('; ')}`); w.hp[id] = hp;
  }
  for (const { name, points } of routes) {                 // both ways, at the pace of a careful step
    const shut = Float32Array.from(w.hp); if (/walls are open/.test(name)) names.forEach((n, i) => { if (n.startsWith('breach')) w.hp[i] = 0; });
    for (const line of [points, [...points].reverse()]) {
      let y = line[0][1], bad = null;
      for (let k = 1; k < line.length && !bad; k++) {
        const [p, q] = [line[k - 1], line[k]], n = Math.ceil(Math.hypot(q[0] - p[0], q[2] - p[2]) / 0.09);
        for (let i = 0; i <= n && !bad; i++) { const x = p[0] + (q[0] - p[0]) * i / n, z = p[2] + (q[2] - p[2]) * i / n; y = w.groundHeight(x, z, y + 0.39); if (w.blocked(x, y, z, 0.33, 1.74)) bad = [x, y, z]; }
        if (!bad && Math.abs(y - line[k][1]) > 0.6) bad = [...line[k], 'wrong height', y.toFixed(2)];
      }
      if (bad) { console.log(`  route ${name} stops at ${bad.map((v) => (typeof v === 'number' ? v.toFixed(2) : v)).join(' ')} by ${who(...bad).join(', ')}`); break; }
    }
    w.hp.set(shut);
  }
  // One lost ground-floor wall must not bring a neighbour down; losing the whole storey must.
  let worst = [], which = '';
  building.panels.forEach((p, i) => { if (p.kind !== 'wall' || p.storey || names[i]?.startsWith('breach')) return; const fell = new Structure(building).remove([i]).filter((j) => ['wall', 'roof', 'floor'].includes(building.panels[j].kind)); if (fell.length > worst.length) { worst = fell; which = names[i] ?? i; } });
  const all = new Structure(building); all.remove(building.panels.flatMap((p, i) => (p.storey === 0 && ['wall', 'partition', 'column'].includes(p.kind) ? [i] : [])));
  const up = building.panels.filter((p, i) => all.standing[i] && p.storey > 0).length;
  const steep = building.panels.filter((p) => p.kind === 'stair' && Math.abs(p.pitch) > 38 * Math.PI / 180).length;
  console.log(`  worst single wall drops ${worst.length} (${which}${worst.length > 6 ? `: ${worst.slice(0, 9).map((j) => names[j]).join(' ')}` : ''}); without the ground storey ${up} upper panels stand; stairs over 38 degrees: ${steep}`);
}
