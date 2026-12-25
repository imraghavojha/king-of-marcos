// The same 51 jobs as `lab 15 --who ... --seeds 5` (control seed 1, then ten kinds x five seeds), keeping each recording and replaying it to list the acts played.
import { readFileSync, writeFileSync } from 'node:fs';
import { fork } from 'node:child_process';
const W = '/home/user/work-joined-a', OUT = process.argv[2];
const [{ levelFor, simBuild }, { run }, { Player }, { actOf }] = await Promise.all([import(W + '/tools/lab/level.ts'), import(W + '/tools/lab/play.ts'), import(W + '/src/lab/session.ts'), import(W + '/src/lab/adapter.ts')]);
const kinds = 'wanderer,jumper,runner,sitter,vandal,driver,backtracker,speedrunner,pacifist,trespasser'.split(',');
const jobs = [{ who: 'control', seed: 1 }, ...[1, 2, 3, 4, 5].flatMap((seed) => kinds.map((who) => ({ who, seed })))].map((j) => ({ ...j, mission: '15-open-gym', minutes: 3, finish: 25, brief: false }));
if (process.argv[3] !== undefined) {
  const level = await levelFor('15-open-gym'), build = simBuild();
  for (let i = Number(process.argv[3]); i < jobs.length; i += 4) {
    const job = jobs[i], file = `${OUT}/${job.who}-${job.seed}`;
    try {
      const r = await run(job, level, build, file), rec = JSON.parse(readFileSync(`${file}.json`, 'utf8')), p = new Player(rec, level());
      const acts: { act: string; from: number; to: number }[] = [];
      while (!p.done) { const { snapshot } = p.next(), a = actOf(snapshot), t = p.session.tick / 30; if (acts.at(-1)?.act !== a) acts.push({ act: a, from: t, to: t }); else acts.at(-1)!.to = t; }
      writeFileSync(`${file}.sum.json`, JSON.stringify({ who: job.who, seed: job.seed, seconds: r.seconds, finished: r.finished, left: r.left, reached: r.reached, apart: p.apart, rules: r.failures.map((f) => `${f.rule} in ${f.act}: ${f.what}`), acts }));
    } catch (e) { writeFileSync(`${file}.sum.json`, JSON.stringify({ who: job.who, seed: job.seed, broken: String((e as Error).stack).slice(0, 600) })); }
  }
} else await Promise.all([0, 1, 2, 3].map((k) => new Promise((done) => fork(process.argv[1], [OUT, String(k)], { execArgv: ['--experimental-strip-types', '--no-warnings'] }).on('exit', done))));
