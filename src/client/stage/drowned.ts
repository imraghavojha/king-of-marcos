import * as T from 'three/webgpu';
import type { Vec3 } from '../../shared/types.ts';
import type { ClientContext } from '../core/context.ts';
import { BOX, LAKE, POCKETS, STAGE } from '../../../content/missions/05-still-water/places.ts';
import { render, sceneDistance, surfaceNoise } from '../render/api.ts';
import { pixelNoise } from '../render/gpu.ts';
import { aboveWater } from '../render/under.ts';
import { tsl, type Node } from '../render/tsl.ts';
import { frame } from '../render/uniforms.ts';
import { beamNits, GAP, gapNits, inBeam, inGap, net, roomFrom, roomNumbers, ROOMS, stirred } from '../render/waters.ts';
import { Make, near, sides, type Look } from './things/make.ts';
import { material } from './things/material.ts';

// The theatre under the light, as forty years of water have left it: the inside of its three rooms, their tin from outside, the seats, the
// stage with its rags, and what grows there. Only for the eye. What stops a swimmer is in content/missions/05-still-water/house.ts.
// Everything is in the theatre's own metres: x runs across it, +z is the stage, y = 0 the surface of the lake.

const { Fn, attribute, cameraViewMatrix, float, mix, normalView, normalLocal, positionLocal, positionWorld, smoothstep, vec2, vec3, vec4 } = tsl;
const TOP = 1.15, FOOT = -1.65, SKIN = 0.012;

// ---- What things are made of
const stuff = (of: Look['of'], c: Look['c'], under: number, wear: Look['wear'] = 0.3, edge = 0.5, more: Partial<Look> = {}): Look => ({ of, c, under, underMetal: 0, wear, edge, ...more });
const iron = stuff('metal', 0x2b2622, 0x5a2f18, 0.55, 0.6, { rough: 0.7 }), brass = stuff('metal', 0x6d5a2c, 0x2f4a3a, 0.45, 0.4, { rough: 0.45 }), enamel = stuff('lacquer', 0x4a5a50, 0x4a2a18, 0.42, 0.8);
const velvet = stuff('cloth', 0x3c1713, 0x1f2416, 0.5, 0.6), plank = stuff('wood', 0x3a3226, 0x1f2114, 0.4, 0.4), slat = stuff('wood', 0x54452f, 0x2a2518, 0.35, 0.5), rope = stuff('cloth', 0x6a5a3e, 0x33301f, 0.35, 0.3), black = stuff('rubber', 0x16171a, 0x2a2c22, 0.2, 0.2);
const sack = stuff('cloth', 0x5a5340, 0x2c2d1c, 0.4, 0.4), glass = stuff('glass', 0xb9c2b4, 0x4a4f3c, 0.25, 0.2), shell = stuff('scenic', (x, y, z) => (Math.sin(Math.atan2(x, z) * 26) > 0 ? 0xa99683 : 0x8a7466), 0x3e4a30, 0.42, 0.5);
const hash = (n: number): number => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

