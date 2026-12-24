// Which people a lab film must show: replays its recording and says who stood in view of the film's own camera, how far away.
// node --experimental-strip-types --no-warnings tools/characters/people/seen.ts reports/films/01-quiet-hours/<time>
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { REPORTS } from '../../../server/lab.ts';
import { Player, type Recording } from '../../../src/lab/session.ts';
import { levelFor } from '../../lab/level.ts';
const film = JSON.parse(readFileSync(join(process.argv[2], 'film.json'), 'utf8')), rec = JSON.parse(readFileSync(join(REPORTS, film.report, 'recording.json'), 'utf8')) as Recording;
const player = new Player(rec, (await levelFor(rec.recipe.mission, rec.recipe.campaign))()), last = film.rows.at(-1)[1] as number; let row = 0, tick = 0;
while (!player.done && tick <= last) {
  player.next(); tick++; if (tick % 60 || tick < film.rows[0][1]) continue; while (row < film.rows.length - 1 && film.rows[row][1] < tick) row++;
  const [at, , x, y, z, yaw] = film.rows[row] as number[], game = (player.session as unknown as { game: { s: { people: { id: string; mode: string; position: number[] }[]; objective: number } } }).game, people = game.s?.people ?? [];
  const view = people.map((p) => { const dx = p.position[0] - x, dz = p.position[2] - z, d = Math.hypot(dx, dz), side = Math.abs(Math.atan2(Math.sin(Math.atan2(-dx, -dz) - yaw), Math.cos(Math.atan2(-dx, -dz) - yaw))); return { id: p.id, d, dy: p.position[1] - y, side }; }).filter((p) => p.d < 45 && p.side < 0.75).sort((a, b) => a.d - b.d);
  console.log(`${at.toFixed(0).padStart(3)} s  ${people.length} people, in view: ${view.map((v) => `${v.id} ${v.d.toFixed(0)} m${Math.abs(v.dy) > 3 ? ` (${v.dy.toFixed(0)} m up)` : ''}`).join(', ') || 'nobody'}`);
}
