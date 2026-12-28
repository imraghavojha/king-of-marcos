import * as T from 'three/webgpu';
import { brass, oak, type Part } from './kit.ts';

// The hoist is sewn to the pole. The free edge falls a little and the folds deepen
// away from the pole. Gold bands share their neighbours' positions and normals.
function at(u: number, v: number) {
  const wave = 6.9 * u - 1.3 * v;
  return new T.Vector3(
    0.022 + u * (0.976 + 0.025 * Math.cos(5 * v)),
    2.855 - 1.39 * v - 0.092 * u * u + 0.026 * u * Math.sin(wave),
    u * (0.138 * Math.sin(wave) + 0.064 * Math.cos(8 * v + 2.3 * u)),
  );
}

export function standard(p: Part) {
  p.rod(oak, [0, 0, 0], [0, 3.03, 0], 0.06);
  p.egg(brass, [0, 3.07, 0], [0.123, 0.21, 0.123]);
  const rows = [0, 0.065, 0.135, 0.37, 0.62, 0.865, 0.935, 1], cols = 6;
  const g = new T.PlaneGeometry(1, 1, cols, 1);
  const { position, normal } = g.attributes, own = new T.BufferAttribute(new Float32Array(position.count * 4), 4);
  g.setAttribute('own', own);
  for (const face of [1, -1]) {
    if (face < 0) g.index!.array.reverse();
    for (let k = 0; k + 1 < rows.length; k++) {
      const c = new T.Color(k === 1 || k === 5 ? 0xd8a14b : 0xa3282b);
      for (let i = 0; i < position.count; i++) {
        const u = i % (cols + 1) / cols, v = rows[k + Math.floor(i / (cols + 1))], q = at(u, v);
        const n = at(u, v + 0.001).sub(q).cross(at(u + 0.001, v).sub(q)).normalize().multiplyScalar(face);
        const shade = (0.84 + 1.4 * face * q.z) * (0.84 + 0.16 * u);
        position.setXYZ(i, q.x, q.y, q.z);
        normal.setXYZ(i, n.x, n.y, n.z);
        own.setXYZW(i, c.r * shade, c.g * shade, c.b * shade, 1);
      }
      p.mesh(0xa3282b, g);
    }
  }
  g.dispose();
}
