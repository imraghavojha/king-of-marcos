// Rides along in a real mission. The mission's own pilot plays; everything before the ride runs without drawing, then the game takes
// over in real time and the vehicle is photographed from the player's camera and from outside.
// node tools/models/vehicles/rides.mjs <mission 2|4|5|11|13> <out folder> "<seconds>:<view>,..." [--ride 1] [--query "tier=low"]
//   seconds count from boarding. `hit` instead of seconds waits until the host shoves a parked car, then takes three pictures of it. Views: chase, side, front, rear, wheel, high, or x/y/z metres from the car, looking at it.
//   --engine ram|siegeTower|trebuchet|ballista|mantlet with --from: no ride, watches the army's nearest machine of that kind instead.
//   --probe file.js runs in the page once the ride has begun.
//   --from "Objective" starts the clock at an objective instead of at boarding. --size 1280x720
// Prints how far each wheel sank into the ground or hung above it during the whole ride.
import { mkdir, readFile } from 'node:fs/promises';
import { CAMPAIGN } from '../../../content/missions/index.ts';
import { arguments_, open } from '../../bench/page.mjs';

const args = arguments_(), [num, out, plan] = process.argv.slice(2), mission = CAMPAIGN[Number(num) - 1], early = Number(num) <= 5;
const VIEWS = { chase: null, side: [-6.5, 1.3, 0], front: [-2.6, 1.3, -6.2], rear: [2.6, 1.5, 6.4], wheel: [-2.7, 0.6, -3.2], high: [-5, 5, 6] };
const shots = plan.split(',').map((s) => { const [at, view] = s.split(':'); return { at: at === 'hit' ? at : Number(at), view, eye: view in VIEWS ? VIEWS[view] : view.split('/').map(Number) }; });
await mkdir(out, { recursive: true });
const session = await open({ query: `play&mission=${mission}&seed=${args.seed ?? (num === '2' ? 2 : 1)}&${args.query ?? 'tier=high'}`, size: args.size ?? '1280x720', ready: 90_000 }), { page } = session;
page.on('console', (m) => { if (m.text().startsWith('RIDE')) console.log(m.text()); });
try {
  const boarded = await page.evaluate(async ({ early, from, engine }) => {
    const game = window.__game, { ctx, input, view } = game, raf = () => new Promise(requestAnimationFrame);
    game.pause(true); while (!ctx.snapshot) await raf();
    const { mission: m, world } = ctx.level, seed = Number(ctx.params.get('seed')); let think;
    if (early) { const { pilot } = await import('/tests/missions/opening-pilot.ts'); think = pilot(m, 1, seed, world); }
    else { const { pilot } = await import('/tests/missions/c-pilot.ts'), { navigator } = await import('/tests/missions/c-path.ts'), bot = pilot(m, 1, seed, true, world, navigator(world)); think = (s) => bot.input(s, 0); game.modules.push({ name: 'rides', events(events) { for (const e of events) if (e.type === 'mission') bot.signal(e.phase); } }); }
    const channel = new MessageChannel(), pump = () => new Promise((done) => { channel.port1.onmessage = done; channel.port2.postMessage(0); }), draw = ctx.draw, started = performance.now(); ctx.draw = () => {};
    let ticks = 0; const ready = () => { const s = ctx.snapshot; if (engine) return s.objective?.id === from; return from ? s.objective?.id === from && s.players[0].vehicle !== null : s.players[0].vehicle !== null; };
    // The same input number each time: the game's own count then still fits when it takes over.
    while (!ready() && ctx.snapshot.objective && ticks < 30000 && performance.now() - started < 200_000) {
      const s = ctx.snapshot, f = think(s); ctx.transport.send({ ...f, seq: s.players[0].ackSeq, moveX: Math.round(f.moveX * 127) / 127, moveY: Math.round(f.moveY * 127) / 127 }); view.yaw = f.yaw;
      while (ctx.snapshot === s) await pump(); if (++ticks % 400 === 0) await raf();
    }
    // Flashes and blasts only burn out while the renderer draws, so clear the ones it never saw.
    const { render } = await import('/src/client/render/api.ts'); for (const light of render.lights.all) if (light.life < Infinity) light.remove();
    ctx.draw = draw; const vehicles = game.modules.find((q) => q.name === 'vehicles'), car = () => vehicles.cars.get(ctx.snapshot.players[0].vehicle), wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x));
    const ride = (window.__ride = { car: null, eye: null, look: 0.8, seconds: 0, deep: {}, tilt: [0, 0], frames: 0 }); let was = 0, tick = -1;
    const siege = (await import('/src/client/vehicles/api.ts')).vehicles;
    if (!car() && !engine) return { ready: ready(), ticks, objective: ctx.snapshot.objective?.id ?? 'none', wall: performance.now() - started };
    if (!engine) { const y = car(); view.yaw = Math.atan2(-y.forward.x, -y.forward.z); view.pitch = -0.14; }
    const first = game.modules[0], update = first.update, p = new game.THREE.Vector3();
    first.update = (dt, c) => {
      const s = ctx.snapshot, now = car() ?? ride.car; for (const c of s.parked ?? []) { const old = ctx.previous?.parked?.find((q) => q.id === c.id) ?? world.lot?.bodies.get(c.id)?.home; if (old && Math.hypot(c.x - old.x, c.z - old.z) > 0.04 && !ride.hit) ride.hit = c.id; } ride.car = now; ride.seconds += dt;
      if (s.tick !== tick) {
        tick = s.tick; const f = think(s), yaw = now && s.players[0].vehicle !== null ? Math.atan2(-now.forward.x, -now.forward.z) : f.yaw;
        input.scripted = { moveX: f.moveX, moveY: f.moveY, yaw: wrap(yaw - view.yaw) * 0.16, pitch: (-0.14 - view.pitch) * 0.2 }; input.release(was & ~f.buttons); input.press(f.buttons & ~was); was = f.buttons; input.select(f.weaponSlot);
      }
      const spot = ride.watch && ride.hit ? s.parked.find((q) => q.id === ride.hit) : null;
      if (spot) { const [x, y, z] = ride.watch, a = ride.way ??= now.forward.clone(); c.camera.position.set(spot.x - a.z * x - a.x * z, spot.y + y, spot.z + a.x * x - a.z * z); c.camera.lookAt(spot.x, spot.y + 0.6, spot.z); c.camera.fov = 50; c.camera.updateProjectionMatrix(); c.camera.updateMatrixWorld(); }
      else if (engine && ride.eye) { const me = s.players[0].position, far = (q) => Math.hypot(q.position[0] - me[0], q.position[2] - me[2]), t = siege.machines.filter((q) => q.kind === engine).sort((a, b) => far(a) - far(b))[0]; if (t) { ride.machine = t; const [x, y, z] = ride.eye, yaw = 2 * Math.atan2(t.rotation[1], t.rotation[3]), a = [-Math.sin(yaw), -Math.cos(yaw)]; c.camera.position.set(t.position[0] - a[1] * x - a[0] * z, t.position[1] + y, t.position[2] + a[0] * x - a[1] * z); c.camera.lookAt(t.position[0], t.position[1] + (engine === 'siegeTower' ? 5 : engine === 'trebuchet' ? 3 : 1), t.position[2]); c.camera.fov = 55; c.camera.updateProjectionMatrix(); c.camera.updateMatrixWorld(); } }
      else if (now && ride.eye) { const [x, y, z] = ride.eye, a = now.forward; c.camera.position.set(now.position.x - a.z * x - a.x * z, now.position.y + y, now.position.z + a.x * x - a.z * z); c.camera.lookAt(now.position.x, now.position.y + ride.look, now.position.z); c.camera.fov = 45; c.camera.updateProjectionMatrix(); c.camera.updateMatrixWorld(); }
      return update.call(first, dt, c);
    };
    game.modules.push({ name: 'rides, measuring', update() {
      const now = ride.car; if (!now || now.kind === 'glassBoat') return; ride.frames++; const e = now.body.elements; ride.tilt = [Math.max(ride.tilt[0], Math.abs(Math.asin(e[9]))), Math.max(ride.tilt[1], Math.abs(Math.asin(e[1])))];
      now.spec.wheels.forEach((w) => { const i = now.part(w.name); if (i < 0) return; p.set(...now.model.parts[i].pivot).applyMatrix4(now.partMatrix(i)); const gap = p.y - w.radius - world.groundHeight(p.x, p.z, p.y + 0.4, true), d = (ride.deep[w.name] ??= []); d.push(gap); });
    } });
    game.pause(false); return { ready: true, ticks, kind: engine ?? car().kind, objective: ctx.snapshot.objective?.id, wall: Math.round(performance.now() - started) };
  }, { early, from: args.from ?? null, engine: args.engine ?? null });
  console.log('RIDE', mission, JSON.stringify(boarded)); if (!boarded.kind) throw Error('never boarded');
  if (args.probe) await page.evaluate(`(async () => { const game = window.__game; ${await readFile(args.probe, 'utf8')} })()`);
  let n = 0;
  for (const { at, view, eye } of shots) {
    if (at === 'hit') {
      await page.evaluate((e) => { window.__ride.hit = 0; window.__ride.way = null; window.__ride.watch = e; }, eye ?? [-5, 2, 4]); await page.waitForFunction(() => window.__ride.hit, null, { timeout: 90_000 });
      for (let k = 0; k < 3; k++) { await page.screenshot({ path: `${out}/${String(n++).padStart(2, '0')}-hit.png` }); console.log('RIDE hit', await page.evaluate(() => { const { ctx } = window.__game, id = window.__ride.hit, c = ctx.snapshot.parked.find((q) => q.id === id), h = ctx.level.world.lot.bodies.get(id).home, shown = window.__game.modules.find((m) => m.name === 'vehicles').spot(id)?.at; return `row ${id} moved ${Math.hypot(c.x - h.x, c.z - h.z).toFixed(2)} m, drawn ${Math.hypot(shown.x - c.x, shown.z - c.z).toFixed(2)} m from the host's place, health ${c.health.toFixed(0)}, burn ${c.burn}, our ${window.__ride.car.kind} ${window.__ride.car.speed.toFixed(1)} m/s`; })); }
      await page.evaluate(() => { window.__ride.watch = null; }); continue;
    }
    await page.waitForFunction(([t]) => window.__ride.seconds >= t, [Math.max(0, at - (eye ? 0.45 : 0))], { timeout: 120_000 }); await page.evaluate((e) => { window.__ride.eye = e; }, eye);
    if (eye) await page.waitForFunction(([t]) => window.__ride.seconds >= t, [at], { timeout: 60_000 });
    await page.screenshot({ path: `${out}/${String(n++).padStart(2, '0')}-${at}s-${view.replaceAll('/', '_')}.png` });
    console.log('RIDE', at, view, await page.evaluate(() => { const { ctx } = window.__game, c = window.__ride.car, e = window.__ride.machine; if (!c) return `${ctx.snapshot.objective?.id} | ${e ? `${e.kind} windup ${e.windup?.toFixed(2) ?? '-'} pushing ${e.pushing} health ${e.health}` : 'no such machine'}`; return `${ctx.snapshot.objective?.id} | ${c.kind} ${c.speed.toFixed(1)} m/s health ${(c.health * 100).toFixed(0)}%`; }));
    await page.evaluate(() => { window.__ride.eye = null; });
  }
  console.log('RIDE wheels (cm, below ground is negative)', await page.evaluate(() => { const r = window.__ride, at = (l, q) => { const s = [...l].sort((a, b) => a - b); return Math.round(s[Math.floor((s.length - 1) * q)] * 100); }; return Object.entries(r.deep).map(([k, l]) => `${k} worst ${at(l, 0)} p5 ${at(l, 0.05)} median ${at(l, 0.5)} p95 ${at(l, 0.95)}`).join(' | ') + ` | most pitch ${(r.tilt[0] * 57.3).toFixed(1)}° roll ${(r.tilt[1] * 57.3).toFixed(1)}° over ${r.frames} frames`; }));
} finally { console.log('RIDE errors', JSON.stringify(session.errors().slice(0, 4)).slice(0, 900)); await session.close(); }
