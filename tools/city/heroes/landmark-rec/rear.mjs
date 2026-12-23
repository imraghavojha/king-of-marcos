// The sides away from Academy Street: natatorium, curved end, stepped south front, service yard.
import { seq, sides, between, PI, hypot, turn, steel, abs, min, max } from '../theatre-center/kit.mjs';
import { tan, stoneBase, cream, trim, khaki, wallPaint } from './build-kit.mjs';
const brown = 'brickRed#59382f';
export function rear({ s, ring, run, clear, doorway, walls, F, W, U, B }) {
  // Lowest ground along each edge, read off the survey for the plinth.
  const deep = (x, y) => (y < -45 ? -4.2 : y < -30 ? (x > -20 && x < 30 ? -4.6 : -3.4) : y < -24 ? -2.9 : y < -18 ? -1.2 : -1);
  const plinth = (a, b, opt = {}) => run(s, 'plinth', a, b, min(deep(...a), deep(...b)), F - 0.05, stoneBase, 0, { build: 'concrete', t: 0.5, most: 5, ...opt });
  // ---- natatorium: two tiers of black grids between brick piers, on a tall base above the falling ground
  const pool = (A, C, n, door = -1, blank = false) => {
    const L = hypot(C[0] - A[0], C[1] - A[1]), p = L / n;
    plinth(A, C);
    for (let i = 0; i < n; i++) {
      const a = between(A, C, i / n), c = between(A, C, (i + 1) / n), w = min(3.9, p - 1.5), show = !blank && p > 3.4;
      const low = run(s, 'pool wall', a, c, F - 0.05, 4.1, tan, 0, { most: 7, build: 'brick', t: 0.45, back: 'tileFloor#cfc7b4', holes: !show ? [] : [i === door ? { at: p / 2, w: 2.2, z: 0.05, h: 2.5, edge: 2, label: 'pool door', fill: (q, h) => doorway(q, h) } : { at: p / 2, w, z: 0.45, h: 2.5, edge: 2, fill: (q) => { const g = clear(s, q, { nx: 3, ny: 1, label: 'pool glass' }); (s.gates.pool ??= []).push(g); return g; } }] })[0];
      const up = run(s, 'pool wall', a, c, 4.1, 10.92, tan, 1, { most: 7, build: 'brick', t: 0.45, back: 'block#efeadc', holes: !show ? [] : [{ at: p / 2, w, z: 0.5, h: 3.9, edge: 2, fill: (q) => { const g = clear(s, q, { nx: 3, ny: 2, label: 'pool glass' }); s.gates.pool.push(g); return g; } }] })[0];
      for (const [q, h] of [[low, 3.85], [up, 6.82]]) for (const k of sides) q.foot.box(k * (p / 2 - 0.35), 0.32, h / 2, 0.7, 0.22, h, tan, 60), q.foot.box(k * (p / 2 - 0.3), -0.3, h / 2, 0.6, 0.18, h, 'granite#7d7f80', 60);
      if (show) for (const [q, z, h] of [[low, 0.45, 2.5], [up, 0.5, 3.9]]) { if (z !== 0.45 || i !== door) q.foot.box(0, 0.26, z - 0.08, w + 0.3, 0.16, 0.16, trim); q.foot.box(0, 0.24, z + h + 0.14, w + 0.2, 0.1, 0.28, trim); }
      up.foot.box(0, 0.32, 5.5, p, 0.24, 0.5, tan); up.foot.box(0, 0.3, 6.55, p, 0.5, 0.24, trim); up.foot.box(0, 0.36, 6.76, p, 0.7, 0.2, 'paint#ece6d6');
      walls.pool.push(up, low);
    }
  };
  pool([-49.4, -68.93], [-49.4, -33.93], 6, 5); pool([-32.04, -68.93], [-49.4, -68.93], 3);
  pool([-13.85, -45.3], [-32.04, -68.93], 5, -1, false); pool([-13.85, -33.9], [-13.85, -45.3], 2, -1, true);
  s.floor('pool landing', -52.6, -40, -49.6, -34.6, F - 0.04, 'concrete#bfb7a7', 0, { t: 2.6 });
  { const q = s.ramp('Pool steps', [-51.1, -46.6, -2.45], [-51.1, -40, F - 0.04], 2.8, null, 0, {}), g = q.global, n = 16; for (let i = 0; i < n; i++) g.box(-51.1, -46.6 + (6.6 * (i + 0.5)) / n, -2.45 + (2.71 * (i + 1)) / n - 0.9, 2.8, 6.6 / n + 0.002, 1.8, 'concrete#bfb7a7', 62); for (const k of sides) g.rod([-51.1 + k * 1.32, -46.6, -1.45], [-51.1 + k * 1.32, -40, F + 0.96], 0.035, 'paint#2c2f31', 6); s.place('Pool steps foot', -51.1, -47.2, -2.5); s.place('Pool door outside', -50.6, -36.8, F - 0.04); }
  // North wall of the natatorium above the lower roof, and the back of court three.
  const over = run(s, 'court three wall', [-13.9, -33.9], [-53.96, -33.9], U - 0.24, 10.2, 'block#e6dfcb', 1, { build: 'block', t: 0.4, back: 'block#e6dfcb', most: 5, holes: [8, 16, 24, 32].map((at) => ({ at, w: 3.4, z: 1.2, h: 2.6, fill: (q) => clear(s, q, { nx: 2, label: 'pool gallery window' }) })) });
  const top = run(s, 'court three wall', [-13.9, -33.9], [-53.96, -33.9], 10.2, 15.05, cream, 2, { build: 'studStucco', t: 0.4, back: wallPaint, most: 5.8, holes: seq(6).map((i) => ({ at: 4 + i * 6.4, w: 3.2, z: 2.7, h: 1.25, edge: 0.4, fill: (q) => clear(s, q, { nx: 2, label: 'clerestory' }) })) });
  for (const q of top) q.foot.box(0, 0.3, 4.66, q.width, 0.4, 0.34, trim);
  run(s, 'plinth', [-13.9, -33.9], [-13.9, -27.6], -4.4, F, stoneBase, 0, { build: 'concrete', t: 0.4 });
  walls.back.push(...over, ...top);
  const side = [...run(s, 'court three wall', [-13.86, -1.2], [-13.86, -21.2], 14.4, 15.05, cream, 3, { build: 'studStucco', t: 0.3, supports: over }), ...run(s, 'court three wall', [-13.86, -21.2], [-13.86, -33.9], F, 7.6, tan, 0, { build: 'brick', t: 0.4, back: wallPaint, most: 6.5, holes: [{ at: 10, w: 2, z: 4.9, h: 1.6, fill: (q) => clear(s, q, { nx: 1 }) }] }), ...run(s, 'court three wall', [-13.86, -21.2], [-13.86, -33.9], 7.6, 15.05, cream, 1, { build: 'studStucco', t: 0.4, most: 6.5 })];
  walls.back.push(...side);
  // ---- between the two high blocks, facing the fields: a door from the cross corridor at grade
  walls.link.push(...run(s, 'corridor end', [-50.72, -0.98], [-50.72, 5.38], -0.8, U - 0.24, tan, 0, { build: 'brick', t: 0.4, back: cream, holes: [{ at: 3.2, w: 2.2, z: 1.1, h: 2.5, label: 'west door', fill: (q, h) => doorway(q, h) }] }));
  walls.link.push(...run(s, 'corridor end', [-50.72, -0.98], [-50.72, 5.38], U - 0.24, 14.9, tan, 1, { build: 'brick', t: 0.4, back: cream, most: 7, holes: [{ at: 3.2, w: 3.4, z: 1.2, h: 5.6, edge: 1, fill: (q) => clear(s, q, { nx: 1, ny: 3 }) }] }));
  s.place('West corridor door inside', -49.4, 2.2, F); s.place('West corridor door outside', -53, 2.2, 0.6);
  // ---- service yard: the link stands a storey higher here, with a dock door at yard level
  const yard = run(s, 'yard wall', [0.95, -27.6], [-13.85, -27.6], -4.4, F, 'concrete#b2a995', 0, { build: 'concrete', t: 0.4, back: 'block#a9a396', most: 4, holes: [{ at: 5.4, w: 3.4, z: 0.8, h: 3, label: 'dock opening' }, { at: 10.4, w: 1.1, z: 0.8, h: 2.3, label: 'yard door', fill: (q, h) => doorway(q, h, { leaves: 1, glassy: false }) }] });
  { const q = yard.find((v) => v.name.startsWith('dock opening')), f = q.foot; f.box(q.gap.at - q.along, 0, 4.1, 3.6, 0.6, 0.62, steel); for (const k of sides) f.box(q.gap.at - q.along + k * 1.78, 0.24, 2, 0.12, 0.14, 3, 'paint#d7a932'); }
  const y2 = [...run(s, 'yard wall', [0.95, -27.6], [-13.85, -27.6], F, 6.6, tan, 0, { build: 'brick', t: 0.4, back: cream, most: 5, holes: [{ at: 5, w: 2.6, z: 1, h: 1.6, fill: (q) => clear(s, q, { nx: 1 }) }] }), ...run(s, 'yard wall', [0.95, -27.6], [-13.85, -27.6], 6.6, 11.3, tan, 1, { build: 'brick', t: 0.4, back: cream, most: 5 })];
  const y3 = [...run(s, 'yard side', [0.95, -21.2], [0.95, -27.6], -4.2, F, 'concrete#b2a995', 0, { build: 'concrete', t: 0.4 }), ...run(s, 'yard side', [0.95, -21.2], [0.95, -27.6], F, 6.6, tan, 0, { build: 'brick', t: 0.4, back: cream }), ...run(s, 'yard side', [0.95, -21.2], [0.95, -27.6], 6.6, 11.3, tan, 1, { build: 'brick', t: 0.4, back: cream })];
  const high = run(s, 'link end', [2.7, -21.2], [-13.85, -21.2], U - 0.24, 14.9, tan, 1, { build: 'brick', t: 0.4, back: cream, most: 5.6, holes: [{ at: 8.2, w: 3, z: 1.1, h: 4, edge: 0.8, fill: (q) => clear(s, q, { nx: 1, ny: 2 }) }] });
  walls.link.push(...high);
  for (const [a, b] of [[-13.8, -6.4], [-6.4, 0.9]]) s.floor('yard roof', a, -27.6, b, -21.3, 11, 'membrane#9d5c50', 2, { kind: 'roof', build: 'steelDeck', supports: [...y2.slice(-3), ...y3.slice(-2)], need: 0.3 });
  // ---- the south side of the courts, in the steps of the survey, with one service door at grade
  const skin = (a, b, opt = {}) => {
    const L = hypot(b[0] - a[0], b[1] - a[1]); plinth(a, b);
    const n = max(1, Math.round(L / 4)), p = L / n, win = opt.windows !== false && p > 2.6;
    const made = [...run(s, 'south wall', a, b, F - 0.05, U - 0.2, tan, 0, { build: 'brick', t: 0.4, back: wallPaint, holes: opt.low ?? [] }),
      ...run(s, 'south wall', a, b, U - 0.2, 8.2, tan, 1, { build: 'brick', t: 0.4, back: wallPaint, holes: win ? seq(n).filter((i) => !opt.skip?.includes(i)).map((i) => ({ at: (i + 0.5) * p, w: p - 1.3, z: 1.1, h: 2.2, edge: 0.65, fill: (q) => clear(s, q, { nx: 2, ny: 1 }) })) : [] }), ...run(s, 'south wall', a, b, 8.2, 12.3, tan, 2, { build: 'brick', t: 0.4, back: wallPaint })];
    for (const q of made) { const st = q.props.storey, w = q.width; if (st === 0) q.foot.box(0, 0.22, 3.5, w, 0.05, 0.16, brown, 58), q.foot.box(0, 0.22, 3.2, w, 0.05, 0.16, brown, 58); if (st === 2) q.foot.box(0, 0.3, 3.86, w, 0.5, 0.34, trim), q.foot.box(0, 0.34, 4.1, w, 0.64, 0.14, 'seamMetal#d8d1bf'); if (win && st === 1) for (const k of sides) q.foot.box(k * (w / 2 - 0.24), 0.27, 2.2, 0.48, 0.16, 4.4, tan, 60); }
    walls.old.push(...made.filter((q) => q.props.storey > 0));
    return made;
  };
  const P = (i) => ring[(i + 41) % 41];
  skin(P(32), [2.7, -21.2], { windows: false, low: [{ at: 6.6, w: 2.2, z: 0.05, h: 2.6, label: 'service door', fill: (q, h) => doorway(q, h, { glassy: false }) }] });
  s.place('Service door inside', 6.1, -19.8, F); s.place('Service door outside', 6.1, -23.4, 0);
  s.floor('service apron', 3.6, -24.2, 8.8, -21.1, F - 0.02, 'concrete#bfb7a7', 0, { t: 2 }); { const q = s.ramp('Service ramp', [12.6, -22.6, -0.45], [8.8, -22.6, F - 0.02], 2.4, 'concrete#bfb7a7', 0, { t: 0.5 }); void q; }
  skin(P(33), P(32), { windows: false }); skin(P(34), P(33), { windows: false }); skin(P(35), P(34), { windows: false }); skin(P(36), P(35)); skin(P(37), P(36), { windows: false }); skin(P(38), P(37)); skin(P(39), P(38), { windows: false }); skin(P(40), P(39));
  skin(P(0), P(40)); skin(P(1), P(0));
  // ---- the curve, room C above and the roll door for the horses below
  for (let i = 9; i > 1; i--) {
    const a = P(i), b = P(i - 1), L = hypot(b[0] - a[0], b[1] - a[1]), gate = i === 5; plinth(a, b);
    const lowHoles = gate ? [{ at: L / 2, w: 4.2, z: 0.05, h: 3.15, edge: 0.18, label: 'roll door frame' }] : L > 3.4 ? [{ at: L / 2, w: L - 1.3, z: 1, h: 1.9, edge: 0.65, fill: (q) => clear(s, q, { nx: 1 }) }] : [];
    const low = run(s, 'curve wall', a, b, F - 0.05, U - 0.2, tan, 0, { build: 'brick', t: 0.4, back: wallPaint, most: 6, holes: lowHoles });
    if (gate) {
      const q = low[0], c = q.gap.at - q.along;
      for (const k of sides) { const at = turn([c + k * 1.02, 0], q.a, q.p), g = s.panel('roll door', [at[0], at[1], F + 1.57], q.a, [2.02, 3.1, 0.08], 'door', 'rollDoor', 0, { supports: [q], health: 200 }); for (let j = 0; j < 14; j++) g.box(0, 0, -1.44 + j * 0.222, 2.02, j % 2 ? 0.05 : 0.08, 0.22, 'paint#b8b4a8'); s.gates.east.push(g); }
      q.foot.box(c, 0.3, 3.4, 4.5, 0.4, 0.42, trim); for (const k of sides) q.foot.box(c + k * 2.2, 0.26, 0.6, 0.16, 0.16, 1.2, 'paint#d7a932');
    }
    const mid = run(s, 'curve wall', a, b, U - 0.2, 8.2, tan, 1, { build: 'brick', t: 0.4, back: wallPaint, most: 6, holes: L > 2.6 ? [{ at: L / 2, w: L - 0.9, z: 0.7, h: 2.5, edge: 0.45, fill: (q) => clear(s, q, { nx: 1, rows: [0, 0.22, 1] }) }] : [] }), top = run(s, 'curve wall', a, b, 8.2, 12.3, tan, 2, { build: 'brick', t: 0.4, back: wallPaint, most: 6 });
    for (const q of low) q.foot.box(0, 0.22, 3.6, q.width, 0.05, 0.16, brown, 58);
    for (const q of top) { q.foot.box(0, 0.22, 0.3, q.width, 0.05, 0.16, brown, 58); q.foot.box(0, 0.3, 3.86, q.width, 0.5, 0.34, trim); q.foot.box(0, 0.34, 4.1, q.width, 0.64, 0.14, 'seamMetal#d8d1bf'); }
    walls.old.push(...mid, ...top);
  }
  skin(P(10), P(9), { windows: false }); skin(P(11), P(10), { windows: false }); skin(P(12), P(11), { windows: false });
  skin([71.88, 37.36], P(12), { windows: false, low: [{ at: 5.4, w: 2, z: 0.05, h: 2.5, label: 'east stair door', fill: (q, h) => doorway(q, h) }] });
  s.place('East stair door inside', 77.3, 35.6, F); s.place('East stair door outside', 77.3, 39.4, 0.05);
}
