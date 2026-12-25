// The simulation itself throws him: a grenade goes off, a car drives, a rider rides. Nothing is told by hand; what it says and where it puts him goes through the game's own hook.
import { spawnSync } from 'node:child_process';
import { Object3D, PerspectiveCamera } from 'three/webgpu';
import type { ClientContext } from '../../../src/client/core/context.ts';
import { Hook } from '../../../src/client/characters/physical/hook.ts';
import { J } from '../../../src/client/characters/physical/parts.ts';
import { Animator, type Shown } from '../../../src/client/characters/players/animator.ts';
import { cars } from '../../../src/shared/solid.ts';
import type { MovementWorld } from '../../../src/shared/movement.ts';
import type { PlayerState, SimEvent, Vec3 } from '../../../src/shared/types.ts';
import { explode } from '../../../src/sim/combat.ts';
import { Game } from '../../../src/sim/index.ts';
import { arena, config } from '../../../tests/sim/arenas.ts';
import { dice, ready } from './course.ts';
import { Picture, sheet } from './picture.ts';

export type Cause = 'blast' | 'car' | 'horse';
export interface Real { cause: Cause; /** Where it comes from, degrees: 0 from before him, 90 from his right, 180 from behind. */ from: number; told: string; floored: number; /** Highest ankle above the hips while he is in the body's hands, metres; the lower of both; when, and whether he was falling. */ one: number; both: number; at: number; when: string; /** Metres from the game at most, and the largest jump of a joint, cm. */ off: number; jump: number; health: number; lost: number }
export async function real(cause: Cause, from: number, seed = 1, o: { folder?: string; speed?: number; goes?: number; sheets?: string } = {}): Promise<Real> {
  const { rig, skin } = await ready(o.folder ?? 'assets/built/characters/players'); dice(); cars.on = process.env.CARS !== '0'; // the players' build has it off: there a car only shoves
  // He looks along -z. The thing comes from `a`.
  const a = from * Math.PI / 180, dx = Math.sin(a), dz = -Math.cos(a), START = 14, speed = o.speed ?? 40 / 3.6;
  const g = new Game(config(seed), { mission: arena({ setup: (cause === 'car' ? [{ vehicle: 'sedan', at: [dx * START, 0, dz * START], tag: 'car' }] : []) as never }), capacity: 32 }); g.tick();
  if (cause === 'horse') g.runtime.act({ spawn: { unit: 'cavalry', at: [dx * START, 0, dz * START], fixed: true, group: 'a' } });
  const h = new Hook(0, rig), an = new Animator(rig), mount = new Object3D(), flat = { groundHeight: () => 0 } as unknown as MovementWorld;
  let p: PlayerState = structuredClone(g.s.players[0]), before: Vec3 = [...p.position]; const s: Shown = { state: p, position: [...p.position], yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false };
  const ctx = { params: new URLSearchParams('body=2'), camera: new PerspectiveCamera(), world: flat, environment: { wetness: 0, snow: 0 }, level: null, snapshot: null } as unknown as ClientContext;
  for (let i = 0; i < 80 && !h.body; i++) { an.update(1 / 60, s, flat as never, null); h.update(1 / 60, ctx, an, s, mount); await new Promise((r) => setTimeout(r, 5)); }
  if (!h.body) throw new Error('the engine never came');
  h.body.body.logging = true; const out: Real = { cause, from, told: '', floored: 0, one: -9, both: -9, at: 0, when: '', off: 0, jump: 0, health: 0, lost: 0 }, m16 = new Float32Array(76 * 16), tiles: Picture[] = [], last = new Float32Array(84), old = new Float32Array(84); let went = START, hit = -1, drives = speed;
  const AT = 24; // ticks until the grenade goes off
  for (let n = 0, tick = 0; n < 60 * (cause === 'horse' ? 9 : 6); n++) {
    const t = n / 60; if (n % 2 === 0) {
      tick++; before = [...p.position]; const v = g.s.vehicles[0];
      if (cause === 'car' && v) { if (tick === 1) v.occupants = [9]; if (hit >= 0 && t > hit + 0.25) drives = Math.max(0, drives - 7 / 30); /* its driver brakes */ went -= drives / 30; const settle = g.world.settle; g.world.settle = () => { g.world.settle = settle; }; const yaw = Math.atan2(dx, dz); Object.assign(v, { position: [dx * (went + drives / 30), 0, dz * (went + drives / 30)], yaw, rotation: [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)], speed: drives, health: 300, driveSpeed: drives }); }
      if (cause === 'blast' && tick === AT) explode(g, [p.position[0] + dx * 3, 0.1, p.position[2] + dz * 3], 6, 'grenade' as never, 210, false, -1);
      g.input(0, { seq: tick + 2, moveX: 0, moveY: o.goes ?? 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }); const early = g.events.slice(), r = g.tick(), events = [...(cause === 'blast' && tick === AT ? early : []), ...r.events] as SimEvent[]; (ctx as { snapshot: unknown }).snapshot = r.snapshot; p = structuredClone(g.s.players[0]); if (p.floored) out.floored++;
      for (const e of events) { if (e.type === 'body' && e.player) { if (hit < 0) hit = t; out.told += `${e.what}/${e.cause} ${Math.hypot(e.push[0], e.push[2]).toFixed(1)} up ${e.push[1].toFixed(1)} t${e.ticks}; `; } h.event(e); }
    }
    const k = n % 2 ? 1 : 0.5; s.state = p; for (let i = 0; i < 3; i++) s.position[i] = before[i] + (p.position[i] - before[i]) * k;
    an.update(1 / 60, s, flat as never, null); mount.position.fromArray(an.mountPosition); mount.quaternion.fromArray(an.mountQuaternion); h.update(1 / 60, ctx, an, s, mount);
    const me = h.body, q = an.pose.p, c = Math.cos(an.yaw), sn = Math.sin(an.yaw); let e = 0; for (let j = 0; j < 28; j++) for (let r = 0; r < 3; r++) { const i = j * 3 + r, w = r === 1 ? s.position[1] + q[i] : r === 0 ? s.position[0] + q[j * 3] * c + q[j * 3 + 2] * sn : s.position[2] - q[j * 3] * sn + q[j * 3 + 2] * c; e = Math.max(e, Math.abs(w - 2 * last[i] + old[i])); old[i] = last[i]; last[i] = w; } if (n > 8) { if (process.env.JUMPS && e > 0.2) console.log('jump', (t - hit).toFixed(2), (e * 100).toFixed(0), me?.body.state, me?.rising.toFixed(2)); out.jump = Math.max(out.jump, e * 100); }
    if (me && (me.body.state === 'down' || me.rising >= 0)) { const l = q[J.footL * 3 + 1] - q[1], r = q[J.footR * 3 + 1] - q[1]; out.both = Math.max(out.both, Math.min(l, r)); if (Math.max(l, r) > out.one) { out.one = Math.max(l, r); out.at = t - hit; out.when = me.rising >= 0 ? 'rises' : 'falls'; } out.off = Math.max(out.off, Math.hypot(q[0], q[2])); }
    if (process.env.TRACE && me && hit >= 0 && n % 6 === 0) console.log((t - hit).toFixed(2), me.body.state, me.rising.toFixed(2), 'hips', q[1].toFixed(2), 'feet', q[J.footL * 3 + 1].toFixed(2), q[J.footR * 3 + 1].toFixed(2), 'chest', q[J.chest * 3 + 1].toFixed(2), 'floored', p.floored ?? 0, 'game', p.position.map((x) => x.toFixed(2)).join(), 'v', p.velocity.map((x) => x.toFixed(1)).join(), 'body', (s.position[0] + q[0] * c + q[2] * sn).toFixed(2), (s.position[2] - q[0] * sn + q[2] * c).toFixed(2));
    if (o.sheets && hit >= 0 && n % 6 === 0 && t < hit + 3.6) { const pic = new Picture(190, 150, [s.position[0], 0.7, s.position[2]], [Math.PI / 2 + 0.35, 0.16, 4]); pic.floor(() => 0, s.position[0], s.position[2], 4.5); rig.write(an.pose, m16); pic.skin(skin, m16, s.position as never, an.yaw); tiles.push(pic); }
    if (hit >= 0 && t > hit + 4.2) break;
  }
  if (process.env.LOG && h.body) console.log(cause, from, h.body.body.log.map((l) => `${l.t.toFixed(2)} ${l.what}`).join('; '));
  if (o.sheets && tiles.length) { const x = sheet(tiles, 9); spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${x.width}x${x.height}`, '-i', '-', '-frames:v', '1', '-update', '1', '-q:v', '3', `${o.sheets}/real-${cause}-${from}.jpg`], { input: x.pixels }); }
  out.health = g.s.players[0].health; out.lost = h.lost; for (const f of ['one', 'both', 'at', 'off', 'jump'] as const) out[f] = +out[f].toFixed(2); return out;
}
