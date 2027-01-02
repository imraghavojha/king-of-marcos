import { isFlat, type BuildId, type Panel } from '../../../shared/city.ts';
import { clipConvex } from './cut.ts';
import { hex, layerOf, type Tint } from './mesh.ts';
import { FAMILY, RAW, seeded } from './wounds.ts';

/** Everything the page needs to break a panel. The worker sends it. */
export interface PanelSpec { hero?: string; build: BuildId; kind: Panel['kind']; center: Panel['center']; half: Panel['half']; yaw: number; pitch: number; mass: number; outline: number[] | null; opening: Panel['opening']; outer: { layer: number; tint: Tint }; inner: { layer: number; tint: Tint };
  /** The building's ground slabs, one list shared by every panel of a message. */
  slabs: readonly Slab[] }
export interface Slab { x: number; z: number; cos: number; sin: number; w: number; d: number; top: number }

/**
 * block: bars, rails and sheets of steel, bent. rough: stone and concrete. slab: concrete with its bars. board: wood, torn at both ends, grain along its length. flake: plaster, board
 * and other skins with an uneven edge. shard: glass. brick: one brick or block. courses: some bricks that still hold together. crumb: the
 * small stuff between them. frame: the corner of a window with its wall. room: papered board with a socket, on its studs. lamp, chair: what hung or stood there, still whole.
 */
export const SHAPES = ['block', 'rough', 'slab', 'board', 'flake', 'shard', 'brick', 'courses', 'crumb', 'frame', 'room', 'lamp', 'chair'] as const;
export type Shape = (typeof SHAPES)[number];
/** Position and size in the panel's own space. */
export interface Chunk { shape: Shape; x: number; y: number; z: number; w: number; h: number; d: number; spin: number; layer: number; tint: Tint; heavy: number }

type Skin = { layer: number; tint: Tint };
/** Everything that comes out of a falling wall is powdered with it. */
const POWDER: Tint = [0.4, 0.37, 0.32];
const raw = (l: Skin): Skin => ({ layer: l.layer, tint: l.tint.map((v, i) => v * 0.74 + POWDER[i] * 0.26) as unknown as Tint });
/** Wood and wool that have been in a wall for years: greyer than new. */
const aged = (l: Skin, by = 0.35, dark = 0.8): Skin => { const g = (l.tint[0] + l.tint[1] + l.tint[2]) / 3; return { layer: l.layer, tint: l.tint.map((v) => (v + (g - v) * by) * dark) as unknown as Tint }; };
const STUD = aged(RAW.stud, 0.55, 0.66), OSB = aged(RAW.sheathing, 0.3, 0.78), WOOL = aged(RAW.wool, 0.45, 0.8), GLASS: Skin = { layer: layerOf('steel'), tint: [0.4, 0.49, 0.47] };

