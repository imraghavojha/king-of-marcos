// Quick pictures of this model without a graphics chip: a z-buffer, one sun with a shadow map, sky light, the lamps.
// It shows shapes, colours and holes. It says nothing about how the game looks: ask for real pictures for that.
//   node --experimental-strip-types tools/city/heroes/sima-hall/look.ts <out folder> [ids ...]     cameras in looks.json, in the model's axes
//   HERO=west-thornton takes another hero, with the looks.json and lights.json in its folder
//   FAR=1 draws the model for more than 300 metres instead
//   --plan z cuts everything above that height and looks straight down
//   --people people.json puts figures at the places in the file and says how much of each one every camera sees
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { cutGround, loadCityTile } from '../../../../src/shared/city-load.ts';
import { GROUND_PATH, loadHeight } from '../../../../src/shared/height.ts';
import { isFlat, type Panel } from '../../../../src/shared/city.ts';
import { buildHero } from '../../buildings/hero.ts';

type V = [number, number, number];
const root = new URL('../../../../', import.meta.url), args = process.argv.slice(2), folder = args.shift()!, slug = process.env.HERO ?? 'sima-hall', here = new URL(`../${slug}/`, import.meta.url);
const W = Number(process.env.W ?? 1200), H = Number(process.env.H ?? 750), hide = new Set((process.env.HIDE ?? '').split(','));
const { info, building, meshes, cuts, sets } = await buildHero(slug, 0);
const [ox, oy, oz] = info.origin, c = Math.cos(info.yaw), s = Math.sin(info.yaw);
const local = (x: number, y: number, z: number): V => { const a = x - ox, b = z - oz; return [a * c - b * s, -(a * s + b * c), y - oy]; };
const buffer = (p: URL) => { const b = readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };

