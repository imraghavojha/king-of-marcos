// The four players as the game draws them, without a graphics chip: the real Body with its animator, physical body and hands, in clothes that are only a name.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three/webgpu';
import type { ClientContext } from '../../../src/client/core/context.ts';
import { Body } from '../../../src/client/characters/players/index.ts';
import type { Person, Shared } from '../../../src/client/characters/players/data.ts';
import { SOCKETS } from '../../../src/client/combat/sockets.ts';
import { ANIMS } from '../../../src/shared/constants.ts';
import type { PlayerState, SimEvent, Snapshot, WeaponId } from '../../../src/shared/types.ts';
import { recorded } from '../locomotion/recorded.ts';
import { loadRig } from '../players/whole.ts';

import { broken } from '../../../src/client/characters/broken.ts';
/** UNEVEN=1: pictures as on a real screen. A step of the game is drawn once, twice or three times, or its picture comes late. Even ones never showed the body that lost its numbers in the film of
 * 26 December. One run of every version goes like this and has to end with "the net caught 0"; its other numbers are not compared with those of even runs. */
export const UNEVEN = process.env.UNEVEN === '1';
let dice = 12345; const die = () => (dice = (dice * 16807) % 2147483647) / 2147483647;
{ const loud = console.error; let n = 0; console.error = (...a: unknown[]) => { if (!String(a[0]).startsWith('Broken body') || n++ < 12) loud(...a); }; }
let pictures = 0; process.on('exit', () => { const kinds = new Map<string, number>(); for (const b of broken) { const k = `${b.who.split(' ')[0]}: ${b.what.replace(/[0-9.]+/g, '#').slice(0, 110)}`; kinds.set(k, (kinds.get(k) ?? 0) + 1); } console.log(`BODIES ${pictures} pictures of players, the net caught ${broken.length}`); for (const [k, n] of kinds) console.log(`  ${n} x ${k}`); });
const DEATH = ANIMS.indexOf('death'), wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), v = new THREE.Vector3(), LONG = new Set<WeaponId>(['pumpShotgun', 'doubleBarrel', 'autoShotgun', 'huntingRifle', 'leverAction', 'carbine', 'battleRifle', 'fiftyCal', 'beltFed', 'grenadeLauncher', 'crossbow']);
const FOLDER = fileURLToPath(new URL('../../../assets/built/characters/players/', import.meta.url));
export const rig = loadRig(FOLDER, []);
// loadRig leaves out the recorded walk. Without it everybody here went on the old clips, and nothing said about the players was about the game.
{ const bin = readFileSync(FOLDER + 'moves.bin'); rig.motion.moves = { info: JSON.parse(readFileSync(FOLDER + 'moves.json', 'utf8')), bin: new Int16Array(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength)) }; }
// Nor did it have the recordings the game moves him with since the Mover: until 31 December 2026 every count of the players was about a body nobody has seen.
rig.motion.clean = recorded();
const blank = () => { const t = new THREE.Texture(); t.needsUpdate = false; return t; }, stack = () => new THREE.DataArrayTexture(new Uint8Array(4), 1, 1, 1);
export class Crew {
  private readonly before = new Map<number, number[]>(); private owed = 0;
  readonly bodies = new Map<number, Body>(); private danger = 99;
  private readonly shared = { skin: blank(), pores: blank(), detail: stack(), folds: blank(), print: blank() } as unknown as Shared;
  event(e: SimEvent) { for (const b of this.bodies.values()) b.event(e); }
  /** As create() in players/index.ts does it for everybody on the snapshot; the first is drawn from `ctx.local`. */
  update(step: number, ctx: ClientContext, now: Snapshot) {
    const r = die(), all = !UNEVEN ? [1] : r < 0.08 ? [] : r < 0.4 ? [1] : r < 0.8 ? [0.2 + 0.6 * die(), 1] : [0.2 * die(), 0.3 + 0.5 * die(), 1]; if (!all.length) this.owed += step;
    if (!this.bodies.size || all.length) { let was = 0; const late = this.owed; this.owed = 0; for (const k of all.length ? all : [1]) { this.picture(UNEVEN ? Math.max(1e-4, step * (k - was)) + (was ? 0 : late) : step, ctx, now, k); was = k; } }
    for (const p of now.players) this.before.set(p.id, [...p.position]);
  }
  private picture(dt: number, ctx: ClientContext, now: Snapshot, k: number) {
    const e = now.soldiers, m = now.players[0]; this.danger = 99; for (let i = 0; i < e.count; i++) if (e.anim[i] !== DEATH) this.danger = Math.min(this.danger, Math.hypot(e.x[i] - m.position[0], e.z[i] - m.position[2]));
    for (const p of now.players) {
      let body = this.bodies.get(p.id); if (!body) this.bodies.set(p.id, (body = new Body(p.id, p, { groups: [], kinds: [], hair: blank() } as Person, this.shared, rig, ctx))); const s = body.shown, own = p.id === 0; pictures++; const w = this.before.get(p.id) ?? p.position, far = Math.hypot(p.position[0] - w[0], p.position[2] - w[2]) > 3; s.state = p; for (let i = 0; i < 3; i++) s.position[i] = far || k === 1 ? p.position[i] : w[i] + (p.position[i] - w[i]) * k;
      if (own && ctx.local) { const l = ctx.local; s.zoom = l.zoom; s.shoulder = l.shoulder; const x = l.aim[0] - s.position[0], y = l.aim[1] - s.position[1] - 1.45, z = l.aim[2] - s.position[2]; s.yaw = Math.atan2(-x, -z); s.pitch = Math.atan2(y, Math.hypot(x, z)); } else { s.yaw = p.yaw; s.pitch = p.pitch; s.zoom += ((p.aiming ? 1 : 0) - s.zoom) * (1 - Math.exp(-14 * dt)); }
      s.lowered = !!now.weaponsLowered || !!p.unarmed; s.safe = this.danger > 26; s.cold = false; s.friend = null; s.helping = false; s.other = null; body.update(dt, ctx, this.bodies);
    } void wrap;
  }
  /** A point of the body's own frame in the world. */
  static at(b: Body, joint: number): [number, number, number] { const p = b.animator.pose.p; v.set(p[joint * 3], p[joint * 3 + 1], p[joint * 3 + 2]).applyQuaternion(b.group.quaternion).add(b.group.position); return [v.x, v.y, v.z]; }
  /** Butt, grip and muzzle of what he holds, or null when his hands are empty. */
  static gun(b: Body): { butt: [number, number, number]; grip: [number, number, number]; muzzle: [number, number, number]; long: boolean } | null {
    const p: PlayerState = b.shown.state; if (b.shown.lowered && p.unarmed || p.vehicle !== null || p.stance === 'dead' || p.stance === 'downed' || p.swimming || p.stunt || p.carrying) return null;
    const s = SOCKETS[p.weapon], long = LONG.has(p.weapon), w = (x: number, y: number, z: number): [number, number, number] => { v.set(x, y, z).applyQuaternion(b.mount.quaternion).add(b.mount.position); return [v.x, v.y, v.z]; }; if (Math.abs(s.muzzle[2]) < 0.14) return null;
    return { butt: w(0, 0, long ? 0.33 : 0.05), grip: w(0, s.muzzle[1] * 0.6, 0), muzzle: w(...s.muzzle), long };
  }
}
