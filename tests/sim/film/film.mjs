// node tests/sim/film/film.mjs arba|square out.mp4 [seconds] [tier]
// Films the staged fight in the real renderer. Silent. Run run.ts first: it finds the spots.
// Works on a private copy, so nobody else's half-finished edit can end up in it.
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const [place = 'arba', out = '/tmp/fight.mp4', seconds = '45', tier = 'medium', men = 'groups'] = process.argv.slice(2);
const root = process.cwd(), copy = mkdtempSync('/tmp/kom-film-'), id = place === 'arba' ? '01-quiet-hours' : '10-epiphany';
for (const name of ['src', 'content']) cpSync(`${root}/${name}`, `${copy}/${name}`, { recursive: true });
for (const name of readdirSync(root)) if (!['src', 'content', 'vite.config.ts', '.git'].includes(name)) symlinkSync(`${root}/${name}`, `${copy}/${name}`);
writeFileSync(`${copy}/vite.config.ts`, `import { defineConfig } from 'vite';
export default defineConfig({ define: { __SIM_BUILD__: '"film"' }, server: { headers: { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp' }, watch: null }, build: { target: 'es2023' }, worker: { format: 'es' },
  // Found late, these would be bundled a second time, and two copies of three draw a black picture.
  optimizeDeps: { include: ['three', 'three/webgpu', 'three/tsl', 'three-mesh-bvh', 'meshoptimizer', '@dimforge/rapier3d-compat'], noDiscovery: false } });`);
const scenes = readFileSync(`${root}/tests/sim/film/scenes.ts`, 'utf8').replaceAll('../../../src/', '../../../src/');
writeFileSync(`${copy}/content/missions/${id}/index.ts`, `${scenes}\nexport default scene('${place}', ${readFileSync(`/tmp/kom-spots-${place}.json`, 'utf8')}, ${men});\n`);
process.env.GAME_ROOT = copy;
process.env.GAME_CACHE = `/tmp/kom-film-cache-${place}`;
const { open } = await import('../../../tools/bench/page.mjs');
const session = await open({ query: `play&mission=${id}&tier=${tier}&seed=5`, size: '1280x720', ready: 300_000 });
try {
  if (!(await session.page.evaluate('!!window.__game'))) throw new Error('The game did not start: ' + session.errors().join('\n'));
  const { page } = session, bot = readFileSync(`${root}/tests/sim/film/bot.js`, 'utf8').replace('export function', 'function');
  const video = await page.evaluate(`(async () => {
    ${bot}
    const { ctx, input, view, predictor } = window.__game, play = makeBot(), canvas = document.querySelector('#game');
    const B = { fire: 1, aim: 2, jump: 4, sprint: 8, crouch: 16, reload: 32, melee: 64, use: 128, dive: 1024 };
    const frame = () => new Promise((r) => requestAnimationFrame(r));
    while (!ctx.snapshot?.soldiers?.count) await frame();
    input.scripted = { moveX: 0, moveY: 0, yaw: 0, pitch: 0 };
    // One shot at the sky first: the first shot of all compiles its effects and stalls the page.
    const marks = []; ctx.transport.onEvents((l) => { for (const e of l) if (e.type === 'playerHurt' || e.type === 'soldierDeath' || e.type === 'playerDowned') marks.push([e.type, ctx.snapshot.tick, e.amount ?? 0]); });
    const stream = canvas.captureStream(30), rec = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9', videoBitsPerSecond: 9e6 }), parts = [];
    rec.ondataavailable = (e) => parts.push(e.data);
    let held = 0, tick = -1, move = null; const t0 = performance.now(); rec.start(1000);
    const set = (bits) => { for (const b of Object.values(B)) { if (bits & b && !(held & b)) input.press(b); if (!(bits & b) && held & b) input.release(b); } held = bits; };
    while (performance.now() - t0 < ${Number(seconds) * 1000}) {
      await frame();
      const p = predictor.current, S = ctx.snapshot; if (!p || S.tick === tick) continue;
      const steps = tick < 0 ? 1 : Math.min(3, S.tick - tick); tick = S.tick;
      for (let n = 0; n < steps; n++) move = play({ position: p.position, yaw: view.yaw, pitch: view.pitch, reloading: p.reloading }, S.soldiers, B);
      // In the flood he only stands there and is taken along.
      const quiet = performance.now() - t0 < 2500 || ${men === 'flood' || men === 'breach' || men === 'watch' || men === 'pair' || men === 'plea' || men === 'waiting' || men === 'quiet'};
      // Per display frame. The game adds these to the view every frame, two per tick at 60 Hz.
      input.scripted.yaw = quiet ? 0 : move.turn / 2; input.scripted.pitch = quiet ? 0 : move.tilt / 2;
      input.scripted.moveX = quiet ? 0 : move.moveX; input.scripted.moveY = quiet ? 0 : move.moveY;
      if (${men === 'breach'}) {
        // He runs against them and shoots into the mass.
        const t = performance.now() - t0;
        input.scripted.moveY = t > 6000 && t < 24000 ? 1 : 0;
        set(t > 6000 && t < 24000 ? B.sprint | (t % 1400 < 500 && !p.reloading ? B.fire : 0) : 0);
      } else set(quiet ? 0 : move.buttons);
    }
    set(0); await new Promise((r) => { rec.onstop = r; rec.stop(); });
    const bytes = new Uint8Array(await new Blob(parts).arrayBuffer()); let text = '';
    for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return { data: btoa(text), marks, ticks: ctx.snapshot.tick };
  })()`);
  writeFileSync(`${out}.webm`, Buffer.from(video.data, 'base64'));
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', `${out}.webm`, '-an', '-r', '30', '-c:v', 'libx264', '-crf', '21', '-pix_fmt', 'yuv420p', out]);
  rmSync(`${out}.webm`);
  const count = (type) => video.marks.filter((m) => m[0] === type).length;
  console.log(resolve(out), { ticks: video.ticks, kills: count('soldierDeath'), hits: count('playerHurt'), downed: count('playerDowned'), damage: video.marks.reduce((n, m) => n + m[2], 0), errors: session.errors() });
} finally {
  await session.close();
  if (existsSync(copy)) rmSync(copy, { recursive: true, force: true });
}
