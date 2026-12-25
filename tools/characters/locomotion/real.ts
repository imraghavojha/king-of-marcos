// Runs in the page, for film.mjs --real: ordinary play in a real place. The game plays itself, with its own simulation, lens, light and houses; only
// the hand on the stick and on the mouse is the script of the course (REAL in course.ts).
import { bodies } from '../../../src/client/characters/players/api.ts';
import { gait } from '../../../src/shared/gait.ts';
import { Button as K, type Vec3 } from '../../../src/shared/types.ts';
import { HOME, REAL } from './course.ts';
import { packs, type Options, type Row } from './scene.ts';

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function build(game: any, o: Options) {
  const { ctx, view, input } = game, rows: Row[] = [], stick = { moveX: 0, moveY: 0, yaw: 0, pitch: 0 }, take = input.take.bind(input) as () => number;
  gait.on = true; for (let i = 0; i < 900 && !bodies.get(0)?.animator; i++) await new Promise(requestAnimationFrame);
  let buttons = 0, index = 0, clock = 0, began = 0, from = 0, rolling = false, done = false, turn = 0, yaw = 0, grab: (() => void) | null = null; input.scripted = stick; input.take = () => take() | buttons; view.yaw = 0; view.pitch = -0.05;
  /** Before each picture: what he presses and where he looks. */
  const hand = () => {
    const at = ctx.local.position as Vec3, x = at[0] - HOME[0], d = HOME[2] - at[2]; clock += 1 / 60; let leg = REAL[index], t = clock - began;
    if (leg.to ? Math.hypot(leg.to[0] - x, leg.to[1] - d) < (leg.to[2] ?? 0.7) || t > (leg.time ?? 9) : t >= leg.time!) { if (index + 1 >= REAL.length) { done = true; return; } leg = REAL[++index]; began = clock; t = 0; from = yaw; }
    if (leg.flick) { const k = Math.min(1, t / leg.flick[1]); yaw = from + leg.flick[0] * k * k * (3 - 2 * k); }
    else if (leg.to) yaw += Math.max(-4.2 / 60, Math.min(4.2 / 60, wrap(Math.atan2(-(leg.to[0] - x), leg.to[1] - d) - yaw) * (1 - Math.exp(-7 / 60))));
    view.yaw = yaw; view.pitch = -0.05; stick.moveX = leg.move?.[0] ?? 0; stick.moveY = leg.move?.[1] ?? 0; buttons = (leg.keys ?? 0) | (leg.calm ? K.walk : 0);
  };
  const draw = ctx.draw as () => void;
  ctx.draw = () => { if (rolling && !done) hand(); if (rolling && turn++ % o.every) return; draw(); grab?.(); };
  return {
    rows,
    async play(send: (piece: string) => Promise<void>, seconds = 60) {
      const film = await packs(ctx.renderer.domElement, o, send); yaw = view.yaw; rolling = true;
      await new Promise<void>((end) => { grab = () => { const leg = REAL[index].name, s = ctx.local, v = s.state.velocity, fine = film.add(leg); rows.push({ t: clock, leg, p: [s.position[0] - HOME[0], s.position[1] - HOME[1], HOME[2] - s.position[2]], v: Math.hypot(v[0], v[2]), yaw }); if (done || clock > seconds || !fine) { grab = null; rolling = false; end(); } }; });
      return film.over();
    },
  };
}
