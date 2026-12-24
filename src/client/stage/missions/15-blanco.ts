import type { Vec3 } from '../../../shared/types.ts';
import { ANIMS } from '../../../shared/constants.ts';
import { inside } from '../../../sim/region.ts';
import { CASK, doorstep, HOUSE, OPEN, PLACES, STAIRS } from '../../../../content/missions/15-open-gym/blanco.ts';
import type { Frame } from '../score.ts';

// What the house has ready for the day somebody comes (content/missions/15-open-gym/blanco.ts). The men are soldiers of the simulation, and
// what hurts is reckoned there. Here is only what they hold, push and hang up. All of it follows from signals and props, so somebody
// who joins late sees the same.
const WARM = 0xffb469, TOP = 29.39;
const close = (f: Frame, at: Vec3, r: number) => f.s.players.some((p) => Math.abs(p.position[1] - at[1]) < 14 && Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) < r);
/** Swings and comes to rest. */
const sway = (age: number, amp: number, rate: number, rest: number) => (age < 0 || age > rest * 3 ? 0 : amp * Math.exp(-age / rest) * Math.sin(age * rate));

export function hall(f: Frame) {
  if (!f.is('duel', 'officers', 'ridge')) return;
  doors(f);
  if (close(f, PLACES.bell, 40)) bell(f);
  if (close(f, PLACES.plan, 40)) plan(f);
  if (close(f, PLACES.shaft, 30)) pans(f);
  for (const side of ['west', 'east'] as const) if (close(f, STAIRS[side].well, 40)) casks(f, side);
  if (close(f, PLACES.switch, 40)) lever(f);
  if (f.has('hall/lantern') && f.age('hall/lantern') < f.age('hall/dark') && !(f.has('hall/light') && f.age('hall/light') < f.age('hall/lantern') - 0.1)) lantern(f);
}

// ---- The doors that stand open. Light falls out of them, and that is the sign
function doors(f: Frame) {
  if (!f.is('officers')) return;
  const [portal, back, balcony] = OPEN;
  if (close(f, portal.at, 120)) {
    // Two lamps on the threshold, and the light of the lobby on the steps between them. The other two doors stay black.
    for (const [k, [x, z]] of [[-1326.35, 209.95], [-1323.75, 213.05]].entries()) f.lamp('hall/porch' + k, [x, 23.67, z], true, 240);
    f.light('hall/spill', [portal.at[0] - 0.4, 24.7, portal.at[2] + 0.4], 1500 + 90 * Math.sin(f.t * 4.1), 11, WARM, 150);
  }
  if (close(f, back.at, 90)) {
    const [x, y, z] = doorstep.back;
    f.put('hall/prop', 'keg', [x + 0.95, y - 0.05, z - 1.25], { yaw: 0.4, size: 0.85, far: 70 });
    f.lamp('hall/backLamp', [x - 1.1, y - 0.05, z - 1.1], true, 200);
    f.light('hall/backSpill', [back.at[0], y + 1.4, back.at[2] - 0.5], 1000 + 60 * Math.sin(f.t * 3.7), 9, WARM, 110);
  }
  if (close(f, balcony.at, 60)) f.light('hall/captain', [balcony.at[0] - 0.6, TOP + 1.3, balcony.at[2] + 0.7], 420, 6, WARM, 90);
}

// ---- The dinner bell on the landing, and its hammer
function bell(f: Frame) {
  const [x, y, z] = PLACES.bell, age = f.age('hall/bell'), looks = f.recent('hall/silent', 5) ? 0.05 * Math.sin(f.t * 21) : 0;
  for (const s of [-1, 1]) f.put('hall/bellPost' + s, 'post', [x + 0.56 * s, y, z], { size: 1.84, far: 45 });
  f.put('hall/bell', 'bell', [x, y + 1.96, z], { size: 1.35, roll: sway(age % 1.1 < 1.1 && age < 6 ? age % 1.1 : age - 5, 0.4, 10, 0.7) + looks, far: 60 });
  // It hangs on a nail in the left post. The boy takes it when he rings; whoever was here before him has it in his bag.
  if (f.active('hall/hammer')) { f.put('hall/hammerStick', 'staff', [x - 0.56, y + 0.72, z - 0.13], { size: 0.24, far: 30 }); f.put('hall/hammerHead', 'onion', [x - 0.56, y + 1.16, z - 0.13], { size: 1.6, far: 30 }); f.light('hall/hammerLight', [x, y + 1.3, z - 0.7], 120, 3, WARM, 30); }
}

