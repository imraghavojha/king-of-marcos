import { box, Frame, hex, layerOf, tube, type Look, type MeshData, type MeshSink } from './mesh.ts';
import { refit } from './fittings.ts';

const yaw = -2.995925193727107, stage = new Frame([0, 1.41, 0], yaw);
const finish = (color: string, material = 'paint'): Look => ({ tint: hex(color), layer: layerOf(material), dirt: 0.15 });
const black = finish('#141519'), rubber = finish('#27272a'), lacquer = finish('#303036');
const steel = finish('#a0a19e', 'steel'), grille = finish('#656569', 'canvas'), bronze = finish('#ba9154', 'steel');
const red = finish('#a3211c'), paper = finish('#c3bba1'), felt = finish('#1b191a', 'canvas');

/** A turned profile around local Y. Points are height, radius and material. */
function turn(sink: MeshSink, f: Frame, profile: [number, number, Look][], sides: number) {
  let prev = 0;
  for (const [j, [h, r, look]] of profile.entries()) {
    const [bottom, outer] = profile[Math.max(0, j - 1)], [top, inner] = profile[Math.min(profile.length - 1, j + 1)];
    const length = Math.hypot(top - bottom, outer - inner) || 1;
    const radial = (top - bottom) / length, up = (outer - inner) / length;
    let start = 0;
    for (let i = 0; i < sides; i++) {
      const a = 2 * Math.PI * i / sides, x = Math.sin(a), z = Math.cos(a);
      const id = sink.vertex(f.point(x * r, h, z * r), f.direction(x * radial, up, z * radial), 4 + a * r, 4 + h, look);
      if (!i) start = id;
    }
    if (j) for (let i = 0; i < sides; i++) {
      const k = (i + 1) % sides;
      if (outer) sink.triangle(prev + i, prev + k, start + i);
      if (r) sink.triangle(prev + k, start + k, start + i);
    }
    prev = start;
  }
}

function microphone(sink: MeshSink, x: number) {
  const f = new Frame(stage.point(x, 0, 1.2), yaw);
  turn(sink, f, [[0, 0.139, black], [0.016, 0.139, black], [0.029, 0.094, rubber], [0.032, 0.022, black],
    [0.083, 0.02, lacquer], [0.088, 0.013, black], [0.8, 0.013, black], [0.81, 0.019, rubber],
    [0.874, 0.019, black], [0.88, 0.01, steel], [1.35, 0.01, steel]], 12);
  tube(sink, f, [-0.029, 1.35, 0], [0.035, 1.35, 0], 0.034, rubber, 10);
  tube(sink, f, [0.035, 1.35, 0], [0.04, 1.35, 0], 0.016, steel, 8);
  tube(sink, f, [0, 1.303, -0.083], [0, 1.488, 0.206], 0.009, black, 8);
  tube(sink, f, [0, 1.294, -0.097], [0, 1.329, -0.042], 0.017, rubber, 8);
  // The grille points up and back at the singer. Cradle, cable boot, switch, retaining ring.
  const hand = new Frame(f.point(0, 1.498, 0.207), yaw, 1.2);
  turn(sink, hand, [[-0.145, 0.006, black], [-0.116, 0.012, rubber], [-0.084, 0.012, steel],
    [-0.082, 0.014, black], [-0.015, 0.017, lacquer], [0.031, 0.019, black], [0.035, 0.02, bronze],
    [0.039, 0.021, rubber], [0.046, 0.027, grille], [0.06, 0.03, grille], [0.062, 0.0315, black],
    [0.065, 0.0315, black], [0.067, 0.03, grille], [0.08, 0.027, grille], [0.088, 0.021, grille],
    [0.093, 0.012, grille], [0.095, 0, grille]], 16);
  tube(sink, hand, [0, -0.031, 0], [0, 0.003, 0], 0.021, black, 10);
  box(sink, hand, [-0.006, 0.009, -0.021], [0.006, 0.025, -0.016], steel);
  const lead = [[0, 1.446, 0.072], [0.019, 1.412, 0.036], [0.023, 1.26, -0.032],
    [0.014, 0.89, 0], [0.026, 0.46, 0.046], [0.108, 0.008, 0.111], [0.261, 0.004, 0.35],
    [0.39, 0.004, 0.95], [0.24, 0.004, 1.97], [0, 0.004, 3.5]] as [number, number, number][];
  for (let i = 1; i < lead.length; i++) tube(sink, f, lead[i - 1], lead[i], 0.004, rubber, 5, false);
}

