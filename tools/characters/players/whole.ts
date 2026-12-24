// Is every player whole? Poses each packed person with the game's own animator, at every level of detail, and fails when a part
// is missing, a triangle is torn across the body, or code and pack disagree.  node tools/characters/players/whole.mjs [folder]
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { newMotion } from '../../../src/shared/movement.ts';
import type { PlayerState, WeaponId } from '../../../src/shared/types.ts';
import { Animator, type Shown } from '../../../src/client/characters/players/animator.ts';
import { B, BONES, FACES, FINGERS, FRAME, grips, type Clip, type Motion } from '../../../src/client/characters/players/data.ts';
import { HOLDS } from '../../../src/client/characters/players/holds.ts';
import { Rig } from '../../../src/client/characters/players/skeleton.ts';
import { levels } from './levels.ts';

const FOUR = ['raghav', 'aadin', 'dhruv', 'mohit'];
/** Dressed for the game, and as they got out of bed. */
export const PEOPLE = [...FOUR, ...FOUR.map((id) => `${id}_home`)];
const NAMES = Object.keys(B) as (keyof typeof B)[];
/** Bones whose surface must be there, whatever the level: head, trunk and all four limbs down to the ends. */
const PARTS: Record<string, number[]> = {
  head: [B.head], neck: [B.neck], chest: [B.chest, B.spine2], belly: [B.spine1, B.pelvis],
  'left upper arm': [B.upperarmL, B.rootarmL], 'left forearm': [B.forearmL, B.twistL], 'left hand': [B.handL, 40, 41, 52, 54, 55, 56, 57, 58, 59, 60, 61, 62, 12, 42, 53, 10, 11],
  'right upper arm': [B.upperarmR, B.rootarmR], 'right forearm': [B.forearmR, B.twistR], 'right hand': [B.handR, 43, 44, 64, 66, 67, 68, 69, 70, 71, 72, 73, 74, 19, 45, 65, 17, 18],
  'left thigh': [B.thighL], 'left shin': [B.calfL], 'left foot': [B.footL, B.toeL], 'right thigh': [B.thighR], 'right shin': [B.calfR], 'right foot': [B.footR, B.toeR],
};

type Kind = { name: string; vertices: number; position: number; skinIndex: number; skinWeight: number; extra: number; levels: [number, number][][] };

export function loadRig(folder: string, problems: string[]): Rig {
  const info = JSON.parse(readFileSync(join(folder, 'motion.json'), 'utf8')), bin = readFileSync(join(folder, 'motion.bin')), frames = new Int16Array(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength));
  if (info.parents.length !== BONES || info.rest.length !== BONES) problems.push(`motion.json has ${info.parents.length} bones, the code ${BONES}`);
  for (const c of info.clips as Clip[]) if ((c.start + c.count) * FRAME > frames.length) problems.push(`clip ${c.name} runs past the end of motion.bin`);
  const held = JSON.parse(readFileSync(join(folder, 'grips.json'), 'utf8')); for (const w of Object.keys(HOLDS)) if (!held[w]) problems.push(`no grip for ${w}`);
  const motion: Motion = { frames, clips: Object.fromEntries((info.clips as Clip[]).map((c) => [c.name, c])), parent: info.parents, rest: Float32Array.from(info.rest.flat()), tips: info.tips };
  return new Rig(motion, grips(held));
}

/** Skinning matrices of a handful of poses the game really reaches. */
function poses(rig: Rig): Record<string, Float32Array> {
  const out: Record<string, Float32Array> = {};
  const run = (name: string, weapon: WeaponId, change: Partial<PlayerState>, more: Partial<Shown> = {}, speed = 0) => {
    const p = { id: 0, character: 'raghav', position: [0, 0, 0], velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon, ammo: 30, reserve: 90, reloading: false, aiming: false, vehicle: null, ackSeq: 0, motion: newMotion(), ...change } as PlayerState;
    const a = new Animator(rig), s: Shown = { state: p, position: [0, 0, 0], yaw: 0, pitch: 0, zoom: p.aiming ? 1 : 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false, ...more };
    for (let i = 0; i < 80; i++) { s.position[2] -= speed / 60; a.update(1 / 60, s, null, null); }
    const m = new Float32Array(BONES * 16); rig.write(a.pose, m); out[name] = m;
  };
  run('stand', 'carbine', {}); run('aim', 'carbine', { aiming: true }); run('pistol', 'pistol', { aiming: true }); run('lowered', 'carbine', {}, { lowered: true, safe: true }); run('crouch', 'pumpShotgun', { stance: 'crouch' }); run('run', 'carbine', {}, {}, 4.6); run('sprint', 'carbine', {}, {}, 7.4); run('downed', 'pistol', { stance: 'downed' });
  return out;
}

