// Runs in the page, for film.mjs --small: half a minute of the four small things that nobody sees from the lens of the game, from close by: half a step
// aside for a man on top of him, the jolt of the strong guns, breath after a run, the steps while he aims. The game plays itself with its own simulation;
// staged are the lens and the man who walks up to him: his place is written into the picture of the game, the simulation keeps him nine metres behind him.
import { bodies } from '../../../src/client/characters/players/api.ts';
import { gait } from '../../../src/shared/gait.ts';
import { ANIMS } from '../../../src/shared/constants.ts';
import { Button as K, type Vec3 } from '../../../src/shared/types.ts';
import { packs, type Options, type Row } from './scene.ts';

const AIM = K.aim, WALK = ANIMS.indexOf('walk'), IDLE = ANIMS.indexOf('idle'), F: [number, number] = [0, 1];
interface Part { name: string; time: number; /** The lens: metres to his right, up, before him, and the height it looks at. */ lens: [number, number, number, number]; move?: [number, number]; keys?: number; slot?: number; /** Seconds into the part at which he fires. */ fire?: number[]; /** Rounds he runs meanwhile. */ rounds?: number; /** Is played but not filmed. */ dark?: boolean; /** Where the other one walks to: from this second on, metres to his right and before him. He comes from the far side, or he would hide him. */ him?: [number, number, number][] }
const LEGS: Part['lens'] = [2.5, 0.9, 1.5, 0.85], CHEST: Part['lens'] = [1.35, 1.45, 1.35, 1.3];
export const PLAN: Part[] = [
  { name: 'ready', time: 1.5, lens: [2.3, 1.35, 1.6, 0.95], dark: true },
  { name: 'a man walks up to him', time: 4.6, lens: [2.3, 1.35, 1.6, 0.95], him: [[0, -2.2, 2.4], [0.5, -0.42, 0.45], [3.4, -2.4, 1.6]] },
  { name: 'pump gun', time: 4.4, lens: [2.0, 1.4, 1.0, 1.2], keys: AIM, slot: 0, fire: [1, 2.1, 3.2] },
  { name: 'takes the fifty', time: 1.6, lens: [2.0, 1.4, 1.0, 1.2], slot: 1, dark: true },
  { name: 'fifty', time: 4.2, lens: [2.0, 1.4, 1.0, 1.2], keys: AIM, slot: 1, fire: [1, 2.7] },
  { name: 'takes the carbine', time: 1.6, lens: LEGS, slot: 2, dark: true },
  { name: 'aimed, forward', time: 2, lens: LEGS, keys: AIM, slot: 2, move: F }, { name: 'aimed, to the left', time: 1.8, lens: LEGS, keys: AIM, slot: 2, move: [-1, 0] },
  { name: 'aimed, back', time: 2, lens: LEGS, keys: AIM, slot: 2, move: [0, -1] }, { name: 'aimed, to the right', time: 1.8, lens: LEGS, keys: AIM, slot: 2, move: [1, 0] },
  { name: 'runs himself out of breath', time: 13, lens: CHEST, slot: 2, move: F, keys: K.sprint, rounds: 2, dark: true },
  { name: 'comes to a stop', time: 0.7, lens: CHEST, slot: 2, move: F, keys: K.sprint }, { name: 'breath', time: 7, lens: CHEST, slot: 2 },
];
const TURN = Math.PI * 2, ease = (k: number) => k * k * (3 - 2 * k);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function build(game: any, o: Options) {
  const { ctx, view, input } = game, rows: Row[] = [], stick = { moveX: 0, moveY: 0, yaw: 0, pitch: 0 }, take = input.take.bind(input) as () => number;
  gait.on = true; for (let i = 0; i < 900 && !bodies.get(0)?.animator; i++) await new Promise(requestAnimationFrame);
  const lab = (window as unknown as { __lab: { toggle(what: string): void; command(c: object): void } }).__lab, start = [...ctx.local.position] as Vec3; lab.toggle('god'); lab.toggle('ammo'); lab.toggle('freeze');
  // One man for the lab stands 2.4 m to the left of the place it is given.
  lab.command({ do: 'spawn', units: ['manAtArms'], at: [start[0] + 2.4, start[1], start[2] + 9] });
  let buttons = 0, index = 0, clock = 0, began = 0, rolling = false, done = false, turn = 0, yaw = 0, cut = true, who = -1, walked = 0, held: [number, number, number] | null = null, grab: (() => void) | null = null; const eye = [0, 0, 0], look = [0, 0, 0];
  input.slot = 0; input.scripted = stick; input.take = () => take() | buttons; view.yaw = 0; view.pitch = -0.03;
  const hand = () => {
    clock += 1 / 60; let part = PLAN[index], t = clock - began; if (t >= part.time) { if (index + 1 >= PLAN.length) { done = true; return; } const was = part; part = PLAN[++index]; began = clock; t = 0; cut = was.lens !== part.lens || !!was.dark; }
    yaw = part.rounds ? TURN * part.rounds * ease(Math.min(1, t / part.time)) : 0; view.yaw = yaw; view.pitch = -0.03; if (part.slot !== undefined) input.slot = part.slot;
    stick.moveX = part.move?.[0] ?? 0; stick.moveY = part.move?.[1] ?? 0; buttons = (part.keys ?? 0) | (part.fire?.some((x) => t >= x && t < x + 0.1) ? K.fire : 0);
  };
  /** The man who walks up: from where he is to where the plan wants him, at a walk. */
  const visit = (dt: number) => {
    const part = PLAN[index], t = clock - began, me = ctx.local.position as Vec3, plan = part.him?.filter((h) => t >= h[0]).at(-1); if (!ctx.snapshot) return;
    if (!plan) { held = null; } else { const x = me[0] + plan[1], z = me[2] - plan[2]; if (!held) held = [x, z, 0]; const dx = x - held[0], dz = z - held[1], far = Math.hypot(dx, dz), go = Math.min(far, 1.5 * dt); if (far > 1e-4) { held[0] += dx / far * go; held[1] += dz / far * go; } held[2] = go / Math.max(dt, 1e-4); walked = (walked + go / 1.4) % 1; }
    for (const snap of [ctx.previous, ctx.snapshot]) { const s = snap?.soldiers; if (!s) continue; if (who < 0) for (let i = 0; i < s.count; i++) if (Math.hypot(s.x[i] - start[0], s.z[i] - start[2] - 9) < 0.6) who = s.id[i];
      for (let i = 0; i < s.count; i++) if (s.id[i] === who) { if (held) { s.x[i] = held[0]; s.z[i] = held[1]; s.yaw[i] = Math.atan2(held[0] - me[0], held[1] - me[2]); s.anim[i] = held[2] > 0.3 ? WALK : IDLE; if (held[2] > 0.3) s.phase[i] = walked; } else s.z[i] = me[2] - 30; } }
  };
  const m = game.modules.find((x: { name: string }) => x.name === 'characters'), run = m.update.bind(m); m.update = (dt: number, c: unknown) => { if (rolling) visit(dt); run(dt, c); };
  /** The lens beside him. It follows the man the simulation knows, so that the half step is seen as a half step. */
  const place = () => {
    const l = PLAN[index].lens, p = ctx.local.position as Vec3, cam = ctx.camera, k = cut ? 1 : 1 - Math.exp(-9 / 60), want = [p[0] + l[0], p[1] + l[1], p[2] - l[2]], at = [p[0], p[1] + l[3], p[2]]; cut = false;
    for (let i = 0; i < 3; i++) { eye[i] += (want[i] - eye[i]) * k; look[i] += (at[i] - look[i]) * k; } cam.position.fromArray(eye); cam.lookAt(look[0], look[1], look[2]); cam.fov = 48; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  };
  const draw = ctx.draw as () => void;
  ctx.draw = () => { if (rolling && !done) hand(); if (rolling) place(); if (rolling && (turn++ % o.every || PLAN[index].dark)) return; draw(); grab?.(); };
  return {
    rows,
    async play(send: (piece: string) => Promise<void>, seconds = 60) {
      const film = await packs(ctx.renderer.domElement, o, send); rolling = true;
      await new Promise<void>((end) => { grab = () => { const leg = PLAN[index].name, s = ctx.local, v = s.state.velocity, fine = film.add(leg); rows.push({ t: clock, leg, p: [s.position[0] - start[0], s.position[1] - start[1], start[2] - s.position[2]], v: Math.hypot(v[0], v[2]), yaw }); if (done || clock > seconds || !fine) { grab = null; rolling = false; end(); } }; });
      return film.over();
    },
  };
}
