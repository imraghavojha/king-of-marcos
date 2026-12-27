// Runs in the page, for film.mjs --fight: half a minute of a real fight, for whoever judges the body. The game plays itself, soldiers and all; the
// hand on the keys follows a plan (PLAN) and the mouse goes to the nearest man alive, no faster than a hand does it. He cannot die, or the film would end.
import { bodies } from '../../../src/client/characters/players/api.ts';
import { gait } from '../../../src/shared/gait.ts';
import { ANIMS } from '../../../src/shared/constants.ts';
import { Button as K, type Vec3 } from '../../../src/shared/types.ts';
import { packs, type Options, type Row } from './scene.ts';

const DEATH = ANIMS.indexOf('death');
interface Part { name: string; time: number; move?: [number, number]; keys?: number; /** Fires in bursts. */ fire?: boolean; /** The view leaves the enemy: by so many radians from him. */ away?: number; /** Looks at the ground this far before him. */ down?: number; press?: number; /** Seconds into the part at which it is pressed. */ after?: number }
const F: [number, number] = [0, 1], AIM = K.aim;
export const PLAN: Part[] = [
  { name: 'towards them', move: F, time: 2.4 }, { name: 'stops and aims', keys: AIM, fire: true, time: 2.4 },
  { name: 'aimed, to the right', move: [1, 0], keys: AIM, fire: true, time: 2 }, { name: 'aimed, to the left', move: [-1, 0], keys: AIM, fire: true, time: 2.2 },
  { name: 'aimed, backwards', move: [0, -1], keys: AIM, fire: true, time: 2.4 }, { name: 'aimed, back and right', move: [0.7, -0.7], keys: AIM, fire: true, time: 1.6 },
  { name: 'gets away', move: F, keys: K.sprint, away: Math.PI, time: 2.6 }, { name: 'turns round', time: 0.7 },
  { name: 'throws short', down: 6.5, press: K.throwItem, after: 0.55, time: 0.8 }, { name: 'backs away from the blast', move: [0, -1], time: 1.5 }, { name: 'runs from it', move: F, away: 2.2, time: 1.4 },
  { name: 'reloads on the move', move: [-0.7, 0.7], press: K.reload, time: 2.2 }, { name: 'from the hip, to the right', move: [1, 0], fire: true, time: 1.6 }, { name: 'from the hip, to the left', move: [-1, 0], fire: true, time: 1.6 },
  { name: 'aimed, forward', move: F, keys: AIM, fire: true, time: 1.6 }, { name: 'crouches and aims', keys: AIM | K.crouch, fire: true, time: 1.8 }, { name: 'backwards', move: [0, -1], fire: true, time: 1.8 }, { name: 'stands', time: 1.4 },
];
/** film.mjs --blows: he goes in among them and does not shoot, so that they do strike at him: ducking, leaning aside and flinching from close by. */
export const BLOWS: Part[] = [
  { name: 'in among them', move: F, time: 6.5 }, { name: 'stands before them', time: 4 }, { name: 'aims and does not fire', keys: AIM, time: 3.5 }, { name: 'backwards', move: [0, -1], time: 2.2 },
  { name: 'stands again', time: 3.5 }, { name: 'to the right', move: [1, 0], time: 1.6 }, { name: 'to the left', move: [-1, 0], time: 1.6 }, { name: 'crouches', keys: K.crouch, time: 2.6 },
  { name: 'gets away', move: F, keys: K.sprint, away: Math.PI, time: 1.6 }, { name: 'turns round', time: 4 },
];
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function build(game: any, o: Options & { blows?: boolean }) {
  const plan = o.blows ? BLOWS : PLAN;
  const { ctx, view, input } = game, rows: Row[] = [], stick = { moveX: 0, moveY: 0, yaw: 0, pitch: 0 }, take = input.take.bind(input) as () => number;
  gait.on = true; for (let i = 0; i < 900 && !bodies.get(0)?.animator; i++) await new Promise(requestAnimationFrame);
  (window as unknown as { __lab: { toggle(what: string): void } }).__lab.toggle('god');
  let buttons = 0, once = 0, index = 0, clock = 0, began = 0, rolling = false, done = false, pressed = false, turn = 0, target = -1, yaw = 0, pitch = 0, spin = 0, grab: (() => void) | null = null; input.slot = 0; input.scripted = stick; input.take = () => { const b = take() | buttons | once; once = 0; return b; };
  const start = [...ctx.local.position] as Vec3;
  /** The nearest man alive; one he has chosen stays chosen until another is clearly nearer. */
  const enemy = (at: Vec3): Vec3 | null => {
    const s = ctx.snapshot.soldiers; let best = -1, least = Infinity;
    for (let i = 0; i < s.count; i++) { if (s.anim[i] === DEATH) continue; const far = Math.hypot(s.x[i] - at[0], s.z[i] - at[2]) * (s.id[i] === target ? 0.7 : 1); if (far < least) { least = far; best = i; } }
    if (best < 0) return null; target = s.id[best]; return [s.x[best], s.y[best] + 1.15, s.z[best]];
  };
  const hand = () => {
    const at = ctx.local.position as Vec3; clock += 1 / 60; let part = plan[index], t = clock - began;
    if (t >= part.time) { if (index + 1 >= plan.length) { done = true; return; } part = plan[++index]; began = clock; t = 0; pressed = false; }
    if (part.press && !pressed && t >= (part.after ?? 0)) { once |= part.press; pressed = true; }
    const him = enemy(at), eye = at[1] + 1.55; let wish = yaw, up = -0.05;
    if (him) { const dx = him[0] - at[0], dz = him[2] - at[2], far = Math.hypot(dx, dz) || 1; wish = Math.atan2(-dx, -dz) + (part.away ?? 0); up = part.away ? -0.05 : Math.atan2(him[1] - eye, far); }
    if (part.down) up = -Math.atan2(1.55, part.down);
    // A hand: speeds up and slows down, 5 radians a second at most.
    const want = Math.max(-5, Math.min(5, wrap(wish - yaw) * 9)); spin += Math.max(-40 / 60, Math.min(40 / 60, want - spin)); yaw += spin / 60; pitch += (up - pitch) * (1 - Math.exp(-8 / 60));
    view.yaw = yaw; view.pitch = pitch; stick.moveX = part.move?.[0] ?? 0; stick.moveY = part.move?.[1] ?? 0;
    buttons = (part.keys ?? 0) | (part.fire && him && t > 0.35 && Math.abs(wrap(wish - yaw)) < 0.12 && t % 0.7 < 0.32 ? K.fire : 0);
  };
  const draw = ctx.draw as () => void;
  ctx.draw = () => { if (rolling && !done) hand(); if (rolling && turn++ % o.every) return; draw(); grab?.(); };
  return {
    rows,
    async play(send: (piece: string) => Promise<void>, seconds = 60) {
      const film = await packs(ctx.renderer.domElement, o, send); yaw = view.yaw; rolling = true;
      await new Promise<void>((end) => { grab = () => { const leg = plan[index].name, s = ctx.local, v = s.state.velocity, fine = film.add(leg); rows.push({ t: clock, leg, p: [s.position[0] - start[0], s.position[1] - start[1], start[2] - s.position[2]], v: Math.hypot(v[0], v[2]), yaw }); if (done || clock > seconds || !fine) { grab = null; rolling = false; end(); } }; });
      return film.over();
    },
  };
}
