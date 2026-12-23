import type { Panel } from '../../../shared/city.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { Frame, MeshSink, box, hex, layerOf, polygon, tube, type Look } from './mesh.ts';
import { seeded } from './wounds.ts';
import { FENCES, YARD, YARD_IDS, type YardId } from './yard-list.ts';

// Fences and the things people keep outside. Every one is a panel with a box around it, and stays inside that box.

const look = (layer: string, color: string, dirt = 0.4, glow = 0): Look => ({ layer: layerOf(layer), tint: hex(color), dirt, glow });
const steel = look('steel', '#9a9c98', 0.5), galv = look('steel', '#aeb1ad', 0.4), black = look('paint', '#262626', 0.3), rubber = look('paint', '#1f1f20', 0.6), white = look('paint', '#dcd9cf', 0.4);
const cedar = ['#8b7762', '#7a6752', '#978570', '#6d5c4a'].map((c) => look('planks', c, 0.55)), pine = look('lumber', '#a98a5e', 0.5), stone = look('fieldstone', '#cdbd9f', 0.5), soil = look('planks', '#4a3a2c', 0.8);
const PAINTS = ['#7a2f28', '#2d3e55', '#2f4a3c', '#c79a3c', '#a4552e', '#3a6a6a', '#8a8378', '#5a4a6a'], CLOTHS = ['#6b5a48', '#56656b', '#7a4a3c', '#6d6f5a', '#8a8378', '#3f4a5c'];
/** Marks a pane of wire for the glass shader, which cuts the mesh out of it. */
export const WIRE_LAYER = 254;
const wire: Look = { layer: WIRE_LAYER, tint: hex('#a3a6a2') };

export function drawFence(solid: MeshSink, glass: MeshSink, f: Frame, p: Panel, kindId: number, gate: boolean, odd: number, trim: Look, seed: number, far: boolean) {
  const [w, h] = p.half, r = seeded(seed), kind = FENCES[kindId];
  switch (kind) {
    case 'chainLink': {
      const n = far ? 5 : 8;
      tube(solid, f, [-w, -h, 0], [-w, h, 0], 0.028, galv, n, !far); if (gate) tube(solid, f, [w, -h, 0], [w, h, 0], 0.024, galv, n);
      tube(solid, f, [-w, h - 0.03, 0], [w, h - 0.03, 0], 0.019, galv, far ? 4 : 6, false);
      if (gate) tube(solid, f, [-w, -h + 0.08, 0], [w, -h + 0.08, 0], 0.018, galv, 6, false);
      polygon(glass, f, [[w, -h + 0.05, 0], [-w, -h + 0.05, 0], [-w, h - 0.03, 0], [w, h - 0.03, 0]], [0, 0, -1], wire, [[-w, 0], [w, 0], [w, 2 * h - 0.08], [-w, 2 * h - 0.08]]);
      polygon(glass, f, [[w, -h + 0.05, 0.004], [-w, -h + 0.05, 0.004], [-w, h - 0.03, 0.004], [w, h - 0.03, 0.004]], [0, 0, 1], wire, [[-w, 0], [w, 0], [w, 2 * h - 0.08], [-w, 2 * h - 0.08]]);
      break;
    }
    case 'picket': {
      const c: Look = { ...trim, dirt: 0.55 };
      if (far) { box(solid, f, [-w, -h + 0.12, -0.012], [w, h - 0.06, 0.012], c); break; }
      box(solid, f, [-w, -h, -0.045], [-w + 0.09, h, 0.045], c, { turn: true });
      for (const y of [-h + 0.22, h - 0.28]) box(solid, f, [-w, y, 0.012], [w, y + 0.08, 0.04], c, { skip: ['x0', 'x1'] });
      const n = Math.round((2 * w) / 0.135);
      for (let i = 0; i < n; i++) {
        if (r() < 0.035) continue;
        const x = -w + 0.05 + ((2 * w - 0.08) * i) / n, top = h - 0.07 - r() * 0.015;
        box(solid, f, [x, -h + 0.08, -0.012], [x + 0.075, top, 0.01], c, { skip: ['y0'], turn: true });
        for (const s of [-1, 1]) polygon(solid, f, [[x, top, s * 0.011], [x + 0.075, top, s * 0.011], [x + 0.0375, top + 0.055, s * 0.011]], [0, 0, s], c, [[0, 0], [0.07, 0], [0.04, 0.05]]);
      }
      break;
    }
    case 'cedar': {
      if (far) { box(solid, f, [-w, -h, -0.015], [w, h - 0.02, 0.015], cedar[(seed >> 3) & 3], { turn: true }); break; }
      box(solid, f, [-w, -h, 0.01], [-w + 0.09, h - 0.04, 0.1], cedar[1], { turn: true });
      for (const y of [-h + 0.3, 0, h - 0.36]) box(solid, f, [-w, y, 0.01], [w, y + 0.09, 0.05], cedar[1], { skip: ['x0', 'x1'] });
      const n = Math.round((2 * w) / 0.145), tone = seed & 3;
      for (let i = 0; i < n; i++) {
        if (r() < 0.02) continue;
        const x = -w + ((2 * w) * i) / n, top = h - r() * 0.03, lean = r() < 0.05 ? 0.03 : 0;
        box(solid, f, [x + 0.004, -h, -0.012 - lean], [x + (2 * w) / n - 0.004, top, 0.01 - lean], cedar[r() < 0.75 ? tone : (tone + 1 + Math.floor(r() * 3)) & 3], { skip: ['y0'], turn: true });
      }
      break;
    }
    case 'dryStone': {
      const c: Look = { ...stone, tint: hex(['#cdbd9f', '#c2b08c', '#d6c9ae', '#b9a988'][seed & 3]) };
      if (far) { box(solid, f, [-w, -h, -0.16], [w, h - 0.04, 0.16], c); break; }
      box(solid, f, [-w, -h, -0.14], [w, h - 0.12, 0.14], c, { skip: ['y0'] });
      for (let x = -w; x < w - 0.05;) { const l = Math.min(0.28 + r() * 0.4, w - x); box(solid, f, [x + 0.008, h - 0.13, -0.165 + r() * 0.02], [x + l - 0.008, h - 0.035 + r() * 0.05, 0.165 - r() * 0.02], c); x += l; }
      for (let i = 0; i < 5; i++) { const x = (r() * 2 - 1) * (w - 0.25), y = -h + 0.1 + r() * Math.max(2 * h - 0.4, 0.1); for (const s of [-1, 1]) box(solid, f, [x - 0.12 - r() * 0.1, y, s > 0 ? 0.13 : -0.165], [x + 0.12 + r() * 0.1, y + 0.12 + r() * 0.08, s > 0 ? 0.165 : -0.13], c); }
      break;
    }
    case 'iron': {
      const n = far ? 3 : Math.round((2 * w) / 0.13);
      for (const y of [-h + 0.12, h - 0.16]) box(solid, f, [-w, y, -0.014], [w, y + 0.03, 0.014], black, { skip: ['x0', 'x1'] });
      for (let i = 0; i <= n; i++) { const x = -w + ((2 * w) * i) / n, post = i === 0 || i === n, t = post ? 0.022 : 0.008; box(solid, f, [x - t, -h, -t], [x + t, h - (post || (i + odd) % 2 ? 0 : 0.05), t], black, { skip: ['y0'], turn: true }); }
      break;
    }
  }
}

