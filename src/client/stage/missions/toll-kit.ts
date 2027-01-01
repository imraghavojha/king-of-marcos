import { BufferGeometry, Color, Euler, Float32BufferAttribute, Quaternion, Vector3 } from 'three/webgpu';
import { brass, oak, steel, tar, wood, type Part } from '../kit.ts';

type Vec3 = [number, number, number];
// All of it has stood in the rain for four days: nothing here is lighter than wet wood in the dusk, except what glows.
const WET = 0x5b4433, DARK = 0x3d3029, RUST = 0x5e3a28, PLUM = 0x3a2730, CLOTH = 0x6b6149, SOAKED = 0x4a4436, WINE = 0x4a171b, ROPE = 0x5d4f38, IRON = 0x26272a, EMBER = 0xff5a14, sides = [-1, 1];
/** A steady wobble, so that nothing made by hand is straight. */
const w = (i: number, k = 1) => Math.sin(i * 12.9898 * k + 4.1) * 0.5 + Math.sin(i * 4.1 * k) * 0.5;
/** A door out of a house: frame, four panels, a knob. Origin in its middle, looking toward -z. */
function houseDoor(p: Part, [x, y, z]: Vec3, c: number, r: Vec3) {
  const dim = new Color(c).multiplyScalar(0.72).getHex(), at = (dx: number, dy: number, dz: number): Vec3 => [x + dx * Math.cos(r[2]) - dy * Math.sin(r[2]), y + dx * Math.sin(r[2]) + dy * Math.cos(r[2]), z + dz + dy * r[0] * -1];
  p.box(c, [x, y, z], [0.9, 2.04, 0.055], r, 0.01);
  for (const s of sides) for (const [h, tall] of [[-0.52, 0.72], [0.42, 0.86]]) p.box(dim, at(s * 0.2, h, -0.03), [0.3, tall, 0.012], r);
  p.egg(brass, at(0.37, -0.04, -0.07), [0.06, 0.06, 0.07]);
}
/** Slats with daylight between them. Origin in its middle, upright. */
function pallet(p: Part, [x, y, z]: Vec3, r: Vec3) {
  const q = new Quaternion().setFromEuler(new Euler(...r)), at = (a: number, b: number, c: number): Vec3 => { const v = new Vector3(a, b, c).applyQuaternion(q); return [x + v.x, y + v.y, z + v.z]; };
  for (let i = 0; i < 7; i++) if (i !== 4) p.box([0x5d4a37, 0x6b5640, 0x4c3c2d][i % 3], at(0, (i - 3) * 0.17, -0.055), [1.18, 0.11, 0.022], q);
  for (const s of [-1, 0, 1]) p.box(0x4c3c2d, at(s * 0.52, 0, 0), [0.09, 1.16, 0.09], q);
  for (const s of [-1, 0, 1]) p.box(0x5d4a37, at(0, s * 0.5, 0.055), [1.18, 0.11, 0.022], q);
}
/** The back of a road sign: bare metal gone dull, ribs, and the wire it hangs on. Nobody has to read anything. */
function signBack(p: Part, [x, y, z]: Vec3, wide: number, tall: number, r: Vec3) {
  p.box(0x565b5c, [x, y, z], [wide, tall, 0.025], r, 0.008);
  for (const s of sides) p.box(0x44494a, [x, y + s * tall * 0.27, z - 0.025], [wide * 0.98, 0.05, 0.03], r);
  for (const s of sides) p.rod(IRON, [x + s * wide * 0.3, y + tall / 2, z - 0.02], [x + s * wide * 0.27, y + tall / 2 + 0.4, z + 0.12], 0.014);
}
/** A length of guard rail with its two waves, torn off its posts and bent. */
function guardRail(p: Part, a: Vec3, b: Vec3) {
  const n = 5, at = (t: number, y: number, z: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + y, a[2] + (b[2] - a[2]) * t + z - 0.1 * Math.sin(t * 3.1)];
  for (let i = 0; i < n; i++) for (const [y, z, wide] of [[-0.105, -0.05, 0.11], [0, 0, 0.09], [0.105, -0.05, 0.11]]) p.rod(i % 2 ? 0x73797a : 0x656b6c, at(i / n, y, z), at((i + 1.04) / n, y, z), wide);
  for (const t of [0.1, 0.62]) p.box(0x4e5455, at(t, 0, 0.09), [0.16, 0.42, 0.1], [0, 0, 0.1]);
}
/** A limb of live oak, cut with an axe, its branches sharpened toward whoever comes. */
function limb(p: Part, a: Vec3, b: Vec3, seed: number) {
  const at = (t: number, out = 0): Vec3 => [a[0] + (b[0] - a[0]) * t + 0.12 * w(seed + t * 3), a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t - out];
  for (let i = 0; i < 5; i++) p.rod(i % 2 ? 0x3b322a : 0x463b30, at(i / 5), at((i + 1.05) / 5), 0.2 - i * 0.022);
  for (let i = 0; i < 9; i++) { const t = 0.12 + i * 0.1, from = at(t), tip: Vec3 = [from[0] + 0.7 * w(i + seed), from[1] + 0.35 + 0.3 * w(i, 3), from[2] - 0.55 - 0.3 * Math.abs(w(i, 5))]; p.rod(0x3b322a, from, tip, 0.06); p.rod(0x9b8059, tip, [tip[0] + 0.05 * w(i), tip[1] + 0.06, tip[2] - 0.14], 0.034); if (i % 2) for (let k = 0; k < 4; k++) p.fragment(k % 2 ? 0x2f3527 : 0x3a3a28, [from[0] + 0.5 * w(i * 4 + k), from[1] + 0.25 * w(k, 3), from[2] + 0.12], [0.3, 0.16, 0.22], [k, i, k * 2]); }
}
/** Body of a car without glass: sills, fenders, pillars and a dashboard one sees through it. */
function shell(p: Part, c: number, roof: number, dark: number) {
  p.box(c, [0, 0.5, 0.1], [1.66, 0.34, 4.1], undefined, 0.1);
  for (const s of sides) { p.box(c, [s * 0.76, 0.7, 0.35], [0.12, 0.3, 2.3], undefined, 0.04); for (const z of [-1.32, 1.36]) p.box(c, [s * 0.74, 0.66, z], [0.22, 0.3, 1.05], undefined, 0.09); for (const [z, lean] of [[-0.72, -0.5], [0.35, 0.02], [1.32, 0.42]]) p.rod(roof, [s * 0.7, 0.8, z + lean * -0.2], [s * 0.62, 1.27, z - lean * 0.5], 0.075); }
  p.box(roof, [0, 1.29, 0.38], [1.32, 0.05, 1.45], [0.03, 0, 0.03], 0.02); p.box(dark, [0, 0.72, 0.3], [1.3, 0.12, 2]); p.box(dark, [0, 0.9, -0.68], [1.3, 0.16, 0.3]);
  for (const s of sides) p.box(0x2a2522, [s * 0.34, 1, 0.12], [0.48, 0.52, 0.12], [-0.16, 0, 0], 0.03);
  p.box(c, [0, 0.72, 1.78], [1.5, 0.08, 0.7], [0.05, 0, 0]); p.box(dark, [0, 0.5, -1.99], [1.36, 0.26, 0.1]);
}
/** A sheet over a line or a pole: strips that follow its folds, darker toward the hem, where the water collects. */
function cloth(p: Part, c: number, wet: number, a: Vec3, b: Vec3, drop: number, sag: number, seed: number) {
  const n = 9, wide = Math.hypot(b[0] - a[0], b[2] - a[2]) / n, turn = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, y = a[1] + (b[1] - a[1]) * t - 4 * t * (1 - t) * sag, long = drop * (1 + 0.1 * w(i + seed)), x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t, fold = turn + 0.42 * Math.sin(i * 1.7 + seed);
    p.box(c, [x, y - long * 0.32, z], [wide * 1.14, long * 0.66, 0.022], [0.03 * w(i + seed, 2), fold, 0]);
    p.box(wet, [x, y - long * 0.81, z], [wide * 1.14, long * 0.36, 0.024], [0.03 * w(i + seed, 2), fold, 0]);
  }
}
/**
 * A soldier's ridge tent: 3.4 m wide, `long` deep, 2.3 m high, open toward -z. The ridge sags between its poles and the cloth
 * between ridge and pegs, wet and dark where it lies on the ground, and there is a light on inside.
 */
