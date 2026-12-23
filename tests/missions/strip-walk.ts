// Missions 2 and 3: does every named place have ground at its height, and can the crowd's own map reach it from the start?
// node --experimental-strip-types --no-warnings tests/missions/strip-walk.ts 02 [place,place]
import { pathToFileURL } from 'node:url';
import { World } from '../../src/sim/world.ts';
import { Land } from '../../src/sim/land.ts';
import { level } from './m1/level.ts';
const [id = '02', only] = process.argv.slice(2).filter((s) => !s.includes('--') && !/^[\d.-]+,/.test(s)), folder = id === '02' ? '02-toll-road' : '03-dine-in';
const P = await import(pathToFileURL(`content/missions/${folder}/places.ts`).href);
const all = Object.keys(P.areas), mission = { id: folder, start: P.start, areas: P.areas, objectives: [], acts: [{ id: 'a', region: all, beacon: P.start, done: () => false }] } as any;
const structures = [P.barrier, P.stock].filter(Boolean), l = level(mission), w = new World([...l.buildings, ...structures], l.ground, []);
w.installParked(l.parked, mission);
const land = new Land(w, mission), from = land.near(P.start, 6);
console.log('start square', from, 'squares', land.count);
for (const [name, a] of Object.entries(P.areas) as any) {
  if ((only && !only.split(',').includes(name)) || a.points) continue;
  const [x, y, z] = a.center, floor = w.groundHeight(x, z, y + 1), k = land.near(a.center, Math.max(3, a.radius));
  console.log(name.padEnd(12), 'floor', floor.toFixed(2), Math.abs(floor - y) > 0.8 ? 'OFF BY ' + (floor - y).toFixed(1) : '', w.blocked(x, floor, z, 0.33, 1.75) ? 'inside something' : '', k < 0 ? 'NO GROUND' : land.part[k] === land.part[from] ? '' : 'CUT OFF from the start');
}
const k = process.argv.indexOf('--map');
if (k > 0) {
  // x0,x1,z0,z1,step,height: letters are separate pieces of ground, a is where the players start.
  const [x0, x1, z0, z1, step, y0] = process.argv[k + 1].split(',').map(Number), names = new Map<number, string>([[land.part[from], 'a']]);
  for (let z = z0; z <= z1; z += step) {
    let row = String(z).padStart(7) + ' ';
    for (let x = x0; x <= x1; x += step) {
      const y = w.groundHeight(x, z, y0), n = land.near([x, y, z], 1.01), part = n < 0 ? -1 : land.part[n];
      if (part >= 0 && !names.has(part)) names.set(part, String.fromCharCode(97 + Math.min(25, names.size)));
      row += (w.blocked(x, y, z, 0.33, 1.75) ? '#' : part < 0 ? '?' : names.get(part)!) + (step < 1 ? '' : ' ');
    }
    console.log(row);
  }
}
