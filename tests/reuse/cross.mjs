// No rendered game or server. Bundle the exact same courses for a dedicated
// browser worker, compare all JS numbers (including signed zero) on every tick.
import assert from 'node:assert/strict';
import { build } from 'vite';
import { chrome } from '../../tools/bench/page.mjs';
import { walking } from './walking.ts';
import { driving, push } from './driving.ts';
const bundle = await build({ configFile: false, logLevel: 'error', build: {
  rolldownOptions: { output: { codeSplitting: false } }, write: false, target: 'es2023', minify: false,
  lib: { entry: 'tests/reuse/courses.ts', formats: ['es'], fileName: 'trials' },
} });
const { output } = Array.isArray(bundle) ? bundle[0] : bundle;
const script = output.find(c=>c.isEntry).code;
if (output.length > 1) throw Error(output.map(c=>c.fileName).join(', '));
const browser = await chrome(['--disable-gpu'], true);
try {
  const page = await browser.newPage();
  await page.route('http://localhost/**', route => route.fulfill(route.request().url().endsWith('course.js')
    ? { contentType: 'text/javascript', body: script } : { contentType: 'text/html', body: '<!doctype html>' }));
  await page.goto('http://localhost/');
  page.on('pageerror', e => console.error(e.message));
  page.on('console', e => console.log(e.text().slice(0,200)));
  for (const mode of ['game', 'rapier']) for (const [name, run] of Object.entries({ walking, driving, push })) {
    const expected = run(mode);
    const actual = await page.evaluate(async ({ mode, name }) => {
      const worker = new Worker('/course.js', { type: 'module' });
      try {
        return await new Promise((resolve, reject) => {
          worker.onmessage = e => e.data.ready ? worker.postMessage({ mode, name }) : resolve(e.data);
          worker.onerror = e => reject(new Error(e.message + ' ' + e.filename + ' ' + e.lineno));
        });
      } finally { worker.terminate(); }
    }, { mode, name });
    for (const [key, path] of Object.entries(expected)) assert.deepStrictEqual(actual[key], path, mode+' '+name+' '+key);
    console.log(mode, name, 'worker matches Node');
  }
} finally { await browser.close(); }
