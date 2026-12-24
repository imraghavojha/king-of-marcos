import { roofAt } from '../../render/surface.ts';
import { tsl, type Node as Any } from '../../render/tsl.ts';

const { vec2 } = tsl;

// Lawns in late December. The turf is dormant and pale as straw, winter rye has come up green in patches, and people have worn lines across it.
// The ground, its far version and the blades of grass must agree on where, so all three ask here. Sines only: the same on the processor and the
// chip, and no texture is read.
type N = ReturnType<typeof tsl.float>;
interface Maths<V> { sin(a: V): V; add(a: V, b: V | number): V; mul(a: V, b: V | number): V }
const chip: Maths<N> = { sin: (a) => a.sin(), add: (a, b) => a.add(b), mul: (a, b) => a.mul(b) };
const plain: Maths<number> = { sin: Math.sin, add: (a, b) => a + (b as number), mul: (a, b) => a * (b as number) };

/** About -1.5 to 1.5. Green where it is high. */
const patches = <V>(m: Maths<V>, x: V, z: V): V => {
  const wave = (a: V, k: number, b: V, q: number, bend: number): V => m.sin(m.add(m.mul(a, k), m.mul(m.sin(m.mul(b, q)), bend)));
  const wide = m.mul(wave(x, 0.071, z, 0.043, 1.7), wave(z, 0.083, x, 0.051, 1.3)), small = m.mul(wave(x, 0.29, z, 0.13, 2), wave(z, 0.24, x, 0.19, 1.6));
  return m.add(wide, m.mul(small, 0.72));
};
/** 0 in the middle of a line that many feet have taken. */
const line = <V>(m: Maths<V>, x: V, z: V): V => m.add(m.sin(m.add(m.mul(x, 0.027), m.mul(m.sin(m.mul(z, 0.017)), 1.6))), m.mul(m.sin(m.add(m.mul(z, 0.031), m.mul(m.sin(m.mul(x, 0.023)), 1.2))), 0.6));

/** How green sown grass is at a place, 0 straw to 1 rye. `rough` -0.5 to 0.5 frays the edges, `more` 0 to 1 is water or shade that keeps it green. */
export const greenAt = (p: { x: N; y: N }, rough: N, more: N): N => patches(chip, p.x, p.y).add(rough.mul(1.5)).add(more.mul(1.1)).smoothstep(0.22, 0.7);
export const greenAtPlain = (x: number, z: number, more = 0): number => { const t = Math.min(1, Math.max(0, (patches(plain, x, z) + more * 1.1 - 0.22) / 0.48)); return t * t * (3 - 2 * t); };
/** 1 on a trodden line, about a metre wide. */
export const troddenAt = (p: { x: N; y: N }, rough: N): N => line(chip, p.x, p.y).abs().add(rough.mul(0.022)).smoothstep(0.008, 0.03).oneMinus();

/** Where the winter sun does not come, on the north side of houses, the ground stays damp. Two looks at the map of heights. `ground` is the height there. */
export const shadedAt = (p: N, ground: N): N => {
  const high = (away: number): N => roofAt((p as Any).add(vec2(0.4, away))).sub(ground).sub(away * 0.62).smoothstep(0, 1.6);
  return high(2.2).add(high(6)).mul(0.5) as N;
};
/** How far water gathers at a place, 0 to 1. Set by the ground once its survey is loaded. */
export const damp = { at: (_x: number, _z: number): number => 0 };