function ridgeTent(p: Part, c: number, long: number, seed: number, lit: boolean) {
  const high = 2.3, half = 1.7, rows = 5, across = 7, wet = new Color(c).multiplyScalar(0.58).getHex(), patch = new Color(c).lerp(new Color(0x8a7a5c), 0.35).getHex();
  // Where the cloth is, from peg (0) to ridge (1) and from the mouth (0) to the back (1).
  const at = (s: number, u: number, v: number): Vec3 => {
    const ridge = high - 0.2 * Math.sin(Math.PI * v) - 0.04 * Math.sin(v * 9 + seed), belly = 0.16 * Math.sin(Math.PI * u) * (0.65 + 0.35 * Math.cos(v * Math.PI * 6));
    return [s * (half * (1 - u) - belly * 0.8), ridge * u - belly * 0.55, (v - 0.5) * long];
  };
  for (const s of sides) for (let j = 0; j < rows; j++) for (let i = 0; i < across; i++) {
    const a = at(s, j / rows, (i + 0.5) / across), b = at(s, (j + 1) / rows, (i + 0.5) / across), tall = Math.hypot(b[0] - a[0], b[1] - a[1]);
    // The light stands in the middle third, near the ground, and shines through what is close to it.
    const glow = lit ? Math.max(0, 15 * (1 - Math.abs(j - 1.6) / 2.6) * (1 - Math.abs(i - 3) / 3.4)) : 0;
    p.box(j === 0 ? wet : (i * 5 + j * 3 + seed) % 17 === 4 ? patch : c, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[2]], [0.03, tall * 1.07, (long / across) * 1.05], [0, 0, Math.atan2(a[0] - b[0], b[1] - a[1])], 0, glow);
  }
  // The back is laced shut, the mouth has two flaps, one of them tied back.
  for (let i = 0; i < 8; i++) { const x = (i - 3.5) * 0.4, top = Math.max(0.15, (high - 0.06) * (1 - Math.abs(x) / half)); p.box(i % 3 ? c : wet, [x, top / 2, long / 2 - 0.02], [0.42, top, 0.028], undefined, 0, lit && Math.abs(x) < 0.9 ? 6 : 0); }
  for (let i = 0; i < 4; i++) { const x = 1.5 - i * 0.36, top = Math.max(0.15, (high - 0.05) * (1 - Math.abs(x) / half)); p.box(c, [x, top / 2, -long / 2 - 0.02 - 0.05 * (i % 2)], [0.38, top, 0.028], [0, 0.35 * Math.sin(i * 1.9), 0]); }
  p.line(c, [[-0.3, 1.75, -long / 2], [-0.95, 1.15, -long / 2 - 0.1], [-1.4, 0.5, -long / 2 + 0.02]], 0.26); p.ring(ROPE, [-0.95, 1.15, -long / 2 - 0.1], 0.32, 0.32, [1.2, 0, 0.7]);
  for (const s of sides) p.rod(DARK, [0, 0, s * (long / 2 - 0.1)], [0.02 * s, high + 0.22, s * (long / 2 - 0.1)], 0.085);
  p.line(DARK, [[0, high, -long / 2 - 0.2], [0, high - 0.17, 0], [0, high, long / 2 + 0.2]], 0.07);
  for (const s of sides) for (const v of [-0.5, -0.17, 0.17, 0.5]) { const peg: Vec3 = [s * (half + 0.95), 0.05, v * long * 1.12]; p.line(ROPE, [[s * half * 0.62, 0.86, v * long], [s * (half + 0.2), 0.42, v * long * 1.05], peg], 0.022); p.rod(WET, [peg[0] - s * 0.05, -0.1, peg[2]], [peg[0] + s * 0.08, 0.2, peg[2]], 0.045); }
  for (const s of sides) { p.line(ROPE, [[0, high + 0.1, s * long / 2], [0, 1.1, s * (long / 2 + 0.85)], [0.1, 0.03, s * (long / 2 + 1.5)]], 0.024); }
  // Straw, somebody's blanket, boots at the entrance, a chest.
  p.box(0x5f5132, [0, 0.03, 0.1], [2.5, 0.06, long * 0.8]); for (let i = 0; i < 14; i++) p.rod(i % 2 ? 0x74633d : 0x584a2d, [1.1 * w(i), 0.07, long * 0.36 * w(i, 3)], [1.1 * w(i) + 0.3 * w(i, 5), 0.08, long * 0.36 * w(i, 3) + 0.2], 0.012);
  for (const s of sides) { p.box(s > 0 ? WINE : 0x3b4038, [s * 0.8, 0.13, 0.3], [0.62, 0.14, 1.75], [0, 0.06 * s, 0], 0.06); p.egg(CLOTH, [s * 0.8, 0.2, 1], [0.44, 0.16, 0.28]); }
  for (const x of [-0.4, -0.22]) { p.box(0x2b211b, [x, 0.06, -long / 2 + 0.25], [0.1, 0.09, 0.27], [0, 0.2, 0], 0.03); p.rod(0x2b211b, [x, 0.08, -long / 2 + 0.33], [x, 0.3, -long / 2 + 0.34], 0.11); }
}
/** A wheel of a cart: rim, hub, spokes. Its axle runs along x. */
function cartWheel(p: Part, [x, y, z]: Vec3, wide: number) {
  p.ring(0x3a2a1f, [x, y, z], wide, wide, [0, Math.PI / 2, 0]); p.ring(IRON, [x, y, z], wide * 1.05, wide * 1.05, [0, Math.PI / 2, 0]); p.rod(DARK, [x - 0.14, y, z], [x + 0.14, y, z], 0.17);
  for (let k = 0; k < 8; k++) p.rod(WET, [x, y, z], [x, y + Math.cos(k * 0.785) * wide * 0.48, z + Math.sin(k * 0.785) * wide * 0.48], 0.045);
}
/** A suitcase, shut. Origin on the ground. */
function suitcase(p: Part, [x, y, z]: Vec3, c: number, size: Vec3, turn: number, tilt = 0) {
  p.box(c, [x, y + size[1] / 2, z], size, [tilt, turn, 0], 0.035);
  p.box(0x1c1c1d, [x, y + size[1] / 2, z], [size[0] * 1.01, 0.02, size[2] * 1.01], [tilt, turn, 0]); p.ring(0x1c1c1d, [x, y + size[1] + 0.03, z], 0.15, 0.1, [0, turn, 0]);
}
/**
 * Old oak, hacked through at one end or both: furrowed bark in one skin, and pale faces that no saw has made level. `mid` runs 0 to 1 along it,
 * `wide` is its radius there and round it, `cut` how far the wood stands out at the start and at the end (0: no face).
 */
function timber(p: Part, long: number, mid: (t: number) => Vec3, wide: (t: number, a: number) => number, cut: [number, number], seed: number, ROUND = 96) {
  const FACE = 7, [a, b] = [mid(0), mid(1)], along = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), over = new Vector3().crossVectors(along, Math.abs(along.z) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 0, 1)).normalize(), side = new Vector3().crossVectors(over, along);
  const at: number[] = [], own: number[] = [], index: number[] = [], color = new Color(), v = new Vector3();
  // Plates between furrows that wander, part and meet again.
  const plate = (t: number, r: number) => { const y = t * long, k = Math.sin(5 * r + 1.3 * Math.sin(y * 2.9 + seed) + 0.8 * Math.sin(2 * r + y * 1.7)), n = Math.sin(7 * r - 1.7 * Math.sin(y * 3.7 + seed * 2)), c = Math.sin(y * 7 + 4 * Math.sin(r * 3 + seed) + 2 * n); const d = Math.min(1, Math.min(Math.abs(k), Math.abs(n) + 0.12) / 0.7); return d * d * (3 - 2 * d) * (0.84 + 0.16 * Math.min(1, 3 * Math.abs(c))); };
  const row = (t: number, put: (r: number) => [number, number, number, number]) => { for (let i = 0; i <= ROUND; i++) { const r = (i / ROUND) * Math.PI * 2, [radius, out, shade, pale] = put(r); v.set(...mid(t)).addScaledVector(along, out).addScaledVector(side, radius * Math.cos(r)).addScaledVector(over, radius * Math.sin(r)); at.push(v.x, v.y, v.z); color.set(pale ? 0x9b8059 : 0x5b4d40).multiplyScalar(shade); own.push(color.r, color.g, color.b, 1); } };
  const skin = (rows: number) => { const from = at.length / 3 - rows * (ROUND + 1); for (let y = 0; y + 1 < rows; y++) for (let i = 0; i < ROUND; i++) { const q = from + y * (ROUND + 1) + i, o = q + ROUND + 1; index.push(q, q + 1, o, q + 1, o + 1, o); } };
  const rows = Math.max(9, Math.round(long * 9));
  for (let y = 0; y < rows; y++) { const t = y / (rows - 1); row(t, (r) => { const h = plate(t, r); return [wide(t, r) * (1 - 0.075 * (1 - h)), 0, 0.42 + 0.6 * h, 0]; }); }
  skin(rows);
  for (const [t, out, way] of [[0, cut[0], -1], [1, cut[1], 1]]) if (out) {
    // Strokes from two sides leave a ridge across, and every stroke its own step.
    const face = (k: number, r: number): [number, number, number, number] => { const s = k / (FACE - 1), x = (1 - s) * Math.cos(r), z = (1 - s) * Math.sin(r), step = Math.sin(x * 9 + 2 * Math.sin(z * 4 + seed)) * 0.16, ridge = 1 - Math.min(1, Math.abs(z + 0.12 * Math.sin(x * 5 + seed)) * 1.15); return [wide(t, r) * (1 - s) * 0.985, way * out * (s ? ridge + step * (1 - s) : 0.02), (0.78 + 0.24 * Math.sin(x * 9 + 3 * z + seed) * 0.6) * (s > 0.72 ? 0.72 : s < 0.1 ? 0.6 : 1), 1]; };
    for (let n = 0; n < FACE; n++) { const k = way > 0 ? n : FACE - 1 - n; row(t, (r) => face(k, r)); }
    skin(FACE);
  }
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(at, 3)); g.setAttribute('own', new Float32BufferAttribute(own, 4)); g.setIndex(index); g.computeVertexNormals(); p.mesh(0x5b4d40, g);
}
/** What an axe throws out, flat on the ground. */
function chips(p: Part, x: number, z: number, many: number) {
  for (let i = 0; i < many; i++) p.fragment([0x9b8059, 0x8a7049, 0x7a6040][i % 3], [x + 0.5 * w(i, 2), 0.02, z + 0.62 * w(i, 3)], [0.07 + 0.03 * w(i), 0.022, 0.12], [0.2 * w(i, 4), i * 1.7, 0.2 * w(i, 6)]);
}
/** The gate under the bridge, as carpenters build one who have a hardware store and four days. Origin at the foot of the leaf, x along it. */
/**
 * What gets the grain, the weave and the mud of `material()` in ../bowl/kit.ts: cloth and wood that stand on the ground. The mud there reaches
 * almost a metre up from a model's own foot, so nothing small, nothing that is carried or lies on something, and nothing of tin.
 */