/** Cuts a panel into the pieces its material breaks into. Together they fill the panel, so nothing jumps when they part. */
export function cutPanel(p: PanelSpec, seed: number, detail: number): Chunk[] {
  const r = seeded(seed), flat = isFlat(p.kind), W = p.half[0], H = p.half[flat ? 2 : 1], T = p.half[flat ? 1 : 2], out: Chunk[] = [], family = FAMILY[p.build];
  // landmark-rec/dress.mjs builds one open rack, not a solid wooden
  // partition. Split each shelf at a divider and release the pairs from
  // their actual cubbies. Empty cells come from the baked interior mesh.
  if (p.hero === 'landmark-rec' && p.kind === 'partition' && p.build === 'woodDoor' &&
      Math.abs(W - 1.2) < 0.001 && Math.abs(H - 0.75) < 0.001 && Math.abs(T - 0.2) < 0.001) {
    const maple = { layer: layerOf('woodFloor'), tint: hex('#dcb27c') };
    const shoes = ['#302e2c', '#c5552e', '#3d7d84'].map(hex);
    for (const y of [0.03, 0.4, 0.77, 1.14, 1.48]) for (const x of [-0.6, 0.6])
      out.push({ shape: 'board', x, y: y - H, z: 0, w: 1.2, h: 0.04, d: 0.4, spin: 0, ...maple, heavy: 1.25 });
    for (let n = 0; n <= 6; n++)
      out.push({ shape: 'board', x: -1.18 + n * 0.393, y: 0, z: 0, w: 0.03, h: 1.5, d: 0.4, spin: 0, ...maple, heavy: 1.15 });
    for (let n = 0; n < 24; n++) {
      if ([8, 12, 14, 18, 22].includes(n)) continue;
      for (const side of [-1, 1]) out.push({ shape: 'block', x: -0.98 + n % 6 * 0.393 + side * 0.07, y: 0.1 + Math.floor(n / 6) * 0.37 - H,
        z: -0.03, w: 0.09, h: 0.09, d: 0.26, spin: 0, layer: layerOf('paint'), tint: shoes[n % 3], heavy: 0.9 });
    }
    return out;
  }
  const area = 4 * W * H, fine = detail > 0.6;
  /** Rectangle in the plane, and a depth range from the outdoor face (0) to the indoor one (1). */
  const add = (shape: Shape, x0: number, y0: number, x1: number, y1: number, d0: number, d1: number, l: Skin, heavy = 1, spin = 0) => {
    for (const [a, b, c, e] of p.opening ? around([x0, y0, x1, y1], p.opening) : [[x0, y0, x1, y1]]) {
      const w = c - a, h = e - b, x = (a + c) / 2, y = (b + e) / 2;
      if (w < 0.03 || h < 0.03) continue;
      if (p.outline && !clipConvex(p.outline, x, y)) continue;
      const depth = -T + (d0 + d1) * T, thick = Math.max((d1 - d0) * 2 * T, 0.006);
      out.push(flat ? { shape, x, y: -depth, z: y, w, h: thick, d: h, spin, heavy, ...raw(l) } : { shape, x, y, z: depth, w, h, d: thick, spin, heavy, ...raw(l) });
    }
  };
  /** Uneven grid. Rows shift like courses when asked. */
  const grid = (cw: number, ch: number, bond: boolean, make: (x0: number, y0: number, x1: number, y1: number) => void) => {
    const rows = Math.max(1, Math.round((2 * H) / (ch / detail)));
    for (let j = 0; j < rows; j++) {
      const y0 = -H + (2 * H * j) / rows, y1 = -H + (2 * H * (j + 1)) / rows;
      for (let x = -W; x < W - 0.01;) { const w = Math.min((cw / detail) * (0.6 + r() * 0.8) * (bond && j % 2 && x === -W ? 0.5 : 1), W - x), to = W - x - w < cw * 0.2 ? W : x + w; make(x, y0, to, y1); x = to; }
    }
  };
  /** Board and other sheets. Even when a whole house comes down none is longer than .9 m from corner to corner: rather some are missing. Longer ones lay across a car like a tablecloth. */
  const sheets = (cw: number, ch: number, bond: boolean, make: (x0: number, y0: number, x1: number, y1: number) => void) => {
    const fineness = Math.max(detail, 0.66), tall = Math.min(0.56, ch / fineness), most = 0.66, wide = Math.min(most / 1.15, cw / fineness), keep = Math.min(1, (detail / fineness) ** 2 * 1.5) * Math.sqrt((tall * wide * fineness * fineness) / (cw * ch)), rows = Math.max(1, Math.ceil((2 * H) / tall - 0.2));
    for (let j = 0; j < rows; j++) {
      const y0 = -H + (2 * H * j) / rows, y1 = -H + (2 * H * (j + 1)) / rows;
      for (let x = -W; x < W - 0.01;) { const w = Math.min(most, wide * (0.45 + r() * 1.1) * (bond && j % 2 && x === -W ? 0.5 : 1), W - x), to = W - x - w < 0.12 ? W : x + w; if (r() < keep) make(x, y0, to, y1); x = to; }
    }
  };
  /** Boards. However coarse the cut, none is longer than a man's leg and hip: rather some are missing. */
  const planks = (cw: number, ch: number, make: (x0: number, y0: number, x1: number, y1: number) => void) => {
    const most = 1.15, wanted = cw / detail, length = Math.min(most / 1.4, wanted), keep = Math.min(1, (length / wanted) * 1.6), rows = Math.max(1, Math.round((2 * H) / Math.min(0.26, ch / detail)));
    for (let j = 0; j < rows; j++) {
      const y0 = -H + (2 * H * j) / rows, y1 = -H + (2 * H * (j + 1)) / rows;
      for (let x = -W; x < W - 0.01;) { const w = Math.min(length * (0.45 + r() * 0.95), W - x), to = W - x - w < 0.12 ? W : x + w; if (r() < keep) make(x, y0, to, y1); x = to; }
    }
  };
  /** Lumps of a few courses, and between them bricks that came out one by one. */
  const bricks = (d0: number, d1: number, heavy: number) => grid(0.46, 0.225, true, (a, b, c, d) => {
    if (!fine || r() < 0.6) { add('courses', a, b, c, d, d0, d1, p.outer, heavy); return; }
    const n = Math.max(1, Math.round((c - a) / 0.215)), w = (c - a) / n, h = (d - b) / 3;
    for (let j = 0; j < 3; j++) for (let k = 0; k < n; k++) add('brick', a + k * w, b + j * h, a + (k + 1) * w, b + (j + 1) * h, d0, d1, p.outer, heavy);
  });
  /** Timber that snapped somewhere along its length. Now and then one half stays with the wall. */
  const snapped = (every: number, d0: number, d1: number, keep = 0.88) => {
    for (let x = -W + 0.05; x < W; x += every) for (let y = -H; y < H - 0.05;) { const l = 0.45 + r() * 0.7, to = H - y - l < 0.25 ? H : y + l; if (r() < keep) add('board', x, y, x + 0.042, to, d0, d1, STUD, 1.3); y = to; }
  };
  /** Something large that came down in one piece, and the flakes it takes the place of. */
  const whole = (shape: 'frame' | 'room', x: number, y: number, w: number, h: number, d: number, depth: number, l: Skin) => {
    for (let i = out.length - 1; i >= 0; i--) { const c = out[i]; if (c.shape !== 'crumb' && Math.abs(c.x - x) < w * 0.5 && Math.abs(c.y - y) < h * 0.5 && (shape === 'frame' ? c.z < T * 0.2 : c.z > T * 0.6)) out.splice(i, 1); }
    out.push({ shape, x, y, z: depth, w, h, d, spin: 0, heavy: 1.6, ...raw(l) });
  };
  const pen = p.hero === 'strahan' && p.kind === 'partition' && p.build === 'woodDoor', timber = p.build === 'woodPost' && p.kind !== 'column';
  switch (family) {
    case 'glass': grid(area > 3 ? 0.21 : 0.14, area > 3 ? 0.27 : 0.18, true, (a, b, c, d) => add('shard', a - r() * 0.02, b - r() * 0.03, c + r() * 0.03, d + r() * 0.02, 0.42, 0.58, GLASS, 0.5, r() * 6)); break;
    case 'masonry': {
      if (p.build === 'brick') { if (T > 0.13) { bricks(0, 0.5, 2); grid(0.5, 0.34, true, (a, b, c, d) => { if (r() < 0.6) add('rough', a, b, c, d, 0.5, 1, RAW.mortar, 2); }); } else bricks(0, 1, 2); break; }
      if (p.build === 'block') { grid(0.4, 0.2, true, (a, b, c, d) => add(r() < 0.66 ? 'brick' : 'rough', a, b, c, d, 0, 1, p.outer, 2.2)); break; }
      grid(0.6, 0.36, true, (a, b, c, d) => { if (T > 0.13 && r() < 0.55) { add('rough', a, b, c, d, 0, 0.55, p.outer, 2.4); add('rough', a, b, c, d, 0.55, 1, r() < 0.5 ? p.outer : RAW.mortar, 2.4); } else add('rough', a, b, c, d, 0, 1, p.outer, 2.4); });
      break;
    }
    case 'concrete': grid(0.95, 0.85, false, (a, b, c, d) => {
      // Few large ones, more that a man could lift: one size and one colour is what gives rubble away.
      const l = (): Skin => { const s = r() < 0.55 ? RAW.concrete : p.outer, k = 0.5 + r() * 0.5; return { ...s, tint: [s.tint[0] * k, s.tint[1] * k, s.tint[2] * k] }; }, pick = r(), m = a + (c - a) * (0.35 + r() * 0.3), n = b + (d - b) * (0.35 + r() * 0.3);
      if (pick < 0.1) { add(r() < 0.6 ? 'slab' : 'rough', a, b, c, d, 0, 1, l(), 3); return; }
      if (pick < 0.26) { add('slab', a, b, m, d, 0, 1, l(), 2.8); add('rough', m, b, c, d, 0, 1, l(), 2.6); return; }
      for (const [x, y, X, Y] of [[a, b, m, n], [m, b, c, n], [a, n, m, d], [m, n, c, d]]) {
        if (r() < 0.3) { add(r() < 0.2 ? 'slab' : 'rough', x, y, X, Y, r() < 0.5 ? 0.35 : 0, r() < 0.5 ? 0.7 : 1, l(), 2.2); continue; }
        // As large as a fist or a loaf, flat or long, and one of them went to dust.
        const u = x + (X - x) * (0.3 + r() * 0.4), v = y + (Y - y) * (0.3 + r() * 0.4);
        for (const [e, f, E, F] of [[x, y, u, v], [u, y, X, v], [x, v, u, Y], [u, v, X, Y]]) {
          const luck = r(), from = r() * 0.6, U = E - e, V = F - f;
          // Some stay a loaf, others came apart where they lie, into two or three as large as a fist and flat. The rest is dust.
          if (luck < 0.4) add('rough', e, f, e + U * (0.55 + r() * 0.75), f + V * (0.4 + r() * 0.7), from, Math.min(1, from + 0.12 + r() * 0.4), l(), 1.9);
          else if (luck < 0.62) for (let k = 0; k < 3; k++) { const s = 0.16 + r() ** 2 * 0.34, g = e + U * r() * 0.55, h = f + V * r() * 0.55; add('rough', g, h, g + Math.max(0.035, U * s * 1.3), h + Math.max(0.035, V * s), from, Math.min(1, from + 0.06 + r() * 0.12), l(), 1.7); }
        }
      }
    }); for (let i = 0; i < Math.ceil(area * 0.5 * detail); i++) { const x = (r() * 2 - 1) * W, y = (r() * 2 - 1) * H * 0.4; add('block', x, y, x + 0.03, y + 0.7 + r() * 0.8, 0.46, 0.46 + 0.02 / (2 * T), RAW.rebar, 1); }
      // One or two things that are still what they were. They tell the eye how large everything else is.
      if (flat && fine && area > 6) {
        const thing = (shape: 'lamp' | 'chair', w: number, h: number, d: number, y: number) => out.push({ shape, x: (r() - 0.5) * (2 * W - 1.2), y, z: (r() - 0.5) * (2 * H - 1.2), w, h: d, d: h, spin: r() * 6.28, heavy: 1.2, ...raw(RAW.steel) });
        if (r() < 0.4) thing('lamp', 0.3, 1.2, 0.09, -T - 0.05);
        if (r() < 0.2) thing('chair', 0.56, 0.92, 0.52, T + 0.27);
      }
      break;
    case 'stud': {
      if (p.build === 'studSiding') planks(1.1, 0.2, (a, b, c, d) => add('board', a, b, c, d, 0, 0.13, p.outer));
      else if (p.build === 'studBrick') bricks(0, 0.38, 1.8);
      else if (p.build === 'studStone') grid(0.42, 0.26, true, (a, b, c, d) => add('rough', a, b, c, d, 0, 0.38, p.outer, 2));
      else sheets(0.5, 0.4, true, (a, b, c, d) => add('flake', a, b, c, d, 0, 0.14, p.outer, 1.4));
      sheets(0.75, 0.65, false, (a, b, c, d) => { if (r() < 0.4) add('flake', a, b, c, d, 0.38, 0.44, OSB, 0.8); });
      sheets(0.62, 0.6, false, (a, b, c, d) => add('flake', a, b, c, d, 0.9, 1, p.inner, 0.8));
      snapped(0.42, 0.42, 0.88);
      sheets(0.42, 0.7, false, (a, b, c, d) => { if (r() < 0.26) add('flake', a, b, c, d, 0.46, 0.8, WOOL, 0.25); });
      break;
    }
    case 'timber': {
      sheets(0.6, 0.5, true, (a, b, c, d) => { add('flake', a, b, c, d, 0, 0.14, p.outer, 0.9); if (r() < 0.35) add('flake', a, b, c, d, 0.15, 0.24, OSB, 0.8); });
      snapped(0.5, 0.28, 1);
      if (p.kind === 'floor') planks(1.1, 0.24, (a, b, c, d) => add('board', a, b, c, d, 0.93, 1, p.inner, 0.7));
      break;
    }
    case 'deck':
      if (p.hero === 'strahan' && p.kind === 'stair') {
        // Precast tread over folded steel. Occasional large pieces carry their reinforcing bars out with them.
        grid(0.8, 0.8, false, (a, b, c, d) => {
          const exposed = fine && c - a > 0.45 && r() < 0.12;
          add(exposed ? 'slab' : 'rough', a, b, c, d, 0, 0.48 + 0.26 * r(), aged(RAW.concrete, 0.1, 0.6 + 0.53 * r()), 1.8);
        });
        grid(1.3, 1.2, false, (a, b, c, d) => add('block', a, b, c, b + (d - b) * (0.12 + r() * 0.26), 0.75, 1, r() < 0.3 ? RAW.rebar : RAW.steel, 0.9));
        break;
      }
      grid(0.8, 0.8, false, (a, b, c, d) => add('rough', a, b, c, d, 0, 0.5, p.outer, 1.8)); grid(1.3, 1.2, false, (a, b, c, d) => add('block', a, b, c, d, 0.85, 1, RAW.steel, 0.9)); break;
    case 'sheet': grid(1.1, 1.2, false, (a, b, c, d) => add('block', a, b, c, d, 0, 0.12, p.outer, 0.8)); for (let x = -W + 0.05; x < W; x += 1.2) add('block', x, -H, x + 0.05, H, 0.4, 0.9, RAW.steel); break;
    case 'board':
      if (p.hero === 'theatre-center' && p.kind === 'partition' && p.build === 'drywall') {
        // In the dressing rooms the lens can be inside the wall when it
        // goes. Break both faces together where the plaster grips the
        // lath. Elsewhere the core crumbles and the timber comes free.
        sheets(0.56, 0.53, true, (a, b, c, d) => {
          const face = aged(r() < 0.5 ? p.outer : p.inner, 0.13, 0.57 + 0.48 * r());
          const split = r(), x = a + (c - a) * (0.28 + r() * 0.39), y = b + (d - b) * (0.25 + r() * 0.5);
          if (split < 0.27) add('flake', a, b, c, d, 0, 0.47 + 0.53 * r(), face, 1.2);
          else if (split < 0.68) {
            add('rough', a, b, x, y, 0.12, 0.72, RAW.board, 1.1);
            add('flake', x, b, c, d, 0.72, 1, face, 0.74);
          } else {
            add('rough', x, y, c, d, 0.18, 0.94, face, 1.02);
            if (fine && r() < 0.45) add('board', a, b, x, b + 0.044, 0.52, 0.72, OSB, 0.65);
          }
        });
        snapped(0.52, 0.19, 0.81);
        break;
      }
      if (pen) {
        // The pen is open between the staves. Break each upright along its own grain, then the two rails behind it.
        const count = Math.ceil(2 * W / 0.24), tone = () => aged(r() < 0.36 ? RAW.stud : RAW.plank, 0.12, 0.54 + 0.57 * r());
        for (let i = 0; i < count; i++) {
          const x = ((i + 0.5) * 2 * W) / count - W;
          for (let y = -H; y < H; ) {
            const split = y + 0.44 + r() * 0.56, end = split > H - 0.15 ? H : split;
            if (fine || r() < detail) add('board', x - 0.0575, y, x + 0.0575, end, 0, 0.7, tone(), 1.2);
            y = end;
          }
        }
        for (const y of [-1.03, 1.03]) {
          const n = Math.ceil(2 * W / 0.86);
          for (let i = 0; i < n; i++) add('board', -W + i * 2 * W / n, y - 0.07, -W + (i + 1) * 2 * W / n, y + 0.07, 0.7, 1, tone());
          for (const x of [-0.88 * W, 0.88 * W]) add('block', x - 0.03, y - 0.035, x + 0.03, y + 0.035, 0.74, 1, RAW.rebar);
        }
        break;
      }
      if (p.kind === 'column') { const at = H * (r() - 0.5); for (const [y0, y1] of [[-H, at], [at, H]]) { const split = W * (r() * 0.8 - 0.4); add('board', -W, y0, split, y1, 0, 1, p.outer, 1.6); add('board', split, y0 + r() * 0.12, W, y1 - r() * 0.12, 0, 1, STUD, 1.6); } for (let k = 0; k < 5; k++) { const x = -W + (2 * W * k) / 5, l = 0.12 + r() * 0.35; add('board', x, at - l * r(), x + Math.max(0.031, W * 0.34), at + l, k / 5, k / 5 + 0.2, STUD); } break; }
      if (p.build === 'woodDoor') { grid(0.17, 1.15, false, (a, b, c, d) => add('board', a, b, c, d, 0, 1, r() < 0.4 ? STUD : p.outer, 1)); break; }
      // Timber breaks along its grain: boards on both sides, and the uprights they were nailed to. It used to come apart into sheets like plasterboard, grey and thin as paper.
      if (timber) { planks(1.1, 0.2, (a, b, c, d) => add('board', a, b, c, d, 0, 0.3, p.outer, 1.2)); planks(1.1, 0.2, (a, b, c, d) => { if (r() < 0.6) add('board', a, b, c, d, 0.7, 1, r() < 0.4 ? STUD : p.inner, 1.2); }); snapped(0.65, 0.3, 0.7); break; }
      sheets(0.55, 0.5, true, (a, b, c, d) => add('flake', a, b, c, d, 0, p.kind === 'partition' ? 0.12 : 1, p.outer, 0.8));
      if (p.kind === 'partition') { sheets(0.6, 0.55, true, (a, b, c, d) => add('flake', a, b, c, d, 0.88, 1, p.inner, 0.8)); snapped(0.5, 0.15, 0.85); }
      break;
    case 'metal':
      // Hoops for bicycles and the like: bent pipe with air in between. As one block of the size of their box they stood in the car that had hit them like a cube of concrete.
      if (p.build === 'railing' && p.kind === 'partition' && T > 0.15) {
        const n = Math.max(1, Math.round(W / 0.4)), pipe = 0.025, deep = pipe / T;
        for (let k = 0; k < n; k++) {
          const x = -W + (2 * W * (k + 0.5)) / n;
          for (const at of [0, 1 - deep]) add('block', x - pipe, -H, x + pipe, H - 2 * pipe, at, at + deep, p.outer, 1.4);
          add('block', x - pipe, H - 2 * pipe, x + pipe, H, 0, 1, p.outer, 1.4);
        }
        break;
      }
      grid(p.kind === 'rail' ? 0.9 : 2, p.kind === 'rail' ? 0.35 : 1.6, false, (a, b, c, d) => add('block', a, b + (d - b) * (p.kind === 'rail' ? 0.8 : 0), c, d, 0, 1, p.outer, 1.4)); break;
  }
  if (!pen && !timber && !flat && !p.outline && (family === 'stud' || p.kind === 'partition') && W > 0.75 && H > 0.85) {
    if (p.opening && family === 'stud' && r() < 0.5) { const [a, b] = p.opening; if (a - 0.5 > -W && b - 0.2 > -H) whole('frame', a + 0.2, b + 0.3, 1.3, 1.5, Math.max(0.12, T * 1.8), 0, p.outer); }
    else if (!p.opening && r() < 0.2) whole('room', (r() - 0.5) * (2 * W - 1.3), -H + 0.72, 1.2, 1.4, 0.13, T * 0.72, p.inner);
  }
  // Between the pieces one can name lies three times as much that one cannot.
  if (family !== 'glass' && family !== 'metal') {
    const dry = family === 'stud' || family === 'board' || family === 'timber';
    const stone = family === 'concrete' || family === 'masonry';
    for (let i = 0, n = Math.min(stone ? 110 : 60, Math.round(area * (stone ? 14 : 7) * Math.max(detail, 0.75))); i < n; i++) {
      const x = (r() * 2 - 1) * (W - 0.05), y = (r() * 2 - 1) * (H - 0.05), s = 0.022 + r() ** 3 * 0.1, thin = dry && r() < 0.5, at = 0.35 + r() * 0.35, l = pen || timber ? (r() < 0.6 ? RAW.plank : RAW.stud) : r() < 0.4 ? p.outer : dry ? (r() < 0.5 ? RAW.board : p.inner) : RAW.mortar;
      add(thin ? 'flake' : 'crumb', x, y, x + Math.max(0.031, s * (thin ? 1.8 : 0.9 + r() * 1.2)), y + Math.max(0.031, s * (thin ? 1.4 : 0.6 + r() * 0.5)), at, at + (thin ? 0.012 : s * (0.25 + r() * 0.4)) / (2 * T), l, dry ? 0.8 : 1.6, r() * 6);
    }
  }
  return out;
}

/** The parts of a rectangle outside a hole. */
function around([x0, y0, x1, y1]: number[], [a, b, c, d]: readonly number[]): number[][] {
  if (x1 <= a || x0 >= c || y1 <= b || y0 >= d) return [[x0, y0, x1, y1]];
  const m0 = Math.max(y0, b), m1 = Math.min(y1, d);
  return [[x0, y0, x1, m0], [x0, m1, x1, y1], [x0, m0, Math.min(x1, a), m1], [Math.max(x0, c), m0, x1, m1]].filter(([p, q, s, t]) => s - p > 0.02 && t - q > 0.02);
}