// ---- The plan of the hall, on the great table
function plan(f: Frame) {
  const [x, y, z] = PLACES.plan, up = y + 0.83, burns = f.has('hall/burns') && !f.has('hall/plan'), age = f.age('hall/burns');
  if (f.active('hall/plan')) {
    for (const [k, [u, v, a]] of ([[0, 0, 0.2], [0.26, 0.08, 0.5], [-0.24, 0.12, -0.1]] as const).entries()) if (!burns || age < 5 + 4 * k) f.put('hall/page' + k, 'letterPage', [x + u, up + 0.004 * k, z + v], { yaw: a, size: 1.7, far: 30 });
    if (!burns) f.light('hall/planLight', [x, up + 0.6, z], 160, 3, WARM, 40);
  }
  // First the pins, and then paper after paper into the candle.
  if (burns && age < 14) { f.put('hall/planFire', 'torchFire', [x + 0.1 * Math.sin(age), up + 0.05, z], { size: 0.25 + 0.04 * Math.min(age, 10), far: 60 }); f.light('hall/planBurns', [x, up + 0.5, z], 500 + 160 * Math.sin(f.t * 13), 6, 0xff9a4a, 70); }
  if (f.has('hall/burnt')) f.put('hall/embers', 'flame', [x, up, z], { size: 0.3 + 0.1 * Math.sin(f.t * 5), far: 20 });
}

// ---- Pans on two strings across the builders' stair
const NOTE = [[-0.62, 0.9, 0.05], [-0.28, 0.7, 0.16], [0.02, 1.1, 0.08], [0.33, 0.8, 0.19], [0.64, 1, 0.06]] as const;
function pans(f: Frame) {
  const [x, , z] = PLACES.shaft;
  PLACES.strings.forEach((y, k) => {
    const cut = f.age('hall/strings'), rang = f.age(`hall/pans/${k + 1}`), fell = Math.max(cut, rang), down = fell < 0 ? 0 : Math.min(0.55, 4.9 * fell * fell), yaw = k ? 0.6 : -0.75;
    if (fell < 0) f.put('hall/string' + k, 'staff', [x - 0.75 * Math.cos(yaw), y + 0.56, z + 0.75 * Math.sin(yaw)], { yaw, roll: -Math.PI / 2, size: 0.8, far: 24 });
    for (const [i, [u, size, drop]] of NOTE.entries()) {
      const swing = sway(rang, 0.9, 14 + i, 0.8) + 0.03 * Math.sin(f.t * 1.3 + i * 2 + k);
      f.put(`hall/pan${k}/${i}`, i % 2 ? 'soupBowlEmpty' : 'tinMug', [x + u * Math.cos(yaw), y + 0.5 - drop - down, z - u * Math.sin(yaw)], { yaw: yaw + i, roll: (i % 2 ? 1.4 : 0.3) + swing, size: (i % 2 ? 1.5 : 1.8) * size, far: 24 });
    }
    if (fell < 0) f.light('hall/panGlint' + k, [x, y + 0.9, z], 70, 2.5, 0xcfe0ff, 24);
  });
}

