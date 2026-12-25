// Plays a real mission by scripted keys, with its own simulation and soldiers, and films it: does the new walk hold outside of the course?
// GPU_FIRST=1 node tools/characters/locomotion/mission.mjs --mission 01-quiet-hours [--seconds 40] [--gait 2] [--query tier=high]
// --spot x,z[;x,z…]: walks there instead, from point to point, stands still and looks round him once: is the lens at rest with his back at a wall?
import { execFile } from 'node:child_process';
import { appendFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { promisify } from 'node:util';
import { arguments_, open } from '../../bench/page.mjs';

const args = arguments_(), mission = args.mission ?? '01-quiet-hours', out = args.out ?? 'refs/shots/locomotion', name = args.name ?? `mission-${mission.slice(0, 2)}`, size = args.size ?? '1280x720', [width, height] = size.split('x').map(Number), raw = `/tmp/locomotion-m${process.pid}.h264`;
mkdirSync(out, { recursive: true }); let alarm;
const session = await open({ query: `play&mission=${mission}&gait=${args.gait ?? 2}&${args.query ?? 'tier=high'}`, size });
try {
  const { page } = session; let pieces = Promise.resolve(); alarm = setTimeout(() => { console.error('Took longer than four minutes, stopped.'); process.kill(process.pid, 'SIGTERM'); }, Number(args.limit ?? 235) * 1000);
  const told = []; page.on('console', (m) => { if (/recorded walk|moves\./.test(m.text())) told.push(m.text().slice(0, 220)); });
  page.on('pageerror', (e) => console.error('page:', String(e).slice(0, 300))); page.on('console', (m) => { if (m.type() === 'error' || m.text().startsWith('FILM')) console.error(m.text().slice(0, 300)); });
  await page.exposeFunction('__piece', (b) => { pieces = pieces.then(() => appendFileSync(raw, Buffer.from(b, 'base64'))); return pieces; });
  await page.waitForFunction(() => window.__game?.ctx.local && window.__game.ctx.scene.getObjectByName('player:0'), null, { timeout: 100000 }).catch(async () => { throw new Error('Did not start. ' + JSON.stringify(await page.evaluate(() => ({ game: !!window.__game, ready: window.__game?.ready, local: !!window.__game?.ctx?.local, snapshot: !!window.__game?.ctx?.snapshot, modules: window.__game?.modules?.map((m) => m.name), text: document.body.innerText.slice(0, 300) })).catch(String)) + ' ' + JSON.stringify(session.errors().slice(0, 8))); });
  const rows = await page.evaluate(async ({ width, height, seconds, spot }) => {
    const g = window.__game, { ctx, input } = g, real = performance.now.bind(performance); input.scripted = { moveX: 0, moveY: 0, yaw: 0, pitch: 0 };
    for (let calm = 0, last = real(), until = last + 30000; calm < 15 && last < until;) { await new Promise(requestAnimationFrame); const t = real(); calm = t - last < 90 ? calm + 1 : 0; last = t; }
    let fake = real(); performance.now = () => fake; const loop = () => { fake += 1000 / 60; requestAnimationFrame(loop); }; requestAnimationFrame(loop);
    // Keys over and over: walk or jog, sprint, let go, turn back, circle, side steps, aim. If something stops him he looks for another way.
    const SPRINT = 8, AIM = 2, PLAN = [[3.5, 0, 1, 0, 0], [3, 0, 1, SPRINT, 0], [1.4, 0, 0, 0, 0], [2.4, 0, 1, 0, 0, Math.PI], [2, 0, -1, 0, 0], [3.4, 0, 1, 0, 1.1], [1.2, 1, 0, 0, 0], [1.2, -1, 0, 0, 0], [1.6, 0, 1, AIM, 0], [1.3, 1, 0, AIM, 0], [2.6, 0, 1, SPRINT, -0.7]];
    const turn = (a) => Math.atan2(Math.sin(a), Math.cos(a)); let ready = false, there = 0, home = 0, leg = 0; const canvas = ctx.renderer.domElement, parts = [], rows = []; let failed = null, n = 0, k = 0, began = fake, stuck = 0, goal = 0, held = 0, last = fake, start = fake;
    const film = new VideoEncoder({ error: (e) => { failed = e; }, output: (c) => { const u = new Uint8Array(c.byteLength); c.copyTo(u); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); parts.push(window.__piece(btoa(s))); } });
    film.configure({ codec: 'avc1.64002a', width, height, bitrate: 12e6, framerate: 30, avc: { format: 'annexb' } }); const draw = ctx.draw;
    await new Promise((done) => { ctx.draw = () => {
      const now = fake, dt = Math.min(0.1, (now - last) / 1000), l = ctx.local, p = l?.state; last = now;
      // During the opening scene nothing is filmed and no key is pressed.
      if (!ready) { if (ctx.film?.active || !p || now - start < 1500) { if (now - start < 60000) { if (n++ % 4 === 0) draw(); return; } } ready = true; n = 0; start = began = now; goal = g.view.yaw; }
      let step = PLAN[k % PLAN.length];
      if ((now - began) / 1000 > step[0]) { k++; began = now; step = PLAN[k % PLAN.length]; if (step[5]) goal += step[5]; }
      goal += step[4] * dt; const v = p ? Math.hypot(p.velocity[0], p.velocity[2]) : 0; stuck = (step[1] || step[2]) && v < 0.4 ? stuck + dt : 0; if (stuck > 0.6) { goal += 1.3; stuck = 0; }
      if (spot && p) {
        const t = (now - start) / 1000, way = () => [spot[leg][0] - p.position[0], spot[leg][1] - p.position[2]]; let [x, z] = way(); if (!there && Math.hypot(x, z) < (leg < spot.length - 1 ? 0.3 : 0.12) && ++leg === spot.length) { leg--; there = t; } [x, z] = way(); if (!there && t > 9) there = t;
        // A quarter turn, a rest, and so on: at each rest the lens has to stand still.
        if (there) { step = [99, 0, 0, 0, 0]; const u = (t - there) / 1.4; goal = home + (Math.floor(u) + Math.min(1, (u % 1) * 2)) * 1.05; } else { step = [99, 0, Math.hypot(x, z) < 0.7 ? 0.5 : 1, 0, 0]; goal = home = Math.atan2(-x, -z); }
      }
      const s = input.scripted; s.moveX = step[1]; s.moveY = step[2]; /* A change of view per picture, which the game takes and sets back to 0. */ s.yaw = Math.max(-6 * dt, Math.min(6 * dt, turn(goal - g.view.yaw))); s.pitch = 0; if (held !== step[3]) { input.release(held); input.press(step[3]); held = step[3]; }
      if (n++ % 2) return; draw(); if (failed) return; const f = new VideoFrame(canvas, { timestamp: Math.round(n * 1e6 / 60) }); film.encode(f, { keyFrame: n % 60 === 1 }); f.close(); if (p) rows.push([+((now - start) / 1000).toFixed(2), ...l.position.map((x) => +x.toFixed(2)), +v.toFixed(2), p.stance, p.health, +g.view.yaw.toFixed(2)]);
      if ((now - start) / 1000 >= seconds || failed) { ctx.draw = draw; input.clear?.(); done(); }
    }; });
    await film.flush(); await Promise.all(parts); if (failed) throw failed; return rows;
  }, { width, height, seconds: Number(args.seconds ?? 40), spot: args.spot ? args.spot.split(';').map((v) => v.split(',').map(Number)) : null });
  await pieces; writeFileSync(`${out}/${name}.json`, JSON.stringify(rows)); await promisify(execFile)('ffmpeg', ['-y', '-loglevel', 'error', '-r', '30', '-i', raw, '-vf', 'setpts=N/30/TB', '-r', '30', '-c:v', 'h264_videotoolbox', '-b:v', '10M', '-movflags', '+faststart', `${out}/${name}.mp4`]);
  let still = 0; for (let i = 1; i < rows.length; i++) if (rows[i][4] < 0.1 && rows[i - 1][4] < 0.1) still++; console.log(mission, rows.length, 'pictures; fastest', Math.max(...rows.map((r) => r[4])), 'm/s; standing', (still / 30).toFixed(1), 's; stances', [...new Set(rows.map((r) => r[5]))].join(' '), '; walks by', await page.evaluate(async () => { const { bodies } = await import('/src/client/characters/players/api.ts'); return bodies.get(0)?.animator.walk ? 'the recordings' : 'the older clips'; }), JSON.stringify(told), '; errors:', JSON.stringify(session.errors().slice(0, 6)));
} finally { clearTimeout(alarm); await session.close(); rmSync(raw, { force: true }); }
