// node tests/sim/film/station.mjs yard-kick out.mp4 '[[2,{"moveY":1,"buttons":72}],[2.2,{}]]' [seconds] [tier]
// Films one training station in the real renderer with a scripted player. Silent. Each entry of the script holds from its second on:
// moveX, moveY, buttons, slot, and yaw and pitch as places to look at. Also cuts a sheet of twelve pictures, EVERY seconds apart, from the first entry on or from just before the first EVENT.
// aim: 'charge' looks at the nearest raised pot, lamp or powder charge and shoots when it is in line; aim: 'near' does the same with men within 8 m.
// Works on a private copy, so nobody else's half-finished edit can end up in it.
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const [mission, out = '/tmp/station.mp4', script = '[]', seconds = '8', tier = 'medium'] = process.argv.slice(2);
const root = process.cwd(), copy = mkdtempSync('/tmp/kom-station-');
for (const name of ['src', 'content']) cpSync(`${root}/${name}`, `${copy}/${name}`, { recursive: true });
for (const name of readdirSync(root)) if (!['src', 'content', 'vite.config.ts', '.git'].includes(name)) symlinkSync(`${root}/${name}`, `${copy}/${name}`);
// The libraries are listed, because an empty cache makes Vite find them one by one and load three.js twice. That gives black pictures.
writeFileSync(`${copy}/vite.config.ts`, `import { defineConfig } from 'vite';
export default defineConfig({ define: { __SIM_BUILD__: '"film"' }, server: { headers: { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp' }, watch: null }, optimizeDeps: { include: ['three', 'three/webgpu', 'three/tsl', 'three/addons/utils/BufferGeometryUtils.js', 'three/addons/geometries/RoundedBoxGeometry.js', 'three/addons/tsl/display/TRAANode.js', 'three/examples/jsm/loaders/KTX2Loader.js', 'three/examples/jsm/loaders/GLTFLoader.js', 'three/examples/jsm/libs/meshopt_decoder.module.js', 'three-mesh-bvh', 'meshoptimizer', '@dimforge/rapier3d-compat'] }, build: { target: 'es2023' }, worker: { format: 'es' } });`);
process.env.GAME_ROOT = copy;
process.env.GAME_CACHE = `${copy}/.cache`;
const { open } = await import('../../../tools/bench/page.mjs');
const session = await open({ query: `play&mission=${mission}&tier=${tier}&seed=5${process.env.QUERY ?? ''}`, size: '1280x720' });
try {
  if (!(await session.page.evaluate('!!window.__game'))) throw new Error('The game did not start: ' + session.errors().join('\n'));
  const video = await session.page.evaluate(`(async () => {
    const { ctx, input, view, predictor } = window.__game, canvas = document.querySelector('#game'), script = ${script};
    const { chargeAt, charging } = await import('/src/shared/charges.ts'), { UNITS, ANIMS } = await import('/src/shared/constants.ts');
    // Where to look and whether to pull the trigger, from what the player sees.
    const target = (kind) => {
      const b = ctx.snapshot.soldiers, cam = ctx.camera.position, at = [0, 0, 0]; let best = kind === 'near' ? 8 : 40, found = null;
      for (let i = 0; i < b.count; i++) {
        const anim = ANIMS[b.anim[i]]; if (anim === 'death') continue;
        if (kind === 'charge') { if (b.phase[i] < 0.12 || !charging(UNITS[b.unit[i]], anim, b.phase[i]) || !chargeAt(UNITS[b.unit[i]], b.phase[i], b.x[i], b.y[i], b.z[i], b.yaw[i], at)) continue; }
        else { at[0] = b.x[i]; at[1] = b.y[i] + 1.2; at[2] = b.z[i]; }
        const d = Math.hypot(at[0] - cam.x, at[2] - cam.z); if (d >= best) continue;
        best = d; found = { yaw: Math.atan2(cam.x - at[0], cam.z - at[2]), pitch: Math.atan2(at[1] - cam.y, d), wide: 0.13 / d };
      }
      return found;
    };
    const frame = () => new Promise((r) => requestAnimationFrame(r)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    input.scripted = { moveX: 0, moveY: 0, yaw: 0, pitch: 0 };
    for (let t = performance.now(); performance.now() - t < 2500 || !ctx.snapshot;) await frame();
    let began = performance.now(); const marks = [], start = ctx.snapshot.tick; ctx.transport.onEvents((l) => { for (const e of l) if (!['impact', 'line'].includes(e.type)) marks.push([+((performance.now() - began) / 1000).toFixed(2), e.type, e.what ?? e.player ?? e.phase ?? '']); });
    const rec = new MediaRecorder(canvas.captureStream(30), { mimeType: 'video/webm;codecs=vp9', videoBitsPerSecond: 9e6 }), parts = [];
    rec.ondataavailable = (e) => parts.push(e.data);
    rec.start(1000);
    let held = 0, uses = []; const t0 = began = performance.now();
    for (;;) {
      await frame();
      const t = (performance.now() - t0) / 1000; if (t > ${Number(seconds)}) break;
      let now = {}; for (const [at, what] of script) if (t >= at) now = what;
      let bits = now.buttons ?? 0;
      if (now.aim) {
        const to = target(now.aim);
        if (to) { now = { ...now, ...to }; if (Math.abs(wrap(to.yaw - view.yaw)) < to.wide && Math.abs(to.pitch - view.pitch) < to.wide && Math.floor(t * 8) % 2) bits |= 1; }
        if (now.aim === 'charge') bits |= 2;
      }
      for (let b = 1; b <= 1024; b <<= 1) { if (bits & b && !(held & b)) input.press(b); if (!(bits & b) && held & b) input.release(b); }
      held = bits;
      if (now.slot !== undefined) input.select(now.slot);
      Object.assign(input.scripted, { moveX: now.moveX ?? 0, moveY: now.moveY ?? 0, yaw: now.yaw === undefined ? 0 : wrap(now.yaw - view.yaw) * (now.aim ? 0.3 : 0.12), pitch: now.pitch === undefined ? 0 : (now.pitch - view.pitch) * (now.aim ? 0.3 : 0.12) });
      const use = ctx.snapshot.players[0].use ?? '-'; if (uses.at(-1)?.[1] !== use) uses.push([+t.toFixed(1), use]);
    }
    await new Promise((r) => { rec.onstop = r; rec.stop(); });
    const bytes = new Uint8Array(await new Blob(parts).arrayBuffer()); let text = '';
    for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return { data: btoa(text), marks, uses, ticks: ctx.snapshot.tick - start };
  })()`);
  writeFileSync(`${out}.webm`, Buffer.from(video.data, 'base64'));
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', `${out}.webm`, '-an', '-r', '30', '-c:v', 'libx264', '-crf', '21', '-pix_fmt', 'yuv420p', out]);
  rmSync(`${out}.webm`);
  const event = video.marks.find(([, type]) => type === process.env.EVENT)?.[0];
  const from = Math.max(0, event === undefined ? (JSON.parse(script)[0]?.[0] ?? 0) - 0.2 : event - 0.8), every = Number(process.env.EVERY ?? 0.2);
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-ss', String(from), '-i', out, '-vf', `fps=${1 / every},scale=640:-1,tile=3x4`, '-frames:v', '1', out.replace(/\.mp4$/, '.jpg')]);
  console.log(resolve(out), JSON.stringify({ ticks: video.ticks, uses: video.uses, marks: video.marks.slice(0, 60), errors: session.errors().slice(0, 5) }));
} finally {
  await session.close();
  if (existsSync(copy)) rmSync(copy, { recursive: true, force: true });
}
