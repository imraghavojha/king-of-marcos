import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HEAVY = fileURLToPath(new URL('../heavy.sh', import.meta.url)), NODE = ['--experimental-strip-types', '--no-warnings'];

/**
 * Does jobs three at a time, each lane in a process of its own, and tells the results in the order the jobs were given.
 * `file` calls worker() at its end. `lanes`: fewer for something that takes half an hour, so that others get a place too. `heavy`: the lanes share the three places of tools/heavy.sh with everybody on this machine.
 * LAB_LANES=4: for a machine that does nothing else (testers.sh). So many lanes, and no waiting for places.
 */
export async function pool<Job, Out>(file: string, jobs: readonly Job[], extra: string, tell: (job: Job, out: Out) => void, heavy = false, lanes = 3): Promise<void> {
  if (Number(process.env.LAB_LANES) > 0) { lanes = Number(process.env.LAB_LANES); heavy = false; }
  const left = jobs.map((job, i) => ({ job, i })), done = new Map<number, Out>(), children = new Set<ChildProcess>(), project = process.env.LAB_PROJECT, script = project && existsSync(`${project}/tools/heavy.sh`) ? `${project}/tools/heavy.sh` : HEAVY;
  let told = 0;
  // The whole group: the shell in between would leave the player behind.
  const stop = (c: ChildProcess) => { try { process.kill(-c.pid!, 'SIGKILL'); } catch { /* It is gone already. */ } }, quit = () => { children.forEach(stop); process.exit(130); };
  process.once('SIGINT', quit); process.once('SIGTERM', quit);
  try {
    await Promise.all(Array.from({ length: Math.min(lanes, jobs.length) }, () => new Promise<void>((resolve, reject) => {
      const node = [process.execPath, ...NODE, file, '--worker', extra], [command, args] = heavy && existsSync(script) ? [script, node] : ['nice', ['-n', '5', ...node]];
      const child = spawn(command, args, { stdio: ['ignore', 'inherit', 'inherit', 'ipc'], detached: true });
      let ready = false;
      let now: { job: Job; i: number } | undefined;
      const next = () => { now = left.shift(); if (now) child.send({ job: now.job }); else child.disconnect(); };
      children.add(child);
      child.on('message', (m: { ready?: true; out?: Out; error?: string }) => {
        if (m.error !== undefined) { reject(new Error(`${JSON.stringify(now?.job)}: ${m.error}`)); return; }
        if (m.ready) ready = true;
        else { done.set(now!.i, m.out!); for (; done.has(told); told++) { tell(jobs[told], done.get(told)!); done.delete(told); } }
        next();
      });
      child.on('error', reject);
      // Not `close`: it never comes once the channel has been closed from this side.
      child.on('exit', (code) => {
        children.delete(child);
        if (!ready) reject(new Error(`lab worker exited before ready (code ${code})`));
        else if (now || code) reject(new Error(`the process for ${JSON.stringify(now?.job)} ended with code ${code}`));
        else resolve();
      });
    })));
  } finally { children.forEach(stop); process.off('SIGINT', quit); process.off('SIGTERM', quit); }
}

/** At the end of a file that is started by pool(). Does nothing when the file is only imported. */
export function worker<Job, Out>(url: string, work: (job: Job, extra: string) => Promise<Out>): void {
  if (process.argv[2] !== '--worker' || !process.send || realpathSync(fileURLToPath(url)) !== realpathSync(process.argv[1])) return;
  process.on('message', ({ job }: { job: Job }) => void work(job, process.argv[3]).then((out) => process.send!({ out }), (error) => process.send!({ error: String((error as Error)?.stack ?? error) })));
  process.on('disconnect', () => process.exit());
  process.send({ ready: true });
}
