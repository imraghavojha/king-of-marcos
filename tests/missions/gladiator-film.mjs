// node tests/missions/gladiator-film.mjs <habit> [seed] [batch] [tag] [stop after seconds]
// Plays a whole mission in the full client at high tier with the regular bot and records the page, silently. Every
// simulation tick gets one real input frame. `batch` ticks pass between drawn frames, so the film runs faster than play.
// Each objective change writes a still, and a log line maps film frames to game time, place and camera.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
const [habit = 'fighter', seed = '1', batch = '3', tag = '', stop = '1200'] = process.argv.slice(2);
const mission = '04-new-year', dir = 'tests/missions/b-footage', base = dir + '/gladiator-' + habit + tag;
mkdirSync(base + '-stills', { recursive: true });
const { open } = await import('../../tools/bench/page.mjs');
const session = await open({ query: `play&mission=${mission}&tier=high&seed=${seed}`, size: '1280x720' }), { page } = session, t0 = Date.now();
let ff, cdp, count = 0, moved = Date.now(), dog;
writeFileSync(base + '.log', '');
// A page that has stopped answering would keep everybody else away from the GPU. Two minutes without a picture end the turn.
// Stops whatever is running, in the page or in one of its workers, and writes down where it was.
const inspectors = [];
const inspect = async (name, session) => { const at = { name, session, stack: null, scripts: new Map() }; session.on('Debugger.scriptParsed', (q) => at.scripts.set(q.scriptId, q.url)); session.on('Debugger.paused', ({ callFrames }) => { at.stack = callFrames.slice(0, 14).map((f) => `${f.functionName || '-'} ${(at.scripts.get(f.location.scriptId) ?? '').replace(/^.*?:\d+\//, '').replace(/\?.*/, '')}:${f.location.lineNumber + 1}`); session.send('Debugger.resume').catch(() => {}); }); await session.send('Debugger.enable'); inspectors.push(at); };
const where = async () => {
  const alive = await Promise.race([page.evaluate(() => 'answers'), new Promise((r) => setTimeout(r, 4000, 'does not answer'))]).catch((e) => String(e));
  note('page ' + alive + ', snapshot ' + (alive === 'answers' ? await Promise.race([page.evaluate(() => { const g = window.__game, s = g.ctx.snapshot; return JSON.stringify({ tick: s.tick, ack: s.players[0].ackSeq, players: s.players }); }), new Promise((r) => setTimeout(r, 3000, '?'))]).catch(String) : '-'));
  for (const i of inspectors) i.session.send('Debugger.pause').catch(() => {});
  await new Promise((r) => setTimeout(r, 4000));
  for (const i of inspectors) note('at ' + i.name + '\n  ' + (i.stack ?? ['idle']).join('\n  '));
};
const watch = () => { dog = setInterval(async () => { if (Date.now() - moved < Number(process.env.STALL ?? 120) * 1000) return; clearInterval(dog); note('STALLED after ' + count + ' frames'); await where(); process.exitCode = 1; ff?.stdin.end(); const quit = () => process.kill(process.pid, 'SIGTERM'); setTimeout(quit, 8000); session.close().then(quit, quit); }, 5000); };
const note = (s) => { console.log(s); appendFileSync(base + '.log', s + '\n'); };
try {
  // Somebody else's server can rebuild the shared libraries while this page loads. Loading it again is enough.
  for (let n = 0; n < 3 && !(await page.evaluate(() => !!window.__game?.ready)); n++) {
    await page.reload();
    await page.waitForFunction(() => window.__game?.ready, null, { timeout: 60000 }).catch(() => {});
  }
  if (!(await page.evaluate(() => !!window.__game?.ready))) throw Error('client did not start ' + JSON.stringify(session.errors().slice(0, 3)));
  await page.evaluate(() => window.__game.pause(true));
  await page.waitForFunction(() => window.__game.modules.find((m) => m.name === 'buildings')?.settled ?? true, null, { timeout: 60000 }).catch(() => note('buildings not settled'));
  let still = '';
  page.on('pageerror', (e) => note('PAGE ERROR ' + (e.stack ?? e).slice(0, 700)));
  page.on('console', (m) => { const t = m.text(); if (t.startsWith('PLAY ')) { appendFileSync(base + '.log', count + ' ' + t + '\n'); still = t.split('|')[1]?.trim() ?? ''; } });
  cdp = await page.context().newCDPSession(page);
  // SLOW=4 makes this machine four times slower for the page, to see what a small one sees.
  if (process.env.SLOW) await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.SLOW) });
  if (process.env.STALL) { await inspect('page', await page.context().newCDPSession(page)); page.on('close', () => {}); }
  ff = spawn('ffmpeg', ['-nostdin', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(Math.round(30 / Number(batch))), '-vcodec', 'mjpeg', '-i', 'pipe:0', '-an', '-c:v', 'libx264', '-crf', '21', '-preset', 'veryfast', '-threads', '2', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', base + '.mp4'], { stdio: ['pipe', 'ignore', 'inherit'] });
  cdp.on('Page.screencastFrame', async ({ data, sessionId }) => {
    count++; moved = Date.now();
    const jpg = Buffer.from(data, 'base64');
    if (count % 40 === 1) writeFileSync(base + '-stills/' + String(count).padStart(5, '0') + '.jpg', jpg);
    if (!ff.stdin.writableEnded && !ff.stdin.write(jpg)) await once(ff.stdin, 'drain');
    await cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 86, maxWidth: 1280, maxHeight: 720, everyNthFrame: 1 });
  moved = Date.now(); watch();
  const end = await page.evaluate(async ({ habit, seed, batch, stop }) => {
    const { ctx, view, predictor, input, modules } = window.__game;
    const { gladiator } = await import('/tests/missions/gladiator-pilot.ts');
    const { mission: m, world } = ctx.level, bot = gladiator(habit, seed, world);
    const raf = () => new Promise(requestAnimationFrame), wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x));
    console.log('PLAY modules', ctx.tier, modules.map((q) => q.name).join());
    if (modules.length < 10) throw Error('incomplete client');
    await raf(); await raf();
    let seq = ctx.snapshot.players[0].ackSeq, run = 0, old = '', was = 0, still = 0, last = [0, 0, 0], retries = 0, downs = 0, next;
    const answer = predictor.answer.bind(predictor);
    predictor.answer = (p) => { answer(p); next?.(); };
    modules.push({ name: 'film', events(events) { for (const e of events) { if (e.type === 'mission' && e.phase === 'restore') { retries++; console.log('PLAY restore'); } if (e.type === 'playerDowned') { downs++; console.log('PLAY down'); } } } });
    const trace = () => { const p = ctx.snapshot.players[0]; console.log('PLAY', (run / 30).toFixed(0) + 's', '|', ctx.snapshot.objective?.id ?? 'COMPLETE', '|', 'hp', p.health, p.position.map((n) => n.toFixed(1)).join(), 'cam', view.position.map((n) => n.toFixed(1)).join(), view.yaw.toFixed(2), view.pitch.toFixed(2)); };
    // A lost answer must not end the film: in play the next input goes out anyway. It is written down, because it is a fault.
    let lost = 0;
    const send = async (frame) => {
      const done = new Promise((r) => { next = r; }); predictor.step(frame); ctx.transport.send(frame);
      const came = await Promise.race([done.then(() => true), new Promise((r) => setTimeout(r, 10000, false))]); next = null;
      if (!came) { const s = ctx.snapshot; console.log('PLAY LOST answer', ++lost, 'to', frame.seq, 'tick', s.tick, 'ack', s.players[0].ackSeq, s.players[0].stance, 'act', s.objective?.id); if (lost > 5) throw Error('the simulation has stopped'); }
    };
    let status = 'timeout';
    while (run < 30 * 1100) {
      const s = ctx.snapshot, p = s.players[0], id = s.objective?.id;
      if (!id) { status = 'complete'; trace(); break; }
      if (id !== old || run % 150 === 0) trace();
      if (run / 30 >= stop) status = 'stopped';
      if (id !== old) still = 0;
      old = id;
      if (run % 30 === 0) { still = Math.hypot(...p.position.map((x, i) => x - last[i])) < 0.15 ? still + 1 : 0; last = [...p.position]; }
      if (retries > 5) { status = 'blocked'; break; }
      const f = bot(s, 0), busy = !!(f.buttons & 3), moving = Math.hypot(f.moveX, f.moveY) > 0.05;
      let yaw = f.yaw, pitch = busy || bot.note.goal === 'king' ? f.pitch : -0.05;
      // He looks at what he came for: the light, the stand, the box.
      if (!busy && !moving && bot.note.goal !== 'king') { const at = s.objective.target ?? m.areas.throne.center; yaw = Math.atan2(p.position[0] - at[0], p.position[2] - at[2]); pitch = 0.05; }
      // Up on the tower he keeps his hands off the mouse, like somebody who has just seen it move. Then the game may turn his head.
      if (id === 'The tower' && !moving && !(f.buttons & 3)) { yaw = view.yaw; pitch = view.pitch; }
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
  }, { habit, seed: Number(seed), batch: Number(batch), stop: Number(stop) });
  note(JSON.stringify({ ...end, frames: count, wall: Math.round((Date.now() - t0) / 1000) }));
  if (end.status !== 'complete') process.exitCode = 1;
} finally {
  clearInterval(dog);
  await cdp?.send('Page.stopScreencast').catch(() => {});
  if (ff) { ff.stdin.end(); await once(ff, 'close'); }
  note('errors ' + JSON.stringify(session.errors().slice(0, 5)).slice(0, 900));
  await session.close();
}
