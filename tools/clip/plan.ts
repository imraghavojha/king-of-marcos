// node --experimental-strip-types --no-warnings tools/clip/plan.ts scenes [ids or missions, as 06]     every scene of src/client/stage/film/scenes, each at the moment its mission really starts it
// node --experimental-strip-types --no-warnings tools/clip/plan.ts play 01 [--act x] [--at 0] [--seconds 90]     a stretch of real play
// Plays the missions without a picture, by the lab's player who plays like a person, and leaves recordings the page can play again. Prints one job a line and keeps them in reports/clip/jobs/.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { REPORTS, saveReport } from '../../server/lab.ts';
import { isComplete, led } from '../../src/lab/adapter.ts';
import { Session, type Recipe } from '../../src/lab/session.ts';
import type { SimEvent, Snapshot } from '../../src/shared/types.ts';
import { levelFor, simBuild } from '../lab/level.ts';
import { person } from '../lab/person.ts';
import { plan } from '../lab/plan.ts';

const args = process.argv.slice(2), option = (name: string, or = '') => { const i = args.indexOf(`--${name}`); return i < 0 ? or : args[i + 1]; };
const JOBS = join(REPORTS, 'clip/jobs'); mkdirSync(JOBS, { recursive: true });
export interface Job { name: string; file: string; mission: string; report: string; from: number; to: number; /** Stops when this scene is over. */ film?: string; end?: boolean }
/** Which scene of which file belongs to which mission. `end`: it plays when the mission is complete. */
const SCENES: [film: string, file: string, mission: string, end?: boolean][] = [
  ['wake', 'wake', '01'], ['title', 'overpass', '01'], ['hazard', 'toll-road', '02'], ['tray', 'toll-road', '02'], ['soup', 'dine-in', '03'], ['caught', 'gladiator', '03'], ['below', 'gladiator', '04'], ['tunnel', 'gladiator', '04'],
  ['still', 'still-water', '05'], ['lamp', 'still-water', '05', true], ['court', 'home-court', '06'], ['lights', 'home-court', '06', true], ['turtle', 'high-water', '07'], ['brown', 'high-water', '07', true], ['playbill', 'command-performance', '08'], ['page', 'command-performance', '08'],
  ['roof', 'top-down', '09'], ['down', 'top-down', '09'], ['epiphany', 'epiphany', '10'], ['names', 'epiphany', '10'], ['string', 'epiphany', '10', true], ['key', 'last-mile', '11'], ['porch', 'last-mile', '11', true], ['pen', 'quiet-floor', '12'], ['roll', 'quiet-floor', '12', true],
  ['rain', 'bus-loop', '13'], ['counted', 'bus-loop', '13', true], ['printer', 'office-hours', '14'], ['recoil', 'office-hours', '14'], ['pins', 'office-hours', '14', true], ['broom', 'open-gym', '15'], ['stampede', 'open-gym', '15'], ['holland', 'open-gym', '15', true],
  ['siege', 'first-day', '16'], ['swords', 'first-day', '16'], ['lesson', 'first-day', '16'], ['beside', 'beside', '16'], ['absent', 'beside', '16'],
];
const HOLD = 45 * 30;

