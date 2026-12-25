// Both feet off the ground after a push, on the pose that is drawn, through the game's own hook and with the speed the simulation gives him.
import { PlayerBody } from '../../../src/client/characters/physical/player.ts';
import { CASES, hook } from './check.ts';

type Push = [t: number, x: number, z: number];
export const SETS: Record<string, Push[]> = {
  'horse from the side': [[0, -5, -0.8]], 'horse from before': [[0, 0.3, 5]], 'horse from behind': [[0, 0.6, -5]], 'shield from before': [[0, 0, 3.3]], 'shield from the side': [[0, 3.2, 0.3]],
  'as in the film': [[0, 1.8, 0.3], [1.5, 0, 3.3], [3.5, -5, -0.8]], 'horse after a shield': [[0, 0, 3.3], [2, -5, -0.8]], 'two shields': [[0, 3.3, 0], [0.35, 0, -3.3]],
};
export interface Air { name: string; /** Longest time with both soles more than 4.5 cm up, seconds. */ air: number; at: number; /** How far the lower one was up, cm. */ cm: number; steps: number }
export async function airs(folder = 'assets/built/characters/players', only = ''): Promise<Air[]> {
  const rows: Air[] = [], after = PlayerBody.prototype.after;
  for (const [name, strikes] of Object.entries(SETS)) {
    if (only && !name.includes(only)) continue; let now = 0, most = 0, at = 0, up = 0, t = 0, steps = 0;
    PlayerBody.prototype.after = function (this: PlayerBody, pose) {
      after.call(this, pose); if (this.body.state !== 'up') { now = 0; return; } const p = this.body.out.p, sole = (a: number) => Math.min(p[a * 3 + 1] - 0.075, p[a * 3 + 4] - 0.02), low = Math.min(sole(22), sole(26)); t = this.body.time; steps = Math.max(steps, this.body.steps.count);
      up = Math.max(up, low); now = low > 0.045 ? now + 1 / 60 : 0; if (now > most) { most = now; at = t; }
    };
    const log = console.log, warn = console.warn; if (!process.env.TRACE) console.log = console.warn = () => {}; CASES[`air ${name}`] = { seconds: 0.6 + strikes[strikes.length - 1][0] + 2, strikes };
    try { await hook(`air ${name}`, folder); } finally { console.log = log; console.warn = warn; PlayerBody.prototype.after = after; delete CASES[`air ${name}`]; }
    rows.push({ name, air: +most.toFixed(2), at: +at.toFixed(2), cm: +(up * 100).toFixed(0), steps });
  }
  return rows;
}