// ---- Walls
/** Lining of the rooms and the tin outside. `wall`: metres along it, height over the lake, what it is made of, 1 for a ceiling. `mid`: the middle of its room. */
interface Shell { position: number[]; normal: number[]; wall: number[]; mid: number[]; index: number[] }
/** 0 painted boards, 1 bare planks under old paint, 2 tiles, 3 tin from outside. */
type Kind = 0 | 1 | 2 | 3;
function quad(s: Shell, corners: [Vec3, Vec3, Vec3, Vec3], n: Vec3, wall: [number, number][], kind: Kind, roof: number, mid: readonly [number, number]): void {
  const k = s.position.length / 3;
  corners.forEach((c, i) => { s.position.push(...c); s.normal.push(...n); s.wall.push(wall[i][0], wall[i][1], kind, roof); s.mid.push(mid[0], mid[1]); });
  const [a, b, c] = corners.map((p) => new T.Vector3(...p)), turned = b.clone().sub(a).cross(c.clone().sub(a)).dot(new T.Vector3(...n)) > 0;
  s.index.push(...(turned ? [k, k + 1, k + 2, k, k + 2, k + 3] : [k, k + 2, k + 1, k, k + 3, k + 2]));
}
function shells(): Shell {
  const s: Shell = { position: [], normal: [], wall: [], mid: [], index: [] };
  POCKETS.forEach(([x, z], i) => {
    const kind = i as Kind, mid = [x, z] as const, h = BOX - SKIN, o = BOX + 0.16 + SKIN, roof = TOP - SKIN, brow = 1.25 + SKIN;
    let along = i * 17;
    for (const [nx, nz] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) {
      // Seen from inside: the wall at -n, looking at n.
      const at = (side: number, r: number, y: number): Vec3 => [x - nx * r + nz * side * r, y, z - nz * r - nx * side * r];
      quad(s, [at(-1, h, FOOT), at(1, h, FOOT), at(1, h, roof), at(-1, h, roof)], [nx, 0, nz], [[along, FOOT], [along + 2 * h, FOOT], [along + 2 * h, roof], [along, roof]], kind, 0, mid);
      quad(s, [at(-1, o, FOOT), at(1, o, FOOT), at(1, o, brow), at(-1, o, brow)], [-nx, 0, -nz], [[along, FOOT], [along + 2 * o, FOOT], [along + 2 * o, brow], [along, brow]], 3, 0, mid);
      // Its lower edge, seen by whoever comes up from below.
      quad(s, [at(-1, h, FOOT - 0.002), at(1, h, FOOT - 0.002), at(1, o, FOOT - 0.002), at(-1, o, FOOT - 0.002)], [0, -1, 0], [[along, FOOT], [along + 2 * h, FOOT], [along + 2 * h, FOOT], [along, FOOT]], 3, 0, mid);
      along += 3.7;
    }
    quad(s, [[x - h, roof, z - h], [x + h, roof, z - h], [x + h, roof, z + h], [x - h, roof, z + h]], [0, -1, 0], [[0, 0], [2 * h, 0], [2 * h, 2 * h], [0, 2 * h]], kind, 1, mid);
    // A low roof with a ridge. The lid of the box is under it.
    const e = o + 0.13, up = 0.3 + 0.07 * i, low = brow - 0.05, slope = Math.hypot(e, up), ny = e / slope, nn = up / slope;
    for (const d of sides) {
      const flat = i === 1, p = (a: number, b: number, y: number): Vec3 => (flat ? [x + b, y, z + a] : [x + a, y, z + b]);
      quad(s, [p(d * e, -e, low), p(d * e, e, low), p(0, e, low + up), p(0, -e, low + up)], flat ? [0, ny, d * nn] : [d * nn, ny, 0], [[0, 9], [2 * e, 9], [2 * e, 9 + slope], [0, 9 + slope]], 3, 1, mid);
      quad(s, [p(d * e, -e, low - 0.004), p(d * e, e, low - 0.004), p(0, e, low + up - 0.004), p(0, -e, low + up - 0.004)], flat ? [0, -ny, -d * nn] : [-d * nn, -ny, 0], [[0, 9], [2 * e, 9], [2 * e, 9 + slope], [0, 9 + slope]], 3, 1, mid);
      const g = (a: number, y: number): Vec3 => p(a, d * o, y), k = s.position.length / 3;
      [g(-o, brow - 0.02), g(o, brow - 0.02), g(0, low + up - 0.01)].forEach((c, j) => { s.position.push(...c); s.normal.push(...(flat ? [d, 0, 0] : [0, 0, d])); s.wall.push([0, 2 * o, o][j], [1.2, 1.2, 1.2 + up][j], 3, 0); s.mid.push(...mid); });
      const front = flat ? d < 0 : d > 0; s.index.push(k, front ? k + 1 : k + 2, front ? k + 2 : k + 1);
    }
  });
  return s;
}
/** One material for all of it. The water is in it: what is soaked, the brown lines of other years, what grows at the edge, and the light that comes back from it. */
function wallMaterial(): T.MeshStandardNodeMaterial {
  const m = new T.MeshStandardNodeMaterial(), wall: Node = attribute('wall', 'vec4'), mid: Node = attribute('mid', 'vec2'), t = frame.time;
  const u = wall.x, y = wall.y, kind = wall.z, roof = wall.w.greaterThan(0.5), at = wall.xy, l = positionLocal.xz.sub(mid);
  const is = (k: number): Node => kind.sub(k).abs().lessThan(0.5);
  const big = surfaceNoise(at.mul(0.21).add(kind.mul(0.37))), mean = surfaceNoise(at.mul(0.93).add(kind.mul(0.71))), fine = surfaceNoise(at.mul(4.7)), runs = surfaceNoise(vec2(u.mul(0.83), y.mul(0.052).add(kind.mul(0.19))));
  // Height over the water, with the uneven edge that things soak up to. A ceiling and the roof outside count as high.
  const high = roof.select(float(2), y), ragged = high.add(mean.g.sub(0.5).mul(0.13)).add(runs.g.sub(0.5).mul(0.12));

  const cell = at.div(0.152), tile = cell.fract().sub(0.5).abs(), which = surfaceNoise(cell.floor().mul(0.0371).add(0.017)).level(0), joint = smoothstep(0.468, 0.49, tile.x.max(tile.y));
  const lost = smoothstep(0.66, 0.68, which.b.mul(0.6).add(big.r.mul(0.5))), board = u.div(kind.lessThan(0.5).select(0.115, 0.19)), plankAt = surfaceNoise(board.floor().mul(vec2(0.0533, 0.0917)).add(0.013)).level(0), seam = smoothstep(0.455, 0.49, board.fract().sub(0.5).abs());
  const grain = surfaceNoise(vec2(u.mul(5.1), y.mul(0.31)).add(plankAt.rg));
  const peeled = smoothstep(0.5, 0.56, mean.g.mul(0.55).add(big.r.mul(0.42)).add(fine.b.mul(0.14)).add(smoothstep(0.55, 0.05, high).mul(0.14)).add(is(1).select(0.09, 0)));
  const waves = u.mul(2 * Math.PI / 0.076).sin();

  const colour = Fn(() => {
    const wood = mix(vec3(0.115, 0.088, 0.06), vec3(0.2, 0.165, 0.12), grain.g).mul(plankAt.r.mul(0.7).add(0.6));
    const paint = mix(is(1).select(vec3(0.2, 0.235, 0.225), vec3(0.075, 0.12, 0.1)), vec3(0.36, 0.335, 0.255), smoothstep(0.548, 0.556, roof.select(float(0), high))).mul(plankAt.g.mul(0.3).add(0.85));
    const boards = mix(paint, wood, peeled).mul(seam.mul(-0.72).add(1));
    const glaze = mix(vec3(0.37, 0.43, 0.385), vec3(0.47, 0.47, 0.41), which.r).mul(which.g.mul(0.35).add(0.82)).mul(smoothstep(0.555, 0.57, fine.a).mul(-0.2).add(1));
    const tiles = mix(mix(glaze, vec3(0.12, 0.11, 0.085), joint), vec3(0.15, 0.135, 0.11).mul(fine.g.mul(0.6).add(0.7)), lost);
    const rust = smoothstep(0.46, 0.62, mean.g.mul(0.5).add(big.r.mul(0.3)).add(runs.a.mul(0.28))), tin = mix(vec3(0.17, 0.215, 0.21).mul(big.g.mul(0.5).add(0.75)), mix(vec3(0.13, 0.055, 0.025), vec3(0.23, 0.115, 0.05), fine.g), rust).mul(waves.mul(0.14).add(0.92));
    const c = kind.greaterThan(2.5).select(tin, is(2).and(roof.not()).select(tiles, boards)).toVar();
    // Rain and forty summers have run down from the lid.
    c.mulAssign(mix(vec3(1), vec3(0.5, 0.42, 0.3), smoothstep(0.54, 0.7, runs.a.mul(0.7).add(runs.g.mul(0.35))).mul(0.75)));
    // The lake stood higher in other years and has drawn a line every time.
    for (const [h, much] of [[0.19, 0.75], [0.3, 0.5], [0.47, 0.62], [0.74, 0.3]] as const) {
      const d = high.add(runs.g.sub(0.5).mul(0.03)).add(fine.g.sub(0.5).mul(0.012)).sub(h);
      c.mulAssign(mix(vec3(1), vec3(0.4, 0.31, 0.19), d.div(0.007).pow(2).negate().exp().mul(much).add(smoothstep(-0.16, 0, d).mul(d.lessThan(0).select(1, 0)).mul(much * 0.42)).clamp()));
    }
    c.mulAssign(mix(vec3(1), vec3(0.9, 0.95, 0.72), smoothstep(0.62, 0.1, ragged)));
    const soaked = smoothstep(0.17, 0.085, ragged); c.mulAssign(soaked.mul(-0.6).add(1));
    // Slime at the edge, a beard below it, and further down the pale dust of the lake on every ledge.
    const green = smoothstep(0.1, -0.015, ragged.add(fine.b.sub(0.5).mul(0.05))).mul(smoothstep(0.32, 0.55, mean.r.add(0.12))).toConst();
    const beard = mix(vec3(0.045, 0.062, 0.018), vec3(0.085, 0.092, 0.036), fine.g).mul(runs.r.mul(0.7).add(0.55));
    c.assign(mix(c, beard, green.mul(high.lessThan(0).select(0.9, 0.78))));
    c.assign(mix(c, vec3(0.16, 0.155, 0.11), smoothstep(-0.25, -1.3, high).mul(smoothstep(0.45, 0.6, mean.b.mul(0.5).add(big.g.mul(0.5)))).mul(0.5)));
    // Mould where the lid sweats.
    c.assign(mix(c, vec3(0.03, 0.034, 0.026), smoothstep(0.55, 0.68, mean.g.mul(0.6).add(fine.g.mul(0.3)).add(roof.select(l.abs().x.max(l.abs().y).div(BOX).pow(6).mul(0.3), smoothstep(0.75, 1.15, high).mul(0.16)))).mul(kind.lessThan(2.5).select(0.8, 0.35))));
    return c;
  })().toVar('wallColour');
  m.colorNode = colour;
  const film = smoothstep(0.034, 0.012, high.sub(stirred(positionWorld.xz).x).sub(surfaceNoise(vec2(u.mul(0.4), t.mul(0.031))).level(0).g.sub(0.5).mul(0.035)));
  m.roughnessNode = mix(is(2).and(roof.not()).select(mix(0.24, 0.85, joint.max(lost)), kind.greaterThan(2.5).select(0.6, mix(0.5, 0.85, peeled))).add(fine.g.sub(0.5).mul(0.2)), 0.2, smoothstep(0.17, 0.085, ragged).mul(0.8)).sub(film.mul(0.12)).clamp(0.06, 1);
  m.metalnessNode = float(0);
  // Bumps as a tilt of the surface, along the wall and up it.
  const bump = Fn(() => {
    const across = is(2).and(roof.not()).select(which.r.sub(0.5).mul(0.05).add(joint.mul(cell.x.fract().sub(0.5).sign()).mul(0.5)), kind.greaterThan(2.5).select(u.mul(2 * Math.PI / 0.076).cos().mul(0.55), seam.mul(board.fract().sub(0.5).sign()).mul(0.5))).add(fine.r.sub(0.5).mul(0.22));
    const upward = is(2).and(roof.not()).select(which.g.sub(0.5).mul(0.05).add(joint.mul(cell.y.fract().sub(0.5).sign()).mul(0.5)), float(0)).add(fine.g.sub(0.5).mul(0.22)).add(mean.g.sub(0.5).mul(peeled.mul(peeled.oneMinus())).mul(1.6));
    const n = normalLocal.toConst(), side = n.y.abs().greaterThan(0.6).select(vec3(1, 0, 0), vec3(n.z, 0, n.x.negate())), up = n.y.abs().greaterThan(0.6).select(vec3(0, 0, 1), vec3(0, 1, 0));
    // Under water nothing glints: joints and paint are full of slime.
    const calm = film.mul(0.8).oneMinus().mul(smoothstep(-0.3, 0, high).mul(0.8).add(0.2)), local = n.add(side.mul(across).mul(calm)).add(up.mul(upward).mul(calm)).normalize(), c = Math.cos(STAGE), s = Math.sin(STAGE);
    return cameraViewMatrix.mul(vec4(local.x.mul(c).add(local.z.mul(s)), local.y, local.z.mul(c).sub(local.x.mul(s)), 0)).xyz.normalize();
  });
  m.normalNode = bump();
  // Day falls through the gap in the lid onto the water and comes back from it as a moving net, up the walls and over the ceiling. Below, the same light goes on down.
  m.emissiveNode = Fn(() => {
    const from = vec2(GAP.x, GAP.z), rise = roof.select(float(TOP), y.max(0)), size = 4 * GAP.half[0] * GAP.half[1];
    // Whoever moves in the water moves the lines on the walls.
    const wave = stirred(positionWorld.xz).yz, sheet = roof.select(l, vec2(u, y.mul(1.25))), apart = vec3(l.x.sub(from.x), rise.add(0.1), l.y.sub(from.y)), far = apart.dot(apart).add(0.3), slant = apart.y.div(far.sqrt());
    const back = gapNits().mul(size).div(far).mul(slant.mul(0.75).add(0.25)).mul(net(sheet.add(wave.mul(1.4)), 1.15, 0.3)).mul(roof.select(3.4, 2.6)).mul(vec3(0.94, 1, 0.9));
    const sunk = y.negate().max(0), drop = vec3(l.x.sub(from.x), sunk.add(TOP), l.y.sub(from.y)), way = drop.dot(drop);
    const down = gapNits().mul(size).div(way).mul(drop.y.div(way.sqrt())).mul(net(vec2(u, y), 0.9)).mul(2).mul(vec3(0.42, 0.16, 0.2).mul(sunk).negate().exp());
    const light = roof.select(back, y.greaterThan(0).select(back, down)).mul(kind.lessThan(2.5).select(1, 0));
    return colour.mul(light).div(Math.PI).add(gapNits().mul(roof.and(kind.lessThan(2.5)).select(inGap(l), 0)));
  })();
  m.name = 'Drowned walls'; m.userData.lean = { color: 0x6b6a58 };
  return m;
}

