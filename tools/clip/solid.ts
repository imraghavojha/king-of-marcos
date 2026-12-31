// node --experimental-strip-types --no-warnings tools/clip/solid.ts 01-play-run [more]     The second mode: the drawn world against the one of the rules. From places along the way of a recording made by
// capture.mjs it looks into 300 directions and compares how far the nearest DRAWN surface is with how far the nearest SOLID one is. Without the graphics chip. Writes reports/clip/out/<name>/solid.{json,md}.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Player } from '../../src/lab/session.ts';
import { REPORTS } from '../../server/lab.ts';
import { levelFor } from '../lab/level.ts';
import type { World as Rules } from '../../src/sim/world.ts';
import type { Vec3 } from '../../src/shared/types.ts';
// @ts-expect-error plain script
import { World } from './world.mjs';
// @ts-expect-error plain script
import { records } from './raw.mjs';

const REACH = 22, APART = 0.4, STEP = 2, home = join(REPORTS, 'clip');
/** The one place that knows how the rules answer a ray. Change it here when they get another engine. */
function solid(w: Rules, o: Vec3, d: Vec3): { t: number; what: string } {
  let t = Math.min(REACH, w.terrainRay(o, d, REACH)), what = t < REACH ? 'the ground' : 'nothing';
  const i = w.ray(o[0], o[1], o[2], d[0], d[1], d[2], t); if (i >= 0 && w.distance < t) { t = w.distance; const b = w.boxes[i]; what = `panel ${b.panel.kind}${b.panel.furnishing ? ' (furniture)' : ''} of building ${b.b}`; }
  if (w.course) { const p = w.course.ray(o[0], o[1], o[2], d[0], d[1], d[2], t); if (p >= 0 && w.course.distance < t) { t = w.course.distance; what = `piece ${(w.course.def.pieces?.[p] as { id?: string } | undefined)?.id ?? p}`; } }
  if (w.trees) { const k = w.trees.ray(o[0], o[1], o[2], d[0], d[1], d[2], t); if (k >= 0 && w.trees.distance < t) { t = w.trees.distance; what = 'a trunk or a post'; } }
  if (w.lot) { const c = w.lot.ray(o[0], o[1], o[2], d[0], d[1], d[2], t); if (c && w.lot.distance < t) { t = w.lot.distance; what = 'a parked car'; } }
  return { t, what };
}
/** Does something of the rules stand at this place, that a body would meet or stand on, though no ray meets it? */
const meets = (w: Rules, p: Vec3) => w.blocked(p[0], p[1] - 0.2, p[2], 0.18, 0.4) || Math.abs(w.groundHeight(p[0], p[2], p[1] + 0.35) - p[1]) < 0.35;

