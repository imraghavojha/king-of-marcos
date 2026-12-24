// GPU_FIRST=1 node tools/characters/physical/game.mjs [--body 2|1] [--out folder] [--query tier=medium]
// The bodies in the real game, in the yard: a grenade of his own beside him, a shove from behind, one from the side while he aims, a kick in the run.
// The grenade is the simulation's; the shoves are told as the simulation tells them, but it does not move him for them. One page, about a minute, strips of stills.
import { mkdirSync, writeFileSync } from 'node:fs';
import { arguments_, open } from '../../bench/page.mjs';
const args = arguments_(), out = args.out ?? 'refs/shots/physical', body = args.body ?? '2'; mkdirSync(out, { recursive: true });
const session = await open({ query: `play&mission=yard&hour=14&gear=2&character=raghav&body=${body}&${args.query ?? 'tier=medium'}`, size: '960x640' });
const alarm = setTimeout(() => { console.error('Took longer than four minutes, stopped.'); process.kill(process.pid, 'SIGTERM'); }, 240_000);
try {
  const { page } = session; page.on('console', (m) => { if (m.text().startsWith('BODY')) console.log(m.text()); });
  await page.waitForFunction(() => window.__game?.ctx.scene.getObjectByName('player:0'), null, { timeout: 60_000 });
  const strips = await page.evaluate(async () => {
    const g = window.__game, { ctx, input } = g, B = { sprint: 2, aim: 0, throwItem: 1 << 8 }, T = await import('/src/shared/types.ts'); Object.assign(B, T.Button);
    const say = (...t) => console.log('BODY', ...t), all = (await import('/src/client/characters/players/api.ts')).bodies, who = () => all.get(0) ?? null; input.scripted = { moveX: 0, moveY: 0, yaw: 0, pitch: 0 };
    for (const m of g.modules) if (m.events) { const was = m.events.bind(m); if (m.name === 'characters' || m.bodies) m.events = (e, c) => { for (const x of e) if (x.type === 'body' && x.player || x.type === 'explosion' || x.type === 'playerHurt') say(JSON.stringify(x)); was(e, c); }; }
    const real = performance.now.bind(performance); for (let calm = 0, last = real(), until = last + 25000; calm < 12 && last < until;) { await new Promise(requestAnimationFrame); const t = real(); calm = t - last < 90 ? calm + 1 : 0; last = t; }
    const flesh = async () => { for (let i = 0; i < 300 && who()?.flesh && !who().flesh.body; i++) await new Promise(requestAnimationFrame); return !!who()?.flesh?.body; }; say('player', !!who(), 'body', await flesh());
    let fake = real(); performance.now = () => fake; const canvas = ctx.renderer.domElement, draw = ctx.draw; let side = Math.PI / 2, far = 3.4, grab = null;
    ctx.draw = () => { const p = ctx.local?.position, c = ctx.camera; if (p && grab) { const a = ctx.local.yaw + side; c.position.set(p[0] + Math.sin(a) * far, p[1] + 1.25, p[2] + Math.cos(a) * far); c.lookAt(p[0], p[1] + 0.85, p[2]); c.fov = 42; c.updateProjectionMatrix(); c.updateMatrixWorld(); } draw(); grab?.(); };
    const strips = {}, W = 240, H = 200, tick = async (n) => { for (let i = 0; i < n; i++) { fake += 1000 / 60; await new Promise(requestAnimationFrame); } };
    const play = async (name, frames, every, at, view) => {
      side = view; const s = new OffscreenCanvas(W * 12, H * Math.ceil(frames / every / 12)), x = s.getContext('2d'); let n = 0, k = 0, off = 0, busy = 0, gun = 0;
      grab = () => { if (n % every === 0) { const w = canvas.width, h = canvas.height, cw = h * W / H; x.drawImage(canvas, (w - cw) / 2, 0, cw, h, (k % 12) * W, Math.floor(k / 12) * H, W, H); k++; } const b = who()?.flesh?.body; if (b?.busy) busy++; if (b) off = Math.max(off, b.body.off * (b.body.state === 'up')); n++; };
      for (let i = 0; i < frames; i++) { at[i]?.(); await tick(1); } grab = null; const u = new Uint8Array(await (await s.convertToBlob({ type: 'image/jpeg', quality: 0.9 })).arrayBuffer()); let t = ''; for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode(...u.subarray(i, i + 32768)); strips[name] = btoa(t); say(name, 'busy', busy, 'off cm', (off * 100).toFixed(0), 'lost', who()?.flesh?.lost, 'pelvis', [...(who()?.animator.pose.p.slice(0, 3) ?? [])].map((v) => v.toFixed(2)).join(), 'health', ctx.local.state.health, 'floored', ctx.local.state.floored ?? 0); void gun;
    };
    const tell = (push, more = {}) => () => { const y = ctx.local.yaw, c = Math.cos(y), s = Math.sin(y), e = { type: 'body', who: ctx.local.state.id, player: true, what: 'shove', part: 'torso', cause: 'hands', push: [push[0] * c + push[2] * s, 0, push[2] * c - push[0] * s], ticks: 0, metres: 0.1, ...more }; for (const m of g.modules) if (m.bodies || m.name === 'characters') m.events?.([e], ctx); };
    await tick(30); await play('shove', 144, 6, { 12: tell([0, 0, -2.6]) }, Math.PI / 2);
    input.press(B.aim); await tick(40); await play('aiming', 144, 6, { 12: tell([2.4, 0, 0]) }, Math.PI * 0.85); input.release(B.aim); await tick(30);
    input.scripted.moveY = 1; input.press(B.sprint); await tick(60); await play('run', 96, 4, { 12: tell([2.2, 0, 0]) }, Math.PI * 0.8); input.release(B.sprint); input.scripted.moveY = 0; await tick(50);
    input.scripted.pitch = -0.9; await tick(20); input.press(B.throwItem); await tick(8); input.release(B.throwItem); input.scripted.moveY = -1; await tick(50); input.scripted.moveY = 0; await play('grenade', 288, 6, {}, Math.PI / 2);
    return strips;
  });
  for (const [name, data] of Object.entries(strips)) writeFileSync(`${out}/game-${name}-${body}.jpg`, Buffer.from(data, 'base64'));
  console.log('errors', JSON.stringify(session.errors().slice(0, 6)));
} finally { clearTimeout(alarm); await session.close(); }
process.exit(0);