// ---- Things in the rooms. x and z from the middle of the room, y over the water. Nothing reaches further into it than two hands.
/** Rope over a peg: a coil that hangs. */
function coil(m: Make, at: Vec3, r: number, seed: number): void {
  for (let i = 0; i < 4; i++) { const w = r * (0.8 + 0.12 * i), k = hash(seed + i) - 0.5; m.tube(rope, Array.from({ length: 9 }, (_, j): Vec3 => { const a = j / 8 * Math.PI * 2; return [at[0] + Math.sin(a) * w * 0.42 + k * 0.03, at[1] - w * (1 - Math.cos(a)) * (1.15 + k * 0.2), at[2] + 0.012 * i]; }), 0.017, 5, 16); }
}
/** A stage lamp on its yoke: tin can with a ribbed lens and four doors. It looks along -z before it is turned. */
function spot(m: Make, at: Vec3, turn: Vec3, lens = glass): void {
  m.at(at, turn, () => {
    m.at([0, 0, 0], [Math.PI / 2, 0, 0], () => { m.turn(enamel, [0, 0, 0], [[0.03, -0.13], [0.075, -0.12], [0.085, -0.02], [0.085, 0.1]], 12); m.turn(lens, [0, 0, 0], [[0.078, 0.092], [0.05, 0.106], [0.001, 0.112]], 12); });
    for (const [a, b] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) m.box(iron, [a * 0.115, b * 0.115, -0.135], [a ? 0.09 : 0.13, b ? 0.09 : 0.13, 0.003], [b * 0.6, -a * 0.6, 0], 0);
    for (const s of sides) m.rod(iron, [s * 0.095, 0, 0], [s * 0.095, 0.17, 0.02], 0.014); m.rod(iron, [-0.1, 0.17, 0.02], [0.1, 0.17, 0.02], 0.014); m.rod(iron, [0, 0.17, 0.02], [0, 0.24, 0.02], 0.02);
  });
}
/** A sheet of paper that got wet and dried many times. `paint` from -0.5 to 0.5 across and 0 to 1 upwards. */
function scrap(m: Make, at: Vec3, turn: Vec3, w: number, h: number, paint: (x: number, y: number) => number, seed: number, nu = 6, nv = 8): void {
  const look: Look = stuff('paper', (x, y) => paint(x / w, y / h), 0x8d8468, (x, y) => 0.32 + 0.5 * Math.max(0, 0.42 - y / h) + 0.14 * hash(Math.floor(x * 40) + Math.floor(y * 40) * 7 + seed), 0.4);
  m.at(at, turn, () => m.sheet(look, nu, nv, (u, v) => {
    const x = (u - 0.5) * w, torn = v < 0.02 ? 0.05 * hash(Math.round(u * 20) + seed) * h : 0, curl = Math.max(0, 0.3 - v) ** 2 * (0.5 + 0.6 * Math.sin(u * 3 + seed)) + (u > 0.8 && v > 0.8 ? (u - 0.8) * (v - 0.8) * 1.6 : 0);
    return [x, v * h + torn, 0.006 + 0.004 * Math.sin(u * 17 + v * 5 + seed) + 0.005 * Math.sin(v * 21 + seed) + curl];
  }));
}
/** Pages with print on them. They have a mesh of their own, since letters need more than a colour per corner. */
const PAGES = ['show', 'hours', 'cues'] as const; type Page = (typeof PAGES)[number];
const papers = { position: [] as number[], uv: [] as number[], index: [] as number[] };
/** A sheet of paper that got wet and dried many times: loose at the lower edge, one corner off the wall. */
function poster(m: Make, at: Vec3, turn: Vec3, w: number, h: number, page: Page, seed: number, nu = 16, nv = 20): void {
  m.at(at, turn, () => {
    const first = papers.position.length / 3, p = new T.Vector3(), column = PAGES.indexOf(page);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv, torn = v === 0 ? 0.045 * hash(i + seed) * h : 0, curl = Math.max(0, 0.3 - v) ** 2 * (0.5 + 0.6 * Math.sin(u * 3 + seed)) + (u > 0.8 && v > 0.8 ? (u - 0.8) * (v - 0.8) * 1.6 : 0);
      p.set((u - 0.5) * w, v * h + torn, 0.006 + 0.004 * Math.sin(u * 17 + v * 5 + seed) + 0.005 * Math.sin(v * 21 + seed) + curl).applyMatrix4(m.here); papers.position.push(p.x, p.y, p.z); papers.uv.push((column + 0.004 + u * 0.992) / PAGES.length, v + torn / h);
      if (i && j) { const k = first + j * (nu + 1) + i; papers.index.push(k - nu - 2, k - nu - 1, k, k - nu - 2, k, k - 1); }
    }
  });
}
/** The three pages, side by side, 1024 by 1448 each. */
function print(g: CanvasRenderingContext2D): void {
  const W = 1024, H = 1448, text = (s: string, x: number, y: number, size: number, color: string, font = 'Georgia, serif', wide = 860, weight = 'bold'): void => { g.font = `${weight} ${size}px ${font}`; g.fillStyle = color; g.textAlign = 'center'; g.fillText(s, x, y, wide); };
  const page = (n: number, color: string, draw: () => void): void => { g.save(); g.beginPath(); g.rect(n * W, 0, W, H); g.clip(); g.translate(n * W, 0); g.fillStyle = color; g.fillRect(0, 0, W, H); draw(); g.restore(); };
  page(0, '#b8ab86', () => {
    const sea = g.createLinearGradient(0, 330, 0, 1220); sea.addColorStop(0, '#6f9a8c'); sea.addColorStop(0.35, '#2f6f70'); sea.addColorStop(1, '#173f49'); g.fillStyle = sea; g.fillRect(64, 64, W - 128, H - 128);
    g.fillStyle = '#c9b06a'; g.beginPath(); g.arc(690, 520, 215, 0, 7); g.fill(); g.strokeStyle = 'rgba(214,226,196,.42)'; g.lineWidth = 9;
    for (let i = 0; i < 9; i++) { g.beginPath(); for (let x = 64; x <= 960; x += 16) { const y = 640 + i * 66 + 15 * Math.sin(x / 62 + i * 1.9); if (x === 64) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke(); }
    // Hair, arms, back and a tail that swings to the right.
    g.fillStyle = '#6d3a1f'; g.beginPath(); g.moveTo(470, 470); g.bezierCurveTo(330, 440, 300, 640, 250, 760); g.bezierCurveTo(360, 740, 430, 700, 480, 610); g.fill();
    g.strokeStyle = '#b98d6e'; g.lineCap = 'round'; g.lineWidth = 40; g.beginPath(); g.moveTo(500, 640); g.quadraticCurveTo(620, 560, 742, 420); g.stroke(); g.lineWidth = 36; g.beginPath(); g.moveTo(470, 650); g.quadraticCurveTo(360, 720, 330, 850); g.stroke();
    g.fillStyle = '#c0957a'; g.beginPath(); g.moveTo(440, 620); g.bezierCurveTo(500, 590, 560, 610, 556, 680); g.bezierCurveTo(548, 760, 520, 800, 540, 860); g.lineTo(420, 860); g.bezierCurveTo(430, 780, 400, 700, 440, 620); g.fill(); g.beginPath(); g.ellipse(492, 530, 52, 66, 0.15, 0, 7); g.fill();
    g.fillStyle = '#6d3a1f'; g.beginPath(); g.ellipse(474, 502, 64, 52, -0.4, 2.6, 6.6); g.fill(); g.fillStyle = '#a8452c'; g.beginPath(); g.ellipse(490, 700, 74, 32, 0.05, 0, 7); g.fill();
    g.fillStyle = '#25665a'; g.beginPath(); g.moveTo(412, 850); g.bezierCurveTo(400, 1010, 520, 1090, 700, 1090); g.bezierCurveTo(780, 1092, 830, 1050, 880, 960); g.bezierCurveTo(890, 1060, 880, 1110, 930, 1180); g.bezierCurveTo(840, 1190, 780, 1160, 700, 1150); g.bezierCurveTo(560, 1150, 560, 960, 548, 850); g.fill();
    g.strokeStyle = 'rgba(160,190,140,.5)'; g.lineWidth = 4; for (let i = 0; i < 40; i++) { const t = i / 40, x = 470 + 300 * t * t, y = 880 + 260 * Math.sqrt(t); g.beginPath(); g.arc(x + (i % 3) * 18 - 18, y - 20 + (i % 2) * 16, 13, 0.2, 2.9); g.stroke(); }
    g.lineWidth = 5; g.strokeStyle = '#d6dcc0'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(770 - i * 9 + 16 * Math.sin(i * 2), 380 - i * 27, 9 + (i % 3) * 4, 0, 7); g.stroke(); }
    text('MERMAIDS', W / 2, 232, 158, '#a23c25'); text('of the', 236, 318, 62, '#ddd2a8', 'Georgia, serif', 300, 'italic'); text('SPRINGS', 590, 330, 104, '#ddd2a8'); text('THE ONLY SUBMARINE THEATRE IN TEXAS', W / 2, 1290, 44, '#ddd2a8', 'Arial, sans-serif', 820); text('every day 11 · 1 · 3 · 5', W / 2, 1352, 46, '#c9b06a', 'Georgia, serif', 820, 'italic');
  });
  page(1, '#b3a784', () => {
    g.strokeStyle = '#7e2f22'; g.lineWidth = 14; g.strokeRect(58, 58, W - 116, H - 116); g.lineWidth = 4; g.strokeRect(82, 82, W - 164, H - 164);
    text('TODAY', W / 2, 270, 210, '#7e2f22'); text('AT THE SUBMARINE THEATRE', W / 2, 360, 58, '#38352c', 'Arial, sans-serif', 800);
    for (const [i, [when, what]] of [['11:00', 'Breakfast under water'], ['1:00', 'The swimming pig'], ['3:00', 'Mermaids of the springs'], ['5:00', 'The witch in the lamp'], ['7:30', 'Closed for low water']].entries()) { g.textAlign = 'left'; g.fillStyle = '#7e2f22'; g.font = 'bold 74px Georgia, serif'; g.fillText(when, 122, 520 + i * 134); g.fillStyle = '#38352c'; g.font = 'italic 52px Georgia, serif'; g.fillText(what, 350, 516 + i * 134, 560); g.fillRect(122, 544 + i * 134, 780, 3); }
    text('Do not tap on the glass.', W / 2, 1240, 62, '#38352c', 'Georgia, serif', 800, 'italic'); text('ADULTS $4 · CHILDREN $2', W / 2, 1330, 52, '#7e2f22', 'Arial, sans-serif', 800);
  });
  page(2, '#b9b092', () => {
    const lines = ['CUES, SHOW 3', '', 'Q1   house to half', 'Q2   house out, blue wash up', 'Q3   hoses open, count of four', 'Q4   curtain. WAIT for the bubbles', 'Q5   shell opens on the drum', 'Q6   Dolores breathes, stage left', 'Q7   tail light, slow', 'Q8   if she does not come up: Q9', 'Q9   white, everything, curtain', '', 'air is checked TWICE', 'sign here ________________'];
    g.textAlign = 'left'; g.fillStyle = '#43424a'; lines.forEach((line, i) => { g.font = `${i === 0 || i === 12 ? 'bold ' : ''}46px "Courier New", monospace`; g.fillText(line, 96, 190 + i * 82, 850); });
    g.strokeStyle = '#7e2f22'; g.lineWidth = 6; g.beginPath(); g.ellipse(420, 752, 380, 48, -0.03, 0, 7); g.stroke();
  });
}
function paperMaterial(): T.MeshStandardNodeMaterial {
  const m = new T.MeshStandardNodeMaterial({ side: T.DoubleSide, roughness: 0.82 }), at: Node = tsl.uv(); m.name = 'Posters';
  if (typeof document === 'undefined') return m;
  const c = document.createElement('canvas'); c.width = 3072; c.height = 1448; print(c.getContext('2d')!);
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
  // Soaked from below, dried, soaked again: brown edges where the water stopped, spots of mould, ink that has run a little.
  const u = vec2(at.x.mul(3), at.y), big = surfaceNoise(u.mul(0.33).add(0.21)), fine = surfaceNoise(u.mul(1.7)), run = surfaceNoise(vec2(u.x.mul(1.9), u.y.mul(0.09))), low = u.y.fract().add(big.g.sub(0.5).mul(0.5)).toVar();
  const bled = tsl.texture(map, at.add(vec2(0, smoothstep(0.5, 0.1, low).mul(run.b.sub(0.4)).mul(0.03)))).rgb;
  const line = (h: number): Node => low.sub(h).div(0.016).pow(2).negate().exp();
  const ink = mix(bled, vec3(0.33, 0.28, 0.17), smoothstep(0.62, 0.2, low).mul(0.42).add(smoothstep(0.55, 0.7, big.r).mul(0.3)));
  const mould = smoothstep(0.56, 0.7, fine.g.mul(0.5).add(big.b.mul(0.35)).add(smoothstep(0.5, 0, low).mul(0.2)));
  m.colorNode = ink.mul(line(0.36).mul(0.4).add(line(0.58).mul(0.28)).oneMinus()).mul(mould.mul(-0.72).add(1)).mul(fine.b.mul(0.3).add(0.8)).mul(0.82);
  // Eaten through in places, from the lower edge upwards.
  m.maskNode = fine.r.mul(0.6).add(big.g.mul(0.4)).lessThan(mix(float(0.46), float(0.76), smoothstep(0, 0.2, u.y)));
  m.userData.lean = { color: 0x8d8468 };
  return m;
}

