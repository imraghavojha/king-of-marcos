// Films the drive of content/missions/yard/road.ts from the driver's own camera, uninterrupted, 30 pictures a second, without sound, and writes down what
// body, lens and wheels do in every picture. Time is stepped by hand, so a busy machine gives the same film.
// node tools/vehicles/drive-film.mjs --name before [--out folder] [--mouse person|none] [--seconds 130] [--from 0 (metres; faster until there)] [--view side|front|bed] [--size 1280x720] [--query tier=high]
import { execFile } from 'node:child_process';
import { appendFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { promisify } from 'node:util';
import { arguments_, open } from '../bench/page.mjs';

const args = arguments_(), out = args.out ?? 'refs/shots/driving', name = args.name ?? 'try', size = args.size ?? '1280x720', [width, height] = size.split('x').map(Number), raw = `/tmp/driving-${process.pid}.h264`;
mkdirSync(out, { recursive: true });
const started = Date.now(), say = (t) => console.error(((Date.now() - started) / 1000).toFixed(0).padStart(4), t);
let alarm;
// Three friends on board: the message that starts the simulation gets them.
const before = (page) => page.addInitScript(() => { const post = Worker.prototype.postMessage; Worker.prototype.postMessage = function (m, ...rest) { if (m?.type === 'start' && m.config?.players?.length === 1) m.config.players.push(...['aadin', 'mohit', 'dhruv'].map((character, i) => ({ id: i + 1, character, name: '' }))); return post.call(this, m, ...rest); }; });
const session = await open({ query: `play&mission=yard-road&seed=5&${args.query ?? 'tier=high'}`, size, before, ready: 150_000 });
try {
  alarm = setTimeout(() => { console.error('Took longer than allowed, stopped.'); process.kill(process.pid, 'SIGTERM'); }, Number(args.limit ?? 480) * 1000);
  const { page } = session; let pieces = Promise.resolve(); say('page is open');
  page.on('console', (m) => { if (m.type() === 'error' || m.text().startsWith('FILM')) say(m.text().slice(0, 300)); });
  await page.exposeFunction('__piece', (b) => { pieces = pieces.then(() => appendFileSync(raw, Buffer.from(b, 'base64'))); return pieces; });
  await page.waitForFunction(() => window.__game?.ctx.snapshot?.players[0].vehicle !== null, null, { timeout: 90_000 });
  const { rows, errors } = await page.evaluate(async (o) => {
    const { Driver } = await import('/content/missions/yard/road.ts'), g = window.__game, { ctx, view, input, THREE } = g, me = () => ctx.snapshot.players[0], cars = g.modules.find((m) => m.name === 'vehicles').cars, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    const truck = () => ctx.snapshot.vehicles.find((v) => v.id === me().vehicle), yawOf = (v) => 2 * Math.atan2(v.rotation[1], v.rotation[3]), driver = new Driver(), rows = [];
    input.scripted = { moveX: 0, moveY: 0, yaw: 0, pitch: 0 }; g.pause(true);
    // Shaders compile and houses load during the first pictures.
    const real = performance.now.bind(performance); g.pause(false); view.yaw = yawOf(truck()); view.pitch = -0.12;
    for (let calm = 0, last = real(), until = last + 45000; calm < 40 && last < until;) { await new Promise(requestAnimationFrame); const t = real(); calm = t - last < 120 ? calm + 1 : 0; last = t; }
    let fake = real(), sent = 0, told = -1, held = 0, moved = false, n = 0, frames = 0, failed = null, done = false, was = 0, metres = 0, still = 0; performance.now = () => fake;
    const send = ctx.transport.send.bind(ctx.transport); ctx.transport.send = (f) => { sent = f.seq; send(f); };
    const old = [];
    const drive = () => {
      const v = truck(); if (!v) return;
      if (ctx.snapshot.tick !== told) {
        told = ctx.snapshot.tick; const k = driver.next(v); metres = driver.metres; held = k.buttons; Object.assign(input.scripted, { moveX: k.x, moveY: k.y });
        input.release(was & ~held); input.press(held & ~was); was = held; old.push(yawOf(v)); still = metres > 1290 && Math.abs(v.driveSpeed ?? 0) < 0.6 ? still + 1 : 0;
      }
      // Somebody with a mouse sees the car turn a fifth of a second late and brings the view round behind it, not all of it at once.
      const late = old[Math.max(0, old.length - 7)]; if (o.mouse === 'person' && late !== undefined) input.scripted.yaw = Math.max(-0.045, Math.min(0.045, wrap(late - view.yaw) * 0.09));
    };
    const loop = () => { if (done) return; if (me().ackSeq >= sent || !sent) { drive(); fake += 1000 / 60; moved = true; frames++; } requestAnimationFrame(loop); };
    const draw = ctx.draw, canvas = ctx.renderer.domElement, parts = [], e = new THREE.Euler(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3();
    const film = new VideoEncoder({ error: (x) => { failed = String(x); }, output: (c) => { const u = new Uint8Array(c.byteLength); c.copyTo(u); let t = ''; for (let k = 0; k < u.length; k += 32768) t += String.fromCharCode(...u.subarray(k, k + 32768)); parts.push(window.__piece(btoa(t))); } });
    let found = null; for (const codec of ['avc1.64002a', 'avc1.4d002a', 'avc1.42002a']) for (const hardwareAcceleration of ['no-preference', 'prefer-software']) { const w = { codec, width: o.width, height: o.height, bitrate: 14e6, framerate: 30, avc: { format: 'annexb' }, hardwareAcceleration }; if (!found && (await VideoEncoder.isConfigSupported(w)).supported) found = w; } film.configure(found);
    const VIEWS = { side: [-6.5, 1.3, 0.4], front: [-2.6, 1.3, -6.2], bed: [1.6, 2.7, 5.2], low: [-3.4, 0.5, 2.6] };
    console.log('FILM rolls');
    await new Promise((end) => {
      ctx.draw = () => {
        if (!moved || done) return; moved = false; if (frames % 2 || failed) { if (failed) { done = true; end(); } return; }
        if (metres < o.from) return;
        const v = truck(), car = v && cars.get(v.id), cam = ctx.camera;
        if (car && VIEWS[o.view]) { const [x, y, z] = VIEWS[o.view], a = car.forward; cam.position.set(car.position.x - a.z * x - a.x * z, car.position.y + y, car.position.z + a.x * x - a.z * z); cam.lookAt(car.position.x, car.position.y + 0.8, car.position.z); cam.fov = 50; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
        draw();
        const frame = new VideoFrame(canvas, { timestamp: Math.round(n * 1e6 / 30) }); film.encode(frame, { keyFrame: n % 60 === 0 }); frame.close();
        if (car) {
          car.body.decompose(p, q, s); up.set(0, 1, 0).applyQuaternion(q); const f = car.forward, side = [-f.z, f.x], nose = new THREE.Vector3(0, 0, -1).applyQuaternion(q), r3 = (x) => +x.toFixed(4);
          const wheels = car.spec.wheels.map((w) => { const i = car.part(w.name); if (i < 0) return 0; const c = new THREE.Vector3(...car.model.parts[i].pivot), hung = c.clone().applyMatrix4(car.body).y; c.applyMatrix4(car.partMatrix(i)); return r3(c.y - hung); });
          rows.push({ t: r3(n / 30), what: driver.what, m: metres, v: r3(v.driveSpeed ?? 0), slip: r3(v.slip ?? 0), steer: r3(v.steer), yaw: r3(Math.atan2(-f.x, -f.z)), roll: r3(Math.asin(Math.max(-1, Math.min(1, up.x * side[0] + up.z * side[1]))) * 57.2958), pitch: r3(Math.asin(nose.y) * 57.2958), heave: r3(p.y - car.position.y), y: r3(car.position.y), wheels,
            cam: { back: r3(Math.hypot(cam.position.x - car.position.x, cam.position.z - car.position.z)), up: r3(cam.position.y - car.position.y), yaw: r3(view.yaw), off: r3(wrap(view.yaw - Math.atan2(-f.x, -f.z)) * 57.2958), roll: r3(e.setFromQuaternion(cam.quaternion, 'YXZ').z * 57.2958), pitch: r3(e.x * 57.2958), fov: r3(cam.fov) }, health: r3(v.health), aboard: v.occupants.length, wet: r3(ctx.environment.wetness), at: car.position.toArray().map(r3) });
        }
        if (n++ % 150 === 0) console.log('FILM', n, driver.what, metres, 'm, waiting for the encoder', film.encodeQueueSize);
        if (n / 30 >= o.seconds || still > 75) { done = true; end(); }
      };
      requestAnimationFrame(loop);
    });
    await film.flush(); await Promise.all(parts); return { rows, errors: failed };
  }, { width, height, seconds: Number(args.seconds ?? 130), mouse: args.mouse ?? 'person', view: args.view ?? 'driver', from: Number(args.from ?? 0) });
  await pieces; writeFileSync(`${out}/${name}.json`, JSON.stringify(rows));
  await promisify(execFile)('ffmpeg', ['-y', '-loglevel', 'error', '-r', '30', '-i', raw, '-c', 'copy', '-movflags', '+faststart', `${out}/${name}.mp4`]);
  say(`${name}: ${rows.length} pictures; ${errors ?? 'packed'}; errors: ${JSON.stringify(session.errors().slice(0, 5))}`);
} finally { clearTimeout(alarm); await session.close(); rmSync(raw, { force: true }); }
process.stdout.write('', () => process.exit(0));
