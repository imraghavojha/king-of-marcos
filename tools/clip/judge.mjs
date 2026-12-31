// node tools/clip/judge.mjs 01-wake [more | all] [--pictures 12] [--keep]     Reads what capture.mjs wrote down and says what is inside what: reports/clip/out/<name>/{result.json,table.md,*.jpg}.
// No graphics chip and no page, so a rule can be changed and everything judged again. One worker for each recording. tools/clip/README.md says what it can and cannot see.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';

const root = fileURLToPath(new URL('../../', import.meta.url)), home = join(root, 'reports/clip'), args = process.argv.slice(2), option = (n, or) => { const i = args.indexOf(`--${n}`); return i < 0 ? or : args[i + 1]; };
if (isMainThread) {
  let names = args.filter((a, i) => !a.startsWith('--') && !['--pictures', '--at'].includes(args[i - 1])); if (names.includes('all')) names = readdirSync(join(home, 'raw')).filter((n) => !n.endsWith('.half')); const wait = [...names], done = []; const from = Date.now();
  await Promise.all(Array.from({ length: Math.min(Number(option('at', 4)), names.length) }, async () => { while (wait.length) { const name = wait.shift(); await new Promise((r) => { const w = new Worker(new URL(import.meta.url), { workerData: { name, pictures: Number(option('pictures', 12)) } }); w.on('message', (m) => { done.push(m); }); w.on('error', (e) => { console.error(`${name}: ${e.stack}`); process.exitCode = 1; }); w.on('exit', r); }); } }));
  for (const d of done.sort((a, b) => names.indexOf(a.name) - names.indexOf(b.name))) console.log(d.text); console.log(`${done.length} judged in ${((Date.now() - from) / 1000).toFixed(0)} s`);
} else { const { judge } = await import('./judge-one.mjs'); parentPort.postMessage(await judge(workerData.name, workerData.pictures)); }