/** The show as they painted it: sea, sun, somebody with a tail. */
const mermaid = (x: number, y: number): number => {
  if (Math.abs(x) > 0.455 || y < 0.03 || y > 0.97) return 0xa9a083;
  if (y > 0.79 && y < 0.92 && Math.abs(x) < 0.38 && Math.sin(x * 47) > -0.55 && Math.abs(y - 0.855 - 0.03 * Math.cos(x * 5)) < 0.034) return 0xa8452c;
  if (y > 0.07 && y < 0.17 && Math.abs(x) < 0.33 && Math.sin(x * 70 + Math.floor(y * 30)) > -0.35 && Math.sin(y * 125) > 0) return 0xb9ad86;
  const t = (y - 0.24) / 0.46, middle = 0.13 * Math.sin(t * 3.6) - 0.04;
  if (t > 0 && t < 1) {
    const wide = t < 0.16 ? 0.15 - t * 0.72 : t < 0.55 ? 0.035 + (t - 0.16) * 0.12 : t < 0.8 ? 0.075 : 0;
    if (Math.abs(x - middle) < wide) return t < 0.55 ? (Math.sin(t * 90) * Math.sin(x * 120) > 0 ? 0x2f7a66 : 0x225a55) : 0xb8937a;
    if (Math.hypot(x - middle - 0.01, (y - 0.64) * 0.72) < 0.05) return 0xb8937a;
    if (Math.hypot(x - middle + 0.04, (y - 0.66) * 0.6) < 0.085) return 0x7a4422;
  }
  return Math.hypot(x - 0.16, (y - 0.6) * 1.25) < 0.21 ? 0xb39a55 : Math.sin(y * 40 + Math.sin(x * 9) * 1.5) > 0.75 ? 0x4b8583 : 0x2d5e66;
};
const bill = (x: number, y: number): number => (Math.abs(x) > 0.44 || y < 0.05 || y > 0.95 ? 0x9a9072 : y > 0.68 && y < 0.88 && Math.sin(x * 38) > -0.4 ? 0x7e2f22 : y < 0.6 && Math.sin(y * 62) > 0.35 && Math.sin(x * 90 + Math.floor(y * 20) * 2.1) > -0.6 ? 0x38352c : 0xa89c78);
const typed = (x: number, y: number): number => (Math.abs(x) < 0.4 && y > 0.08 && y < 0.93 && Math.sin(y * 95) > 0.45 && x < 0.38 * hash(Math.floor(y * 15.1)) && Math.sin(x * 130) > -0.5 ? 0x4a4a4c : 0xb0a88c);

/** Clothes on a hanger: the shoulders carry them, below they fall in folds that grow towards the hem. The hook is at the origin, the front looks along z. */
function garment(m: Make, l: Look, { shoulder, waist, hip, hem, long, sleeve, puff, folds, seed }: { shoulder: number; waist: number; hip: number; hem: number; long: number; sleeve: number; puff: number; folds: number; seed: number }): void {
  m.tube(iron, [[0.004, 0.085, 0], [0.03, 0.1, 0], [0.03, 0.065, 0], [0, 0.045, 0], [0, 0.005, 0]], 0.006, 5, 14); for (const s of sides) m.tube(slat, [[0, 0.005, 0], [s * shoulder * 0.5, -0.02, 0], [s * shoulder * 0.93, -0.065, 0]], 0.018, 6, 6);
  // Half the width and half the depth, by the share of the way down.
  const line = [[0, 0.062, 0.045], [0.018, 0.085, 0.052], [0.045, shoulder * 0.72, 0.058], [0.075, shoulder * 0.98, 0.066], [0.12, shoulder, 0.078], [0.26, shoulder * 0.92, 0.088], [0.42, waist, 0.074], [0.56, hip, 0.09], [0.78, (hip + hem) / 2, 0.1], [1, hem, 0.115]] as const;
  const at = (t: number): [number, number] => { let i = 1; while (i < line.length - 1 && line[i][0] < t) i++; const [a, b] = [line[i - 1], line[i]], k = (t - a[0]) / (b[0] - a[0]), q = k * k * (3 - 2 * k); return [a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q]; };
  const drape = (inside: number) => (u: number, v: number): Vec3 => {
    const a = (inside ? 1 : -1) * u * Math.PI * 2, t = v ** 0.8, [w, d] = at(t), deep = Math.max(0, t - 0.1) ** 1.25;
    const fold = 0.85 * Math.sin(a * folds + seed + 1.4 * Math.sin(a * 2 + seed)) + 0.5 * Math.sin(a * (folds - 3) + seed * 2 + t * 2), pull = 0.012 * Math.sin(a * 5 + t * 26 + seed) * Math.exp(-(((t - 0.42) / 0.1) ** 2));
    const r = 1 + deep * 0.2 * fold - inside * 0.05, ragged = v === 1 ? 0.05 * hash(Math.floor(u * 40) + seed) : 0;
    return [Math.cos(a) * w * r + 0.03 * Math.sin(t * 3 + seed) * t, -t * long + ragged - 0.004 * fold * deep, Math.sin(a) * (d * r + deep * 0.03 * fold + pull) + 0.02 * Math.sin(t * 5 + seed)];
  };
  m.sheet(l, 72, 30, drape(0), 'u'); m.sheet(l, 40, 12, drape(1), 'u');
  // Sleeves hang from the shoulder, empty, a little to the front, and are flat where nobody's arm is.
  for (const s of sides) m.sheet(l, 22, 16, (u, v) => {
    const a = -s * u * Math.PI * 2, top = [s * shoulder * 0.93, -0.075 * long - 0.012], out = 0.035 * Math.sin(v * Math.PI * 0.8) + 0.02 * v, r = (0.066 * (1 - 0.18 * v) + (v < 0.35 ? 0.03 * (puff - 1) * Math.sin(v / 0.35 * Math.PI) : 0)) * (1 + 0.1 * Math.sin(a * 4 + v * 9 + seed) * v + 0.07 * Math.sin(v * 30 + a * 2) * Math.exp(-(((v - 0.55) / 0.14) ** 2)));
    return [top[0] + s * (out + Math.cos(a) * r * (0.72 - 0.2 * v)), top[1] - v * sleeve - 0.03 * (1 - v) * s * Math.cos(a) * -s + 0.0 * a, 0.05 * v * v + Math.sin(a) * r];
  }, 'u');
}

