import { Frame, hex, layerOf, tube, type Look, type MeshData, type MeshSink } from './mesh.ts';
import { refit } from './fittings.ts';

const yaw = 0.145, { cos, sin, PI } = Math;
const house = new Frame([0, 0.26, 0], yaw);
const canvas = (color: string): Look => ({ layer: layerOf('canvas'), tint: hex(color), dirt: 0.22 });
const velvet = ['#802333', '#215668', '#b05d2e', '#355642', '#594265', '#b79b76', '#27334d'].map(canvas);
const braid = canvas('#d5a457'), lining = canvas('#342332');
const wood = { layer: layerOf('paint'), tint: hex('#986039') };

/** Pleats widen below the gathered waist. Cloth wraps around the hanger
 * with a short turned hem and binding on the sleeve ends. */
function costume(sink: MeshSink, f: Frame, j: number) {
  const dye = velvet[j % velvet.length], trim = j % 3 ? braid : lining;
  const hem = 0.32 + 0.21 * (1 + sin(4.2 * j)), long = j % 3 === 0;
  // height, half-width, depth, ambient light
  function cloth(side: number, rows: number[][]) {
    const n = side ? 6 : 16;
    let previous: number[] = [];
    for (const [i, [y, w, d, ao]] of rows.entries()) {
      const ring: number[] = [];
      for (let k = 0; k < n; k++) {
        const a = k * PI * 2 / n, s = sin(a), c = cos(a);
        const pleat = side ? 0 : sin(6 * a + j + y) * 0.26 + sin(3 * a - y * 2) * 0.11;
        const x = side * (0.209 + 0.019 * sin(6 * y) - (i === rows.length - 1 ? 0.045 : 0)) + w * s;
        const z = d * c * (1 + pleat + 0.48 * s * s) + 0.017 * sin(y * 4 + j) + (side ? 0.028 : 0);
        const h = y + 0.017 * sin(a * 3 + j) - (y > 1.6 ? 0.042 * s * s : 0);
        const nx = s * (side ? 1 : 0.4) + (side ? 0 : 0.4 * cos(6 * a + j + y));
        const ny = i === rows.length - 1 ? 0.96 : y > 1.6 ? 0.35 : 0.04;
        const l = Math.hypot(nx, ny, c);
        const band = i === 1 || (!side && i === 5);
        ring.push(sink.vertex(f.point(x, h, z), f.direction(nx / l, ny / l, c / l), 8 + x, 8 + y,
          band ? trim : i === 0 ? lining : dye, ao * (0.78 + 0.59 * pleat)));
      }
      if (i) for (let k = 0; k < n; k++) {
        const next = (k + 1) % n;
        sink.triangle(previous[k], previous[next], ring[k]);
        sink.triangle(previous[next], ring[next], ring[k]);
      }
      previous = ring;
    }
  }
  const skirt = long ? 0.262 : 0.227;
  cloth(0, [[hem + 0.011, skirt - 0.023, 0.072, 0.42], [hem, skirt, 0.089, 1],
    [hem + 0.047, skirt, 0.09, 1], [1.1, 0.183, 0.082, 1], [1.15, 0.162, 0.075, 0.7], [1.178, 0.166, 0.076, 1],
    [1.204, 0.164, 0.069, 0.84], [1.62, 0.226, 0.081, 1], [1.741, 0.195, 0.065, 1], [1.795, 0.087, 0.048, 1], [1.754, 0.028, 0.021, 0.26]]);
  for (const side of [-1, 1]) {
    const cuff = (long ? 0.87 : 1.035) + 0.032 * sin(side + j);
    cloth(side, [[cuff + 0.01, 0.033, 0.029, 0.4], [cuff, 0.063, 0.053, 0.95], [cuff + 0.075, 0.06, 0.051, 1],
      [1.57, 0.075, 0.069, 1], [1.71, 0.038, 0.027, 0.96]]);
    tube(sink, f, [0, 1.824, 0], [0.19 * side, 1.622, 0], 0.014, wood, 5, false);
  }
}

/** The two wardrobe decks in theatre-center/workroom.mjs. Reuse the
 * original crossbar and hanging wires, including their spacing. */
export function hangCostumes(m: MeshData) {
  const metal = layerOf('steel'), p = m.position;
  refit(m, [471, 475], (sink, id, remove) => {
    const u = id === 471 ? -12.38 : -7.38, v = id === 471 ? 8.17 : 13.17;
    const removed = remove(i => {
      const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2];
      return m.tint[4 * i + 3] !== metal && y > 0.45 && y < 2.09 &&
        Math.abs(x * cos(yaw) - z * sin(yaw) - u) < 1.93 && Math.abs(x * sin(yaw) + z * cos(yaw) - v) < 0.31;
    });
    if (!removed) return;
    for (let j = 0; j < 13; j++) {
      const angle = yaw - 1.08 + 0.23 * sin(j * 1.74);
      costume(sink, new Frame(house.point(u - 1.61 + j * 0.269, 0, v), angle), j);
    }
  });
}
