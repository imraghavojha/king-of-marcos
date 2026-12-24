// Lifts from the running game what the lean renderer shows without working it out itself: the colours of the ground from straight above,
// kerbs and paving as plain meshes, and the sky at a few hours. Runs the game on WebGL2, where meshes keep their data.
// node --experimental-strip-types tools/lean/harvest.mjs --url http://localhost:8130/ --missions 01-quiet-hours --what fine|far|streets --out <folder> [--seconds 45]
// It stops after that many seconds and goes on where it was the next time, so that nobody waits long for the graphics chip.
// --software draws on the processor instead (a machine without a graphics chip, no waiting line); --part 0/8 takes every eighth tile, for eight runs side by side.
// On another machine: --tiles <what tiles.mjs --list wrote> instead of --missions, and only this file is needed beside playwright-core.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'; const { chromium } = await import('playwright-core').catch(() => import('playwright')), linux = process.platform === 'linux';
const args = {}; for (let i = 2, key; i < process.argv.length; i++) { const a = process.argv[i]; if (a.startsWith('--')) args[key = a.slice(2)] = true; else args[key] = a; }
const what = args.what ?? 'fine', out = `${args.out}/${what}`, fine = what === 'fine', pixels = fine ? 1024 : 256, steps = fine ? 8 : 2, lists = args.tiles ? JSON.parse(readFileSync(args.tiles, 'utf8')) : await (await import('./tiles.mjs')).tilesFor(args.missions), /* Kerbs are lifted from squares of 192 m, three tiles a side. */ wanted = what === 'streets' ? [...new Set(lists.fine.map((k) => k.split('_').map((v) => Math.floor(v / 3)).join('_')))].sort() : lists[what], fileOf = (k) => `${out}/${what === 'streets' ? `streets_${k}.json` : `ground_${k}.jpg`}`, [part, parts] = String(args.part ?? '0/1').split('/').map(Number), left = wanted.filter((k, i) => i % parts === part && !existsSync(fileOf(k))); let until = 0;
mkdirSync(out, { recursive: true }); if (!left.length) { console.log('all', wanted.length, 'there'); process.exit(0); }
const leave = args.software || linux ? async () => {} : await (await import('../bench/page.mjs')).takeTurn('picture'); let browser;
const t0 = Date.now(), log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(6), ...a);
try {
  const context = await chromium.launchPersistentContext(args.profile ?? `/tmp/kom-p7/${what}${parts > 1 ? `-${part}` : ''}`, { ...(linux ? { executablePath: '/usr/bin/google-chrome' } : { channel: 'chrome' }), headless: true, serviceWorkers: 'block', viewport: args.software ? { width: 64, height: 64 } : { width: 1024, height: 1024 }, args: ['--mute-audio', '--ignore-gpu-blocklist', ...(args.software ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'] : linux ? ['--use-gl=angle', '--use-angle=gl-egl'] : ['--use-angle=metal', '--enable-unsafe-webgpu'])] });
  browser = context; const page = await context.newPage(), errors = new Set(); page.on('pageerror', (e) => errors.add(String(e).slice(0, 200)));
  const hour = args.hour ?? 7.2;
  await page.goto(`${args.url}?play&loose&only=terrain,render&mission=01-quiet-hours&tier=high&webgl&drs=0&hour=${hour}&weather=${args.weather ?? 'clear'}`);
  await page.waitForFunction(() => window.__game?.ready || document.querySelector('[role=alert]')?.textContent, null, { timeout: args.software ? 600_000 : 300_000 }); const alert = await page.evaluate(() => window.__game?.ready ? null : document.querySelector('[role=alert]').textContent); if (alert) throw Error(`the game says: ${alert}`); log('ready'); until = Date.now() + Number(args.seconds ?? 45) * 1000; // Counted from here: the wait for the chip and the loading are not its work.
  await page.evaluate(() => { __game.pause(true); });
  let made = 0;
  if (what !== 'streets') {
    for (const key of left) {
      if (Date.now() > until) break; const [i, j] = key.split('_').map(Number), u = i * 64, v = j * 64;
      const url = await page.evaluate(async ({ u, v, pixels, steps }) => {
        const { ctx, THREE, modules } = window.__game, { renderer, scene } = ctx, terrain = modules.find((m) => m.name === 'terrain');
        window.held ??= await renderer.setAnimationLoop(null);
        const eye = new THREE.PerspectiveCamera(60, 1, 0.1, 6000); eye.position.set(u + 32, 60, v + 32);
        for (let n = 0; n < 3; n++) { eye.position.x += n * 1.5; terrain.update(0.016, { ...ctx, camera: eye }); }
        const all = []; scene.traverse((o) => { if (o.isMesh && o.geometry.attributes.soilWeights && o.visible) { o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox; if (b.max.x > u + 1 && b.min.x < u + 63 && b.max.z > v + 1 && b.min.z < v + 63) all.push(o); } });
        if (!all.length) return null;
        const stage = new THREE.Scene();
        for (const o of all) { const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }); m.colorNode = o.material.colorNode; m.map = o.material.map; m.fog = false; const mesh = new THREE.Mesh(o.geometry, m); mesh.frustumCulled = false; stage.add(mesh); }
        // In steps of 8 m: the game shows the joints of the paving only close to the lens. Straight down, north up.
        const N = steps, step = 64 / N, side = pixels / N, F = 4, big = side * F, rt = new THREE.RenderTarget(big, big, { type: THREE.FloatType, generateMipmaps: false }), canvas = new OffscreenCanvas(pixels, pixels), pen = canvas.getContext('2d'), im = pen.createImageData(pixels, pixels), enc = (x) => 255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);
        renderer.setMRT(null); renderer.setClearColor(0, 1); renderer.autoClear = true; const cam = new THREE.OrthographicCamera(-step / 2, step / 2, step / 2, -step / 2, 1, 900); cam.up.set(0, 0, -1);
        for (let J = 0; J < N; J++) for (let I = 0; I < N; I++) {
          const X = u + (I + 0.5) * step, Z = v + (J + 0.5) * step; cam.position.set(X, 300, Z); cam.lookAt(X, 0, Z); cam.updateMatrixWorld(); renderer.setRenderTarget(rt); renderer.render(stage, cam); renderer.setRenderTarget(null);
          const data = await renderer.readRenderTargetPixelsAsync(rt, 0, 0, big, big);
          for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) { const mean = [0, 0, 0], low = [9, 9, 9]; for (let q = 0; q < F * F; q++) { const o = ((y * F + (q >> 2)) * big + x * F + (q & 3)) * 4; for (let k = 0; k < 3; k++) { mean[k] += data[o + k] / F / F; low[k] = Math.min(low[k], data[o + k]); } } const a = 0; for (let k = 0; k < 3; k++) mean[k] = mean[k] * 0.72 + low[k] * 0.28; const b = ((J * side + side - 1 - y) * pixels + I * side + x) * 4; for (let k = 0; k < 3; k++) im.data[b + k] = enc(Math.max(0, Math.min(1, mean[a + k]))); im.data[b + 3] = 255; }
        }
        pen.putImageData(im, 0, 0); rt.dispose(); const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.86 }), bytes = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let q = 0; q < bytes.length; q += 8192) s += String.fromCharCode(...bytes.subarray(q, q + 8192)); return btoa(s);
      }, { u, v, pixels, steps });
      if (url) { writeFileSync(fileOf(key), Buffer.from(url, 'base64')); made++; } else log('nothing at', u, v);
    }
    log(what, made, 'made,', left.length - made, 'left');
  }
  if (what === 'streets') {
    for (const key of left) {
      if (Date.now() > until) break; const [i, j] = key.split('_').map(Number);
      const text = await page.evaluate(({ i, j }) => {
        const { ctx, THREE, modules } = window.__game, terrain = modules.find((m) => m.name === 'terrain'), eye = new THREE.PerspectiveCamera(60, 1, 0.1, 6000); eye.position.set(i * 192 + 96, -30, j * 192 + 96);
        for (let n = 0; n < 24; n++) { eye.position.x += n % 2 ? 2 : -2; terrain.update(0.016, { ...ctx, camera: eye }); }
        const pos = [], nor = [], col = [], idx = [], names = {}, v = new THREE.Vector3(), w = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3(); ctx.scene.updateMatrixWorld(true);
        ctx.scene.traverse((o) => {
          const g = o.geometry, a = g?.attributes; if (!o.isMesh || !a?.position || !a.tint || !a.finish || !a.position.array.length || !g.index) return;
          nm.getNormalMatrix(o.matrixWorld); if (!a.normal) g.computeVertexNormals(); const N = g.attributes.normal, at = new Map(), ix = g.index;
          for (let t = 0; t < ix.count; t += 3) {
            w.set(0, 0, 0); for (let c = 0; c < 3; c++) w.add(v.fromBufferAttribute(a.position, ix.getX(t + c)).applyMatrix4(o.matrixWorld)); if (Math.floor(w.x / 192) !== i || Math.floor(w.z / 192) !== j) continue;
            for (let c = 0; c < 3; c++) { const q = ix.getX(t + c); let to = at.get(q); if (to === undefined) { at.set(q, to = pos.length / 3); v.fromBufferAttribute(a.position, q).applyMatrix4(o.matrixWorld); n.fromBufferAttribute(N, q).applyMatrix3(nm).normalize(); pos.push(+v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(3)); nor.push(+n.x.toFixed(2), +n.y.toFixed(2), +n.z.toFixed(2)); col.push(+a.tint.getX(q).toFixed(4), +a.tint.getY(q).toFixed(4), +a.tint.getZ(q).toFixed(4)); } idx.push(to); }
            names[o.name || o.type] = (names[o.name || o.type] ?? 0) + 1;
          }
        });
        return JSON.stringify({ inside: [`${i}_${j}`], pos, nor, col, idx, names });
      }, { i, j }); writeFileSync(fileOf(key), text); made++;
    }
    log(what, made, 'made,', left.length - made, 'left');
  }
  if (errors.size) log('errors', [...errors].slice(0, 4));
} catch (e) { log('FAILED', String(e).slice(0, 700)); process.exitCode = 1; } finally { await browser?.close(); await leave(); }
