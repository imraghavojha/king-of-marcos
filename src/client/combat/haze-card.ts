import * as T from 'three/webgpu';

/** Both the coloured billow and its light mask reach zero at a unit
 * radius. Leave a little margin past the tangent for raster rounding. */
export function hazeCard(): T.BufferGeometry {
  const a = 0.416, xy = [1,a, a,1, -a,1, -1,a, -1,-a, -a,-1, a,-1, 1,-a];
  const positions: number[] = [], normals: number[] = [];
  for (let i = 0; i < xy.length; i += 2) {
    positions.push(xy[i], xy[i + 1], 0);
    normals.push(0, 0, 1);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(xy.map(v => (v + 1) * 0.5), 2));
  g.setIndex([0,1,2, 0,2,3, 0,3,4, 0,4,5, 0,5,6, 0,6,7]);
  return g;
}
