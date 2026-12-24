// Does somebody who lies or kneels lie on the ground, or in it? Every such take as it was made, and then as the game plays it, with the animator that lifts the chest to aim.
import { Animator, type Shown } from '../../../src/client/characters/players/animator.ts';
import { B } from '../../../src/client/characters/players/data.ts';
import { Pose } from '../../../src/client/characters/players/skeleton.ts';
import { newMotion, stepMovement, type MovementWorld } from '../../../src/shared/movement.ts';
import { Button as K, type PlayerState } from '../../../src/shared/types.ts';
import { loadRig } from './whole.ts';

const TAKES = ['crawl', 'revive', 'slide', 'dive', 'roll', 'getUp', 'knockdown', 'deathBack', 'deathKnees', 'deathSide', 'deathSpin'], NAMES = Object.keys(B) as (keyof typeof B)[];
/** Joints that carry flesh round them. A joint may be this far under: soft ground, soft bodies. */
const JOINTS = NAMES.filter((n) => /^(pelvis|spine|chest|neck|head|upperarm|forearm|hand|thigh|calf|foot|toe)[12LR]?$/.test(n)), DEEP = 0.02;

export function ground(folder: string, print = false): string[] {
  const rig = loadRig(folder, []), out: string[] = [], pose = new Pose(), low = new Map<string, [number, number]>();
  const look = (p: ArrayLike<number>, at: number) => { for (const n of JOINTS) { const y = p[B[n] * 3 + 1], old = low.get(n); if (!old || y < old[0]) low.set(n, [y, at]); } };
  const tell = (name: string) => { const deep = [...low].filter(([, [y]]) => y < -DEEP).sort((a, b) => a[1][0] - b[1][0]); if (print) console.log(name.padEnd(22), [...low].sort((a, b) => a[1][0] - b[1][0]).slice(0, 5).map(([n, [y, t]]) => `${n} ${(y * 100).toFixed(1)} at ${t.toFixed(2)}`).join('   ')); if (deep.length) out.push(`${name}: ${deep.map(([n, [y, t]]) => `${n} ${(-y * 100).toFixed(0)} cm under the ground at ${t.toFixed(2)}`).join(', ')}`); low.clear(); };
  for (const name of TAKES) { const c = rig.motion.clips[name]; if (!c) { out.push(`there is no take ${name}`); continue; } for (let i = 0; i <= 40; i++) { rig.sample(pose, c, i / 40, 1, 0); rig.solve(pose); look(pose.p, i / 40); } tell(`take ${name}`); }
  const flat: MovementWorld = { groundHeight: () => 0 };
  for (const [name, ahead, buttons, pitch] of [['lying still', 0, 0, 0], ['crawling', 1, 0, 0], ['crawling to the side', 0.01, 0, 0], ['crawling and aiming', 1, K.aim, 0], ['lying, aiming up', 0, K.aim, 0.5], ['lying, aiming down', 0, K.aim, -0.35]] as const) {
    const a = new Animator(rig), side = name.endsWith('side') ? 1 : 0; let p: PlayerState = { id: 0, character: 'raghav', position: [0, 0, 0], velocity: [0, 0, 0], yaw: 0, pitch, stance: 'downed', health: 0, weapon: 'pistol', ammo: 9, reserve: 9, reloading: false, aiming: false, vehicle: null, ackSeq: 0, motion: newMotion() };
    const s: Shown = { state: p, position: [0, 0, 0], yaw: 0, pitch, zoom: 0, shoulder: 1, seat: null, helping: false, lowered: false, safe: false, cold: false, friend: null, watched: false };
    for (let f = 0; f < 360; f++) { if (f % 2 === 0) p = stepMovement(p, { seq: f, moveX: side, moveY: side ? 0 : ahead, yaw: 0, pitch, buttons, weaponSlot: 0 }, flat); s.state = p; s.position = [...p.position]; s.zoom = p.aiming ? 1 : 0; a.update(1 / 60, s, flat as never, null); if (f > 60) look(a.pose.p, f / 60); }
    tell(name); if (print && ahead === 1 && !buttons) console.log(`  crawls at ${Math.hypot(p.velocity[0], p.velocity[2]).toFixed(2)} m/s`);
  }
  return out;
}
