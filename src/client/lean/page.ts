/**
 * The slice that proves the lean renderer: mission 1 around the car park, with the real simulation, prediction and camera.
 * lean.html?mission=01-quiet-hours[&men=300][&inputs=file.json&from=5250][&size=960x540][&freeze]
 */
import type { PlayerState, SoldierView, Snapshot, Vec3 } from '../../shared/types.ts';
import { UNITS } from '../../shared/constants.ts';
import { HOUSES } from '../../shared/look.ts';
import { openAssets } from '../core/assets.ts';
import { ChaseCamera } from '../core/camera.ts';
import { Input } from '../core/input.ts';
import { applyDamage, loadLevel } from '../core/level.ts';
import { Predictor } from '../core/predict.ts';
import { soloTransport } from '../core/solo.ts';
import { Ranks } from './men.ts';
import { LeanRenderer, type Knobs, type LeanFrame, type Light, type Player } from './renderer.ts';

const params = new URLSearchParams(location.search), canvas = document.querySelector<HTMLCanvasElement>('#game')!, say = document.querySelector<HTMLElement>('#say')!, TICK = 1 / 30;
interface Taken { sunDirection: number[]; sun: number[]; up: number[]; side: number[]; down: number[]; settled: number[]; gain: number[]; fogColor: number[]; fogDensity: number; fogHeight: number; haze: number; mist: number[] | null; exposure: number }

/** The full renderer's numbers for this hour, in the few terms the lean one has. */
function lightFrom(t: Taken, base: number, exposure: number): Light {
  // The full renderer counts part of a clouded sky as a key light from above, takes some blue out of it and balances its white at the end.
  const by = (a: number[], k: number): number[] => a.map((v, i) => v * k * t.gain[i] * (a === t.sun || a === t.fogColor ? 1 : t.settled[i] / Math.max(t.up[i], 1e-6))), sky = 1 / Math.PI, open = (t.up[0] + t.up[1] + t.up[2]) / 3 / Math.PI;
  // With a low sun the full renderer lets the light from all around step back, so that everything has a bright and a dark side.
  const low = Math.max(0, 1 - Math.abs(t.sunDirection[1] - 0.06) / 0.3) * Math.min(1, t.sun[1] / 5000), soft = 1 - low * 0.62, haze = by(t.fogColor, 1 - low * 0.55).map((v, i) => v + t.sun[i] * t.gain[i] * 0.006);
  return { sunDirection: t.sunDirection, sun: by(t.sun, sky), skyUp: by(t.up, sky * soft), skySide: by(t.side, sky * soft * 0.8), bounce: by(t.up, sky * 0.12).map((v, i) => v + t.sun[i] * sky * 0.02), fog: haze, fogSun: haze.map((v, i) => v + t.sun[i] * t.gain[i] * 0.03), air: [(t.fogDensity + t.haze) * (1 - low * 0.35), 1 / Math.max(t.fogHeight, 5), base, t.mist ? t.mist[0] * 0.35 : 0], exposure, skyGain: exposure / t.exposure, night: open * 6, wind: 0.6, haze: [...haze.map((v) => { const c = v * exposure; return c / (c + 0.155) * 1.019; }), Math.min(0.85, (t.fogDensity + t.haze) * 90)] };
}