// Triangles in the model's axes: nine numbers each, a colour, a glow.
let pos = new Float32Array(9 * 600000), col = new Float32Array(4 * 600000), n = 0;
const tri = (a: V, b: V, d: V, r: number, g: number, bl: number, glow = 0) => {
  if ((n + 1) * 9 > pos.length) { const p = new Float32Array(pos.length * 2); p.set(pos); pos = p; const q = new Float32Array(col.length * 2); q.set(col); col = q; }
  pos.set([...a, ...b, ...d], n * 9); col.set([r, g, bl, glow], n * 4); n++;
};
const off = new Uint8Array(building.panels.length);
for (const name of hide) for (const [from, count] of sets[name] ?? []) off.fill(1, from, from + count);
if (process.env.FAR) {
  const m = meshes.far;
  for (let i = 0; i < m.index.length; i += 3) {
    const at = (k: number): V => { const v = m.index[i + k] * 3, a = m.position[v], b = m.position[v + 2]; return [a * c - b * s, -(a * s + b * c), m.position[v + 1]]; }, v = m.index[i] * 4, t = [m.tint[v], m.tint[v + 1], m.tint[v + 2]].map((q) => (q / 255) ** 2);
    tri(at(0), at(1), at(2), t[0], t[1], t[2], m.info[v + 2] / 255);
  }
} else for (const key of ['near', 'glass', 'inside'] as const) {
  if (hide.has(key)) continue;
  const m = meshes[key], at = (i: number): V => { const v = m.index[i] * 3, a = m.position[v], b = m.position[v + 2]; return [a * c - b * s, -(a * s + b * c), m.position[v + 1]]; };
  for (let p = 0; p < building.panels.length; p++) if (!off[p]) for (let i = m.ranges[p * 2], e = i + m.ranges[p * 2 + 1]; i < e; i += 3) {
    const v = m.index[i] * 4, t = [m.tint[v], m.tint[v + 1], m.tint[v + 2]].map((q) => (q / 255) ** 2);
    tri(at(i), at(i + 1), at(i + 2), t[0], t[1], t[2], m.info[v + 2] / 255);
  }
}
if (!hide.has('town')) {
  // The ground with the cuts, and the neighbours as plain boxes.
  const land = loadHeight(buffer(new URL(`assets/built/${GROUND_PATH}`, root))); cutGround(land as never, cuts);
  const g = land.fine, r = Number(process.env.REACH ?? 170), i0 = Math.ceil((ox - r - g.x) / g.step), j0 = Math.ceil((oz - r - g.z) / g.step), k = Math.floor((2 * r) / g.step);
  const node = (i: number, j: number): V => { const x = g.x + i * g.step, z = g.z + j * g.step; return local(x, g.values[i + j * g.width] / 100, z); };
  for (let j = j0; j < j0 + k; j++) for (let i = i0; i < i0 + k; i++) {
    const what = land.materialAt(g.x + (i + 0.5) * g.step, g.z + (j + 0.5) * g.step), t = what === 8 ? [0.09, 0.09, 0.1] : what === 9 ? [0.4, 0.38, 0.34] : [0.17, 0.2, 0.09], a = node(i, j), b = node(i + 1, j), d = node(i, j + 1), e = node(i + 1, j + 1);
    tri(a, d, b, t[0], t[1], t[2]); tri(b, d, e, t[0], t[1], t[2]);
  }
  const index = JSON.parse(readFileSync(new URL('assets/built/city/buildings/index.json', root), 'utf8')), near = index.buildings.map((b: { source: string; tile: string; panels: number; min: V; max: V }, id: number) => ({ ...b, id })).filter((b: { source: string; panels: number; min: V; max: V }) => b.panels && !info.replaces.includes(b.source) && b.min[0] < ox + r && b.max[0] > ox - r && b.min[2] < oz + r && b.max[2] > oz - r), ids = new Set(near.map((b: { id: number }) => b.id));
  const box = (p: Panel) => {
    const [a, b, d] = p.half, cy = Math.cos(p.yaw), sy = Math.sin(p.yaw), cp = Math.cos(p.pitch), sp = Math.sin(p.pitch), at = (x: number, y: number, z: number): V => { const v = y * sp + z * cp; return local(p.center[0] + x * cy + v * sy, p.center[1] + y * cp - z * sp, p.center[2] - x * sy + v * cy); };
    const t = p.kind === 'window' ? [0.08, 0.1, 0.12] : isFlat(p.kind) ? [0.25, 0.2, 0.17] : [0.45, 0.38, 0.29];
    for (const [q, u, v] of [[[0, 0, -d], [a, 0, 0], [0, b, 0]], [[0, 0, d], [a, 0, 0], [0, b, 0]], [[-a, 0, 0], [0, 0, d], [0, b, 0]], [[a, 0, 0], [0, 0, d], [0, b, 0]], [[0, b, 0], [a, 0, 0], [0, 0, d]]] as V[][]) {
      const f = (i: number, j: number) => at(q[0] + u[0] * i + v[0] * j, q[1] + u[1] * i + v[1] * j, q[2] + u[2] * i + v[2] * j);
      tri(f(-1, -1), f(1, -1), f(1, 1), t[0], t[1], t[2], -1); tri(f(-1, -1), f(1, 1), f(-1, 1), t[0], t[1], t[2], -1);
    }
  };
  for (const tile of new Set(near.map((b: { tile: string }) => b.tile))) for (const b of loadCityTile(buffer(new URL(`assets/built/city/buildings/tiles/${tile}.bin`, root))).buildings) if (ids.has(b.id)) b.panels.forEach(box);
}

// Figures of a person's size, to see whether people on the open floors can be seen from outside.
const crowd = args.indexOf('--people'), people: { name: string; from: number }[] = [];
if (crowd >= 0) {
  for (const [name, at] of Object.entries(JSON.parse(readFileSync(args[crowd + 1], 'utf8')) as Record<string, V>)) {
    people.push({ name, from: n });
    for (const [w, d, lo, hi] of [[0.24, 0.14, 0, 1.45], [0.11, 0.11, 1.45, 1.75]]) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const q = (e: number, z: number): V => [at[0] + (i ? i * w : e * w), at[1] + (i ? e * d : j * d), at[2] + z];
      tri(q(-1, lo), q(1, lo), q(1, hi), 0.75, 0.05, 0.35, 0.25); tri(q(-1, lo), q(1, hi), q(-1, hi), 0.75, 0.05, 0.35, 0.25);
      tri(q(1, lo), q(-1, lo), q(1, hi), 0.75, 0.05, 0.35, 0.25); tri(q(1, hi), q(-1, lo), q(-1, hi), 0.75, 0.05, 0.35, 0.25);
    }
  }
  args.splice(crowd, 2);
}
const each = n - (people[0]?.from ?? n);