type Draw = (o: { put: (a: Vec3, b: Vec3, l: Look, turn?: boolean) => void; bar: (a: Vec3, b: Vec3, radius: number, l: Look, sides?: number) => void; flat: (points: Vec3[], normal: Vec3, l: Look) => void; r: () => number; w: number; h: number; d: number; trim: Look; paint: Look; cloth: Look; glass: MeshSink; at: Frame }) => void;
const wheels = (bar: Parameters<Draw>[0]['bar'], xs: number[], z: number, radius: number, wide: number) => { for (const x of xs) for (const s of [-1, 1]) bar([x, radius, s * z], [x, radius, s * (z + wide)], radius, rubber, 10); };
const cart = (color: string): Draw => ({ put, bar, w, h, d }) => {
  const c = look('paint', color, 0.55);
  put([-w * 0.42, 0.12, -d * 0.36], [w * 0.42, h * 0.55, d * 0.3], c); put([-w * 0.46, h * 0.5, -d * 0.42], [w * 0.46, h * 0.92, d * 0.36], c); put([-w * 0.5, h * 0.92, -d * 0.48], [w * 0.5, h * 0.99, d * 0.4], c);
  bar([-w * 0.42, h * 0.9, d * 0.46], [w * 0.42, h * 0.9, d * 0.46], 0.018, c, 6); for (const s of [-1, 1]) bar([s * w * 0.34, 0.11, d * 0.36], [s * w * 0.46, 0.11, d * 0.36], 0.11, rubber, 12);
};
const seat = (put: Parameters<Draw>[0]['put'], x: number, c: Look) => { for (const a of [-0.27, 0.23]) { put([x + a, 0, -0.3], [x + a + 0.045, 0.52, -0.25], c); put([x + a, 0, 0.18], [x + a + 0.045, 0.34, 0.24], c); put([x + a - 0.03, 0.52, -0.34], [x + a + 0.08, 0.55, 0.3], c); } for (let i = 0; i < 4; i++) put([x - 0.24, 0.36 - i * 0.025, -0.28 + i * 0.14], [x + 0.24, 0.385 - i * 0.025, -0.16 + i * 0.14], c); for (let i = 0; i < 4; i++) put([x - 0.23 + i * 0.12, 0.3, 0.24 + 0.02 * i], [x - 0.13 + i * 0.12, 0.92, 0.27 + 0.02 * i], c); };

