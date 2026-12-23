// node tests/missions/b-film.mjs <mission 6-10> [seed] [batch] [tag] [stop objective]
// Plays a whole mission in the full client at high tier with the regular bot and records the page, silently. Every
// simulation tick gets one real input frame. `batch` ticks pass between drawn frames, so the film runs faster than play.
// Each objective change writes a still, and a log line maps film frames to game time, place and camera.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { CAMPAIGN } from '../../content/missions/index.ts';
const [num = '6', seed = '1', batch = '6', tag = '', stop = ''] = process.argv.slice(2);
const mission = CAMPAIGN[Number(num) - 1], dir = 'tests/missions/b-footage', base = dir + '/' + mission + tag;
mkdirSync(base + '-stills', { recursive: true });
process.env.GAME_ROOT = process.cwd();
process.env.GAME_CACHE = '/tmp/b-film-cache-' + num;
const { open } = await import('../../tools/bench/page.mjs');
const session = await open({ query: `play&mission=${mission}&tier=high&seed=${seed}`, size: '960x540' }), { page } = session, t0 = Date.now();
let ff, cdp, count = 0;
writeFileSync(base + '.log', '');
const note = (s) => { console.log(s); appendFileSync(base + '.log', s + '\n'); };
try {
  if (!(await page.evaluate(() => !!window.__game?.ready))) throw Error('client did not start ' + JSON.stringify(session.errors().slice(0, 3)));
  await page.evaluate(() => window.__game.pause(true));
  await page.waitForFunction(() => window.__game.modules.find((m) => m.name === 'buildings')?.settled ?? true, null, { timeout: 60000 }).catch(() => note('buildings not settled'));
  let still = '';
  page.on('console', (m) => { const t = m.text(); if (t.startsWith('PLAY ')) { appendFileSync(base + '.log', count + ' ' + t + '\n'); still = t.split('|')[1]?.trim() ?? ''; } });
  cdp = await page.context().newCDPSession(page);
  ff = spawn('ffmpeg', ['-nostdin', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '20', '-vcodec', 'mjpeg', '-i', 'pipe:0', '-an', '-c:v', 'libx264', '-crf', '21', '-preset', 'veryfast', '-threads', '2', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', base + '.mp4'], { stdio: ['pipe', 'ignore', 'inherit'] });
  cdp.on('Page.screencastFrame', async ({ data, sessionId }) => {
    count++;
    const jpg = Buffer.from(data, 'base64');
    if (count % 40 === 1) writeFileSync(base + '-stills/' + String(count).padStart(5, '0') + '.jpg', jpg);
    if (!ff.stdin.writableEnded && !ff.stdin.write(jpg)) await once(ff.stdin, 'drain');
    await cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 86, maxWidth: 960, maxHeight: 540, everyNthFrame: 1 });
  const end = await page.evaluate(async ({ num, seed, batch, stop }) => {
    const { ctx, view, predictor, input, modules } = window.__game;
    const { pilot } = await import('/tests/missions/b-pilot.ts'), { plans, looks } = await import('/tests/missions/b-plans.ts');
    const { mission: m, world } = ctx.level, bot = pilot(m, plans[num] ?? {}, 1, seed, world);
    const raf = () => new Promise(requestAnimationFrame), wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x));
    console.log('PLAY modules', ctx.tier, modules.map((q) => q.name).join());
    if (modules.length < 10) throw Error('incomplete client');
    await raf(); await raf();
    let seq = ctx.snapshot.players[0].ackSeq, run = 0, old = '', was = 0, still = 0, last = [0, 0, 0], retries = 0, downs = 0, next;
    const answer = predictor.answer.bind(predictor);
    predictor.answer = (p) => { answer(p); next?.(); };
    modules.push({ name: 'film', events(events) { for (const e of events) { if (e.type === 'mission' && e.phase === 'restore') { retries++; console.log('PLAY restore'); } if (e.type === 'playerDowned') { downs++; console.log('PLAY down'); } } } });
    const trace = () => { const p = ctx.snapshot.players[0]; console.log('PLAY', (run / 30).toFixed(0) + 's', '|', ctx.snapshot.objective?.id ?? 'COMPLETE', '|', 'hp', p.health, p.position.map((n) => n.toFixed(1)).join(), 'cam', view.position.map((n) => n.toFixed(1)).join(), view.yaw.toFixed(2), view.pitch.toFixed(2)); };
    const send = async (frame) => { const done = new Promise((r) => { next = r; }); predictor.step(frame); ctx.transport.send(frame); await done; next = null; };
    let status = 'timeout';
    while (run < 30 * 1100) {
      const s = ctx.snapshot, p = s.players[0], id = s.objective?.id;
      if (!id) { status = 'complete'; trace(); break; }
      if (id !== old || run % 150 === 0) trace();
      if (id === stop && id !== old) { status = 'stopped'; }
      if (id !== old) still = 0;
      old = id;
      if (run % 30 === 0) { still = Math.hypot(...p.position.map((x, i) => x - last[i])) < 0.15 ? still + 1 : 0; last = [...p.position]; }
      if (still > 90 || retries > 3) { status = 'blocked'; break; }
      const f = bot(s, 0), busy = !!(f.buttons & 3), moving = Math.hypot(f.moveX, f.moveY) > 0.05;
      let yaw = f.yaw, pitch = busy ? f.pitch : -0.09;
      if (!busy && !moving) {
        const at = m.areas[looks[id]]?.center ?? s.objective.target, d = at ? Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) : 0;
        yaw = d > 1.5 ? Math.atan2(p.position[0] - at[0], p.position[2] - at[2]) : view.yaw;
        if (d > 1.5) pitch = Math.max(-0.7, Math.min(0.3, Math.atan2(at[1] + 1 - p.position[1] - 1.6, d)));
      }
      input.scripted = { moveX: f.moveX, moveY: f.moveY, yaw: wrap(yaw - view.yaw) * (busy ? 0.45 : 0.14), pitch: (pitch - view.pitch) * 0.2 };
      input.release(was & ~f.buttons); input.press(f.buttons & ~was); was = f.buttons; input.select(f.weaponSlot);
      view.turn(...input.poll(1 / 30, view.zoom));
      await send({ ...f, seq: ++seq, moveX: input.moveX, moveY: input.moveY, weaponSlot: input.slot, buttons: input.take() });
      if (++run % batch === 0 || ctx.snapshot.objective?.id !== id) await raf();
      if (status === 'stopped') break;
    }
    input.release(was); input.scripted = { moveX: 0, moveY: 0, yaw: 0, pitch: 0 };
    for (let n = 0; n < 90 && status === 'complete'; n++) { await send({ seq: ++seq, moveX: 0, moveY: 0, yaw: view.yaw, pitch: view.pitch, weaponSlot: input.slot, buttons: 0 }); if (n % 2 === 0) await raf(); }
    await new Promise((r) => setTimeout(r, 600));
    return { status, seconds: Math.round(run / 30), retries, downs, goal: ctx.snapshot.objective?.id };
  }, { num: Number(num), seed: Number(seed), batch: Number(batch), stop });
  note(JSON.stringify({ ...end, frames: count, wall: Math.round((Date.now() - t0) / 1000) }));
  if (end.status !== 'complete') process.exitCode = 1;
} finally {
  await cdp?.send('Page.stopScreencast').catch(() => {});
  if (ff) { ff.stdin.end(); await once(ff, 'close'); }
  note('errors ' + JSON.stringify(session.errors().slice(0, 5)).slice(0, 900));
  await session.close();
}
