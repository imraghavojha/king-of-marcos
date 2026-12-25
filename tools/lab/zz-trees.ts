import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { levelFor } from './level.ts'; import { Game } from '../../src/sim/index.ts'; import { uv } from '../../content/missions/11-last-mile/garage.ts';
const g = new Game({ seed: 1, mission: '11-last-mile', players: [{ id: 0, name: '', character: 'raghav' }] } as any, (await levelFor('11-last-mile'))() as any), w = g.world as any;
const un = (n: string) => { const b = readFileSync('assets/built/vegetation/' + n); return b[0] === 0x1f ? gunzipSync(b) : b; };
const b = un('instances.bin'), ab = b.buffer.slice(b.byteOffset, b.byteOffset + b.length), [, count, trees] = new Uint32Array(ab as ArrayBuffer, 0, 4), d = new Float32Array(ab as ArrayBuffer, 16, count * 8), V = JSON.parse(readFileSync('assets/built/vegetation/plants.json', 'utf8')).variants;
const loc = (x: number, z: number) => { const dx = x + 614.23, dz = z + 25.24; return [-0.7037 * dx - 0.7105 * dz, 0.7105 * dx - 0.7037 * dz]; };
const T: any[] = []; for (let i = 0; i < count; i++) { const [x, y, z, , sw, sh, , k] = d.subarray(i * 8, i * 8 + 8), [u, v] = loc(x, z), a = V[k]; if (u > 40 && u < 170 && v > -70 && v < 80 && a.height * sh > 1.2) T.push({ u, v, y, r: a.radius * sw, h: a.height * sh, n: a.name, tree: i < trees }); }
for (const t of T.filter((t) => t.u > 66 && t.u < 150 && t.v > -45 && t.v < 50 && t.tree)) console.log(`u${t.u.toFixed(0)} v${t.v.toFixed(0)} y${t.y.toFixed(1)} r${t.r.toFixed(1)} h${t.h.toFixed(1)} ${t.n}`);
const G = 9.81, FAST = 18, KICK = 3, FALLS = (KICK + Math.sqrt(9 + 2 * G * 14.5)) / G;
const clear = (a: number[], c: number[]) => { const n = 60; for (let i = 0; i <= n; i++) { const k = i / n, u = a[0] + (c[0] - a[0]) * k, v = a[1] + (c[1] - a[1]) * k, y = a[2] + (c[2] - a[2]) * k; if (T.some((t) => t.tree && Math.hypot(u - t.u, v - t.v) < t.r * 0.8 && y < t.y + t.h && y > t.y + 1.5)) return false; const [x, , z] = uv(u, v, 0); if (u > 69 && w.blocked(x, y, z, 0.2, 0.3)) return false; } return true; };
const out: [number, string][] = [];
for (let lip = -13; lip <= 2; lip += 1) for (let a = -0.6; a <= 0.45; a += 0.05) for (const far of [12, 17, 22]) {
  const c = Math.cos(a), s = Math.sin(a), D = FAST * FALLS; let bad = '';
  for (let q = 14; q < D + far + 3; q += 1) { const u = 67 + c * q, v = lip + s * q, h = q < D ? 24.9 + KICK * q / FAST - G / 2 * (q / FAST) ** 2 : 10.5, [x, , z] = uv(u, v, 0); if (w.blocked(x, Math.max(h, w.groundHeight(x, z, 12.5)) + 0.4, z, 1.4, 1.8)) { bad = 'wall ' + q; break; } if (T.some((t) => t.tree && Math.hypot(u - t.u, v - t.v) < 1.2 + (h < t.y + 3 ? 0.4 : t.r * 0.8) && h < t.y + t.h)) { bad = 'tree ' + q; break; } if (q > D && Math.abs(w.groundHeight(x, z, 12.5) - 10.4) > 0.9) { bad = 'soil'; break; } }
  if (bad) continue;
  const u = 67 + c * (D + far), v = lip + s * (D + far), e = Math.atan2(v + 6, u - 56), eye = [u + Math.cos(e) * 4, v + Math.sin(e) * 4, 13]; let sees = 0, n = 0;
  for (const cu of [48, 56, 64]) for (const cv of [-16, -10, -4, 2]) for (const y of [16, 20, 24]) { n++; if (clear(eye, [cu === 64 ? 67.5 : 68.5, cv, y])) sees++; }
  out.push([sees / n, `lip ${lip} angle ${a.toFixed(2)} far ${far}: stops u${u.toFixed(0)} v${v.toFixed(0)} sees ${(100 * sees / n).toFixed(0)}%`]);
}
console.log(out.length); console.log(out.sort((a, b) => b[0] - a[0]).slice(0, 25).map((o) => o[1]).join('\n'));
