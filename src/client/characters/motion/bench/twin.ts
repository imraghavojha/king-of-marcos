// Poses for bench/shader.mjs: what the leg part gets, and what legs.ts makes of it.
import { half2 } from '../../army/crowd.ts';
import { Tread } from '../army.ts';
import { legsPlanted } from '../legs.ts';
import { ramp } from './scenes.ts';
import { clips } from './soldiers.ts';
import type { Ground } from '../feet.ts';
import { packed } from './army.ts';
import { HERE } from './today.ts';

export async function samples(count = 48) {
  const { Rig, Pose } = await import('../../players/skeleton.ts'), { info, frames } = clips(), named = Object.fromEntries(info.clips.map((c: { name: string }) => [c.name, c])), flat = Float32Array.from(info.rest.flat() as number[]), rig = new Rig({ frames, clips: named, parent: info.parents, rest: flat, tips: info.tips } as never, {} as never), pose = new Pose(), data = await packed(HERE), tread = new Tread(), walk = data.clip.get('walk_a'), stand = data.clip.get('idle_a'), push = { staggerX: 0, staggerZ: 0 };
  const io = new Float32Array(count * 224), want = new Float32Array(count * 224), words = new Uint32Array(count * 8), rest = new Float32Array(160), P = new Float32Array(84), G = new Float32Array(112), again = new Float32Array(16); for (let j = 0; j < 28; j++) rest.set(flat.subarray(j * 3, j * 3 + 3), j * 4);
  // Over a slope, walking, then standing and turning. Every eleventh frame is kept.
  let z = 0, n = 0; for (let f = 0; n < count; f++) {
    const goes = f < 330, v = goes ? 1.6 : 0, phase = (f / 60) * (1.6 / named.walk.stride); z -= v / 60; const yaw = goes ? 0 : Math.sin(f / 40) * 1.5, y = (ramp.groundHeight as Ground)(0, z, 9); tread.step(data, goes ? walk : stand, goes ? walk : stand, 1, phase, phase, 0, y, z, yaw, 0, -v, 1, true, push, 1 / 60, f === 0, ramp.groundHeight as Ground); if (f % 11) continue;
    rig.sample(pose, goes ? named.walk : named.stand, phase % 1, 1, 0); rig.solve(pose, 0, 28); P.set(pose.p.subarray(0, 84)); G.set(pose.q.subarray(0, 112)); const put = (to: Float32Array) => { for (let j = 0; j < 28; j++) { to.set(P.subarray(j * 3, j * 3 + 3), (n * 56 + j) * 4); to.set(G.subarray(j * 4, j * 4 + 4), (n * 56 + 28 + j) * 4); } };
    put(io); tread.words(words, n * 8, half2); again.set(tread.out); legsPlanted(P, G, flat, again, 0); put(want); n++;
  } return { count, io, want, words, rest };
}
