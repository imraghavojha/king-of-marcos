// Pictures of people in the real game, all from one page.
// node tools/characters/people/look.mjs --ids robe,nightcoat [--poses wait,kerb] [--views row,back,0,1,body0,player] [--out name] [--query tier=high] [--fire] [--gap 0.95]
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { arguments_, open } from '../../bench/page.mjs';

const a = arguments_(), all = JSON.parse(readFileSync('assets/built/characters/people/people.json', 'utf8')).people.map((p) => p.id), ids = a.ids ? a.ids.split(',') : all, views = (a.views ?? 'row').split(','), folder = 'refs/shots/people', name = a.out ?? 'look'; mkdirSync(folder, { recursive: true });
const s = await open({ query: `only=render,terrain,characters,stage&play&mission=yard&hour=${a.hour ?? 5.4}&gear=0&drs=0&character=raghav&${a.query ?? 'tier=high'}`, size: a.size ?? '1720x900' });
try {
  const { page } = s; await page.waitForFunction(() => window.__game?.ctx.scene.getObjectByName('player:0'), null, { timeout: 60000 }).catch(() => {});
  await page.evaluate(async (o) => { const { stand } = await import('/tools/characters/people/look.ts'); window.__look = await stand(window.__game, o); }, { ids, poses: (a.poses ?? 'wait').split(','), gap: Number(a.gap ?? 0.95), fire: 'fire' in a });
  await page.waitForTimeout(Number(a.settle ?? 2500)); const files = [];
  for (const v of views) { await page.evaluate((v) => window.__look.view(v), v); const f = `${folder}/${name}-${v}.png`; await page.screenshot({ path: f }); files.push(f); }
  const info = await page.evaluate(() => { const { renderer } = window.__game.ctx; return { ...window.__look.count(), calls: renderer.info.render.drawCalls, backend: renderer.backend.isWebGPUBackend ? 'webgpu' : 'webgl2' }; });
  if (files.length > 1) { const w = a.columns ? Number(a.columns) : Math.min(4, files.length); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...files.flatMap((f) => ['-i', f]), '-filter_complex', `${files.map((_, i) => `[${i}]scale=860:-1[s${i}]`).join(';')};${files.map((_, i) => `[s${i}]`).join('')}xstack=inputs=${files.length}:fill=black:layout=${files.map((_, i) => `${i % w ? Array(i % w).fill('w0').join('+') : 0}_${Math.floor(i / w) ? Array(Math.floor(i / w)).fill('h0').join('+') : 0}`).join('|')}`, '-frames:v', '1', '-update', '1', '-q:v', '2', `${folder}/${name}.jpg`]); }
  writeFileSync(`${folder}/${name}.json`, JSON.stringify({ info, errors: s.errors() }, null, 1)); console.log(files.length > 1 ? `${folder}/${name}.jpg` : files[0], JSON.stringify(info), JSON.stringify(s.errors()).slice(0, 2500));
} finally { await s.close(); }