async function scene([film, file, m, end]: (typeof SCENES)[number]): Promise<Job | null> {
  const mission = CAMPAIGN.find((id) => id.startsWith(`${m}-`))!, level = await levelFor(mission), acts = level().mission.acts ?? [];
  // The acts that say its name, then all of them from the back: the nearer it starts, the less has to be played.
  const said = acts.filter((a) => JSON.stringify(a, (_, v) => (typeof v === 'function' ? String(v) : v)).includes(`film/${film}'`) || JSON.stringify(a).includes(`film/${film}"`)).map((a) => a.id), order = end ? [acts.at(-1)?.id ?? '', acts.at(-2)?.id ?? ''] : [...said, ...acts.map((a) => a.id).reverse().filter((id) => !said.includes(id))];
  for (const act of [...order, '']) for (const seed of said.includes(act) || end ? [1, 2] : [1]) {
    const recipe: Recipe = { mission, seed, players: [{ id: 0, character: 'raghav', name: '' }], ...(act && { act }) }, session = new Session(recipe, level()), who = person(session.game, seed), g = session.game.s, most = (end ? 12 : said.includes(act) ? 7 : 5) * 1800;
    let s: Snapshot = { tick: 0, players: g.players, soldiers: g.army.view, vehicles: g.vehicles, objective: g.objective, props: g.props, people: g.people, pickups: g.pickups }, events: SimEvent[] = [], at = -1, still = 0;
    while (session.tick < most && (at < 0 || session.tick < at + HOLD)) {
      const t = session.tick, frame = who.play(led(session.game, s)); if (t < still) { frame.moveX = frame.moveY = 0; frame.buttons = 0; }
      ({ snapshot: s, events } = session.step([frame], who.look));
      for (const e of events) { if (e.type === 'brought' && e.player === s.players[0].id) who.brought(e.yaw); if (e.type === 'mission' && e.phase.startsWith('film/')) { still = t + (e.phase === `film/${film}` ? HOLD : 570); if (e.phase === `film/${film}`) at = t; } }
      if (end && at < 0 && isComplete(events)) { at = t; still = t + HOLD; }
    }
    if (at < 0) continue;
    const id = `clip-${film}-${mission}`; await saveReport({ meta: { id, by: 'the clip meter', mission, act, note: `Scene ${film}`, ticks: session.tick, build: simBuild(), at: [] }, recording: session.recording(simBuild()) });
    return { name: `${m}-${film}`, file: `src/client/stage/film/scenes/${file}.ts`, mission, report: id, from: Math.max(0, at - 20), to: session.tick - 2, film, end };
  }
  return null;
}
async function play(m: string): Promise<Job> {
  const mission = CAMPAIGN.find((id) => id.startsWith(`${m.padStart(2, '0')}-`))!, act = option('act'), at = option('at') ? Number(option('at')) : -1, seconds = Number(option('seconds', '90')), seed = Number(option('seed', '1'));
  const p = plan(mission, await levelFor(mission), simBuild(), { seconds, act, at, seed }), name = `${m.padStart(2, '0')}-play${act ? `-${act}` : ''}${at >= 0 ? `-${at}` : ''}`, id = `clip-play-${mission}${act ? `-${act}` : ''}-${Math.round(p.from / 30)}`;
  await saveReport({ meta: { id, by: 'the clip meter', mission, act, note: 'Play', ticks: p.recording.ticks, build: simBuild(), at: [] }, recording: p.recording });
  return { name, file: `content/missions/${mission}`, mission, report: id, from: p.from, to: p.to };
}
const keep = (job: Job) => { writeFileSync(join(JOBS, `${job.name}.json`), JSON.stringify(job, null, 1)); console.log(JSON.stringify(job)); };

if (args[0] === 'one') { const row = SCENES.find((r) => r[0] === args[1])!, job = await scene(row); if (job) keep(job); else { console.log(`${args[1]}: nobody got into it`); process.exit(1); } }
else if (args[0] === 'play') keep(await play(args[1]));
else if (args[0] === 'scenes') {
  // Each in a process of its own, two at once: more of them, and the memory of the whole machine goes into the swap file.
  const wanted = SCENES.filter(([film, , m]) => args.slice(1).includes(film) || (args.length < 2 || args.slice(1).includes(m)) && !existsSync(join(JOBS, `${m}-${film}.json`))), line = [...wanted];
  await Promise.all([0, 1].map(async () => { for (let r = line.shift(); r; r = line.shift()) await new Promise<void>((done) => { spawn(process.execPath, ['--experimental-strip-types', '--no-warnings', import.meta.filename, 'one', r![0]], { stdio: 'inherit' }).on('exit', () => done()); }); }));
} else { console.error(readFileSync(import.meta.filename, 'utf8').split('\n').slice(0, 3).join('\n')); process.exit(2); }
