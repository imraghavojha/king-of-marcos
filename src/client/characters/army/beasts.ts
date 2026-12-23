import type { Man } from './march.ts';
import type { ArmyData } from './data.ts';
import { bits, half2, unorm2, type Crowd } from './crowd.ts';
import { COMMAND_WORDS } from './compute.ts';
import { PartFlag, type Outfit } from './outfit.ts';

// Fallback rest frames from tools/characters/army/beasts.py for meshes arriving before the clips.
const HORSE = {
  parents: [
    -1, 0, 1, 2, 3, 4, 5, 2, 7, 8, 9, 0, 11, 12, 2, 14, 15, 16, 5, 5, 0, 20, 21, 22, 0, 24, 25, 26, 5, 5, 1, 5, 0, 0, 0, 0, 0, 0, 0, 0,
  ],
  rest: new Float32Array([
    0, 1.33, 0.52, 0, 1.36, 0.2, 0, 1.36, -0.32, 0, 1.34, -0.74, 0, 1.6, -1.05, 0, 1.8, -1.32, 0, 1.66, -1.33, -0.2, 1.16, -0.52, -0.25,
    0.9, -0.37, -0.277, 0.5, -0.41, -0.277, 0.2, -0.365, 0, 1.47, 0.84, 0, 1.12, 0.98, 0, 0.72, 0.95, 0.2, 1.16, -0.52, 0.25, 0.9, -0.37,
    0.277, 0.5, -0.41, 0.277, 0.2, -0.365, -0.07, 1.86, -1.33, 0.07, 1.86, -1.33, -0.17, 1.2, 0.48, -0.215, 0.93, 0.36, -0.2, 0.6, 0.655,
    -0.195, 0.21, 0.52, 0.17, 1.2, 0.48, 0.215, 0.93, 0.36, 0.2, 0.6, 0.655, 0.195, 0.21, 0.52, -0.09, 1.7, -1.45, 0.09, 1.7, -1.45, 0,
    1.6, -0.04, 0, 1.52, -1.58, 0, 1.33, 0.52, 0, 1.33, 0.52, 0, 1.33, 0.52, 0, 1.33, 0.52, 0, 1.33, 0.52, 0, 1.33, 0.52, 0, 1.33, 0.52,
    0, 1.33, 0.52,
  ]),
};
const DOG = {
  parents: [
    -1, 0, 1, 2, 3, 4, 5, 2, 7, 8, 9, 0, 11, 12, 2, 14, 15, 16, 5, 5, 0, 20, 21, 22, 0, 24, 25, 26, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  ],
  rest: new Float32Array([
    0, 0.62, 0.3, 0, 0.63, 0.12, 0, 0.62, -0.17, 0, 0.66, -0.3, 0, 0.77, -0.38, 0, 0.86, -0.43, 0, 0.83, -0.47, -0.08, 0.55, -0.27, -0.09,
    0.41, -0.19, -0.09, 0.17, -0.21, -0.09, 0.06, -0.22, 0, 0.62, 0.42, 0, 0.5, 0.52, 0, 0.36, 0.57, 0.08, 0.55, -0.27, 0.09, 0.41, -0.19,
    0.09, 0.17, -0.21, 0.09, 0.06, -0.22, -0.05, 0.93, -0.42, 0.05, 0.93, -0.42, -0.08, 0.56, 0.3, -0.09, 0.38, 0.22, -0.09, 0.2, 0.38,
    -0.09, 0.06, 0.35, 0.08, 0.56, 0.3, 0.09, 0.38, 0.22, 0.09, 0.2, 0.38, 0.09, 0.06, 0.35, 0, 0.62, 0.3, 0, 0.62, 0.3, 0, 0.62, 0.3, 0,
    0.62, 0.3, 0, 0.62, 0.3, 0, 0.62, 0.3, 0, 0.62, 0.3, 0, 0.62, 0.3, 0, 0.62, 0.3, 0, 0.62, 0.3, 0, 0.62, 0.3, 0, 0.62, 0.3,
  ]),
};
export function prepareBeasts(data: ArmyData) {
  if (!data.skeletons[1]) data.skeletons.push(HORSE);
  if (!data.skeletons[2]) data.skeletons.push(DOG);
}