const DRAW: Record<YardId, Draw> = {
  bin: cart('#3f4a3a'), recycling: cart('#2c4f78'),
  dumpster({ put, bar, w, h, d, paint, r }) { const c = { ...look('corrugated', ['#3f5a44', '#4a4f52', '#6a4a34', '#2f4a66'][Math.floor(r() * 4)], 0.85) }; void paint; put([-w / 2 + 0.06, 0.14, -d / 2 + 0.08], [w / 2 - 0.06, h * 0.86, d / 2 - 0.04], c); put([-w / 2, h * 0.62, -d / 2 + 0.05], [w / 2, h * 0.72, d / 2], c); for (const s of [-1, 1]) { put([s * w * 0.25 - w * 0.24, h * 0.86, -d / 2 + 0.04], [s * w * 0.25 + w * 0.24, h * (s > 0 ? 0.9 : 0.95), d / 2], black); put([s * (w / 2 - 0.03) - 0.03, h * 0.35, -d / 2], [s * (w / 2 - 0.03) + 0.03, h * 0.55, d / 2 - 0.1], c); } for (const x of [-w * 0.4, w * 0.4]) for (const z of [-d * 0.35, d * 0.35]) bar([x - 0.03, 0.07, z], [x + 0.03, 0.07, z], 0.07, rubber, 8); },
  pallets({ put, w, h, d, r }) { const n = Math.round(h / 0.145); for (let k = 0; k < n; k++) { const x = (r() - 0.5) * 0.08, y = k * 0.145; for (const z of [-d * 0.44, 0, d * 0.44]) put([x - w * 0.46, y, z - 0.04], [x + w * 0.46, y + 0.1, z + 0.04], pine); for (let i = 0; i < 6; i++) put([x - w * 0.46 + (i * w * 0.92) / 6, y + 0.1, -d * 0.47], [x - w * 0.46 + (i * w * 0.92) / 6 + 0.1, y + 0.12, d * 0.47], cedar[(i + k) & 3], true); } },
  crates({ put, w, h, d, r }) { for (let i = 0; i < 5; i++) { const x = -w / 2 + 0.17 + (i % 3) * 0.29, y = i > 2 ? 0.29 : 0, c = look('paint', PAINTS[Math.floor(r() * 4)], 0.6); put([x - 0.15, y, -0.17], [x + 0.15, y + 0.04, 0.17], c); for (const s of [-1, 1]) { put([x - 0.15, y + 0.04, s * 0.16 - 0.012], [x + 0.15, y + 0.27, s * 0.16 + 0.012], c); put([x + s * 0.14 - 0.012, y + 0.04, -0.15], [x + s * 0.14 + 0.012, y + 0.27, 0.15], c); } } void h; void d; },
  woodpile({ bar, put, w, h, d, r }) { const rows = Math.floor(h / 0.17); for (let k = 0; k < rows; k++) for (let x = -w / 2 + 0.1 + (k % 2) * 0.08; x < w / 2 - 0.08; x += 0.165) if (k < rows - 1 || r() < 0.7) bar([x, 0.09 + k * 0.155, -d / 2 + r() * 0.05], [x, 0.09 + k * 0.155, d / 2 - r() * 0.05], 0.07 + r() * 0.018, r() < 0.5 ? cedar[1] : pine, 7); for (const s of [-1, 1]) put([s * (w / 2 - 0.02) - 0.02, 0, -0.03], [s * (w / 2 - 0.02) + 0.02, h, 0.03], steel, true); },
  mailbox({ put, bar, h, d, w, paint, r }) { put([-0.045, 0, -0.045], [0.045, h - 0.24, 0.045], cedar[Math.floor(r() * 4)], true); const c = r() < 0.6 ? black : paint; put([-w * 0.36, h - 0.24, -d / 2], [w * 0.36, h - 0.1, d / 2], c); bar([0, h - 0.1, -d / 2], [0, h - 0.1, d / 2], w * 0.36, c, 12); put([w * 0.38, h - 0.2, 0], [w * 0.4, h - 0.02, 0.05], look('paint', '#a33028')); },
  kayak({ bar, put, flat, w, h, d, r }) { for (let n = 0; n < 2; n++) { const y = 0.22 + n * 0.32, z = (n - 0.5) * 0.12, c = look('paint', ['#c4522c', '#d6a02c', '#2f7a8a', '#6a9a3c', '#a33028'][Math.floor(r() * 5)], 0.4), ends = [-w * 0.48, -w * 0.3, 0, w * 0.3, w * 0.48], rad = [0.02, 0.17, 0.27, 0.17, 0.02]; for (let i = 0; i < 4; i++) for (let k = 0; k < 8; k++) { const t0 = (k / 8) * Math.PI * 2, t1 = ((k + 1) / 8) * Math.PI * 2, at = (e: number, t: number): Vec3 => [ends[e], y + Math.sin(t) * rad[e] * 0.6, z + Math.cos(t) * rad[e]], m = (t0 + t1) / 2; flat([at(i, t0), at(i, t1), at(i + 1, t1), at(i + 1, t0)], [0, Math.sin(m), Math.cos(m)], c); } bar([-0.25, y + 0.14, z], [0.25, y + 0.14, z], 0.13, black, 8); } for (const x of [-w * 0.3, w * 0.3]) { put([x - 0.04, 0, -d * 0.45], [x + 0.04, 0.05, d * 0.45], pine); for (const s of [-1, 1]) put([x - 0.03, 0, s * d * 0.42 - 0.03], [x + 0.03, h, s * d * 0.42 + 0.03], pine, true); } },
  swing({ bar, put, w, h, d, r }) { const c = look('paint', PAINTS[Math.floor(r() * 5)], 0.6); for (const s of [-1, 1]) for (const e of [-1, 1]) bar([s * w * 0.48, 0, e * d * 0.48], [s * w * 0.42, h - 0.03, 0], 0.03, c, 7); bar([-w * 0.45, h - 0.03, 0], [w * 0.45, h - 0.03, 0], 0.032, c, 7); for (const x of [-w * 0.2, w * 0.18]) { const tilt = r() * 0.25; for (const s of [-1, 1]) bar([x + s * 0.2, h - 0.05, 0], [x + s * 0.2, 0.5, tilt], 0.006, steel, 4); put([x - 0.23, 0.46, tilt - 0.09], [x + 0.23, 0.49, tilt + 0.09], black); } },
  trampoline({ bar, flat, w, h }) { const n = 14, R = w / 2 - 0.04; const ring: Vec3[] = Array.from({ length: n }, (_, i) => [Math.cos((i / n) * Math.PI * 2) * R, h - 0.03, Math.sin((i / n) * Math.PI * 2) * R]); flat(ring.map(([x, y, z]) => [x * 0.88, y, z * 0.88]), [0, 1, 0], black); ring.forEach((p, i) => { const q = ring[(i + 1) % n]; bar(p, q, 0.022, galv, 6); flat([p, q, [q[0] * 0.88, q[1], q[2] * 0.88], [p[0] * 0.88, p[1], p[2] * 0.88]], [0, 1, 0], look('paint', '#2d5a8a', 0.5)); if (i % 3 === 0) bar(p, [p[0], 0, p[2]], 0.02, galv, 6); }); },
  grill({ put, bar, w, h, d, r }) { if (r() < 0.5) { bar([-0.02, h * 0.62, 0], [0.02, h * 0.62, 0], 0.05, steel); bar([0, h * 0.58, 0], [0, h * 0.8, 0], 0.27, black, 14); bar([0, h * 0.8, 0], [0, h * 0.93, 0], 0.2, black, 14); for (let i = 0; i < 3; i++) { const t = (i / 3) * Math.PI * 2; bar([Math.cos(t) * 0.12, h * 0.6, Math.sin(t) * 0.12], [Math.cos(t) * 0.27, 0, Math.sin(t) * 0.27], 0.014, steel, 5); } } else { put([-w * 0.28, 0.05, -d * 0.35], [w * 0.28, h * 0.6, d * 0.35], black); put([-w * 0.32, h * 0.6, -d * 0.42], [w * 0.32, h * 0.72, d * 0.42], steel); bar([-w * 0.32, h * 0.72, 0], [w * 0.32, h * 0.72, 0], d * 0.38, black, 14); for (const s of [-1, 1]) put([s * w * 0.41 - w * 0.08, h * 0.68, -d * 0.34], [s * w * 0.41 + w * 0.08, h * 0.71, d * 0.34], steel); bar([-w * 0.24, h * 0.86, -d * 0.4], [w * 0.24, h * 0.86, -d * 0.4], 0.014, steel, 6); } },
  couch({ put, w, h, d, cloth }) { const c = { ...cloth, dirt: 0.8 }; put([-w * 0.46, 0.08, -d * 0.44], [w * 0.46, h * 0.45, d * 0.42], c); put([-w * 0.46, h * 0.45, d * 0.18], [w * 0.46, h * 0.95, d * 0.44], c); for (const s of [-1, 1]) { put([s * w * 0.44 - 0.09, 0.08, -d * 0.46], [s * w * 0.44 + 0.09, h * 0.7, d * 0.42], c); put([s * w * 0.21 - w * 0.19, h * 0.45, -d * 0.44], [s * w * 0.21 + w * 0.19, h * 0.58, d * 0.2], c); } },
  chairs({ put, r, paint }) { const c = r() < 0.6 ? cedar[Math.floor(r() * 4)] : paint; seat(put, -0.46, c); seat(put, 0.46, c); },
  bikes({ bar, put, w, r }) { for (let n = 0; n < 2; n++) { const z = (n - 0.5) * 0.3, c = look('paint', PAINTS[Math.floor(r() * 8)], 0.4), a = -w * 0.3, b = w * 0.3, R = 0.32; for (const x of [a, b]) for (let i = 0; i < 12; i++) { const t0 = (i / 12) * Math.PI * 2, t1 = ((i + 1) / 12) * Math.PI * 2; bar([x + Math.cos(t0) * R, R + Math.sin(t0) * R, z], [x + Math.cos(t1) * R, R + Math.sin(t1) * R, z], 0.018, rubber, 4); } bar([a, R, z], [-0.05, 0.3, z], 0.013, c, 5); bar([-0.05, 0.3, z], [0.34, 0.76, z], 0.016, c, 5); bar([-0.05, 0.3, z], [-0.17, 0.82, z], 0.016, c, 5); bar([-0.15, 0.74, z], [0.32, 0.78, z], 0.016, c, 5); bar([b, R, z], [0.32, 0.95, z], 0.015, c, 5); bar([0.32, 0.96, z - 0.24], [0.32, 0.96, z + 0.24], 0.012, black, 5); put([-0.3, 0.82, z - 0.06], [-0.06, 0.87, z + 0.06], black); } },
  ponger({ put, w, h, d, r }) { put([-w / 2, h - 0.03, -d / 2], [w / 2, h, d / 2], r() < 0.5 ? white : look('paint', '#2d5a8a', 0.5)); for (const s of [-1, 1]) for (const e of [-1, 1]) put([s * w * 0.42 - 0.02, 0, e * d * 0.4 - 0.02], [s * w * 0.42 + 0.02, h - 0.03, e * d * 0.4 + 0.02], steel, true); const red = look('paint', '#a83028', 0.2); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) if (r() < 0.7) put([s * (w * 0.4 - (i % 3) * 0.1) - 0.035, h - 0.001, (i % 2 ? 0.05 : -0.06) - 0.035], [s * (w * 0.4 - (i % 3) * 0.1) + 0.035, h + 0.0, (i % 2 ? 0.05 : -0.06) + 0.035], red); },
  planter({ bar, flat, w, h, r }) { const c = look(r() < 0.6 ? 'clayTile' : 'concreteWorn', r() < 0.6 ? '#a4603f' : '#a8a296', 0.5); bar([0, 0, 0], [0, h * 0.5, 0], w * 0.4, c, 12); bar([0, h * 0.46, 0], [0, h * 0.52, 0], w * 0.46, c, 12); const green = look('canvas', r() < 0.35 ? '#8a7a4c' : '#4f6338', 0.3); for (let i = 0; i < 12; i++) { const t = r() * Math.PI * 2, o = w * (0.2 + r() * 0.28), y = h * (0.72 + r() * 0.27), n: Vec3 = [-Math.cos(t), 0.6, -Math.sin(t)]; const a: Vec3 = [0, h * 0.5, 0], b: Vec3 = [Math.cos(t) * o, y, Math.sin(t) * o], s: Vec3 = [-Math.sin(t) * 0.05, 0, Math.cos(t) * 0.05]; flat([a, [b[0] + s[0], b[1] - 0.08, b[2] + s[2]], b, [b[0] - s[0], b[1] - 0.08, b[2] - s[2]]], n, green); flat([a, [b[0] + s[0], b[1] - 0.08, b[2] + s[2]], b, [b[0] - s[0], b[1] - 0.08, b[2] - s[2]]], [-n[0], -n[1], -n[2]], green); } },
  reindeer({ bar, h, d }) { const lit = look('paint', '#fff0d0', 0, 0.5), y = h * 0.5, bars: [Vec3, Vec3][] = [[[0, y, -d * 0.3], [0, y, d * 0.3]], [[0, y, -d * 0.3], [0, h * 0.78, -d * 0.42]], [[0, h * 0.78, -d * 0.42], [0, h * 0.74, -d * 0.5]], [[0, h * 0.8, -d * 0.4], [0.16, h * 0.98, -d * 0.36]], [[0, h * 0.8, -d * 0.4], [-0.16, h * 0.98, -d * 0.36]]]; for (const s of [-1, 1]) bars.push([[0, y, -d * 0.28], [s * 0.12, 0, -d * 0.32]], [[0, y, d * 0.28], [s * 0.12, 0, d * 0.32]]); for (const [a, b] of bars) bar(a, b, 0.017, lit, 4); },
  inflatable({ put, w, h, d }) { const red = look('canvas', '#a8322a', 0.4); put([-w * 0.45, 0, -d * 0.3], [w * 0.2, h * 0.4, d * 0.35], red); put([-w * 0.1, h * 0.05, -d * 0.45], [w * 0.45, h * 0.55, d * 0.1], look('canvas', '#dcd8cc', 0.5)); put([-w * 0.3, h * 0.3, -d * 0.1], [w * 0.15, h * 0.95, d * 0.3], red); put([w * 0.1, h * 0.2, d * 0.05], [w * 0.35, h * 0.6, d * 0.42], look('canvas', '#2f5a3c', 0.5)); },
  bench({ put, w, h, d, r }) { const c = cedar[Math.floor(r() * 4)]; for (let i = 0; i < 4; i++) put([-w / 2, h * 0.48, -d * 0.45 + i * 0.12], [w / 2, h * 0.52, -d * 0.45 + i * 0.12 + 0.1], c); for (let i = 0; i < 3; i++) put([-w / 2, h * 0.62 + i * 0.12, d * 0.36], [w / 2, h * 0.62 + i * 0.12 + 0.09, d * 0.41], c); for (const s of [-1, 1]) { put([s * w * 0.42 - 0.03, 0, -d * 0.42], [s * w * 0.42 + 0.03, h * 0.48, -d * 0.34], black, true); put([s * w * 0.42 - 0.03, 0, d * 0.36], [s * w * 0.42 + 0.03, h, d * 0.44], black, true); } },
  picnic({ put, w, h, d, r }) { const c = cedar[Math.floor(r() * 4)]; for (let i = 0; i < 5; i++) put([-w / 2, h - 0.04, -0.36 + i * 0.145], [w / 2, h, -0.36 + i * 0.145 + 0.13], c); for (const s of [-1, 1]) { put([-w / 2, h * 0.56, s * d * 0.42 - 0.12], [w / 2, h * 0.61, s * d * 0.42 + 0.12], c); for (const x of [-w * 0.36, w * 0.36]) { put([x - 0.04, 0, s * 0.42 - 0.04], [x + 0.04, h - 0.04, s * 0.42 + 0.04], c, true); put([x - 0.03, h * 0.5, -d * 0.45], [x + 0.03, h * 0.56, d * 0.45], c); } } },
  toolShed({ put, flat, w, h, d, r }) { const metal = r() < 0.45, c = metal ? look('corrugated', ['#c9c2ae', '#8e9a92', '#a7aca9'][Math.floor(r() * 3)], 0.6) : look('boardBatten', ['#8b7762', '#7a4a3c', '#6f7f6c', '#b9ae98'][Math.floor(r() * 4)], 0.6), roof = metal ? look('seamMetal', '#9a9c94', 0.6) : look('shingle', '#6f6c66', 0.6), e = h * 0.78; put([-w * 0.47, 0, -d * 0.46], [w * 0.47, e, d * 0.46], c); put([-w * 0.2, 0.05, -d * 0.46 - 0.03], [w * 0.2, e * 0.9, -d * 0.46], white, true); const slope = Math.hypot(h - e, d / 2); for (const s of [-1, 1]) { flat([[-w / 2, e - 0.03, s * d * 0.5], [w / 2, e - 0.03, s * d * 0.5], [w / 2, h, 0], [-w / 2, h, 0]], [0, (d / 2) / slope, (s * (h - e)) / slope], roof); flat([[-w / 2, e - 0.05, s * d * 0.5], [w / 2, e - 0.05, s * d * 0.5], [w / 2, h - 0.02, 0], [-w / 2, h - 0.02, 0]], [0, -(d / 2) / slope, (-s * (h - e)) / slope], roof); flat([[s * w * 0.47, e, -d * 0.46], [s * w * 0.47, e, d * 0.46], [s * w * 0.47, h - 0.03, 0]], [s, 0, 0], c); } },
  tyres({ bar, w, r }) { for (let n = 0; n < 2; n++) for (let i = 0; i < 4 - n; i++) { const x = (n - 0.5) * w * 0.48 + (r() - 0.5) * 0.06, z = (r() - 0.5) * 0.06, y = i * 0.215; bar([x, y, z], [x, y + 0.2, z], 0.31, rubber, 14); bar([x, y + 0.201, z], [x, y + 0.203, z], 0.17, soil, 10); } },
  propane({ bar, put, w, h, d }) { const c = look('paint', '#d9d6ca', 0.55), y = h * 0.62, R = d * 0.42; bar([-w * 0.42, y, 0], [w * 0.42, y, 0], R, c, 16); for (const s of [-1, 1]) { bar([s * w * 0.42, y, 0], [s * w * 0.47, y, 0], R * 0.75, c, 14); put([s * w * 0.27 - 0.1, 0, -d * 0.35], [s * w * 0.27 + 0.1, y - R * 0.8, d * 0.35], look('block', '#a8a296', 0.6)); } bar([0, y + R * 0.9, 0], [0, h, 0], 0.16, c, 12); },
  freezer({ put, w, h, d }) { put([-w / 2, 0.06, -d / 2 + 0.04], [w / 2, h, d / 2], white); for (const s of [-1, 1]) put([s * w * 0.24 - w * 0.22, 0.32, -d / 2], [s * w * 0.24 + w * 0.22, h * 0.8, -d / 2 + 0.04], look('steel', '#b9c4c9', 0.3)); put([-w / 2, h * 0.83, -d / 2 + 0.01], [w / 2, h * 0.98, -d / 2 + 0.04], look('paint', '#2d5a8a', 0.3)); },
  rack({ bar, w, h }) { for (let i = 0; i < 4; i++) { const x = -w * 0.46 + i * w * 0.25; bar([x, 0, 0], [x, h - 0.02, 0], 0.024, galv, 7); bar([x, h - 0.03, 0], [x + 0.3, h - 0.03, 0], 0.024, galv, 7); bar([x + 0.3, h - 0.02, 0], [x + 0.3, 0, 0], 0.024, galv, 7); } },
  rentSign({ put, w, h, d }) { put([-w * 0.42, 0, -0.02], [-w * 0.36, h, 0.02], white, true); put([w * 0.36, 0, -0.02], [w * 0.42, h * 0.98, 0.02], white, true); put([-w / 2, h * 0.45, -d / 2], [w / 2, h * 0.92, d / 2 - 0.02], look('paint', '#7a2f28', 0.3)); for (const [y, l] of [[0.76, 0.6], [0.62, 0.74], [0.52, 0.4]]) put([-w * l * 0.5, h * y, -d / 2 - 0.004], [w * l * 0.5, h * (y + 0.06), -d / 2], white); },
  mower({ put, bar, h, d }) { put([-0.24, 0.1, -d * 0.44], [0.24, 0.26, d * 0.02], look('paint', '#a33028', 0.6)); put([-0.13, 0.26, -d * 0.34], [0.13, 0.42, -d * 0.1], black); wheels((a, b, r, l, n) => bar([a[2], a[1], a[0]], [b[2], b[1], b[0]], r, l, n), [-d * 0.38, -d * 0.02], 0.23, 0.1, 0.05); for (const s of [-1, 1]) bar([s * 0.2, 0.22, 0], [s * 0.2, h - 0.03, d * 0.46], 0.012, black, 5); bar([-0.2, h - 0.03, d * 0.46], [0.2, h - 0.03, d * 0.46], 0.014, black, 5); },
  firepit({ put, bar, r }) { for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2; bar([Math.cos(t) * 0.5, 0, Math.sin(t) * 0.5], [Math.cos(t) * 0.5, 0.24 + r() * 0.06, Math.sin(t) * 0.5], 0.13, stone, 6); } bar([0, 0, 0], [0, 0.06, 0], 0.42, look('charred', '#2a2624', 0.5), 12); for (let i = 0; i < 3; i++) { const t = i * 2.1 + r(); const x = Math.cos(t) * 0.95, z = Math.sin(t) * 0.95; put([x - 0.17, 0, z - 0.17], [x + 0.17, 0.42, z + 0.17], pine); } },
  doghouse({ put, flat, w, h, d, paint }) { const e = h * 0.62; put([-w * 0.45, 0, -d * 0.42], [w * 0.45, e, d * 0.45], paint); put([-w * 0.2, 0.04, -d * 0.425], [w * 0.2, e * 0.85, -d * 0.42], black); for (const s of [-1, 1]) flat([[s * w * 0.5, e - 0.04, -d / 2], [s * w * 0.5, e - 0.04, d / 2], [0, h, d / 2], [0, h, -d / 2]], [s * 0.6, 0.8, 0], look('shingle', '#6f6c66')); for (const s of [-1, 1]) flat([[-w * 0.45, e, s * d * 0.43], [w * 0.45, e, s * d * 0.43], [0, h - 0.03, s * d * 0.43]], [0, 0, s], paint); },
  slide({ put, bar, flat, w, h, d }) { const c = look('paint', '#c79a3c', 0.6), z0 = d * 0.15, l = Math.hypot(h * 0.8, d * 0.6); flat([[-w * 0.36, h * 0.84, z0], [w * 0.36, h * 0.84, z0], [w * 0.36, 0.08, -d * 0.48], [-w * 0.36, 0.08, -d * 0.48]], [0, (d * 0.6) / l, (-h * 0.8) / l], c); flat([[-w * 0.36, h * 0.82, z0], [w * 0.36, h * 0.82, z0], [w * 0.36, 0.06, -d * 0.48], [-w * 0.36, 0.06, -d * 0.48]], [0, (-d * 0.6) / l, (h * 0.8) / l], c); for (const s of [-1, 1]) { bar([s * w * 0.36, h * 0.92, z0], [s * w * 0.36, 0.14, -d * 0.48], 0.03, c, 6); bar([s * w * 0.36, h, z0 + 0.1], [s * w * 0.36, 0, d * 0.46], 0.02, galv, 6); } for (let i = 1; i < 5; i++) put([-w * 0.34, (h * 0.8 * i) / 5, d * 0.46 - (d * 0.26 * i) / 5], [w * 0.34, (h * 0.8 * i) / 5 + 0.03, d * 0.46 - (d * 0.26 * i) / 5 + 0.08], c); },
  washing({ bar, flat, w, h, r }) { for (const s of [-1, 1]) { bar([s * w * 0.48, 0, 0], [s * w * 0.48, h, 0], 0.03, galv, 7); bar([s * w * 0.48, h - 0.04, -0.22], [s * w * 0.48, h - 0.04, 0.22], 0.02, galv, 6); } for (const z of [-0.16, 0.16]) { bar([-w * 0.48, h - 0.04, z], [w * 0.48, h - 0.07, z], 0.004, white, 3); for (let x = -w * 0.42; x < w * 0.36;) { const l = Math.min(0.3 + r() * 0.5, w * 0.46 - x), t = 0.45 + r() * 0.65, c = look('canvas', [...CLOTHS, '#d9d4c4', '#b8a88a', '#c8c2b2'][Math.floor(r() * 9)], 0.3); if (r() < 0.75) for (const s of [-1, 1]) flat([[x, h - 0.06, z + s * 0.003], [x + l, h - 0.06, z + s * 0.003], [x + l - 0.02, h - t, z + s * 0.003 + 0.04], [x + 0.03, h - t - 0.03, z + s * 0.003 + 0.02]], [0, 0, s], c); x += l + 0.08; } } },
  boat({ put, flat, bar, w, h, d, r }) { const c = look('paint', ['#d9d6ca', '#5a6a5a', '#7a2f28'][Math.floor(r() * 3)], 0.6), y0 = 0.45, y1 = h * 0.72, b = w * 0.45; for (const s of [-1, 1]) { flat([[-b, y0, s * d * 0.28], [b * 0.55, y0, s * d * 0.28], [b, y1, 0.0], [b * 0.6, y1, s * d * 0.46], [-b, y1, s * d * 0.46]], [0, -0.4, s], c); bar([-w * 0.12, 0.28, s * d * 0.44], [-w * 0.12, 0.28, s * d * 0.5], 0.28, rubber, 14); } flat([[-b, y0, -d * 0.28], [-b, y0, d * 0.28], [-b, y1, d * 0.46], [-b, y1, -d * 0.46]], [-1, 0, 0], c); flat([[-b, y1 - 0.02, -d * 0.46], [-b, y1 - 0.02, d * 0.46], [b * 0.6, y1 - 0.02, d * 0.46], [b, y1 - 0.02, 0], [b * 0.6, y1 - 0.02, -d * 0.46]], [0, 1, 0], look('canvas', '#5c6a70', 0.7)); put([-w * 0.4, 0.38, -0.05], [w * 0.5, 0.46, 0.05], steel); put([-w * 0.5, y1 - 0.3, -0.14], [-b, h, 0.14], black); },
  ladder({ bar, w, h, d }) { const lean = d * 0.8; for (const s of [-1, 1]) bar([s * w * 0.4, 0, -lean / 2], [s * w * 0.4, h, lean / 2], 0.02, galv, 5); for (let i = 1; i < 9; i++) bar([-w * 0.4, (h * i) / 9, -lean / 2 + (lean * i) / 9], [w * 0.4, (h * i) / 9, -lean / 2 + (lean * i) / 9], 0.013, galv, 5); },
  cooler({ put, w, h, d, r }) { put([-w / 2, 0, -d / 2], [w / 2, h * 0.8, d / 2], look('paint', ['#a33028', '#2d5a8a', '#3f6a4a'][Math.floor(r() * 3)], 0.5)); put([-w * 0.51, h * 0.8, -d * 0.51], [w * 0.51, h, d * 0.51], white); },
  transformer({ put, w, h, d }) { const c = look('paint', '#5a6a55', 0.6); put([-w * 0.6, 0, -d * 0.6], [w * 0.6, 0.08, d * 0.6], look('concrete', '#a7a297', 0.6)); put([-w / 2, 0.08, -d / 2], [w / 2, h, d / 2], c); put([-w * 0.42, 0.2, -d / 2 - 0.012], [w * 0.42, h * 0.86, -d / 2], c); put([-0.12, h * 0.55, -d / 2 - 0.016], [0.12, h * 0.72, -d / 2 - 0.012], look('paint', '#d9b53c', 0.3)); },
  greaseBin({ put, w, h, d }) { const c = look('steel', '#4a4c4a', 0.95); put([-w / 2, 0.08, -d / 2], [w / 2, h * 0.85, d / 2], c); put([-w * 0.52, h * 0.85, -d * 0.52], [w * 0.52, h * 0.9, d * 0.52], c); put([-0.2, h * 0.9, -0.15], [0.2, h, 0.15], black); },
  hay({ put, w, h, d }) { const c = look('planks', '#c2a24e', 0.3), string = look('canvas', '#7a5a2c'); for (let k = 0; k < 2; k++) { const y = k * h * 0.49, x = k * 0.05; put([-w * 0.48 + x, y, -d * 0.48], [w * 0.46 + x, y + h * 0.47, d * 0.48], c); for (const s of [-1, 1]) put([s * w * 0.2 - 0.01 + x, y - 0.002, -d * 0.485], [s * w * 0.2 + 0.01 + x, y + h * 0.475, d * 0.485], string); } },
  cornhole({ flat, put, w, h, d, paint }) { const l = Math.hypot(h, d); flat([[-w / 2, 0.08, -d / 2], [w / 2, 0.08, -d / 2], [w / 2, h, d / 2], [-w / 2, h, d / 2]], [0, d / l, -h / l], paint); flat([[-w / 2, 0.05, -d / 2], [w / 2, 0.05, -d / 2], [w / 2, h - 0.03, d / 2], [-w / 2, h - 0.03, d / 2]], [0, -d / l, h / l], pine); put([-w * 0.45, 0, d * 0.42], [-w * 0.38, h * 0.95, d * 0.48], pine, true); put([w * 0.38, 0, d * 0.42], [w * 0.45, h * 0.95, d * 0.48], pine, true); },
  cactus({ flat, w, h, d, r }) { const c = look('canvas', '#6f7f56', 0.35); const pad = (x: number, y: number, z: number, s: number, t: number, deep: number) => { const n = 9, ring = (o: number): Vec3[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [x + Math.cos(a) * s * 0.42 * Math.cos(t) + Math.sin(t) * o, y + s * 0.5 + Math.sin(a) * s * 0.5, z + Math.cos(a) * s * 0.42 * Math.sin(t) - Math.cos(t) * o]; }); flat(ring(0.02), [Math.sin(t), 0, -Math.cos(t)], c); flat(ring(-0.02), [-Math.sin(t), 0, Math.cos(t)], c); if (deep) for (let i = 0; i < 2; i++) pad(x + (r() - 0.5) * s * 0.7, y + s * 0.82, z + (r() - 0.5) * s * 0.3, s * (0.62 + r() * 0.2), t + (r() - 0.5) * 1.6, deep - 1); }; for (let i = 0; i < 3; i++) pad((i - 1) * w * 0.28, 0, (r() - 0.5) * d * 0.4, h * 0.4, r() * 3, 2); },
  newsBox({ put, w, h, d, paint }) { put([-0.05, 0, -0.05], [0.05, h * 0.4, 0.05], black, true); put([-w / 2, h * 0.4, -d / 2], [w / 2, h, d / 2], paint); put([-w * 0.38, h * 0.55, -d / 2 - 0.006], [w * 0.38, h * 0.92, -d / 2], look('steel', '#a8b2b4', 0.4)); },
};

