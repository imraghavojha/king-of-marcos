// The ceiling and the walls of the weight floor, after the architects' photograph (refs/places/west-campus/photos/arch-8.jpg):
// white tiles in a hanging grid between boxed beams, slotted lamps on wires, fans, air slots; mirrors with a maple band,
// a maroon foot along the walls. Four months without a caretaker: stains, tiles gone, lamps down at one end, soot over the forge.
import { seq, sides, PI, sin, cos, min, max, abs, hypot } from '../theatre-center/kit.mjs';
const { floor } = Math;
const white = 'paint#e8e5dd@0.12', bar = 'paint#d9d6cd@0.2', bronze = 'steel#5b5149@0.2', slot = 'paint#fffaf0!0.95', dead = 'paint#aeb0ac@0.3', wire = 'steel#8d8f90@0.2',
  under = 'concreteWorn#4d4a45@0.6', maple = 'woodFloor#c99a5c@0.15', maroon = 'carpet#54282a@0.5', black = 'paint#1f2022@0.2', mirror = 'steel#c4ced1@0.05', backing = 'planks#6d5238@0.5', paper = 'paint#e6dfcd@0.2';
const TILE = 1.2, X0 = -53.6, Y0 = 5.4, X1 = -14, Y1 = 38.2, HOLE = [-53.6, 9.6, -50.6, 17.2], Z = 3.8, LOW = 3.42;
export const forge = [-33.6, 17.2];
/** The same number for the same place, so that nothing here touches the model's own dice. */
const chance = (i, j, k = 0) => { const v = sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - floor(v); };

/** A ragged ring begins at its bluntest corner: a face takes its direction from the first three points, and a dent there turns it upside down (black on the floor). */
export const level = (ring) => { const n = ring.length, turn = (i) => { const [a, b, d] = [ring[i], ring[(i + 1) % n], ring[(i + 2) % n]]; return (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]); }; let whole = 0; for (let i = 0; i < n; i++) whole += ring[i][0] * ring[(i + 1) % n][1] - ring[i][1] * ring[(i + 1) % n][0]; let best = 0; for (let i = 1; i < n; i++) if (turn(i) * whole > turn(best) * whole) best = i; return [...ring.slice(best), ...ring.slice(0, best)]; };

