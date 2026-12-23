// Full solo-worker run in the muted bench browser. Retain every input tick,
// pace delivery against rendered frames and encode only the browser picture.
// node tests/missions/c-film.mjs 15 1 1 8

import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, writeFileSync, appendFileSync } from 'node:fs';
import { record } from '../../content/missions/campaign.ts';
import { CAMPAIGN } from '../../content/missions/index.ts';
const [num = '15', skill = '1', seed = '1', batch = '8', tag = ''] = process.argv.slice(2);
const mission = CAMPAIGN[Number(num) - 1];
const dir = 'tests/missions/c-footage';
mkdirSync(dir, { recursive: true });
const base = dir + '/' + mission + tag;
const query = 'play&mission=' + mission + '&tier=high&seed=' + seed;
process.env.GAME_ROOT = process.cwd();
process.env.GAME_CACHE = '/tmp/c-film-cache-' + num;
const { open } = await import('../../tools/bench/page.mjs');
const session = await open({ query, size: '960x540' });
const { page } = session;
const t0 = Date.now();
let ff,
  cdp,
  count = 0;
writeFileSync(base + '.log', '');
function note(s) {
  console.log(s);
  appendFileSync(base + '.log', s + '\n');
}
try {
  if (!(await page.evaluate(() => !!window.__game?.ready))) throw Error('client did not initialize');
  if (num === '15' && process.env.HOMECOMING) {
    // Seed only this temporary bench profile. No gameplay state is
    // edited after the new client's first input.
    const decisions = process.env.HOMECOMING.split(',');
    const campaign = decisions.reduce(record, {});
    note('campaign ' + JSON.stringify(campaign));
    await page.evaluate((campaign) => localStorage.setItem('kom-save', JSON.stringify({ campaign })), campaign);
    await page.reload();
    await page.waitForFunction(() => window.__game?.ready, null, { timeout: 100000 });
  }
  await page.evaluate(() => window.__game.pause(true));
  await page
    .waitForFunction(() => window.__game.modules.find((m) => m.name === 'buildings')?.settled ?? true, null, {
      timeout: 60000,
    })
    .catch(() => note('building wait timed out'));
  await page.waitForTimeout(900);
  page.on('console', (m) => {
    if (m.text().startsWith('PLAY ')) appendFileSync(base + '.log', count + ' ' + m.text() + '\n');
  });
  cdp = await page.context().newCDPSession(page);
  ff = spawn(
    'ffmpeg',
    [
      '-nostdin',
      '-y',
      '-loglevel',
      'error',
      '-f',
      'image2pipe',
      '-framerate',
      '18',
      '-vcodec',
      'mjpeg',
      '-i',
      'pipe:0',
      '-an',
      '-c:v',
      'libx264',
      '-crf',
      '20',
      '-preset',
      'veryfast',
      '-threads',
      '2',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      base + '.mp4',
    ],
    { stdio: ['pipe', 'ignore', 'inherit'] },
  );
  cdp.on('Page.screencastFrame', async ({ data, sessionId }) => {
    count++;
    const jpg = Buffer.from(data, 'base64');
    if (count % 90 === 5) writeFileSync(base + '-' + String(count).padStart(5, '0') + '.jpg', jpg);
    if (!ff.stdin.writableEnded && !ff.stdin.write(jpg)) await once(ff.stdin, 'drain');
    await cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', {
    format: 'jpeg',
    quality: 86,
    maxWidth: 960,
    maxHeight: 540,
    everyNthFrame: 1,
  });
  const end = await page.evaluate(
    async ({ skill, seed, batch, through }) => {
      const game = window.__game;
      const { ctx, view, predictor, input, modules } = game;
      const { pilot } = await import('/tests/missions/c-pilot.ts');
      const { navigator } = await import('/tests/missions/c-path.ts');
      const { mission, world } = ctx.level;
      const bot = pilot(mission, skill, seed, true, world, navigator(world));
      console.log('PLAY modules', ctx.tier, modules.map((m) => m.name).join(','));
      if (modules.length < 10) throw Error('incomplete client');
      const raf = () => new Promise(requestAnimationFrame);
      await raf();
      await raf();
      if (!ctx.snapshot) throw Error('no worker snapshot');
      let seq = ctx.snapshot.players[0].ackSeq,
        run = 0,
        old = '',
        was = 0,
        stalled = 0,
        last = [],
        retries = 0,
        downs = 0;
      const answer = predictor.answer.bind(predictor);
      let next;
      predictor.answer = (p) => {
        answer(p);
        // Exactly one outstanding input. A checkpoint restore answers it
        // with the saved ackSeq rather than the sequence we just sent.
        next?.();
      };
      modules.push({
        name: 'review-events',
        events(events) {
          for (const e of events)
            if (e.type === 'playerDowned') downs++;
            else if (e.type === 'mission') {
              bot.signal(e.phase);
              if (e.phase === 'restore') retries++;
            }
        },
      });
      const wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x));
      const trace = () =>
        console.log(
          'PLAY',
          run,
          ctx.snapshot.tick,
          ctx.snapshot.objective?.id ?? 'COMPLETE',
          JSON.stringify(ctx.snapshot.players[0].position.map((n) => +n.toFixed(1))),
          JSON.stringify(view.position.map((n) => +n.toFixed(1))),
          view.yaw.toFixed(2),
          view.pitch.toFixed(2),
          ctx.snapshot.weaponsLowered ? 'lowered' : 'armed',
        );
      let status = 'timeout';
      while (run < 39000) {
        const s = ctx.snapshot,
          p = s.players[0],
          id = s.objective?.id;
        if (through && id === through) {
          status = 'excerpt';
          trace();
          break;
        }
        if (!id) {
          status = 'complete';
          trace();
          break;
        }
        if (id !== old || run % 150 === 0) {
          trace();
          if (id !== old) stalled = 0;
          old = id;
        }
        if (run % 30 === 0) {
          stalled = Math.hypot(p.position[0] - last[0], p.position[2] - last[2]) < 0.24 ? stalled + 1 : 0;
          last = p.position.slice();
        }
        if (stalled > 76 || retries > 2) {
          status = 'blocked';
          break;
        }
        const f = bot.input(s, 0);
        const aiming = !!(f.buttons & 2);
        let yaw = f.yaw;
        if (p.vehicle !== null) {
          const rot = s.vehicles[p.vehicle].rotation;
          yaw = 2 * Math.atan2(rot[1], rot[3]);
        } else if (Math.hypot(f.moveX, f.moveY) < 0.01 && !aiming) {
          const target = s.objective.target;
          yaw =
            target && Math.hypot(p.position[0] - target[0], p.position[2] - target[2]) > 2
              ? Math.atan2(p.position[0] - target[0], p.position[2] - target[2])
              : view.yaw;
        }
        if (id === 'Hold the rope' && s.objective.progress > 0.75) yaw = -1.43;
        if (id === 'Let go') yaw = -1.43;
        if (id === 'Make room' && Math.abs(p.position[1] - 5) < 0.6 && p.position[2] < -13) {
          const board = mission.areas.whiteboard.center;
          yaw = Math.atan2(p.position[0] - board[0], p.position[2] - board[2]) - 0.16;
        }
        const pitch = aiming ? f.pitch : p.vehicle !== null ? -0.14 : id === 'Make room' ? -0.21 : -0.085;
        input.scripted = {
          moveX: f.moveX,
          moveY: f.moveY,
          yaw: wrap(yaw - view.yaw) * (aiming ? 0.45 : 0.135),
          pitch: (pitch - view.pitch) * 0.19,
        };
        input.release(was & ~f.buttons);
        input.press(f.buttons & ~was);
        was = f.buttons;
        input.select(f.weaponSlot);
        view.turn(...input.poll(1 / 30, view.zoom));
        // The bot supplies an eye-space aim ray like c-runs. The view lags
        // that ray for a watchable turn. No pose, damage or clock writes.
        const frame = {
          ...f,
          seq: ++seq,
          moveX: input.moveX,
          moveY: input.moveY,
          weaponSlot: input.slot,
          buttons: input.take(),
        };
        const answered = new Promise((r) => {
          next = r;
        });
        predictor.step(frame);
        ctx.transport.send(frame);
        await answered;
        next = null;
        const pace = id === 'Hold the rope' || id === 'Let go' || id === 'Make room' ? 2 : batch;
        if (++run % pace === 0 || ctx.snapshot.objective?.id !== id) await raf();
      }
      // Keep the client ticking through the bag sliding under the chair
      // and the student sitting down before the ordinary end screen.
      if (status === 'complete') {
        input.release(was);
        input.scripted = { moveX: 0, moveY: 0, yaw: 0, pitch: 0 };
        for (let n = 0; n < 55; n++) {
          const frame = {
            seq: ++seq,
            moveX: 0,
            moveY: 0,
            yaw: view.yaw,
            pitch: view.pitch,
            weaponSlot: input.slot,
            buttons: 0,
          };
          const answered = new Promise((r) => {
            next = r;
          });
          predictor.step(frame);
          ctx.transport.send(frame);
          await answered;
          next = null;
          await raf();
        }
      }
      await new Promise((r) => setTimeout(r, 900));
      return { status, run, retries, downs, goal: ctx.snapshot.objective?.id };
    },
    { skill: +skill, seed: +seed, batch: +batch, through: process.env.THROUGH },
  );
  note(JSON.stringify({ ...end, frames: count, wallSeconds: (Date.now() - t0) / 1000 }));
  if (end.status !== 'complete' && end.status !== 'excerpt') process.exitCode = 1;
} finally {
  await cdp?.send('Page.stopScreencast').catch(() => {});
  if (ff) {
    ff.stdin.end();
    await once(ff, 'close');
  }
  note(JSON.stringify(session.errors().slice(0, 5)).slice(0, 1200));
  await session.close();
}
