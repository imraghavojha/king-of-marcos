import { sides, PI, sin, cos, min, max, black } from '../theatre-center/kit.mjs';
import { cream, cast, stone, red } from './parts.mjs';
function planting(q, s, n) {
  for (let i = 0; i < n; i++) {
    const a = q.at(s.random() * 3.32 - 1.66, s.random() * 0.78 - 0.36);
    for (let j = 0; j < 10; j++) {
      const f = a.at(0, 0, 0, 2.4 * j);
      const h = 0.22 + 0.41 * s.random(),
        d = 0.19 + 0.21 * s.random();
      const v = [
        [-0.053, 0, 0],
        [0.051, 0, 0],
        [0, d, h],
      ];
      f.face(j % 3 ? 'canvas#656836' : 'canvas#727944', ...v);
      f.face('canvas#616438', ...v.reverse());
    }
  }
}
export function frontage(s, v, g, grade, level, width) {
  const { key, type, sign } = v;
  if (['jail', 'construction', 'site'].includes(type) || key === 'joannWing') return;
  const campus = v.group === 'central' || v.group === 'west';
  const shift = Math.min(9.7, Math.max(4.11, width * 0.27));

  const range = type === 'market' ? 6.9 : 3.96;
  for (const k of sides) {
    const x = shift * k,
      y = range;
    const z = grade(x, y);
    const q = g.at(x, y, z);
    if (campus || ['library', 'visitor', 'midrise', 'lofts', 'train'].includes(type)) {
      q.box(0, 0, 0.19, 4.11, 1.26, 1.14, key === 'commons' ? red : cream);
      q.box(0, 0, 0.75, 4.27, 1.39, 0.12, stone);
      q.box(0, 0, 0.82, 3.95, 1.11, 0.07, 'paint#544434');
      planting(q.at(0, 0, 0.85), s, 9);
      const lamp = q.at(1.76 * k, 0, 0);
      lamp.rod([0, 0, 0.73], [0, 0, 4.58], 0.068, black, 8);
      lamp.rod([0, 0, 0.75], [0, 0, 1.4], 0.138, black, 8, 0.102);
      lamp.rod([0, 0, 4.46], [0, 0, 4.92], 0.187, 'paint#ffdfac!0.08', 6, 0.271);
      lamp.rod([0, 0, 4.92], [0, 0, 5.13], 0.322, black, 6, 0.046);
      for (let j = 0; j < 4; j++)
        lamp.rod(
          [0.171 * cos(PI * j * 0.5), 0.171 * sin(PI * j * 0.5), 4.44],
          [0.258 * cos(PI * j * 0.5), 0.258 * sin(PI * j * 0.5), 4.93],
          0.019,
          black,
          4,
          0.018,
          false,
        );
    }
    if (type === 'market' || type === 'shop') {
      for (let j = 0; j < 3; j++) q.rod([j * 0.69, 0, -0.22], [j * 0.69, 0, 1.09], 0.101, cast, 7);
    }
  }
  if (campus && sign && key !== 'commons') {
    const x = shift + 3.13;
    const q = g.at(x, range + 0.25, grade(x, range + 0.25));
    const short = {
      ingram: 'Ingrum Hall',
      mccoy: 'McCay Hall',
      rec: 'Student/Recreation/Centar',
      harris: 'Harris/Dining Hill',
      blanco: 'Blanco Hill',
      roy: 'Roy F/Mitta',
      joann: 'Joann Cole/Mitta',
      falls: 'Falls and/Sayars Halls',
      freedom: "First Five/Freedom and/O'Shee",
      health: 'Student/Health Centar',
    };
    q.sign(short[key] || sign.split(' ').join('/'));
  }
}
