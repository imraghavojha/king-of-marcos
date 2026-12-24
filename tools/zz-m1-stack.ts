// zz-m1-stack.ts <who,who> <seeds>   Plays these games side by side and prints everything known about two men who stand in one place (rule "soldiers stacked"), when it begins and after 3 s.
import { spawn } from 'node:child_process';
import { availableParallelism, tmpdir } from 'node:os';
const [names, seeds, only] = process.argv.slice(2);
if (only) {
  const { levelFor } = await import('./lab/level.ts'), { run } = await import('./lab/play.ts'), { Rules } = await import('./lab/rules.ts');
  const R: any = (Rules as any).prototype, was = R.soldiers, seen = new Set<string>();
  R.soldiers = function (snap: any, at: any) {
    was.call(this, snap, at);
    const g = this.s.game, a = g.s.army, v = a.view;
    for (const [key, n] of this.pairs) if ((n === 10 && !seen.has(key)) || (n > 10 && n % 100 === 0)) {
      seen.add(key);
      console.log(`\n${names} ${seeds} tick ${this.s.tick} act ${snap.objective?.id} pair ${key} for ${n} looks`);
      for (const id of key.split('-').map(Number)) {
        let i = -1; for (let k = 0; k < v.count; k++) if (v.id[k] === id) i = k;
        if (i < 0) { console.log('  gone', id); continue; }
        const tell = (o: any, p: string) => Object.entries(o).filter(([k, x]: any) => x && typeof x === 'object' && typeof x.length === 'number' && x.length > i && !['id'].includes(k) && x[i] !== 0 && x[i] !== undefined && x[i] !== null && x[i] !== '').map(([k, x]: any) => `${p}${k}=${typeof x[i] === 'number' ? +x[i].toFixed(2) : typeof x[i] === 'object' ? JSON.stringify(x[i]).slice(0, 40) : x[i]}`).join(' ');
        console.log(`  #${id} slot ${i} group "${a.groups?.[a.group?.[i]]}" | ${tell(v, 'v.')} | ${tell(a, '')}`);
      }
    }
  };
  const out: any = await run({ mission: '01-quiet-hours', who: names as any, seed: +seeds, minutes: 3, finish: 25, enough: 170 }, await levelFor('01-quiet-hours'), 'x', `${tmpdir()}/stack-${names}-${seeds}`);
  console.log(`${names} ${seeds}: ${out.finished} ${Math.round(out.seconds)} s, ${out.failures.map((f: any) => f.rule + ' ' + f.act).join(', ') || 'no broken rule'}`);
  process.stdout.write('', () => process.exit(0));
} else {
  const jobs = names.split(',').flatMap((w) => Array.from({ length: +seeds }, (_, k) => [w, String(k + 1)]));
  console.log(`${jobs.length} games on ${availableParallelism()} cores`);
  await Promise.all(Array.from({ length: Math.min(jobs.length, availableParallelism()) }, async () => { for (let j; (j = jobs.shift()); ) await new Promise<void>((done) => { let said = ''; const c = spawn(process.execPath, [...process.execArgv, process.argv[1], j[0], j[1], 'one']); c.stdout.on('data', (d) => (said += d)); c.stderr.on('data', (d) => (said += d)); c.on('close', () => { console.log(said.trim()); done(); }); }); }));
}