function lampBox(m: Make): void {
  const w = BOX - SKIN - 0.002;
  // Dimmers: two rows of handles that nobody will pull again, and the big switch.
  m.at([-w, 0, -0.15], [0, Math.PI / 2, 0], () => {
    m.box(enamel, [0, 0.66, 0.055], [1.02, 0.56, 0.11]); m.box(iron, [0, 0.66, 0.113], [0.94, 0.48, 0.008]);
    for (const r of [0, 1]) for (let i = 0; i < 6; i++) { const x = -0.38 + i * 0.125, y = 0.78 - r * 0.24, k = (hash(i + r * 7) - 0.5) * 0.14; m.box(black, [x, y, 0.118], [0.014, 0.17, 0.004], [0, 0, 0], 0); m.rod(brass, [x, y + k, 0.115], [x, y + k, 0.165], 0.012); m.box(black, [x, y + k, 0.172], [0.045, 0.026, 0.026], [0, 0, 0], 0.008); m.box(brass, [x, y - 0.103, 0.119], [0.05, 0.016, 0.003], [0, 0, 0], 0); }
    m.box(black, [0.4, 0.66, 0.125], [0.12, 0.3, 0.018]); for (const s of sides) m.box(brass, [0.4 + s * 0.03, 0.69, 0.15], [0.012, 0.2, 0.022], [-0.35, 0, 0], 0.002); m.rod(slat, [0.345, 0.785, 0.185], [0.455, 0.785, 0.185], 0.026);
    for (let i = 0; i < 7; i++) { const x = -0.42 + i * 0.1 + 0.03 * hash(i); m.tube(i % 3 ? black : stuff('rubber', 0x3a1f18, 0x2a2c22, 0.2, 0.2), [[x, 0.93, 0.05], [x + 0.03, 1.02, 0.06 + 0.02 * hash(i + 4)], [x + 0.02 * i - 0.05, 1.14, 0.04]], 0.017, 6); }
    // Torn out below: they hang into the water.
    for (let i = 0; i < 4; i++) { const x = -0.3 + i * 0.2; m.tube(black, [[x, 0.39, 0.06], [x + 0.06, 0.2, 0.14 + 0.05 * hash(i)], [x + 0.02, 0.02, 0.1], [x - 0.08 * hash(i + 3), -0.5 - 0.3 * hash(i), 0.16], [x + 0.05, -0.9 - 0.4 * hash(i + 9), 0.1]], 0.015, 6); }
  });
  // A pipe with what is left of the lamps, and one that has let go.
  m.rod(iron, [-1.5, 0.98, 1.36], [1.5, 0.98, 1.36], 0.042); for (const x of [-1.2, 0.1, 1.25]) m.rod(iron, [x, 0.98, 1.36], [x, 1.14, 1.36], 0.02);
  spot(m, [-0.78, 0.72, 1.37], [0.5, 0.35, 0]); spot(m, [-0.28, 0.72, 1.37], [0.72, -0.2, 0.05], stuff('glass', 0x7e2a1c, 0x3a2a1c, 0.25, 0.2)); spot(m, [0.62, 0.72, 1.36], [0.8, 0.3, -0.2], stuff('glass', 0x9a6a1e, 0x3a2f1c, 0.25, 0.2));
  m.tube(black, [[-0.78, 0.8, 1.42], [-0.5, 0.9, 1.44], [-0.28, 0.8, 1.42], [0.2, 0.86, 1.44], [0.62, 0.78, 1.42], [1.1, 0.5, 1.45], [1.3, 0.05, 1.44], [1.32, -0.5, 1.42]], 0.016, 6);
  m.at([1.42, 0, 0.35], [0, -Math.PI / 2, 0], () => { m.box(slat, [0, 0.42, 0.05], [1.0, 0.024, 0.2]); for (const s of sides) m.box(iron, [s * 0.4, 0.34, 0.02], [0.02, 0.16, 0.14], [0, 0, 0], 0.003); for (const [i, c] of [0x7a1f16, 0x8c6a1c, 0x1f3f6a, 0x23583e].entries()) m.box(stuff('glass', c, 0x3a3a2c, 0.3, 0.3), [-0.36 + i * 0.1, 0.52, 0.05 + 0.012 * i], [0.17, 0.17, 0.004], [-0.2, 0.25 * i, 0.1 * (i - 1)], 0.001); m.turn(iron, [0.18, 0.432, 0.06], [[0.05, 0], [0.055, 0.1], [0.05, 0.105]], 12); m.turn(glass, [0.36, 0.432, 0.05], [[0.03, 0], [0.032, 0.03], [0.055, 0.09], [0.035, 0.15], [0.002, 0.165]], 12); });
  poster(m, [-0.62, 0.3, -w], [0, 0, 0.02], 0.52, 0.76, 'show', 3); poster(m, [0.2, 0.42, -w], [0, 0, -0.035], 0.4, 0.58, 'hours', 8); poster(m, [0.86, 0.5, -w], [0, 0, 0.05], 0.21, 0.297, 'cues', 5);
}
function prompterBox(m: Make): void {
  const w = BOX - SKIN - 0.002;
  // The rail with its pins. Some lines still go up to where the battens were.
  m.box(plank, [0, 0.62, -w + 0.06], [2.7, 0.09, 0.12]);
  for (let i = 0; i < 9; i++) {
    const x = -1.2 + i * 0.3, z = -w + 0.1; m.turn(slat, [x, 0.5, z], [[0.012, 0], [0.013, 0.16], [0.022, 0.18], [0.024, 0.26], [0.01, 0.3]], 8);
    if (i % 3 !== 2) { coil(m, [x, 0.6, z + 0.03], 0.17 + 0.07 * hash(i), i); m.tube(rope, [[x, 0.62, z - 0.02], [x + 0.02, 0.85, z - 0.05], [x + 0.01, 1.14, z - 0.05]], 0.018, 5); } else m.tube(rope, [[x, 0.62, z + 0.02], [x + 0.03, 0.4, z + 0.05], [x + 0.02, 0.05, z + 0.04], [x + 0.1, -0.45, z + 0.1], [x + 0.04, -0.95, z + 0.06]], 0.018, 5);
  }
  for (const [i, x] of [-1.32, -1.02, 1.28].entries()) { m.tube(rope, [[x, 1.14, 1.3], [x, 0.7, 1.3]], 0.016, 5, 3); m.ball(sack, [x, 0.52, 1.3], [0.2, 0.36, 0.17], [0, i * 1.3, 0], 10, 8, (_a, b) => 1 - 0.18 * b + 0.05 * Math.sin(b * 9)); m.box(rope, [x, 0.69, 1.3], [0.05, 0.04, 0.05], [0, 0, 0], 0.01); }
  // Where the prompter sat: a slanting desk, a dead lamp, a squawk box, the cue sheets.
  m.at([w, 0, 0.1], [0, -Math.PI / 2, 0], () => {
    m.box(plank, [0, 0.4, 0.11], [0.95, 0.022, 0.24], [0.3, 0, 0]); for (const s of sides) m.box(plank, [s * 0.44, 0.28, 0.06], [0.03, 0.26, 0.12]);
    m.at([-0.16, 0.435, 0.125], [-Math.PI / 2 + 0.3, 0, 0.12], () => poster(m, [0, -0.13, 0], [0, 0, 0], 0.2, 0.26, 'cues', 2)); m.at([0.12, 0.432, 0.125], [-Math.PI / 2 + 0.3, 0, -0.2], () => poster(m, [0, -0.13, 0], [0, 0, 0], 0.2, 0.26, 'cues', 9));
    m.tube(brass, [[0.36, 0.42, 0.05], [0.36, 0.62, 0.05], [0.33, 0.7, 0.09], [0.27, 0.68, 0.14]], 0.014, 6); m.at([0.25, 0.66, 0.15], [0.5, 0, 0.3], () => m.turn(enamel, [0, 0, 0], [[0.075, -0.05], [0.05, 0.02], [0.018, 0.045]], 12));
    m.box(slat, [-0.3, 0.84, 0.07], [0.26, 0.3, 0.13], [0, 0, 0.02], 0.012); m.at([-0.3, 0.86, 0.137], [Math.PI / 2, 0, 0], () => m.turn(sack, [0, 0, 0], [[0.085, 0], [0.05, -0.012], [0.02, -0.03]], 14)); m.turn(brass, [-0.3, 0.73, 0.14], [[0.014, 0], [0.012, 0.02]], 8, [Math.PI / 2, 0, 0]);
    poster(m, [0.2, 0.72, 0], [0, 0, 0.06], 0.3, 0.38, 'hours', 4);
  });
  poster(m, [0.1, 0.26, w], [0, Math.PI, 0.03], 0.55, 0.8, 'show', 11);
  // A torn border hangs over the wall that faces the stage.
  m.at([-w + 0.05, 0, 0.1], [0, Math.PI / 2, 0], () => { for (const [k, x] of [-0.6, 0.35].entries()) m.sheet(velvet, 22, 10, (u, v) => { const a = x + (u - 0.5) * 0.8, low = 0.18 + 0.36 * hash(Math.round(u * 22) + k * 31) * (0.4 + u); return [a, 1.13 - v * (1.13 - low), 0.03 + 0.028 * Math.sin(u * 40 + k) * (0.4 + v)]; }); });
}
function dressing(m: Make): void {
  const w = BOX - SKIN - 0.002;
  // The mirror with its bulbs. Most of its silver is gone.
  m.at([-0.35, 0, -w], [0, 0, 0], () => {
    m.box(slat, [0, 0.67, 0.02], [1.24, 0.66, 0.04]); m.box(stuff('metal', (x, y) => (hash(Math.floor(x * 30) + Math.floor(y * 30) * 13) > 0.8 ? 0x2a2822 : 0x9aa19a), 0x1c1a15, near([-0.4, 0.3, 0], 0.5, 0.75), 0.9, { rough: 0.16 }), [0, 0.67, 0.042], [0.96, 0.46, 0.006], [0, 0, 0], 0.001);
    for (let i = 0; i < 14; i++) { const e = i < 5 ? [-0.55, 0.45 + i * 0.11] : i < 10 ? [0.55, 0.45 + (i - 5) * 0.11] : [-0.33 + (i - 10) * 0.22, 0.95]; m.rod(brass, [e[0], e[1], 0.04], [e[0], e[1], 0.062], 0.03); if (hash(i + 2) > 0.3) m.ball(glass, [e[0], e[1], 0.09], [0.058, 0.058, 0.07], [0, 0, 0], 10, 7); }
    m.box(slat, [0, 0.3, 0.11], [1.3, 0.026, 0.22]); for (const s of sides) m.box(iron, [s * 0.5, 0.21, 0.06], [0.018, 0.17, 0.12], [0, 0, 0], 0.003);
    m.turn(glass, [-0.45, 0.313, 0.1], [[0.035, 0], [0.036, 0.07], [0.024, 0.085], [0.026, 0.1]], 12); m.turn(stuff('lacquer', 0x7a3b34, 0x3a3428, 0.3, 0.5), [-0.3, 0.313, 0.13], [[0.03, 0], [0.032, 0.035], [0.001, 0.04]], 12); m.box(stuff('bristle', 0x3a2a1c, 0x1c1a12, 0.2, 0.2), [0.1, 0.33, 0.12], [0.2, 0.035, 0.05], [0, 0.4, 0]); m.turn(glass, [0.4, 0.313, 0.08], [[0.02, 0], [0.04, 0.05], [0.015, 0.09], [0.02, 0.12]], 12);
    m.ball(shell, [0.27, 0.36, 0.1], [0.2, 0.1, 0.16], [0.3, 0.5, 0], 16, 8);
  });
  // What they went out in and what waited for them: the last costume, and the robe that somebody held open at the top of the ladder.
  m.rod(iron, [-w + 0.17, 1.02, -0.95], [-w + 0.17, 1.02, 0.95], 0.026); for (const z of [-0.9, 0.9]) m.rod(iron, [-w, 1.02, z], [-w + 0.17, 1.02, z], 0.018);
  const sequins = stuff('lacquer', (x, y, z) => { const row = Math.floor(y * 60), k = hash(row * 7 + Math.floor((Math.atan2(z, x) + (row % 2) * 0.07) * 15)); return y < -0.72 ? (k > 0.5 ? 0x6b7a5e : 0x4d6552) : k > 0.86 ? 0x8fa08a : k > 0.4 ? 0x27584f : 0x1d4541; }, 0x23281a, 0.3, 0.35, { rough: 0.34 });
  const terry = stuff('cloth', (x, y) => (y < -0.86 && y > -0.9 ? 0x7a5a44 : Math.sin(x * 60) > 0.86 ? 0x8d7f68 : 0x9d9078), 0x3a3a26, 0.36, 0.4);
  m.at([-w + 0.17, 0.94, -0.42], [0, Math.PI / 2 - 0.16, 0], () => garment(m, sequins, { shoulder: 0.185, waist: 0.125, hip: 0.17, hem: 0.3, long: 1.08, sleeve: 0.3, puff: 1.35, folds: 9, seed: 3 }));
  m.at([-w + 0.19, 0.94, 0.4], [0, Math.PI / 2 + 0.2, 0], () => {
    garment(m, terry, { shoulder: 0.225, waist: 0.19, hip: 0.22, hem: 0.27, long: 0.98, sleeve: 0.56, puff: 1, folds: 6, seed: 8 });
    // Open down the front, a shawl collar, and a belt that hangs from one loop.
    for (const s of sides) m.tube(terry, [[s * 0.075, 0.0, -0.02], [s * 0.085, -0.04, 0.07], [s * 0.05, -0.2, 0.1], [s * 0.022, -0.42, 0.105]], (t) => 0.05 - 0.018 * t, 6, 12);
    m.tube(stuff('cloth', 0x7a5a44, 0x3a3a26, 0.4, 0.4), [[-0.16, -0.43, 0.02], [-0.13, -0.5, 0.1], [-0.125, -0.7, 0.115], [-0.14, -0.86, 0.12], [-0.12, -0.98, 0.12]], 0.017, 6, 20);
  });
  // Breathing hoses on a drum, a bench, a cracked basin.
  m.at([0.35, 0.62, w - 0.06], [Math.PI / 2, 0, 0], () => m.turn(iron, [0, 0, 0], [[0.05, -0.05], [0.2, -0.05], [0.2, -0.04], [0.06, -0.035], [0.06, 0.05], [0.2, 0.055]], 16));
  for (let i = 0; i < 5; i++) m.tube(black, Array.from({ length: 13 }, (_, j): Vec3 => { const a = j / 12 * Math.PI * 2, r = 0.1 + i * 0.016; return [0.35 + r * Math.cos(a), 0.62 + r * Math.sin(a), w - 0.08 + 0.012 * i]; }), 0.021, 6, 24, true);
  m.tube(black, [[0.52, 0.6, w - 0.06], [0.56, 0.3, w - 0.1], [0.5, 0, w - 0.12], [0.62, -0.5, w - 0.2], [0.4, -1.1, w - 0.1]], 0.021, 6); m.turn(brass, [0.4, -1.16, w - 0.1], [[0.012, 0], [0.024, 0.02], [0.02, 0.07]], 10);
  m.at([-0.62, 0, w], [0, Math.PI, 0], () => { m.sheet(stuff('lacquer', 0xa9a996, 0x5a3a20, 0.3, 0.7, { rough: 0.3 }), 14, 5, (u, v) => { const a = u * Math.PI, r = 0.21 * Math.sqrt(1 - (1 - v) ** 2 * 0.75); return [Math.cos(a) * r, 0.28 + 0.16 * v, Math.sin(a) * r * 0.9]; }); m.box(stuff('lacquer', 0xa9a996, 0x5a3a20, 0.3, 0.7, { rough: 0.3 }), [0, 0.49, 0.012], [0.46, 0.12, 0.024]); for (const s of sides) m.tube(brass, [[s * 0.07, 0.49, 0.02], [s * 0.07, 0.52, 0.06], [s * 0.05, 0.5, 0.09]], 0.018, 6); });
  poster(m, [w - 0.001, 0.4, -0.35], [0, -Math.PI / 2, 0.03], 0.44, 0.6, 'show', 17);
}