/** The largest side a thing needs before it is worth a box at the middle distance. */
const FAR_SIZE = 1.25;

export function drawYard(solid: MeshSink, glass: MeshSink, f: Frame, p: Panel, id: number, seed: number, trim: Look, far: boolean) {
  const name = YARD_IDS[id], [w, h, d] = YARD[name], at = new Frame(f.point(0, -p.half[1], 0), p.yaw), r = seeded(seed * 7919 + id);
  const paint = look('paint', PAINTS[Math.floor(r() * PAINTS.length)], 0.5), cloth = look('canvas', CLOTHS[Math.floor(r() * CLOTHS.length)], 0.6);
  if (far) {
    if (Math.max(w, h, d) < FAR_SIZE || ['swing', 'bikes', 'reindeer', 'ladder', 'rack', 'washing'].includes(name)) return;
    if (name === 'toolShed') { DRAW.toolShed({ put: (a, b, l, turn) => box(solid, at, a, b, l, { turn }), bar: () => {}, flat: (points, n, l) => polygon(solid, at, points, n, l, points.map(([x, y, z]) => [x + z, y])), r, w, h, d, trim, paint, cloth, glass, at }); return; }
    box(solid, at, [-w * 0.45, 0.05, -d * 0.45], [w * 0.45, h * 0.9, d * 0.45], name === 'dumpster' ? look('corrugated', '#46524a', 0.85) : name === 'propane' || name === 'freezer' || name === 'boat' ? white : name === 'couch' ? cloth : cedar[seed & 3], { skip: ['y0'] });
    return;
  }
  DRAW[name]({
    put: (a, b, l, turn) => box(solid, at, a, b, l, { turn }), bar: (a, b, radius, l, sides = 8) => tube(solid, at, a, b, radius, l, sides),
    flat: (points, n, l) => { const k = Math.hypot(...n); polygon(solid, at, points, [n[0] / k, n[1] / k, n[2] / k], l, points.map(([x, y, z]) => (Math.abs(n[1]) > 0.7 * k ? [x, z] : Math.abs(n[0]) > 0.7 * k ? [z, y] : [x, y]))); },
    r, w, h, d, trim, paint, cloth, glass, at,
  });
}

/** Small bulbs on a wire below the gutter. */
export function drawStrings(solid: MeshSink, f: Frame, x: number, y: number, z: number, long: number, seed: number, far: boolean) {
  const colors = seed % 3 === 0 ? ['#ff5a3c', '#5ad06a', '#5a8aff', '#ffc84a'] : ['#ffd9a0'], n = Math.max(2, Math.round(long / (far ? 0.7 : 0.24)));
  for (let i = 0; i < n; i++) {
    const s = -long / 2 + ((i + 0.5) * long) / n, t = (i % 7) / 7, drop = 0.06 + Math.sin(t * Math.PI) * 0.07, e = far ? 0.03 : 0.016;
    if ((i * 37 + seed) % 23 === 0) continue;
    box(solid, f, [x + s - e, y - drop - e * 2, z - 0.07 - e], [x + s + e, y - drop + e, z - 0.07 + e], { layer: 0, tint: hex(colors[i % colors.length]), glow: 0.55, dirt: 0 }, { skip: far ? ['x0', 'x1', 'y1', 'z1'] : [] });
  }
}
