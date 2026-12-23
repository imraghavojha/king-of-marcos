import { ShapeUtils, Vector2 } from 'three';
import { max, min, abs } from '../theatre-center/kit.mjs';
// Clip every survey triangle at the ridge. A single bounding-box gable can
// cantilever several metres into the notch between two separate blocks.
export function pitched(s, cap, base, rise, m, end) {
  const rings = s.footprints,
    points = rings.flat(),
    xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1]);
  const W = max(...xs) - min(...xs),
    D = max(...ys) - min(...ys),
    axis = W > D ? 1 : 0;
  const breadth = min(W, D),
    middle = axis ? (max(...ys) + min(...ys)) / 2 : (max(...xs) + min(...xs)) / 2;
  const distance = (p) => p[axis] - middle;
  const at = (p) => [...p, max(0.02, rise * (1 - (abs(distance(p)) * 2) / breadth))];
  const cross = (a, b) => a.map((v, i) => v + ((b[i] - v) * distance(a)) / (distance(a) - distance(b)));
  const pieces = (poly, k) => {
    const answer = [];
    for (const [i, a] of poly.entries()) {
      const b = poly[(i + 1) % poly.length];
      if (k * distance(a) >= 0) answer.push(a);
      if (distance(a) * distance(b) < 0) answer.push(cross(a, b));
    }
    return answer;
  };
  const p = cap.at(0, 0, base);
  const tri = ShapeUtils.triangulateShape(
    rings[0].map((v) => new Vector2(...v)),
    rings.slice(1).map((r) => r.map((v) => new Vector2(...v))),
  );
  for (const f of tri)
    for (let k of [-1, 1]) {
      const fragment = pieces(
        f.map((i) => points[i]),
        k,
      ).map(at);
      if (fragment.length >= 3) {
        p.face(m, ...fragment);
        s.far.face(m, ...fragment.map(([x, y, z]) => [x, y, z + base]));
      }
    }
  for (const r of rings)
    for (let [i, a] of r.entries()) {
      const b = r[(i + 1) % r.length];
      const edge = (u, v) => {
        p.face(end, [...u, -0.09], [...v, -0.09], at(v), at(u));
        p.rod(at(u), at(v), 0.121, m, 4, 0.121, false);
      };
      if (distance(a) * distance(b) < 0) {
        const c = cross(a, b);
        edge(a, c);
        edge(c, b);
      } else edge(a, b);
    }
}
