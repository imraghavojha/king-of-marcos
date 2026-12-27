// A case drawn without the graphics chip: the real meshes of the soldiers and horses on their finished bones, the players as limbs, walls and cars as the boxes the rules know. Plain colours, one lamp.
// What a weapon has inside of something is red. For judging a shape, not for judging a picture. Used by play.ts --draw.
import { writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';
import type { Body } from '../../../src/client/characters/players/index.ts';
import { PartFlag } from '../../../src/client/characters/army/outfit.ts';
import type { Man } from '../../../src/client/characters/army/march.ts';
import type { ArmyData } from '../../../src/client/characters/army/data.ts';
import { B } from '../../../src/client/characters/players/data.ts';
import type { Solid } from './solid.ts';
import type { Troop } from './troop.ts';
import { Crew } from './crew.ts';

type V = ArrayLike<number>; type C = [number, number, number];
/** step, who (p0, s12), degrees round him with 0 before his face, metres away, metres above his feet to look at */
export interface Shot { tick: number; who: string; round: number; away: number; look: number }
/** Where a sole or a hoof touched the ground in one step of the game. */ export interface Print { who: string; side: string; t: number; at: V }
export const shots = (text: string): Shot[] => text.split(' ').filter(Boolean).map((t) => { const [tick, who, round = '90', away = '3', look = '1.1'] = t.split(':'); return { tick: +tick, who, round: +round, away: +away, look: +look }; });
const W = 960, H = 640;

class Canvas {
  readonly rgb = new Uint8Array(W * H * 3).fill(200); readonly deep = new Float32Array(W * H).fill(1e9); /** Depth of the nearest wall or car alone. */ readonly solid = new Float32Array(W * H).fill(1e9);
  private readonly f: C; private readonly r: C; private readonly u: C; readonly eye: V; /** Nothing nearer to the lens than this is drawn: it would hide the one it is about. */ private readonly near: number;
  constructor(eye: V, at: V, near: number) { this.eye = eye; this.near = near; const n = (v: number[]): C => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }; this.f = n([at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]]); this.r = n([-this.f[2], 0, this.f[0]]); const { f, r } = this; this.u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]]; }
  private ahead(p: V): number { return (p[0] - this.eye[0]) * this.f[0] + (p[1] - this.eye[1]) * this.f[1] + (p[2] - this.eye[2]) * this.f[2]; }
  private to(p: V): C { const x = p[0] - this.eye[0], y = p[1] - this.eye[1], z = p[2] - this.eye[2], d = x * this.f[0] + y * this.f[1] + z * this.f[2], k = 860 / Math.max(d, 1e-3); return [W / 2 + (x * this.r[0] + y * this.r[1] + z * this.r[2]) * k, H / 2 - (x * this.u[0] + y * this.u[1] + z * this.u[2]) * k, d]; }
  /** `way`: 0 as it is, 1 a wall or car, 2 something held: where a wall hides it, it shows red through it. */
  face(a: V, b: V, c: V, color: C, way = 0) {
    const all = [a, b, c], d = all.map((p) => this.ahead(p) - this.near); if (d.every((v) => v < 0)) return; if (d.every((v) => v >= 0)) return this.fill(a, b, c, color, way);
    const cut: V[] = []; for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; if (d[i] >= 0) cut.push(all[i]); if (d[i] < 0 !== d[j] < 0) { const t = d[i] / (d[i] - d[j]); cut.push([0, 1, 2].map((n) => all[i][n] + (all[j][n] - all[i][n]) * t)); } } for (let i = 2; i < cut.length; i++) this.fill(cut[0], cut[i - 1], cut[i], color, way);
  }
  private fill(a: V, b: V, c: V, color: C, way: number) {
    const A = this.to(a), B = this.to(b), D = this.to(c); const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1, k = 0.45 + 0.35 * Math.abs((nx * 0.4 + ny * 0.8 + nz * 0.45) / l) + 0.2 * Math.abs((nx * this.f[0] + ny * this.f[1] + nz * this.f[2]) / l);
    const area = (B[0] - A[0]) * (D[1] - A[1]) - (B[1] - A[1]) * (D[0] - A[0]); if (Math.abs(area) < 1e-6) return; const x0 = Math.max(0, Math.floor(Math.min(A[0], B[0], D[0]))), x1 = Math.min(W - 1, Math.ceil(Math.max(A[0], B[0], D[0]))), y0 = Math.max(0, Math.floor(Math.min(A[1], B[1], D[1]))), y1 = Math.min(H - 1, Math.ceil(Math.max(A[1], B[1], D[1])));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const w1 = ((x + 0.5 - A[0]) * (D[1] - A[1]) - (y + 0.5 - A[1]) * (D[0] - A[0])) / area, w2 = ((B[0] - A[0]) * (y + 0.5 - A[1]) - (B[1] - A[1]) * (x + 0.5 - A[0])) / area; if (w1 < 0 || w2 < 0 || w1 + w2 > 1) continue; const d = 1 / ((1 - w1 - w2) / A[2] + w1 / B[2] + w2 / D[2]), o = y * W + x;
      if (way === 1 && d < this.solid[o]) this.solid[o] = d; if (d < this.deep[o]) { this.deep[o] = d; for (let i = 0; i < 3; i++) this.rgb[o * 3 + i] = Math.min(255, color[i] * k); } else if (way === 2 && this.deep[o] >= this.solid[o] - 1e-4) { this.rgb[o * 3] = this.rgb[o * 3] * 0.35 + 150; this.rgb[o * 3 + 1] *= 0.45; this.rgb[o * 3 + 2] *= 0.45; }
    }
  }
  box(s: Solid, color: C) { const at = (i: number, j: number, k: number) => [0, 1, 2].map((n) => s.c[n] + s.r[n] * s.h[0] * i + s.r[3 + n] * s.h[1] * j + s.r[6 + n] * s.h[2] * k); for (const q of [-1, 1]) for (const f of [(a: number, b: number) => at(q, a, b), (a: number, b: number) => at(a, q, b), (a: number, b: number) => at(a, b, q)]) { this.face(f(-1, -1), f(1, -1), f(1, 1), color, 1); this.face(f(-1, -1), f(1, 1), f(-1, 1), color, 1); } }
  limb(a: V, b: V, r: number, color: C, way = 0) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, p = Math.abs(d[1] / l) > 0.9 ? [1, 0, 0] : [0, 1, 0], x = [d[1] * p[2] - d[2] * p[1], d[2] * p[0] - d[0] * p[2], d[0] * p[1] - d[1] * p[0]], m = Math.hypot(...x), y = [(d[1] * x[2] - d[2] * x[1]) / l, (d[2] * x[0] - d[0] * x[2]) / l, (d[0] * x[1] - d[1] * x[0]) / l], at = (e: V, i: number) => { const c = Math.cos(i * Math.PI / 4) * r / m, s = Math.sin(i * Math.PI / 4) * r / m; return [0, 1, 2].map((n) => e[n] + x[n] * c + y[n] * s); }; for (let i = 0; i < 8; i++) { this.face(at(a, i), at(b, i), at(b, i + 1), color, way); this.face(at(a, i), at(b, i + 1), at(a, i + 1), color, way); this.face(a, at(a, i), at(a, i + 1), color, way); this.face(b, at(b, i), at(b, i + 1), color, way); } }
  save(file: string) { const raw = Buffer.alloc((W * 3 + 1) * H); for (let y = 0; y < H; y++) raw.set(this.rgb.subarray(y * W * 3, (y + 1) * W * 3), y * (W * 3 + 1) + 1); const chunk = (t: string, d: Buffer) => { const b = Buffer.concat([Buffer.from(t), d]), o = Buffer.alloc(b.length + 8); o.writeUInt32BE(d.length); b.copy(o, 4); o.writeUInt32BE(crc32(b), b.length + 4); return o; }, head = Buffer.alloc(13); head.writeUInt32BE(W); head.writeUInt32BE(H, 4); head[8] = 8; head[9] = 2; writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])); }
}

