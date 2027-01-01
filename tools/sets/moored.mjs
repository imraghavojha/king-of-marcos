// What the city draws past its own bodies, and somebody leans on or swims against. A panel of the city has one box; what hangs on it is drawn only.
// Here it gets its body in the set of every mission that comes near (build.mjs), so the city need not be made anew and no panel gets another number.
// tools/sets/hulls.mjs finds more of it: it swims through all water and looks where the drawing touches him.
import { readFileSync } from 'node:fs';

const lake = JSON.parse(readFileSync(new URL('../city/heroes/lake-hall/hero.json', import.meta.url))),
  /** From the drawing board of the model (x to the right, y to the front, z up) into the world. */
  put = (key, model, [x, y, z]) => ({
    key,
    model,
    position: [
      lake.origin[0] + x * Math.cos(lake.yaw) - y * Math.sin(lake.yaw),
      lake.origin[1] + z,
      lake.origin[2] - y * Math.cos(lake.yaw) - x * Math.sin(lake.yaw),
    ],
    yaw: lake.yaw,
  });
/** tools/city/heroes/lake-hall/moored.py and the landing in model.py beside it. */
export const DRAWN = [
  put('boat/east', 'tourBoat', [2, 19.18, -3.92]),
  put('boat/west', 'tourBoat', [12.65, 19.18, -3.92]),
  put('landing/beam', 'landingBeam', [5.5, 17.49, -3.86]),
];
const both = [-1, 1],
  box = (x, up, z, u, h, w) => ({ at: [x, up, z], half: [u, h, w], yaw: 0 });
export const CITY_SHAPES = {
  // The hull is a floor of the city too, and a floor stops only the middle of a man (World.blocked): a swimmer had his shoulder and his head in it.
  // Posts and awning give way: thin, cloth, and over his head.
  tourBoat: {
    boxes: [box(0, -0.345, 0, 4.51, 0.345, 1.345)].concat(
      both.flatMap((q) => [
        // The three white steps of bow and stern.
        ...[0, 1, 2].map((j) => box(q * (4.49 + 0.15 * j), -0.12, 0, 0.105, 0.445, 1.265 - 0.205 * j)),
        // The board across, the side with its rail, and the bench.
        box(q * 4.36, 0.75, 0, 0.08, 0.365, 1.285),
        box(0, 0.7175, q * 1.265, 4.52, 0.4175, 0.075),
        box(0, 0.8, q * 0.94, 3.945, 0.08, 0.245),
      ]),
    ),
  },
  landingBeam: { boxes: [0, 1, 2, 3, 4, 5].map((k) => box(-23.5 + (47 / 6) * (k + 0.5), 0, 0, 47 / 12, 0.195, 0.11)) },
};