// ---- The house below
/** One of the folding seats. The pan of some is down, of others up, of a few gone. */
function seat(m: Make, at: Vec3, n: number): void {
  const k = hash(n), tilt = (hash(n + 0.5) - 0.5) * 0.1;
  m.at(at, [0, tilt, 0], () => {
    m.box(iron, [-0.285, 0.05, 0.03], [0.026, 0.5, 0.3], [0, 0, 0], 0); m.box(slat, [-0.285, 0.31, 0.05], [0.05, 0.024, 0.32], [0.05, 0, 0], 0);
    if (k < 0.9) m.at([0, 0.16, -0.16], [-0.16 - 0.1 * hash(n + 3), 0, 0], () => m.sheet(velvet, 5, 5, (u, v) => [(u - 0.5) * 0.5, v * 0.56 - 0.06 * Math.abs(u - 0.5) ** 2 * 4 * v, 0.035 * Math.sin(v * 3.1) - 0.07 * (1 - 4 * (u - 0.5) ** 2) + 0.05]));
    if (k < 0.9) m.at([0, 0.16, -0.21], [-0.16 - 0.1 * hash(n + 3), 0, 0], () => m.box(slat, [0, 0.25, -0.01], [0.5, 0.5, 0.012], [0, 0, 0], 0));
    if (k > 0.16) m.at([0, 0.06, -0.12], [k < 0.6 ? -1.25 : -0.04 - 0.3 * hash(n + 7), 0, 0], () => { m.sheet(velvet, 5, 4, (u, v) => [(u - 0.5) * 0.48, 0.045 * Math.sin(v * 3) * (1 - 2 * (u - 0.5) ** 2), v * 0.42]); m.box(slat, [0, -0.012, 0.21], [0.48, 0.014, 0.42], [0, 0, 0], 0); });
  });
}
function hall(m: Make): void {
  for (const [r, z] of [-6.5, -4.7, -2.9, -1.1, 0.7, 2.5].entries()) for (const s of sides) {
    // Two rows have gone over like cards.
    for (let i = 0; i < 8; i++) { const n = r * 40 + i + (s > 0 ? 16 : 0); if (hash(n + 0.25) < 0.05) continue; seat(m, [s * 3.6 - 2.12 + i * 0.6, -3.78, z + 0.04 * Math.sin(n)], n); }
    m.box(iron, [s * 3.6 + 2.45, -3.73, z + 0.03], [0.026, 0.5, 0.3], [0, 0, 0], 0);
  }
  // The stage: boards that have sprung, a lip with shells for the footlights.
  for (let i = 0; i < 27; i++) if (hash(i + 0.6) > 0.1) m.box(plank, [-5.2 + i * 0.4, -3.488 + 0.012 * hash(i), 11 + 0.1 * (hash(i + 4) - 0.5)], [0.385, 0.03, 5.9 - 0.5 * hash(i + 2)], [0, 0, 0.025 * (hash(i + 9) - 0.5)], 0.004);
  m.box(slat, [0, -3.95, 7.98], [10.8, 1, 0.04]);
  for (let i = 0; i < 11; i++) if (i !== 4 && i !== 8) m.at([-5 + i, -3.48, 8.12], [-0.5, 0, 0.2 * (hash(i) - 0.5)], () => m.sheet(shell, 14, 5, (u, v) => { const a = u * Math.PI, r = 0.17 * Math.sin(v * Math.PI * 0.5) * (1 + 0.05 * Math.cos(a * 14)); return [Math.cos(a) * r, Math.sin(a) * r, -0.09 * (1 - v) ** 2]; }));
  // Curtain: what still holds hangs in folds and has holes.
  const rag = stuff('cloth', (x, y) => blendRag(x, y), 0x23281a, 0.45, 0.4);
  for (const s of sides) for (const [k, x] of [4.75, 3.75, 2.9].entries()) m.sheet(rag, 26, 14, (u, v) => {
    const wide = [1.05, 0.95, 0.7][k], long = [2.0, 1.7, 0.95][k] * (0.72 + 0.28 * hash(Math.floor(u * 9) + k * 17 + s * 5)), a = s * x + (u - 0.5) * wide * (1 - 0.18 * v);
    return [a, -1.44 - v * long, 8.32 + (0.07 + 0.05 * v) * Math.sin(u * 31 + k * 2 + s) + 0.16 * v * v * Math.sin(k + s)];
  });
  // Over the frame: a painted wave with sockets, half of it fallen onto the boards.
  const wave = (from: number, to: number): [number, number][] => { const n = Math.round((to - from) * 7), top = Array.from({ length: n + 1 }, (_, i): [number, number] => { const x = from + (to - from) * i / n; return [x, 0.34 + 0.15 * Math.abs(Math.sin(x * 1.5))]; }); return [[from, 0], [to, 0], ...top.reverse()]; };
  const sign = stuff('scenic', (x, y) => (Math.abs(y - 0.24 - 0.1 * Math.abs(Math.sin(x * 1.5))) < 0.045 ? 0xa59468 : 0x2f6260), 0x3a3522, 0.4, 0.7);
  m.at([0, -1.05, 8.6], [0, 0, 0], () => m.board(sign, wave(-5.6, 1.4), 0.03)); m.at([3.1, -3.44, 9.3], [-1.2, 0.5, 0.1], () => m.board(sign, wave(-1.6, 1.7), 0.03));
  // The clam she came out of. Its lid has slid back.
  m.at([3.15, -3.46, 12.7], [0, 0.35, 0], () => {
    const half = (open: number, lift: number): void => m.at([0, 0.06 + lift, 0.62], [open, 0, 0], () => m.sheet(shell, 48, 12, (u, v) => { const a = u * Math.PI, rib = 1 + 0.045 * Math.cos(a * 22) * v, r = 0.98 * v * rib; return [Math.cos(a) * r * 1.12, 0.34 * Math.sin(v * Math.PI) * 0.8 - 0.02 * Math.cos(a * 22) * v, -Math.sin(a) * r * 1.15]; }));
    half(Math.PI + 0.03, 0.12); half(0.98, 0.1); m.ball(stuff('cloth', 0x6a4a48, 0x33361f, 0.5, 0.4), [0, 0.12, 0.05], [1.2, 0.16, 0.8]);
  });
  // Air for those who smiled down here: hoses with a brass mouthpiece, where they were dropped.
  for (let i = 0; i < 3; i++) { const x = -3.4 + i * 2.3, k = i * 2.1; m.tube(black, Array.from({ length: 12 }, (_, j): Vec3 => [x + 0.75 * Math.sin(j * 0.9 + k) + j * 0.05, -3.44 + 0.03 * hash(j + i), 9.6 + 0.6 * Math.cos(j * 1.1 + k) + 0.14 * j]), 0.03, 6, 48); m.at([x + 0.75 * Math.sin(k), -3.42, 9.6 + 0.6 * Math.cos(k)], [1.3, k, 0], () => m.turn(brass, [0, -0.1, 0], [[0.016, 0], [0.018, 0.06], [0.034, 0.08], [0.02, 0.13]], 10)); }
  // Lines from the flies, and a batten that came down across the third row.
  for (let i = 0; i < 9; i++) { const x = -5 + i * 1.23, low = -3.42 + 1.5 * hash(i + 1); m.tube(rope, [[x, -1.42, 8.5], [x + 0.06, -2, 8.55 + 0.1 * hash(i)], [x + 0.16 * (hash(i + 5) - 0.5), (low - 2) / 2, 8.6], [x + 0.3 * (hash(i + 6) - 0.5), low, 8.7]], 0.026, 5); }
  m.rod(iron, [-6.1, -3.06, -2.2], [-1.5, -3.3, -3.6], 0.05); m.rod(iron, [6.7, -3.95, -6.9], [6.2, -2.1, -7.2], 0.05);
}
const blendRag = (x: number, y: number): number => { const f = hash(Math.floor(x * 14) + Math.floor(y * 9) * 3.7); return f > 0.75 ? 0x5a2620 : f > 0.3 ? 0x471b18 : 0x32181a; };