function kit(source: Outfit, data: ArmyData, dog: boolean): Outfit {
  const l = source.look;
  const names = dog
    ? ['dog_body', l.dog?.collar === 'none' ? '' : 'dog_collar', l.dog?.collar === 'coat' ? 'dog_coat' : '']
    : ['horse_body', 'horse_mane', 'horse_tack', 'horse_barding_' + (l.mount?.barding ?? 'cloth')];
  const parts = names.flatMap((n) => data.part.get(n) ?? []),
    dress = source.dress.slice();
  dress.fill(0, 0, 32);
  dress.fill(0, 45);
  parts.forEach((p, i) => {
    dress[i] = p.id | PartFlag.worn;
  });
  return {
    ...source,
    parts,
    dress,
    flags: parts.map(() => PartFlag.worn),
    helmet: -1,
    heldAt: -1,
    shieldAt: -1,
    solid: [0, 1, 2, 3].map((k) => parts.reduce((sum, p) => sum + p.lods[k][1], 0)),
    cards: [0, 0, 0, 0],
  };
}

/** Both species share the human index and pose dispatches, with their own inverse binds. */
export class Beast {
  slot: number;
  outfit: Outfit;
  cycle = 0;
  frame = -1;
  idle;
  walk;
  run;
  fall;
  constructor(c: Crowd, m: Man, dog: boolean) {
    this.outfit = kit(m.outfit, c.data, dog);
    this.slot = c.alloc(this.outfit);
    this.cycle = m.offset;
    const clips = c.data.clips.filter((x) => x.skeleton === (dog ? 2 : 1) || x.name.startsWith(dog ? 'dog_' : 'horse_'));
    this.idle = clips.find((x) => /idle|stand/.test(x.name));
    this.walk = clips.find((x) => /walk|trot/.test(x.name));
    this.run = clips.find((x) => /run|gallop|charge/.test(x.name));
    this.fall = clips.find((x) => /death|fall/.test(x.name));
  }
  draw(c: Crowd, m: Man, dog: boolean, frame: number, dt: number) {
    if (this.slot < 0 || c.commandCount >= c.budget.live - (dog ? 0 : 1)) return false;
    const lod = m.distance < 7 ? 0 : m.distance < 17 ? 1 : m.distance < 42 ? 2 : 3;
    const n = this.outfit.solid[lod];
    if (!c.solid.add(this.slot, lod, n)) return false;
    if (m.distance < 44) c.shadow.add(this.slot, 3, this.outfit.solid[3]);
    const o = c.command(),
      a = c.commands;
    a.fill(0, o, o + COMMAND_WORDS);
    const p = m.position;
    a[o] = bits(p[0]);
    a[o + 1] = bits(p[1]);
    a[o + 2] = bits(p[2]);
    a[o + 3] = bits(m.yaw);
    const clip = !m.alive ? this.fall : m.speed < 0.2 ? this.idle : m.speed > 3 ? this.run : this.walk;
    this.cycle += m.speed < 0.2 ? dt / (clip?.seconds ?? 2) : m.travel / (clip?.stride || (dog ? 1.42 : 3.65));
    if (clip) {
      const f = clip.loop ? (this.cycle % 1) * clip.count : Math.min(1, m.elapsed / clip.seconds) * (clip.count - 1);
      const i = Math.floor(f),
        j = i + 1 < clip.count ? i + 1 : clip.loop ? 0 : i;
      a[o + 4] = (clip.start + i) | ((clip.start + j) << 16);
      a[o + 8] = unorm2(f - i, 0);
    }
    a[o + 17] = this.slot | (this.frame === frame - 1 ? 0 : 8192) | ((dog ? 2 : 1) << 16);
    a[o + 18] = half2(1, 1);
    a[o + 19] = half2(Math.min(1, m.speed * 0.52), m.alive ? 0 : Math.min(1, m.elapsed * 1.3));
    a[o + 31] = bits(this.cycle % 1);
    a[o + 32] = clip ? 0 : 1;
    this.frame = frame;
    return true;
  }
}
