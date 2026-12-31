// A diagnostic view of the same triangles and their collision, with depth
// ordering. Each face is plotted twice so hidden bodies are easy to see.
import { Vector3, BoxGeometry } from 'three';
import { item } from './compare.mjs';
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';

const esc = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
export function picture(file, title, focus, items, bodies) {
  const p = focus.bounds.getCenter(new Vector3()),
    span = Math.max(2, focus.bounds.getSize(new Vector3()).length() * 1.25);
  const sx = new Vector3(0.8, 0, -0.6),
    sy = new Vector3(-0.3, 0.866, -0.4),
    sz = new Vector3().crossVectors(sx, sy);
  const faces = [],
    project = (q) => [q.dot(sx), -q.dot(sy), q.dot(sz)].map((v) => (v * 370) / span);
  function draw(o, color, side) {
    const { vertices: v, indices: ix } = o,
      n = ix?.length ?? v.length / 3;
    const pts = Array.from({ length: v.length / 3 }, (_, i) =>
      project(
        new Vector3()
          .fromArray(v, 3 * i)
          .applyMatrix4(o.matrix)
          .sub(p),
      ),
    );
    for (let j = 0; j + 2 < n; j += 3) {
      const a = pts[ix ? ix[j] : j],
        b = pts[ix ? ix[j + 1] : j + 1],
        c = pts[ix ? ix[j + 2] : j + 2];
      if ([a, b, c].every((q) => Math.abs(q[0]) > 230 || Math.abs(q[1]) > 180)) continue;
      const normal = new Vector3()
        .crossVectors(new Vector3(...b).sub(new Vector3(...a)), new Vector3(...c).sub(new Vector3(...a)))
        .normalize();
      const light = 0.5 + 0.45 * Math.abs(normal.dot(new Vector3(0.4, -0.8, 0.4)));
      faces.push([
        (a[2] + b[2] + c[2]) / 3,
        `<polygon fill="rgb(${color.map((n) => Math.round(n * light)).join(',')})" points="${[a, b, c].map((q) => [Math.round(q[0]) + 245 + side * 490, Math.round(q[1]) + 238].join(',')).join(' ')}"/>`,
      ]);
    }
  }
  for (const o of items) draw(o, [245, 186, 112], 0);
  for (const b of bodies) draw(item(b.key, 'solid', new BoxGeometry(...b.half.map((t) => t * 2)), b.matrix), [109, 221, 211], 1);
  const svg = `<svg width="980" height="440" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#151e2c"/><g font-size="16" font-family="sans-serif" fill="#fafbff"><text x="24" y="28">${esc(title)}</text><text x="24" y="60">Drawn</text><text x="515" y="60">Solid</text></g>${faces
    .sort((a, b) => a[0] - b[0])
    .map((r) => r[1])
    .join('')}<path d="M490 45V420" stroke="#58616a"/></svg>`;
  mkdirSync(file.slice(0, file.lastIndexOf('/')), { recursive: true });
  return sharp(Buffer.from(svg)).png().toFile(file);
}
