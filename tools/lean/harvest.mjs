// Lifts from the running game what the lean renderer shows without working it out itself: the colours of the ground from straight above,
// kerbs and paving as plain meshes, and the sky at a few hours. Runs the game on WebGL2, where meshes keep their data.
// node tools/lean/harvest.mjs --url http://127.0.0.1:8230/ --at 3560,-300 --out refs/perf/pass6/data --what ground,streets,sky
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { arguments_, takeTurn } from '../bench/page.mjs';
const args = arguments_(), [cx, cz] = args.at.split(',').map(Number), out = args.out, what = (args.what ?? 'ground,streets,sky').split(','), rings = Number(args.rings ?? 3), pixels = Number(args.pixels ?? 1024);
mkdirSync(out, { recursive: true });
const leave = await takeTurn('picture'); let browser;
const t0 = Date.now(), log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(6), ...a);
try {
  const context = await chromium.launchPersistentContext(args.profile ?? '/tmp/kom-p6/harvest', { channel: 'chrome', headless: true, serviceWorkers: 'block', viewport: { width: 1024, height: 1024 }, args: ['--mute-audio', '--use-angle=metal', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu'] });
  browser = context; const page = await context.newPage(), errors = new Set(); page.on('pageerror', (e) => errors.add(String(e).slice(0, 200)));
  const hour = args.hour ?? 7.2;
  await page.goto(`${args.url}?play&only=terrain,render&mission=01-quiet-hours&tier=high&webgl&drs=0&hour=${hour}&weather=${args.weather ?? 'clear'}`);
  await page.waitForFunction(() => window.__game?.ready, null, { timeout: 100_000 }); log('ready');
  await page.evaluate(() => { __game.pause(true); });
  if (what.includes('ground')) {
    for (let j = -rings; j <= rings; j++) for (let i = -rings; i <= rings; i++) {
      const u = (Math.floor(cx / 64) + i) * 64, v = (Math.floor(cz / 64) + j) * 64;
      const url = await page.evaluate(async ({ u, v, pixels }) => {
        const { ctx, THREE, modules } = window.__game, { renderer, scene } = ctx, terrain = modules.find((m) => m.name === 'terrain');
        window.held ??= await renderer.setAnimationLoop(null);
        const eye = new THREE.PerspectiveCamera(60, 1, 0.1, 6000); eye.position.set(u + 32, 60, v + 32);
        for (let n = 0; n < 3; n++) { eye.position.x += n * 1.5; terrain.update(0.016, { ...ctx, camera: eye }); }
        const all = []; scene.traverse((o) => { if (o.isMesh && o.geometry.attributes.soilWeights && o.visible) { o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox; if (b.max.x > u + 1 && b.min.x < u + 63 && b.max.z > v + 1 && b.min.z < v + 63) all.push(o); } });
        if (!all.length) return null;
        const stage = new THREE.Scene();
        for (const o of all) { const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }); m.colorNode = o.material.colorNode; m.map = o.material.map; m.fog = false; const mesh = new THREE.Mesh(o.geometry, m); mesh.frustumCulled = false; stage.add(mesh); }
        // In steps of 8 m: the game shows the joints of the paving only close to the lens. Straight down, north up.
        const N = 8, side = pixels / N, F = 4, big = side * F, rt = new THREE.RenderTarget(big, big, { type: THREE.FloatType, generateMipmaps: false }), canvas = new OffscreenCanvas(pixels, pixels), pen = canvas.getContext('2d'), im = pen.createImageData(pixels, pixels), enc = (x) => 255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);
        renderer.setMRT(null); renderer.setClearColor(0, 1); renderer.autoClear = true; const cam = new THREE.OrthographicCamera(-4, 4, 4, -4, 1, 900); cam.up.set(0, 0, -1);
        for (let J = 0; J < N; J++) for (let I = 0; I < N; I++) {
          const X = u + I * 8 + 4, Z = v + J * 8 + 4; cam.position.set(X, 300, Z); cam.lookAt(X, 0, Z); cam.updateMatrixWorld(); renderer.setRenderTarget(rt); renderer.render(stage, cam); renderer.setRenderTarget(null);
          const data = await renderer.readRenderTargetPixelsAsync(rt, 0, 0, big, big);
          for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) { const mean = [0, 0, 0], low = [9, 9, 9]; for (let q = 0; q < F * F; q++) { const o = ((y * F + (q >> 2)) * big + x * F + (q & 3)) * 4; for (let k = 0; k < 3; k++) { mean[k] += data[o + k] / F / F; low[k] = Math.min(low[k], data[o + k]); } } const a = 0; for (let k = 0; k < 3; k++) mean[k] = mean[k] * 0.72 + low[k] * 0.28; const b = ((J * side + side - 1 - y) * pixels + I * side + x) * 4; for (let k = 0; k < 3; k++) im.data[b + k] = enc(Math.max(0, Math.min(1, mean[a + k]))); im.data[b + 3] = 255; }
        }
        pen.putImageData(im, 0, 0); rt.dispose(); const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.86 }), bytes = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let q = 0; q < bytes.length; q += 8192) s += String.fromCharCode(...bytes.subarray(q, q + 8192)); return btoa(s);
      }, { u, v, pixels });
      if (url) writeFileSync(`${out}/ground_${u / 64}_${v / 64}.jpg`, Buffer.from(url, 'base64')); else log('nothing at', u, v);
    }
    log('ground');
  }
  if (what.includes('streets')) {
    const text = await page.evaluate(({ cx, cz }) => {
      const { ctx, THREE, modules } = window.__game, terrain = modules.find((m) => m.name === 'terrain'), eye = new THREE.PerspectiveCamera(60, 1, 0.1, 6000); eye.position.set(cx, -30, cz);
      for (let n = 0; n < 40; n++) { eye.position.x += n % 2 ? 2 : -2; terrain.update(0.016, { ...ctx, camera: eye }); }
      const pos = [], nor = [], col = [], idx = [], names = {}, v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3();
      ctx.scene.updateMatrixWorld(true);
      ctx.scene.traverse((o) => {
        const g = o.geometry, a = g?.attributes; if (!o.isMesh || !a?.position || !a.tint || !a.finish || !a.position.array.length || !g.index) return;
        const base = pos.length / 3; nm.getNormalMatrix(o.matrixWorld); if (!a.normal) g.computeVertexNormals(); const N = g.attributes.normal;
        for (let i = 0; i < a.position.count; i++) { v.fromBufferAttribute(a.position, i).applyMatrix4(o.matrixWorld); n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); pos.push(+v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(3)); nor.push(+n.x.toFixed(2), +n.y.toFixed(2), +n.z.toFixed(2)); col.push(+a.tint.getX(i).toFixed(4), +a.tint.getY(i).toFixed(4), +a.tint.getZ(i).toFixed(4)); }
        for (let i = 0; i < g.index.count; i++) idx.push(base + g.index.getX(i)); names[o.name || o.type] = (names[o.name || o.type] ?? 0) + g.index.count / 3;
      });
      return JSON.stringify({ pos, nor, col, idx, names });
    }, { cx, cz });
    const s = JSON.parse(text); log('streets', JSON.stringify(s.names), s.idx.length / 3, 'triangles'); writeFileSync(`${out}/streets.json`, text);
  }
  if (errors.size) log('errors', [...errors].slice(0, 4));
} catch (e) { log('FAILED', String(e).slice(0, 700)); process.exitCode = 1; } finally { await browser?.close(); await leave(); }
