// Plays scripted moves in the real game and records short silent clips and contact sheets.
// node tools/characters/players/film.mjs --scenes run,strafe --out refs/shots/players [--query "tier=high"] [--view side|front|play] [--size 960x540] [--every 4]
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { arguments_, open } from '../../bench/page.mjs';

const B = { fire: 1, aim: 2, jump: 4, sprint: 8, crouch: 16, reload: 32, melee: 64, use: 128, throwItem: 256, swapShoulder: 512, dive: 1024 };
const GUN = { pistol: 0, pumpShotgun: 1, huntingRifle: 2, carbine: 3, revolver: 4, leverAction: 5, beltFed: 6, grenadeLauncher: 7, knife: 8 };
// Each step: [seconds from the start, what to do]. move is [right, forward], turn is radians per second.
const S = {
  idle: [3, [0, { gun: 'carbine' }]], walkAim: [3, [0, { gun: 'carbine', press: B.aim, move: [0, 1] }]], run: [3.2, [0, { gun: 'carbine' }], [0.4, { move: [0, 1] }], [2.4, { move: [0, 0] }]],
  sprint: [3.6, [0, { gun: 'carbine' }], [0.3, { move: [0, 1], press: B.sprint }], [2.7, { move: [0, 0], release: B.sprint }]], pistolRun: [2.6, [0, { gun: 'pistol', move: [0, 1] }], [1.2, { press: B.sprint }], [2.5, { release: B.sprint, move: [0, 0] }]],
  strafe: [4.4, [0, { gun: 'carbine', move: [1, 0] }], [1.1, { move: [1, 1] }], [2, { move: [-1, 0] }], [3, { move: [-1, -1] }], [3.8, { move: [0, 0] }]], back: [2.4, [0, { gun: 'carbine', move: [0, -1] }], [1.8, { move: [0, 0] }]],
  turn: [3.4, [0, { gun: 'carbine', turn: 1.6 }], [1.5, { turn: -2.4 }], [2.8, { turn: 0 }]], runTurn: [3, [0, { gun: 'carbine', move: [0, 1], turn: 1.5 }], [1.5, { turn: -2 }], [2.8, { move: [0, 0], turn: 0 }]],
  crouch: [3.4, [0, { gun: 'carbine', press: B.crouch }], [0.8, { move: [0, 1] }], [1.8, { move: [1, 0] }], [2.6, { move: [0, 0], release: B.crouch }]],
  slide: [2.4, [0, { gun: 'carbine', move: [0, 1], press: B.sprint }], [0.9, { tap: B.crouch }], [2, { move: [0, 0], release: B.sprint }]], dive: [2.6, [0, { gun: 'carbine', move: [0, 1] }], [0.6, { tap: B.dive }], [2, { move: [0, 0] }]], jump: [2.4, [0, { gun: 'carbine' }], [0.3, { tap: B.jump }], [1.2, { move: [0, 1] }], [1.4, { tap: B.jump }], [2.2, { move: [0, 0] }]],
  fire: [2.6, [0, { gun: 'carbine', press: B.aim }], [0.6, { press: B.fire }], [1.4, { release: B.fire }], [1.8, { release: B.aim }]], shotgun: [3.4, [0, { gun: 'pumpShotgun', press: B.aim }], [0.6, { tap: B.fire }], [1.6, { tap: B.fire }], [2.4, { release: B.aim, tap: B.reload }]], rifle: [4.4, [0, { gun: 'huntingRifle', press: B.aim }], [0.6, { tap: B.fire }], [2, { tap: B.reload }]], pistol: [3.4, [0, { gun: 'pistol' }], [0.7, { press: B.aim }], [1.2, { tap: B.fire }], [1.5, { tap: B.fire }], [1.8, { tap: B.reload }], [3.2, { release: B.aim }]],
  reload: [3, [0, { gun: 'carbine', press: B.fire }], [0.3, { release: B.fire }], [0.5, { tap: B.reload }]], swap: [3.6, [0, { gun: 'carbine' }], [0.7, { gun: 'pistol' }], [1.4, { gun: 'beltFed' }], [2.1, { gun: 'leverAction' }], [2.8, { gun: 'knife' }]], shoulder: [2.4, [0, { gun: 'carbine', press: B.aim }], [0.6, { tap: B.swapShoulder }], [1.5, { tap: B.swapShoulder }], [2.2, { release: B.aim }]],
  aimUp: [3.2, [0, { gun: 'carbine', press: B.aim, tilt: 0.7 }], [1.1, { tilt: -1.3 }], [2.1, { tilt: 0.7 }], [2.9, { tilt: 0, release: B.aim }]], melee: [3.4, [0, { gun: 'carbine' }], [0.2, { tap: B.melee }], [1.2, { tap: B.melee }], [2.2, { gun: 'knife' }], [2.7, { tap: B.fire }]], throw: [1.8, [0, { gun: 'carbine' }], [0.3, { tap: B.throwItem }]],
};
const args = arguments_(), names = (args.scenes ?? 'run').split(','), view = args.view ?? 'play', out = args.out ?? 'refs/shots/players', every = Number(args.every ?? 5), size = args.size ?? '960x540';
mkdirSync(out, { recursive: true });
const session = await open({ query: `only=render,terrain,characters,combat&play&mission=${args.mission ?? 'yard'}&${args.query ?? 'tier=high'}`, size });
try {
  const { page } = session;
  await page.waitForFunction(() => window.__game?.modules.find((m) => m.name === 'characters') && window.__game.ctx.scene.getObjectByName('player:0'), null, { timeout: 30000 });
  await page.evaluate(async ([view, eyes, away]) => {
    const g = window.__game, { ctx } = g; if (away) g.view.yaw += Math.PI; g.input.scripted = { moveX: 0, moveY: 0, yaw: 0, pitch: 0 };
    if (eyes) await new Function('game', `return (async()=>{${eyes}})()`)(g);
    const draw = ctx.draw, cam = ctx.camera, keep = { p: cam.position.clone(), q: cam.quaternion.clone() }; window.__view = view;
    ctx.draw = () => {
      const v = window.__view, l = ctx.local; if (v !== 'play' && l) {
        keep.p.copy(cam.position); keep.q.copy(cam.quaternion); const fov = cam.fov, a = l.yaw + ({ side: Math.PI / 2, front: Math.PI, left: -Math.PI / 2, quarter: 2.4, gun: 2.55, over: 0.5, back: 0, face: Math.PI - 0.3 }[v] ?? 0), near = v === 'gun' || v === 'over', d = v === 'face' ? 0.9 : near ? 1.7 : 3.1, h = v === 'face' ? 1.62 : near ? 1.5 : 1.15;
        cam.position.set(l.position[0] + Math.sin(a) * d, l.position[1] + h, l.position[2] + Math.cos(a) * d); cam.lookAt(l.position[0], l.position[1] + (v === 'face' ? 1.6 : near ? 1.28 : 0.95), l.position[2]); cam.fov = v === 'face' ? 28 : 48; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); draw(); cam.position.copy(keep.p); cam.quaternion.copy(keep.q); cam.fov = fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      } else draw();
      window.__grab?.();
    };
    // Shaders compile during the first frames. Then time itself is stepped, so a busy machine gives the same film.
    const real = performance.now.bind(performance), steady = async () => { for (let calm = 0, last = real(); calm < 12;) { await new Promise(requestAnimationFrame); const t = real(); calm = t - last < 90 ? calm + 1 : 0; last = t; } }; await steady();
    let fake = real(); performance.now = () => fake; window.__tick = () => { fake += 1000 / 60; }; const loop = () => { if (window.__stepping) window.__tick(); else fake = Math.max(fake, fake + 16); requestAnimationFrame(loop); }; window.__stepping = true; requestAnimationFrame(loop);
  }, [view, args.setup ?? '', !args.toward]);
  for (const name of names) {
    const [length, ...steps] = S[name];
    const frames = await page.evaluate(async ([length, steps, GUN]) => {
      const g = window.__game, i = g.input, canvas = g.ctx.renderer.domElement, shots = [], start = performance.now(); let next = 0, turn = 0, tilt = 0, last = start, taps = [], lastShot = -1;
      const small = new OffscreenCanvas(canvas.clientWidth, canvas.clientHeight), c = small.getContext('2d');
      await new Promise((done) => {
        window.__grab = () => {
          const now = performance.now(), t = (now - start) / 1000, dt = Math.min(0.1, (now - last) / 1000); last = now;
          while (next < steps.length && steps[next][0] <= t) { const s = steps[next++][1]; if (s.gun) i.slot = GUN[s.gun]; if (s.move) { i.scripted.moveX = s.move[0]; i.scripted.moveY = s.move[1]; } if ('turn' in s) turn = s.turn; if ('tilt' in s) tilt = s.tilt; if (s.press) i.press(s.press); if (s.release) i.release(s.release); if (s.tap) { i.press(s.tap); taps.push([t + 0.09, s.tap]); } }
          for (const tap of taps) if (tap[0] <= t && tap[1]) { i.release(tap[1]); tap[1] = 0; }
          i.scripted.yaw += turn * dt; i.scripted.pitch += tilt * dt;
          if (t - lastShot >= 1 / 31 - 1e-3) { lastShot = t; c.drawImage(canvas, 0, 0, small.width, small.height); shots.push(small.convertToBlob({ type: 'image/jpeg', quality: 0.86 })); }
          if (t >= length) { window.__grab = null; done(); }
        };
      });
      i.clear(); i.scripted.moveX = i.scripted.moveY = 0;
      const read = async (b) => { const u = new Uint8Array(await (await b).arrayBuffer()); let s = ''; for (let k = 0; k < u.length; k += 32768) s += String.fromCharCode(...u.subarray(k, k + 32768)); return btoa(s); };
      return Promise.all(shots.map(read));
    }, [length, steps, GUN]);
    const dir = `/tmp/players/film/${name}_${view}`; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true }); frames.forEach((f, n) => writeFileSync(`${dir}/${String(n).padStart(4, '0')}.jpg`, Buffer.from(f, 'base64')));
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', `${dir}/%04d.jpg`, '-an', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', `${out}/${name}_${view}.mp4`]);
    const cols = Number(args.cols ?? 6), scale = Number(args.scale ?? 320); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', `${dir}/%04d.jpg`, '-vf', `select='not(mod(n\\,${every}))',${args.crop ? `crop=${args.crop},` : ''}scale=${scale}:-1,tile=${cols}x${Math.ceil(frames.length / every / cols)}`, '-frames:v', '1', '-update', '1', `/tmp/players/film/${name}_${view}.jpg`]);
    console.log(name, frames.length, 'frames');
  }
  console.log('errors:', JSON.stringify(session.errors().slice(0, 6)));
} finally { await session.close(); }
