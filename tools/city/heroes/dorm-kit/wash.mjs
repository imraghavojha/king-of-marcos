import { seq, sides, cos, sin, PI, bone, black, steel, bronze } from '../theatre-center/kit.mjs';
import samples from './mirrors.json' with { type: 'json' };
const glaze = 'tileFloor#e7e6df',
  chrome = 'steel#c3cbce',
  shadow = 'paint#292c30';
// Viewed from negative y. The reverse camera is in the actual room at mirror height.
// Runs of like colours keep the frosted reflection in the city mesh in walk mode.
function mirror(g, slug, k) {
  const panel = g.at(0, 0.28, 1.65);
  panel.box(0, 0, 0, 1.023, 0.066, 1.24, bronze);
  panel.box(0, -0.039, 0, 0.992, 0.024, 1.21, chrome);
  panel.box(0, -0.054, 0, 0.954, 0.015, 1.17, 'steel#75858d');
  const rows = samples[slug]?.[k < 0 ? 0 : 1] ?? [];
  for (const [r, line] of rows.entries()) {
    const scale = 0.932 / line.length,
      z = 0.574 - (r * 1.148) / rows.length;
    for (let i = 0; i < line.length; ) {
      let j = i + 1;
      while (j < line.length && line[i] === line[j]) j++;
      let x = -0.466 + i * scale,
        u = -0.466 + j * scale;
      const m = 'paint#' + samples.palette[line[i]];
      panel.face(m, [x, -0.064, z - 1.148 / rows.length], [u, -0.064, z - 1.148 / rows.length], [u, -0.064, z], [x, -0.064, z]);
      i = j;
    }
  }
  for (const t of sides) {
    panel.box(0.488 * t, -0.069, 0, 0.021, 0.04, 1.205, chrome);
    panel.box(0.467 * t, -0.07, 0, 0.009, 0.014, 1.156, 'steel#798588');
  }
  panel.box(0, -0.075, -0.604, 0.984, 0.107, 0.026, steel);
}
export function vanity(q, slug) {
  const top = 'ashlar#c3baaa';
  q.box(0, 0.07, 0.56, 2.52, 0.461, 0.62, 'lumber#49362b');
  q.box(0, 0.131, 0.189, 2.43, 0.32, 0.31, shadow);
  q.box(0, -0.169, 0.422, 2.42, 0.032, 0.058, shadow);
  q.box(0, 0, 0.837, 2.67, 0.647, 0.084, top);
  q.box(0, 0.288, 0.908, 2.66, 0.049, 0.162, top);
  for (const k of sides) {
    const b = q.at(0.637 * k, 0);
    for (const t of sides) {
      b.box(t * 0.308, -0.182, 0.524, 0.597, 0.037, 0.469, 'lumber#74543f');
      b.box(t * 0.078, -0.219, 0.581, 0.021, 0.039, 0.122, chrome);
    }
    mirror(b, slug, k);
    const basin = b.at(0, -0.041, 0.882);
    const profile = [
      [0.035, 0.002],
      [0.079, 0.005],
      [0.179, 0.019],
      [0.24, 0.07],
      [0.259, 0.108],
      [0.284, 0.109],
      [0.293, 0.084],
      [0.258, -0.008],
    ];
    for (let i of seq(24)) {
      const point = (j, [r, h]) => [1.27 * r * cos((j * PI) / 12), 0.771 * r * sin((j * PI) / 12), h];
      for (let l = 0; l < profile.length - 1; l++)
        basin.face(
          l === 0 ? steel : l === 1 ? 'tileFloor#c7d4d2' : glaze,
          point(i, profile[l]),
          point(i, profile[l + 1]),
          point(i + 1, profile[l + 1]),
          point(i + 1, profile[l]),
        );
    }
    basin.rod([0, 0, 0], [0, 0, 0.007], 0.039, black, 12);
    basin.rod([0, 0, 0.007], [0, 0, 0.009], 0.027, steel, 12);
    const tap = b.at(0, 0.193, 0.879);
    tap.box(0, 0, 0.028, 0.287, 0.094, 0.056, chrome);
    tap.rod([0, 0, 0.036], [0, 0, 0.196], 0.029, steel, 10);
    let last = [0, 0, 0.196];
    for (let j of seq(9)) {
      const p = [0, 0.096 * (cos(((j + 1) * PI) / 9) - 1), 0.196 + 0.071 * sin(((j + 1) * PI) / 9)];
      tap.rod(last, p, 0.021, chrome, 8, 0.021, false);
      last = p;
    }
    tap.rod(last, [0, -0.192, 0.17], 0.023, shadow, 8);
    for (let t of sides) {
      tap.rod([0.111 * t, 0, 0.04], [0.111 * t, 0, 0.117], 0.023, steel, 8);
      tap.box(0.136 * t, 0, 0.12, 0.09, 0.034, 0.018, chrome);
      tap.box(0.116 * t, 0, 0.131, 0.016, 0.023, 0.006, t < 0 ? 'paint#9e2829' : 'paint#386090');
    }
    const soap = b.at(k * 0.466, -0.054, 0.879);
    soap.rod([0, 0, 0], [0, 0, 0.151], 0.047, k > 0 ? 'paint#487571' : 'paint#d1a76a', 9, 0.037);
    soap.box(0, 0, 0.167, 0.021, 0.027, 0.049, bronze);
    soap.box(0.02, 0, 0.192, 0.071, 0.017, 0.016, steel);
    const cup = b.at(-k * 0.51, 0.072, 0.881);
    cup.rod([0, 0, 0], [0, 0, 0.113], 0.043, 'paint#506071', 10, 0.057);
    cup.rod([0, 0, 0.108], [k * 0.044, 0, 0.225], 0.009, bone, 6);
    cup.box(k * 0.044, 0, 0.23, 0.016, 0.025, 0.038, 'paint#74acb2');
  }
  for (let j of seq(3)) q.box(0, -0.174, 0.899 + j * 0.046, 0.277, 0.231, 0.044, j === 1 ? 'canvas#854043' : 'canvas#dddace');
  q.box(0, 0.17, 2.352, 2.47, 0.141, 0.117, steel);
  q.box(0, 0.09, 2.337, 2.32, 0.066, 0.071, 'paint#fff4df!0.45');
}