const DIRS: Vec3[] = []; for (const [pitch, n] of [[-0.75, 24], [-0.4, 40], [-0.18, 56], [0, 64], [0.15, 56], [0.4, 40], [0.8, 20]]) for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + pitch; DIRS.push([Math.sin(a) * Math.cos(pitch), Math.sin(pitch), Math.cos(a) * Math.cos(pitch)]); }
interface Row { what: string; size: number; places: number; rays: number; at: Vec3; tick: number; low: boolean; gap: number; other: string }
for (const name of process.argv.slice(2).filter((a) => !a.startsWith('--'))) {
  const job = JSON.parse(readFileSync(join(home, 'raw', name, 'job.json'), 'utf8')), level = await levelFor(job.mission), play = new Player(JSON.parse(readFileSync(join(REPORTS, job.report, 'recording.json'), 'utf8')), level()), drawn = new World(), bare = new Map<string, Row>(), ghosts = new Map<string, Row>(); let last: Vec3 | null = null, places = 0, rays = 0, agree = 0, from = Date.now();
  for (const r of records(join(home, 'raw', name, 'raw.bin'))) {
    if (!drawn.take(r)) continue; const eye = r.eye as Vec3; if (last && Math.hypot(eye[0] - last[0], eye[1] - last[1], eye[2] - last[2]) < STEP) continue; last = eye; places++;
    while (!play.done && play.session.tick < r.tick) play.next(); const w = play.session.game.world as unknown as Rules, here = new Map<Map<string, Row>, Map<string, number>>([[bare, new Map()], [ghosts, new Map()]]);
    for (const d of DIRS) {
      const far = eye.map((v, k) => v + d[k] * REACH) as Vec3, see = drawn.first(eye, far, (it: { air: boolean; rubble: boolean; held?: number; soft: boolean; live?: boolean; car?: string; shape: { size: number }; name: string }) => it.air || it.soft || it.rubble || it.held !== undefined || it.live || it.shape.size < 0.3), a = see ? see.t * REACH : REACH, s = solid(w, eye, d), b = s.t; rays++;
      if (Math.abs(a - b) < APART + 0.02 * Math.min(a, b)) { agree++; continue; } const wide = (4 * Math.PI) / DIRS.length;
      const put = (into: Map<string, Row>, what: string, t: number, other: string) => { const at = eye.map((v, k) => +(v + d[k] * t).toFixed(2)) as Vec3, size = Math.min(6, wide * t * t), ground = w.groundHeight(at[0], at[2], at[1] + 0.5), low = at[1] - ground < 2; const row = into.get(what) ?? { what, size: 0, places: 0, rays: 0, at, tick: r.tick, low: false, gap: 0, other }; into.set(what, row); row.rays++; row.low ||= low; const mine = here.get(into)!, sum = (mine.get(what) ?? 0) + size; if (!mine.has(what)) row.places++; mine.set(what, sum); if (sum > row.size) Object.assign(row, { size: sum, at, tick: r.tick, gap: Math.abs(a - b), other }); };
      if (a < b) { const p = eye.map((v, k) => v + d[k] * (a + 0.1)) as Vec3; if (meets(w, p)) { agree++; continue; } const it = see.item, house = it.town && it.shape.slot ? drawn.levels.get(it.shape.slot[it.shape.index[see.tri * 3] * 2])?.source : null; put(bare, it.town ? `${it.name} of house ${house ?? '?'}` : it.car ? `${it.car.replace(/ \d+$/, '')}` : it.name.replace(/\d+(\.\d+)?/g, '#').replace(/# x # x # m/, () => /\S+ x \S+ x \S+ m/.exec(it.name)?.[0] ?? ''), a, s.what); }
      // The recording holds trunks up to three metres only.
      else if (s.what === 'a trunk or a post' && eye[1] + d[1] * b - w.groundHeight(eye[0] + d[0] * b, eye[2] + d[2] * b, eye[1] + 1) > 2.4) agree++;
      else if (s.what !== 'the ground' || a - b > 1) put(ghosts, s.what, b, see ? see.item.name : 'nothing');
    }
  }
  const rows = (m: Map<string, Row>) => [...m.values()].sort((p, q) => Number(q.low) - Number(p.low) || q.size - p.size), line = (r: Row, i: number) => `| ${i + 1} | ${r.what} | ${r.size.toFixed(1)} m² | ${r.places} | ${r.low ? 'yes' : 'no'} | ${r.at.join(', ')} | ${r.tick} | ${r.other}, ${r.gap.toFixed(1)} m behind |`, head = ['| # | what | as large as | from places | within reach of a man | for instance at | tick | what is there instead |', '|---|---|---|---|---|---|---|---|'];
  const text = [`## ${name}: drawn and solid from ${places} places, ${rays} looks, ${((agree / Math.max(1, rays)) * 100).toFixed(1)}% agree within ${APART} m`, '', `### Drawn, but nothing solid is there: ${bare.size}`, '', ...head, ...rows(bare).slice(0, 30).map(line), '', `### Solid, but nothing is drawn there: ${ghosts.size}`, '', ...head, ...rows(ghosts).slice(0, 30).map(line), '', play.apart === null ? '' : `The game went another way than the recording from second ${Math.round(play.apart / 30)} on.`].join('\n');
  mkdirSync(join(home, 'out', name), { recursive: true }); writeFileSync(join(home, 'out', name, 'solid.md'), text); writeFileSync(join(home, 'out', name, 'solid.json'), JSON.stringify({ name, places, rays, agree, bare: rows(bare), ghosts: rows(ghosts) }, null, 1)); console.log(`${text}\n(${((Date.now() - from) / 1000).toFixed(0)} s)`);
}
