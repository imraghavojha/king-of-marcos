import type { Vec3 } from '../../../shared/types.ts';
import { areas, hall, TORCHES } from '../../../../content/missions/15-open-gym/places.ts';
import { COUNT, horse } from '../../../../content/missions/15-open-gym/herd.ts';
import { wayOf } from '../herd.ts';
import { clamp, type Score } from '../score.ts';

const WARM = 0xffb469;
export const openGym: Score = (f) => {
  const go = f.age('herd/go'), hush = f.age('herd/hush'), w = f.t;

  // ---- The hall: lanterns on the rails of the track, and the light that falls out of the tall windows
  const quake = go >= 0 && go < 9 ? 0.75 + 0.25 * Math.sin(w * 31) : 1;
  if (!f.is('officers', 'ridge', 'last', 'complete')) {
    for (const [i, [u, v]] of ([[-22, -16], [0, -17], [22, -16], [-22, 14], [2, 14], [24, 13]] as const).entries()) f.light('lantern' + i, hall(u, v, 25.9), (2100 + 160 * Math.sin(w * 5 + i * 2)) * quake, 13, WARM, 120);
    for (const [i, u] of [-12, 0, 12].entries()) f.light('fall' + i, hall(u, -24, 25), 2600, 15, WARM, 150);
  }
  // Which doors can be opened, and what makes the noise.
  for (const id of ['gateFront', 'gateCourt', 'gateEast'] as const) if (f.active(id)) { f.light(id + 'Light', f.at(id, 0, 0.9), 520, 5, 0xffd9a0); f.put(id + 'Bar', 'plank', f.at(id, 0, -0.1), { yaw: 0.785, size: 1.1 }); }
  if (f.active('alarm')) { f.put('alarmBox', 'breaker', f.at('alarm'), { yaw: -2.36, size: 0.6 }); f.light('alarmLight', f.at('alarm', 0, 0.5), 260 + 120 * Math.sin(w * 3), 4, 0xff4a30); }
  if (f.active('board')) f.light('boardLight', f.at('board', 0, -0.6), 420, 6, 0xff5a3a);
  if (hush >= 0 && hush < 9) f.light('alarmFlash', hall(0, 0, 27), Math.sin(w * 9) > 0 ? 5200 : 300, 22, 0xff3a22, 120);

  // ---- The herd's dust. On maple it is chalk and straw, outside it is the whole street
  if (go >= 0 && go < 46) {
    const to = wayOf(f);
    for (let k = 0; k < COUNT; k += 2) {
      const h = horse(k, to, go), back = horse(k, to, Math.max(0, go - 0.5));
      if (!h || !back || h.speed < 5) continue;
      f.put('dust' + k, 'silt', [back.at[0], back.at[1] + 0.7, back.at[2]], { size: 2.6 + ((k * 7) % 5) * 0.35, far: 150 });
      if (k % 4 === 0) f.put('dustHigh' + k, 'silt', [back.at[0], back.at[1] + 1.9, back.at[2]], { size: 4.2, far: 150 });
    }
    for (let i = 0; i < 9 && go < 14; i++) f.put('hallDust' + i, 'silt', hall(-20 + (i % 5) * 10, -7 + (i % 3) * 7, 22), { size: 3 + clamp(go / 6) * 2 });
  }

  // ---- The opening: a man in an old coat keeps the free-throw line clean
  if (f.is('stable') && w < 16) {
    // He stops when he hears something outside.
    const listens = w > 6.4, sway = listens ? 0 : Math.sin(w * 2.7), at = hall(-7.6, 1.2 + sway * 0.12), yaw = -2.35;
    const head = f.at(at, sway * 0.22, 0, listens ? -0.42 : -0.86, yaw), lean = listens ? -0.24 : 0.12, grip = (up: number): Vec3 => f.at(head, 0, up, (listens ? 0.02 : 0.4) * up, yaw);
    f.put('broom', 'broom', head, { yaw, pitch: lean });
    f.actor('groom', 'owner', at, listens ? 'wait' : 'work', yaw, { rightHand: grip(1.18), leftHand: grip(0.84) });
    f.light('groomLamp', hall(-5.6, 2.6, 23.6), 1900, 8, 0xffc98a, 120);
  }

  // ---- The banner on Blanco's lawn
  const fell = f.age('banner/down'), base = areas.banner.center, tip = fell < 0 ? 0.02 * Math.sin(w * 1.1) : Math.min(1.5, 0.05 * Math.exp(fell * 1.9));
  f.put('warBanner', 'warBanner', base, { yaw: 0.35, roll: tip, far: 260 });
  if (fell < 0) { f.light('bannerFire', f.at(base, 1.6, 1, 0.8), 1700 + 340 * Math.sin(w * 9), 12, 0xff8a34, 200); f.put('bannerBlaze', 'blaze', f.at(base, 1.6, 0.05, 0.8), { size: 0.7 }); }
  if (f.active('rope')) f.light('ropeLight', f.at('rope', 0, 0.3), 460, 4, 0xffd27a);
  if (fell > 1.6 && fell < 6) for (let i = 0; i < 5; i++) f.put('fallDust' + i, 'silt', f.at(base, -2 - i * 1.7, 0.7, 0, 0.35), { size: 2 + (fell - 1.6) * 0.6 });
  // Tents and fires of the staff.
  for (const [i, at] of ([[-1293, 21.7, 199], [-1279, 20.6, 190], [-1270, 19.4, 180]] as Vec3[]).entries()) if (f.is('field', 'officers', 'ridge')) { f.put('watch' + i, 'blaze', f.at(at, 0, 0.05), { size: 0.55 }); f.light('watchLight' + i, f.at(at, 0, 0.9), 1000 + 200 * Math.sin(w * 8 + i), 9, 0xff8a34, 160); }

  // ---- The slope below Holland Street. One after another, from the middle outwards, as they notice that somebody is up there
  if (f.is('complete')) for (const [i, at] of TORCHES.entries()) {
    const lit = f.elapsed - 4.2 - (Math.abs((i % 17) - 8) / 8) * 5.5 - ((i * 37) % 11) * 0.12;
    if (lit > 0) f.put('far/torch' + i, 'torchFire', at, { size: 2.4 * clamp(lit * 3) });
  }
};