export const rough = new Set<string>(['tollTentA', 'tollTentB', 'tollTentC', 'tollFallen', 'tollScrap', 'tollLeaf', 'tollWicket', 'tollPatch', 'tollPallets', 'tollTree', 'tollTrunk', 'tollCrown', 'tollStump', 'tollDesk', 'tollCart', 'tollBatteries', 'tollWashing', 'tollPicket'] satisfies (keyof typeof tollKit)[]);
export const tollKit = {
  tollLeaf(p: Part) {
    // Roof beams on end, no two alike, sharpened with an axe.
    for (let i = 0; i < 13; i++) {
      const x = -2.22 + i * 0.37, tall = 3.9 + ((i * 7) % 5) * 0.13, c = i % 4 === 1 ? oak : i % 3 ? WET : DARK;
      p.box(c, [x, tall / 2, ((i * 5) % 3) * 0.03], [0.33, tall, 0.2], [0, 0, ((i * 3) % 5 - 2) * 0.006], 0.02);
      p.box(c, [x, tall + 0.07, ((i * 5) % 3) * 0.03], [0.2, 0.26, 0.16], [0, 0, 0.785]);
    }
    for (const y of [0.75, 2.05, 3.3]) p.box(DARK, [0, y, 0.2], [4.75, 0.26, 0.16], undefined, 0.02);
    for (const s of sides) p.box(DARK, [s * 0.6, 2, 0.26], [0.2, 3.3, 0.12], [0, 0, s * 0.62]);
    for (const y of [0.75, 2.05, 3.3]) for (let i = 0; i < 6; i++) p.egg(steel, [-2 + i * 0.8, y, 0.3], [0.09, 0.09, 0.05]);
    // The ring the chain goes through, on a plate.
    p.box(tar, [1.6, 1.15, -0.13], [0.5, 0.5, 0.05]);
    p.ring(steel, [1.6, 1.05, -0.24], 0.42);
  },
  /** The wicket beside it: 2.6 m of whatever was left. Two house doors, a road sign with its back to you, half a pallet and three beams to hold them. */
  tollWicket(p: Part) {
    for (const x of [-1.2, 0, 1.2]) p.box(x ? WET : DARK, [x, 2.3, 0.04], [0.2, 4.6 + x * 0.1, 0.2], undefined, 0.02);
    for (const s of sides) houseDoor(p, [s * 0.6, 1.1, -0.06], s > 0 ? 0x4a2622 : 0x33463f, [0, 0, s * 0.03]);
    signBack(p, [0.05, 2.95, -0.09], 2.3, 1.3, [0, 0, -0.05]);
    pallet(p, [-0.5, 4.1, -0.06], [0.05, 0, 0.11]);
    for (const y of [0.4, 2.2, 3.9]) p.box(DARK, [0, y, 0.2], [2.6, 0.22, 0.14], undefined, 0.02);
  },
  /** What fills the gap beside the wrecks, and no two layers of it the same: guard rail, doors, pallets, a mattress, a tree. Origin on the ground. */
  tollPatch(p: Part) {
    for (const s of sides) p.box(WET, [s * 1.2, 2.3, 0.12], [0.24, 4.7, 0.24], [0, 0, s * 0.015], 0.03);
    houseDoor(p, [-0.78, 1.04, -0.05], 0x56352a, [-0.05, 0, 0.04]); pallet(p, [0.5, 0.62, -0.04], [-0.06, 0, -0.05]);
    guardRail(p, [-1.5, 1.32, -0.2], [1.6, 1.24, -0.2]);
    p.box(0x6a6a5e, [0.42, 2.02, -0.02], [1.35, 0.9, 0.2], [0.1, 0, 0.12], 0.08); for (let i = 0; i < 4; i++) p.box(0x55564c, [0.42 + (i - 1.5) * 0.31, 2.02, -0.125], [0.02, 0.84, 0.01], [0.1, 0, 0.12]);
    pallet(p, [-0.72, 2.6, -0.03], [0.04, 0, 1.63]);
    signBack(p, [0.5, 3.15, -0.1], 1.5, 0.95, [0, 0, 0.09]);
    guardRail(p, [-1.45, 3.78, -0.16], [1.5, 3.95, -0.16]);
    limb(p, [1.3, 0.1, -0.35], [-1.3, 4.5, -0.3], 3);
  },
  /** A car nobody will move again: burned to the metal, no glass, no tires, the hood gone. Origin on the ground, nose toward -z. */
  tollWreck(p: Part) {
    shell(p, RUST, 0x4d3124, tar);
    for (const s of sides) for (const z of [-1.32, 1.36]) { p.rod(tar, [s * 0.68, 0.24, z], [s * 0.86, 0.24, z], 0.44); p.rod(0x55504a, [s * 0.855, 0.24, z], [s * 0.875, 0.24, z], 0.2); }
    p.fragment(0x241d1a, [0, 0.62, -1.5], [0.9, 0.4, 0.8], [0.4, 1, 0.2]);
    for (let i = 0; i < 7; i++) p.fragment(i % 2 ? 0x1f1b19 : 0x4a3328, [1.1 * w(i), 0.03, 2.2 * w(i, 3)], [0.2, 0.08, 0.16], [i, i * 2, 0]);
  },
  /** A length of road barrier, cast concrete: broad at the foot, narrow at the top, with the slots of the fork lift and the eyes its neighbours hang on. Origin on the ground, length along z. It goes deep, for ground that falls away under it. */
  tollBlock(p: Part) {
    const pale = 0x8f8c84, shade = 0x6f6c66, long = 3.5;
    p.box(shade, [0, -0.16, 0], [0.6, 0.48, long], undefined, 0.015);
    for (const s of sides) { p.box(pale, [s * 0.165, 0.2, 0], [0.04, 0.3, long - 0.01], [0, 0, s * 0.92]); p.box(pale, [s * 0.115, 0.6, 0], [0.05, 0.56, long - 0.01], [0, 0, s * 0.11]); }
    p.box(pale, [0, 0.5, 0], [0.22, 0.74, long], undefined, 0.012); p.box(0x9a978e, [0, 0.865, 0], [0.18, 0.03, long - 0.02], undefined, 0.01);
    for (const s of sides) for (const z of [-0.75, 0.75]) p.box(0x24221f, [s * 0.296, -0.0, z], [0.012, 0.1, 0.42]);
    for (const s of sides) for (const z of [-1.1, 0, 1.1]) p.box(0xc8872a, [s * 0.15, 0.7, z], [0.012, 0.07, 0.12], [0, 0, s * 0.11]);
    for (const e of sides) for (const y of [0.25, 0.62]) p.rod(IRON, [-0.09, y, e * (long / 2 + 0.04)], [0.09, y, e * (long / 2 + 0.04)], 0.03);
    for (let i = 0; i < 9; i++) { const z = 1.7 * w(i, 2), s = sides[i % 2]; p.box(i % 3 ? 0x6a5544 : 0x55524d, [s * (0.143 - 0.012 * (i % 3)), 0.62 - 0.05 * (i % 4), z], [0.006, 0.34 - 0.06 * (i % 3), 0.03 + 0.02 * (i % 4)], [0, 0, s * 0.11]); }
  },
  /** The same car on its side, roof toward -x: chassis, exhaust and four wheels in the air. Origin on the ground, length along z. */
  tollCarSide(p: Part) {
    const on: Vec3 = [0, 0.88, 0], roll = (at: Vec3): Vec3 => [on[0] - (at[1] - 0.7), on[1] + at[0], at[2]], part = (c: number, at: Vec3, size: Vec3, bevel = 0) => p.box(c, roll(at), [size[1], size[0], size[2]], undefined, bevel);
    part(PLUM, [0, 0.55, 0], [1.72, 0.5, 4.3], 0.12); part(0x15181b, [0, 0.98, 0.3], [1.5, 0.42, 2.1], 0.1); part(PLUM, [0, 1.24, 0.35], [1.38, 0.07, 1.65], 0.03);
    for (const s of sides) for (const z of [-0.72, 0.35, 1.36]) part(PLUM, [s * 0.72, 1, z], [0.07, 0.46, 0.09]);
    part(0x1d1c1b, [0, 0.27, 0], [1.4, 0.1, 3.9]); p.line(0x5a4a3f, [[0.42, 0.95, -1.4], [0.46, 0.8, -0.2], [0.48, 1.05, 0.9], [0.46, 1.1, 2.1]], 0.08); p.rod(0x5a4a3f, [0.48, 1.05, 0.7], [0.48, 1.08, 1.3], 0.2);
    for (const s of sides) for (const z of [-1.36, 1.36]) { const c = roll([s * 0.78, 0.3, z]); p.rod(0x121314, [c[0], c[1] - 0.1, c[2]], [c[0], c[1] + 0.1, c[2]], 0.64); p.rod(0x6b6c69, [c[0], c[1] - 0.105, c[2]], [c[0], c[1] + 0.105, c[2]], 0.36); }
    for (const z of [-1.36, 1.36]) p.rod(0x26221f, [0.42, 0.2, z], [0.42, 1.56, z], 0.1);
    for (const s of sides) p.box(0x8d8f88, roll([s * 0.55, 0.66, -2.14]), [0.16, 0.32, 0.04]);
  },
  /** Their winch behind the gate: a drum with cable between two posts, a wheel of spokes at each end. */
  tollWinch(p: Part) {
    for (const s of sides) { p.box(WET, [s * 0.55, 0.6, 0], [0.16, 1.2, 0.5], undefined, 0.02); p.rod(steel, [s * 0.5, 0.95, 0], [s * 0.86, 0.95, 0], 0.07); for (let i = 0; i < 4; i++) p.rod(wood, [s * 0.8, 0.95, 0], [s * 0.8, 0.95 + Math.cos(i * 1.57 + 0.4) * 0.62, Math.sin(i * 1.57 + 0.4) * 0.62], 0.06); }
    p.rod(DARK, [-0.5, 0.95, 0], [0.5, 0.95, 0], 0.32);
    for (let i = 0; i < 7; i++) p.ring(steel, [-0.36 + i * 0.12, 0.95, 0], 0.4, 0.4, [0, 1.57, 0]);
  },
  /** Steel doors out of a shop, leaning on each other. Origin on the ground. */
  tollDoors(p: Part) {
    for (let i = 0; i < 3; i++) {
      const z = i * 0.13, c = [0x59636b, 0x6f3f36, 0x4b5a4e][i];
      p.box(c, [i * 0.12 - 0.1, 1, z], [0.92, 2.05, 0.05], [0.13, 0, 0.02 * i], 0.01);
      p.egg(steel, [i * 0.12 + 0.26, 0.98, z - 0.06], [0.06, 0.06, 0.05]);
    }
    p.box(0x7d8079, [-0.1, 1.5, -0.1], [0.34, 0.2, 0.01], [0.13, 0, 0]);
  },
  /** Two of them wired across the front of a truck. Origin where the bumper is, looking toward -z. */
  tollRam(p: Part) {
    for (const s of sides) p.box(s > 0 ? 0x59636b : 0x6f3f36, [0, 0.42 + (s > 0 ? 0.62 : 0), -0.04 * s], [1.98, 0.6, 0.05], [0.06 * s, 0, 0.025 * s], 0.01);
    for (const x of [-0.72, -0.2, 0.55]) p.rod(tar, [x, 0.12, -0.08], [x + 0.06, 1.32, -0.08], 0.018);
  },
  /** An ice chest and a tool bag full of other people's medicine. */
  tollChest(p: Part) {
    p.box(0xb8443a, [0, 0.24, 0], [0.86, 0.46, 0.48], undefined, 0.04);
    p.box(0xe6e3d8, [0, 0.52, 0], [0.9, 0.1, 0.52], undefined, 0.03);
    p.box(0xe6e3d8, [0, 0.27, -0.245], [0.2, 0.06, 0.01]); p.box(0xe6e3d8, [0, 0.27, -0.246], [0.06, 0.2, 0.01]);
    p.box(0x37424a, [0.78, 0.17, 0.05], [0.5, 0.32, 0.34], [0, 0.3, 0], 0.08);
    p.ring(tar, [0.78, 0.36, 0.05], 0.13);
  },
  /** Two bottles from behind the grill. */
  tollGas(p: Part) {
    for (const s of sides) { p.rod(0xd8d6cb, [s * 0.24, 0.05, s * 0.04], [s * 0.24, 0.46, s * 0.04], 0.32); p.ring(steel, [s * 0.24, 0.54, s * 0.04], 0.1); p.egg(steel, [s * 0.24, 0.5, s * 0.04], [0.08, 0.1, 0.08]); }
  },

  // ---- Light. Nobody has mains here, and nobody brought a lamp from beside his bed.
  /** An iron lantern with panes of horn. Origin at its foot, the candle at 0.15 m. */
  tollLantern(p: Part) {
    p.rod(IRON, [0, 0, 0], [0, 0.03, 0], 0.2); p.rod(IRON, [0, 0.29, 0], [0, 0.32, 0], 0.2);
    p.turn(IRON, [0, 0.32, 0], [[0.11, 0], [0.075, 0.05], [0.03, 0.1], [0, 0.11]]); p.ring(IRON, [0, 0.47, 0], 0.11);
    for (let i = 0; i < 6; i++) { const a = i * 1.047; p.rod(IRON, [0.088 * Math.cos(a), 0.02, 0.088 * Math.sin(a)], [0.088 * Math.cos(a), 0.3, 0.088 * Math.sin(a)], 0.014); p.box(0xd98f3c, [0.074 * Math.cos(a + 0.52), 0.16, 0.074 * Math.sin(a + 0.52)], [0.07, 0.24, 0.004], [0, -a - 0.52 + Math.PI / 2, 0], 0, 150); }
  },
  /** The same on a crook, stuck into a bucket of gravel. Origin on the ground, the lantern hangs at 1.62 m, 0.34 m toward -z. */
  tollCrook(p: Part) {
    p.turn(0x3c4044, [0, 0, 0], [[0, 0], [0.13, 0], [0.17, 0.3], [0.155, 0.3], [0.12, 0.04]]); for (let i = 0; i < 7; i++) p.fragment(0x55534e, [0.09 * w(i), 0.25, 0.09 * w(i, 3)], [0.08, 0.06, 0.07], [i, i, 0]);
    p.line(WET, [[0, 0.05, 0], [0.03, 1.2, 0.02], [0, 2.1, 0], [0, 2.32, -0.14], [0, 2.18, -0.34]], 0.05); p.rod(IRON, [0, 2.18, -0.34], [0, 2.08, -0.34], 0.014);
  },
  /** An oil drum somebody has beaten holes into. Origin on the ground; the fire on top is the simulation's. */
  tollBrazier(p: Part) {
    for (let i = 0; i < 3; i++) p.fragment(0x504e4a, [0.24 * Math.cos(i * 2.09), 0.06, 0.24 * Math.sin(i * 2.09)], [0.2, 0.16, 0.2], [i, i, i]);
    p.rod(0x3a2a22, [0, 0.12, 0], [0, 0.86, 0], 0.58); p.rod(0x140f0d, [0, 0.86, 0], [0, 0.865, 0], 0.5);
    for (const y of [0.13, 0.38, 0.62, 0.86]) p.ring(y === 0.86 ? 0x241a16 : 0x33251f, [0, y, 0], 0.6, 0.6, [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 18; i++) { const a = i * 0.698 + (i > 8 ? 0.35 : 0), y = i > 8 ? 0.5 : 0.25; p.box(EMBER, [0.292 * Math.cos(a), y, 0.292 * Math.sin(a)], [0.05, 0.085, 0.012], [0, Math.PI / 2 - a, 0.2 * w(i)], 0, 85); }
    for (let i = 0; i < 6; i++) p.rod(i % 2 ? 0x2a1c14 : 0x4a3626, [0.15 * w(i), 0.7, 0.15 * w(i, 3)], [0.3 * w(i, 5), 1.06 + 0.1 * w(i), 0.3 * w(i, 7)], 0.06);
    for (let i = 0; i < 6; i++) p.egg(EMBER, [0.18 * w(i, 7), 0.87, 0.18 * w(i, 5)], [0.12, 0.05, 0.12], undefined, 70);
  },
  /** A flare out of a glove box, lying on the road. The burning end is at -z. */
  tollFlare(p: Part) {
    p.rod(0x7c1f1a, [0, 0.02, 0.02], [0, 0.02, 0.28], 0.032); p.rod(0x2b2b2b, [0, 0.02, 0.24], [0, 0.02, 0.29], 0.036); p.egg(0xff3a2c, [0, 0.03, -0.01], [0.06, 0.055, 0.09], undefined, 900);
  },
  /** One lens of a hazard light, on. It goes on the corner of a car. */
  tollBlinker(p: Part) { p.box(0xff8a12, [0, 0, 0], [0.17, 0.09, 0.05], undefined, 0.02, 320); },

  // ---- The camp behind the wall
  tollTentA(p: Part) { ridgeTent(p, CLOTH, 4.2, 1, true); },
  tollTentB(p: Part) { ridgeTent(p, SOAKED, 3.6, 6, false); },
  tollTentC(p: Part) { ridgeTent(p, 0x54332f, 4, 11, true); },
  /** A tent somebody has driven over: a heap of wet cloth with a pole through it. */
  tollFallen(p: Part) {
    for (let i = 0; i < 26; i++) { const a = i * 2.4, d = 1.9 * Math.sqrt(i / 26); p.box(i % 3 ? SOAKED : CLOTH, [d * Math.cos(a), 0.1 + 0.26 * (1 - d / 2) + 0.06 * w(i), d * 1.15 * Math.sin(a)], [0.95, 0.035, 0.8], [0.35 * w(i), i, 0.35 * w(i, 3)]); }
    p.rod(DARK, [-1.6, 0.1, -0.8], [1.3, 0.55, 0.6], 0.08); p.rod(DARK, [0.3, 0.05, 1.7], [0.9, 0.4, 0.2], 0.08); p.line(ROPE, [[-1.9, 0.04, 0.6], [-1, 0.3, 0.4], [0.2, 0.42, 0.9], [1.5, 0.05, 1.8]], 0.022);
  },
  /** What is left of anything made of wood after a truck. */
  tollScrap(p: Part) {
    for (let i = 0; i < 16; i++) p.box([WET, DARK, 0x4a2f26][i % 3], [1.3 * w(i), 0.05 + 0.03 * (i % 4), 1.1 * w(i, 3)], [0.5 + 0.6 * Math.abs(w(i, 5)), 0.035, 0.12], [0.12 * w(i), i * 1.1, 0.12 * w(i, 7)]);
    for (let i = 0; i < 5; i++) p.box([0x45566a, 0x6d3336, 0x6b6656][i % 3], [1.5 * w(i, 7), 0.03, 1.3 * w(i, 5)], [0.4, 0.03, 0.26], [0.05, i * 1.7, 0.05], 0.012);
  },
  /** Where one pays: a front door on two barrels under a sagging cloth, scales, a money box, a spike full of receipts. The clerk stands at +z. */
  tollDesk(p: Part) {
    for (const s of sides) { const x = s * 0.78; p.turn(WET, [x, 0, 0], [[0, 0], [0.24, 0], [0.31, 0.38], [0.24, 0.76], [0, 0.76]]); for (const y of [0.14, 0.62]) p.ring(IRON, [x, y, 0], 0.54, 0.54, [Math.PI / 2, 0, 0]); }
    p.box(0x4a2f26, [0, 0.79, 0], [2.3, 0.055, 0.88], undefined, 0.01); for (const x of [-0.62, 0.35]) p.box(0x39241d, [x, 0.822, 0], [0.8, 0.008, 0.52]);
    p.box(DARK, [-0.72, 0.93, 0.05], [0.44, 0.22, 0.3], undefined, 0.02); for (const s of sides) p.box(IRON, [-0.72 + s * 0.14, 0.93, 0.05], [0.04, 0.235, 0.315]);
    p.rod(IRON, [0.24, 0.82, 0.12], [0.24, 1.2, 0.12], 0.026); p.rod(IRON, [0.02, 1.2, 0.12], [0.46, 1.16, 0.12], 0.02); for (const s of sides) { p.rod(ROPE, [0.24 + s * 0.22, 1.18 - s * 0.02, 0.12], [0.24 + s * 0.22, 0.97 - s * 0.02, 0.12], 0.008); p.egg(brass, [0.24 + s * 0.22, 0.95 - s * 0.02, 0.12], [0.19, 0.035, 0.19]); }
    p.rod(IRON, [0.78, 0.82, 0.16], [0.78, 1.06, 0.16], 0.01); for (let i = 0; i < 9; i++) p.box(0xa69a7e, [0.78, 0.835 + i * 0.012, 0.16], [0.11, 0.003, 0.17], [0, i * 0.5, 0.04 * w(i)]);
    for (const s of sides) for (const z of [-1, 1]) p.rod(WET, [s * 1.5, 0, z * 1.05], [s * 1.46, z > 0 ? 2.05 : 2.45, z * 1.02], 0.07);
    for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) { const u = (i + 0.5) / 7, v = (j + 0.5) / 5, low = 0.24 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v); p.box((i + j * 2) % 5 ? SOAKED : CLOTH, [(u - 0.5) * 3.1, 2.46 - 0.4 * v - low, (v - 0.5) * 2.25], [0.46, 0.026, 0.48], [0.19 + 0.2 * Math.cos(Math.PI * v), 0, -0.22 * Math.cos(Math.PI * u)]); }
    cloth(p, WINE, 0x2e0e11, [-1.5, 2.44, -1.1], [1.5, 2.44, -1.1], 0.36, 0.05, 2);
  },
  /** A two-wheeled cart, its shafts down, loaded with what people had in their cars. Shafts toward -z. */
  tollCart(p: Part) {
    for (const s of sides) cartWheel(p, [s * 0.86, 0.62, 0.1], 1.24);
    p.rod(DARK, [-0.9, 0.62, 0.1], [0.9, 0.62, 0.1], 0.09);
    for (let i = 0; i < 6; i++) p.box(i % 2 ? WET : DARK, [(i - 2.5) * 0.24, 0.76, 0.15], [0.225, 0.05, 2.1], [0.05, 0, 0]);
    for (const s of sides) { p.rod(WET, [s * 0.64, 0.7, -0.8], [s * 0.42, 0.08, -2.5], 0.085); for (let k = 0; k < 4; k++) p.rod(DARK, [s * 0.72, 0.76, -0.7 + k * 0.58], [s * 0.78, 1.32, -0.72 + k * 0.6], 0.05); for (const y of [1, 1.27]) p.rod(WET, [s * 0.75, y, -0.86], [s * 0.76, y, 1.2], 0.05); }
    suitcase(p, [-0.3, 0.8, 0.6], 0x31465a, [0.62, 0.26, 0.86], 0.1); suitcase(p, [0.36, 0.8, 0.5], 0x5a2a2c, [0.5, 0.3, 0.7], -0.2); suitcase(p, [-0.18, 1.07, 0.5], 0x3e4a3a, [0.7, 0.24, 0.5], 0.5);
    p.box(0x17191b, [0.2, 1.22, -0.35], [1.05, 0.62, 0.07], [0.2, 0.3, 0.06], 0.02); p.box(0x5d5140, [-0.4, 0.95, -0.4], [0.42, 0.36, 0.42], [0, 0.3, 0], 0.01);
    for (const [x, y, z] of [[0.05, 1.5, 0.75], [0.62, 1.42, 0.42]]) p.ring(0x1b1b1c, [x, y, z], 0.62, 0.62, [0.3, 0.7, 0.2]); p.rod(0x74382c, [0.05, 1.5, 0.75], [0.62, 1.42, 0.42], 0.04);
    p.line(ROPE, [[-0.8, 1.2, -0.2], [-0.1, 1.62, 0], [0.82, 1.2, 0.3]], 0.03); p.line(ROPE, [[-0.8, 1.2, 0.9], [0, 1.45, 0.8], [0.82, 1.2, 0.9]], 0.03);
  },
  /** A hand cart with nothing on it but car batteries, forty of them, handles up, and the leads hanging out. Shafts toward -z. */
  tollBatteries(p: Part) {
    for (const s of sides) cartWheel(p, [s * 0.66, 0.42, 0.15], 0.84);
    p.rod(DARK, [-0.7, 0.42, 0.15], [0.7, 0.42, 0.15], 0.07);
    for (let i = 0; i < 5; i++) p.box(i % 2 ? WET : DARK, [(i - 2) * 0.22, 0.52, 0.15], [0.205, 0.045, 1.5], [0.03, 0, 0]);
    for (const s of sides) { p.rod(WET, [s * 0.5, 0.5, -0.55], [s * 0.36, 0.62, -1.5], 0.06); p.box(DARK, [s * 0.55, 0.66, 0.15], [0.04, 0.2, 1.46]); }
    p.rod(WET, [-0.4, 0.62, -1.48], [0.4, 0.62, -1.48], 0.05);
    for (let i = 0; i < 20; i++) {
      const top = i > 13, k = top ? i - 14 : i, x = top ? (k % 3 - 1) * 0.3 + 0.05 : (k % 4 - 1.5) * 0.26, z = top ? 0.02 + Math.floor(k / 3) * 0.24 : -0.42 + Math.floor(k / 4) * 0.34, y = top ? 0.86 : 0.65, t = 0.12 * w(i);
      p.box([0x17191b, 0x20262b, 0x1b1b1c][i % 3], [x, y, z], [0.235, 0.19, 0.17], [0, t, 0], 0.012); p.box([0x5a2320, 0x2b3f52, 0x5b5540][i % 3], [x, y + 0.1, z], [0.225, 0.02, 0.16], [0, t, 0]);
      for (const s of sides) p.rod(s > 0 ? 0x9a7f45 : 0x6d7073, [x + s * 0.08, y + 0.1, z - 0.05], [x + s * 0.08, y + 0.135, z - 0.05], 0.022);
    }
    for (let i = 0; i < 5; i++) p.line(i % 2 ? 0x6b1f1b : 0x141516, [[0.5 * w(i), 0.98, 0.1 * i - 0.2], [0.6, 0.86 + 0.05 * w(i, 3), 0.1 * i - 0.12], [0.68, 0.5, 0.12 * i - 0.2]], 0.016);
  },
  /** A car's hood, open. Its hinge is the origin, the car's nose is toward -z. */
  tollHood(p: Part) {
    p.box(0x3b3f43, [0, 0.52, -0.42], [1.34, 1.16, 0.035], [-0.68, 0, 0], 0.02); p.box(0x25282b, [0, 0.5, -0.45], [1.1, 0.9, 0.02], [-0.68, 0, 0]);
    p.rod(0x6b6c69, [0.52, -0.05, -0.95], [0.5, 0.88, -0.74], 0.014); p.box(0x141516, [0, -0.08, -0.62], [1.2, 0.05, 1]);
  },
  /** A pot on three legs over what is left of a pallet, bowls, a ladle, a sack. The fire under it is the simulation's or nobody's. */
  tollPot(p: Part) {
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.3; p.rod(IRON, [0.78 * Math.cos(a), 0, 0.78 * Math.sin(a)], [0.04 * Math.cos(a), 1.62, 0.04 * Math.sin(a)], 0.035); }
    p.rod(IRON, [0, 1.6, 0], [0, 0.92, 0], 0.016); p.ring(IRON, [0, 0.86, 0], 0.5, 0.42);
    p.turn(0x1d1e20, [0, 0.36, 0], [[0, 0], [0.17, 0.02], [0.27, 0.14], [0.29, 0.28], [0.25, 0.4], [0.29, 0.44], [0.26, 0.44], [0.22, 0.39]]); p.rod(0x4e3a26, [0, 0.72, 0], [0, 0.725, 0], 0.46);
    for (let i = 0; i < 10; i++) { const a = i * 0.628; p.fragment(0x4b4844, [0.56 * Math.cos(a), 0.05, 0.56 * Math.sin(a)], [0.24, 0.18, 0.22], [i, i, i]); }
    for (let i = 0; i < 5; i++) p.rod(0x231711, [0.42 * Math.cos(i * 1.25), 0.06, 0.42 * Math.sin(i * 1.25)], [-0.05 * Math.cos(i), 0.2, 0.05 * Math.sin(i)], 0.08);
    for (let i = 0; i < 6; i++) p.egg(EMBER, [0.22 * w(i, 7), 0.08, 0.22 * w(i, 5)], [0.17, 0.05, 0.14], undefined, 60);
    p.rod(WET, [0.1, 0.7, 0.06], [0.42, 1.12, 0.16], 0.03);
    for (const [x, z, y] of [[1.02, 0.42, 0], [1.1, 0.44, 0.07], [1.05, 0.4, 0.14], [-1.05, 0.66, 0]]) p.turn(0x66513a, [x, y, z], [[0, 0], [0.07, 0], [0.12, 0.07], [0.105, 0.07], [0.05, 0.02]]);
    p.egg(0x6a5b41, [-0.95, 0.24, -0.62], [0.48, 0.56, 0.42]); p.ring(ROPE, [-0.95, 0.46, -0.62], 0.2, 0.2, [1.5, 0, 0]);
  },
  /** Washing in the rain, because it was Tuesday: hose, a shirt with a lozenge, a blanket, on a rope between two spears. 5 m along x. */
  tollWashing(p: Part) {
    for (const s of sides) { p.rod(WET, [s * 2.5, -0.1, 0], [s * 2.58, 2.25, 0], 0.05); p.box(steel, [s * 2.585, 2.36, 0], [0.06, 0.24, 0.014]); p.line(ROPE, [[s * 2.56, 1.9, 0], [s * 2.9, 1, 0.1], [s * 3.2, 0.02, 0.15]], 0.02); }
    p.line(ROPE, [[-2.56, 1.92, 0], [-1.2, 1.72, 0], [0, 1.66, 0], [1.2, 1.72, 0], [2.56, 1.92, 0]], 0.022);
    cloth(p, WINE, 0x2b0d10, [-2.2, 1.86, 0], [-0.95, 1.71, 0], 1.12, 0.02, 1); cloth(p, 0x7b745f, 0x565142, [0.75, 1.68, 0], [1.55, 1.75, 0], 0.86, 0.01, 5);
    for (const s of sides) p.box(0x6c6653, [1.15 + s * 0.56, 1.5, 0.01], [0.34, 0.22, 0.03], [0, 0, s * -0.9]);
    for (const x of [-0.62, -0.42, 0.12, 0.32, 1.95, 2.13]) { p.box(x < 0 ? 0x3a4a3d : x < 1 ? 0x6b3a2a : 0x4d4a3f, [x, 1.33 + Math.abs(x) * 0.06, 0], [0.13, 0.74, 0.03], [0.04, 0.3, 0.03 * w(x * 9)], 0.012); }
    for (const x of [-0.52, 0.22, 2.04]) p.box(x < 0 ? 0x3a4a3d : x < 1 ? 0x6b3a2a : 0x4d4a3f, [x, 1.67 + Math.abs(x) * 0.06, 0], [0.34, 0.16, 0.04], undefined, 0.02);
  },
  /** Where the horses are tied: a rail with rings, a trough made of a bath tub, a net of hay, a saddle. 5 m along x. */
  tollPicket(p: Part) {
    for (const x of [-2.4, 0, 2.4]) p.rod(DARK, [x, -0.1, 0], [x + 0.04, 1.2, 0], 0.12); p.rod(WET, [-2.6, 1.08, 0], [2.6, 1.12, 0], 0.1);
    for (const x of [-1.6, -0.7, 0.8, 1.7]) { p.ring(IRON, [x, 0.98, -0.02], 0.12); p.line(ROPE, [[x, 0.96, 0], [x + 0.1, 0.55, -0.15], [x + 0.2, 0.05, -0.3]], 0.02); }
    p.box(0x8b8b83, [-1.3, 0.3, -0.62], [1.5, 0.46, 0.66], undefined, 0.12); p.box(0x22282b, [-1.3, 0.5, -0.62], [1.3, 0.05, 0.48]);
    p.egg(0x6e5f36, [1.2, 0.36, -0.5], [0.9, 0.72, 0.6]); for (let i = 0; i < 18; i++) p.rod(i % 2 ? 0x7c6b3e : 0x574a2b, [1.2 + 0.55 * w(i), 0.1 + 0.2 * (i % 3), -0.5 + 0.4 * w(i, 3)], [1.2 + 0.7 * w(i, 5), 0.02, -0.5 + 0.5 * w(i, 7)], 0.013);
    p.egg(0x3f2a1d, [2.1, 1.2, 0], [0.5, 0.2, 0.62]); for (const s of sides) p.box(0x33221a, [2.1, 0.96, s * 0.2], [0.4, 0.44, 0.04], [s * -0.25, 0, 0], 0.02); p.box(WINE, [2.1, 1.12, 0], [0.62, 0.05, 0.5], undefined, 0.02);
  },
  /** What they have taken out of a car and gone through: two cases open on the road, clothes in the wet, a child seat, a cooler on its side. */
  tollLuggage(p: Part) {
    for (const [x, z, t, c, inside] of [[-0.7, 0.1, 0.4, 0x2f4356, 0x6f6a5d], [0.72, -0.55, -0.7, 0x4d2c2a, 0x57504a]]) { p.box(c, [x, 0.07, z], [0.78, 0.14, 0.54], [0, t, 0], 0.03); p.box(inside, [x, 0.13, z], [0.7, 0.04, 0.46], [0, t, 0]); p.box(c, [x + 0.42 * Math.sin(t), 0.3, z + 0.42 * Math.cos(t)], [0.78, 0.52, 0.1], [0.28, t, 0], 0.03); }
    for (let i = 0; i < 9; i++) p.box([0x45566a, 0x6d3336, 0x6b6656, 0x37453a, 0x5a4a62][i % 5], [1.5 * w(i), 0.025, 1.3 * w(i, 3)], [0.42 + 0.2 * w(i, 5), 0.03, 0.26], [0.05 * w(i), i * 1.3, 0.05], 0.012);
    p.box(0x2a2c30, [0.1, 0.22, 0.95], [0.44, 0.42, 0.12], [0.3, 0.3, 0.1], 0.05); p.box(0x2a2c30, [0.14, 0.09, 0.78], [0.42, 0.16, 0.4], [0, 0.3, 0.06], 0.06); for (const s of sides) p.box(0x3d4046, [0.12 + s * 0.2, 0.26, 0.86], [0.07, 0.22, 0.3], [0, 0.3, 0], 0.03);
    p.box(0x2c5470, [-1.35, 0.17, -0.75], [0.36, 0.34, 0.58], [0, 0.8, 0.02], 0.03); p.box(0x8f8f86, [-1.1, 0.05, -1], [0.38, 0.05, 0.6], [0, 0.5, 0], 0.02);
    for (let i = 0; i < 5; i++) p.rod(i % 2 ? 0x7a7c78 : 0x5d2f2b, [-0.9 + 0.5 * w(i), 0.035, -1.2 + 0.3 * w(i, 3)], [-0.8 + 0.5 * w(i), 0.035, -1.13 + 0.3 * w(i, 3)], 0.066);
  },
  /** The same car, tidier: spare wheel, jack and four cases in a row by size, with a number chalked on each. */
  tollSorted(p: Part) {
    for (let i = 0; i < 4; i++) { suitcase(p, [(i - 1.5) * 0.62, 0, 0.05 * w(i)], [0x31465a, 0x5a2a2c, 0x3e4a3a, 0x53452f][i], [0.2 + i * 0.03, 0.46 + i * 0.09, 0.5], 0.06 * w(i, 3)); for (let k = 0; k <= i % 3; k++) p.box(0x9a978c, [(i - 1.5) * 0.62 - 0.12 - i * 0.015, 0.36, 0.05 * k - 0.05], [0.004, 0.12, 0.014]); }
    p.rod(0x141516, [1.7, 0.1, 0.1], [1.7, 0.29, 0.1], 0.62); p.rod(0x6b6c69, [1.7, 0.09, 0.1], [1.7, 0.3, 0.1], 0.36); p.rod(0x7a2420, [1.62, 0.32, 0], [1.8, 0.36, 0.3], 0.03);
  },

  // ---- Small things that go on, see life.ts of the mission
  /** Four camp stools round a cooler with a hand of cards on it, and beside it a stove with a kettle. Somebody has just got up. */
  tollKettle(p: Part) {
    p.box(0x2c5470, [0.75, 0.2, 0.1], [0.62, 0.38, 0.42], [0, 0.3, 0], 0.04); p.box(0x8f8f86, [0.75, 0.41, 0.1], [0.65, 0.05, 0.45], [0, 0.3, 0], 0.02);
    for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) p.box(k === 1 ? 0x7d2a28 : 0x9b9483, [0.75 + 0.2 * Math.cos(i * 1.57) + 0.035 * k, 0.442 + 0.002 * k, 0.1 + 0.13 * Math.sin(i * 1.57)], [0.062, 0.002, 0.09], [0, i + k * 0.25, 0]);
    for (const [k, a] of [0.3, 1.9, 3.3, 4.9].entries()) {
      const x = 0.75 + 0.85 * Math.cos(a), z = 0.1 + 0.8 * Math.sin(a), lies = k === 2;
      if (lies) { p.box(0x3f4a34, [x, 0.12, z], [0.36, 0.03, 0.34], [1.3, a, 0]); for (const s of sides) p.rod(IRON, [x - 0.2, 0.05, z + s * 0.16], [x + 0.24, 0.1, z - s * 0.12], 0.022); continue; }
      p.box([0x3f4a34, 0x54332f, 0, 0x3b4654][k], [x, 0.4, z], [0.36, 0.025, 0.34], [0, a, 0], 0.01); for (const s of sides) for (const t of sides) p.rod(IRON, [x + s * 0.15, 0.4, z + t * 0.14], [x - s * 0.15, 0, z + t * 0.14], 0.022);
    }
    p.box(0x3c4636, [-0.35, 0.09, 0], [0.42, 0.13, 0.32], undefined, 0.02); p.rod(0x3f5a3a, [-0.35, 0.09, 0.34], [-0.35, 0.09, 0.62], 0.12); p.rod(IRON, [-0.35, 0.155, 0], [-0.35, 0.175, 0], 0.24);
    for (let i = 0; i < 8; i++) p.egg(0x5a86ff, [-0.35 + 0.08 * Math.cos(i * 0.785), 0.185, 0.08 * Math.sin(i * 0.785)], [0.03, 0.04, 0.03], undefined, 160);
    for (const [x, z] of [[0.52, -0.12], [0.98, 0.34], [1.35, 0.5]]) p.turn(0x6d7270, [x, x > 1.2 ? 0 : 0.435, z], [[0, 0], [0.04, 0], [0.045, 0.09], [0.038, 0.09], [0.034, 0.01]]);
  },
  tollKettlePot(p: Part) {
    p.turn(0x5d6262, [0, 0, 0], [[0, 0], [0.12, 0], [0.135, 0.06], [0.1, 0.15], [0.04, 0.175], [0, 0.18]]); p.rod(0x5d6262, [0.1, 0.07, 0], [0.2, 0.15, 0], 0.035); p.ring(IRON, [0, 0.2, 0], 0.2, 0.16); p.egg(0x22201e, [0, 0.19, 0], [0.035, 0.035, 0.035]);
  },
  /** One wiper. Turns round its origin, the blade lies along +y. */
  tollWiper(p: Part) { p.rod(0x17181a, [0, 0, 0], [0, 0.26, -0.012], 0.018); p.box(0x101112, [0, 0.33, -0.02], [0.016, 0.5, 0.02]); },
  /** A crate with a spike full of receipts, a pad, an ink pot, and a stone so that it all stays there. */
  tollReceipts(p: Part) {
    p.box(WET, [0, 0.34, 0], [0.62, 0.68, 0.46]); for (const y of [0.1, 0.34, 0.58]) p.box(DARK, [0, y, -0.236], [0.63, 0.035, 0.015]); p.rod(IRON, [0.12, 0.68, 0], [0.12, 0.98, 0], 0.01);
    for (let i = 0; i < 22; i++) p.box(i % 6 ? 0xa69a7e : 0x9c8a86, [0.12 + 0.006 * w(i), 0.69 + i * 0.009, 0.006 * w(i, 3)], [0.11, 0.003, 0.17], [0.03 * w(i), i * 0.7, 0.05 * w(i, 5)]);
    p.box(0xa69a7e, [-0.15, 0.7, 0.05], [0.14, 0.03, 0.2], [0, 0.3, 0]); p.turn(0x1b1c22, [-0.2, 0.68, -0.14], [[0, 0], [0.03, 0], [0.034, 0.04], [0.016, 0.055]]); p.fragment(0x56534d, [-0.13, 0.75, 0.05], [0.11, 0.06, 0.09], [0.3, 1, 0.2]);
  },
  /** A fruit crate on a folded cloak, full of telephones, all face up. In front of it a cap, a candle end, three coins. */
  tollPhones(p: Part) {
    p.box(WINE, [0, 0.02, 0], [1.2, 0.04, 0.95], [0, 0.1, 0]); p.box(0x2e0e11, [0.05, 0.05, 0.02], [0.95, 0.03, 0.75], [0, 0.1, 0]);
    p.box(WET, [0, 0.14, 0], [0.72, 0.03, 0.5]); for (const s of sides) { p.box(WET, [0, 0.25, s * 0.25], [0.74, 0.2, 0.02]); p.box(WET, [s * 0.36, 0.25, 0], [0.02, 0.2, 0.5]); for (const t of sides) p.box(DARK, [s * 0.34, 0.27, t * 0.23], [0.04, 0.3, 0.04]); }
    for (let i = 0; i < 34; i++) p.box([0x141518, 0x1d2430, 0x2b2226, 0x20262a][i % 4], [0.27 * w(i), 0.19 + 0.006 * i, 0.17 * w(i, 3)], [0.075, 0.009, 0.15], [0.16 * w(i, 5), i * 1.3, 0.16 * w(i, 7)], 0.003);
    p.egg(0x3a3f33, [-0.5, 0.09, 0.3], [0.24, 0.1, 0.26]); p.rod(0x9a8f76, [0.5, 0.05, 0.3], [0.5, 0.1, 0.3], 0.05); for (let i = 0; i < 3; i++) p.rod(brass, [0.3 + i * 0.06, 0.05, 0.38 + 0.02 * w(i)], [0.3 + i * 0.06, 0.056, 0.38 + 0.02 * w(i)], 0.03);
  },
  /** The one that rings. */
  tollPhoneLit(p: Part) { p.box(0x141518, [0, 0, 0], [0.078, 0.009, 0.155], undefined, 0.004); p.box(0xb9d4ff, [0, 0.0065, 0], [0.068, 0.003, 0.142], undefined, 0.002, 420); },
  /** A pressure washer on its two wheels, its hose lying about. */
  tollWasher(p: Part) {
    p.box(0x74601f, [0, 0.42, 0], [0.4, 0.46, 0.36], undefined, 0.05); p.box(0x1d1e20, [0, 0.72, 0], [0.34, 0.12, 0.3], undefined, 0.03); for (const s of sides) { p.rod(0x17181a, [s * 0.2, 0.14, 0.14], [s * 0.27, 0.14, 0.14], 0.28); p.rod(IRON, [s * 0.17, 0.3, 0.18], [s * 0.17, 1.02, 0.28], 0.028); }
    p.rod(IRON, [-0.17, 1.02, 0.28], [0.17, 1.02, 0.28], 0.03); p.line(0x17181a, [[0.2, 0.4, -0.1], [0.7, 0.03, -0.3], [1.1, 0.03, 0.5], [0.6, 0.03, 0.9], [1.2, 0.03, 1.4], [1.4, 0.4, 1.6]], 0.026);
  },
  /** A heater shield, caked on its lower half. Leans back against nothing: somebody holds it. Origin at its point. */
  tollShield(p: Part) {
    for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.095, low = 0.62 * (Math.abs(x) / 0.33) ** 2; p.box(i < 3 ? WINE : i === 3 ? 0x7a6a3a : 0x35506a, [x, (0.95 + low) / 2, 0.35 * x * x], [0.098, 0.95 - low, 0.022], [0, -x * 0.7, 0]); p.box(0x3b2f23, [x, low + (0.42 - low * 0.5) / 2, 0.35 * x * x - 0.014], [0.1, Math.max(0.05, 0.42 - low * 0.5), 0.012], [0, -x * 0.7, 0]); }
    p.egg(steel, [0, 0.58, -0.03], [0.13, 0.13, 0.08]);
  },
  /** What makes a car a wedding car, for the sedan at the same place: a bow, ribbons, a cake on the roof with one slice gone, a veil over the mirror. */
  tollWedding(p: Part) {
    for (const s of sides) { p.line(0x8f8a80, [[0, 0.72, -2.2], [s * 0.34, 0.88, -1.5], [s * 0.66, 1, -0.75]], 0.05); p.egg(0x8f8a80, [s * 0.12, 0.79, -2.14], [0.24, 0.16, 0.05], [0, 0, s * 0.5]); p.box(0x8f8a80, [s * 0.05, 0.6, -2.2], [0.05, 0.26, 0.01], [0, 0, s * 0.3]); }
    p.rod(0x8a857b, [0.1, 1.43, 0.45], [0.1, 1.44, 0.45], 0.42);
    for (const [y, wide, gap] of [[1.44, 0.34, 1], [1.56, 0.24, 1], [1.66, 0.15, 0]]) for (let i = 0; i < 12; i++) if (!gap || i > 1) { const a = i * 0.524; p.box(i % 3 ? 0x99948a : 0x8d8579, [0.1 + wide * 0.31 * Math.cos(a), y + 0.055, 0.45 + wide * 0.31 * Math.sin(a)], [wide * 0.42, 0.11, wide * 0.3], [0, -a, 0], 0.012); }
    p.egg(0x5a2a2c, [0.1, 1.8, 0.45], [0.05, 0.05, 0.05]); for (let i = 0; i < 6; i++) p.box(0x7f7c75, [0.86 + 0.03 * w(i), 0.98 - i * 0.1, -0.72 + i * 0.05 + 0.03 * w(i, 3)], [0.03, 0.14, 0.32], [0.1 * w(i), 0.15 * w(i, 5), 0.1]);
    for (const x of [0.86, 1.02]) { p.box(0x868177, [x + 0.35, 0.045, 0.7 + x * 0.2], [0.075, 0.05, 0.2], [0, 0.5 * x, 0], 0.02); p.rod(0x868177, [x + 0.38, 0, 0.78 + x * 0.2], [x + 0.38, 0.07, 0.78 + x * 0.2], 0.015); }
  },
  /** Cans on strings, tied to a bumper at -z, and the longest string somebody has laid to where one can reach it. */
  tollCans(p: Part) {
    for (let i = 0; i < 7; i++) { const x = 0.42 * w(i), z = 0.4 + 0.22 * i; p.rod([0x6f7270, 0x74382c, 0x53605f][i % 3], [x - 0.05, 0.05, z], [x + 0.05, 0.05, z + 0.03 * w(i, 3)], 0.085); p.line(0x8a8272, [[0.2 * w(i, 3), 0.42, -0.35], [x * 0.7, 0.2, z * 0.4], [x, 0.06, z - 0.03]], 0.008); }
  },
  /** A field drum on its side strap, two sticks across it. */
  tollDrum(p: Part) {
    p.rod(WINE, [0, 0.16, 0], [0, 0.66, 0], 0.5); for (const y of [0.15, 0.67]) p.ring(0x7a6a3a, [0, y, 0], 0.54, 0.54, [Math.PI / 2, 0, 0]); p.rod(0x8b7f66, [0, 0.665, 0], [0, 0.675, 0], 0.48);
    for (let i = 0; i < 12; i++) { const a = i * 0.524, b = a + 0.26; p.rod(ROPE, [0.265 * Math.cos(a), 0.17, 0.265 * Math.sin(a)], [0.265 * Math.cos(b), 0.65, 0.265 * Math.sin(b)], 0.014); }
    for (const s of sides) { p.rod(WET, [s * 0.05 - 0.2, 0.69, -0.12], [s * 0.05 + 0.2, 0.7, 0.14 * s], 0.022); p.box(DARK, [s * 0.16, 0.08, 0], [0.06, 0.16, 0.42]); }
  },
  /** A key with its fob on a tin of oil. */
  tollFob(p: Part) { p.rod(0x3a4a5c, [0, 0, 0], [0, 0.72, 0], 0.42); for (const y of [0.05, 0.36, 0.7]) p.ring(IRON, [0, y, 0], 0.44, 0.44, [Math.PI / 2, 0, 0]); p.box(0x17181a, [0, 0.735, 0], [0.045, 0.02, 0.075], [0, 0.5, 0], 0.008); p.box(steel, [0.03, 0.73, 0.06], [0.01, 0.004, 0.06], [0, 0.5, 0]); p.egg(0xff3a2c, [0, 0.747, -0.012], [0.01, 0.006, 0.01], undefined, 130); },
  /** A side window. Its lower edge is the origin; goes up and down in its door. */
  tollPane(p: Part) { p.box(0x2b3a40, [0, 0.2, 0], [0.01, 0.4, 0.86], [0, 0, 0.1], 0.004); p.box(0x5d6d73, [0.002, 0.395, 0], [0.012, 0.012, 0.86]); },
  /** Where somebody has kept watch for two nights: a garden chair under a beach umbrella, a blanket, a thermos. */
  tollWatch(p: Part) {
    p.box(0x7c7a70, [0, 0.42, 0], [0.5, 0.04, 0.46], undefined, 0.01); p.box(0x7c7a70, [0, 0.74, 0.25], [0.5, 0.56, 0.035], [0.2, 0, 0], 0.01); for (const s of sides) for (const t of sides) p.rod(0x7c7a70, [s * 0.21, 0.42, t * 0.18], [s * 0.25, 0, t * 0.24], 0.032);
    p.box(0x3d4c5c, [0.05, 0.47, 0.02], [0.56, 0.05, 0.5], [0.04, 0.1, 0], 0.02); p.rod(0x3f5a3a, [0.42, 0, 0.1], [0.42, 0.28, 0.1], 0.09); p.rod(0x7a7a74, [0.42, 0.28, 0.1], [0.42, 0.33, 0.1], 0.08); p.rod(0x74736d, [0.36, 0, 0.42], [0.3, 2.15, 0.3], 0.035);
    for (let i = 0; i < 8; i++) { const a = i * 0.785; p.box(i % 2 ? 0x7d7468 : 0x6b2f2c, [0.3 + 0.52 * Math.cos(a), 1.98, 0.3 + 0.52 * Math.sin(a)], [1.08, 0.018, 0.78], [0, -a, -0.3]); }
  },
  /** A housekeeping trolley: two shelves, a bag, and the towels. */
  tollTrolley(p: Part) {
    for (const y of [0.24, 0.86]) p.box(0x5c6466, [0, y, 0], [0.95, 0.04, 0.5], undefined, 0.01); for (const s of sides) for (const t of sides) { p.rod(0x6c7476, [s * 0.45, 0.1, t * 0.22], [s * 0.45, 1.02, t * 0.22], 0.028); p.rod(0x17181a, [s * 0.45, 0.06, t * 0.2], [s * 0.45, 0.06, t * 0.25], 0.12); }
    p.egg(0x3b4654, [-0.68, 0.6, 0], [0.42, 0.8, 0.46]); for (let i = 0; i < 5; i++) p.rod(0x8b867a, [-0.32 + i * 0.12, 0.27, -0.12], [-0.32 + i * 0.12, 0.27, 0.12], 0.11); p.rod(0x35506a, [0.34, 0.26, 0.08], [0.34, 0.5, 0.08], 0.09);
  },
  /** The door of a walk-in fridge in its frame. Hinged on the left, opens towards +z. */
  tollWalkin(p: Part) { p.box(0x5f686b, [0, 1.05, -0.04], [1.16, 2.18, 0.06], undefined, 0.01); p.box(0x8a9294, [0, 1.03, 0.03], [0.98, 2, 0.09], undefined, 0.015); p.rod(0x3f4547, [0.36, 0.86, 0.13], [0.36, 1.3, 0.13], 0.018); for (const y of [0.4, 1.66]) p.box(0x4c5355, [-0.49, y, 0.08], [0.1, 0.16, 0.04], undefined, 0.008); },
  /** Three racks of buns in their plastic, one on the other. */
  tollBuns(p: Part) { for (let k = 0; k < 3; k++) { p.box(0x5a4a38, [0, k * 0.13, 0], [0.62, 0.025, 0.42], undefined, 0.008); for (let i = 0; i < 4; i++) for (const z of [-0.1, 0.1]) p.egg(i % 2 ? 0x9a7348 : 0x8e693f, [-0.22 + i * 0.145, k * 0.13 + 0.05, z], [0.13, 0.085, 0.15]); } },
  /** One towel, folded in three. */
  tollTowel(p: Part) { p.box(0x8f8a7e, [0, 0.03, 0], [0.4, 0.055, 0.28], undefined, 0.02); p.box(0x7f796d, [0, 0.03, -0.12], [0.405, 0.03, 0.05], undefined, 0.012); },
  /** A stocking, wet. Hangs from its origin. */
  tollStocking(p: Part) { p.box(0x6b3a2a, [0, -0.3, 0], [0.13, 0.6, 0.035], [0.05, 0, 0.02], 0.015); p.box(0x5b3024, [0.03, -0.6, -0.07], [0.12, 0.1, 0.24], [0.3, 0, 0], 0.02); },

  // ---- What a road gives you to build with
  /** Four metres of guard rail on bent posts, set across the lanes with sandbags on its feet. Along x. */
  tollRail(p: Part) {
    guardRail(p, [-2.05, 0.72, 0], [0.1, 0.66, 0.06]); guardRail(p, [-0.1, 0.74, 0], [2.05, 0.64, -0.05]);
    for (const x of [-1.7, -0.1, 1.6]) { p.box(0x4e5455, [x, 0.42, 0.14], [0.13, 0.95, 0.15], [0.16 * w(x * 3), 0, 0.12 * w(x * 5)]); for (let i = 0; i < 3; i++) p.box([0x5d5545, 0x4f493c, 0x655b46][i], [x + (i - 1) * 0.34, i === 1 ? 0.27 : 0.1, 0.28], [0.52, 0.19, 0.32], [0, 0.3 * w(i + x), 0.05 * w(i)], 0.08); }
  },
  /** Three pallets, two of them on edge, wired to a sign post. 2.4 m along x. */
  tollPallets(p: Part) {
    pallet(p, [-0.62, 0.6, 0], [-0.16, 0.05, 0.02]); pallet(p, [0.64, 0.6, 0.06], [-0.2, -0.06, -0.03]); pallet(p, [0.05, 1.42, 0.16], [-0.24, 0.1, 0.07]);
    p.rod(0x5f6566, [0.3, 0, 0.3], [0.2, 2.5, 0.42], 0.07); signBack(p, [0.2, 2.15, 0.34], 0.95, 0.95, [0, 0, 0.79]); p.line(IRON, [[-0.6, 1.1, 0.1], [0.2, 1.15, 0.36], [0.7, 1.05, 0.15]], 0.016);
  },
  /** A young oak they felled across the lanes, root end cut, crown toward +x, every branch sharpened. 5 m. */
  tollTree(p: Part) {
    p.line(0x40362c, [[-2.4, 0.3, 0], [-0.8, 0.42, 0.08], [0.9, 0.55, -0.05], [2.3, 0.8, 0.1]], 0.3); p.rod(0x8a7049, [-2.44, 0.3, 0], [-2.4, 0.3, 0], 0.29);
    for (let i = 0; i < 16; i++) {
      const x = -1.3 + i * 0.25, side = i % 2 ? 1 : -1, tip: Vec3 = [x + 0.8 + 0.4 * w(i), 0.5 + 0.8 * Math.abs(w(i, 3)), side * (0.8 + 0.5 * Math.abs(w(i, 5)))];
      p.rod(0x3b322a, [x, 0.45, 0], tip, 0.07); p.rod(0x9b8059, tip, [tip[0] + 0.12, tip[1] + 0.06, tip[2] + side * 0.12], 0.036);
      for (let k = 0; k < 3; k++) p.fragment([0x2f3527, 0x3a3a28, 0x453d29][k], [x + 0.5 + 0.4 * w(i * 3 + k), 0.6 + 0.4 * w(k + i, 3), side * (0.4 + 0.3 * k)], [0.44, 0.22, 0.34], [i, k, i * k]);
    }
  },
  /** The trunk of a live oak, cut with axes at both ends and its limbs hacked off, root end at -x. 7 m, chips under the cuts. */
  tollTrunk(p: Part) {
    const mid = (t: number): Vec3 => [-3.45 + 6.9 * t, 0.37 - 0.07 * t + 0.05 * Math.sin(t * 7), 0.13 * Math.sin(t * 4.6)];
    const thick = (t: number) => 0.4 - 0.13 * t + 0.05 * Math.exp(-t * 14), knots: [number, number][] = [[0.42, 0.9], [0.5, 2.7], [0.61, 1.5], [0.7, 5.6], [0.78, 2.2], [0.9, 0.7]];
    // It swells where a limb was.
    timber(p, 6.9, mid, (t, r) => thick(t) * (1 + 0.05 * Math.sin(2 * r + t * 5) + knots.reduce((n, [k, a]) => n + 0.34 * Math.exp(-(((t - k) * 6.9) ** 2) / 0.05 - (1 - Math.cos(r - a)) * 5), 0)), [0.2, 0.15], 1.3);
    for (const [i, [k, a]] of knots.entries()) { const [x, y, z] = mid(k), r = thick(k), l = r + 0.1 + 0.07 * Math.abs(w(i, 3)), o = new Vector3(0.5, Math.sin(a), Math.cos(a)).normalize(), wood = 0.1 - i * 0.008, e = (q: number): Vec3 => [x + o.x * q, y + o.y * q, z + o.z * q]; timber(p, l, (t) => e(r * 0.6 + t * (l - r * 0.6)), () => wood, [0, 0.05], i, 16); }
    chips(p, -3.75, 0.1, 26); chips(p, 3.6, 0, 14);
  },
  /** The top of one, thrown on its side: a limb that forks, bare in December, with the ends hacked short and the twigs under it broken. 5 m, cut end at -x. */
  tollCrown(p: Part) {
    const mid = (t: number): Vec3 => [-2.4 + 4.7 * t, 0.17 + 0.3 * t * t + 0.05 * Math.sin(t * 9), 0.16 * Math.sin(t * 5.2)], thick = (t: number) => 0.2 - 0.14 * t;
    timber(p, 4.7, mid, (t, r) => thick(t) * (1 + 0.06 * Math.sin(2 * r + t * 6)), [0.12, 0.04], 2.7, 40);
    for (let i = 0; i < 11; i++) {
      const t = 0.24 + i * 0.066, from = mid(t), side = i % 2 ? 1 : -1, long = (1.55 - 0.75 * t) * (1 + 0.22 * w(i)), up = i % 3 ? 0.35 + 0.35 * Math.abs(w(i, 3)) : -0.02, thin = thick(t) * 0.52;
      // They leave it forward, bend up, and the ones below lie on the ground.
      const arm = (q: number): Vec3 => [from[0] + long * (0.72 * q + 0.12 * q * q), Math.max(thin * 0.8, from[1] + long * up * q + 0.16 * long * q * q * (up > 0 ? 1 : -1)), from[2] + side * long * (0.66 * q - 0.1 * q * q)];
      timber(p, long, arm, (q) => thin * (1 - 0.62 * q), [0, 0.03], i + 3, 12);
      for (let k = 0; k < 4; k++) {
        const a = arm(0.4 + 0.17 * k), l = 0.62 - 0.07 * k, turn = (k % 2 ? 1 : -1) * 0.5 + 0.3 * w(i * 4 + k), b: Vec3 = [a[0] + l * (0.7 - 0.2 * Math.abs(turn)), Math.max(0.03, a[1] + l * (0.32 + 0.3 * w(k + i, 3))), a[2] + l * (side * 0.35 + turn)];
        p.rod(0x3b322a, a, b, 0.03);
        for (const n of [-1, 1]) { const m: Vec3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; p.rod(0x3b322a, m, [m[0] + 0.24, Math.max(0.02, m[1] + 0.12 * w(i + k, 5) + 0.06), m[2] + n * 0.2], 0.014); }
      }
    }
    chips(p, -2.7, 0, 16);
  },
  /** What they left of one: knee high, cut from two sides, a splinter where it broke, roots running into the ground. */
  tollStump(p: Part) {
    timber(p, 0.62, (t) => [0.03 * t, -0.16 + 0.6 * t, 0], (t, r) => 0.41 + 0.03 * Math.sin(2 * r) + (0.1 + 0.42 * Math.max(0, Math.sin(2.5 * r + 0.6)) ** 2 * (1 + 0.3 * Math.sin(r))) * (1 - t) ** 3.2, [0, 0.13], 4);
    for (let i = 0; i < 11; i++) { const x = -0.27 + i * 0.05; p.fragment([0x9b8059, 0x8a7049, 0xa88c63][i % 3], [x, 0.53 + 0.03 * w(i, 5), 0.03 * w(i, 3)], [0.085, 0.13 + 0.1 * Math.abs(w(i, 5)), 0.026], [0.25 * w(i, 7), 0.5 * w(i), 0.22 * w(i, 2)]); }
    chips(p, 0.85, 0.3, 30); chips(p, -0.7, -0.5, 14);
  },
  /** A big sign off its gantry, on the shoulder with its back to you, propped with two poles. 3.4 m along x. */
  tollSign(p: Part) { signBack(p, [0, 1.12, 0], 3.4, 1.9, [-0.18, 0, 0.03]); for (const s of sides) p.rod(WET, [s * 1.1, 1.5, 0.1], [s * 1.25, 0, 0.95], 0.09); },
};
