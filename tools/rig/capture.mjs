import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

export async function capture(page, file, tape, fixture, log) {
  const cdp = await page.context().newCDPSession(page),
    pts = [];
  const ff = spawn(
    'ffmpeg',
    [
      '-v',
      'error',
      '-y',
      '-f',
      'image2pipe',
      '-framerate',
      '30',
      '-vcodec',
      'mjpeg',
      '-i',
      '-',
      '-pix_fmt',
      'yuv420p',
      '-vcodec',
      'libx264',
      '-threads',
      '2',
      '-preset',
      'veryfast',
      '-bf',
      '0',
      '-crf',
      '23',
      '-maxrate',
      '4200k',
      '-bufsize',
      '6000k',
      '-f',
      'h264',
      file + '.h264',
    ],
    { stdio: ['pipe', 'ignore', 'inherit'] },
  );
  const done = once(ff, 'close');
  let rolling = false;
  await page.exposeFunction('__rolling', () => {
    rolling = true;
  });
  cdp.on('Page.screencastFrame', ({ metadata, data, sessionId }) => {
    void cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
    const stamp = Math.round(metadata.timestamp * 1e6);
    if (rolling && stamp > (pts.at(-1) ?? 0)) {
      pts.push(stamp);
      ff.stdin.write(Buffer.from(data, 'base64'));
    }
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 86, maxWidth: 1280, maxHeight: 800 });
  try {
    const duration = Number(process.env.RIG_SECONDS ?? (fixture.duration ?? 60000) / 1000) * 1000;
    const cadence = process.env.RIG_CADENCE ?? (fixture.rows ? 'recorded' : 'native');
    const data = await page.evaluate(
      async ({ tape, fixture, duration, cadence }) => {
        const { ctx, view, predictor, THREE, input } = window.__game,
          draw = ctx.draw,
          canvas = input.canvas;
        const world = ctx.level.world,
          actor = window.__rigActors.get(0),
          rest = [...actor.rig.rest],
          parent = actor.rig.parent;
        let start = performance.now();
        const frames = [],
          events = [],
          applied = [],
          boxes = {};
        const meta = {
          cadence,
          url: location.href,
          window: [outerWidth, outerHeight, innerWidth, innerHeight, devicePixelRatio],
          canvas: [canvas.width, canvas.height],
          tier: ctx.tier,
        };
        const camera = new THREE.Vector3(),
          matrix = new THREE.Matrix4(),
          q = new THREE.Quaternion(),
          bone = new THREE.Vector3();
        const eventsModule = window.__game.modules.find((m) => m.name === 'characters'),
          original = eventsModule.events;
        eventsModule.events = function (list, ...args) {
          for (const e of list) if (e.type === 'body' && e.player) events.push([performance.now() - start, e]);
          return original.call(this, list, ...args);
        };
        function turn(x, y = 0) {
          window.dispatchEvent(new MouseEvent('mousemove', { movementX: x, movementY: y }));
        }
        if (fixture.yaw != null) {
          const d = view.yaw - fixture.yaw;
          turn(Math.round(Math.atan2(Math.sin(d), Math.cos(d)) / 0.0021), Math.round((view.pitch - (fixture.pitch ?? view.pitch)) / 0.0021));
          await new Promise((r) => setTimeout(r, 750));
        }
        let held = '',
          i = 0,
          move;
        const intervals =
          cadence === 'recorded'
            ? fixture.rows
                .filter((row) => row[1] === 'picture')
                .slice(1)
                .map((r) => r[2])
            : cadence === 'uneven'
              ? [33, 67, 25, 83, 42, 50, 67, 33]
              : cadence === '60'
                ? [1000 / 60]
                : null;
        const loop = ctx.renderer.getAnimationLoop?.();
        if (intervals?.length) {
          if (!loop) throw Error('Renderer cannot pace pictures');
          let next = 0,
            n = 0;
          await ctx.renderer.setAnimationLoop((...args) => {
            const now = performance.now();
            if (now + 1 < next) return;
            if (now > next + 100) next = now;
            next += intervals[n++ % intervals.length];
            loop(...args);
          });
        }
        await window.__rolling();
        start = performance.now();
        function deliver(canvas, row) {
          const [, kind, a, b] = row;
          if (kind === 'mouse') window.dispatchEvent(new MouseEvent('mousemove', { movementX: a, movementY: b }));
          if (kind === 'key') window.dispatchEvent(new KeyboardEvent(b ? 'keydown' : 'keyup', { code: a }));
          if (kind === 'button') (b ? canvas : window).dispatchEvent(new MouseEvent(b ? 'mousedown' : 'mouseup', { button: a }));
          if (kind === 'wheel') window.dispatchEvent(new WheelEvent('wheel', { deltaY: a }));
          if (kind === 'clear') window.dispatchEvent(new Event('blur'));
        }
        function hand() {
          const t = performance.now() - start;
          if (fixture.rows) {
            while (i < fixture.rows.length && t >= fixture.rows[i][0]) {
              const row = fixture.rows[i++];
              deliver(canvas, row);
              if (row[1] !== 'picture' && row[1] !== 'tick') applied.push([t, ...row.slice(1)]);
            }
            return;
          }
          while (i < tape.length && t >= tape[i][0]) {
            const [at, next, degrees, ms] = tape[i++];
            for (const key of new Set(held + next)) {
              if (held.includes(key) === next.includes(key)) continue;
              const down = next.includes(key);
              if (key === '?') (down ? canvas : window).dispatchEvent(new MouseEvent(down ? 'mousedown' : 'mouseup', { button: 2 }));
              else
                window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code: { '!': 'ShiftLeft', '^': 'Space' }[key] ?? 'Key' + key }));
            }
            held = next;
            applied.push([t, next]);
            if (degrees) move = { at, ms, x: (degrees * Math.PI) / 180 / 0.0021, done: 0 };
          }
          if (move) {
            const x = Math.round(move.x * Math.min(1, (t - move.at) / move.ms));
            if (x !== move.done) {
              turn(x - move.done);
              applied.push([t, held, x - move.done]);
              move.done = x;
            }
          }
        }
        const timer = setInterval(hand, 9);
        const round = (v) => Math.round(v * 1e5) / 1e5;
        meta.start = performance.timeOrigin + start;
        await new Promise((resolve, reject) => {
          const alarm = setTimeout(() => reject(Error('No pictures or lost focus')), duration + 10000);
          ctx.draw = () => {
            const begin = performance.now();
            draw();
            try {
              if (!input.active) throw Error('Lost pointer lock');
              const t = performance.now() - start;
              const p = predictor.current,
                body = actor.flesh?.body?.body,
                local = ctx.local.position;
              const [x, y, z] = local;
              const bones = [],
                near = [];
              for (let i = 0; i < 28; i++) {
                matrix.fromArray(actor.skeleton.boneMatrices, 16 * i).premultiply(actor.group.matrixWorld);
                bone.fromArray(rest, 3 * i).applyMatrix4(matrix);
                q.setFromRotationMatrix(matrix).normalize();
                bones.push(...bone.toArray().map(round), ...q.toArray().map(round));
              }
              for (const j of world.around(x, z, 2.2)) {
                const b = world.boxes[j],
                  p = b.panel,
                  [a, , c] = p.center;
                if (b.maxY < y - 0.35 || b.minY > y + 2.6 || Math.hypot(a - x, c - z) > 2.2 + Math.hypot(...p.half) || !world.active(j)) continue;
                near.push(j);
                boxes[j] ??= [p.center, p.half, b.c, b.s, b.cp, b.sp, p.kind, p.opening];
              }
              const soldiers = [],
                s = ctx.snapshot.soldiers;
              for (let i = 0; i < s.count; i++)
                if (Math.hypot(s.x[i] - x, s.z[i] - z) < 6) soldiers.push([s.id[i], s.x[i], s.y[i], s.z[i], s.pose?.[i], s.flags[i]]);
              for (const car of world.lot?.near(x, z) ?? []) {
                const b = car.state;
                if (Math.hypot(b.x - x, b.z - z) > 6) continue;
                car.hulls.forEach((h, k) => {
                  const d = (h.back + h.front) / 2,
                    id = 'car' + b.id + '.' + k + '.' + b.x + '.' + b.z + '.' + b.yaw;
                  near.push(id);
                  boxes[id] ??= [
                    [b.x + d * car.s, b.y + (h.bottom + h.top) / 2, b.z + d * car.c],
                    [h.width, (h.top - h.bottom) / 2, (h.back - h.front) / 2],
                    car.c,
                    car.s,
                    1,
                    0,
                    'car',
                  ];
                });
              }
              const eye = ctx.camera.getWorldPosition(camera).toArray();
              frames.push({
                t,
                start: begin - start,
                ids: window.__picture?.(),
                submit: t - (begin - start),
                tick: ctx.snapshot.tick,
                keys: held,
                down: actor.animator?.going?.down ? Array.from(actor.animator.going.down) : undefined,
                soldiers,
                pace: ctx.film?.pace,
                stroll: p.stroll,
                people: ctx.snapshot.people?.filter((u) => Math.hypot(u.position[0] - x, u.position[2] - z) < 5).map((u) => u.position),
                pos: [...p.position],
                vel: [...p.velocity],
                local: [...local],
                yaw: view.yaw,
                stance: p.stance,
                aim: p.aiming,
                hp: p.health,
                floor: p.floored,
                body: body?.state,
                weight: body?.weight,
                eye,
                fov: ctx.camera.fov,
                film: ctx.film?.active,
                visible: actor.group.visible,
                near,
                bones,
              });
              if (frames.length === 1 || frames.length % 300 === 0)
                console.log('RIG', t, frames.length, p.position.join(','), view.yaw, p.health, body?.state);
              if (t >= duration) {
                if (intervals?.length) void ctx.renderer.setAnimationLoop(loop);
                ctx.draw = draw;
                clearTimeout(alarm);
                clearInterval(timer);
                resolve();
              }
            } catch (e) {
              ctx.draw = draw;
              clearTimeout(alarm);
              clearInterval(timer);
              reject(e);
            }
          };
        });

        return { meta, rest, parent, tape, applied, events, boxes, frames };
      },
      { tape, fixture, duration, cadence },
    );
    await cdp.send('Page.stopScreencast');
    for (let i = 0; i < pts.length; i++) pts[i] -= Math.round(data.meta.start * 1000);
    log('frames', data.frames.length, pts.length, data.meta);
    writeFileSync(file + '.json.gz', gzipSync(JSON.stringify({ ...data, pts }), { level: 1 }));
  } finally {
    ff.stdin.end();
    const [status] = await done;
    if (status !== 0) throw Error('Film encoder failed');
  }
}