// ---- What floats
/** Paper, wood and cork that a draught has pushed into the corners. Each has its own middle, and goes with the water there. */
function floating(): T.BufferGeometry {
  const parts: T.BufferGeometry[] = [];
  POCKETS.forEach(([x, z], room) => {
    for (let i = 0; i < 15; i++) {
      // The corner where she sits stays free, or the bars could not be seen.
      const n = room * 31 + i, q = [[-1, -1], [-1, 1], [1, -1], room === 2 ? [-1, -1] : [1, 1]][i % 4], away = 0.09 + 0.62 * hash(n) ** 2, wall = hash(n + 0.3) > 0.5, cx = x + q[0] * (BOX - (wall ? 0.13 + 0.1 * hash(n + 1) : away + 0.08)), cz = z + q[1] * (BOX - (wall ? away + 0.08 : 0.13 + 0.1 * hash(n + 2)));
      const m = new Make(), turn: Vec3 = [0, hash(n + 4) * 6.3, 0], what = i % 7;
      if (what === 0 || what === 3) m.at([0, 0.002, 0], [-Math.PI / 2, 0, turn[1]], () => scrap(m, [0, -0.1, 0], [0, 0, 0], 0.14, 0.2, what ? typed : bill, n));
      else if (what === 1) m.box(slat, [0, 0.002, 0], [0.42 * (0.5 + hash(n + 5)), 0.018, 0.05], turn);
      else if (what === 2) m.box(stuff('wood', 0x8a6c42, 0x5a4a30, 0.3, 0.4), [0, 0.004, 0], [0.06, 0.03, 0.03], turn, 0.01);
      else if (what === 4) m.ball(glass, [0, 0.012, 0], [0.062, 0.058, 0.075], turn, 10, 7);
      else if (what === 5) m.at([0, 0.012, 0], [1.45, turn[1], 0], () => m.turn(stuff('paper', (_a, y) => (y > 0.05 && y < 0.075 ? 0x7e2f22 : 0xb5ab8c), 0x7a7058, 0.3, 0.3), [0, -0.05, 0], [[0.026, 0], [0.036, 0.1], [0.033, 0.1], [0.024, 0.004]], 12));
      else for (let k = 0; k < 5; k++) m.at([0.12 * (hash(n + k) - 0.5), 0.002, 0.12 * (hash(n + k + 9) - 0.5)], [0, hash(n * k + 1) * 6, 0], () => m.sheet(stuff('paper', 0x4a3417, 0x2a2212, 0.3, 0.3), 3, 2, (u, v) => [(u - 0.5) * 0.07, 0.006 * Math.sin(u * 3), (v - 0.5) * 0.032 * Math.sin(u * 3.1 + 0.02)]));
      const g = m.bake(), count = g.attributes.position.count; g.setAttribute('afloat', new T.Float32BufferAttribute(Array.from({ length: count }, () => [cx, cz, hash(n + 8) * 40]).flat(), 3)); parts.push(g);
    }
  });
  return join(parts);
}
/** Puts pieces with the same attributes behind each other. */
function join(parts: T.BufferGeometry[]): T.BufferGeometry {
  const out = new T.BufferGeometry(), index: number[] = []; let first = 0;
  for (const g of parts) { const i = g.index!; for (let k = 0; k < i.count; k++) index.push(i.getX(k) + first); first += g.attributes.position.count; }
  for (const name of Object.keys(parts[0].attributes)) { const size = parts[0].attributes[name].itemSize, all = new Float32Array(first * size); let at = 0; for (const g of parts) { const a = g.attributes[name]; for (let i = 0; i < a.count; i++) for (let k = 0; k < size; k++) all[at++] = a.getComponent(i, k); } out.setAttribute(name, new T.BufferAttribute(all, size)); }
  out.setIndex(index); return out;
}

// ---- What grows
/** Wild rice and eelgrass: long bands in tufts, that all lean the way the spring pushes them. */
function grass(tier: ClientContext['tier']): T.BufferGeometry {
  const position: number[] = [], normal: number[] = [], blade: number[] = [], index: number[] = [], tufts: [number, number, number][] = [];
  // Along the outside of the rows, at the foot of the stage, round the posts and in front of the pit. The gangway stays open: that is the way.
  for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1; tufts.push([s * (6.5 + 2.6 * hash(i) ** 1.5), -8 + 15.5 * hash(i + 0.5), 0.9 + 0.8 * hash(i + 0.7)]); }
  for (let i = 0; i < 16; i++) tufts.push([-5.8 + 11.6 * hash(i + 3.1), 7.3 + 0.5 * hash(i + 3.3), 0.45 + 0.5 * hash(i + 3.5)]);
  for (let i = 0; i < 22; i++) { const s = i % 2 ? 1 : -1; tufts.push([s * (1.3 + 4.6 * hash(i + 6.1)), [-5.6, -3.8, -2, -0.2, 1.6, 4.2][i % 6] + 0.3 * hash(i), 0.28 + 0.45 * hash(i + 6.5)]); }
  for (let i = 0; i < 26; i++) { const a = hash(i + 9.1) * 6.28, r = 12 + 7 * hash(i + 9.4); tufts.push([Math.cos(a) * r * 0.8, 2 + Math.sin(a) * r, 0.8 + hash(i + 9.6)]); }
  const many = tier === 'high' ? 15 : tier === 'low' ? 5 : 9, steps = tier === 'low' ? 4 : 8;
  tufts.forEach(([x, z, size], n) => {
    for (let b = 0; b < many; b++) {
      const k = n * 53 + b, a = hash(k) * 6.28, r = 0.34 * Math.sqrt(hash(k + 0.2)) * (0.6 + size * 0.5), high = size * (0.95 + 0.85 * hash(k + 0.4)), wide = 0.009 + 0.012 * hash(k + 0.6), face = hash(k + 0.8) * 3.14, first = position.length / 3;
      const lx = Math.cos(a) * 0.2 * size + 0.12, lz = Math.sin(a) * 0.2 * size - 0.05;
      for (let j = 0; j <= steps; j++) {
        const t = j / steps, w = wide * (t < 0.75 ? 1 : Math.sqrt(Math.max(0, (1 - t) / 0.25))) + 0.0006, y = Math.min(-0.16, -4.05 + high * (t - 0.16 * t * t) * 1.15), cx = x + Math.cos(a) * r + lx * t * t, cz = z + Math.sin(a) * r + lz * t * t, turn = face + t * 1.5 * (hash(k + 0.9) - 0.5);
        for (const s of sides) { position.push(cx + s * w * Math.cos(turn), y, cz + s * w * Math.sin(turn)); normal.push(-Math.sin(turn), 0.35, Math.cos(turn)); blade.push(t, s, high, hash(k + 0.1)); }
        if (j) { const q = first + j * 2; index.push(q - 2, q - 1, q, q - 1, q + 1, q); }
      }
    }
  });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(position, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3)); g.setAttribute('blade', new T.Float32BufferAttribute(blade, 4)); g.setIndex(index);
  return g;
}
function grassMaterial(): T.MeshStandardNodeMaterial {
  const m = new T.MeshStandardNodeMaterial({ side: T.DoubleSide, roughness: 0.62 }), b: Node = attribute('blade', 'vec4'), t = frame.time;
  const bend = b.x.mul(b.x).mul(b.z), phase = positionLocal.x.mul(0.7).add(positionLocal.z.mul(0.5)).add(b.w.mul(1.7)).sub(b.x.mul(2.1));
  m.positionNode = positionLocal.add(vec3(t.mul(0.62).add(phase).sin().mul(0.11).add(t.mul(1.37).add(phase.mul(1.6)).sin().mul(0.035)), 0, t.mul(0.47).add(phase.mul(1.2)).cos().mul(0.08)).mul(bend));
  const old = smoothstep(0.62, 0.9, b.w.mul(0.5).add(b.x.mul(0.5))), mould = surfaceNoise(vec2(b.x.mul(b.z), b.w.mul(7)).mul(0.8));
  m.colorNode = mix(mix(vec3(0.035, 0.07, 0.016), vec3(0.11, 0.19, 0.04), b.x), vec3(0.19, 0.135, 0.05), old).mul(b.y.abs().mul(-0.25).add(1.1)).mul(mould.g.mul(0.8).add(0.55));
  m.emissiveNode = float(0) as never;
  m.normalNode = normalView; m.name = 'Drowned grass'; m.userData.lean = { color: 0x5a6b2c };
  return m;
}

