import type * as T from 'three/webgpu';
import { NAMES } from '../../../../content/names.ts';
import { court } from '../../../../content/missions/06-home-court/places.ts';
import type { Decals } from '../../render/decals.ts';
import { fixtures } from '../fixtures.ts';
import { cases } from '../things/cases.ts';
import { cloth } from '../things/cloth.ts';
import { dam } from '../things/dam.ts';
import { gym } from '../things/gym.ts';
import { iron, paint, steel } from '../things/grips.ts';
import { look, sides, w, type Look, type Make, type Thing } from '../things/make.ts';
import { newyear } from '../things/newyear.ts';
import { table } from '../things/table.ts';
import { FLOOR, straw } from './06-camp.ts';

const quarter = Math.PI / 2;
const maroon = paint(0x582235), gold = look('scenic', 0xe4bc78), cream = look('scenic', 0xf4e7c7);
type Lettering = (m: Make, ink: Look, text: string, x: number, y: number, height: number) => void;
function put(m: Make, thing: Thing, x: number, y: number, z: number, yaw = 0) {
  m.at([x, y, z], [0, yaw, 0], () => thing.draw(m));
}

// The counters are already solid. Fit the tack and cookware between the
// tills and end posts, not in the narrow lane behind the stall.
function kiosk(m: Make, south: boolean, stencil: Lettering) {
  m.box(maroon, [0, 3.635, 0.38], [5.98, 0.556, 0.036]);
  for (const s of sides) {
    m.box(gold, [s * 1.93, 3.635, 0.4], [1.78, 0.025, 0.008], [0, 0, 0], 0);
    m.box(gold, [0, 3.635 + s * 0.24, 0.4], [5.9, 0.018, 0.008], [0, 0, 0], 0);
  }
  m.at([0, 0, 0.4], [0, 0, 0], () => stencil(m, cream, NAMES.TXST, -0.68, 3.45, 0.37));
  if (south) {
    put(m, newyear.saddlePeg, -2.815, 1.99, 0, -quarter);
    put(m, newyear.workSaddle, -2.435, 2.08, 0, -quarter);
    put(m, table.soupPotEmpty, -0.57, 1.09, 0.14, -0.4);
    put(m, table.loaf, -0.03, 1.09, 0.305, 0.37);
    put(m, table.tinMug, 0.51, 1.09, 0.31, 2);
    put(m, table.takeawayBag, 2.03, 1.09, -0.24, -0.17);
    put(m, dam.wedgeCrate, 0.26, 1.09, -0.18, 0.08);
  } else {
    put(m, table.flourSack, -2.1, 1.09, -0.12, 0.18);
    put(m, table.soupBowlEmpty, 0.19, 1.09, 0.17);
    put(m, newyear.foldedBlanket, 1.98, 1.09, 0.19, -0.16);
  }
}

// West floor panel 184. Only trampled straw, papers and cloth underfoot.
// Leave both service gates and the turn around the bread cart open.
function bedding(m: Make) {
  for (const [i, [x, z, yaw]] of [[-25.45, 27.5, -0.24], [-22.69, 11.8, 1.26], [-22.7, 5.15, 1.65],
    [-29.89, 15.27, 1.37], [-24.6, -10.9, 1.8], [-26.9, -19, 0.2], [-28.31, 32, 0.66]].entries()) {
    m.at([x, 0.003, z], [0, yaw, 0], () => {
      if (i === 0 || i === 1 || i === 3) put(m, cloth.groundBlanket, 0, 0, 0);
      else m.at([0, 0, 0], [0, 0, 0], () => newyear.blanketHeap.draw(m), [1, 0.55, 1]);
      for (let j = 0; j < 1 + i % 3; j++) {
        const k = i * 3 + j, side = (i + j) % 2 ? 1 : -1;
        m.at([0.68 * w(k + 5), -0.395, side * (0.54 + 0.16 * w(k))], [0, 0.83 * w(k + 13), 0], () => {
          m.at([0, 0, -0.665], [0, 0, 0], () => straw(m, 0, 0, 0.55 + 0.27 * w(k + 2), k));
        });
      }
    });
  }
  for (const [x, z] of [[-28.57, 22.17], [-27.9, 21.84], [-24.6, 14.22], [-26.1, -22.11]]) {
    put(m, table.letterPage, x, 0.003, z, x * z);
  }
}

export function concourse(surface: T.Material, stencil: Lettering) {
  return fixtures('West concourse stalls and bedding', surface, attach => {
    for (const [panel, z] of [[481, -25], [482, 26]]) {
      attach(panel, m => m.at([-27.002, 0, z], [0, quarter, 0], () => kiosk(m, z > 0, stencil)));
    }
    attach(184, bedding);
    // The cases sit in shallow wall recesses, projecting less than a boot.
    for (const [panel, z] of [[92, 20.73], [86, -12.19]]) {
      attach(panel, m => m.at([-31.399, 0, z], [0, -quarter, 0], () => cases.trophyCase.draw(m), [1, 1, 0.46]));
    }
    for (const [panel, x, z, y] of [[95, -29.94, 30.07, 4.71], [91, -31.5, 15.27, 4.32], [89, -31.5, 4.28, 4.53], [85, -31.5, -17.7, 4.65]]) {
      attach(panel, m => m.at([x, y, z], [0, quarter, 0], () => {
        for (const s of sides) m.box(iron, [0.66 * s, 0.08, 0.066], [0.038, 0.08, 0.17]);
        m.rod(steel, [-0.79, 0.08, 0.13], [0.79, 0.08, 0.13], 0.042);
        m.at([0, 0, 0.13], [0, 0, 0], () => (panel === 89 ? gym.oldBannerHalf : gym.oldBanner).draw(m), 1.97);
      }));
    }
    for (const [panel, z] of [[280, -12.75], [291, 4.25], [297, 12.75]]) {
      attach(panel, m => m.at([-18.568, 0, z], [0, -quarter, 0], () => {
        for (const y of [0.22, 0.28, 3.49]) m.box(gold, [0, y, 0], [6.12, 0.026, 0.009], [0, 0, 0], 0);
        stencil(m, cream, NAMES.TXST, -2.46, 2.37, 0.68);
        put(m, newyear.shirtOnNail, 1.83, 1.84, 0.014, Math.PI);
      }));
    }
  });
}

export function westTracks(decals: Decals, building: number) {
  const owner = building * 65536 + 184;
  for (const [x, z, size] of [[-29.35, 25.53, 1.64], [-28.72, 25.19, 0.98], [-28.55, 24.65, 0.56], [-28.6, 23.84, 0.61],
    [-28.2, 22.89, 1.12], [-27.58, 22.65, 0.54], [-25.12, 27.11, 1.32], [-23.83, 13.24, 1.78], [-23.43, 12.35, 1.18],
    [-30.19, -1.15, 1.55], [-29.5, -0.99, 0.87], [-28.78, -0.72, 0.66]]) {
    decals.add({ kind: 'mud', owner, position: court(x, FLOOR, z), normal: [0, 1, 0], size, amount: 0.32, seed: 210 + z * 2 });
  }
}