/** More men than the mission has, so that the crowd asked for is there: files that march round the car park, and groups that stand about. */
function crowd(count: number, at: Vec3, ground: (x: number, z: number) => number, blocked: (x: number, z: number) => boolean) {
  const men = Array.from({ length: count }, (_, i) => {
    const file = i % 5 < 3, ring = 13 + (i % 17) * 2.1, a = i * 2.39996; return { file, ring, a, speed: file ? 1.25 / ring * (i % 2 ? 1 : -1) : 0, unit: UNITS.indexOf((['spearman', 'manAtArms', 'levy', 'crossbowman', 'knight', 'sergeant'] as const)[i % 6]), look: ((i % HOUSES.length) << 10) | ((i * 37) & 1023), x: 0, z: 0, y: 0, yaw: 0, still: false };
  });
  return (view: SoldierView, time: number): SoldierView => {
    const n = view.count + count, grow = <T extends Uint8Array | Uint16Array | Float32Array>(a: T): T => { const b = new (a.constructor as new (n: number) => T)(n); b.set(a.subarray(0, view.count) as never); return b; };
    const out: SoldierView = { count: n, id: grow(view.id), unit: grow(view.unit), anim: grow(view.anim), phase: grow(view.phase), x: grow(view.x), y: grow(view.y), z: grow(view.z), yaw: grow(view.yaw), look: grow(view.look), flags: grow(view.flags) };
    men.forEach((m, k) => {
      const i = view.count + k, a = m.a + time * m.speed, x = at[0] + Math.cos(a) * m.ring * 1.25, z = at[2] + Math.sin(a) * m.ring; if (!m.x && blocked(x, z)) { m.a += 0.37; return; } if (!m.x || (k + Math.round(time * 30)) % 6 === 0) { m.still = blocked(x, z); m.y = ground(x, z); }
      if (!m.still || !m.x) { m.x = x; m.z = z; m.yaw = m.file ? Math.atan2(Math.sin(a) * 1.25 * Math.sign(m.speed), -Math.cos(a) * Math.sign(m.speed)) : m.a * 3; }
      out.id[i] = 40000 + k; out.unit[i] = m.unit; out.look[i] = m.look; out.anim[i] = m.file && !m.still ? 1 : 0; out.x[i] = m.x; out.y[i] = m.y; out.z[i] = m.z; out.yaw[i] = m.yaw;
    });
    return out;
  };
}

/** Which baked pose the player is in, and how far through it. */
class Walk {
  private cycle = 0; private last: Vec3 | null = null; private speed = 0; private yaw = 0;
  update(lean: LeanRenderer, s: PlayerState, shown: Vec3, view: ChaseCamera, dt: number): Player {
    const { poses } = lean.player, d = this.last ? Math.hypot(shown[0] - this.last[0], shown[2] - this.last[2]) : 0, vx = this.last ? shown[0] - this.last[0] : 0, vz = this.last ? shown[2] - this.last[2] : 0; this.last = [...shown]; this.speed += (d / Math.max(dt, 1e-3) - this.speed) * (1 - Math.exp(-dt * 12));
    const forward = -Math.sin(view.yaw) * vx - Math.cos(view.yaw) * vz, back = forward < -0.3 * d, name = s.stance === 'dead' || s.stance === 'downed' ? 'deathBack' : s.stance === 'crouch' ? (this.speed > 0.4 ? 'sneak' : 'crouch') : s.stance === 'air' ? 'fall' : this.speed < 0.35 ? 'stand' : back ? (this.speed > 2.4 ? 'backRun' : 'back') : this.speed < 1.9 ? 'walk' : this.speed < 3.6 ? 'jog' : this.speed < 5.8 ? 'run' : 'sprint';
    const pose = poses[`${name}/${s.aiming ? 'high' : 'low'}`] ?? poses[name] ?? poses['stand/low']; this.cycle = pose.stride ? this.cycle + d / Math.abs(pose.stride) : pose.loop ? this.cycle + dt / pose.seconds : Math.min(1, this.cycle + dt / pose.seconds); if (pose.loop) this.cycle -= Math.floor(this.cycle);
    const side = d > 0.02 && name !== 'stand' ? Math.atan2(-vx * (back ? -1 : 1), -vz * (back ? -1 : 1)) - view.yaw : 0; this.yaw += (Math.max(-0.8, Math.min(0.8, Math.atan2(Math.sin(side), Math.cos(side)))) * 0.6 - this.yaw) * (1 - Math.exp(-dt * 9));
    return { position: shown, yaw: view.yaw + this.yaw, pose: pose.first + (pose.loop ? Math.floor(this.cycle * pose.count) % pose.count : Math.round(this.cycle * (pose.count - 1))) };
  }
}