// ---- The light in the rooms
/** The day in the gap as one sees it in the air: a leaning sheet, dust that turns in it, and now and then a drop from the lid. In the world, not in the group. */
function beams(tier: ClientContext['tier']): T.Object3D[] {
  const rooms = ROOMS['05-still-water'], air = new T.BufferGeometry(), position: number[] = [], at: number[] = [], size: number[] = [], index: number[] = [], box = new T.BoxGeometry(1.56, TOP, 0.7).translate(GAP.x + 0.06, TOP / 2, GAP.z + 0.11), from = box.attributes.position;
  for (const r of rooms) { const first = position.length / 3, [a, b] = roomNumbers(r), c = Math.cos(r.yaw), s = Math.sin(r.yaw); for (let i = 0; i < from.count; i++) { const x = from.getX(i), z = from.getZ(i); position.push(r.x + x * c + z * s, r.level + from.getY(i), r.z - x * s + z * c); at.push(...a.toArray()); size.push(...b.toArray()); } for (let i = 0; i < box.index!.count; i++) index.push(first + box.index!.getX(i)); }
  air.setIndex(index); for (const [name, v, n] of [['position', position, 3], ['room', at, 4], ['size', size, 4]] as const) air.setAttribute(name, new T.Float32BufferAttribute(v, n));
  const make = (name: string): T.MeshBasicNodeMaterial => { const m = new T.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, side: T.BackSide }); m.name = name; m.forceSinglePass = true; m.userData.ownFog = true; return m; };
  const lit = make('Light in a room'), room = roomFrom(attribute('room', 'vec4'), attribute('size', 'vec4')), t = frame.time, steps = tier === 'high' ? 8 : tier === 'low' ? 3 : 5;
  lit.colorNode = Fn(() => {
    // The way of sight through the box, cut off by whatever stands in it.
    const off = positionWorld.sub(frame.cameraPosition).toConst(), away = off.length().toConst(), dir = off.div(away).toConst(), l = room.local(frame.cameraPosition.xz).toConst(), d = room.inward(dir.xz).toConst(), eye = vec3(l.x, frame.cameraPosition.y.sub(room.level), l.y).toConst(), way = vec3(d.x, dir.y, d.y).toConst();
    const low = vec3(GAP.x - 0.72, 0, GAP.z - 0.24), high = vec3(GAP.x + 0.84, TOP, GAP.z + 0.46), safe = way.sign().mul(way.abs().max(1e-4)).toConst(), a = low.sub(eye).div(safe), b = high.sub(eye).div(safe), near = a.min(b).toConst(), far = a.max(b).toConst();
    const depth = tsl.positionView.z.negate().max(0.02).toConst(), start = near.x.max(near.y).max(near.z).max(0).toConst(), end = far.x.min(far.y).min(far.z).min(sceneDistance().mul(away.div(depth))).toConst(), long = end.sub(start).max(0).toConst(), sum = float(0).toVar(), jitter = pixelNoise().toConst();
    for (let i = 0; i < steps; i++) {
      const gone = start.add(long.mul(jitter.add(i).div(steps))).toConst(), p = eye.add(way.mul(gone)).toConst(), smoke = surfaceNoise(vec2(p.x.mul(0.31).add(p.y.mul(0.17)).add(t.mul(0.004)), p.y.mul(0.42).add(p.z.mul(0.6)).add(t.mul(0.009)))).level(0).toConst();
      // One sees it by the dust in it, and right before the eye there is hardly any.
      sum.addAssign(inBeam(p.xz, p.y).mul(smoothstep(0.3, 2.1, gone)).mul(p.y.mul(0.35).add(0.65)).mul(smoothstep(0.3, 0.68, smoke.r.mul(0.6).add(smoke.g.mul(0.45))).add(0.25)));
    }
    return vec3(0.9, 0.98, 1).mul(sum.mul(long).div(steps).mul(-3.2).exp().oneMinus().mul(0.1)).mul(beamNits()).mul(frame.exposure).mul(aboveWater());
  })();
  const sheet = new T.Mesh(air, lit); sheet.name = 'drowned/beam'; sheet.renderOrder = 4;

  // Dust and drops: small cards that turn to the lens.
  const motes = tier === 'high' ? 320 : tier === 'low' ? 0 : 120, card = new T.InstancedBufferGeometry(), plane = new T.PlaneGeometry(1, 1), kind: number[] = [], where: number[] = [], big: number[] = [];
  card.index = plane.index; card.attributes = { ...plane.attributes };
  rooms.forEach((r, n) => { const [a, b] = roomNumbers(r); for (let i = 0; i < motes + 3; i++) { const drop = i >= motes, k = i - motes; if (drop) { const every = 1.9 + k * 1.37 + n * 0.31, turn = (k + 1) * 2.4 + n; kind.push(Math.cos(turn) * r.half[0] * 0.68, Math.sin(turn) * r.half[1] * 0.62, every, 1); } else kind.push(hash(i + n * 97), hash(i + n * 97 + 0.31), hash(i + n * 97 + 0.63), 0); where.push(...a.toArray()); big.push(...b.toArray()); } });
  card.instanceCount = kind.length / 4; for (const [name, v] of [['kind', kind], ['room', where], ['size', big]] as const) card.setAttribute(name, new T.InstancedBufferAttribute(new Float32Array(v), 4));
  const speck = make('Dust and drops'); speck.side = T.DoubleSide; speck.depthTest = true;
  const k: Node = attribute('kind', 'vec4'), drop = k.w, home = roomFrom(attribute('room', 'vec4'), attribute('size', 'vec4'));
  // A drop leaves the lid so that it arrives when the ring starts (Ripples.drips).
  const left = k.z.max(0.1).sub(t.mod(k.z.max(0.1))), fallen = float(0.484).sub(left).max(0), y = drop.greaterThan(0.5).select(float(TOP).sub(fallen.mul(fallen).mul(4.9)), k.y.add(t.mul(0.006).add(k.x)).add(t.mul(0.13).add(k.z.mul(40)).sin().mul(0.02)).fract().mul(TOP - 0.02).add(0.01));
  const down = float(TOP).sub(y), drift = vec2(k.x.sub(0.5).mul(1.2).add(GAP.x).add(down.mul(0.1)).add(t.mul(0.11).add(k.y.mul(30)).sin().mul(0.03)), k.z.sub(0.5).mul(0.3).add(GAP.z).add(down.mul(0.16)).add(t.mul(0.09).add(k.x.mul(50)).cos().mul(0.02)));
  const inRoom = drop.greaterThan(0.5).select(k.xy, drift), out = home.outward(inRoom), base = attribute('room', 'vec4').xy.add(out), middle = vec3(base.x, home.level.add(y), base.y);
  const side = vec3(cameraViewMatrix[0].x, cameraViewMatrix[1].x, cameraViewMatrix[2].x), up = drop.greaterThan(0.5).select(vec3(0, 1, 0), vec3(cameraViewMatrix[0].y, cameraViewMatrix[1].y, cameraViewMatrix[2].y));
  // Out of focus close to the lens: wider, and fainter by as much.
  const grain = k.x.mul(91).fract().pow(3).mul(0.0016).add(0.0007), blur = middle.sub(frame.cameraPosition).length().div(-1.5).add(1).max(0).mul(0.009), faint = grain.div(grain.add(blur)).pow(2).mul(0.6);
  const wide = drop.greaterThan(0.5).select(vec2(0.0045, fallen.mul(0.09).add(0.006)).mul(left.lessThan(0.484).select(1, 0)), vec2(grain.add(blur)));
  speck.positionNode = middle.add(side.mul(positionLocal.x.mul(wide.x))).add(up.mul(positionLocal.y.mul(wide.y)));
  const q: Node = tsl.uv().sub(0.5).mul(2), shine = drop.greaterThan(0.5).select(inBeam(inRoom, y).mul(2).add(0.35), inBeam(inRoom, y).mul(1.1).mul(faint)).toVarying();
  speck.colorNode = vec3(0.92, 0.98, 1).mul(smoothstep(1, 0.2, q.length())).mul(shine).mul(beamNits()).mul(frame.exposure).mul(aboveWater());
  const dust = new T.Mesh(card, speck); dust.name = 'drowned/dust'; dust.renderOrder = 5;
  for (const m of [sheet, dust]) { m.frustumCulled = false; m.matrixAutoUpdate = false; }
  return [sheet, dust];
}

/** Built once, while the title card is up. */
export function drowned(ctx: ClientContext): T.Group {
  const group = new T.Group(); group.name = 'Drowned theatre'; group.position.set(645, LAKE, -375); group.rotation.y = STAGE;
  const add = (name: string, g: T.BufferGeometry, m: T.Material, casts: boolean): T.Mesh => { g.computeBoundingSphere(); const mesh = new T.Mesh(g, m); mesh.name = 'drowned/' + name; mesh.castShadow = casts; mesh.receiveShadow = true; group.add(mesh); return mesh; };
  const s = shells(), g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(s.position, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(s.normal, 3)); g.setAttribute('wall', new T.Float32BufferAttribute(s.wall, 4)); g.setAttribute('mid', new T.Float32BufferAttribute(s.mid, 2)); g.setIndex(s.index);
  add('walls', g, wallMaterial(), false);
  papers.position = []; papers.uv = []; papers.index = [];
  const things = new Make(); [lampBox, prompterBox, dressing].forEach((fill, i) => things.at([POCKETS[i][0], 0, POCKETS[i][1]], [0, 0, 0], () => fill(things))); add('things', things.bake(), material(), true);
  const paper = new T.BufferGeometry(); paper.setAttribute('position', new T.Float32BufferAttribute(papers.position, 3)); paper.setAttribute('uv', new T.Float32BufferAttribute(papers.uv, 2)); paper.setIndex(papers.index); paper.computeVertexNormals(); add('posters', paper, paperMaterial(), false);
  const below = new Make(); hall(below); add('hall', below.bake(), material(), true);
  // Paper on the water rises, falls and tilts with every ring that passes under it.
  const adrift = material().clone(), a: Node = attribute('afloat', 'vec3'), c = Math.cos(STAGE), z = Math.sin(STAGE), slow = vec2(frame.time.mul(0.13).add(a.z).sin(), frame.time.mul(0.11).add(a.z.mul(1.7)).cos()).mul(0.018), middle = a.xy.add(slow);
  const under = vec2(middle.x.mul(c).add(middle.y.mul(z)).add(645), middle.y.mul(c).sub(middle.x.mul(z)).sub(375)), push = stirred(under).toVarying(), tilt = vec2(push.y.mul(c).sub(push.z.mul(z)), push.y.mul(z).add(push.z.mul(c)));
  const turn = frame.time.mul(0.07).add(a.z).sin().mul(0.25), spun = vec3(positionLocal.x.mul(turn.cos()).add(positionLocal.z.mul(turn.sin())), positionLocal.y, positionLocal.z.mul(turn.cos()).sub(positionLocal.x.mul(turn.sin())));
  adrift.positionNode = vec3(middle.x.add(spun.x), spun.y.add(push.x).add(tilt.dot(spun.xz)).add(0.002), middle.y.add(spun.z));
  add('afloat', floating(), adrift, false).frustumCulled = false;
  add('grass', grass(ctx.tier), grassMaterial(), ctx.tier === 'high');
  // These two are in the world's own metres.
  group.updateMatrixWorld(); const back = group.matrixWorld.clone().invert(); for (const m of beams(ctx.tier)) { m.matrix.copy(back); group.add(m); }
  render.prepare(...group.children.map((m) => m.clone()));
  return group;
}
