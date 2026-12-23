import type { Panel } from '../../../shared/city.ts';
import type { Vec3 } from '../../../shared/types.ts';
import type { Context } from './facade.ts';
import { Frame, MeshSink, box, hex, layerOf, tube, type Look } from './mesh.ts';

// Plain furniture that says what a room is for. It stands on a floor panel and goes when that panel goes.

const look = (layer: string, color: string, dirt = 0.25): Look => ({ layer: layerOf(layer), tint: hex(color), dirt });
const OAK = look('lumber', '#8a6340'), PALE = look('lumber', '#b8986c'), WHITE = look('paint', '#d9d6cc'), STEEL = look('steel', '#9da0a0'), BLACK = look('paint', '#262626');
const CLOTHS = ['#56656b', '#7a5a48', '#6d6f5a', '#8a8378', '#3f4a5c', '#7b3f38'].map((c) => look('canvas', c, 0.4));
const BOOKS = ['#6b2f2a', '#2f4a5c', '#4d5a38', '#a4834a', '#3a3342', '#b0a58e'].map((c) => look('canvas', c));

type Put = (a: Vec3, b: Vec3, l: Look) => void;
type Piece = (put: Put, pick: (n: number) => number, sink: MeshSink, f: Frame) => void;

const legs = (put: Put, w: number, d: number, h: number, l: Look, r = 0.03) => { for (const x of [-1, 1]) for (const z of [-1, 1]) put([x * (w - r) - r, 0, z * (d - r) - r], [x * (w - r) + r, h, z * (d - r) + r], l); };
const chair = (put: Put, x: number, z: number, back: number, l: Look) => { for (const a of [-0.19, 0.19]) for (const b of [-0.19, 0.19]) put([x + a - 0.015, 0, z + b - 0.015], [x + a + 0.015, 0.44, z + b + 0.015], STEEL); put([x - 0.22, 0.44, z - 0.22], [x + 0.22, 0.48, z + 0.22], l); put([x - 0.22, 0.48, z + back * 0.2 - 0.02], [x + 0.22, 0.92, z + back * 0.2 + 0.02], l); };

