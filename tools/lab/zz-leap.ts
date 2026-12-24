// Scratch of mission 11, read only: is there room for the truck on its way in, over the top deck and where it lands? In metres along the ramp (u) and beside it (v).
const { levelFor } = await import('./level.ts'); const { Game } = await import('../../src/sim/index.ts');
const g: any = new Game({ mission: '11-last-mile', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] } as any, (await levelFor('11-last-mile'))() as any), w = g.world;
const at = (u: number, v: number) => [-614.23 - 0.7037 * u + 0.7105 * v, -25.24 - 0.7105 * u - 0.7037 * v];
const map = (name: string, limit: number, us: number[], vs: number[], half = 0.5) => {
  console.log(`${name}: rows v ${vs[0]} to ${vs.at(-1)}, columns u ${us[0]} to ${us.at(-1)}, height in decimetres above ${limit - 3}, x blocked`);
  for (const v of vs) console.log(String(v).padStart(4), us.map((u) => { const [x, z] = at(u, v), h = w.groundHeight(x, z, limit); return (h < limit - 9 ? '..' : String(Math.round((h - limit + 3) * 10))).padStart(4) + (w.blocked(x, h + 0.45, z, half, 1.5) ? 'x' : ' '); }).join(''));
};
const r = (a: number, b: number, s: number) => Array.from({ length: Math.round((b - a) / s) + 1 }, (_, i) => +(a + i * s).toFixed(1));
map('way in', 15.5, r(-16, 8, 1.5), r(-10, 48, 2));
map('top deck', 26, r(36, 72, 2), r(-12, 12, 2));
map('landing', 16, r(60, 150, 5), r(-40, 40, 5), 1);
for (const [k, b] of w.boxes.entries()) { if (b.b !== 51) continue; const p = b.panel, [x, y, z] = p.center, dx = x + 614.23, dz = z + 25.24, u = -0.7037 * dx - 0.7105 * dz, v = 0.7105 * dx - 0.7037 * dz; if (y > 20.5 && u > 40 && Math.abs(v) < 16) console.log(k, 'panel', b.i ?? b.p ?? '', p.kind, p.build, 'u', u.toFixed(1), 'v', v.toFixed(1), 'y', y.toFixed(1), 'half', p.half.map((n: number) => n.toFixed(1)).join()); }
console.log(Object.keys(w.boxes[0]));
