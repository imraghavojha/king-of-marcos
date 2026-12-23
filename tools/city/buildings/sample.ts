// Writes a small tile with one plain two-storey house at the origin, for work that cannot wait for the real city.
// node --experimental-strip-types tools/city/buildings/sample.ts
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import type { CompiledBuilding, Panel } from '../../../src/shared/city.ts';
import { packTile } from './pack.ts';

/** 9 x 6 m, two storeys, gable roof with its ridge along x. The front faces -z and has the door. */
export function sampleHouse(id = 0, x = 0, y = 0, z = 0): CompiledBuilding {
  const panels: Panel[] = [];
  const add = (p: Partial<Panel> & Pick<Panel, 'kind' | 'surface' | 'build' | 'center' | 'half' | 'health' | 'mass'>) =>
    panels.push({ yaw: 0, pitch: 0, storey: 0, supports: [], need: 0.5, outline: null, opening: null, ...p }) - 1;
  const bay = 3, tall = 2.8, thick = 0.08, W = 4.5, D = 3;
  const sides = [
    { yaw: 0, bays: 3, at: (s: number) => [s, -D] },
    { yaw: Math.PI, bays: 3, at: (s: number) => [-s, D] },
    { yaw: Math.PI / 2, bays: 2, at: (s: number) => [-W, -s] },
    { yaw: -Math.PI / 2, bays: 2, at: (s: number) => [W, s] },
  ];
  let below: number[][] = [], floor: number[] = [];
  for (let storey = 0; storey < 2; storey++) {
    const walls: number[][] = [];
    sides.forEach(({ yaw, bays, at }, side) => {
      walls.push([]);
      for (let i = 0; i < bays; i++) {
        const [px, pz] = at((i - (bays - 1) / 2) * bay);
        const center: Panel['center'] = [x + px, y + storey * tall + tall / 2, z + pz];
        const door = storey === 0 && side === 0 && i === 1;
        const opening: Panel['opening'] = door ? [-0.5, -tall / 2, 0.5, 0.7] : [-0.6, -0.5, 0.6, 0.7];
        const wall = add({
          kind: 'wall', surface: 'wood', build: 'studSiding', center, half: [bay / 2, tall / 2, thick], yaw, storey,
          health: 260, mass: 240, opening, supports: storey ? [below[side][i], ...floor] : [], need: 0.4,
        });
        walls[side].push(wall);
        add({
          kind: door ? 'door' : 'window', surface: door ? 'wood' : 'glass', build: door ? 'woodDoor' : 'glass', yaw, storey,
          center: [center[0], center[1] + (opening[1] + opening[3]) / 2, center[2]],
          half: [(opening[2] - opening[0]) / 2, (opening[3] - opening[1]) / 2, 0.03],
          health: door ? 60 : 8, mass: door ? 30 : 15, supports: [wall], need: 1,
        });
      }
    });
    floor = [-1, 0, 1].map((i) => add({
      kind: 'floor', surface: 'wood', build: 'woodFloor', center: [x + i * bay, y + (storey + 1) * tall, z], half: [bay / 2, 0.12, D], storey: storey + 1,
      health: 350, mass: 700, supports: [walls[0][i + 1], walls[1][1 - i], ...(i < 0 ? walls[2] : i > 0 ? walls[3] : [])], need: 0.5,
    }));
    below = walls;
  }
  const rise = 1.8, slope = Math.atan2(rise, D), length = Math.hypot(rise, D) / 2;
  for (const back of [0, 1]) for (const i of [-1, 0, 1]) {
    add({
      kind: 'roof', surface: 'wood', build: 'trussShingle', center: [x + i * bay, y + 2 * tall + rise / 2, z + (back ? D / 2 : -D / 2)],
      half: [bay / 2, 0.1, length], yaw: back ? Math.PI : 0, pitch: -slope, storey: 2,
      health: 200, mass: 450, supports: [below[back][back ? 1 - i : i + 1], floor[i + 1]], need: 0.6,
    });
  }
  for (const side of [2, 3]) {
    add({
      kind: 'wall', surface: 'wood', build: 'studSiding', center: [x + (side === 2 ? -W : W), y + 2 * tall + rise / 2, z],
      half: [D, rise / 2, thick], yaw: sides[side].yaw, storey: 2, health: 220, mass: 160,
      supports: below[side], need: 0.5, outline: [-D, -rise / 2, D, -rise / 2, 0, rise / 2],
    });
  }
  return {
    id, name: null, hero: false, enterable: true, panels,
    min: [x - W - 0.1, y, z - D - 0.1], max: [x + W + 0.1, y + 2 * tall + rise + 0.2, z + D + 0.1],
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = fileURLToPath(new URL('../../../assets/built/city/buildings/tiles/', import.meta.url));
  await mkdir(out, { recursive: true });
  const data = packTile([sampleHouse()]);
  await writeFile(`${out}sample.bin`, new Uint8Array(data));
  console.log(`sample.bin ${data.byteLength} bytes, ${sampleHouse().panels.length} panels`);
}
