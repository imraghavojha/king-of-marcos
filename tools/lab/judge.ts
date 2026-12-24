// npm run lab -- judge 01 [--game 8080]   Everything a fresh critic needs, in one folder with one page:
// the lab with the big moment, 90 s of real play on High, stills next to the references, the worst moments, the frame times.
//   --moment     the big moment alone, from 10 s before its warning to 5 s after its look back. Of the lab only the games about it, and no numbers
//   --no-film    everything that needs no picture: for a cloud machine, or when the battery is low
//   --games 3   --crews 2,2,4 (games for the numbers, alone and together, see numbers.ts)
//   --seconds 90   --seeds 1   --act truck   --at 210   --alone (waits for the GPU alone; without it the frame times say nothing)
// Writes reports/judge/<mission>/<time>/JUDGE.md. Ends with 1 if something in the table is not as it has to be.
import { spawn } from 'node:child_process';
import { constants, copyFileSync, createWriteStream, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { REPORTS } from '../../server/lab.ts';
import { beside } from './beside.ts';
import { film } from './film.ts';
import { claim, surplus } from './stage.ts';
import { facts, HONEST, measure, places, ways, type Game } from './numbers.ts';
import type { Summary } from './run.ts';

export interface Film {
  report: string; build: string; tier: string; /** Of film.mp4. Before 24 December, 16:00 it was made smaller, and nothing said so. */ size?: string; seconds: number; alone: boolean; apart: number | null; errors: string[]; crashed?: string;
  frames: { perSecond: number; half: number; most: number; long: number; pace: number; slowest: { at: number; most: number } };
  bodies: { wounds: { who: string; what: string }[]; players: number; soldiers: number; problem: string };
  /** Of a film of the big moment. */
  steps?: { id: string; at: number; seconds: number; seen: number }[];
  worst: { what: string; from: number; to: number; note: string }[];
}
interface Row { what: string; found: string; wanted: string; good: boolean | null }

const mark = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, some = (n: number, one: string, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
/** The short table. Null is neither good nor bad: it could not be found out. */
export function table(lab: Summary | null, f: Film | null, compared: boolean): Row[] {
  const missed = lab?.problems.filter((p) => p.rule.startsWith('moment')) ?? [], other = lab?.problems.filter((p) => !p.rule.startsWith('moment')) ?? [], few = !!lab?.watchers && lab.moments < lab.watchers, frames = f?.frames, seen = f ? f.bodies.players + f.bodies.soldiers : 0;
  return [
    { what: 'Rules of the lab', found: lab ? `${other.length ? some(other.length, 'problem') : 'none broken'} in ${some(lab.games, 'game')}${lab.broken.length ? `, ${lab.broken.length} did not run` : ''}` : 'did not run', wanted: 'none broken', good: lab && lab.games ? !other.length && !lab.broken.length : null },
    { what: 'Can be finished', found: lab ? lab.doubt || (lab.games > lab.moments ? `${lab.won} of ${some(lab.games - lab.moments, 'game')} got through` : 'nobody had time to try') : 'did not run', wanted: 'yes', good: lab && lab.games > lab.moments ? !lab.doubt : null },
    { what: 'Big moment', found: lab ? (!lab.moments ? (lab.watchers ? 'nobody had time to watch it' : 'there is none yet') : `${missed.length ? `${some(missed.length, 'part')} missed` : `seen by ${few ? 'those who watched' : 'everybody'}`}${few ? `, but only ${lab.moments} of ${lab.watchers} players had time to` : ''}`) : 'did not run', wanted: 'impossible to miss', good: lab?.moments ? (missed.length ? false : few ? null : true) : null },
    ...(f && frames ? [
    { what: 'Broken bodies', found: f.bodies.problem ? `not checked: ${f.bodies.problem}` : `${f.bodies.wounds.length} in ${some(seen, 'look')}`, wanted: '0', good: f.bodies.problem || !seen ? null : !f.bodies.wounds.length },
    { what: 'Frames', found: `${frames.perSecond.toFixed(0)} per second, half within ${frames.half.toFixed(1)} ms, 95% within ${frames.most.toFixed(1)} ms, ${frames.long} over 50 ms${f.alone ? '' : ' (GPU shared, says nothing)'}`, wanted: '60 per second, 95% within 20 ms, none over 50', good: f.alone ? frames.perSecond >= 58 && frames.most <= 20 && !frames.long : null },
    { what: 'Slowest five seconds', found: `from ${mark(frames.slowest.at)}, 95% within ${frames.slowest.most.toFixed(1)} ms`, wanted: '20 ms', good: f.alone ? frames.slowest.most <= 20 : null },
    { what: 'Speed of the game', found: `${Math.round(frames.pace * 100)}%`, wanted: '100%', good: f.alone ? frames.pace > 0.98 : null },
    { what: 'Errors on the page', found: String(f.errors.length), wanted: '0', good: !f.errors.length },
    { what: 'The film is the game that was played', found: f.apart === null ? 'yes' : `not after ${mark(f.apart / 30)}`, wanted: 'yes', good: f.apart === null },
    { what: 'References', found: compared ? 'yes' : 'none for this mission in refs/references.json', wanted: 'yes', good: compared },
    ] : []),
  ];
}
const cell = (text: string) => text.replace(/\|/g, '/').replace(/\n/g, ' ');
/** The page. Pictures come first, so that nobody has read numbers before having looked. */
export function page(mission: string, lab: Summary | null, f: Film | null, compared: boolean, again: string, games: Game[] = []): string {
  const rows = table(lab, f, compared);
  const steps = f?.steps;
  return [
    `# ${mission}: ${steps ? 'its big moment, ' : ''}ready for a critic?`, '',
    f ? `${f.seconds.toFixed(0)} s of real play, ${f.tier}, ${f.size ?? '1280x720'}, build ${f.build}. ${steps ? 'The whole big moment, from ten seconds before its warning to five after its look back, as somebody sees it who plays along.' : 'A machine that plays like a person chose the stretch.'} Nothing is posed.` : `Without a film, build ${lab?.build ?? 'unknown'}. How it looks has not been judged.`, '',
    ...(f?.crashed ? [f.crashed, ''] : []),
    '## For the critic', '',
    'You have not worked on this.', '',
    ...(f ? ['First watch `film.mp4`, then look at the pairs. Say which of each two is the poorer picture and why, the most important reason first. Leave taste out. What a good picture is: docs/QUALITY.md. This part is done when you cannot say at once which one is poorer.', ''] : []),
    'Answer the seven questions of docs/GAMEPLAY.md, section 6, each with the second in the film or the line below that shows it.', '',
    ...(compared ? ['## Left ours, right the reference', '', '![Ours next to the references](beside.jpg)', ''] : []),
    ...(steps ? ['## Step by step', '', 'What it should feel like: docs/SETPIECES.md. A warning, a first hit, worse, a second and different worse, the finish, and a quiet look back.', '', '| Step | In the film | Seconds | In sight |', '|---|---|---|---|', ...steps.map((s) => `| ${s.id} | ${mark(s.at)} | ${s.seconds.toFixed(1)} | ${Math.round(s.seen * 100)}% |`), ''] : []),
    ...(f ? [steps ? '## Each step in a picture' : '## The film in eight pictures', '', '![Stills](sheet.jpg)', ''] : []),
    ...(f?.worst.length ? ['## The worst moments a machine can find', '', '![Worst moments](worst.jpg)', '', ...f.worst.map((w, i) => `${i + 1}. ${mark(w.from)} **${w.what}** for ${(w.to - w.from).toFixed(1)} s: ${w.note}`), ''] : []),
    '## In numbers', '', '| | Found | Wanted | |', '|---|---|---|---|', ...rows.map((r) => `| ${r.what} | ${cell(r.found)} | ${r.wanted} | ${r.good === null ? 'not known' : r.good ? 'good' : '**not good**'} |`), '',
    ...(games.length ? ['## What there is to do and to fear', '', HONEST, '', '| | Alone | Together | Wanted | |', '|---|---|---|---|---|', ...facts(games).map((r) => `| ${r.what} | ${cell(r.alone)} | ${cell(r.together)} | ${r.wanted} | ${r.good === null ? '' : r.good ? 'good' : '**not good**'} |`), '',
      `Really different ways through each act, the disobedient players included: ${ways(games, lab?.tracks).map((w) => `${w.act} ${w.routes} (${w.players} players)`).join(', ')}.`, '',
      ...(places(games).length ? ['Look at:', '', ...places(games).map((p) => `- ${p}`), ''] : [])] : []),
    ...(lab?.problems.length ? ['## What the lab found', '', '| Rule | Act | What | Games | Report |', '|---|---|---|---|---|', ...lab.problems.map((p) => `| ${p.rule} | ${cell(p.act)} | ${cell(p.what)} | ${p.games} | ${p.report ?? ''} |`), ''] : []),
    ...(lab?.broken.length ? ['Did not run:', '', ...lab.broken.map((b) => `- ${b}`), ''] : []),
    ...(f?.errors.length ? ['## Errors on the page', '', ...f.errors.slice(0, 12).map((e) => `- ${e}`), ''] : []),
    `Reports open at \`/?lab\` on this computer. ${f ? `The film is report \`${f.report}\`. ` : ''}Again: \`${again}\`.`, '',
  ].join('\n');
}

export async function judge(args: string[], project: string): Promise<number> {
  const filming = !args.includes('--no-film');
  const option = (name: string, or = '') => { const i = args.indexOf(`--${name}`); return i < 0 ? or : args[i + 1]; }, name = args[0] ?? '', mission = CAMPAIGN.find((id) => id === name || id.startsWith(`${name.padStart(2, '0')}-`));
  if (!mission) { console.error(`Which mission? npm run lab -- judge 01\n${CAMPAIGN.join('\n')}`); return 2; }
  const home = join(REPORTS, 'judge', mission), out = join(home, claim(home)), summary = join(out, 'lab.json');
  const drop = (code: number) => { rmSync(out, { recursive: true, force: true }); return code; };
  // The games are played while the film is being planned. Both are over before the camera runs.
  console.log(`Playing the lab on ${mission}`);
  const log = createWriteStream(join(out, 'lab.txt'));
  const child = spawn(process.execPath, ['--experimental-strip-types', '--no-warnings', fileURLToPath(new URL('./run.ts', import.meta.url)), mission, '--seeds', option('seeds', '1'), ...(args.includes('--moment') ? ['--only', 'moments'] : []), // A page about the moment without all seven who can miss it says little. On an idle Mac this takes two minutes.
    '--budget', args.includes('--moment') ? '900' : '240', '--summary', summary], { stdio: ['ignore', 'pipe', 'pipe'], env: process.env });
  child.stdout.pipe(log, { end: false }); child.stderr.pipe(log, { end: false });
  const quit = () => { child.kill('SIGTERM'); };
  // Stopped by hand: nothing goes on, and no half page stays.
  const halt = () => { quit(); drop(130); process.exit(130); };
  process.once('SIGINT', halt); process.once('SIGTERM', halt);
  const lab_ = new Promise<void>((resolve) => { child.on('error', () => resolve()); child.on('close', () => { log.end(); console.log('The lab is through'); resolve(); }); });
  // The numbers come after the lab, so that three processes work and not six.
  let games: Game[] = [], silent = '';
  const ready = lab_.then(() => measure(mission, { seeds: Number(option('games', args.includes('--moment') ? '0' : '3')), crews: option('crews', args.includes('--moment') ? '0' : '2,2,4').split(',').map(Number) })).then((list) => { games = list; console.log('The numbers are through'); }, (error) => { silent = String(error).split('\n')[0]; console.error(`No numbers: ${silent}`); });
  let folder = '';
  try {
    if (filming) { const code = await film([mission, ...args.slice(1)], project, { ready, made: (at) => { folder = at; } }); if (code || !folder) return drop(code || 1); } else await ready;
  } catch (error) { drop(1); throw error; } finally { quit(); process.off('SIGINT', halt); process.off('SIGTERM', halt); }
  const f = folder ? (JSON.parse(readFileSync(join(folder, 'film.json'), 'utf8')) as Film) : null, lab = existsSync(summary) ? (JSON.parse(readFileSync(summary, 'utf8')) as Summary) : null;
  // A clone, so the folder is complete in itself and costs no space.
  if (folder) for (const file of readdirSync(folder)) if (/\.(jpg|mp4)$/.test(file)) copyFileSync(join(folder, file), join(out, file), constants.COPYFILE_FICLONE);
  const compared = !!folder && (await beside([folder, '--out', join(out, 'beside.jpg')], project)) === 0;
  const again = `npm run lab -- judge ${mission.slice(0, 2)}${filming ? '' : ' --no-film'}${args.includes('--moment') ? ' --moment' : ''}`;
  if (games.length) writeFileSync(join(out, 'numbers.json'), JSON.stringify(games));
  writeFileSync(join(out, 'JUDGE.md'), page(mission, lab, f, compared, again, games) + (silent ? `\nThe numbers are missing: ${silent}\n` : ''));
  if (lab) rmSync(join(out, 'lab.txt'));
  for (const old of surplus(home, 'JUDGE.md', 6)) rmSync(join(home, old), { recursive: true, force: true });
  const rows = table(lab, f, compared), wide = Math.max(...rows.map((r) => r.what.length)) + 2;
  console.log(`\n${mission}\n${rows.map((r) => `${r.good === null ? '  ?  ' : r.good ? ' good' : ' BAD '}  ${r.what.padEnd(wide)}${r.found}`).join('\n')}\n\n${relative(process.cwd(), out).startsWith('..') ? out : relative(process.cwd(), out)}/JUDGE.md`);
  return silent || rows.some((r) => r.good === false) || facts(games).some((r) => r.good === false) ? 1 : 0;
}
