// node tools/clip/judge.mjs 01-wake [more | all] [--pictures 12] [--at 2]     Reads what capture.mjs wrote down and says what is inside what: reports/clip/out/<name>/{result.json,table.md,*.jpg}.
// No graphics chip and no page, so a rule can be changed and everything judged again. `--at`: workers at once; each measures a stretch of a recording. tools/clip/README.md says what it can and cannot see.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isMainThread, parentPort, Worker } from 'node:worker_threads';
import { measure, report } from './judge-one.mjs';

if (!isMainThread) parentPort.on('message', async ({ name, from, to }) => { try { parentPort.postMessage({ name, from, ...(await measure(name, from, to)) }); } catch (error) { parentPort.postMessage({ name, from, error: error.stack }); } });
else {
  const home = join(fileURLToPath(new URL('../../', import.meta.url)), 'reports/clip'), args = process.argv.slice(2), option = (n, or) => { const i = args.indexOf(`--${n}`); return i < 0 ? or : args[i + 1]; }, PART = 90;
  let names = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--')); if (names.includes('all')) names = readdirSync(join(home, 'raw')).filter((n) => !n.endsWith('.half')).sort();
  const line = [], told = [], left = new Map(), parts = new Map(), begun = Date.now(); for (const name of names) { const shots = readdirSync(join(home, 'raw', name)).filter((f) => /^\d+\.jpg$/.test(f)).map((f) => parseInt(f)), first = Math.min(...shots), last = Math.max(...shots) + 1, every = JSON.parse(readFileSync(join(home, 'raw', name, 'job.json'), 'utf8')).every; const all = []; for (let n = first; n < last; n += PART * every) all.push({ name, from: n, to: Math.min(last, n + PART * every) }); left.set(name, all.length); parts.set(name, []); line.push(...all); }
  await Promise.all(Array.from({ length: Math.min(Number(option('at', 2)), line.length) }, () => new Promise((done) => {
    const w = new Worker(new URL(import.meta.url)), next = () => { const job = line.shift(); if (job) w.postMessage(job); else w.terminate().then(done); };
    w.on('message', (m) => { next(); if (m.error) { console.error(`${m.name} from ${m.from}: ${m.error}`); process.exitCode = 1; return; } const all = parts.get(m.name); all.push(m); if (all.length === left.get(m.name)) { parts.delete(m.name); told.push(report(m.name, all.sort((a, b) => a.from - b.from), Number(option('pictures', 12))).then((r) => console.log(args.includes('--short') ? r.text.split('\n').slice(0, 2).join('\n') : r.text))); } }); next();
  })));
  await Promise.all(told); console.log(`${names.length} judged in ${((Date.now() - begun) / 1000).toFixed(0)} s`);
}
