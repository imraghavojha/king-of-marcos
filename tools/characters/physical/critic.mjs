// GPU_FIRST=1 node tools/characters/physical/critic.mjs [--body 2|1] [--gait 2|1] [--name ours] [--out folder] [--query tier=medium]
// One uninterrupted film through the game's own camera behind him, 30 pictures a second, no sound, along the way of ?mission=yard-street: pushed standing, walking and running,
// shoulder against a wall, over a low wall, down stairs, a grenade of his own, into people, and what they give him for it. Writes <name>.mp4 and <name>.json (when each part begins).
// Real: walls, men, grenade, blows. Told by hand, because there nobody pushes him: the pushes, and that he is on the floor after the ones at the low wall and on the stairs. On the
// stairs he is also led down, which the simulation does not do yet with somebody it has on the floor.
import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { arguments_, open } from '../../bench/page.mjs';
const args = arguments_(), out = args.out ?? 'refs/shots/physical', name = args.name ?? 'critic-ours', raw = `/tmp/physical-${process.pid}.h264`; mkdirSync(out, { recursive: true });
const session = await open({ query: `play&mission=yard-street&hour=15&gear=2&character=raghav&body=${args.body ?? 2}&gait=${args.gait ?? 2}&${args.query ?? 'tier=medium'}`, size: args.size ?? '1280x720' });
const alarm = setTimeout(() => { console.error('Took longer than five minutes, stopped.'); process.kill(process.pid, 'SIGTERM'); }, 300_000);
try {
  const { page } = session; let pieces = Promise.resolve(); page.on('console', (m) => { if (m.text().startsWith('FILM') || /body of/.test(m.text())) console.log(m.text()); }); await page.exposeFunction('__piece', (b) => (pieces = pieces.then(() => appendFileSync(raw, Buffer.from(b, 'base64')))));
  if (!(await page.evaluate(() => !!window.__game))) throw new Error(`The game did not start:\n${session.errors().slice(0, 8).join('\n').slice(0, 2500)}`);
  await page.waitForFunction(() => window.__game?.ctx.scene.getObjectByName('player:0') && window.__game.ctx.snapshot?.soldiers?.count > 2, null, { timeout: 150_000 }).catch(async () => {
    // Without this one only learns that it took too long, not why.
    const state = await Promise.race([page.evaluate(() => { const g = window.__game, c = g?.ctx; return { game: !!g, ready: g?.ready, soldiers: c?.snapshot?.soldiers?.count, player: !!c?.scene?.getObjectByName('player:0'), hidden: document.hidden, text: document.body.innerText.slice(0, 200) }; }), new Promise((r) => setTimeout(r, 8000, 'the page does not answer'))]).catch(String);
    throw new Error(`Not ready: ${JSON.stringify(state)}\n${session.errors().slice(0, 8).join('\n').slice(0, 2500)}`);
  });
  const marks = await page.evaluate(async () => {
    const g = window.__game, { ctx, input } = g, { Button: B } = await import('/src/shared/types.ts'), who = () => ctx.local?.state.id !== undefined && api.get(ctx.local.state.id), api = (await import('/src/client/characters/players/api.ts')).bodies, say = (...t) => console.log('FILM', ...t), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    input.scripted = { moveX: 0, moveY: 0, yaw: 0, pitch: 0 }; const real = performance.now.bind(performance); for (let calm = 0, last = real(), until = last + 30000; calm < 14 && last < until;) { await new Promise(requestAnimationFrame); const t = real(); calm = t - last < 90 ? calm + 1 : 0; last = t; }
    for (let i = 0; i < 300 && !who()?.flesh?.body; i++) await new Promise(requestAnimationFrame); say('body', !!who()?.flesh?.body, 'gait', location.search.includes('gait=2'));
    let fake = real(), frames = 0, failed = null; performance.now = () => fake; const canvas = ctx.renderer.domElement, draw = ctx.draw, parts = [], marks = [];
    const film = new VideoEncoder({ error: (e) => { failed = e; }, output: (c) => { const u = new Uint8Array(c.byteLength); c.copyTo(u); let s = ''; for (let k = 0; k < u.length; k += 32768) s += String.fromCharCode(...u.subarray(k, k + 32768)); parts.push(window.__piece(btoa(s))); } });
    let found = null; for (const codec of ['avc1.64002a', 'avc1.4d002a', 'avc1.42002a']) for (const hardwareAcceleration of ['no-preference', 'prefer-software']) { const w = { codec, width: canvas.width, height: canvas.height, bitrate: 14e6, framerate: 30, avc: { format: 'annexb' }, hardwareAcceleration }; if (!found && (await VideoEncoder.isConfigSupported(w)).supported) found = w; } film.configure(found);
    let turn = 0, rolls = false; ctx.draw = () => { if (rolls && turn++ % 2) return; draw(); if (!rolls || failed) return; const f = new VideoFrame(canvas, { timestamp: Math.round(frames * 1e6 / 30) }); film.encode(f, { keyFrame: frames % 30 === 0 }); f.close(); frames++; };
    // ---- the game
    let force = null; const men = g.modules.find((m) => m.name === 'characters'), was = men.update.bind(men); men.update = (dt, c) => { const p = c.local?.state; if (!p || !force) return was(dt, c); const kept = { floored: p.floored, stance: p.stance }; force.left -= dt * 30; if (force.left > 0) Object.assign(p, { floored: Math.ceil(force.left), stance: 'dive' }); else force = null; was(dt, c); if (kept.floored === undefined) delete p.floored; else p.floored = kept.floored; p.stance = kept.stance; };
    const told = men.events.bind(men); men.events = (e, c) => { for (const x of e) if (x.type === 'body' && x.player || x.type === 'playerHurt' || x.type === 'explosion') say('event', (frames / 30).toFixed(1), JSON.stringify(x).slice(0, 200)); told(e, c); };
    const tick = async (n) => { for (let i = 0; i < n; i++) { fake += 1000 / 60; await new Promise(requestAnimationFrame); while (film.encodeQueueSize > 12) await new Promise((r) => setTimeout(r, 4)); } };
    const tell = (push, more = {}) => { const y = ctx.local.yaw, c = Math.cos(y), s = Math.sin(y), l = Math.hypot(push[0], push[2]), e = { type: 'body', who: ctx.local.state.id, player: true, what: 'shove', part: 'torso', cause: 'hands', push: [push[0] * c + push[2] * s, push[1] ?? 0, push[2] * c - push[0] * s], ticks: 0, metres: l * 0.035, ...more }; told([e], ctx); };
    const falls = (push, ticks) => { force = { left: ticks }; tell(push, { what: 'fall', ticks, metres: Math.hypot(...push) * 0.15 }); };
    const start = [1452, -231], place = () => [ctx.local.position[0] - start[0], ctx.local.position[2] - start[1]], keys = new Set(), hold = (b, on) => { if (on === keys.has(b)) return; if (on) { keys.add(b); input.press(b); } else { keys.delete(b); input.release(b); } }, look = (way, rate) => { input.scripted.yaw = Math.max(-rate, Math.min(rate, wrap(way - ctx.local.yaw) * 0.14)); };
    /** Goes to a place, looking there. `pace`: walk, jog, sprint. Ends when he is there, or after so many seconds. */
    const go = async (x, z, pace = 'jog', near = 0.4, most = 9, each) => { hold(B.walk, pace === 'walk'); hold(B.sprint, pace === 'sprint'); input.scripted.moveY = 1; for (let i = 0; i < most * 60; i++) { const [X, Z] = place(), dx = x - X, dz = z - Z; if (Math.hypot(dx, dz) < near) break; if (Math.hypot(dx, dz) > 0.6) look(Math.atan2(-dx, -dz), 0.07); if (each?.(Z, i) === true) break; await tick(1); } };
    const stop = async (seconds) => { hold(B.walk, false); hold(B.sprint, false); input.scripted.moveY = input.scripted.moveX = 0; await tick(Math.round(seconds * 60)); }, face = async (way, n = 40) => { for (let i = 0; i < n; i++) { look(way, 0.08); await tick(1); } };
    const part = (name) => { marks.push({ name, at: +(frames / 30).toFixed(2) }); say((frames / 30).toFixed(1), name, place().map((v) => v.toFixed(1)).join(), 'lost', who()?.flesh?.lost, 'health', ctx.local.state.health); };
    await tick(60); rolls = true;
    part('light push, standing'); await tick(30); tell([0.35, 0, -1.7]); await tick(110); tell([1.8, 0, 0.3]); await tick(110); part('hard push, standing'); tell([-0.4, 0, -3]); await tick(170);
    let once = 0; part('push while walking'); await go(0, -7.5, 'walk', 0.5, 9, (z) => { if (z < -2.6 && once < 1) { once = 1; tell([1.8, 0, 0]); } if (z < -5.6 && once < 2) { once = 2; tell([-0.3, 0, -2.2]); } });
    part('push while running'); await go(0, -17, 'jog', 0.4, 9, (z) => { if (z < -10.5 && once < 3) { once = 3; tell([2.6, 0, 0.3]); } if (z < -14.5 && once < 4) { once = 4; tell([-0.4, 0, -2.6]); } });
    part('shoulder against a wall'); await go(0.35, -24, 'jog', 0.3, 1.25); await stop(1.1);
    await go(4.6, -21, 'jog'); part('over a low wall'); await go(5, -32.2, 'walk', 0.35, 9); await stop(0.4); falls([0.3, 0.3, -3.4], 48); await tick(200);
    await go(1.4, -31, 'jog', 0.6, 4); await go(0, -34.8, 'jog', 0.5, 4); await go(0, -43.3, 'jog', 0.35, 6); await stop(0.5); part('down stairs');
    // From above, behind and a little from the side, so that every tread he meets is in the picture. He is led down at the 2.5 m/s that are agreed for the simulation.
    for (let i = 0; i < 24; i++) { look(0.5, 0.05); input.scripted.pitch = -0.021; await tick(1); } input.scripted.yaw = input.scripted.pitch = 0; await tick(6);
    falls([0.2, 0.2, -3.2], 84); await tick(12); for (let i = 0, m = 0.4, z = place()[1]; i < 132; i++) { const now = place()[1], y = ctx.local.yaw; if (i > 3) m = Math.max(0.1, Math.min(1, m + (2.5 - (z - now) * 60) * 0.012)); z = now; const on = now > -49 ? m : 0; input.scripted.moveY = Math.cos(y) * on; input.scripted.moveX = Math.sin(y) * on; await tick(1); } say('at the foot', place().map((v) => v.toFixed(1)).join()); await stop(2.6);
    for (let i = 0; i < 24; i++) { look(0, 0.05); input.scripted.pitch = 0.021; await tick(1); } input.scripted.pitch = 0;
    await go(0, -52, 'jog', 0.4, 5); await stop(0.4); part('grenade of his own'); await face(0, 10); for (let i = 0; i < 16; i++) { input.scripted.pitch = -0.03; await tick(1); } input.press(B.throwItem); await tick(8); input.release(B.throwItem); input.scripted.moveY = -1; await tick(24); await stop(4); for (let i = 0; i < 16; i++) { input.scripted.pitch = 0.03; await tick(1); }
    part('into people'); await go(0.02, -62, 'jog', 0.5, 5); await go(0.02, -74.6, 'jog', 0.5, 5); part('blows'); await stop(0.3); for (let i = 0; i < 660; i++) { const near = men.army.men.filter((m) => m?.alive && m.distance < 12).sort((a, b) => a.distance - b.distance)[0]; if (near && i % 2 === 0) { const [X, Z] = [ctx.local.position[0], ctx.local.position[2]]; look(Math.atan2(X - near.position[0], Z - near.position[2]), 0.02); } await tick(1); }
    part('end'); rolls = false; await film.flush(); await Promise.all(parts); if (failed) throw failed; return marks;
  }, {});
  await pieces; writeFileSync(`${out}/${name}.json`, JSON.stringify(marks, null, 1)); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-r', '30', '-i', raw, '-vf', 'setpts=N/30/TB', '-r', '30', '-an', '-c:v', 'h264_videotoolbox', '-b:v', '12M', '-movflags', '+faststart', `${out}/${name}.mp4`]);
  console.log('errors', JSON.stringify(session.errors().slice(0, 6)));
} finally { clearTimeout(alarm); await session.close(); rmSync(raw, { force: true }); }
process.exit(0);
