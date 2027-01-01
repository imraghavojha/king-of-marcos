// Checks the animation without a browser: feet that slide, joints that jump, hands that miss the gun, and the cost per frame.
// Run with: node tools/characters/players/measure.mjs. TRACE=run:2:2.2 prints every frame of that stretch.
import { readFileSync } from 'node:fs';
import { newMotion, stepMovement, type MovementWorld } from '../../../src/shared/movement.ts';
import { Button as K, type PlayerState, type Vec3 } from '../../../src/shared/types.ts';
import { Animator, type Shown } from '../../../src/client/characters/players/animator.ts';
import { B, grips, type Clip, type Motion } from '../../../src/client/characters/players/data.ts';
import { Rig } from '../../../src/client/characters/players/skeleton.ts';
import { played } from '../locomotion/recorded.ts';

const folder = new URL('../../../assets/built/characters/players/', import.meta.url), info = JSON.parse(readFileSync(new URL('motion.json', folder), 'utf8')), bin = readFileSync(new URL('motion.bin', folder));
const motion: Motion = { ...played(), frames: new Int16Array(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength)), clips: Object.fromEntries((info.clips as Clip[]).map((c) => [c.name, c])), parent: info.parents, rest: Float32Array.from(info.rest.flat()), tips: info.tips };
const held = JSON.parse(readFileSync(new URL('grips.json', folder), 'utf8')), rig = new Rig(motion, grips(held)), box: MovementWorld = { groundHeight: (x, z, max) => (z < -6 && z > -7 && Math.abs(x) < 3 && max > 0.9 ? 0.9 : z < -14 && z > -17 && max > 1.7 ? 1.7 : 0) };
// Twelve steps of 17 by 28 cm up, a landing, and down again; a ramp of one in four up and down.
const stairs: MovementWorld = { groundHeight: (_x, z) => { const d = -z - 3; return d < 0 ? 0 : d < 3.36 ? 0.17 * Math.ceil((d + 1e-6) / 0.28) : d < 6 ? 2.04 : d < 9.36 ? 2.04 - 0.17 * Math.ceil((d - 6 + 1e-6) / 0.28) : 0; } };
const ramp: MovementWorld = { groundHeight: (_x, z) => { const d = -z - 3; return d < 0 ? 0 : d < 8 ? d / 4 : d < 11 ? 2 : d < 19 ? 2 - (d - 11) / 4 : 0; } };
type Step = [at: number, buttons: number, x: number, y: number, turn?: number];
const scenes: Record<string, { world?: MovementWorld; steps: Step[] }> = {
  walk: { steps: [[0, K.aim, 0, 1], [2, K.aim, 0, 0], [3, 0, 0, 0]] }, run: { steps: [[0, 0, 0, 1], [2, 0, 0, 0], [3, 0, 0, 0]] }, sprint: { steps: [[0, K.sprint, 0, 1], [2.5, 0, 0, 0], [3.5, 0, 0, 0]] },
  strafe: { steps: [[0, 0, 1, 0], [1.5, 0, -1, 0], [3, 0, 0, 0], [3.8, 0, 0, 0]] }, diagonal: { steps: [[0, 0, 1, 1], [1.5, 0, -1, -1], [3, 0, 0, 0], [3.8, 0, 0, 0]] }, back: { steps: [[0, 0, 0, -1], [2, 0, 0, 0], [3, 0, 0, 0]] }, crouch: { steps: [[0, K.crouch, 0, 1], [2, K.crouch, 0, 0], [3, 0, 0, 0]] },
  stairs: { world: stairs, steps: [[0, 0, 0, 1], [3, 0, 0, 0], [3.5, 0, 0, 0]] }, stairsWalk: { world: stairs, steps: [[0, K.aim, 0, 1], [4.6, 0, 0, 0]] }, slope: { world: ramp, steps: [[0, 0, 0, 1], [5, 0, 0, 0]] }, flick: { steps: [[0, 0, 0, 0], [0.5, 0, 0, 0, 18], [0.65, 0, 0, 0], [2, 0, 0, 0]] }, sprintTurn: { steps: [[0, K.sprint, 0, 1], [1, K.sprint, 0, 1, 1.8], [2.4, K.sprint, 0, 1, -1.8], [3.8, 0, 0, 0]] },
  turn: { steps: [[0, 0, 0, 0, 1.8], [2, 0, 0, 0, -2.6], [4, 0, 0, 0]] }, circle: { steps: [[0, 0, 0, 1, 2.2], [3, 0, 0, 0]] }, slide: { steps: [[0, K.sprint, 0, 1], [1, K.sprint | K.crouch, 0, 1], [1.1, K.sprint, 0, 1], [2.5, 0, 0, 0], [3, 0, 0, 0]] },
  dive: { steps: [[0, 0, 0, 1], [0.8, K.dive, 0, 1], [0.9, 0, 0, 1], [2.4, 0, 0, 0], [3, 0, 0, 0]] }, jump: { steps: [[0, 0, 0, 1], [0.8, K.jump, 0, 1], [0.9, 0, 0, 1], [2.4, 0, 0, 0], [3, 0, 0, 0]] }, vault: { world: box, steps: [[0, 0, 0, 1], [1.0, K.jump, 0, 1], [1.1, 0, 0, 1], [1.2, K.jump, 0, 1], [1.3, 0, 0, 1], [2.9, K.jump, 0, 1], [3, 0, 0, 1], [3.1, K.jump, 0, 1], [3.2, 0, 0, 1], [4.4, 0, 0, 0]] },
};
const [traced, from, to] = (process.env.TRACE ?? '::').split(':'); const dt = 1 / 60; let cost = 0, frames = 0; const rows: Record<string, unknown>[] = [];
for (const [name, { steps, world }] of Object.entries(scenes)) {
  let p: PlayerState = { id: 0, character: 'raghav', position: [0, 0, 0], velocity: [0, 0, 0], yaw: 0, pitch: 0, stance: 'stand', health: 100, weapon: 'carbine', ammo: 30, reserve: 90, reloading: false, aiming: false, vehicle: null, ackSeq: 0, motion: newMotion() };
  let before: Vec3 = [0, 0, 0], yaw = 0; const a = new Animator(rig), s: Shown = { state: p, position: [0, 0, 0], yaw: 0, pitch: 0, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false }, feet = [B.toeL, B.toeR], last = [new Float32Array(3), new Float32Array(3)], old = new Float32Array(150), older = new Float32Array(150);
  const held = [false, false]; let under = 0, reach = 0, lean = 0, bump = 0, hipOld = 0, hipOlder = 0, slip = 0, planted = 0, worst = 0, pop = 0, popAt = 0, popJoint = 0; const length = steps[steps.length - 1][0] + 0.6, query = { groundHeight: (x: number, z: number, max = Infinity) => (world ? world.groundHeight(x, z, max) : 0) };
  for (let f = 0; f * dt < length; f++) {
    const t = f * dt, step = steps.filter((q) => q[0] <= t).pop()!; yaw += (step[4] ?? 0) * dt;
    if (f % 2 === 0) { before = [...p.position]; p = stepMovement(p, { seq: f, moveX: step[2], moveY: step[3], yaw, pitch: 0, buttons: step[1], weaponSlot: 0 }, world); }
    const k = f % 2 ? 1 : 0.5; s.state = p; for (let i = 0; i < 3; i++) s.position[i] = before[i] + (p.position[i] - before[i]) * k; s.yaw = yaw; s.zoom += ((p.aiming ? 1 : 0) - s.zoom) * 0.2;
    const start = performance.now(); a.update(dt, s, query as never, null); if (f > 20) { cost += performance.now() - start; frames++; }
    const c = Math.cos(a.yaw), n = Math.sin(a.yaw), at = (j: number, k: number) => k === 1 ? a.pose.p[j * 3 + 1] + s.position[1] : k === 0 ? s.position[0] + a.pose.p[j * 3] * c + a.pose.p[j * 3 + 2] * n : s.position[2] - a.pose.p[j * 3] * n + a.pose.p[j * 3 + 2] * c;
    // Only feet that carry weight in this frame and the last.
    feet.forEach((j, i) => { const x = at(j, 0), y = at(j, 1), z = at(j, 2); if (f > 12 && a.feet[i].planted && held[i]) { const d = Math.hypot(x - last[i][0], z - last[i][2]); slip += d; worst = Math.max(worst, d / dt); planted++; } last[i].set([x, y, z]); held[i] = a.feet[i].planted; });
    if (f > 14) {
      // Shoes below the ground, legs thrown out sideways, how far he leans, and how hard the hips are knocked up and down.
      for (const j of [B.toeL, B.toeR]) under = Math.max(under, query.groundHeight(at(j, 0), at(j, 2), s.position[1] + 0.45) + 0.012 - at(j, 1));
      for (const [j, h] of [[B.footL, B.thighL], [B.footR, B.thighR]]) if (Math.hypot(p.velocity[0], p.velocity[2]) < 0.3) reach = Math.max(reach, Math.abs(a.pose.p[j * 3] - a.pose.p[h * 3]));
      const hip = at(0, 1), x = a.pose.p[B.neck * 3] - a.pose.p[0], y = a.pose.p[B.neck * 3 + 1] - a.pose.p[1]; lean = Math.max(lean, Math.abs(Math.atan2(x, y))); bump = Math.max(bump, Math.abs(hip - 2 * hipOld + hipOlder));
    }
    hipOlder = hipOld; hipOld = at(0, 1);
    if (name === traced && t >= +from && t <= +to) { const q = a as unknown as Record<string, number>; console.log(t.toFixed(2), 'v', q.pace.toFixed(2), 'yaw', a.yaw.toFixed(2), 'angle', q.angle.toFixed(2), 'legs', q.legs.toFixed(2), 'phase', q.phase.toFixed(2), 'y', s.position[1].toFixed(2), 'root', a.pose.root[1].toFixed(2), 'sink', q.sink.toFixed(2), 'knees', ...[B.calfL, B.calfR].map((j) => `${at(j, 0).toFixed(2)},${at(j, 1).toFixed(2)},${(at(j, 2) - s.position[2]).toFixed(2)}`), ...a.feet.map((g, i) => `| ${g.S}${g.planted ? '*' : ' '}${g.loose ? '^' : ' '} step ${g.step.toFixed(2)} off ${g.ox.toFixed(2)},${g.oz.toFixed(2)} want ${g.fx.toFixed(2)},${g.fz.toFixed(2)} is ${at(feet[i], 0).toFixed(2)},${at(feet[i], 1).toFixed(2)},${at(feet[i], 2).toFixed(2)}`)); }
    for (let j = 0; j < 28; j++) for (let k = 0; k < 3; k++) { const v = at(j, k), jerk = Math.abs(v - 2 * old[j * 3 + k] + older[j * 3 + k]); if (f > 14 && jerk > pop) { pop = jerk; popAt = t; popJoint = j; } older[j * 3 + k] = old[j * 3 + k]; old[j * 3 + k] = v; }
  }
  rows.push({ scene: name, 'mean slip cm/s': +(slip / Math.max(planted, 1) / dt * 100).toFixed(1), 'worst slip cm/s': +(worst * 100).toFixed(0), 'planted frames': planted, 'shoe under cm': +(under * 100).toFixed(1), 'leg aside cm': +(reach * 100).toFixed(0), 'lean deg': +(lean * 57.3).toFixed(0), 'hip knock cm': +(bump * 100).toFixed(1), 'biggest jump cm': +(pop * 100).toFixed(1), at: +popAt.toFixed(2), joint: Object.keys(B).find((k) => B[k as keyof typeof B] === popJoint) });
}
console.table(rows); console.log(`${(cost / frames).toFixed(4)} ms per player per frame in Node`);

if (process.env.CONTACT) console.log('contact windows', rig.contact);
