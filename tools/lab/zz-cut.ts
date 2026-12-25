// Scratch of mission 11: the shortest way for the truck over open ground from points of the river road to the garage. zz-cut.ts
import { levelFor } from './level.ts'; import { Game } from '../../src/sim/index.ts';
import { track } from '../../content/missions/11-last-mile/wheel.ts'; import { IN } from '../../content/missions/11-last-mile/into.ts'; import { roads } from '../../content/missions/11-last-mile/places.ts';
const g: any = new Game({ mission: '11-last-mile', seed: 1, players: [{ id: 0, name: '', character: 'raghav' }] } as any, (await levelFor('11-last-mile'))() as any), w = g.world, t = track(IN), n = t.x.length - 1;
const ROOM = +(process.argv[3] ?? 1.7), STEEP = +(process.argv[4] ?? 0.3), STEP = 2, X0 = -720, Z0 = -350, W = 210, H = 150, hs = new Float32Array(W * H).fill(NaN), ok = new Int8Array(W * H).fill(-1);
// Heights grow outwards from the road, so that no roof is taken for the ground.
const free = (i: number, j: number, from: number) => { const k = j * W + i, x = X0 + i * STEP, z = Z0 + j * STEP; if (i < 1 || j < 1 || i >= W - 1 || j >= H - 1) return NaN; const y = w.groundHeight(x, z, from + 1.2); if (Math.abs(y - from) > 0.7 || w.blocked(x, y + 0.5, z, ROOM, 1.8)) return NaN; return y; };
const GX = -614, GZ = -76, i0 = Math.round((GX - X0) / STEP), j0 = Math.round((GZ - Z0) / STEP), y0 = w.groundHeight(GX, GZ, 14);
const D = new Float64Array(W * H).fill(1e9), P = new Int32Array(W * H).fill(-1), open: [number, number][] = [[0, j0 * W + i0]]; D[j0 * W + i0] = 0; hs[j0 * W + i0] = y0;
while (open.length) { let b = 0; for (let q = 1; q < open.length; q++) if (open[q][0] < open[b][0]) b = q; const [d, k] = open.splice(b, 1)[0]; if (d > D[k]) continue; const i = k % W, j = (k / W) | 0;
  for (const [a, c] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1],[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[1,-2],[-1,2],[-1,-2]]) { const m = (j + c) * W + i + a, y = free(i + a, j + c, hs[k]); if (Number.isNaN(y)) continue; const l = Math.hypot(a, c) * STEP, s = Math.abs(y - hs[k]) / l; if (s > STEEP) continue; const e = d + l * (1 + s * 2); if (e < D[m] - 1e-6) { D[m] = e; P[m] = k; hs[m] = y; open.push([e, m]); } } }
console.log('goal y', y0.toFixed(1), 'reached cells', D.filter((d) => d < 1e9).length);
const river = track(roads.river);
for (let q = 938; q < 1000; q += 4) { const i = Math.round((river.x[q] - X0) / STEP), j = Math.round((river.z[q] - Z0) / STEP), k0 = j * W + i; if (D[k0] > 1e8) continue; let k = k0, s: number[][] = []; while (k >= 0) { s.push([X0 + (k % W) * STEP, Z0 + ((k / W) | 0) * STEP]); k = P[k]; }
  console.log(q, 'way', D[k0].toFixed(0), JSON.stringify(s.filter((_, m) => m % 5 === 0 || m === s.length - 1))); }
