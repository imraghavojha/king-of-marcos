import { Frame, hex, layerOf, tube, type MeshData, type MeshSink } from './mesh.ts';
import { refit } from './fittings.ts';

const yaw = -0.7876061084245286, { sin, cos, PI } = Math;
const house = new Frame([0, 14.27 - 9.04, 0], yaw);
const frame = { layer: layerOf('steel'), tint: hex('#b49871'), dirt: 0.17 };
const plush = { layer: layerOf('canvas'), tint: hex('#8b2c3b'), dirt: 0.17 };
const piping = { ...plush, tint: hex('#571e2c') };

// One upholstered pad, seen from above. Turn it up for the backrest.
// The two rings form a welt around the edge. Dome the fabric into the centre.
function pad(sink: MeshSink, f: Frame, w: number, d: number, thickness: number) {
  const n = 8;
  const outline = [[0.78, 1], [1, 0.8], [1, -0.8], [0.78, -1], [-0.78, -1], [-1, -0.8], [-1, 0.8], [-0.78, 1]];
  const bottom = sink.vertex(f.origin, f.direction(0, -1, 0), 1, 1, piping, 0.57);
  const top = sink.vertex(f.point(0, thickness, 0), f.direction(0, 1, 0), 1, 1, plush);
  for (const [i, [x, z]] of outline.entries()) {
    const a = Math.abs(x) === 1 ? x : x * 0.36, b = Math.abs(z) === 1 ? z : z * 0.36;
    const u = 1 + w * x, v = 1 + d * z;
    sink.vertex(f.point(x * w, 0, z * d), f.direction(a * 0.84, -0.45, b * 0.84), u, v, piping, 0.8);
    sink.vertex(f.point(x * w, thickness * 0.68, z * d), f.direction(a * 0.89, 0.36, b * 0.89), u, v, plush);
    sink.vertex(f.point(x * w * 0.91, thickness * 0.94, z * d * 0.91), f.direction(a * 0.25, 0.96, b * 0.25), u, v, plush);
    const l = top + 1 + i * 3, r = top + 1 + (i + 1) % n * 3;
    sink.triangle(bottom, r, l);
    sink.triangle(top, l + 2, r + 2);
    for (let k = 0; k < 2; k++) {
      sink.triangle(l + k, r + k, l + k + 1);
      sink.triangle(r + k, r + k + 1, l + k + 1);
    }
  }
}

function chair(sink: MeshSink, f: Frame, angle: number) {
  pad(sink, new Frame(f.point(0, 0.389, 0), angle), 0.242, 0.228, 0.075);
  pad(sink, new Frame(f.point(0, 0.72, -0.243), angle, PI / 2 - 0.11), 0.209, 0.159, 0.056);
  for (const side of [-1, 1]) {
    const x = 0.217 * side, foot = 0.247 * side;
    // The back posts lean out to leave clearance for the next chair in a stack.
    tube(sink, f, [foot, 0.006, 0.212], [x, 0.4, 0.16], 0.015, frame, 5, false);
    tube(sink, f, [foot, 0.006, -0.233], [x, 0.398, -0.176], 0.015, frame, 5, false);
    tube(sink, f, [x, 0.392, 0.17], [x, 0.392, -0.19], 0.015, frame, 5, false);
    tube(sink, f, [x, 0.389, -0.175], [side * 0.217, 0.914, -0.25], 0.013, frame, 5, false);
    tube(sink, f, [x, 0.91, -0.25], [side * 0.17, 0.952, -0.255], 0.013, frame, 5, false);
  }
  tube(sink, f, [-0.174, 0.952, -0.255], [0.174, 0.952, -0.255], 0.013, frame, 5, false);
}

// In lbj-center/model.py the chairs are grouped with ceiling panels.
// Recover their locations from the old iron pedestals. Keep the light boxes
// on each panel and draw the chairs as part of the same indexed interior.
export function seatBallroom(m: MeshData) {
  const p = m.position, t = m.tint;
  const panels = [571, 577, 583, 636, 637, 638, 639, 640, 641, 642, 643, 644];
  refit(m, panels, (sink, _, remove) => {
    const seats = new Set<number>();
    remove(i => {
      const y = p[i * 3 + 1] - house.origin[1];
      if (y < -0.003 || y > 0.944) return false;
      const x = p[i * 3], z = p[i * 3 + 2], u = x * cos(yaw) - z * sin(yaw), v = x * sin(yaw) + z * cos(yaw);
      const row = Math.round((u + 7) / 5), bank = Math.round((v + 5) / 5), place = Math.round(5 * bank - 3.51 - v);
      if (row < 0 || row > 3 || bank < 0 || bank > 4 || place < 0 || place > 3 ||
          Math.abs(u - (row * 5 - 7)) > 0.285 || Math.abs(v - (bank * 5 - 3.51 - place)) > 0.27) return false;
      const pedestal = t[i * 4] === 47 && t[i * 4 + 1] === 50 && t[i * 4 + 2] === 55;
      const back = t[i * 4] === 137 && t[i * 4 + 1] === 42 && t[i * 4 + 2] === 53;
      if (pedestal) seats.add(row * 20 + bank * 4 + place);
      return pedestal || back;
    });
    for (const id of seats) {
      const x = 5 * Math.floor(id / 20) - 7, z = 5 * Math.floor(id % 20 / 4) - 3.51 - id % 4;
      const angle = yaw - PI / 2 + 0.034 * sin(id * 4.1);
      chair(sink, new Frame(house.point(x, 0, z), angle), angle);
    }
  });
}
