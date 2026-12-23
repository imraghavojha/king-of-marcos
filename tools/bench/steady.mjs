// Looks for things that move without a reason. Puts a free camera in fixed places, takes a picture, then compares frames that follow
// each other: with a still camera nothing but leaves, water and people may change, and in a slow pan no frame may jump.
// node tools/bench/steady.mjs --places list.json --tier high --out dir [--mission walk:3524,-25.4,-293.7] [--query "hour=6.6&weather=clear&day=363"]
//   list.json: [{ "name": "carport", "at": [x, y, z], "yaw": 0.8, "pitch": -0.05, "hour": 6.6, "weather": "clear", "wetness": 0, "snow": 0 }]
// Writes <name>.jpg and <name>-moves.png, where white is what changed most, and prints how much of the picture changes from frame to frame.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { arguments_, open } from './page.mjs';

const args = arguments_(), places = JSON.parse(await readFile(args.places, 'utf8')), out = args.out ?? 'refs/shots/render/steady', frames = Number(args.frames ?? 40);
await mkdir(out, { recursive: true });
const session = await open({ query: `play&mission=${args.mission ?? 'walk:3524,-25.4,-293.7'}&tier=${args.tier ?? 'high'}&${args.query ?? 'hour=6.6&weather=clear&day=363'}`, size: args.size ?? '1600x900' }), { page } = session;
await page.waitForFunction(() => window.__game.ctx.snapshot, null, { timeout: 60_000 });
await page.evaluate(async () => {
  const game = window.__game, { view } = game, update = view.update.bind(view);
  game.pause(true);
  document.querySelectorAll('.hud, #hud').forEach((e) => { e.style.display = 'none'; });
  view.update = (...a) => {
    const result = update(...a), camera = a.find((x) => x?.isCamera) ?? game.ctx.camera, to = window.__place;
    if (to) { camera.position.set(...to.at); camera.rotation.set(to.pitch ?? 0, to.yaw ?? 0, 0, 'YXZ'); camera.updateMatrixWorld(true); }
    return result;
  };
  const W = 800, H = 450, canvas = new OffscreenCanvas(W, H), pen = canvas.getContext('2d', { willReadFrequently: true });
  let take = null;
  window.__render.render.addPass({ name: 'steady', stage: 'afterTonemap', render() { if (!take) return; pen.drawImage(game.ctx.renderer.domElement, 0, 0, W, H); take(pen.getImageData(0, 0, W, H).data); } });
  window.__steady = (count, pan) => new Promise((done) => {
    const last = new Float32Array(W * H), sum = new Float32Array(W * H), most = new Float32Array(W * H), steps = [];
    let n = -3; const yaw = window.__place.yaw ?? 0;
    take = (data) => {
      if (pan) window.__place = { ...window.__place, yaw: yaw + (n + 3) * pan };
      let changed = 0, total = 0;
      for (let i = 0; i < last.length; i++) {
        const v = data[i * 4] * 0.3 + data[i * 4 + 1] * 0.59 + data[i * 4 + 2] * 0.11, d = Math.abs(v - last[i]);
        if (n > 0) { sum[i] += d; most[i] = Math.max(most[i], d); total += d; if (d > 6) changed++; }
        last[i] = v;
      }
      if (n > 0) steps.push([total / last.length, changed / last.length]);
      if (++n < count) return;
      take = null; window.__place = { ...window.__place, yaw };
      const map = pen.createImageData(W, H);
      for (let i = 0; i < last.length; i++) { const v = Math.min(255, most[i] * 6), w = Math.min(255, (sum[i] / count) * 24); map.data.set([v, w, w, 255], i * 4); }
      pen.putImageData(map, 0, 0);
      canvas.convertToBlob({ type: 'image/png' }).then((b) => b.arrayBuffer()).then((b) => { let s = ''; const u = new Uint8Array(b); for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); done({ steps, map: btoa(s) }); });
    };
  });
});
const settle = async (place) => {
  await page.evaluate(async (p) => { window.__place = p; if (p.hour !== undefined || p.weather) await window.__render.jump({ ...(p.hour === undefined ? {} : { hour: p.hour }), ...(p.weather ? { weather: p.weather } : {}), wetness: p.wetness ?? 0, snow: p.snow ?? 0 }); }, place);
  await page.waitForTimeout(1200);
  await page.waitForFunction(() => window.__game.modules.find((m) => m.name === 'buildings')?.settled ?? true, null, { timeout: 30_000 }).catch(() => {});
  await page.waitForTimeout(1800);
};
for (const place of places) {
  await settle(place);
  await page.screenshot({ path: join(out, `${place.name}.jpg`), type: 'jpeg', quality: 90 });
  if (args.still === '0') { console.log(place.name); continue; }
  const still = await page.evaluate((n) => window.__steady(n, 0), frames), pan = await page.evaluate((n) => window.__steady(n, 0.0035), frames);
  await writeFile(join(out, `${place.name}-moves.png`), Buffer.from(still.map, 'base64'));
  const mean = (list, k) => list.reduce((s, x) => s + x[k], 0) / list.length, sorted = pan.steps.map((s) => s[0]).sort((a, b) => a - b), middle = sorted[Math.floor(sorted.length / 2)];
  console.log(`${place.name.padEnd(16)} still: ${mean(still.steps, 0).toFixed(3)} levels a frame, ${(mean(still.steps, 1) * 100).toFixed(2)}% of pixels jump   pan: worst frame ${(sorted.at(-1) / Math.max(middle, 1e-3)).toFixed(2)} x the usual one`);
}
const errors = session.errors(); if (errors.length) console.log('errors', errors.join('\n').slice(0, 900));
await session.close(); process.exit(errors.length ? 1 : 0);
