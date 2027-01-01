// The real player rig in Node, for checking performances without a browser.
import { readFileSync } from 'node:fs';
import { Rig } from '../../../src/client/characters/players/skeleton.ts';
import { Animator, type Shown } from '../../../src/client/characters/players/animator.ts';
import { grips, type Motion } from '../../../src/client/characters/players/data.ts';
import { played } from '../../../tools/characters/locomotion/recorded.ts';
const dir = new URL('../../../assets/built/characters/players/', import.meta.url);
export function load() {
  const info = JSON.parse(readFileSync(new URL('motion.json', dir), 'utf8')), raw = readFileSync(new URL('motion.bin', dir));
  const motion: Motion = { ...played(), frames: new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)), clips: Object.fromEntries(info.clips.map((c: { name: string }) => [c.name, c])), parent: info.parents, rest: Float32Array.from(info.rest.flat()), tips: info.tips };
  const rig = new Rig(motion, grips(JSON.parse(readFileSync(new URL('grips.json', dir), 'utf8')))), animator = new Animator(rig);
  return { rig, animator };
}
export const standing = (position: [number, number, number], yaw: number) => ({
  state: { id: 0, position, velocity: [0, 0, 0], yaw, pitch: 0, stance: 'stand', weapon: 'pistol', aiming: false, reloading: false, vehicle: null, health: 100, ammo: 0, reserve: 0, character: 'raghav' },
  position, yaw, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: true, safe: true, cold: false, friend: null, watched: false,
}) as unknown as Shown;