export function weightRoom(c, on) {
  const { s, F, W, walls, nearest, gymFloor } = c;
  const slabs = gymFloor.map((q) => ({ g: q.global, x0: q.p[0] - q.props.size[0] / 2, x1: q.p[0] + q.props.size[0] / 2, y0: q.p[1] - q.props.size[1] / 2, y1: q.p[1] + q.props.size[1] / 2 }));
  /** What is one piece in the building but hangs from several slabs is cut at their joints, so that each takes its own part down. */
  const cut = (x0, y0, x1, y1, put) => { for (const q of slabs) { const a = max(x0, q.x0), b = min(x1, q.x1), d = max(y0, q.y0), e = min(y1, q.y1); if (b - a > 0.004 && e - d > 0.004) put(q.g, a, d, b, e); } };
  const down = (g, m, a, d, b, e, z) => g.face(m, [a, d, z], [a, e, z], [b, e, z], [b, d, z]);
  const block = (x0, y0, x1, y1, z0, z1, m, mask) => cut(x0, y0, x1, y1, (g, a, d, b, e) => g.box((a + b) / 2, (d + e) / 2, (z0 + z1) / 2, b - a, e - d, z1 - z0, m, mask));
  const near = (x, y) => nearest(gymFloor, x, y, 1)[0].global, open = (x, y) => x > HOLE[0] && x < HOLE[2] && y > HOLE[1] && y < HOLE[3];

  // ---- beams on the column lines, boxed in; the edge of the ceiling round the stair
  const beams = [-48, -39.4, -30.8, -22.2];
  for (const x of beams) block(x - 0.45, Y0, x + 0.45, Y1, LOW, Z + 0.02, white, 61);
  block(HOLE[2], HOLE[1] - 0.08, HOLE[2] + 0.08, HOLE[3] + 0.08, Z - 0.05, 3.98, white); for (const y of [HOLE[1] - 0.04, HOLE[3] + 0.04]) block(HOLE[0], y - 0.04, HOLE[2], y + 0.04, Z - 0.05, 3.98, white);

  /** Water that came through: a brown edge, paler inside, never round. Cut to its tile by its size. */
  const stain = (x, y, r, k) => { const g = near(x, y), ring = (f, z) => level(seq(13).map((i) => { const a = -i * 2 * PI / 13, q = r * f * (0.72 + 0.2 * sin(a * 2 + k) + 0.13 * sin(a * 3 + k * 2.3) + 0.06 * sin(a * 6 + k)); return [x + q * cos(a), y + q * sin(a), z]; })); g.face('drywall#cdb98f@0.5~', ...ring(1, Z - 0.0025)); g.face('drywall#b89f72@0.6~', ...ring(0.95, Z - 0.004)); g.face('drywall#d3c39f@0.5~', ...ring(0.87, Z - 0.0055)); g.face('drywall#dcd1b6@0.4', ...ring(0.6, Z - 0.007)); };
  // ---- tiles
  const nx = Math.ceil((X1 - X0) / TILE), ny = Math.ceil((Y1 - Y0) / TILE), gone = [];
  const vents = new Set(); for (const i of [4, 8, 12, 15, 19, 22, 28, 31]) for (const j of [3, 11, 18, 24]) vents.add(i * 100 + j);
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const x = X0 + i * TILE, y = Y0 + j * TILE, u = min(X1, x + TILE), v = min(Y1, y + TILE), mx = (x + u) / 2, my = (y + v) / 2; if (open(mx, my) || beams.some((b) => x > b - 0.46 && u < b + 0.46)) continue;
    const r = chance(i, j), wet = sin(i * 0.9 + 1.3) * sin(j * 0.7 + 0.4) > 0.72, soot = 3.4 - hypot(mx - forge[0], my - forge[1]) * (0.8 + 0.4 * chance(i, j, 2));
    if (vents.has(i * 100 + j)) { cut(x, y, u, v, (g, a, d, b, e) => down(g, 'paint#3a3b3b@0.4', a, d, b, e, Z + 0.02)); for (let k = 0; k < 7; k++) block(x + 0.06, y + 0.08 + k * 0.155, u - 0.06, y + 0.08 + k * 0.155 + 0.095, Z - 0.006, Z, white, 1); for (const k of [0, 1]) block(k ? u - 0.08 : x, y, k ? u : x + 0.08, v, Z - 0.008, Z, white, 1); continue; }
    if (r < 0.03 || (wet && r < 0.3)) { gone.push([mx, my]); cut(x - 0.35, y - 0.35, u + 0.35, v + 0.35, (g, a, d, b, e) => down(g, under, a, d, b, e, 3.972)); continue; }
    const m = wet ? 'drywall#e0dac9@0.35' : r < 0.12 ? 'drywall#e2ddd0@0.35' : r < 0.5 ? 'drywall#e7e4dc@0.2' : 'drywall#eceae4@0.1';
    if (!soot || soot < 0.4) if (wet || r < 0.08) stain(mx + 0.3 * (chance(i, j, 21) - 0.5), my + 0.3 * (chance(i, j, 22) - 0.5), wet ? 0.36 + 0.2 * chance(i, j, 23) : 0.16 + 0.14 * chance(i, j, 23), i * 3.1 + j);
    // one in thirty has slipped off its rail at one corner
    if (r > 0.97) { const g = near(mx, my), drop = 0.12 + 0.2 * chance(i, j, 5), p = [[x + 0.02, y + 0.02, Z], [x + 0.02, v - 0.02, Z], [u - 0.02, v - 0.02, Z], [u - 0.02, y + 0.02, Z - drop]]; g.face(m, ...p); cut(x, y, u, v, (h, a, d, b, e) => down(h, under, a, d, b, e, 3.972)); continue; }
    cut(x, y, u, v, (g, a, d, b, e) => down(g, m, a, d, b, e, Z));
  }
  const rail = (x0, y0, x1, y1) => cut(x0, y0, x1, y1, (g, a, d, b, e) => { if (!open((a + b) / 2, (d + e) / 2)) down(g, bar, a, d, b, e, Z - 0.012); });
  for (let i = 0; i <= nx; i++) for (let j = 0; j < ny; j++) { const x = X0 + i * TILE, y = Y0 + j * TILE; if (!open(x - 0.1, y + 0.6) && x < X1 && !beams.some((b) => abs(x - b) < 0.45) && !(j % 4)) for (let k = 0; k < 4; k++) if (!open(x - 0.1, y + 0.6 + k * TILE)) rail(x - 0.017, y + k * TILE, x + 0.017, min(Y1, y + (k + 1) * TILE)); }
  for (let j = 0; j <= ny; j++) for (let b = 0; b <= beams.length; b++) { const x0 = b ? beams[b - 1] + 0.45 : X0, x1 = b < beams.length ? beams[b] - 0.45 : X1, y = Y0 + j * TILE; if (y < Y1) rail(!b && y > HOLE[1] && y < HOLE[3] ? HOLE[2] : x0, y - 0.017, x1, y + 0.017); }
  // through the gaps: the sprinkler's pipe, a wire that lost its lamp, and what is left of the tile
  for (const [k, [x, y]] of gone.entries()) { const g = near(x, y); g.rod([x - 0.95, y + 0.18, 3.9], [x + 0.95, y + 0.18, 3.9], 0.035, 'paint#8d3b30@0.5', 6, 0.035, false); if (k % 2) { const l = 0.35 + 0.5 * chance(k, 1), a = [x + 0.2, y - 0.2, 3.95], b = [x + 0.26, y - 0.24, Z - l * 0.6], e = [x + 0.17, y - 0.17, Z - l]; g.rod(a, b, 0.007, black, 3, 0.007, false); g.rod(b, e, 0.007, black, 3); } }
  for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) { const x = -51 + i * 7.2 + (j % 2), y = 7.6 + j * 4.7; if (open(x, y) || beams.some((b) => abs(x - b) < 0.6)) continue; const g = near(x, y); g.rod([x, y, Z], [x, y, Z - 0.05], 0.03, wire + '~', 5, 0.012); }

  // ---- soot over the forge, thinning out: rings of ever paler rags, the dark ones lowest
  { const tones = ['#e4dfd5', '#d8d2c6', '#c8c1b5', '#b3aca0', '#99928a', '#7c756e', '#5f5954', '#48433f'], [x, y] = forge, n = 30; tones.forEach((tone, k) => { const R = 4.4 - k * 0.55; for (let i = 0; i < n; i++) { const q = (j) => { const a = -(j % n) * 2 * PI / n; return R * (0.78 + 0.13 * sin(a * 3 + k * 1.9) + 0.09 * sin(a * 5 - k * 2.7) + 0.1 * (chance(j % n, k, 31) - 0.5)); }, a = -i * 2 * PI / n, b = -(i + 1) * 2 * PI / n, P = (r, t) => [x + r * cos(t), y + r * sin(t)]; const A = P(q(i), a), B = P(q(i + 1), b), z = Z - 0.004 - k * 0.004; for (let m = 0; m < 4; m++) { const u = m / 4, v = (m + 1) / 4, L = (p, t) => [x + (p[0] - x) * t, y + (p[1] - y) * t], quad = [L(A, u), L(A, v), L(B, v), L(B, u)], cx = (quad[0][0] + quad[2][0]) / 2, cy = (quad[0][1] + quad[2][1]) / 2; if (beams.some((w) => abs(cx - w) < 0.5) || gone.some(([gx, gy]) => abs(gx - cx) < 0.6 && abs(gy - cy) < 0.6)) continue; if (v < (k < 7 ? (R - 0.9) / R * 0.7 : 0)) continue; near(cx, cy).face('drywall' + tone + '@0.5', ...quad.map(([p, r]) => [p, r, z])); } } }); }
  // ---- the lamps: long slotted troughs on two wires, in rows
  const lamps = [], bays = [[-51, 3.6], [-43.7, 5.6], [-35.1, 5.6], [-26.5, 5.6], [-18.1, 5.6]], rows = [7.4, 10.4, 13.4, 16.4, 19.4, 22.4, 25.4, 28.4, 31.4, 36.6];
  for (const [b, [x, long]] of bays.entries()) for (const [r, y] of rows.entries()) {
    if (!b && y < 18) continue; const fate = chance(b, r, 9), g = near(x, y), fallen = [[1, 3], [3, 7], [2, 1]].some(([p, q]) => p === b && q === r), lit = !fallen && fate > 0.22, tip = fallen ? 0.17 : 0, z = 3.28;
    const P = (u, d, h) => { const e = u + long / 2; return [x + u - e * (1 - cos(tip)), y + d, z + h - e * sin(tip)]; }, half = long / 2;
    g.face(bronze, P(-half, -0.13, 0), P(-half, 0.13, 0), P(half, 0.13, 0), P(half, -0.13, 0));
    for (const k of sides) { const w = [P(-half, k * 0.13, 0), P(half, k * 0.13, 0), P(half, k * 0.27, 0.1), P(-half, k * 0.27, 0.1)], t = [P(-half, k * 0.27, 0.1), P(half, k * 0.27, 0.1), P(half, 0, 0.13), P(-half, 0, 0.13)]; g.face(white, ...(k > 0 ? w.reverse() : w)); g.face(white, ...(k > 0 ? t.reverse() : t)); const e = [P(k * half, -0.13, 0), P(k * half, 0.13, 0), P(k * half, 0.27, 0.1), P(k * half, 0, 0.13), P(k * half, -0.27, 0.1)]; g.face(white, ...(k < 0 ? e.reverse() : e)); }
    const parts = long > 5 ? 4 : 3, each = long / parts, n = 12; for (let p = 0; p < parts; p++) { const on = lit && chance(b * 7 + p, r, 3) > 0.07; for (let i = 0; i < n; i++) { const u = -half + p * each + 0.09 + (i + 0.5) * (each - 0.18) / n, w = (each - 0.18) / n * 0.24, lean = 0.05; g.face(on ? slot : dead, P(u - w - lean, -0.085, -0.004), P(u - w + lean, 0.085, -0.004), P(u + w + lean, 0.085, -0.004), P(u + w - lean, -0.085, -0.004)); } }
    for (const k of sides) { const h = P(k * (half - 0.5), 0, 0.12), top = [x + k * (half - 0.5), y, Z]; if (fallen && k > 0) { g.rod(top, [top[0] + 0.05, y + 0.03, Z - 0.32], 0.004, wire, 3); g.rod(h, [h[0] - 0.12, y, h[2] + 0.16], 0.004, wire, 3); } else g.rod(top, h, 0.004, wire, 3, 0.004, false); g.rod(top, [top[0], y, Z - 0.03], 0.05, white + '~', 7, 0.03); }
    if (lit) lamps.push([x, y]);
  }
  // ---- fans between the rows
  for (const [b, x] of [-43.7, -35.1, -26.5, -18.1].entries()) for (const [r, y] of [11.9, 20.9, 29.9].entries()) {
    const g = near(x, y), a0 = chance(b, r, 4) * 2; g.rod([x, y, Z], [x, y, Z - 0.08], 0.075, white, 9, 0.05); g.rod([x, y, Z - 0.05], [x, y, 3.32], 0.014, white, 5, 0.014, false); g.rod([x, y, 3.34], [x, y, 3.26], 0.05, white, 9, 0.11, false); g.rod([x, y, 3.26], [x, y, 3.17], 0.115, white, 11, 0.1);
    for (let k = 0; k < 3; k++) { if (b === 2 && r === 1 && k === 1) continue; const h = g.at(x, y, 3.215, a0 + k * 2 * PI / 3), q = [[0.1, -0.03, 0], [0.24, -0.075, 0.012], [0.72, -0.06, 0.012], [0.74, 0.05, -0.012], [0.24, 0.07, -0.014], [0.1, 0.03, 0]]; h.face('paint#b9b4a8@0.6', ...q.map(([u, v, w]) => [u, v, w + 0.004])); h.face(white, ...q.reverse()); }
  }

  // ---- maroon foot along the walls and round the columns
  for (const q of s.panels) if (q.name.startsWith('gym column')) { const w = q.props.size[0] + 0.024; q.global.box(q.p[0], q.p[1], W + 0.24, w, w, 0.48, maroon, 62); q.global.box(q.p[0], q.p[1], W + 0.49, w + 0.012, w + 0.012, 0.025, 'steel#a7a9a8@0.2', 62); }
  const wall = (x) => nearest(walls.cross, x, 5.6, 1)[0].global, y = 5.6;
  const along = (x0, x1, put) => { for (let x = x0; x < x1 - 0.01;) { const e = min(x1, x + 1.2); put(wall((x + e) / 2), x, e); x = e; } };
  for (const [a, b] of [[-50.6, -31.8], [-28.2, -14.4]]) along(a, b, (g, p, q) => g.box((p + q) / 2, y + 0.012, W + 0.24, q - p, 0.024, 0.48, maroon, 62));

  // ---- mirrors: sheets of 1.2 m on a maple board, clips at their feet, a band of maple above. The horses found three of them.
  const broken = [-48.2, -38.7, -35.1];
  for (const [a, b] of [[-50.2, -45.4], [-42.6, -32.4]]) {
    along(a, b, (g, p, q) => {
      const x = (p + q) / 2, w = q - p - 0.018, z0 = W + 0.62, z1 = W + 2.62, h = z1 - z0, hit = broken.some((v) => abs(v - x) < 0.62);
      g.box(x, y + 0.008, (z0 + z1) / 2, q - p, 0.016, h, hit ? backing : black, 16);
      g.box(x, y + 0.03, z1 + 0.09, q - p, 0.06, 0.16, maple, 63); g.box(x, y + 0.028, z0 - 0.03, q - p, 0.045, 0.05, 'steel#a7a9a8@0.2', 63);
      if (!hit) { g.box(x, y + 0.02, (z0 + z1) / 2, w, 0.008, h - 0.01, mirror, 62); return; }
      // star of cracks round the blow: wedges of glass, most of the lower ones on the floor
      const cx = x + 0.12 * sin(p * 3), cz = z0 + h * 0.52, N = 15, rim = (t) => { const c = cos(t), e = sin(t), k = min(abs(c) > 1e-6 ? ((c > 0 ? x + w / 2 : x - w / 2) - cx) / c : 99, abs(e) > 1e-6 ? ((e > 0 ? z1 : z0) - cz) / e : 99); return [cx + c * k, cz + e * k]; };
      const corners = [[x - w / 2, z0], [x + w / 2, z0], [x + w / 2, z1], [x - w / 2, z1]].map(([u, v]) => ({ t: Math.atan2(v - cz, u - cx), p: [u, v] }));
      const T = seq(N).map((i) => -PI + (i + 0.8 * chance(i, p)) * 2 * PI / N);
      for (let i = 0; i < N; i++) {
        const t0 = T[i], t1 = i < N - 1 ? T[i + 1] : T[0] + 2 * PI, low = sin((t0 + t1) / 2) < 0.1, keep = chance(i, p, 1); if (low ? keep < 0.62 : keep < 0.2) continue;
        const r0 = 0.12 + 0.4 * chance(i, p, 2) * (low ? 1 : 0.5), O = (t) => rim(t > PI ? t - 2 * PI : t), I = (t, r) => { const o = O(t), l = hypot(o[0] - cx, o[1] - cz), k = min(0.9, r / l); return [cx + (o[0] - cx) * k, cz + (o[1] - cz) * k]; };
        const ring = [I(t0 + 0.01, r0), O(t0 + 0.01), ...corners.filter((v) => v.t > t0 && v.t < t1).map((v) => v.p), O(t1 - 0.01), I(t1 - 0.01, r0 * (0.6 + 0.8 * chance(i, p, 3)))], tilt = (chance(i, p, 4) - 0.5) * 0.012;
        g.face(mirror, ...ring.map(([u, v], n) => [u, y + 0.022 + (n % 2) * tilt, v]).reverse());
      }
    });
  }

  // ---- a clock, notices, the exit sign over the way to the courts
  { const g = wall(-30), x = -30, z = W + 3.72 - 0.25; g.rod([x, y, z], [x, y + 0.05, z], 0.2, black, 20); g.rod([x, y + 0.045, z], [x, y + 0.054, z], 0.18, 'paint#ece8dd@0.15', 20); for (let i = 0; i < 12; i++) { const t = i * PI / 6; g.at(x, y + 0.056, z).face(black, ...[[-0.006, 0.135], [0.006, 0.135], [0.006, 0.165], [-0.006, 0.165]].map(([u, v]) => [-(u * cos(t) + v * sin(t)), 0, -u * sin(t) + v * cos(t)])); } for (const [t, l, w] of [[4.05, 0.1, 0.009], [1.15, 0.145, 0.006]]) g.at(x, y + 0.058, z).face(black, ...[[-w, -0.02], [w, -0.02], [w, l], [-w, l]].map(([u, v]) => [-(u * cos(t) + v * sin(t)), 0, -u * sin(t) + v * cos(t)])); }
  const notice = (x, z, w, h, head, lines, m = maroon.replace('carpet', 'paint')) => { const g = wall(x); g.box(x, y + 0.012, z, w + 0.05, 0.024, h + 0.05, black, 62); g.box(x, y + 0.026, z, w, 0.004, h, paper, 62); g.box(x, y + 0.029, z + h / 2 - 0.1, w, 0.003, 0.2, m, 62); const t = g.at(x, y + 0.036, 0); t.text(head, 0, 0, z + h / 2 - 0.1, w * 0.84, 0.12, paper); lines.forEach((l, i) => t.text(l, 0, 0, z + h / 2 - 0.31 - i * 0.13, w * (0.5 + 0.045 * l.length > 0.86 ? 0.86 : 0.5 + 0.045 * l.length), 0.065, black)); };
  notice(-27.2, W + 1.85, 0.62, 0.86, 'WEIGHT ROOM', ['TOWEL REQUIRED', 'RERACK WEIGHTS', 'NO CHALK', 'SHARE THE BAR']);
  notice(-22.4, W + 1.85, 0.86, 0.62, 'LOST SOMETHING?', ['ASK AT THE DESK', 'UNTIL MAY 9']);
  // a cork board with what people pinned to it
  { const x = -17.6, g = wall(x), z = W + 1.8; g.box(x, y + 0.012, z, 1.5, 0.024, 1, maple, 62); g.box(x, y + 0.026, z, 1.42, 0.004, 0.92, 'carpet#a87f52@0.3', 62); for (let i = 0; i < 13; i++) { const u = x - 0.6 + (i % 5) * 0.29 + 0.05 * chance(i, 1), v = z + 0.27 - floor(i / 5) * 0.29 + 0.04 * chance(i, 2), a = (chance(i, 3) - 0.5) * 0.3, w = 0.09 + 0.02 * chance(i, 4), h = 0.12, q = [[-w, -h], [w, -h], [w, h], [-w, h]].map(([p, r]) => [u + p * cos(a) - r * sin(a), y + 0.03 + 0.0006 * i + (r < 0 ? 0.012 * chance(i, 6) : 0), v + p * sin(a) + r * cos(a)]); g.face([paper, 'paint#d8c98a@0.2', 'paint#b9c7cf@0.2', 'paint#c98f7c@0.2'][i % 4], ...q.reverse()); } }
  // ---- the floor: rubber gone dull where people and horses walk, dust along the walls, scuffs. Tones close to its own.
  { const tones = ['carpet#73392f@0.5', 'carpet#6c3a34@0.6', 'carpet#84493f@0.5', 'carpet#7f4a3f@0.7', 'carpet#6a342f@0.6']; for (let i = 0; i < 190; i++) { const wallside = i % 3 === 0, x = wallside && i % 2 ? (i % 4 ? -52.9 + chance(i, 1, 41) * 0.6 : -15 - chance(i, 1, 41) * 0.7) : -52.5 + 37.5 * chance(i, 1, 41), y = wallside && !(i % 2) ? (i % 4 ? 6 + chance(i, 2, 42) * 0.7 : 33.1 - 0.6 * chance(i, 2, 42)) : 6 + 27 * chance(i, 2, 42), r = 0.25 + 0.95 * chance(i, 3, 43), long = 0.45 + 0.5 * chance(i, 4, 44), k = i * 1.7;
      if (hypot(x + 34, y - 23) < 3.7 + r) continue; on(x, y, W, chance(i, 5, 45) * 6.3).face(tones[i % 5] + '~', ...level(seq(11).map((j) => { const a = j * 2 * PI / 11, q = r * (0.7 + 0.18 * sin(a * 2 + k) + 0.16 * sin(a * 3 + k * 2.1) + 0.12 * sin(a * 5 + k)); return [q * cos(a), q * long * sin(a), 0.0035 + 0.00002 * i]; }))); } }
  // what fell out of the mirrors
  for (const [k, v] of broken.entries()) for (let i = 0; i < 26; i++) { const x = v + (chance(i, k, 11) + chance(i, k, 12) - 1) * 0.95, d = 0.1 + 1.1 * chance(i, k, 13) ** 2, r = i < 6 ? 0.07 + 0.09 * chance(i, k, 14) : 0.015 + 0.05 * chance(i, k, 14), a = chance(i, k, 15) * 6.3; on(x, y + d, W, a).face(i < 9 ? mirror : mirror + '~', [-r, -r * 0.35, 0.007 + 0.0004 * i], [r * 0.7, -r * 0.6, 0.008 + 0.0004 * i], [r * 0.25, r * 0.8, 0.013 + 0.0004 * i]); }
  return { lamps, gone };
}

