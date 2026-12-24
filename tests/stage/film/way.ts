// node --experimental-strip-types --no-warnings tests/stage/film/way.ts 04-new-year tunnel [pace 0.36] [seconds 90]
// Plays a recorder's walk in the real simulation, without a picture, in a few seconds. Do this before taking a turn on the GPU.
import { Game } from '../../../src/sim/index.ts';
import { levelFor } from '../../../tools/lab/level.ts';
// @ts-expect-error plain JavaScript, shared with the recorder's page
import { walks } from './walks.mjs';
type Step = { to?: [number, number]; look?: [number, number, number]; wait?: number; press?: number; times?: number };
const [mission, name, pace = '1', seconds = '90'] = process.argv.slice(2), steps = (walks as unknown as Record<string, Step[]>)[name], level = await levelFor(mission);
const g = new Game({ mission: mission as never, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, level());
let n = 0, t = 0, stuck = 0; const p = g.s.players[0], say = (...a: unknown[]) => console.log((g.s.time / 30).toFixed(1).padStart(6), ...a);
for (let k = 0; k < 30 * Number(seconds) && n < steps.length; k++) {
  // The scene at the start holds him as it does in the game.
  const s = steps[n], aim = s.to ? [s.to[0], 0, s.to[1]] : s.look, yaw = aim ? Math.atan2(p.position[0] - aim[0], p.position[2] - aim[2]) : 0, pitch = s.look ? Math.atan2(s.look[1] - p.position[1] - 1.6, Math.hypot(s.look[0] - p.position[0], s.look[2] - p.position[2])) : 0;
  const held = k < 30 * 11, beat = Math.floor(t * 30) % 15, use = s.press && beat >= 6 && beat < 9 ? s.press : 0;
  g.input(0, { seq: k, moveX: 0, moveY: held || !s.to ? 0 : Number(pace), yaw, pitch, weaponSlot: 0, buttons: held ? 0 : use });
  for (const e of g.tick().events) if (e.type === 'mission') say('signal', e.phase); else if (e.type === 'line') say('line', JSON.stringify((e as { text?: string }).text ?? e));
  if (held) continue; t += 1 / 30;
  const far = s.to ? Math.hypot(s.to[0] - p.position[0], s.to[1] - p.position[2]) : 0, late = s.to && t > 16;
  if (s.to ? far < 0.35 || late : t > (s.wait ?? (s.times ?? 0) / 2)) { if (late) stuck++; say(`step ${n}${late ? ` STUCK ${far.toFixed(1)} m short` : ''}`, JSON.stringify(s), 'at', p.position.map((v) => +v.toFixed(1)).join(' '), 'use', p.use); n++; t = 0; }
}
console.log(n === steps.length ? 'arrives' : `stops at step ${n}`, stuck ? `${stuck} times stuck` : '');
process.exitCode = n === steps.length && !stuck ? 0 : 1;
