// Run it inside the frozen copy of gladiator-copy.sh, where seed 777 begins at the tower.
// node tests/missions/gladiator-moment-film.mjs <out folder> [climbs|stands] [seconds]
// The tower and the mast in the real client: starts the act, plays it with real input on the simulation clock and saves a
// picture every second and a silent film. No page error may happen.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, writeFileSync } from 'node:fs';
const [out = 'refs/shots/gladiator/moment', habit = 'climbs', length = '70'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const { open } = await import('../../tools/bench/page.mjs');
const session = await open({ query: 'play&mission=04-new-year&tier=high&seed=777', size: '1280x720' }), { page } = session;
let ff, cdp, frames = 0;
try {
  for (let n = 0; n < 3 && !(await page.evaluate(() => !!window.__game?.ready)); n++) { await page.reload(); await page.waitForFunction(() => window.__game?.ready, null, { timeout: 60000 }).catch(() => {}); }
  await page.waitForFunction(() => window.__game?.ctx.snapshot?.tick > 10, null, { timeout: 60000 });
  await page.evaluate(() => window.__game.pause(true));
  cdp = await page.context().newCDPSession(page);
  ff = spawn('ffmpeg', ['-nostdin', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '15', '-vcodec', 'mjpeg', '-i', 'pipe:0', '-an', '-c:v', 'libx264', '-crf', '21', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out + '/moment.mp4'], { stdio: ['pipe', 'ignore', 'inherit'] });
  cdp.on('Page.screencastFrame', async ({ data, sessionId }) => { const jpg = Buffer.from(data, 'base64'); if (++frames % 15 === 1) writeFileSync(`${out}/${String(frames).padStart(5, '0')}.jpg`, jpg); if (!ff.stdin.writableEnded) ff.stdin.write(jpg); await cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {}); });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: 1280, maxHeight: 720, everyNthFrame: 1 });
  const end = await page.evaluate(async ({ habit, length }) => {
    const { ctx, view, predictor, input, modules } = window.__game, { LADDER, TOWER } = await import('/content/missions/04-new-year/moment.ts'), { bowl, local } = await import('/content/missions/04-new-year/places.ts');
    const raf = () => new Promise(requestAnimationFrame), wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x));
    let next; const answer = predictor.answer.bind(predictor); predictor.answer = (p) => { answer(p); next?.(); };
    // Who is close to the player at the look back, and who draws them.
    let asked = 0;
    const census = () => {
      if (!ctx.snapshot || asked > 3) return; const me = ctx.snapshot.players[0].position, near = (v) => { let n = 0; const what = {}; for (let i = 0; i < v.count; i++) if (Math.hypot(v.x[i] - me[0], v.z[i] - me[2]) < 6 && Math.abs(v.y[i] - me[1]) < 3) { n++; const k = 'unit' + v.unit[i] + '/anim' + v.anim[i] + '/' + (v.id[i] > 0 ? Math.floor(v.id[i] / 100) : 0); what[k] = (what[k] ?? 0) + 1; } return n + ' ' + JSON.stringify(what).slice(0, 260); };
      const meshes = {}; ctx.scene.updateMatrixWorld(); ctx.scene.traverse((o) => { if (o.isInstancedMesh && o.count && o.visible) { const m = o.instanceMatrix?.array; if (!m) return; let n = 0; for (let i = 0; i < o.count; i++) if (Math.hypot(m[i * 16 + 12] - me[0], m[i * 16 + 14] - me[2]) < 6) n++; if (n) meshes[(o.parent?.name || o.parent?.parent?.name || '') + '>' + (o.name || o.type)] = n; } });
      asked++; log.push('CENSUS at ' + local(me).map((n) => n.toFixed(0)).join('/') + ' sim ' + near(ctx.snapshot.soldiers) + ' people ' + (ctx.snapshot.people ?? []).filter((h) => Math.hypot(h.position[0] - me[0], h.position[2] - me[2]) < 6).length + ' stand ' + JSON.stringify(window.__standNear?.(me) ?? 'n/a') + ' meshes ' + JSON.stringify(meshes).slice(0, 500));
    };
    const log = []; let begun = 0; modules.push({ name: 'log', events(list) { for (const e of list) if (e.type === 'mission') { log.push(ctx.snapshot.tick + ' ' + e.phase); if (e.phase === 'moment/lookback') for (const ms of [600, 2500, 5000]) setTimeout(census, ms); } } });
    const send = async (f) => { const done = new Promise((r) => { next = r; }); predictor.step(f); ctx.transport.send(f); await done; next = null; };
    let seq = ctx.snapshot.players[0].ackSeq;
    for (let k = 0; k < length * 30; k++) {
      const p = ctx.snapshot.players[0], pos = p.position, y = local(pos)[1];
      const near = Math.hypot(pos[0] - LADDER[0], pos[2] - LADDER[2]) < 1.3 || p.stunt?.kind === 'climb', to = near ? bowl(TOWER.x - 3, TOWER.z) : LADDER;
      const go = habit === 'climbs' && ctx.snapshot.objective?.id === 'The tower' && y < 13 && !(begun ||= y > 13 ? k : 0);
      const yaw = Math.atan2(pos[0] - to[0], pos[2] - to[2]);
      input.scripted = { moveX: 0, moveY: go ? 1 : 0, yaw: go ? wrap(yaw - view.yaw) * 0.3 : 0, pitch: 0 };
      view.turn(...input.poll(1 / 30, view.zoom));
      await send({ seq: ++seq, moveX: input.moveX, moveY: input.moveY, yaw: view.yaw, pitch: view.pitch, weaponSlot: input.slot, buttons: input.take() });
      if (k % 2 === 0) await raf();
      if (/^(fall|sla|slid)/.test('') || (k % 20 === 0 && ctx.level.world.course?.state.starts[1])) {
        const m = ctx.scene.getObjectByName('Lamp mast'), v = m && m.position.clone().setFromMatrixPosition(m.matrixWorld), c = ctx.level.world.course, h = v && v.clone().set(0, 22, 0).applyMatrix4(m.matrixWorld), q = h && h.clone().project(ctx.camera);
        log.push(['mast', k, 'age', c.age(1, ctx.snapshot.tick).toFixed(1), 'visible', m?.visible, m?.children.length, 'foot', v && local(v.toArray()).map((n) => n.toFixed(0)).join('/'), 'head', h && local(h.toArray()).map((n) => n.toFixed(0)).join('/'), 'screen', q && [q.x.toFixed(2), q.y.toFixed(2), q.z.toFixed(3)].join('/')].join(' '));
      }
    }
    return { act: ctx.snapshot.objective?.id, log };
  }, { habit, length: Number(length) });
  console.log(end.act, end.log.filter((l) => /CENSUS/.test(l) || !/crowd|marshal/.test(l)).join('; '));
} finally {
  await cdp?.send('Page.stopScreencast').catch(() => {});
  if (ff) { ff.stdin.end(); await once(ff, 'close'); }
  console.log('frames', frames, 'errors', JSON.stringify(session.errors().slice(0, 4)).slice(0, 900));
  await session.close();
}
