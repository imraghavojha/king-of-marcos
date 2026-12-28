import type { Panel } from '../../../shared/city.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { box, Frame, hex, layerOf, MeshSink, polygon, type Look, type MeshData } from './mesh.ts';

const paint = (colour: string, glow = 0): Look => ({ layer: layerOf('paint'), tint: hex(colour), glow, dirt: 0.08 });
const cabinet = paint('#393643'), water = { ...paint('#398d9c', 0.028), layer: layerOf('granite') }, edge = paint('#91866e');
const weeds = ['#47755d', '#729745', '#39756d', '#92a653'].map(c => paint(c));

// The six exhibit cases at Spring Lake. Each has the same budget as the old box,
// blue plate and eleven green blocks. Keep the desk, label and breakable panel untouched.
function display(f: Frame, id: number) {
  const sink = new MeshSink();
  const block = (a: Vec3, b: Vec3, look: Look) => box(sink, f, a, b, look);
  const front = (look: Look, z: number, xy: [number, number][]) =>
    polygon(sink, f, xy.map(([x, y]): Vec3 => [x, y, z]), [0, 0, -1], look, xy);
  block([-1.04, 0, -0.395], [1.04, 0.705, 0.395], cabinet);
  block([-1.04, 2.175, -0.395], [1.04, 2.69, 0.395], cabinet);
  block([-0.97, 0.705, 0.14], [0.97, 2.175, 0.395], water);
  for (const x of [-1.005, 1.005]) block([x - 0.035, 0.705, -0.395], [x + 0.035, 2.175, 0.395], cabinet);
  for (const y of [0.685, 2.155]) block([-1.025, y, -0.438], [1.025, y + 0.04, -0.394], edge);
  // Three connected sections per leaf. They bow together near the gravel and curl
  // independently towards the surface. The more distant ones take on the water colour.
  for (let i = 0; i < 11; i++) {
    const phase = i * 2.4 + id * 1.7, x = (i - 5) * 0.143, z = -0.124 + 0.184 * Math.sin(phase);
    const height = 0.58 + 0.48 * Math.abs(Math.sin(phase)) + 0.16 * Math.sin(phase * 2.55);
    const colour = z > -0.05 ? weeds[2] : weeds[(i + id) % weeds.length];
    let left = x - 0.012, right = x + 0.012, y = 0.705;
    for (const [t, width] of [[0.42, 0.037], [0.81, 0.026], [1, 0.002]]) {
      const mid = x + t * (0.117 * Math.sin(phase + 4 * t) + 0.071 * Math.cos(5 * t + id));
      const top = 0.705 + t * height;
      front(colour, z, [[left, y], [mid - width, top], [mid + width, top], [right, y]]);
      left = mid - width; right = mid + width; y = top;
    }
  }
  // A lit waterline behind the rim and two fine reflections on the face.
  front(paint('#a1ddcc', 0.12), -0.31, [[-0.97, 2.081], [-0.97, 2.096], [0.97, 2.096], [0.97, 2.081]]);
  for (const x of [-0.92, 0.94]) front(paint('#87bbb9'), -0.396, [[x, 0.725], [x, 2.155], [x + 0.008, 2.155], [x + 0.008, 0.725]]);
  const data = sink.finish();
  for (let i = 0; i < data.position.length / 3; i++) {
    const y = data.position[3 * i + 1] - f.origin[1], a = 4 * i;
    if (y < 0.704 || y > 2.176) continue;
    const light = Math.min(1, Math.max(0, (y - 0.705) / 1.47));
    if (data.tint[a + 3] === water.layer) data.info[a + 2] = Math.round(data.info[a + 2] * light);
    for (let j = 0; j < 3; j++) data.tint[a + j] = Math.round(data.tint[a + j] * (0.43 + 0.57 * light));
  }
  return data;
}

export function deepenCases(m: MeshData, panels: readonly Panel[], origin: Vec3) {
  panels.forEach((p, i) => {
    if (p.kind !== 'partition' || p.build !== 'metalSheet' || Math.abs(p.half[0] - 1.04) > 0.002 || Math.abs(p.half[1] - 1.345) > 0.002) return;
    const start = m.ranges[2 * i], count = 13 * 36;
    // A different bake, or a simplified mesh missing the plate, should remain as drawn.
    if (!(m.ranges[2 * i + 1] >= count)) return;
    const indices = m.index.subarray(start, start + count), first = Math.min(...indices);
    if (new Set(indices).size !== 312 || Math.max(...indices) !== first + 311 || m.info[4 * indices[36] + 2] !== 15) return;
    const [x, y, z] = p.center;
    const made = display(new Frame([x - origin[0], y - p.half[1] - origin[1], z - origin[2]], p.yaw), i);
    if (made.index.length !== count || made.position.length !== 312 * 3) return;
    m.position.set(made.position, first * 3); m.normal.set(made.normal, first * 4); m.uv.set(made.uv, first * 2);
    m.tint.set(made.tint, first * 4); m.info.set(made.info, first * 4);
    for (let j = 0; j < count; j++) indices[j] = first + made.index[j];
  });
}
