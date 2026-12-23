// Records a whole playthrough in the real client, silently. The simulation waits for every frame, so a busy GPU changes nothing.
// node tests/missions/m1/record.mjs --who good --seed 1 [--from truck] [--limit 600] [--size 1280x720] [--every 3]
import { appendFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const args = Object.fromEntries(process.argv.slice(2).join('\u0000').split('--').filter(Boolean).map((a) => { const [k, ...v] = a.split('\u0000').filter(Boolean); return [k, v.join(' ') || true]; }));
const who = args.who ?? 'good', seed = Number(args.seed ?? 1), every = Number(args.every ?? 3), tag = args.tag ?? `${who}-${seed}`;
const out = `${process.cwd()}/refs/review/m1`, dir = `/tmp/m1-frames-${tag}`;
mkdirSync(out, { recursive: true }); rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
const { open } = await import('../../../tools/bench/page.mjs');
console.log('waiting for a turn');
const session = await open({ ready: 75_000, query: `play&mission=01-quiet-hours&tier=${args.tier ?? 'high'}&seed=${seed}`, size: args.size ?? '1280x720' });
let frames = 0, result, clock = 0; const times = [];
try {
  const { page } = session;
  // Somebody else's half-finished change: give the turn back at once. film.sh tries again with a fresh copy.
  if (!(await page.evaluate(() => !!window.__game?.ready))) throw Error('did not load: ' + session.errors()[0]?.slice(0, 160));
  await page.waitForFunction(() => window.__game?.ctx?.snapshot, null, { timeout: 60_000 });
  await page.evaluate(() => window.__game.pause(true));
  await page.waitForFunction(() => window.__game.modules.find((m) => m.name === 'buildings')?.settled, null, { timeout: 120_000 }).catch(() => console.log('buildings never settled'));
  console.log('loaded', session.errors().slice(0, 4));
  writeFileSync(`${out}/${tag}.log`, '');
  await page.exposeFunction('mark', (text) => { const line = `${String(frames).padStart(5)} ${text}`; appendFileSync(`${out}/${tag}.log`, line + '\n'); console.log(line); });
  await page.exposeFunction('tell', (t) => { clock = t; });
  const cdp = await page.context().newCDPSession(page);
  cdp.on('Page.screencastFrame', ({ sessionId, data }) => { cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {}); times.push(clock); writeFileSync(`${dir}/${String(frames++).padStart(6, '0')}.jpg`, Buffer.from(data, 'base64')); });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 85, everyNthFrame: 1 });
  result = await page.evaluate(async ({ who, every, limit, film, speed }) => {
    const { ctx, input, view, predictor, modules } = window.__game, { brain, people } = await import('/tests/missions/m1/brain.ts');
    const M = ctx.level.mission, think = brain(M, ctx.level.world, people(M)[who], who), wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x)), raf = () => new Promise(requestAnimationFrame);
    const pipe = new MessageChannel(), pump = () => new Promise((r) => { pipe.port1.onmessage = r; pipe.port2.postMessage(0); });
    modules.push({ name: 'recorder', events(events) { for (const e of events) if (e.type === 'line') window.mark(`${(ctx.snapshot.tick / 30).toFixed(1)}  ${e.speaker}: ${e.id}`); else if (e.type === 'playerDowned') window.mark(`${(ctx.snapshot.tick / 30).toFixed(1)}  DOWN`); else if (e.type === 'mission') window.mark(`${(ctx.snapshot.tick / 30).toFixed(1)}  * ${e.phase}`); } });
    const hands = (input.scripted = { moveX: 0, moveY: 0, yaw: 0, pitch: 0 }); let seq = ctx.snapshot.players[0].ackSeq, t = 0, after = 0; const begun = performance.now();
    for (; t < limit * 30 && after < 60; t++) {
      // The scene with its own camera runs on the clock on the wall. During it nobody has their hands on the keys.
      const scene = film && t < 13.5 * 30, due = begun + (Math.min(t, 480) + Math.max(0, t - 480) / speed) * 1000 / 30, early = due - performance.now(); if (early > 4) await new Promise((r) => setTimeout(r, early));
      const s = ctx.snapshot, f = s.objective && !scene ? think(s, 0, t) : { moveX: 0, moveY: 0, yaw: view.yaw, pitch: 0, buttons: 0, weaponSlot: 0 }; if (!s.objective) after++;
      // A wrist, not a turret.
      const busy = f.buttons & 3; input.clear(); input.select(f.weaponSlot); input.press(f.buttons);
      Object.assign(hands, { moveX: f.moveX, moveY: f.moveY, yaw: wrap(f.yaw - view.yaw) * (busy ? 0.5 : 0.14), pitch: ((busy ? f.pitch : f.pitch - 0.05) - view.pitch) * (busy ? 0.4 : 0.12) });
      view.turn(...input.poll(1 / 30, view.zoom));
      const frame = { ...f, seq: ++seq, moveX: input.moveX, moveY: input.moveY, yaw: busy ? f.yaw : view.yaw, pitch: busy ? f.pitch : view.pitch, buttons: input.take(), weaponSlot: input.slot };
      // Walk where the path goes even while the camera is still turning.
      if (!busy && s.players[0].vehicle === null) { const e = f.yaw - view.yaw, x = f.moveX, y = f.moveY; frame.moveX = x * Math.cos(e) - y * Math.sin(e); frame.moveY = y * Math.cos(e) + x * Math.sin(e); }
      predictor.step(frame); ctx.transport.send(frame);
      const end = performance.now() + 60_000; do await pump(); while (s === ctx.snapshot && performance.now() < end);
      if (s === ctx.snapshot) throw Error('the simulation stopped');
      if (t % 3 === 0) window.tell(t / 30);
      if (t % (t < 480 ? 1 : every) === 0) await raf();
      if (t % 450 === 0) { const p = ctx.snapshot.players[0]; window.mark(`${(t / 30).toFixed(0)}  . ${ctx.snapshot.objective?.id} at ${p.position.map(Math.round)} hp ${Math.round(p.health)} real ${((performance.now() - begun) / 1000).toFixed(0)}s`); }
    }
    return { end: ctx.snapshot.objective?.id ?? 'complete', seconds: Math.round(t / 30), real: Math.round((performance.now() - begun) / 1000) };
  }, { who, every, limit: Number(args.limit ?? 900), film: !!args.film, speed: Number(args.speed ?? 2.5) });
  await cdp.send('Page.stopScreencast'); console.log('RESULT', JSON.stringify(result), 'frames', frames);
} finally { console.log('ERRORS', session.errors().slice(0, 8)); await session.close(); }
if (frames > 20) {
  // Every picture knows its moment of the game, so the film runs at the speed of play.
  const list = times.map((at, i) => `file '${dir}/${String(i).padStart(6, '0')}.jpg'\nduration ${Math.max(0.001, (times[i + 1] ?? at + 0.1) - at).toFixed(4)}`).join('\n'); writeFileSync(`${dir}/list.txt`, list);
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', `${dir}/list.txt`, '-an', '-r', '20', '-c:v', 'libx264', '-threads', '3', '-preset', 'veryfast', '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `${out}/${tag}.mp4`]);
  console.log('SAVED', `${out}/${tag}.mp4`);
}
