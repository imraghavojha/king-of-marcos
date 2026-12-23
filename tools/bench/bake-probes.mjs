// Bakes indirect light for a room or a street. See "Indirect light" in src/client/render/README.md.
// node tools/bench/bake-probes.mjs --mesh room.json --out assets/built/probes/room.bin [--spacing 1.5] [--day 363 --hour 14 --weather clear]
// room.json: { "positions": [x, y, z, ...], "index": [...], "albedo": [r, g, b, ...] per triangle, "glow": [...], "bounds": { "min": [...], "max": [...] }, "lights": [...] }
// Large areas: run it through tools/heavy.sh.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { arguments_ } from './page.mjs';
import { bakeProbes, conditions } from '../../src/client/render/bake.ts';

const args = arguments_();
if (!args.mesh || !args.out) { console.error('Needs --mesh and --out'); process.exit(2); }
const mesh = JSON.parse(await readFile(args.mesh, 'utf8')), { positions, index } = mesh;
const triangles = index ? new Float32Array(index.length * 3) : new Float32Array(positions);
index?.forEach((vertex, i) => { for (let k = 0; k < 3; k++) triangles[i * 3 + k] = positions[vertex * 3 + k]; });
const bounds = mesh.bounds ?? { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
if (!mesh.bounds) triangles.forEach((v, i) => { bounds.min[i % 3] = Math.min(bounds.min[i % 3], v); bounds.max[i % 3] = Math.max(bounds.max[i % 3], v); });
const light = conditions(Number(args.day ?? 363), Number(args.hour ?? 12), args.weather ?? 'clear'), started = Date.now();
const list = (value) => (value?.length > 3 ? new Float32Array(value) : value);
const bytes = await bakeProbes({ triangles, albedo: list(mesh.albedo), glow: mesh.glow && new Float32Array(mesh.glow), bounds, lights: mesh.lights, spacing: Number(args.spacing ?? 1.5), rays: Number(args.rays ?? 192), ...light });
await mkdir(dirname(args.out), { recursive: true });
await writeFile(args.out, new Uint8Array(bytes));
console.log(`${args.out}: ${(bytes.byteLength / 1024).toFixed(0)} KB in ${((Date.now() - started) / 1000).toFixed(1)} s`);