/** After everything else, so that no panel changes its number: a drinking fountain and the shelf for the towels, on the wall. */
export function weightWall(c, thing) {
  const { W } = c, steel = 'steel#b4b7b6@0.15', dark = 'steel#4a4c4e@0.3';
  { const f = thing('drinking fountain', -25.4, 5.6 + 0.225, W, 0, [0.95, 0.4, 1.05], 'metalSheet', { health: 90 }).foot;
    for (const [k, h] of [[-1, 0.84], [1, 1.02]]) { const x = k * 0.235; f.box(x, -0.03, h - 0.16, 0.44, 0.34, 0.3, steel, 63); f.box(x, 0.17, h - 0.05, 0.44, 0.06, 0.1, steel, 63); f.rod([x, 0.02, h - 0.008], [x, 0.02, h - 0.004], 0.15, dark, 14); f.rod([x, -0.13, h - 0.01], [x, -0.11, h + 0.05], 0.014, steel, 6); f.rod([x, -0.11, h + 0.05], [x, -0.07, h + 0.055], 0.012, steel, 6); f.box(x, 0.203, h - 0.05, 0.16, 0.008, 0.045, dark, 62); for (let i = 0; i < 5; i++) f.box(x, 0.142, h - 0.27 + i * 0.03, 0.3, 0.004, 0.012, dark, 62); f.rod([x, -0.12, h - 0.3], [x, -0.16, 0.36], 0.022, steel, 6, 0.022, false); }
    f.box(0, -0.19, 0.72, 0.95, 0.02, 0.66, steel, 62); }
  { const f = thing('towel shelf', -20.2, 5.6 + 0.24, W, 0, [1.5, 0.42, 1.7], 'woodDoor', { health: 70 }).foot, col = ['canvas#d9d5c8@0.2', 'canvas#cfcabb@0.35', 'canvas#6d2c2c@0.3'];
    for (const x of [-0.74, 0, 0.74]) f.box(x, 0, 0.85, 0.025, 0.42, 1.7, maple, 63); for (const z of [0.08, 0.48, 0.88, 1.28, 1.69]) f.box(0, 0, z, 1.5, 0.41, 0.022, maple, 63); f.box(0, -0.2, 0.85, 1.48, 0.01, 1.68, 'woodFloor#a87c46@0.2', 63);
    for (let a = 0; a < 2; a++) for (let r = 0; r < 4; r++) { const n = floor(chance(a, r, 8) * 5); for (let i = 0; i < n; i++) { const m = col[floor(chance(a * 9 + i, r, 9) * 3)], z = 0.1 + r * 0.4 + 0.03 + i * 0.058, x = -0.37 + a * 0.74 + 0.05 * (chance(i, r, a) - 0.5); f.at(x, 0.02, z, 0.12 * (chance(i, a, r) - 0.5)).box(0, 0, 0, 0.5, 0.3, 0.05, m, 62); f.rod([x - 0.25, 0.17, z], [x + 0.25, 0.17, z], 0.0255, m, 7); } } }
}