const tint = (name: string): C => { let h = 7; for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0; if (/^(held|weapon)/.test(name)) return [226, 160, 40]; if (/shield/.test(name)) return [70, 120, 190]; if (/horse_body/.test(name)) return [120, 82, 52]; if (/horse/.test(name)) return [150, 60, 60]; if (/cloak|cape/.test(name)) return [130, 60, 120]; if (/head|hand|skin|body/.test(name)) return [214, 168, 136]; return [96 + (h % 70), 96 + ((h >> 8) % 60), 90 + ((h >> 16) % 60)]; };
function mesh(k: Canvas, data: ArmyData, troop: Troop, slot: number, parts: { id: number; name: string }[], held: number[], dress: ArrayLike<number>) {
  const all = new Uint16Array(data.indices.buffer, data.indices.byteOffset, data.indices.length * 2), { vertices: w, range } = data, bones = troop.bones, f = (n: number) => ((n / 65535) * 2 - 1) * range;
  parts.forEach((q, i) => {
    if (dress[i] & PartFlag.hidden) return;
    const p = data.parts[q.id], [offset, count] = p.lods[0], made = new Map<number, number[]>(), color = held.includes(i) ? ([226, 160, 40] as C) : tint(p.name);
    const at = (v: number) => { let r = made.get(v); if (r) return r; const o = (p.vertexBase + v) * 6, x = f(w[o] & 65535), y = f(w[o] >>> 16), z = f(w[o + 1] & 65535); r = [0, 0, 0]; let sum = 0; for (let j = 0; j < 4; j++) { const s = (w[o + 4] >>> (j * 8)) & 255; if (!s) continue; sum += s; const b = (slot * 40 + ((w[o + 3] >>> (j * 8)) & 255)) * 3; for (let n = 0; n < 3; n++) { const m = bones[b + n]; r[n] += (m[0] * x + m[1] * y + m[2] * z + m[3]) * s; } } for (let n = 0; n < 3; n++) r[n] /= sum || 1; made.set(v, r); return r; };
    for (let j = offset; j < offset + count; j += 3) k.face(at(all[j]), at(all[j + 1]), at(all[j + 2]), color, held.includes(i) ? 2 : 0);
  });
}
/** Everything within five metres of the one it is about. */
export function draw(file: string, shot: Shot, troop: Troop, men: Man[], bodies: Body[], near: (x: number, y: number, z: number, reach: number) => Solid[], ground: (x: number, z: number, y: number) => number, prints: Print[] = []) {
  const s = shot.who[0] === 's' ? men.find((m) => m.id === +shot.who.slice(1)) : undefined, b = shot.who[0] === 'p' ? bodies.find((q) => q.id === +shot.who.slice(1)) : undefined, at: V | undefined = s?.position ?? b?.shown.state.position; if (!at) return console.log(`${shot.who} is not there at step ${shot.tick}`);
  const yaw = (s?.yaw ?? b!.shown.state.yaw) + (shot.round * Math.PI) / 180, k = new Canvas([at[0] - Math.sin(yaw) * shot.away, at[1] + shot.look + 0.35 + shot.away * 0.05, at[2] - Math.cos(yaw) * shot.away], [at[0], at[1] + shot.look, at[2]], Math.max(0.1, shot.away - 1));
  for (let x = -5; x < 5; x += 0.5) for (let z = -5; z < 5; z += 0.5) { const p = (i: number, j: number) => { const X = Math.floor(at[0] * 2) / 2 + i, Z = Math.floor(at[2] * 2) / 2 + j; return [X, ground(X, Z, at[1] + 0.5), Z]; }, c = (Math.round((Math.floor(at[0] * 2) / 2 + x) * 2) + Math.round((Math.floor(at[2] * 2) / 2 + z) * 2)) & 1 ? 150 : 166, q = [p(x, z), p(x + 0.5, z), p(x + 0.5, z + 0.5), p(x, z + 0.5)]; if (Math.max(...q.map((v) => v[1])) - Math.min(...q.map((v) => v[1])) > 0.6) continue; k.face(q[0], q[1], q[2], [c, c, c]); k.face(q[0], q[2], q[3], [c, c, c]); }
  // What stands between the lens and him would hide everything.
  for (const o of near(at[0], at[1], at[2], 4)) { const d = Math.hypot(k.eye[0] - o.c[0], k.eye[2] - o.c[2]); if (d < Math.hypot(o.h[0], o.h[2]) && /floor|roof|ceiling/.test(o.what) && o.c[1] > at[1] + 1.8) continue; k.box(o, o.kind === 'car' ? [110, 140, 150] : o.kind === 'piece' ? [170, 150, 120] : [186, 176, 160]); }
  const close = (p: V) => Math.hypot(p[0] - at[0], p[2] - at[2]) < 5; for (const m of men) if (m.slot >= 0 && close(m.position)) { if (m.beast?.riding && m.beast.slot >= 0) mesh(k, troop.data, troop, m.beast.slot, m.beast.outfit.parts, [], m.beast.outfit.dress); mesh(k, troop.data, troop, m.slot, m.outfit.parts, [m.outfit.heldAt, m.outfit.shieldAt], m.outfit.dress); }
  const line: [number, number, number][] = [[B.pelvis, B.chest, 0.13], [B.chest, B.neck, 0.12], [B.neck, B.head, 0.07], [B.thighL, B.calfL, 0.075], [B.calfL, B.footL, 0.055], [B.footL, B.toeL, 0.045], [B.thighR, B.calfR, 0.075], [B.calfR, B.footR, 0.055], [B.footR, B.toeR, 0.045], [B.upperarmL, B.forearmL, 0.05], [B.forearmL, B.handL, 0.04], [B.upperarmR, B.forearmR, 0.05], [B.forearmR, B.handR, 0.04]];
  for (const q of bodies) if (close(q.shown.state.position)) { for (const [a, c, r] of line) k.limb(Crew.at(q, a), Crew.at(q, c), r, [70, 110, 90]); const head = Crew.at(q, B.head); k.limb(head, [head[0], head[1] + 0.2, head[2]], 0.09, [214, 168, 136]); k.limb(Crew.at(q, B.chest), Crew.at(q, B.pack), 0.12, [80, 80, 120]); const gun = Crew.gun(q); if (gun) k.limb(gun.butt, gun.muzzle, 0.025, [226, 160, 40], 2); }
  // Every step of the last eight tenths of a second in which a foot was down leaves a mark: a foot that stands leaves one, a foot that slides a line of them.
  const sides = [...new Set(prints.map((q) => q.side))]; for (const q of prints) k.limb([q.at[0], q.at[1] + 0.004, q.at[2]], [q.at[0], q.at[1] + 0.02, q.at[2]], 0.035, ([[220, 30, 30], [30, 60, 220], [240, 150, 0], [0, 150, 90]] as C[])[sides.sort().indexOf(q.side) % 4]);
  k.save(file); console.log(file);
}
