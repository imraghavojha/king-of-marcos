// Only for the throwaway copy of tools/clip/faults.sh: three faults that are in a shape, built into the soldiers' data as it is loaded. The parts that are not named here stay as they are: they are the clean ones.
export const SHAPES = { head: /^head_0[13]$/, coat: /^over_surcoat$/, weapon: /^held_(spear|crossbow)$/ };
export function spoil(d) {
  const { vertices: w, range } = d, rest = d.skeletons[0].rest, joint = (b) => [rest[b * 3], rest[b * 3 + 1], rest[b * 3 + 2]], read = (at) => [w[at] & 65535, w[at] >>> 16, w[at + 1] & 65535].map((v) => (v / 65535 * 2 - 1) * range), write = (at, p) => { const [x, y, z] = p.map((v) => Math.max(0, Math.min(65535, Math.round((v / range + 1) / 2 * 65535)))); w[at] = (x | (y << 16)) >>> 0; w[at + 1] = ((w[at + 1] & 0xffff0000) | z) >>> 0; };
  const all = d.parts.map((p, i) => [p, p.vertexBase, Math.min(...d.parts.map((q) => q.vertexBase).filter((b) => b > p.vertexBase), w.length / 6)]);
  for (const [p, from, to] of all) {
    const each = (f) => { for (let v = from; v < to; v++) write(v * 6, f(read(v * 6))); };
    // The skull a quarter larger, the helmet as it was.
    if (SHAPES.head.test(p.name)) { const c = joint(5); c[1] += 0.09; each((q) => q.map((v, k) => (q[1] > c[1] ? c[k] + (v - c[k]) * 1.3 : v))); }
    // The skirt of the coat hangs so narrow that the thighs are outside of it.
    if (SHAPES.coat.test(p.name)) { const hip = joint(20), y = hip[1] - 0.08; each((q) => (q[1] > y ? q : [q[0] * 0.55, q[1], q[2] * 0.35])); }
    // The weapon hangs from the chest and goes through the middle of it, from front to back.
    if (SHAPES.weapon.test(p.name)) { const c = joint(3), mid = [0, 0, 0]; for (let v = from; v < to; v++) read(v * 6).forEach((x, k) => { mid[k] += x / (to - from); }); each((q) => { const [x, y, z] = q.map((v, k) => v - mid[k]); return [c[0] + x, c[1] + 0.05 + z, c[2] + y]; }); for (let v = from; v < to; v++) { w[v * 6 + 3] = 0x03030303; } }
  }
}
