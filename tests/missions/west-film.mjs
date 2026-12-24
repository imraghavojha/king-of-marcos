// node tests/missions/west-film.mjs <mission id> [seed] [batch] [tag] [stop after seconds]
// The lab's own finisher plays: it sees only the snapshot, walks to the goal, tries things, and can die.
// Plays a whole mission in the full client at high tier with the regular bot and records the page, silently. Every
// simulation tick gets one real input frame. `batch` ticks pass between drawn frames, so the film runs faster than play.
// Each objective change writes a still, and a log line maps film frames to game time, place and camera.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
const [mission = '13-bus-loop', seed = '1', batch = '3', tag = '', stop = '1200'] = process.argv.slice(2);
const dir = 'refs/shots/missions', base = dir + '/' + mission + tag;
mkdirSync(base + '-stills', { recursive: true });
const { open } = await import('../../tools/bench/page.mjs');
const session = await open({ query: `play&mission=${mission}&tier=high&seed=${seed}`, size: '1280x720' }), { page } = session, t0 = Date.now();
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
  ff = spawn('ffmpeg', ['-nostdin', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(Math.round(30 / Number(batch))), '-vcodec', 'mjpeg', '-i', 'pipe:0', '-an', '-c:v', 'libx264', '-crf', '29', '-preset', 'veryfast', '-threads', '2', '-pix_fmt', 'yuv420p', '-movflags', '+frag_keyframe+empty_moov', base + '.mp4'], { stdio: ['pipe', 'ignore', 'inherit'] });
  // Scenes run at the speed of the clock, play runs as fast as it can. Only a tenth of a second of either makes a frame.
  let filming = false, kept = 0;
  page.on('console', (m) => { if (m.text() === 'PLAY film on') filming = true; if (m.text() === 'PLAY film off') filming = false; });
  cdp.on('Page.screencastFrame', async ({ data, sessionId }) => {
    if (filming && Date.now() - kept < 92) { await cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {}); return; }
    kept = Date.now();
    count++;
    const jpg = Buffer.from(data, 'base64');
    if (count % 40 === 1) writeFileSync(base + '-stills/' + String(count).padStart(5, '0') + '.jpg', jpg);
    if (!ff.stdin.writableEnded && !ff.stdin.write(jpg)) await once(ff.stdin, 'drain');
    await cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 86, maxWidth: 1280, maxHeight: 720, everyNthFrame: 1 });
  // A page that stops answering ends the take. What has been filmed until then is kept.
  let heard = Date.now(), stalled;
  page.on('console', () => { heard = Date.now(); });
  const stall = new Promise((r) => { stalled = setInterval(() => { if (Date.now() - heard > 40_000) r({ status: 'stalled', goal: still }); }, 2000); });
  const end = await Promise.race([stall, page.evaluate(async ({ seed, batch, stop }) => {
    const { ctx, view, predictor, input, modules } = window.__game;
    const { seeker } = await import('/tools/lab/players.ts');
    const { mission: m, world } = ctx.level, kit = [{ guns: [], slot: 0, clips: [], spare: [] }], brain = seeker({ world, s: { kit, players: ctx.snapshot.players }, mission: m }, seed), bot = (s, i) => brain.play(s, i);
    const raf = () => new Promise(requestAnimationFrame), wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x));
    console.log('PLAY modules', ctx.tier, modules.map((q) => q.name).join());
    if (modules.length < 10) throw Error('incomplete client');
    await raf(); await raf();
    let seq = ctx.snapshot.players[0].ackSeq, run = 0, old = '', was = 0, still = 0, last = [0, 0, 0], retries = 0, downs = 0, next;
    const answer = predictor.answer.bind(predictor);
    predictor.answer = (p) => { answer(p); next?.(); };
    modules.push({ name: 'film', events(events) { for (const e of events) { if (e.type === 'mission' && !/^(encounter|director|special)|^horn$|bus.horn/.test(e.phase)) console.log('PLAY cue', (run / 30).toFixed(0) + 's', e.phase); if (e.type === 'mission' && e.phase === 'restore') { retries++; console.log('PLAY restore'); } if (e.type === 'playerDowned') { downs++; console.log('PLAY down'); } } } });
    const trace = () => { const p = ctx.snapshot.players[0]; console.log('PLAY', (run / 30).toFixed(0) + 's', '|', ctx.snapshot.objective?.id ?? 'COMPLETE', '|', 'hp', p.health, p.position.map((n) => n.toFixed(1)).join(), 'cam', view.position.map((n) => n.toFixed(1)).join(), view.yaw.toFixed(2), view.pitch.toFixed(2)); };
    const send = async (frame) => { const done = new Promise((r) => { next = r; }); predictor.step(frame); ctx.transport.send(frame); await done; next = null; };
    let status = 'timeout', showing = false;
    while (run < 30 * 1100) {
      // The game takes the keys away while a scene plays. So does this, at the speed of the clock.
      const scene = !!ctx.film?.holds; if (scene !== showing) { showing = scene; console.log('PLAY film ' + (scene ? 'on' : 'off')); }
      if (scene) { input.release(was); was = 0; await send({ seq: ++seq, moveX: 0, moveY: 0, yaw: view.yaw, pitch: view.pitch, weaponSlot: input.slot, buttons: 0 }); run++; await new Promise((r) => setTimeout(r, 1000 / 30)); if (run % 90 === 0) console.log('PLAY', (run / 30).toFixed(0) + 's', '|', ctx.snapshot.objective?.id ?? 'COMPLETE', '| film'); if (ctx.snapshot.objective) continue; }
      const s = ctx.snapshot, p = s.players[0], id = s.objective?.id;
      if (!id) { status = 'complete'; trace(); break; }
      if (id !== old || run % 150 === 0) trace();
      if (run / 30 >= stop) status = 'stopped';
      if (id !== old) still = 0;
      old = id;
      if (run % 30 === 0) { still = Math.hypot(...p.position.map((x, i) => x - last[i])) < 0.15 ? still + 1 : 0; last = [...p.position]; }
      if (retries > 5) { status = 'blocked'; break; }
      const f = bot(s, 0), busy = !!(f.buttons & 3), moving = Math.hypot(f.moveX, f.moveY) > 0.05;
      let yaw = f.yaw, pitch = busy ? f.pitch : p.vehicle !== null ? -0.14 : -0.05;
      // He looks at what he came for: the light, the stand, the box.
      if (!busy && !moving) { const at = s.objective.target ?? [p.position[0], 0, p.position[2] - 5]; yaw = Math.atan2(p.position[0] - at[0], p.position[2] - at[2]); pitch = 0.05; }
      input.scripted = { moveX: f.moveX, moveY: f.moveY, yaw: wrap(yaw - view.yaw) * (busy ? 0.45 : 0.14), pitch: (pitch - view.pitch) * 0.2 };
      input.release(was & ~f.buttons); input.press(f.buttons & ~was); was = f.buttons; input.select(f.weaponSlot);
      view.turn(...input.poll(1 / 30, view.zoom));
      await send({ ...f, seq: ++seq, moveX: input.moveX, moveY: input.moveY, weaponSlot: input.slot, buttons: input.take() });
      if (++run % batch === 0 || ctx.snapshot.objective?.id !== id) await raf();
      if (status === 'stopped') break;
    }
    input.release(was); input.scripted = { moveX: 0, moveY: 0, yaw: 0, pitch: 0 };
    for (let n = 0; n < 4 && status === 'complete'; n++) { await send({ seq: ++seq, moveX: 0, moveY: 0, yaw: view.yaw, pitch: view.pitch, weaponSlot: input.slot, buttons: 0 }); if (n % 2 === 0) await raf(); }
    // The mission's own ending, at the speed of the clock, until it has gone black.
    if (status === 'complete') { console.log('PLAY film on'); for (let n = 0; n < 30 * 26 && ctx.film?.active; n++) { await send({ seq: ++seq, moveX: 0, moveY: 0, yaw: view.yaw, pitch: view.pitch, weaponSlot: input.slot, buttons: 0 }); await new Promise((r) => setTimeout(r, 1000 / 30)); if (n % 90 === 0) console.log('PLAY ending', (n / 30).toFixed(0)); } }
    await new Promise((r) => setTimeout(r, 600));
    return { status, seconds: Math.round(run / 30), retries, downs, goal: ctx.snapshot.objective?.id };
  }, { seed: Number(seed), batch: Number(batch), stop: Number(stop) })]);
  clearInterval(stalled);
  if (end.status === 'stalled') {
    // Is the page dead, or only its frames? And where does it stand?
    const alive = await Promise.race([page.evaluate(() => ({ tick: window.__game.ctx.snapshot?.tick, hidden: document.hidden })), new Promise((r) => setTimeout(() => r('no answer'), 4000))]);
    note('stall: ' + JSON.stringify(alive));
    const paused = new Promise((r) => { cdp.once('Debugger.paused', (e) => r(e.callFrames.slice(0, 12).map((f) => `${f.functionName} ${f.url.split('/').slice(-2).join('/')}:${f.location.lineNumber}`))); setTimeout(() => r(['never paused']), 5000); });
    await cdp.send('Debugger.enable').catch(() => {}); await cdp.send('Debugger.pause').catch(() => {});
    note('stack: ' + (await paused).join(' < '));
    await cdp.send('Debugger.disable').catch(() => {});
  }
  note(JSON.stringify({ ...end, frames: count, wall: Math.round((Date.now() - t0) / 1000) }));
  if (end.status !== 'complete') process.exitCode = 1;
} finally {
  await cdp?.send('Page.stopScreencast').catch(() => {});
  if (ff) { ff.stdin.end(); await once(ff, 'close'); }
  note('errors ' + JSON.stringify(session.errors().slice(0, 5)).slice(0, 900));
  await session.close();
}
