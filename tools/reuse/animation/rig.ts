// The real player's rig and clips in Node, for the experiments of docs/audit/reuse-animation.md.
import { readFileSync } from 'node:fs';
import { newMotion } from '../../../src/shared/movement.ts';
import type { PlayerState } from '../../../src/shared/types.ts';
import { Animator, type Shown } from '../../../src/client/characters/players/animator.ts';
import { grips, type Clip, type Motion } from '../../../src/client/characters/players/data.ts';
import { Rig } from '../../../src/client/characters/players/skeleton.ts';
import { Database } from '../../../src/client/characters/mover/database.ts';

const file = readFileSync(new URL('../../../src/client/characters/mover/poses.bin', import.meta.url));
export const db = new Database(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer);
const root = new URL('../../../assets/built/characters/players/', import.meta.url);
export function player(weapon = 'carbine') {
  const m = JSON.parse(readFileSync(new URL('motion.json', root), 'utf8')), bin = readFileSync(new URL('motion.bin', root));
  const motion: Motion = { parent: m.parents, rest: Float32Array.from(m.rest.flat()), tips: m.tips, frames: new Int16Array(bin.buffer, bin.byteOffset, bin.length / 2), clean: db, clips: Object.fromEntries(m.clips.map((c: Clip) => [c.name, c])) };
  const rig = new Rig(motion, grips(JSON.parse(readFileSync(new URL('grips.json', root), 'utf8'))));
  const state = { id: 0, position: [0, 0, 0], velocity: [0, 0, 0], yaw: 0, pitch: 0, health: 100, stance: 'stand', vehicle: null, aiming: false, weapon, ammo: 30, reserve: 20, motion: newMotion() } as unknown as PlayerState;
  const s: Shown = { state, position: [0, 0, 0], yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false };
  return { rig, a: new Animator(rig), s };
}
