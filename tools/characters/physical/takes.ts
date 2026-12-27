// The moment a throw takes hold of somebody who runs, sprints, ducks, aims, reels or stands: no joint may leap in the picture in which the loose body takes over from the clips.
//   node --experimental-strip-types tools/characters/physical/takes.ts [part of a name]
import { Button as B, type InputFrame, type Vec3 } from '../../../src/shared/types.ts';
import { moved, SCENES } from './moved.ts';
const names = 'pelvis spine1 spine2 spine3 chest neck head'.split(' ');
const DOES: Record<string, (t: number) => Partial<InputFrame>> = { stands: () => ({}), runs: () => ({ moveY: 1 }), sprints: () => ({ moveY: 1, buttons: B.sprint }), sideways: () => ({ moveX: 1, buttons: B.aim }), ducks: () => ({ buttons: B.crouch, moveY: 0.6 }), aims: () => ({ buttons: B.aim }), reels: () => ({ moveY: 1 }) };
const FROM: Record<string, Vec3> = { behind: [0, 1, -4.2], before: [0, 1.5, 4.2], side: [4.2, 1.2, 0], up: [0.6, 3.5, -2.5] };
export interface Start { name: string; /** The most a joint moves in one picture beyond what it did in the picture before, metres; which one, and seconds after the throw. */ leap: number; joint: string; at: number; /** The same with the way of his hips taken out. */ within: number; /** The same as `leap`, in the first 0.12 s only. */ early: number; /** How far his head goes below his hips before he lies, metres. */ dives: number }
export async function start(does: string, from: string, when = 40): Promise<Start> {
  const name = `${does} ${from} ${when}`, dv = FROM[from], out: Start = { name, leap: 0, joint: '', at: 0, within: 0, early: 0, dives: 0 };
  SCENES[name] = { course: { pieces: [{ id: 'ground', at: [0, 0, 0], blocks: [{ at: [0, -0.5, 0], half: [60, 0.5, 60] }], keys: [] }] }, start: [0, 0, 20], seconds: 2.4 + when / 30, keys: (t) => (t < when + 12 ? DOES[does](t) : {}),
    act: (g, t) => { if (does === 'reels' && t === when - 7) g.runtime.act({ throw: [0, 0, -1.6], stands: true } as never); if (t === when) g.runtime.act({ throw: dv }); } };
  let one: Float32Array | null = null, two: Float32Array | null = null, first = -1;
  try { await moved(name, undefined, (t, now, p) => {
    if (first < 0 && p.floored) first = t;
    if (process.env.SHOW && first >= 0 && t - first < 0.2 || process.env.SHOW && first < 0 && t > when / 30 + 0.3) console.log((t - first).toFixed(3), 'hips', [0, 1, 2].map((k) => now[k].toFixed(3)).join(), 'feet', [21, 25].map((j) => [0, 1, 2].map((k) => now[j * 3 + k].toFixed(2)).join()).join(' '), 'head', [0, 1, 2].map((k) => now[18 + k].toFixed(2)).join());
    if (one && two && first >= 0 && t - first < 0.35) for (let j = 0; j < 28; j++) {
      const d = [0, 1, 2].map((k) => now[j * 3 + k] - 2 * one![j * 3 + k] + two![j * 3 + k]), h = [0, 1, 2].map((k) => now[k] - 2 * one![k] + two![k]), all = Math.hypot(...d);
      if (t - first < 0.12) out.early = Math.max(out.early, all);
      if (all > out.leap) { out.leap = all; out.joint = names[j] ?? String(j); out.at = t - first; }
      out.within = Math.max(out.within, Math.hypot(d[0] - h[0], d[1] - h[1], d[2] - h[2]));
    }
    if (first >= 0 && t - first < 0.5) out.dives = Math.max(out.dives, now[1] - now[16]);
    two = one; one = now;
  }); } finally { delete SCENES[name]; }
  return out;
}
if (process.argv[1]?.endsWith('takes.ts')) for (const does of Object.keys(DOES)) for (const from of Object.keys(FROM)) for (const when of (process.env.WHEN ?? '40,47').split(',').map(Number)) if (`${does} ${from}`.includes(process.argv[2] ?? '')) { const s = await start(does, from, when); console.log(`${s.name.padEnd(22)} leap ${s.leap.toFixed(2)} m, ${s.joint} at ${s.at.toFixed(2)} s, without his hips ${s.within.toFixed(2)}, at once ${s.early.toFixed(2)}, dives ${s.dives.toFixed(2)}`); }
