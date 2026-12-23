// Exercise real shards with the existing GPU-free installer test page.
import { cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile, link } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import assert from 'node:assert/strict';
import { build, preview } from 'vite';
import { chromium } from 'playwright';
import { sha256 } from '../../src/client/core/install-manifest.ts';
import { arguments_ } from '../bench/page.mjs';

const args = arguments_(), source = args.dist ?? 'refs/perf/dist';
await mkdir('refs/perf', { recursive: true });
const temp = resolve(await mkdtemp('refs/perf/install-'));
let browser, server;
try {
  await build({ root: 'tests/net/install-page', configFile: false, logLevel: 'error', build: { outDir: temp, target: 'es2023' }, worker: { format: 'es' } });
  const manifest = JSON.parse(await readFile(join(source,'packs/manifest.json')));
  manifest.shell = [];
  for (const path of ['index.html', ...(await readdir(join(temp,'assets'))).map(p => 'assets/' + p)]) {
    manifest.shell.push({ path: '/' + path, hash: await sha256(await readFile(join(temp,path))) });
  }
  await mkdir(join(temp,'packs'));
  for (const { id } of manifest.shards) {
    const path = 'packs/' + id + '.pack';
    await link(join(source,path),join(temp,path));
  }
  await writeFile(join(temp,'packs/manifest.json'), JSON.stringify(manifest));
  await cp(join(source,'sw.js'),join(temp,'sw.js'));
  server = await preview({ configFile: false, logLevel: 'error', build: { outDir: temp }, preview: { host: '127.0.0.1', port: 0 } });
  browser = await chromium.launch({ channel:'chrome', args:['--mute-audio','--disable-gpu'] });
  for (let i=0; i<Number(args.repeat ?? 1); i++) {
    for (const tier of (args.tiers ?? 'low,medium,high').split(',')) {
      const context = await browser.newContext();
      try {
        const p = await context.newPage();
        const requests = new Map();
        for (const event of ['request','response','requestfinished','requestfailed']) context.on(event, r => {
          if (r.url().includes('.pack')) requests.set(r.url().split('/').pop().split('.')[0], event);
        });
        await p.goto(server.resolvedUrls.local[0]);
        const result = await p.evaluate(async tier => {
          const { api } = window, initial = await api.open(tier);
          let timer, last = performance.now(), done = 0;
          const idle = new Promise(resolve => {
            timer = setInterval(() => {
              if (api.progress[0] !== done) { done = api.progress[0]; last = performance.now(); }
              if (performance.now() - last > 25000) resolve('timeout');
            },1000);
          });
          try {
            const result = await Promise.race([api.install(), idle]);
            return { tier, initial, result, progress: api.progress, missing: await api.assets.missing() };
          } finally { clearInterval(timer); }
        }, tier);
        console.log(JSON.stringify(result));
        if (result.result !== 'ok') {
          const diagnostic = await p.evaluate(async () => {
            const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle('packs');
            const files = {};
            for await (const [name, file] of dir.entries()) files[name] = (await file.getFile()).size;
            return { files, locks: (await navigator.locks.query()).held.map(l => l.name) };
          });
          for (const {id, size} of manifest.shards) if (diagnostic.locks.includes('kom-pack-' + id)) console.log(id, size, requests.get(id), diagnostic.files[id + '.pack']);
        }
        assert.equal(result.initial.mode,'installed');
        assert.equal(result.result,'ok');
        assert.equal(result.missing,0);
        assert.deepEqual(result.progress,[result.initial.missing,result.initial.missing]);
        await context.setOffline(true);
        await p.reload();
        const offline = await p.evaluate(async tier => {
          await window.api.open(tier);
          return (await window.api.sum('city/buildings/index.json'))[0];
        },tier);
        assert.ok(offline>0);
      } finally { await context.close(); }
    }
  }
} finally {
  await browser?.close(); await server?.close();
  await rm(temp,{recursive:true,force:true});
}