export function check(folder: string, id: string, rig: Rig, problems: string[]): void {
  const say = (text: string) => problems.push(`${id}: ${text}`), info = JSON.parse(readFileSync(join(folder, `${id}.json`), 'utf8')) as { bones?: number; faces?: number; bytes?: number; groups: string[]; kinds: Kind[] }, raw = gunzipSync(readFileSync(join(folder, `${id}.bin.gz`))), blob = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer;
  if (!existsSync(join(folder, `hair_${id.split('_')[0]}.webp`))) say('hair picture is missing');
  if (info.bones !== BONES) say(`packed for ${info.bones ?? 'an unknown number of'} bones, the code has ${BONES}`);
  if (info.faces !== FACES) say(`packed for ${info.faces ?? 'an unknown number of'} expressions, the code has ${FACES}`);
  if (info.bytes !== undefined && info.bytes !== blob.byteLength) { say('the .json and the .bin.gz are from different builds'); return; }
  const area = [0, 1, 2, 3].map(() => new Float64Array(BONES)), shapes = poses(rig), torn = new Map<string, { n: number; worst: number; where: string }>();
  for (const k of info.kinds) {
    const n = k.vertices, p = new Float32Array(blob, k.position, n * 3), j = new Uint8Array(blob, k.skinIndex, n * 4), w = new Uint8Array(blob, k.skinWeight, n * 4);
    for (let i = 0; i < n * 4; i++) if (w[i] && j[i] >= BONES) { say(`${k.name} uses bone ${j[i]}, there are ${BONES}`); return; }
    for (let i = 0; i < n; i++) { const sum = w[i * 4] + w[i * 4 + 1] + w[i * 4 + 2] + w[i * 4 + 3]; if (Math.abs(sum - 255) > 3) { say(`${k.name} vertex ${i} has weights that add up to ${sum}`); break; } }
    const length = (q: Float32Array, a: number, b: number) => Math.hypot(q[a * 3] - q[b * 3], q[a * 3 + 1] - q[b * 3 + 1], q[a * 3 + 2] - q[b * 3 + 2]);
    const main = (i: number) => { let best = 0; for (let c = 1; c < 4; c++) if (w[i * 4 + c] > w[i * 4 + best]) best = c; return j[i * 4 + best]; };
    const moved = Object.entries(shapes).map(([name, m]) => { const q = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) { const f = w[i * 4 + c] / 255; if (!f) continue; const o = j[i * 4 + c] * 16, x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2]; for (let r = 0; r < 3; r++) q[i * 3 + r] += f * (m[o + r] * x + m[o + 4 + r] * y + m[o + 8 + r] * z + m[o + 12 + r]); } return [name, q] as const; });
    k.levels.forEach((group, g) => group.forEach(([at, count], level) => {
      if (at + count * 4 > blob.byteLength) { say(`${k.name} ${info.groups[g]} level ${level} runs past the end of the file`); return; }
      const index = new Uint32Array(blob, at, count);
      // One triangle, one material: between two of them the shader would draw everything whose number lies in between, metal and holes among it.
      if (k.name === 'cloth') { const e = new Uint8Array(blob, k.extra, n * 4); let mixed = 0; for (let t = 0; t < count; t += 3) if (e[index[t] * 4] !== e[index[t + 1] * 4] || e[index[t] * 4] !== e[index[t + 2] * 4]) mixed++; if (mixed) say(`${info.groups[g]} level ${level} has ${mixed} triangles of more than one material`); }
      if (!count && group[0][1] && level < 3 && k.name === 'cloth') say(`${info.groups[g]} is missing at level ${level}`);
      for (let t = 0; t < count; t += 3) {
        const a = index[t], b = index[t + 1], c = index[t + 2]; if (a >= n || b >= n || c >= n) { say(`${k.name} ${info.groups[g]} level ${level} points past its vertices`); return; }
        if ((k.name === 'skin' || k.name === 'limb' || k.name === 'cloth') && info.groups[g] !== 'under') { const u = [0, 1, 2].map((r) => p[b * 3 + r] - p[a * 3 + r]), v = [0, 1, 2].map((r) => p[c * 3 + r] - p[a * 3 + r]); area[level][main(a)] += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2; }
        if (level > 1) continue;
        for (const [e, f] of [[a, b], [b, c], [c, a]]) { const rest = length(p, e, f); for (const [name, q] of moved) { const now = length(q, e, f); if (now > 0.16 && now > rest * 2.6) { const key = `${k.name} ${info.groups[g]} level ${level}`, old = torn.get(key) ?? { n: 0, worst: 0, where: '' }; old.n++; if (now > old.worst) { old.worst = now; const bone = (i: number) => NAMES.find((x) => B[x] === main(i)) ?? main(i); old.where = `${name}, ${bone(e)} to ${bone(f)}, at rest ${[0, 1, 2].map((r) => p[e * 3 + r].toFixed(2))} and ${[0, 1, 2].map((r) => p[f * 3 + r].toFixed(2))}`; } torn.set(key, old); } } }
      }
    }));
  }
  for (const [key, t] of torn) say(`${key} is torn: ${t.n} edges, the worst ${(t.worst * 100).toFixed(0)} cm long (${t.where})`);
  // Every joint of every finger, or a hand is a palm with floating tips.
  for (const [S, side] of [['L', 'left'], ['R', 'right']] as const) FINGERS[S].forEach((b, i) => { if (area[0][b] < 1e-4) say(`${side} hand: ${['fore', 'middle ', 'ring ', 'little '][(i / 3) | 0] ?? 'thumb '}${i < 12 ? 'finger' : ''} has no surface at its joint ${(i % 3) + 1}`); });
  for (const [name, bones] of Object.entries(PARTS)) { const of = (l: number) => bones.reduce((s, b) => s + area[l][b], 0), full = of(0); if (full < 0.004) say(`${name} is missing`); else for (const l of [1, 2, 3]) if (of(l) < full * [1, 0.7, 0.4, 0.2][l]) say(`${name} has only ${Math.round(of(l) / full * 100)}% of its surface at level ${l}`); }
}

export function checkAll(folder: string): string[] { const problems: string[] = [], rig = loadRig(folder, problems); for (const f of ['skin.webp', 'pores.webp', 'detail.webp', 'folds.webp', 'print.webp']) if (!existsSync(join(folder, f))) problems.push(`${f} is missing`); for (const id of PEOPLE) check(folder, id, rig, problems); return problems; }
