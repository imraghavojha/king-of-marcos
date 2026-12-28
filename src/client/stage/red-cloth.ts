import * as T from 'three/webgpu';
import type { Part } from './kit.ts';

// A sheet seen from both sides. Its back has its own normals and its ridges are the front's hollows.
// Four strips down the length leave two rows for the turn over the desk and the stitched lower edge.
export function redCloth(p: Part, kind: 'desk' | 'hanging' | 'window') {
  const desk = kind === 'desk', bay = kind === 'window', cols = bay ? 16 : 24, rows = 4;
  for (const side of [1, -1]) {
    const g = new T.PlaneGeometry(1, 1, cols, rows), pos = g.attributes.position;
    const own = new T.BufferAttribute(new Float32Array(4 * pos.count), 4);
    const red = new T.Color(0x922b2a), turn = new T.Color(0xc98545);
    for (let i = 0; i < pos.count; i++) {
      const u = i % (cols + 1) / cols, row = Math.floor(i / (cols + 1));
      const t = [0, 0.41, 0.79, 0.98, 1][row];
      // Pinned at the top. Folds wander and spread lower down, with unequal, scalloped ends.
      const phase = u * Math.PI * (cols / 2) + 0.39 * Math.sin(13 * u + t) + 0.37 * t * Math.cos(23 * u);
      const fold = Math.cos(phase), loose = Math.sin(17 * u + 1.2);
      if (desk) {
        // Dimensions of the Kellam workstations. Sit under the keyboard, turn just past the front lip.
        const h = [0.802, 0.802, 0.803, 0.652, 0.64][row];
        const z = [-0.365, 0.18, 0.406, 0.424, 0.426][row];
        pos.setXYZ(i, (u - 0.5) * 1.71, h + (row < 3 ? 0.002 * fold : 0.015 * loose), z + (row < 3 ? 0 : 0.019 * fold));
      } else {
        const x = (u - 0.5) * (13.7 + t * 0.28) + 0.08 * t * loose;
        const y = 3.5 - 7 * t + t * (0.115 * loose + 0.05 * fold);
        pos.setXYZ(i, bay ? x * 0.5 : x, y, (0.115 + 0.065 * t) * fold + 0.05 * t * Math.sin(7 * u));
      }
      const ridge = side * fold, shade = (desk && row < 3 ? 0.93 + 0.06 * fold : 0.85 + 0.5 * ridge) * (1 + 0.08 * loose);
      const c = row === rows ? turn : red;
      own.setXYZW(i, c.r * shade, c.g * shade, c.b * shade, 1);
    }
    // PlaneGeometry runs top to bottom. On the desk that runs from -z to +z.
    const indices = g.index!.array;
    if (side < 0) for (let i = 0; i < indices.length; i += 3) [indices[i], indices[i + 1]] = [indices[i + 1], indices[i]];
    g.computeVertexNormals();
    g.setAttribute('own', own);
    p.mesh(0x922b2a, g);
    g.dispose();
  }
}
