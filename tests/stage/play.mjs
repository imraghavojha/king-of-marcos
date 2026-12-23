// Run from the root using tools/heavy.sh node --experimental-strip-types tests/stage/play.mjs 1 2 ...
// Same solo worker and camera controls as the authors' film scripts. No state edits or chapter jumps.
import { mkdirSync, writeFileSync, appendFileSync } from 'node:fs';
import { CAMPAIGN } from '../../content/missions/index.ts';
const dir = 'refs/shots/stage/pass3';
process.env.GAME_ROOT = process.cwd();
process.env.GAME_CACHE = process.cwd() + '/' + dir + '/.vite-' + process.pid;
const { open } = await import('../../tools/bench/page.mjs');
for (const num of process.argv.slice(2).map(Number)) {
  const mission = CAMPAIGN[num - 1],
    seed = Number(process.env.SEED ?? (num === 2 ? 2 : 1)),
    skill = Number(process.env.SKILL ?? 0);
  const path = dir + '/' + mission + (process.env.TAG ?? '');
  mkdirSync(path, { recursive: true });
  writeFileSync(path + '/run.log', '');
  const note = (...a) => appendFileSync(path + '/run.log', a.join(' ') + '\n');
  console.log('starting', mission);
  const session = await open({
    query: 'play&mission=' + mission + '&seed=' + seed + '&tier=low',
    size: '960x540',
    ready: 55000,
  });
  try {
    const { page } = session;
    await page.evaluate(() => window.__game.pause(true));
    await page.waitForFunction(() => window.__game.ctx.snapshot);
    await page
      .waitForFunction(() => window.__game.modules.find((m) => m.name === 'buildings')?.settled ?? true, null, {
        timeout: 30000,
      })
      .catch(() => {});
    await page.exposeFunction('still', async (n, id, t, hp) => {
      note(n, id, t, hp);
      await page.screenshot({ path: path + '/' + n + '.jpg', type: 'jpeg', quality: 85 });
    });
    const result = await page.evaluate(
      async ({ num, seed, skill }) => {
        const { ctx, predictor, view, input, modules } = window.__game,
          { world, mission: m } = ctx.level;
        const raf = () => new Promise(requestAnimationFrame);
        let bot,
          looks = {};
        if (num <= 5) bot = (await import('/tests/missions/opening-pilot.ts')).pilot(m, skill, seed, world);
        else if (num <= 10) {
          const plans = await import('/tests/missions/b-plans.ts');
          looks = plans.looks;
          bot = (await import('/tests/missions/b-pilot.ts')).pilot(m, plans.plans[num] ?? {}, skill, seed, world);
        } else
          bot = (await import('/tests/missions/c-pilot.ts')).pilot(
            m,
            skill,
            seed,
            true,
            world,
            (await import('/tests/missions/c-path.ts')).navigator(world),
          );
        const steer = typeof bot === 'function' ? bot : bot.input.bind(bot);
        let retries = 0,
          next,
          seq = ctx.snapshot.players[0].ackSeq,
          last = '',
          start = 0,
          was = 0,
          n = 0,
          shots = 0;
        const answer = predictor.answer.bind(predictor);
        predictor.answer = (p) => {
          answer(p);
          next?.();
        };
        modules.push({
          name: 'audit',
          events(events) {
            for (const e of events)
              if (e.type === 'mission') {
                bot.signal?.(e.phase);
                if (e.phase === 'restore') retries++;
              }
          },
        });
        const deadline = performance.now() + 175000;
        const watch = {
          'Get out': 'wall',
          'Stay for supper': 'throne',
          'Watch the west stand': 'west',
          'Keep the flag upright': 'dais',
          'Hold the rope': 'crown',
          'Make room': 'seat201',
          ...looks,
        };
        while (n < 49500 && retries <= 3 && performance.now() < deadline) {
          const s = ctx.snapshot,
            id = s.objective?.id,
            p = s.players[0];
          if (!id) {
            await raf();
            await window.still('end', 'complete', n, p.health);
            return { status: 'complete', n, retries, shots };
          }
          if (last !== id) {
            last = id;
            start = n;
          }
          const age = n - start;
          if (age > 30 * 200) break;
          const f = steer(s, 0),
            aim = !!(f.buttons & 3),
            moving = Math.hypot(f.moveX, f.moveY) > 0.05;
          let yaw = f.yaw,
            pitch = aim ? f.pitch : -0.12;
          if (!aim && !moving) {
            const at = m.areas[watch[id]]?.center ?? s.objective.target,
              d = at ? Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) : 0;
            yaw = d > 1.4 ? Math.atan2(p.position[0] - at[0], p.position[2] - at[2]) : view.yaw;
            if (d > 1.4) pitch = Math.max(-0.63, Math.min(0.45, Math.atan2(at[1] - p.position[1] - 0.6, d)));
          }
          if (p.vehicle != null) {
            const q = s.vehicles.find((v) => v.id === p.vehicle)?.rotation;
            if (q) yaw = 2 * Math.atan2(q[1], q[3]);
            pitch = -0.16;
          }
          if (id === 'Watch the west stand' && !moving) pitch = 0.1;
          if (id === 'Get out' && n < 68) {
            yaw = m.yaw;
            pitch = -0.06;
          }
          input.scripted = {
            moveX: f.moveX,
            moveY: f.moveY,
            yaw: Math.atan2(Math.sin(yaw - view.yaw), Math.cos(yaw - view.yaw)) * (aim ? 0.46 : 0.15),
            pitch: (pitch - view.pitch) * 0.22,
          };
          input.release(was & ~f.buttons);
          input.press(f.buttons & ~was);
          was = f.buttons;
          input.select(f.weaponSlot);
          view.turn(...input.poll(1 / 30, view.zoom));
          const frame = {
            ...f,
            seq: ++seq,
            moveX: input.moveX,
            moveY: input.moveY,
            weaponSlot: input.slot,
            buttons: input.take(),
          };
          const done = new Promise((resolve) => {
            next = resolve;
          });
          predictor.step(frame);
          ctx.transport.send(frame);
          await done;
          next = null;
          n++;
          if (n % 22 === 0 || ctx.snapshot.objective?.id !== id) await raf();
          if (
            age === 22 ||
            age === 354 ||
            age === 956 ||
            (age === 483 && id === 'Let the snow settle') ||
            (age === 125 && id === 'Wait for his keys') ||
            (age === 446 && id === 'Watch the play') ||
            (age === 840 && id === 'Wave the ambulance through') ||
            (age === 43 && id === 'Get out') ||
            (age < 22 && ctx.snapshot.objective?.id !== id)
          ) {
            await raf();
            await raf();
            await window.still(String(++shots).padStart(3, '0'), id, n, p.health);
          }
        }
        return { status: 'blocked', id: last, n, retries, shots };
      },
      { num, seed, skill },
    );
    note(JSON.stringify(result));
    console.log(mission, result);
  } catch (e) {
    note(String(e));
    console.error(mission, String(e).slice(0, 380));
  } finally {
    note('errors', JSON.stringify(session.errors().slice(0, 4)).slice(0, 720));
    await session.close();
  }
}
