// Where a player really walked, and whether somebody could stand beside that way. Replays recordings of the lab.
// node --experimental-strip-types --no-warnings tools/characters/people/way.ts <report> [seconds] [x,y,z ...] [map:x0,z0,x1,z1,y ...]
// map: a plan of half metres, # is where nobody can stand, ~ where the floor is more than a step away. Prints act, second and place every three metres. For every x,y,z: the floor there, how far it falls within a body's width, what is in the way, and how near the player came.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { REPORTS } from '../../../server/lab.ts';
import { Player, type Recording } from '../../../src/lab/session.ts';
import { levelFor } from '../../lab/level.ts';

const [id, seconds = '120', ...rest] = process.argv.slice(2), at = rest.filter((s) => !s.startsWith('map:')), spots = at.map((s) => s.split(',').map(Number));
const rec = JSON.parse(readFileSync(join(REPORTS, id, 'recording.json'), 'utf8')) as Recording, player = new Player(rec, (await levelFor(rec.recipe.mission, rec.recipe.campaign))());
const { world } = player.session.game as unknown as { world: { groundHeight(x: number, z: number, y: number): number; blocked(x: number, y: number, z: number, r: number, h: number): boolean } };
const near = spots.map(() => ({ far: 99, at: 0 }));
const check = () => spots.forEach(([x, y, z], i) => {
  const g = world.groundHeight(x, z, y + 0.6), round = Array.from({ length: 8 }, (_, k) => world.groundHeight(x + 0.3 * Math.cos(k * 0.785), z + 0.3 * Math.sin(k * 0.785), y + 0.6));
  console.log(at[i], `floor ${g.toFixed(2)}, round it ${Math.min(...round).toFixed(2)} to ${Math.max(...round).toFixed(2)}`, world.blocked(x, g + 0.35, z, 0.25, 1.2) ? 'IN THE WAY OF SOMETHING' : 'free', near[i].far < 99 ? `nearest ${near[i].far.toFixed(1)} m at ${near[i].at.toFixed(0)} s` : '');
});
console.log(`== ${id}, ${(rec.ticks / 30).toFixed(0)} s, from ${rec.recipe.act ?? 'the beginning'}`);
for (const m of rest.filter((s) => s.startsWith('map:'))) {
  const [x0, z0, x1, z1, y] = m.slice(4).split(',').map(Number); player.next();
  console.log(m);
  for (let z = z0; z <= z1; z += 0.5) {
    let row = z.toFixed(1).padStart(7) + ' ';
    for (let x = x0; x <= x1; x += 0.5) { const g = world.groundHeight(x, z, y + 0.6); row += Math.abs(g - y) > 0.35 ? '~' : world.blocked(x, g + 0.35, z, 0.25, 1.2) ? '#' : '.'; }
    console.log(row);
  }
}
let act = '', last = [0, 0, 0], line = '';
for (let tick = 0; !player.done && tick < Number(seconds) * 30; tick++) {
  const { snapshot: s } = player.next(), p = s.players[0].position, now = s.objective?.id ?? 'complete';
  if (!tick) check();
  if (now !== act) { if (line) console.log(line); line = `${now}, ${(tick / 30).toFixed(0)} s:`; act = now; last = [0, 0, 0]; }
  spots.forEach(([x, y, z], i) => { const d = Math.abs(p[1] - y) > 2 ? 99 : Math.hypot(p[0] - x, p[2] - z); if (d < near[i].far) near[i] = { far: d, at: tick / 30 }; });
  if (tick % 15 || Math.hypot(p[0] - last[0], p[1] - last[1], p[2] - last[2]) < 3) continue;
  last = [...p]; line += ` ${p.map((v) => v.toFixed(1)).join(',')}`;
}
console.log(line); check();