function cabinet(sink: MeshSink, side: number) {
  const angle = yaw - 0.2 * side, f = new Frame(stage.point(12.6 + side * 4.1, 0, 0.9), angle);
  box(sink, f, [-0.27, 0.025, -0.206], [0.27, 1.3, 0.25], felt);
  // Recessed baffle with two drivers. The rim faces towards the tables.
  for (const [height, r] of [[0.412, 0.209], [0.977, 0.128]]) {
    const axis = new Frame(f.point(0, height, -0.207), angle, -Math.PI / 2);
    turn(sink, axis, [[0, r, black], [0.016, r, lacquer], [0.021, r * 0.94, rubber],
      [0.022, r * 0.84, black], [0.008, r * 0.72, grille], [0.002, r * 0.34, rubber],
      [0.023, r * 0.26, black], [0.031, 0, rubber]], 20);
  }
  for (const s of [-1, 1]) {
    const x = s * 0.265;
    box(sink, f, [x - 0.009, 0.015, -0.242], [x + 0.009, 1.296, -0.2], rubber);
    box(sink, f, [x - 0.009, 0.016, 0.226], [x + 0.009, 1.295, 0.253], lacquer);
    box(sink, f, [s * 0.268, 0.589, -0.071], [s * 0.276, 0.804, 0.082], black);
    tube(sink, f, [s * 0.278, 0.61, 0], [s * 0.278, 0.783, 0], 0.014, steel, 8);
    for (const z of [-0.214, 0.22]) {
      box(sink, f, [s * 0.207, 0, z - 0.042], [s * 0.282, 0.075, z + 0.042], rubber);
      box(sink, f, [s * 0.207, 1.242, z - 0.042], [s * 0.282, 1.309, z + 0.042], rubber);
    }
    tube(sink, f, [0.135 * s, 0.119, -0.205], [0.135 * s, 0.119, -0.221], 0.047, black, 10);
  }
  // The view from on stage is of the amplifier, its heatsink and patch leads.
  box(sink, f, [-0.159, 0.315, 0.249], [0.159, 0.998, 0.259], lacquer);
  box(sink, f, [-0.137, 0.354, 0.258], [0.137, 0.963, 0.263], black);
  for (let j = 0; j < 9; j++) {
    const x = j * 0.027 - 0.108;
    box(sink, f, [x, 0.396, 0.26], [x + 0.007, 0.665, 0.278], lacquer);
  }
  for (let j = 0; j < 4; j++) {
    const x = j * 0.062 - 0.093;
    tube(sink, f, [x, 0.866, 0.262], [x, 0.866, 0.284], 0.017, j ? steel : red, 8);
    box(sink, f, [x - 0.018, 0.9, 0.262], [x + 0.018, 0.906, 0.264], paper);
  }
  tube(sink, f, [-0.072, 0.755, 0.26], [-0.072, 0.755, 0.308], 0.019, steel, 8);
  tube(sink, f, [-0.072, 0.755, 0.308], [-0.075, 0.666, 0.343], 0.009, black, 6);
  tube(sink, f, [-0.075, 0.666, 0.343], [-0.139, 0.008, 0.39], 0.006, black, 6);
  tube(sink, f, [-0.139, 0.008, 0.39], [-0.66 * side, 0.006, 2.98], 0.006, black, 6);
}

export function fitBackline(m: MeshData) {
  const paint = layerOf('paint');
  refit(m, [965, 966, 975, 976], (sink, id, remove) => {
    // The stands share panels with the boards and velvet backdrop.
    if (!remove(i => m.tint[4 * i + 3] === paint)) return;
    if (id === 965) { microphone(sink, 10.8); microphone(sink, 12.6); }
    else if (id === 966) microphone(sink, 14.4);
    else cabinet(sink, id === 975 ? -1 : 1);
  });
}
