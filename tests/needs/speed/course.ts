// Asks the course of every mission a million questions, and the one of another checkout the same ones: every answer has to be the same bit for bit.
//   node --experimental-strip-types --no-warnings tests/needs/speed/course.ts <other checkout>
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Course } from '../../../src/shared/course.ts';
import { Session } from '../../../src/lab/session.ts';
import { levelFor, ROOT } from '../../../tools/lab/level.ts';

const { Course: Old } = await import(pathToFileURL(join(process.argv[2], 'src/shared/course.ts')).href) as { Course: typeof Course };
let seed = 7;
const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
let asked = 0, hits = 0;
for (const mission of readdirSync(join(ROOT, 'content/missions')).filter((d) => /^\d\d-/.test(d)).sort()) {
  const session = new Session({ mission, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, (await levelFor(mission))()), { course } = session.game.world;
  if (!course?.def.pieces?.length) continue;
  const pair = [new Old(course.def), new Course(course.def)], n = course.def.pieces.length, spent = [0, 0];
  for (const c of pair) c.taken = course.taken;
  for (let round = 0; round < 400; round++) {
    const starts = course.def.pieces.map(() => (random() < 0.7 ? 1 + Math.floor(random() * 900) : 0)), thens = starts.map((s, i) => (s && course.def.pieces![i].then && random() < 0.5 ? s + Math.floor(random() * 400) : 0)), now = Math.floor(random() * 1500), gone = starts.flatMap((_, i) => (random() < 0.1 ? [i] : []));
    for (const c of pair) { c.state.starts = [...starts]; c.state.thens = [...thens]; c.state.gone = [...gone]; c.now = now; }
    // Close to one of the pieces, where there is something to hit.
    const [x0, z0, x1, z1] = pair[0].bounds(Math.floor(random() * n)), y = pair[0].pose(Math.floor(random() * n)).p[1];
    // A truck that has started without anybody having been in it is nowhere.
    if (![x0, z0, x1, z1, y].every(Number.isFinite)) continue;
    const list = Array.from({ length: 250 }, () => [x0 - 1 + random() * (x1 - x0 + 2), y - 6 + random() * 14, z0 - 1 + random() * (z1 - z0 + 2), 0.1 + random() * 0.4, 0.8 + random() * 1.2, random() * 2 - 1, random() * 2 - 1, random() * 2 - 1]);
    const [a, b] = pair.map((c, k) => {
      const from = performance.now(), out: number[] = [];
      for (const [x, Y, z, r, h, dx, dy, dz] of list) {
        const l = Math.hypot(dx, dy, dz);
        out.push(c.overlap(x, Y, z, r, h), c.found, ...c.normal, c.top(x, z, Y), c.found, ...c.normal, c.top(x, z, Y, now - 1), c.ray(x, Y, z, dx / l, dy / l, dz / l, 30), c.distance, ...c.normal);
      }
      spent[k] += performance.now() - from;
      return out;
    });
    asked += list.length * 4;
    hits += a.filter((v, i) => i % 17 === 0 && v > 0).length;
    const wrong = a.findIndex((v, i) => !Object.is(v, b[i]));
    if (wrong >= 0) { console.log(`${mission} round ${round}: answer ${wrong % 17} of question ${list[Math.floor(wrong / 17)].join(' ')} is ${b[wrong]}, was ${a[wrong]}`); process.exit(1); }
  }
  console.log(`${mission.padEnd(24)} ${n} pieces  the same  ${spent[0].toFixed(0)} → ${spent[1].toFixed(0)} ms`);
}
console.log(`${asked} questions, ${hits} bodies in something, every answer the same`);
