// node --experimental-strip-types tests/missions/b-plan-map.ts <spec.json> <out.png>
// Draws a real place from above for a mission plan: buildings, water, trees of streets, act regions, routes and names.
// spec: { title, view: [x0, z0, x1, z1], y, scale, regions: [{ name, color, points | center, radius }], routes: [{ color, points }], marks: [{ at: [x, z], text, color? }] }
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { city, ground } from './b-places.ts';
import { World } from '../../src/sim/world.ts';
const [file, out] = [process.argv[2], resolve(process.argv[3])], s = JSON.parse(readFileSync(file, 'utf8')), [x0, z0, x1, z1] = s.view, k = s.scale ?? 6, land = ground();
const w = new World(city([[(x0 + x1) / 2, s.y, (z0 + z1) / 2]], Math.hypot(x1 - x0, z1 - z0) / 2), land), X = (x: number) => ((x - x0) * k).toFixed(1), Z = (z: number) => ((z - z0) * k).toFixed(1);
const parts: string[] = [], step = 2;
let low = Infinity, high = -Infinity;
const hs: [number, number, number, boolean][] = [];
for (let z = z0; z < z1; z += step) for (let x = x0; x < x1; x += step) { const h = land.heightAt(x + 1, z + 1), wet = land.waterLevel(x + 1, z + 1) > h + 0.15; hs.push([x, z, h, wet]); if (!wet) { low = Math.min(low, h); high = Math.max(high, h); } }
for (const [x, z, h, wet] of hs) { const t = (h - low) / (high - low || 1), c = wet ? '#9cc3d8' : `rgb(${Math.round(214 + 34 * t)},${Math.round(216 + 28 * t)},${Math.round(196 + 34 * t)})`; parts.push(`<rect x="${X(x)}" y="${Z(z)}" width="${step * k + 0.4}" height="${step * k + 0.4}" fill="${c}"/>`); }
for (const kind of ['roof', 'floor', 'wall']) for (const q of w.boxes) {
  const p = q.panel, [x, y, z] = p.center;
  if (x < x0 || x > x1 || z < z0 || z > z1) continue;
  if (kind === 'wall' ? !['wall', 'partition', 'door', 'window'].includes(p.kind) || Math.abs(y - s.y) > (s.slice ?? 4) : p.kind !== kind) continue;
  const c = Math.cos(p.yaw), n = Math.sin(p.yaw), a = p.half[0], b = kind === 'wall' ? Math.max(0.12, p.half[2]) : p.half[2];
  const pts = [[-a, -b], [a, -b], [a, b], [-a, b]].map(([u, v]) => X(x + u * c + v * n) + ',' + Z(z - u * n + v * c)).join(' ');
  parts.push(`<polygon points="${pts}" fill="${kind === 'wall' ? '#4a4038' : '#cbbfae'}" ${kind === 'wall' ? '' : 'fill-opacity="0.35"'}/>`);
}
for (const r of s.regions ?? []) parts.push(r.points ? `<polygon points="${r.points.map((p: number[]) => X(p[0]) + ',' + Z(p[1])).join(' ')}" fill="${r.color}" fill-opacity="0.13" stroke="${r.color}" stroke-width="3" stroke-dasharray="10 6"/>` : `<circle cx="${X(r.center[0])}" cy="${Z(r.center[1])}" r="${r.radius * k}" fill="${r.color}" fill-opacity="0.16" stroke="${r.color}" stroke-width="3"/>`);
for (const r of s.routes ?? []) parts.push(`<polyline points="${r.points.map((p: number[]) => X(p[0]) + ',' + Z(p[1])).join(' ')}" fill="none" stroke="${r.color}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="0.85"/>`);
const label = (x: string | number, y: string | number, t: string, size: number, c = '#1c1a17') => `<text x="${x}" y="${y}" font-family="Helvetica" font-size="${size}" font-weight="bold" fill="${c}" stroke="#fffdf6" stroke-width="4" paint-order="stroke">${t.replace(/&/g, '&amp;')}</text>`;
for (const m of s.marks ?? []) parts.push(`<circle cx="${X(m.at[0])}" cy="${Z(m.at[1])}" r="6" fill="${m.color ?? '#b3261e'}" stroke="#fffdf6" stroke-width="2"/>`, label((m.at[0] - x0) * k + 9, (m.at[1] - z0) * k + 5, m.text, 15));
parts.push(label(14, 30, s.title, 22), label((x1 - x0) * k - 60, 28, 'N ↑', 18), `<line x1="16" y1="${(z1 - z0) * k - 16}" x2="${16 + 20 * k}" y2="${(z1 - z0) * k - 16}" stroke="#1c1a17" stroke-width="4"/>`, label(20, (z1 - z0) * k - 24, '20 m', 14));
const svg = out.replace(/png$/, 'svg'), W = Math.round((x1 - x0) * k), H = Math.round((z1 - z0) * k);
writeFileSync(svg, `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${parts.join('')}</svg>`);
const html = svg.replace(/svg$/, 'html');
writeFileSync(html, `<meta charset="utf-8"><body style="margin:0">${readFileSync(svg, 'utf8')}</body>`);
const { chromium } = await import('playwright'), b = await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] }), page = await b.newPage({ viewport: { width: W, height: H } });
await page.goto('file://' + html); await page.screenshot({ path: out }); await b.close();
execFileSync('rm', [svg, html]);
console.log(out, W + 'x' + H);
