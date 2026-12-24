// node tests/missions/water-look.mjs <mission id> <steps.json> <folder> [tier]
// Plays a mission in the real client through the lab's commands and photographs moments of it. Silent.
// Steps, in order: { to: [x,y,z], yaw, pitch, wait: seconds of play, use: seconds of holding use, eye: [x,y,z], look: [x,y,z], lens, shot: 'name', until: 'cue', skip: true, pause: true }
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const [mission, file, out, tier = 'high'] = process.argv.slice(2), steps = JSON.parse(readFileSync(file, 'utf8'));
mkdirSync(out, { recursive: true });
const { open } = await import('../../tools/bench/page.mjs');
const session = await open({ query: `lab&play&mission=${mission}&tier=${tier}&seed=1`, size: '1280x720' }), { page } = session;
const began = Date.now();
try {
  await page.waitForFunction(() => window.__game?.ctx.snapshot?.tick > 3 && window.__lab, null, { timeout: 90000 });
  await page.addStyleTag({ content: '[class^=lab], [class*=" lab-"] { display: none !important }' });
  await page.evaluate(() => {
    const g = window.__game, cues = (window.__cues = {});
    window.__lab.command({ do: 'god', on: true }); window.__lab.command({ do: 'ammo', on: true });
    g.modules.push({ name: 'cues', events(list) { for (const e of list) if (e.type === 'mission') cues[e.phase] = g.ctx.snapshot?.tick ?? 0; } });
    const update = g.view.update.bind(g.view);
    g.view.update = (...a) => { update(...a); const c = window.__eye; if (!c) return; const cam = g.ctx.camera; cam.position.set(...c.eye); cam.lookAt(...c.look); if (c.lens) { cam.fov = c.lens; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); };
  });
  for (const s of steps) {
    await page.evaluate(async (s) => {
      const g = window.__game, tick = () => g.ctx.snapshot.tick, raf = () => new Promise(requestAnimationFrame), end = performance.now() + 60000;
      if (s.skip) g.ctx.film?.stop(g.ctx);
      if (s.to) window.__lab.command({ do: 'teleport', player: 0, to: s.to });
      if (s.yaw !== undefined) g.view.yaw = s.yaw;
      if (s.pitch !== undefined) g.view.pitch = s.pitch;
      if (s.eye || s.free) window.__eye = s.eye ? { eye: s.eye, look: s.look, lens: s.lens } : null;
      if (s.pause !== undefined) g.pause(s.pause);
      if (s.use) { const t = tick(); while (tick() < t + s.use * 30 && performance.now() < end) { g.input.press(128); await raf(); } g.input.release(128); }
      if (s.until) while (window.__cues[s.until] === undefined && performance.now() < end) await raf();
      if (s.wait) { const t = tick(); while (tick() < t + s.wait * 30 && performance.now() < end) await raf(); }
      if (s.shot) { const t = performance.now(); while (performance.now() - t < 700) await raf(); }
    }, s);
    if (s.shot) {
      writeFileSync(`${out}/${s.shot}.jpg`, await page.screenshot({ type: 'jpeg', quality: 88 }));
      console.log(s.shot, await page.evaluate(() => { const { ctx } = window.__game, p = ctx.snapshot.players[0]; return [ctx.snapshot.objective?.id, (ctx.snapshot.tick / 30).toFixed(0) + 's', p.position.map((n) => n.toFixed(1)).join(), 'draws', ctx.renderer.info.render.drawCalls].join(' '); }));
    }
  }
} finally { console.log(Math.round((Date.now() - began) / 1000) + ' s', 'errors', JSON.stringify(session.errors().slice(0, 4)).slice(0, 700)); await session.close(); }
