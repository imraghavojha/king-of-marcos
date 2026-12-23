// A floor as the soldiers' path field sees it: map.ts <slug> <x0,y0,x1,y1 in the block's axes> <height> [goal x,y]. '#' closed, '.' open, letters show marks' rooms, digits distance/3 from the goal.
import { readFileSync } from 'node:fs';
import { loadCityTile } from '../../../../src/shared/city-load.ts';
import { loadHeight } from '../../../../src/shared/height.ts';
import { Flow } from '../../../../src/sim/navigation.ts';
import { World } from '../../../../src/sim/world.ts';
const root = process.env.GAME_ROOT ?? '.', load = (p: string) => { const b = readFileSync(`${root}/assets/built/${p}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
const [slug, box, h, goal] = process.argv.slice(2), [x0, y0, x1, y1] = box.split(',').map(Number), { origin: o, yaw } = JSON.parse(readFileSync(new URL(`../${slug}/hero.json`, import.meta.url), 'utf8'));
const index = JSON.parse(readFileSync(`${root}/assets/built/city/buildings/index.json`, 'utf8')), b = index.buildings.find((q: { source: string }) => index.heroes[q.source] === slug);
const world = new World(loadCityTile(load(`city/buildings/tiles/${b.tile}.bin`)).buildings, loadHeight(load('city/ground/height.bin'))), c = Math.cos(yaw), s = Math.sin(yaw), y = o[1] + Number(h);
const W = (u: number, v: number) => [o[0] + u * c - v * s, o[2] - u * s - v * c], corners = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([u, v]) => W(u, v));
const flow = new Flow(); if (goal) { const [gx, gz] = W(...(goal.split(',').map(Number) as [number, number])); flow.update(world, gx, y, gz); }
for (let z = Math.floor(Math.min(...corners.map((q) => q[1]))); z < Math.max(...corners.map((q) => q[1])); z++) {
  let line = '';
  for (let x = Math.floor(Math.min(...corners.map((q) => q[0]))); x < Math.max(...corners.map((q) => q[0])); x++) {
    const dx = x + 0.5 - o[0], dz = z + 0.5 - o[2], u = dx * c - dz * s, v = -dx * s - dz * c;
    if (u < x0 || u > x1 || v < y0 || v > y1) { line += '  '; continue; }
    const k = world.columns!.get(world, x + 0.5, z + 0.5), open = world.columns!.match(k, y, 0.5) >= 0, d = goal ? flow.distance(x + 0.5, y, z + 0.5) : -1;
    line += (open ? (d >= 0 ? String(Math.floor(d / 3) % 10) : '.') : '#') + ' ';
  }
  console.log(line.trimEnd() + '   z ' + z);
}
