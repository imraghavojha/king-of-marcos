// Experiment D: the same in Node and in the browser, to the bit? Builds the meshes here, runs same-core.mjs here and in a page of Chrome, compares.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { dice } from './judge.ts';
import { open, solids } from './level.ts';
import type { P3 } from './candidates.ts';
const PKG = (process.env.NAV_PKG ?? '/tmp/reuse-d/pkg') + '/node_modules/', here = fileURLToPath(new URL('./same-core.mjs', import.meta.url)), R = 22, meshes: any = {}, pairs: any = {};
for (const id of process.argv.slice(2)) {
  const g = await open(id), l = g.land, roll = dice(5), c = l.point(l.of[0][l.of[0].length >> 1]), near = Array.from({ length: l.count }, (_, i) => i).filter((i) => Math.abs(l.x[i] - c[0]) < R - 3 && Math.abs(l.z[i] - c[2]) < R - 3), m = solids(g.world, c[0] - R, c[2] - R, c[0] + R, c[2] + R), some = () => l.point(near[Math.floor(roll() * near.length)]) as P3;
  meshes[id] = { positions: m.positions, indices: m.indices }; pairs[id] = Array.from({ length: 200 }, () => [some(), some()]);
}
const data = JSON.stringify({ meshes, pairs }), M: any = { core: '@recast-navigation/core/dist/index.mjs', gen: '@recast-navigation/generators/dist/index.mjs', navcat: 'navcat/dist/index.js', blocks: 'navcat/dist/blocks.js' };
const { run } = await import('./same-core.mjs' as string), mods: any = {};
for (const k of Object.keys(M)) mods[k] = await import(PKG + M[k]);
const node = await run({ ...mods, ...JSON.parse(data) });
const pkg = (name: string) => { const parts = name.split('/'), root = parts.slice(0, name[0] === '@' ? 2 : 1).join('/'), sub = '.' + name.slice(root.length), j = JSON.parse(readFileSync(PKG + root + '/package.json', 'utf8')), e = j.exports?.[sub] ?? (sub === '.' ? j.module ?? j.main : null), pick = (x: any): string => typeof x === 'string' ? x : pick(x.import ?? x.browser ?? x.default); return '/pkg/' + root + '/' + pick(e).replace(/^\.\//, ''); };
const imports = Object.fromEntries(['@recast-navigation/core', '@recast-navigation/wasm', 'navcat', 'math', 'math/shapes', 'math/geometry'].map((k) => [k, pkg(k)]));
const html = `<!doctype html><script type="importmap">${JSON.stringify({ imports })}</script><script type="module">
try { const [${Object.keys(M).join()}] = await Promise.all(${JSON.stringify(Object.values(M).map((p) => '/pkg/' + p))}.map((p) => import(p))), { run } = await import('/core.mjs'); window.answer = await run({ core, gen, navcat, blocks, ...(await (await fetch('/data')).json()) }); } catch (e) { window.answer = { error: String(e?.stack ?? e) }; }</script>`;
const server = createServer((q, a) => { const u = q.url!; const [type, body] = u === '/' ? ['text/html', html] : u === '/data' ? ['application/json', data] : u === '/core.mjs' ? ['text/javascript', readFileSync(here)] : u.startsWith('/pkg/') && !u.includes('..') ? ['text/javascript', readFileSync(PKG + u.slice(5))] : ['text/plain', '']; a.writeHead(200, { 'content-type': type }); a.end(body); }).listen(0, '127.0.0.1');
await new Promise((ok) => server.once('listening', ok));
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] });
try {
  const page = await browser.newPage(); page.on('pageerror', (e) => console.log('page:', String(e).slice(0, 300)));
  await page.goto(`http://127.0.0.1:${(server.address() as any).port}/`);
  const there: any = await (await page.waitForFunction(() => (window as any).answer, null, { timeout: 45000 })).jsonValue();
  if (there.error) console.log(there.error.slice(0, 600));
  console.log('Node', process.version, 'V8', process.versions.v8, '| Chrome', browser.version());
  for (const k of Object.keys(node)) console.log(k.padEnd(48), node[k] === there[k] ? 'SAME ' : 'OTHER', node[k], node[k] === there[k] ? '' : there[k]);
} finally { await browser.close(); server.close(); }
process.exit(0);
