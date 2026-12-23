import { NAMES } from '../../../../content/names.ts';
// Revolved west-campus water tower. The circle in the survey is the bowl's projection.
import { seq, PI, sin, cos, max } from '../theatre-center/kit.mjs';
import { white, doorPair } from './parts.mjs';
export function tank(s) {
  const levels = [
    [-s.base - 0.46, 6.65],
    [2, 5.19],
    [5, 3.69],
    [21, 3.18],
    [25, 3.6],
    [28, 6.36],
    [31, 10.2],
    [34, 12.19],
    [37.2, 13.38],
    [40.2, 13.47],
    [43.1, 12.4],
    [45.3, 10.1],
    [47.1, 6.26],
    [48.14, 1.58],
    [48.83, 0.83],
  ];
  let prev = [];
  for (let i = 0; i < levels.length - 1; i++) {
    const [z, r] = levels[i],
      [Z, R] = levels[i + 1];
    const row = [];
    for (let k of seq(20)) {
      const a = (2 * PI * k) / 20,
        mid = (r + R) * 0.5,
        half = PI / 20,
        A = [-Math.sin(a) * mid * cos(half), Math.cos(a) * mid * cos(half), (z + Z) * 0.5];
      const p = s.panel(
        'shell',
        A,
        a,
        [2 * max(r, R) * sin(half), Z - z, max(0.36, Math.abs(R - r))],
        'wall',
        'concrete',
        i,
        i ? { supports: [prev[k], prev[(k + 1) % 20], prev[(k + 19) % 20]], need: 0.34 } : {},
      );
      const pt = (t, r, z) => [t * r * sin(half), (r - mid) * cos(half), z - A[2]];
      p.face('paint#d1cec1', pt(1, r, z), pt(-1, r, z), pt(-1, R, Z), pt(1, R, Z));
      if (i === 0 && k === 0) doorPair(p.at(0, 0.27, -A[2]), 1.67);
      if (i === 9) {
        const text = NAMES["TEXAS STATE"],
          start = (k + 1) % 10;
        if (start < 3) {
          const word = [text.slice(0, 3), text.slice(3, 8), text.slice(8)][start];
          p.text(word, 0, 0.23, -0.28, 3.67, 1.48, 'paint#622536', true);
        }
      }
      row.push(p);
    }
    prev = row;
    s.far.rod([0, 0, z], [0, 0, Z], r, 'paint#d1cec1', 12, R, false);
  }
  s.poly(
    'lid',
    seq(20).map((i) => [0.83 * cos((i * PI) / 10), 0.83 * sin((i * PI) / 10)]),
    48.83,
    white,
    15,
    { kind: 'roof', supports: prev },
  );
  s.place('Tank base', 0, 7, 0);
}