// A picture from any camera. `ortho` is the half width in metres for plans and the shadow map.
interface Cam { from: V; to: V; fov?: number; ortho?: number; top?: number }
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a: V): V => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
function raster(cam: Cam, w: number, h: number, first = 0) {
  const fwd = unit(sub(cam.to, cam.from)), right = unit(cross(fwd, Math.abs(fwd[2]) > 0.99 ? [0, 1, 0] : [0, 0, 1])), up = cross(right, fwd), k = cam.ortho ? w / 2 / cam.ortho : h / 2 / Math.tan(((cam.fov ?? 55) * Math.PI) / 360);
  const depth = new Float32Array(w * h).fill(Infinity), who = new Int32Array(w * h).fill(-1), P = new Float64Array(12), Q = new Float64Array(15), near = 0.08;
  for (let t = first; t < n; t++) {
    let m = 0;
    if (cam.top !== undefined && Math.max(pos[t * 9 + 2], pos[t * 9 + 5], pos[t * 9 + 8]) > cam.top) continue;
    for (let i = 0; i < 3; i++) { const a = pos[t * 9 + i * 3] - cam.from[0], b = pos[t * 9 + i * 3 + 1] - cam.from[1], d = pos[t * 9 + i * 3 + 2] - cam.from[2]; P[i * 3] = a * right[0] + b * right[1] + d * right[2]; P[i * 3 + 1] = a * up[0] + b * up[1] + d * up[2]; P[i * 3 + 2] = a * fwd[0] + b * fwd[1] + d * fwd[2]; }
    // Faces that look away are not drawn, exactly as in the game.
    const nx = (P[4] - P[1]) * (P[8] - P[2]) - (P[5] - P[2]) * (P[7] - P[1]), ny = (P[5] - P[2]) * (P[6] - P[0]) - (P[3] - P[0]) * (P[8] - P[2]), nz = (P[3] - P[0]) * (P[7] - P[1]) - (P[4] - P[1]) * (P[6] - P[0]);
    const facing = cam.ortho ? nz : nx * P[0] + ny * P[1] + nz * P[2];
    if (facing <= 0 && !cam.ortho && col[t * 4 + 3] >= 0) continue;
    if (cam.ortho && cam.top !== undefined && facing <= 0) continue;
    for (let i = 0; i < 3; i++) { const j = (i + 1) % 3, a = P[i * 3 + 2], b = P[j * 3 + 2]; if (a > near) { Q[m * 3] = P[i * 3]; Q[m * 3 + 1] = P[i * 3 + 1]; Q[m * 3 + 2] = a; m++; } if (a > near !== b > near) { const f = (near - a) / (b - a); Q[m * 3] = P[i * 3] + (P[j * 3] - P[i * 3]) * f; Q[m * 3 + 1] = P[i * 3 + 1] + (P[j * 3 + 1] - P[i * 3 + 1]) * f; Q[m * 3 + 2] = near; m++; } }
    if (m < 3) continue;
    for (let i = 0; i < m; i++) { const z = Q[i * 3 + 2], q = cam.ortho ? k : k / z; Q[i * 3] = w / 2 + Q[i * 3] * q; Q[i * 3 + 1] = h / 2 - Q[i * 3 + 1] * q; Q[i * 3 + 2] = cam.ortho ? z : 1 / z; }
    for (let f = 2; f < m; f++) {
      const ax = Q[0], ay = Q[1], az = Q[2], bx = Q[f * 3 - 3], by = Q[f * 3 - 2], bz = Q[f * 3 - 1], dx = Q[f * 3], dy = Q[f * 3 + 1], dz = Q[f * 3 + 2], area = (bx - ax) * (dy - ay) - (by - ay) * (dx - ax);
      if (Math.abs(area) < 1e-9) continue;
      const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, dx) - 0.5)), x1 = Math.min(w - 1, Math.floor(Math.max(ax, bx, dx) - 0.5)), y0 = Math.max(0, Math.ceil(Math.min(ay, by, dy) - 0.5)), y1 = Math.min(h - 1, Math.floor(Math.max(ay, by, dy) - 0.5));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + 0.5, py = y + 0.5, u = ((bx - ax) * (py - ay) - (by - ay) * (px - ax)) / area, v = ((px - ax) * (dy - ay) - (py - ay) * (dx - ax)) / area;
        if (u < 0 || v < 0 || u + v > 1) continue;
        const zz = az + (bz - az) * v + (dz - az) * u, z = cam.ortho ? zz : 1 / zz, o = x + y * w;
        if (z < depth[o]) { depth[o] = z; who[o] = t; }
      }
    }
  }
  return { depth, who, fwd, right, up, k };
}
const sun = unit((process.env.SUN ?? '0.45,0.55,0.6').split(',').map(Number) as V), S = 3000, reach = 75, eye: V = [sun[0] * 200, sun[1] * 200, sun[2] * 200 + 8];
const plan = args.indexOf('--plan'), cams: Record<string, Cam> = {};
if (plan >= 0) { const z = Number(args[plan + 1]), at = (process.env.AT ?? '2,0,40').split(',').map(Number); cams[`plan${z}`] = { from: [at[0], at[1], 90], to: [at[0], at[1], 0], ortho: at[2], top: z }; }
else { const all = JSON.parse(readFileSync(new URL('looks.json', here), 'utf8')) as Record<string, [V, V, number?]>; for (const id of args.length ? args : Object.keys(all)) { const q = all[id]; if (!q) throw new Error(`no camera ${id}`); cams[id] = { from: q[0], to: q[1], fov: q[2] }; } }
const shade = plan >= 0 ? null : raster({ from: eye, to: [0, 0, 8], ortho: reach }, S, S);
const lamps = !hide.has('lamps') && existsSync(new URL('lights.json', here)) ? (JSON.parse(readFileSync(new URL('lights.json', here), 'utf8')).lights as { position: V; color: string; candela: number; radius: number }[]).map((l) => ({ at: local(...l.position), rgb: [1, 3, 5].map((i) => (parseInt(l.color.slice(i, i + 2), 16) / 255) ** 2.2), power: l.candela, r: l.radius })) : [];
const png = (w: number, h: number, rgb: Uint8Array) => {
  const table = Array.from({ length: 256 }, (_, i) => { let v = i; for (let k = 0; k < 8; k++) v = v & 1 ? 0xedb88320 ^ (v >>> 1) : v >>> 1; return v >>> 0; }), crc = (b: Buffer) => { let v = 0xffffffff; for (const x of b) v = table[(v ^ x) & 255] ^ (v >>> 8); return (v ^ 0xffffffff) >>> 0; };
  const chunk = (type: string, d: Buffer) => { const a = Buffer.alloc(4), e = Buffer.alloc(4), q = Buffer.concat([Buffer.from(type), d]); a.writeUInt32BE(d.length); e.writeUInt32BE(crc(q)); return Buffer.concat([a, q, e]); }, head = Buffer.alloc(13); head.writeUInt32BE(w); head.writeUInt32BE(h, 4); head.set([8, 2, 0, 0, 0], 8);
  const raw = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y++) raw.set(rgb.subarray(y * w * 3, (y + 1) * w * 3), y * (w * 3 + 1) + 1);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
};
mkdirSync(folder, { recursive: true });
for (const [id, cam] of Object.entries(cams)) {
  const w = W * 2, h = H * 2, { depth, who, fwd, right, up, k } = raster(cam, w, h), light = new Float32Array(w * h * 3), dark = Number(process.env.SKY ?? 0.42);
  if (people.length) {  // alone against the sky, then in the building
    const size = each / people.length, count = (ids: Int32Array) => { const c = new Array(people.length).fill(0); for (const t of ids) if (t >= people[0].from) c[Math.floor((t - people[0].from) / size)]++; return c; };
    const seen = count(who), alone = people.map((_, i) => { const end = n; n = people[i].from + size; const c = count(raster(cam, w, h, people[i].from).who)[i]; n = end; return c; });
    console.log(`${id}: ${people.map((p, i) => `${p.name} ${alone[i] ? Math.round((100 * seen[i]) / alone[i]) : 0}%`).join('  ')}`);
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const o = x + y * w, t = who[o]; let r = 0.5, g = 0.58, b = 0.68;
    if (t >= 0) {
      const z = depth[o], u = (x + 0.5 - w / 2) / k, v = (h / 2 - y - 0.5) / k, e = cam.ortho ? 1 : z, p = [0, 1, 2].map((i) => cam.from[i] + right[i] * u * e + up[i] * v * e + fwd[i] * z) as V, a = pos.subarray(t * 9, t * 9 + 9);
      let m = unit(cross([a[3] - a[0], a[4] - a[1], a[5] - a[2]], [a[6] - a[0], a[7] - a[1], a[8] - a[2]])); if (dot(m, fwd) > 0) m = [-m[0], -m[1], -m[2]];
      let lit = Math.max(0, dot(m, sun));
      if (shade && lit > 0) { const q = sub([p[0] + m[0] * 0.08, p[1] + m[1] * 0.08, p[2] + m[2] * 0.08], eye), i = Math.floor(S / 2 + dot(q, shade.right) * shade.k), j = Math.floor(S / 2 - dot(q, shade.up) * shade.k); if (i >= 0 && j >= 0 && i < S && j < S && shade.depth[i + j * S] < dot(q, shade.fwd) - 0.12) lit = 0; }
      // Sky light: how open the pixel is, from a few depths near it.
      let open = 1; for (const [i, j] of [[14, 3], [-3, 14], [-14, -3], [3, -14], [34, 20], [-20, 34], [-34, -20], [20, -34]]) { const q = x + i + (y + j) * w; if (x + i >= 0 && x + i < w && y + j >= 0 && y + j < h) { const gap = z - depth[q]; if (gap > 0.15 && gap < 4) open -= 0.07; } }
      const sky = (dark * (0.62 + 0.38 * m[2]) + 0.06) * open, glow = Math.max(0, col[t * 4 + 3]) * 3; let R = lit * 1.15 + sky + glow, G = lit * 1.05 + sky * 1.02 + glow, B = lit * 0.9 + sky * 1.1 + glow;
      for (const l of lamps) { const q = sub(l.at, p), d = Math.hypot(...q); if (d < l.r) { const f = (Math.max(0, dot(m, q) / d) * 0.8 + 0.2) * (1 - (d / l.r) ** 2) * Math.min(3, l.power / 900 / (d * d + 0.6)) * 2.2; R += f * l.rgb[0]; G += f * l.rgb[1]; B += f * l.rgb[2]; } }
      r = col[t * 4] * R; g = col[t * 4 + 1] * G; b = col[t * 4 + 2] * B;
    }
    light[o * 3] = r; light[o * 3 + 1] = g; light[o * 3 + 2] = b;
  }
  const out = new Uint8Array(W * H * 3), tone = (v: number) => Math.round(255 * Math.min(1, v * 1.25) ** (1 / 2.2));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let i = 0; i < 3; i++) out[(x + y * W) * 3 + i] = tone((light[(2 * x + 2 * y * w) * 3 + i] + light[(2 * x + 1 + 2 * y * w) * 3 + i] + light[(2 * x + (2 * y + 1) * w) * 3 + i] + light[(2 * x + 1 + (2 * y + 1) * w) * 3 + i]) / 4);
  writeFileSync(`${folder}/${id}.png`, png(W, H, out)); console.log(`${folder}/${id}.png`);
}