const PIECES: Record<string, Piece> = {
  sofa(put, pick) { const c = CLOTHS[pick(6)]; put([-1, 0.1, -0.45], [1, 0.42, 0.45], c); put([-1, 0.42, 0.22], [1, 0.86, 0.45], c); for (const s of [-1, 1]) put([s * 1 - 0.1, 0.1, -0.45], [s * 1 + 0.1, 0.62, 0.45], c); for (const s of [-0.45, 0.45]) put([s - 0.42, 0.42, -0.4], [s + 0.42, 0.54, 0.2], CLOTHS[pick(6)]); put([-0.5, 0.36, -1.35], [0.5, 0.4, -0.85], OAK); legsAt(put, 0, -1.1, 0.5, 0.25, 0.36, OAK); },
  bed(put, pick) { put([-0.78, 0.12, -1.02], [0.78, 0.32, 1.02], OAK); put([-0.76, 0.32, -1], [0.76, 0.56, 1], WHITE); put([-0.78, 0.4, -1.02], [0.78, 0.6, 0.5], CLOTHS[pick(6)]); for (const s of [-0.38, 0.38]) put([s - 0.3, 0.56, 0.6], [s + 0.3, 0.7, 0.95], WHITE); put([-0.8, 0, 1.02], [0.8, 1.05, 1.08], OAK); put([0.95, 0, 0.65], [1.4, 0.55, 1.05], OAK); },
  table(put, pick) { put([-0.75, 0.71, -0.45], [0.75, 0.75, 0.45], OAK); legs(put, 0.75, 0.45, 0.71, OAK); const c = pick(2) ? PALE : BLACK; for (const s of [-0.4, 0.4]) { chair(put, s, -0.7, -1, c); chair(put, s, 0.7, 1, c); } },
  desk(put, pick, sink, f) { put([-0.75, 0.71, -0.35], [0.75, 0.74, 0.35], pick(2) ? PALE : WHITE); put([-0.75, 0, -0.33], [-0.71, 0.71, 0.33], STEEL); put([0.35, 0, -0.33], [0.75, 0.71, 0.33], STEEL); put([-0.3, 0.86, 0.05], [0.3, 1.2, 0.08], BLACK); put([-0.04, 0.74, 0.08], [0.04, 0.9, 0.12], BLACK); put([-0.22, 0.74, -0.22], [0.22, 0.76, -0.08], BLACK); tube(sink, f, [0, 0.05, -0.75], [0, 0.45, -0.75], 0.03, STEEL, 6); put([-0.24, 0.45, -0.99], [0.24, 0.52, -0.51], CLOTHS[pick(6)]); put([-0.22, 0.55, -1.02], [0.22, 1, -0.96], CLOTHS[pick(6)]); },
  shelves(put, pick) { put([-0.9, 0, 0.12], [0.9, 1.9, 0.14], OAK); for (const s of [-1, 1]) put([s * 0.9 - 0.015, 0, -0.16], [s * 0.9 + 0.015, 1.9, 0.14], OAK); for (let i = 0; i < 5; i++) { const y = 0.08 + i * 0.44; put([-0.9, y, -0.16], [0.9, y + 0.025, 0.13], OAK); if (i < 4) for (let x = -0.86; x < 0.7;) { const w = 0.05 + pick(5) * 0.05; if (pick(6)) put([x, y + 0.025, -0.1], [x + w, y + 0.2 + pick(4) * 0.04, 0.1], BOOKS[pick(6)]); x += w + 0.005; } } },
  goods(put, pick) { for (const s of [-1, 1]) put([s * 1.3 - 0.03, 0, -0.45], [s * 1.3 + 0.03, 1.7, 0.45], STEEL); put([-1.3, 0, -0.02], [1.3, 1.7, 0.02], WHITE); for (let i = 0; i < 4; i++) { const y = 0.12 + i * 0.42; put([-1.3, y, -0.45], [1.3, y + 0.03, 0.45], STEEL); for (const side of [-1, 1]) for (let x = -1.24; x < 1.05;) { const w = 0.12 + pick(4) * 0.06; if (pick(5)) put([x, y + 0.03, side > 0 ? 0.1 : -0.42], [x + w, y + 0.16 + pick(4) * 0.05, side > 0 ? 0.42 : -0.1], BOOKS[pick(6)]); x += w + 0.02; } } },
  booth(put, pick) { const c = CLOTHS[pick(6)]; put([-0.6, 0.72, -0.4], [0.6, 0.76, 0.4], PALE); put([-0.05, 0, -0.05], [0.05, 0.72, 0.05], STEEL); for (const s of [-1, 1]) { put([-0.6, 0, s * 0.95 - 0.25], [0.6, 0.45, s * 0.95 + 0.25], c); put([-0.6, 0.45, s * 1.16 - 0.05], [0.6, 1.1, s * 1.16 + 0.05], c); } },
  counter(put, pick) { put([-1.5, 0, -0.35], [1.5, 0.98, 0.35], pick(2) ? PALE : WHITE); put([-1.55, 0.98, -0.4], [1.55, 1.03, 0.4], BLACK); put([0.5, 1.03, -0.2], [0.85, 1.28, 0.15], BLACK); },
  kitchen(put) { put([-1.5, 0, 0], [1.5, 0.88, 0.6], WHITE); put([-1.52, 0.88, -0.03], [1.52, 0.92, 0.6], BLACK); put([-1.5, 1.45, 0.28], [0.7, 2.1, 0.6], WHITE); put([0.8, 0, -0.08], [1.5, 1.75, 0.6], STEEL); put([-0.4, 0.1, -0.03], [0.3, 0.8, 0], BLACK); },
  pews(put) { for (const z of [-0.9, 0.3]) { put([-1.5, 0.4, z], [1.5, 0.45, z + 0.42], OAK); put([-1.5, 0.45, z + 0.4], [1.5, 0.95, z + 0.45], OAK); for (const s of [-1.5, 0, 1.46]) put([s, 0, z], [s + 0.04, 0.45, z + 0.42], OAK); } },
  crates(put, pick) { for (let i = 0; i < 5; i++) { const x = (i % 3) * 0.75 - 0.75, y = i > 2 ? 0.62 : 0, s = 0.26 + pick(3) * 0.04; put([x - s, y, -s], [x + s, y + 0.6, s], i % 2 ? look('planks', '#8f7452') : look('osb', '#b08d5a')); } },
  seats(put, pick) { const c = CLOTHS[pick(6)]; for (const z of [-0.9, 0, 0.9]) for (const x of [-0.6, 0, 0.6]) chair(put, x, z, 1, c); },
};
function legsAt(put: Put, x: number, z: number, w: number, d: number, h: number, l: Look) { for (const a of [-1, 1]) for (const b of [-1, 1]) put([x + a * (w - 0.04) - 0.02, 0, z + b * (d - 0.04) - 0.02], [x + a * (w - 0.04) + 0.02, h, z + b * (d - 0.04) + 0.02], l); }

const ROOMS: Record<string, readonly string[]> = {
  home: ['sofa', 'bed', 'table', 'kitchen', 'shelves', 'bed', 'desk'], motel: ['bed', 'bed', 'desk'], shop: ['goods', 'goods', 'goods', 'counter'], diner: ['booth', 'booth', 'table', 'counter'],
  office: ['desk', 'desk', 'shelves', 'table'], school: ['seats', 'desk', 'shelves', 'seats'], church: ['pews'], store: ['crates', 'crates', 'shelves'], none: [],
};
const USE: Record<string, keyof typeof ROOMS> = {
  bungalow: 'home', victorian: 'home', ranch: 'home', suburban: 'home', trailer: 'home', duplex: 'home', garden: 'home', midrise: 'home', motel: 'motel', bigBox: 'shop', strip: 'shop', downtown: 'diner',
  fastFood: 'diner', fuel: 'shop', office: 'office', campusStone: 'school', campusBrick: 'school', church: 'church', warehouse: 'store', shed: 'store',
};

export function furnish(sink: MeshSink, f: Frame, p: Panel, c: Context, id: number) {
  const pieces = ROOMS[USE[c.look.family] ?? 'none'], [w, h, d] = p.half;
  // Leave stair landings, small corners and about a third of the floor empty.
  if (!pieces.length || p.opening || p.outline || Math.min(w, d) < 1.25) return;
  let state = Math.imul(c.look.seed ^ (id * 2654435761), 1597334677) >>> 0;
  const pick = (n: number) => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return (state >>> 8) % n; };
  if (pick(10) < 3) return;
  const name = pieces[pick(pieces.length)], turn = (w >= d ? 0 : 1) + 2 * pick(2), yaw = (turn * Math.PI) / 2;
  const at = new Frame(f.point((pick(5) - 2) * 0.08, h, (pick(5) - 2) * 0.08), p.yaw + yaw);
  PIECES[name]((a, b, l) => box(sink, at, [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2])], [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.max(a[2], b[2])], l), pick, sink, at);
}
