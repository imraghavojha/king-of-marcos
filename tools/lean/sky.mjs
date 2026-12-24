// Takes the sky and the light of the full renderer for some hours of each weather: a picture all the way round, and the numbers. Adds to what is there.
// node tools/lean/sky.mjs --url http://127.0.0.1:8231/ --take 'mist:6.6,6.95;sunrise:7.3' --out assets/built/lean/sky
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { arguments_, takeTurn } from '../bench/page.mjs';
const args = arguments_(), take = args.take.split(';').flatMap((t) => { const [w, h] = t.split(':'); return h.split(',').map((x) => [w, Number(x)]); }), list = existsSync(`${args.out}/index.json`) ? JSON.parse(readFileSync(`${args.out}/index.json`)) : []; mkdirSync(args.out, { recursive: true }); const leave = await takeTurn('picture'); let context;
try {
  context = await chromium.launchPersistentContext('/tmp/kom-p6/sky', { channel: 'chrome', headless: true, serviceWorkers: 'block', viewport: { width: 768, height: 768 }, args: ['--mute-audio', '--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist'] });
  const page = await context.newPage(); page.on('pageerror', (e) => console.log('error', String(e).slice(0, 200)));
  await page.goto(`${args.url}?only=render&mission=${args.mission ?? '01-quiet-hours'}&tier=high&drs=0&hour=${take[0][1]}&weather=${take[0][0]}&ui=0`);
  await page.waitForFunction(() => window.__game?.ready && window.__render, null, { timeout: 100_000 });
  for (const [weather, hour] of take) {
  await page.evaluate(async ({ hour, weather }) => { await window.__render.jump({ weather, hour }); }, { hour, weather }); await page.waitForTimeout(2600);
  const faces = [];
  // Eight round and one straight up. Four leave black corners above the horizon.
  for (const [yaw, pitch] of [...Array.from({ length: 8 }, (_, i) => [i * Math.PI / 4, 0.55]), [0, Math.PI / 2]]) {
    await page.evaluate(({ yaw, pitch }) => { const c = window.__game.ctx.camera; c.fov = 95; c.aspect = 1; c.updateProjectionMatrix(); c.rotation.set(pitch, yaw, 0, 'YXZ'); c.position.set(3560, -20, -300); c.updateMatrixWorld(); }, { yaw, pitch });
    await page.waitForTimeout(260); faces.push({ yaw, pitch, png: (await page.screenshot({ type: 'png' })).toString('base64') });
  }
  const values = await page.evaluate(() => {
    const { environment: e, frame, sky, sight, now } = window.__render, a = (n) => n.value.toArray?.() ?? n.value, g = sky.goal.map((c) => c.toArray());
    /** Light that falls on a surface facing n, from the nine numbers. */
    const falls = ([x, y, z]) => [0, 1, 2].map((k) => Math.max(0, g[0][k] * 0.886227 + 1.023328 * (g[1][k] * y + g[2][k] * z + g[3][k] * x) + 0.858086 * (g[4][k] * x * y + g[5][k] * y * z + g[7][k] * x * z) + g[6][k] * (0.743125 * z * z - 0.247708) + 0.429043 * g[8][k] * (x * x - y * y)));
    const side = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]].map(falls), mean = [0, 1, 2].map((k) => side.reduce((n, s) => n + s[k], 0) / 4);
    return { sunDirection: a(e.sunDirection), sun: a(e.sunColor), up: falls([0, 1, 0]), side: mean, down: falls([0, -1, 0]), settled: sky.skyColor.toArray(), gain: a(window.__render.post.look.gain), fogColor: a(e.fogColor), fogDensity: e.fogDensity.value, fogHeight: e.fogHeight.value, haze: e.hazeDensity.value, mist: e.mist ? a(e.mist) : null, exposure: frame.exposure.value, sight };
  });
  // Folded out into one picture: turn from left to right, height from a little below the horizon to straight up.
  const jpg = await page.evaluate(async (faces) => {
    const W = 1536, H = 384, out = new OffscreenCanvas(W, H), pen = out.getContext('2d'), im = pen.createImageData(W, H), N = 768, t = Math.tan(95 * Math.PI / 360);
    const views = await Promise.all(faces.map(async ({ yaw, pitch, png }) => { const b = await createImageBitmap(await (await fetch('data:image/png;base64,' + png)).blob()), c = new OffscreenCanvas(N, N), q = c.getContext('2d'); q.drawImage(b, 0, 0); const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch); return { data: q.getImageData(0, 0, N, N).data, X: [cy, 0, -sy], Y: [sy * sp, cp, cy * sp], Z: [sy * cp, -sp, cy * cp] }; }));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const up = ((1 - (y + 0.5) / H) * 1.15 - 0.15) * Math.PI / 2, a = ((x + 0.5) / W - 0.5) * 2 * Math.PI, d = [Math.sin(a) * Math.cos(up), Math.sin(up), -Math.cos(a) * Math.cos(up)]; let sum = [0, 0, 0], all = 0;
      for (const v of views) { const z = -(d[0] * v.Z[0] + d[1] * v.Z[1] + d[2] * v.Z[2]); if (z <= 0.05) continue; const u = (d[0] * v.X[0] + d[1] * v.X[1] + d[2] * v.X[2]) / z / t, w = (d[0] * v.Y[0] + d[1] * v.Y[1] + d[2] * v.Y[2]) / z / t, edge = Math.max(Math.abs(u), Math.abs(w)); if (edge > 0.98) continue; const k = (1 - edge) ** 2 + 1e-4, o = (Math.min(N - 1, Math.floor((0.5 - w / 2) * N)) * N + Math.min(N - 1, Math.floor((u / 2 + 0.5) * N))) * 4; for (let c = 0; c < 3; c++) sum[c] += v.data[o + c] * k; all += k; }
      const o = (y * W + x) * 4; for (let c = 0; c < 3; c++) im.data[o + c] = all ? sum[c] / all : 0; im.data[o + 3] = 255;
    }
    pen.putImageData(im, 0, 0); const b = new Uint8Array(await (await out.convertToBlob({ type: 'image/jpeg', quality: 0.9 })).arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s);
  }, faces);
  delete values.sight; const picture = `${weather}-${String(Math.round(hour * 100)).padStart(4, '0')}.jpg`, at = list.findIndex((t) => t.weather === weather && t.hour === hour), entry = { weather, hour, picture, ...values }; if (at < 0) list.push(entry); else list[at] = entry;
  writeFileSync(`${args.out}/${picture}`, Buffer.from(jpg, 'base64')); writeFileSync(`${args.out}/index.json`, JSON.stringify(list.sort((a, b) => a.weather.localeCompare(b.weather) || a.hour - b.hour))); console.log(picture, 'sun', values.sun.map(Math.round).join(' '), 'exposure', values.exposure.toExponential(2));
  }
} catch (e) { console.log('FAILED', String(e).slice(0, 500)); process.exitCode = 1; } finally { await context?.close(); await leave(); }