// ---- Casks at the head of both stairs, and the one that falls
function casks(f: Frame, side: 'west' | 'east') {
  const { well, stand } = STAIRS[side], [x, , z] = well, age = f.age('hall/cask/' + side), [sx, , sz] = stand[side === 'west' ? 5 : 6];
  // Three by the wall, which is the plan. Enough for one evening.
  for (const [k, [u, v, up]] of ([[0, 0, 0], [0.6, 0.12, 0], [0.3, 0.06, 0.75]] as const).entries()) f.put(`hall/stack/${side}${k}`, 'keg', [sx + u, TOP + up, sz + v], { yaw: k, far: 40 });
  if (age < 0 || age > 9) return;
  const s = age - CASK.warns, side0 = Math.floor(f.cues.get('hall/cask/' + side)! / 7) % 6;
  if (s < 0) { f.put('hall/cask/' + side, 'keg', [x + 0.95 * Math.cos(side0), TOP + 0.96, z + 0.95 * Math.sin(side0)], { roll: Math.PI / 2, yaw: side0, pitch: 0.16 * Math.sin(age * 9), size: 1.1, far: 60 }); return; }
  const floor = 17.95 + 0.3, y = Math.max(floor, TOP + 1 - 4.905 * s * s), t = Math.min(s, Math.sqrt((TOP + 1 - floor) / 4.905));
  // From rail to rail, and at the bottom it is staves.
  if (y > floor) f.put('hall/cask/' + side, 'keg', [x + 0.6 * Math.cos(side0 + t * 2.4), y, z + 0.6 * Math.sin(side0 + t * 2.4)], { roll: Math.PI / 2 + t * 3, yaw: side0 + t * 2, pitch: t * 4, size: 1.1, far: 80 });
  else for (let k = 0; k < 6; k++) f.put(`hall/stave/${side}${k}`, 'plank', [x + (0.3 + 0.13 * k) * Math.cos(k * 1.05 + side0), 17.98 + 0.02 * k, z + (0.3 + 0.13 * k) * Math.sin(k * 1.05 + side0)], { yaw: k * 1.9, size: 0.3, far: 40 });
}

// ---- The board in the cellar
function lever(f: Frame) {
  const [x, y, z] = PLACES.switch;
  f.put('hall/board', 'breaker', [x, y + 1.25, z], { yaw: 0.45, size: 0.8, far: 40 });
  if (f.active('hall/switch')) f.light('hall/boardLight', [x, y + 1.5, z + 0.5], 200, 3.5, 0xff6a4a, 40);
  else f.put('hall/boardLed', 'led', [x, y + 1.6, z + 0.12], { yaw: 0.45, size: 1.4, far: 40 });
}

// ---- Two men and one lantern. In the dark it is the only light in the house, and one sees it coming
const WALKS = new Set((['walk', 'run', 'operate', 'carry'] as const).map((a) => ANIMS.indexOf(a)));
function lantern(f: Frame) {
  const a = f.s.soldiers;
  let best = 9e9, k = -1;
  for (let i = 0; i < a.count; i++) {
    if (!WALKS.has(a.anim[i]) || a.y[i] > TOP + 0.5 || !inside(HOUSE, a.x[i], a.y[i], a.z[i])) continue;
    // On one of the two stairs, or down in the corridor. Others walk about in this house as well.
    if (!(a.y[i] < 19 && a.x[i] < -1270) && !(['west', 'east'] as const).some((k) => Math.hypot(a.x[i] - STAIRS[k].well[0], a.z[i] - STAIRS[k].well[2]) < 5)) continue;
    // The one who is furthest on his way down.
    const left = Math.hypot(a.x[i] - PLACES.switch[0], a.z[i] - PLACES.switch[2]) + 4 * (a.y[i] - PLACES.switch[1]);
    if (left < best) [best, k] = [left, i];
  }
  if (k < 0) return;
  const at = f.at([a.x[k], a.y[k], a.z[k]], 0.38, 0.75, -0.3, a.yaw[k]);
  f.put('hall/lantern', 'lamp', at, { yaw: a.yaw[k], far: 60 });
  f.put('hall/lanternFlame', 'flame', [at[0], at[1] + 0.18, at[2]], { size: 0.8, far: 90 });
  // Not f.light(): that one goes out with the house.
  f.put('hall/lanternLight', 'light', [at[0], at[1] + 0.25, at[2]], { cd: 900 + 70 * Math.sin(f.t * 6), radius: 10, color: WARM, far: 90 });
}
