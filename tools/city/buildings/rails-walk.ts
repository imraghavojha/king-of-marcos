// Walks every flight of stairs that has rails, up and down, with the rails and without them, and tries to leave it sideways through them.
//   node --experimental-strip-types tools/city/buildings/rails-walk.ts <folder of the city> [part/parts] [slug]
import { readFileSync } from 'node:fs';
import { cutGround, loadCityTile } from '../../../src/shared/city-load.ts';
import type { CityIndex, Panel } from '../../../src/shared/city.ts';
import { HeightField } from '../../../src/shared/height.ts';
import { newMotion, stepMovement } from '../../../src/shared/movement.ts';
import { World } from '../../../src/sim/world.ts';

const root = `${process.argv[2].replace(/\/$/, '')}/`, [part, parts] = (process.argv[3] ?? '0/1').split('/').map(Number), only = process.argv[4];
const buffer = (f: string) => { const b = readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const index = JSON.parse(readFileSync(`${root}index.json`, 'utf8')) as CityIndex & { heroes: Record<string, string>; cuts?: never[] };
const ground = new HeightField(buffer(process.env.GROUND ?? `${root}../ground/height.bin`)); cutGround(ground, index.cuts ?? []);
const list = index.buildings.map((b, id) => ({ id, slug: index.heroes[b.source], tile: b.tile, n: b.panels })).filter((b) => b.slug && b.n && (!only || b.slug === only)).filter((_, i) => i % parts === part);
let flights = 0, walks = 0, worse = 0, already = 0, tries = 0, through = 0, inside = 0; const said: string[] = [];
for (const { id, slug, tile } of list) {
  const b = loadCityTile(buffer(`${root}tiles/${tile}.bin`)).buildings.find((q) => q.id === id)!, rails = b.panels.flatMap((p) => p.furniture?.filter((f) => f.rail) ?? []); if (!rails.length) continue;
  const bare = { ...b, panels: b.panels.map((p): Panel => (p.furniture ? { ...p, furniture: p.furniture.filter((f) => !f.rail) } : p)) };
  const now = new World([b], ground), was = new World([bare], ground);
  const walk = (w: World, a: number[], to: number[], limit: number) => {
    let p = { position: [...a] as [number, number, number], motion: newMotion(), velocity: [0, 0, 0] as [number, number, number], stance: 'stand' as const, vehicle: null } as Parameters<typeof stepMovement>[0];
    for (let t = 0; t < limit; t++) { const dx = to[0] - p.position[0], dz = to[2] - p.position[2]; if (Math.hypot(dx, dz) < 0.3) break; p = stepMovement(p, { yaw: Math.atan2(-dx, -dz), pitch: 0, moveX: 0, moveY: 1, seq: t, buttons: 0, weaponSlot: 0 } as never, w); }
    return p.position;
  };
  b.panels.forEach((p, i) => {
    if (p.kind !== 'stair' || Math.abs(p.pitch) < 0.1) return;
    const s = Math.sin(p.yaw), c = Math.cos(p.yaw), cp = Math.cos(p.pitch), sp = Math.sin(p.pitch), long = p.half[2] * cp;
    const mine = rails.filter((r) => { const dx = r.center[0] - p.center[0], dz = r.center[2] - p.center[2]; return Math.abs(dx * c - dz * s) < p.half[0] + 0.35 && Math.abs(dx * s + dz * c) < long && Math.abs(r.center[1] - p.center[1] - (p.half[1] - (dx * s + dz * c) * sp) / cp - r.half[1] / cp) < 0.25; }); // its own, not those of the storey above if (!mine.length) return;
    flights++;
    const at = (u: number, v: number, w: World) => { const x = p.center[0] + u * c + v * s, z = p.center[2] - u * s + v * c, y = p.center[1] + (p.half[1] - v * sp) / cp; return [x, w.groundHeight(x, z, y + 0.5), z]; };
    const across = mine.map((r) => (r.center[0] - p.center[0]) * c - (r.center[2] - p.center[2]) * s), way = [0, 0.5, -0.5, 1, -1, 1.5, -1.5].find((u) => Math.abs(u) < Math.max(0.01, p.half[0] - 0.33) && across.every((q) => Math.abs(q - u) > 0.45)) ?? 0; // beside a rail in the middle
    // From end to end down the middle, both ways. Ends that stand free of other things only.
    for (const k of [1, -1]) {
      const a = at(way, -k * (long - 0.1), was), z = at(way, k * (long - 0.1), was); if (was.blocked(a[0], a[1], a[2], 0.33, 1.75)) continue;
      const limit = Math.ceil(long * 2 * 22) + 60, good = (q: number[]) => Math.hypot(q[0] - z[0], q[2] - z[2]) < 0.45 && Math.abs(q[1] - z[1]) < 0.6;
      walks++; const old = good(walk(was, a, z, limit)), one = good(walk(now, a, z, limit));
      if (!old) already++; else if (!one) { worse++; said.push(`${slug} flight ${i} (${(p.half[0] * 2).toFixed(2)} m wide) cannot be walked ${k > 0 ? 'one way' : 'the other way'}`); }
    }
    // Sideways into each rail, from the middle of the flight.
    for (const r of mine) {
      const dx = r.center[0] - p.center[0], dz = r.center[2] - p.center[2], u = dx * c - dz * s, v = dx * s + dz * c; if (Math.abs(u) < 0.36) continue;
      const a = at(0, v, was); if (Math.abs(a[1] - (p.center[1] + (p.half[1] - v * sp) / cp)) > 0.3 || now.blocked(a[0], a[1], a[2], 0.33, 1.75)) continue;
      const e = walk(now, a, [p.center[0] + (u + Math.sign(u) * 3) * c + v * s, 0, p.center[2] - (u + Math.sign(u) * 3) * s + v * c], 45), U = (e[0] - p.center[0]) * c - (e[2] - p.center[2]) * s, V = (e[0] - p.center[0]) * s + (e[2] - p.center[2]) * c, rv = v;
      tries++; const beside = Math.abs(V - rv) < r.half[2] * cp; if (beside && Math.abs(U) > Math.abs(u) && now.groundHeight(e[0], e[2], e[1] + 0.3) <= e[1] + 0.05) { through++; if (said.length < 60) said.push(`${slug} flight ${i}: through the rail at ${r.center.map((q) => q.toFixed(2))}`); }
      if (now.blocked(e[0], e[1], e[2], 0.28, 1.7)) inside++;
    }
  });
}
for (const s of said) console.log(s);
console.log(`${flights} flights, ${walks} walks: ${already} not possible before, ${worse} not any more. ${tries} sideways: ${through} through, ${inside} stand in something`);