async function run(): Promise<void> {
  const began = performance.now(), marks: [string, number][] = [], step = (n: string): void => { marks.push([n, Math.round(performance.now() - began)]); say.textContent = n; };
  const mission = params.get('mission') ?? '01-quiet-hours', folder = params.get('data') ?? '/lean/', assets = await openAssets('low', params), knobs: Partial<Knobs> = {}, size = params.get('size')?.split('x').map(Number); if (size) [knobs.width, knobs.height] = size;
  for (const k of ['detail', 'trees', 'cards', 'men', 'menNear', 'cars', 'shadows'] as const) if (params.has(k)) knobs[k] = Number(params.get(k)) as never;
  const lean = new LeanRenderer(canvas, knobs), baked = async (p: string): Promise<ArrayBuffer> => { const r = await fetch(folder + p); if (!r.ok) throw new Error(`${p}: ${r.status}`); return r.arrayBuffer(); };
  const level = await loadLevel(mission, assets); step('town'); const { world } = level, config = { mission, campaign: {}, seed: Number(params.get('seed') ?? 1), players: [{ id: 0, character: 'raghav' as const, name: '' }] };
  const colours = [0xab995e, 0x65723f, 0x75603e, 0xb79c75, 0x67533d, 0x959051, 0xa76443, 0xbcae92, 0x52514e, 0xb7afa2, 0xb7896d, 0x796e68, 0x736454, 0x666563, 0x467972, 0xb8a691].map((c) => [16, 8, 0].map((s) => { const v = ((c >> s) & 255) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }));
  const [transport, taken] = await Promise.all([soloTransport(config, level), baked('light.json').then((b) => JSON.parse(new TextDecoder().decode(b)) as Taken), lean.load((p) => assets.buffer(p), baked, (x, z) => world.ground?.heightAt(x, z, 'terrain') ?? 0, (x, z) => colours[world.ground?.materialAt(x, z) ?? 0] ?? colours[0], step)]);
  const { start, yaw = 0 } = level.mission, light = lightFrom(taken, world.groundHeight(3560, -300) || start[1], Number(params.get('exposure') ?? 0.000173)), ranks = new Ranks(lean.men), predictor = new Predictor(world), camera = new ChaseCamera(), input = new Input(canvas), walk = new Walk(); camera.yaw = yaw;
  const fit = (): void => { const w = innerWidth * devicePixelRatio, h = innerHeight * devicePixelRatio, k = Math.min(1, Math.sqrt(1280 * 800 / (w * h))); canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); }; fit(); addEventListener('resize', fit);
  let now: Snapshot | null = null, before: Snapshot | null = null, extra: ReturnType<typeof crowd> | null = null, sent = 0, flying = 0, alpha = 0, rest = 0;
  const wanted = Number(params.get('men') ?? 0);
  transport.onSnapshot((s) => {
    flying--; before = now ?? s;
    if (wanted) { const here = s.soldiers.count; extra ??= crowd(Math.max(0, wanted - here), [3585, -32.6, -262], (x, z) => world.ground?.heightAt(x, z, 'ground') ?? 0, (x, z) => { const y = world.ground?.heightAt(x, z, 'ground') ?? 0; return world.groundHeight(x, z) > y + 0.5 || world.blocked(x, y + 0.3, z, 0.4, 1.3); }); s = { ...s, soldiers: extra(s.soldiers, s.tick * TICK) }; }
    now = s; const me = s.players[0]; if (me) predictor.answer(me);
  });
  transport.onEvents((e) => applyDamage(world, e));
  // Recorded inputs in place of a hand, tick for tick.
  const tape = params.has('inputs') ? (await (await fetch(params.get('inputs')!)).json() as { inputs: number[][] }).inputs : null, from = Number(params.get('from') ?? 0), turn = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
  const send = (predict: boolean): void => { const r = tape?.[Math.min(sent, tape.length - 1)], f = { seq: ++sent, moveX: r ? r[0] : input.moveX, moveY: r ? r[1] : input.moveY, yaw: r ? r[2] : camera.yaw, pitch: r ? r[3] : camera.pitch, buttons: r ? r[4] : input.take(), weaponSlot: r ? r[5] : input.slot }; if (predict) predictor.step(f); flying++; transport.send(f); };
  send(true); while (!now) await new Promise((r) => setTimeout(r, 5));
  while (sent < from) { for (let i = 0; i < 200 && sent < from; i++) send(false); while (flying > 0) await new Promise((r) => setTimeout(r, 4)); } if (tape && from) { const r = tape[Math.min(from, tape.length - 1)]; camera.yaw = r[2]; camera.pitch = r[3]; }
  predictor.current = null; predictor.answer((now as Snapshot).players[0]); step('simulation');

  const freeze = params.has('freeze'), lens = { fov: 60, position: { fromArray() {} }, roll: 0, yaw: 0, pitch: 0, rotation: { set(p: number, y: number, r: number) { lens.pitch = p; lens.yaw = y; lens.roll = r; } }, updateProjectionMatrix() {}, updateMatrixWorld() {} }, rows: number[][] = [], free = params.get('eye')?.split(',').map(Number); let look: number[] | undefined = free;
  const frame: LeanFrame = { eye: camera.position, yaw: 0, pitch: 0, roll: 0, fov: 60, time: 0, light, men: ranks, player: null }; let last = performance.now(), time = 0, first = true;
  const beat = (): void => {
    requestAnimationFrame(beat); const at = performance.now(), real = (at - last) / 1000, dt = Math.min(real, 0.1); last = at; time += dt;
    if (tape) { const r = tape[Math.min(sent, tape.length - 1)], k = 1 - Math.exp(-dt / 0.07); camera.yaw += turn(r[2] - camera.yaw) * k; camera.pitch += (r[3] - camera.pitch) * k; } else camera.turn(...input.poll(dt, camera.zoom));
    if (!freeze || first) { rest += dt; let n = 0; while (rest >= TICK && n < 4 && flying < 5) { send(true); rest -= TICK; n++; } if (n === 4 || flying >= 5) rest = Math.min(rest, TICK); alpha = Math.min(1, rest / TICK); }
    const s = now!, me = predictor.current; if (!me) return; const shown = predictor.show(dt, alpha) as Vec3, behind = Math.min(1, Math.max(0, alpha + sent - s.players[0].ackSeq));
    camera.update(dt, me, shown, world, lens as never, null); frame.eye = look ?? camera.position; frame.yaw = look ? look[3] : lens.yaw; frame.pitch = look ? look[4] : lens.pitch; frame.roll = look ? 0 : lens.roll; frame.fov = look ? 60 : lens.fov; frame.time = time; frame.player = walk.update(lean, me, shown, camera, dt);
    ranks.update(s.soldiers, (before ?? s).soldiers, behind, dt, frame.eye, frame.yaw, lean.knobs.men, lean.knobs.menNear); lean.draw(frame);
    if (first) { first = false; step('first picture'); say.remove(); }
    rows.push([Math.round((at - began) * 10) / 10, Math.round(real * 10000) / 10, Math.round((performance.now() - at) * 100) / 100, lean.draws, Math.round(lean.triangles), ranks.rows, s.tick]); if (rows.length > 40000) rows.splice(0, 20000);
  };
  Object.assign(window, { __lean: { lean, frame, light, rows, marks, ranks, predictor, camera, world, get snapshot() { return now; }, get sent() { return sent; }, look(at?: number[]) { look = at; } } }); beat();
}
run().catch((e: unknown) => { console.error(e); say.textContent = String(e); });
