// GPU_FIRST=1 node tools/characters/physical/army.mjs [--body 2|1] [--out folder] [--shots 9] [--query tier=high]
// The bodies in the army, in the real game and through the game's own camera behind the player: twelve men stand nine metres away, he shoots one after the other,
// at chest, leg, head and arm, first with the pistol and then with the shotgun. For each shot a strip of what became of that man, cut out of the picture, and one
// of the whole picture. Prints what a body was given to do, how many are busy and what they cost. One page, about two minutes, nothing is simulated by hand.
import { mkdirSync, writeFileSync } from 'node:fs';
import { arguments_, open } from '../../bench/page.mjs';
const args = arguments_(), out = args.out ?? 'refs/shots/physical', body = args.body ?? '2', shots = Number(args.shots ?? 9); mkdirSync(out, { recursive: true });
const session = await open({ query: `play&mission=yard-bodies&hour=14&gear=2&character=raghav&body=${body}&${args.query ?? 'tier=high'}`, size: '1280x720' });
const alarm = setTimeout(() => { console.error('Took longer than four minutes, stopped.'); process.kill(process.pid, 'SIGTERM'); }, 240_000);
try {
  const { page } = session; page.on('console', (m) => { if (m.text().startsWith('BODY') || /body of/.test(m.text())) console.log(m.text()); });
  await page.waitForFunction(() => window.__game?.ctx.snapshot?.soldiers?.count > 7, null, { timeout: 150_000 });
  const strips = await page.evaluate(async ({ shots }) => {
    const g = window.__game, { ctx, input } = g, { Button: B } = await import('/src/shared/types.ts'), say = (...t) => console.log('BODY', ...t), army = g.modules.find((m) => m.name === 'characters').army, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    input.scripted = { moveX: 0, moveY: 0, yaw: 0, pitch: 0 }; const real = performance.now.bind(performance);
    for (let calm = 0, last = real(), until = last + 25000; calm < 12 && last < until;) { await new Promise(requestAnimationFrame); const t = real(); calm = t - last < 90 ? calm + 1 : 0; last = t; }
    let cost = 0, worst = 0, runs = 0, busy = 0, told = []; const b = army.bodies; say('bodies', !!b);
    if (b) { const was = b.update.bind(b); b.update = (...a) => { const t = real(); was(...a); const d = real() - t, n = b.bodies.filter((s) => s.man).length; if (n) { cost += d; runs++; worst = Math.max(worst, d); busy = Math.max(busy, n); } }; }
    { const was = army.events.bind(army); army.events = (e, c) => { for (const x of e) if (x.type === 'body' && !x.player || x.type === 'soldierDeath') told.push(`${x.type === 'body' ? x.what : 'dead'} ${x.who ?? x.soldier} ${x.cause ?? ''} ${x.part ?? ''} ${Math.hypot((x.push ?? x.impulse)[0], (x.push ?? x.impulse)[2]).toFixed(1)}/${x.ticks ?? ''}`); was(e, c); }; }
    let fake = real(); performance.now = () => fake; const canvas = ctx.renderer.domElement, draw = ctx.draw; let grab = null; ctx.draw = () => { draw(); grab?.(); }; const frame = async () => { fake += 1000 / 60; await new Promise(requestAnimationFrame); };
    const W = 170, H = 210, strips = {}, used = new Set(), v = ctx.camera.position.clone(), PARTS = ['torso', 'leg', 'torso', 'head', 'arm', 'torso', 'leg', 'torso', 'torso', 'torso'];
    const clip = (v, a, b) => Math.max(a, Math.min(b, v)), aim = (m, part) => { const h = m.position, c = ctx.camera.position, y = part === 'leg' ? 0.45 : part === 'head' ? 1.62 : 1.2, side = part === 'arm' ? 0.24 : 0, dx = h[0] + Math.cos(m.yaw) * side - c.x, dz = h[2] - Math.sin(m.yaw) * side - c.z, dy = h[1] + y - c.y; const e = ctx.camera.matrixWorld.elements, yaw = Math.atan2(e[8], e[10]), pitch = -Math.asin(clip(e[9], -1, 1)); input.scripted.yaw = clip(wrap(Math.atan2(-dx, -dz) - yaw), -0.3, 0.3) * 0.35; input.scripted.pitch = clip(Math.atan2(dy, Math.hypot(dx, dz)) - pitch, -0.2, 0.2) * 0.35; };
    for (let n = 0; n < shots; n++) {
      const part = PARTS[n % PARTS.length], gun = n < Math.ceil(shots * 0.6) ? 0 : 1; input.select(gun); input.press(B.aim); let m = null;
      const free = army.men.filter((x) => x?.alive && x.seen === army.frame && !x.physics && x.distance > 3 && x.distance < 22); m = free.find((x) => !used.has(x.id)) ?? free[0] ?? null; if (m) used.add(m.id); for (let i = 0; i < 70 && m; i++) { aim(m, part); await frame(); }
      if (!m) { say('nobody near'); continue; } told = []; const COLS = 16, every = 7, s = new OffscreenCanvas(W * COLS, H), x = s.getContext('2d'), whole = new OffscreenCanvas(240 * 8, 135 * 2), wx = whole.getContext('2d'); let k = 0, f = 0; const d0 = m.distance;
      grab = () => { if (f++ % every || k >= COLS) return; v.set(m.chest[0], m.position[1] + 0.85, m.chest[2]); const d = Math.max(1, v.distanceTo(ctx.camera.position)); v.project(ctx.camera); const w = canvas.width, h = canvas.height, tall = h * 2.5 / (2 * d * Math.tan(ctx.camera.fov * Math.PI / 360)), wide = tall * W / H, X = (v.x + 1) / 2 * w, Y = (1 - v.y) / 2 * h; if (v.z < 1) x.drawImage(canvas, X - wide / 2, Y - tall / 2, wide, tall, k * W, 0, W, H); wx.drawImage(canvas, (k % 8) * 240, Math.floor(k / 8) * 135, 240, 135); k++; };
      await frame(); input.press(B.fire); for (let i = 0; i < 3; i++) { aim(m, part); await frame(); } input.release(B.fire); if (n % 2) input.release(B.aim); for (let i = 0; i < COLS * every - 4; i++) { if (m.alive || i < 40) aim(m, 'torso'); await frame(); } grab = null;
      for (const [name, c] of [[`${n}-${part}-${gun ? 'shotgun' : 'pistol'}`, s], [`whole-${n}`, whole]]) { const u = new Uint8Array(await (await c.convertToBlob({ type: 'image/jpeg', quality: 0.88 })).arrayBuffer()); let t = ''; for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode(...u.subarray(i, i + 32768)); strips[name] = btoa(t); }
      say(n, part, gun ? 'shotgun' : 'pistol', `man ${m.id} at ${d0.toFixed(1)} m`, m.alive ? 'lives' : 'dead', 'busy', b?.bodies.filter((q) => q.man).length ?? '-', 'health', ctx.local.state.health, '|', told.slice(0, 7).join(', '));
    }
    say('one update', (cost / Math.max(1, runs)).toFixed(2), 'ms, worst', worst.toFixed(1), 'most busy', busy, 'lost', b?.lost ?? '-'); return strips;
  }, { shots });
  for (const [name, data] of Object.entries(strips)) writeFileSync(`${out}/army-${name}-${body}.jpg`, Buffer.from(data, 'base64'));
  console.log('errors', JSON.stringify(session.errors().slice(0, 6)));
} finally { clearTimeout(alarm); await session.close(); }
process.exit(0);
