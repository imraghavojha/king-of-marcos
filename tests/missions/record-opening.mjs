// node tests/missions/record-opening.mjs 2 [seed]
// Keep the entire client, HUD and worker. Drive scripted inputs on the
// simulation clock so frame rate, encoding and GPU contention don't affect aim.

import { appendFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const number = +process.argv[2],
  seed = +(process.argv[3] ?? (number === 2 ? 2 : 1));
const id = ['', '01-quiet-hours', '02-toll-road', '03-dine-in', '04-new-year', '05-still-water'][number];
if (!id) throw Error('Expected mission 1 to 5');
const base = 'tests/missions/reels/' + id + (process.argv[4] ?? ''),
  dir = base + '.frames';
// Other authors rebuild dependencies concurrently. Give this capture
// its own Vite cache under the ignored working directory.
process.env.GAME_ROOT = process.cwd();
process.env.GAME_CACHE = process.cwd() + '/tests/missions/reels/.vite-' + number + (process.argv[4] ?? '');
const { open } = await import('../../tools/bench/page.mjs');
const session = await open({
  ready: 130000,
  query: 'play&mission=' + id + '&tier=high&seed=' + seed,
  size: '1024x576',
});
let frames = 0,
  result;
try {
  const { page } = session;
  if (!(await page.evaluate(() => !!window.__game?.ready))) {
    await page.reload();
    await page.waitForFunction(() => window.__game?.ready, null, { timeout: 90000 });
  }
  await page.waitForFunction(() => window.__game?.ctx.snapshot, null, { timeout: 70000 });
  await page.evaluate(() => window.__game.pause(true));
  // ?play skips the title card's warm-up. On a cold start the apartment
  // can still be on the building worker when the boulder comes through.
  await page.waitForFunction(() => window.__game.modules.find((m) => m.name === 'buildings')?.settled, null, {
    timeout: 120000,
  });
  const stream = await page.context().newCDPSession(page);
  mkdirSync(dir, { recursive: true });
  writeFileSync(base + '.jsonl', '');
  stream.on('Page.screencastFrame', ({ sessionId, data }) => {
    stream.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
    writeFileSync(dir + '/' + String(frames++).padStart(6, '0') + '.jpg', Buffer.from(data, 'base64'));
  });
  await page.exposeFunction('reviewMark', (mark) => {
    appendFileSync(base + '.jsonl', JSON.stringify({ frame: frames, ...mark }) + '\n');
    if (mark.change) console.log('AT', frames, mark.t, mark.id, mark.pos, mark.hp);
  });
  await stream.send('Page.startScreencast', { format: 'jpeg', quality: 86, everyNthFrame: 1 });
  result = await page.evaluate(
    async ({ seed, number }) => {
      const { ctx, input, view, predictor, modules } = window.__game;
      if (modules.length < 10) throw Error('Expected the full client');
      const { pilot } = await import('/tests/missions/opening-pilot.ts');
      const m = ctx.level.mission,
        run = pilot(m, 1, seed, ctx.level.world);
      const look = {
        'Get out': 'wall',
        'Pass it down the line': 'stores',
        'Save one for the cook': 'truck',
        'Walk past the spears': 'truck',
        'Give back his share': 'stores',
        'Follow the red reflection': 'decoy',
        'Turn the pikes around': 'open',
        'Bring her past the trap': 'decoy',
        'Slip behind the display': 'exhibit',
        'Catch her hand': 'sill',
        'Back away from the window': 'sill',
        'Find the missing neighbours': 'bar',
        'Get them off the windows': 'frontGlass',
        'Pull them through': 'lounge',
        'Lead them by the pool': 'poolDoors',
        'Make room for the litter': 'clubDoor',
        'Brace the frame': 'neighbour',
        'Get him clear': 'bonnet',
        'Silence the car alarm': 'bonnet',
        'Swing the stretcher round': 'paving',
        'Carry him to cover': 'gateOut',
        'Open the pool gate': 'road',
        'Draw them off': 'west',
        'Get them across': 'west',
        'Get the driver out': 'glass',
        'Shadow the ambulance': 'eastPier',
        'Get it turning': 'truck',
        'Free the axles': 'cart',
        'Wave the ambulance through': 'nurse',
        'Hook the tow line': 'cable',
        'Walk with the escort': 'awl',
        'Pass under the neon': 'sign',
        'Stay for supper': 'throne',
        'Kill the drive-through lights': 'sign',
        'Cover the loading door': 'back',
        'Watch the west stand': 'west',
        'Open the horse line': 'saddle',
        'Take the firing box': 'wire',
        'Lure him over fireworks': 'saddle',
        'Slip the mooring': 'boat',
        'Drift past the patrol': 'patrol',
        'Pass between the floats': 'floats',
        'Get past the ticket booth': 'booth',
        'Prime the motor': 'thread',
      };
      const round = (p) => p.map((v) => +v.toFixed(2)),
        raf = () => new Promise(requestAnimationFrame);
      const channel = new MessageChannel(),
        pump = () =>
          new Promise((resolve) => {
            channel.port1.onmessage = resolve;
            channel.port2.postMessage(0);
          });
      let last = '',
        since = 0,
        ticks = 0,
        seq = ctx.snapshot.players[0].ackSeq,
        recordAt = 0,
        prevYaw = view.yaw;
      const started = performance.now();
      const controls = (input.scripted = { moveX: 0, moveY: 0, yaw: 0, pitch: 0 });
      const wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x));
      while (ctx.snapshot.objective && ticks < 25000 && performance.now() - started < 540000) {
        const s = ctx.snapshot,
          player = s.players[0],
          id = s.objective.id,
          change = last !== id;
        if (change) {
          since = ticks;
          last = id;
        }
        if (change || ticks >= recordAt) {
          recordAt = ticks + 90;
          await window.reviewMark({
            change,
            t: Math.round(ticks / 3) / 10,
            id,
            pos: round(player.position),
            hp: player.health,
            camera: round(ctx.camera.position.toArray()),
            yaw: +view.yaw.toFixed(2),
            pitch: +view.pitch.toFixed(2),
            bodies: s.soldiers.count,
            vehicle: player.vehicle,
          });
        }
        if (ticks - since > 30 * (id === 'Get them across' ? 200 : 130)) break;
        const f = run(s),
          pos = player.position;
        let yaw = f.yaw,
          pitch = f.pitch;
        const moving = !!(f.moveX || f.moveY);
        if (!(f.buttons & 3) && !moving && player.vehicle === null) {
          const pt = m.areas[look[id]]?.center;
          const d = pt ? Math.hypot(pt[0] - pos[0], pt[2] - pos[2]) : 0;
          yaw = d > 1.4 ? Math.atan2(pos[0] - pt[0], pos[2] - pt[2]) : prevYaw;
          pitch = d > 1.4 ? Math.atan2(pt[1] - pos[1] - 0.48, d) : -0.12;
        } else if (!(f.buttons & 3) && player.vehicle === null) pitch = -0.12;
        if (id === 'Get out' && ticks < 96) {
          yaw = m.yaw;
          pitch = -0.06;
        }
        if (player.vehicle !== null && f.moveY < 0) yaw += Math.PI;
        if (id === 'Watch the west stand' && !moving && !(f.buttons & 3)) pitch = 0.095;
        if (id === 'Stay for supper') {
          pitch = -0.16;
          if (!moving) yaw += 0.27;
        }
        if (id === 'Get the driver out' && !moving && !(f.buttons & 3)) {
          yaw = 0.26;
          pitch = -0.075;
        }
        if (id === 'Let the shadow pass' && !moving) pitch = -1.04;
        if (id === 'Follow the soup cart' && !moving) {
          yaw = -1.28;
          pitch = -0.1;
        }
        if (id === 'Walk with the escort' && !moving) {
          yaw = -2.97;
          pitch = -0.25;
        }
        if (id === 'Watch the west stand' && !moving && !(f.buttons & 3)) yaw = 2.26;
        if (player.vehicle !== null && number !== 5) pitch = -0.18;
        if (id === 'Drift past the patrol' && !moving) {
          const p = m.areas.patrol.center;
          yaw = Math.atan2(pos[0] - p[0], pos[2] - p[2]);
          pitch = -0.16;
        }
        if (number === 5 && player.vehicle !== null && moving) pitch = -0.24;
        prevYaw = yaw;
        input.clear();
        input.select(f.weaponSlot);
        input.press(f.buttons);
        Object.assign(controls, {
          moveX: f.moveX,
          moveY: f.moveY,
          yaw: wrap(yaw - view.yaw) * (f.buttons & 3 ? 0.55 : 0.16),
          pitch: (pitch - view.pitch) * 0.3,
        });
        view.turn(...input.poll(1 / 30, view.zoom));
        const frame = {
          seq: ++seq,
          moveX: input.moveX,
          moveY: input.moveY,
          yaw: f.yaw,
          pitch: f.pitch,
          buttons: input.take(),
          weaponSlot: input.slot,
        };
        predictor.step(frame);
        ctx.transport.send(frame);
        const deadline = performance.now() + 45000;
        do {
          await pump();
        } while (s === ctx.snapshot && performance.now() < deadline);
        if (s === ctx.snapshot) throw Error('Worker stopped at ' + id);
        ticks++;
        // Give the real-time debris sim a full frame per step while the
        // first wall comes down. Otherwise dust masks the whole rescue.
        if (number === 1 && ticks < 300) {
          await raf();
          const lag = started + (ticks * 1000) / 30 - performance.now();
          if (lag > 0) await new Promise((resolve) => setTimeout(resolve, lag));
          continue;
        }
        if (
          ticks %
            (id === 'Look through the glass' ||
            id === 'Bury him under supplies' ||
            id === 'Break the toll line' ||
            (number === 1 && ticks < 165)
              ? 2
              : moving || f.buttons & 3
                ? 5
                : 9) ===
            0 ||
          change
        )
          await raf();
      }
      // Let the last stage cues finish, particularly the midnight shells.
      if (!ctx.snapshot.objective) {
        input.clear();
        for (let n = 0; n < 125; n++) {
          const s = ctx.snapshot,
            p = s.players[0];
          if (number === 4) {
            const at = m.areas.rack.center;
            controls.yaw = wrap(Math.atan2(p.position[0] - at[0], p.position[2] - at[2]) - view.yaw) * 0.09;
            controls.pitch = (0.45 - view.pitch) * 0.08;
          }
          controls.moveX = controls.moveY = 0;
          view.turn(...input.poll(1 / 30, view.zoom));
          const frame = { seq: ++seq, moveX: 0, moveY: 0, yaw: view.yaw, pitch: view.pitch, buttons: 0, weaponSlot: 0 };
          predictor.step(frame);
          ctx.transport.send(frame);
          const deadline = performance.now() + 45000;
          do {
            await pump();
          } while (s === ctx.snapshot && performance.now() < deadline);
          if (n % 2 === 0) await raf();
        }
      }
      for (let n = 0; n < 12; n++) await raf();
      channel.port1.close();
      channel.port2.close();
      return {
        end: ctx.snapshot.objective?.id ?? 'complete',
        ticks,
        position: round(ctx.snapshot.players[0].position),
        modules: modules.map((m) => m.name),
        wall: (performance.now() - started) / 1000,
      };
    },
    { seed, number },
  );
  await stream.send('Page.stopScreencast');
  console.log('RESULT', result, frames);
} finally {
  console.log('ERRORS', session.errors().slice(0, 6));
  await session.close();
}
if (frames > 0) {
  execFileSync('ffmpeg', [
    '-loglevel',
    'error',
    '-y',
    '-framerate',
    '20',
    '-i',
    dir + '/%06d.jpg',
    '-frames:v',
    String(frames),
    '-an',
    '-c:v',
    'libx264',
    '-threads',
    '3',
    '-preset',
    'veryfast',
    '-crf',
    '20',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    base + '.mp4',
  ]);
  rmSync(dir, { recursive: true, force: true });
}
if (result?.end !== 'complete') process.exitCode = 1;
