import type { Vec3 } from '../../../shared/types.ts';
import { room, yaw } from '../../../../content/missions/03-dine-in/places.ts';
import { clamp, face, mix, type Frame, type Score } from '../score.ts';

// Black, violet neon, red lamps. The hall is the one warm room in it.
const NEON = 0x9a4dff, RED = 0xff3524, WARM = 0xffb469, FIRE = 0xff8a36;
const flicker = (f: Frame, k: number) => 1 + 0.15 * Math.sin(f.t * 8.7 + k * 2.1) + 0.08 * Math.sin(f.t * 21 + k);
/** Neon that has not been serviced since the owners ran. */
const hum = (f: Frame) => (Math.sin(f.t * 1.7) > 0.985 ? 0.25 : 1) * (0.96 + 0.04 * Math.sin(f.t * 60));
function fire(f: Frame, key: string, at: Vec3, cd: number, radius: number) {
  f.put(key + 'can', 'bucket', at, { size: 1.9, ground: true });
  f.light(key, f.at(at, 0, 1.3), cd * flicker(f, at[0]), radius, FIRE);
}

export const dineIn: Score = (f) => {
  const broken = f.has('truce/broken') || f.has('truce/over'), age = Math.max(f.age('truce/broken'), f.age('truce/over'));
  const early = f.is('among', 'supper') && !broken, last = f.is('home', 'complete');

  // ---- The place itself, from every side
  const n = hum(f);
  f.light('neonFront', room(0, -13.5, 4.6), 2300 * n, 20, NEON);
  f.light('neonLane', room(-9.5, -4, 3.4), 1200 * n, 13, NEON);
  f.light('neonPole', f.at('neon', 0, 6.4), 2600 * n, 24, NEON);
  f.light('neonBack', room(0, 12.6, 3), 1500, 12, RED);
  for (const x of [-4.6, 4.6]) f.light('red' + x, room(x, -11.2, 2.5), 1500 * flicker(f, x), 9, RED);
  if (!f.has('cooler/open')) f.light('cooler', room(-4.9, 6, 1.9), f.recent('cooler/bang', 0.5) ? 1500 : 420, 5, 0x9ed4ff);
  f.light('kitchen', room(0.6, 5, 2.3), 760, 8, 0xd3ddff);
  f.light('counter', room(0.4, -1.4, 2.3), 700, 7, WARM);

  // ---- The camp: fires on parking spaces, things in rows
  if (!last) {
    for (const [k, [name, cd]] of ([['kettle', 2300], ['fire', 2000], ['brazier', 1900], ['flood', 1500], ['hill', 1500], ['station', 1500]] as const).entries()) fire(f, 'camp' + k, f.at(name, 1.2, 0, 0.8), cd, 15);
    for (let i = 0; i < 6; i++) f.put('stock' + i, i % 3 === 2 ? 'cart' : 'crate', [2640 + i * 1.7, -32.6, -379 + (i % 2) * 0.4], { yaw: 0.05 * i, ground: true });
    for (let i = 0; i < 5; i++) { const at = mix([2722, -32.3, -393.6], [2656, -32.3, -352.4], i / 4); f.lamp('way' + i, f.at(at, 0, 0.9), true, 900); f.put('wayPost' + i, 'post', at, { ground: true }); }
    f.put('hoodFlag', 'flag', room(-3.4, -12.2), { yaw, size: 1.5 });
    f.put('hoodFlag2', 'flag', room(3.4, -12.2), { yaw, size: 1.5 });
  }
  // The queue and the cook who feeds it. They say thank you.
  if (early) {
    const cart = f.at('cook', 1.5, 0, 2.6);
    f.put('cart', 'cart', cart, { yaw: 1.2, ground: true });
    f.put('pot', 'bucket', f.at(cart, 0, 1.46), { size: 1.67 });
    f.actor('ladle', 'cook', f.at(cart, 0, 0, 1.1), 'work', Math.PI, { ground: true });
    f.lamp('cartLamp', f.at(cart, 0.5, 1.4), true, 900);
    for (let i = 0; i < 3; i++) f.put('cups' + i, 'cup', f.at(cart, -0.5 + i * 0.2, 1.42, 0.35));
    f.actor('tailor', 'owner', f.at('cobbler', 0, 0, 1.44), f.has('camp/awl') ? 'wave' : 'work', 0, { ground: true });
    f.put('bench', 'table', f.at('cobbler', 0, 0, 0.83), { ground: true });
    f.put('shoe', 'boot', f.at('cobbler', -0.09, 0.83, 0.83), { yaw: 0.4 });
    f.lamp('cobblerLamp', f.at('cobbler', 0.4, 0.8, 0.83), true, 480);
  }

  // ---- Supper. One lit booth.
  const spot = (x: number, up: number, d: number) => room(-1.35 + x, -3.3 + d, up);
  if (!broken) {
    const tally = f.recent('ledger/tally', 6), wrap = f.age('meal/wrap'), down = [...f.cues.keys()].includes('spoon/down');
    f.actor('quartermaster', 'quartermaster', room(-1.55, -2.7), tally ? 'write' : wrap >= 0 && wrap < 7 ? 'wrap' : down ? 'sit' : 'eat', yaw + Math.PI + (tally ? -0.2 : 0.05));
    f.light('supper', spot(0, 1.95, -0.6), 900, 5.5, WARM);
    f.light('candles', spot(0.4, 1.25, -0.7), 110 * flicker(f, 2), 2.4, 0xffa04f);
    f.put('ledger', 'ledger', spot(0, 0.83, -0.75), { yaw });
    f.put('quill', 'quill', spot(0.16, 0.89, -0.75), { yaw, roll: tally ? 0.2 * Math.sin(f.t * 7) : 1.3 });
    if (f.active('bread')) f.put('loaf', 'meal', spot(-0.45, 0.83, -0.8), { yaw });
    if (wrap >= 0) f.put('parcel', 'parcel', spot(-0.5, 0.84, -0.6), { yaw, size: 0.5 + 0.5 * clamp(wrap / 3) });
    // Every spoon that goes down rings a little, and the light over that man goes with it.
    if (f.recent('spoon/down', 0.5)) f.light('spoon', room(2.6, -5, 1.9), 260, 4, 0xffffff);
  }
  if (broken) {
    if (age < 1.2) f.light('flashTable', spot(0, 1.2, 0), 1600 * (1 - age / 1.2), 7, 0xffd9a0);
    if (f.has('booths/tip')) {
      const t = clamp(f.age('booths/tip') * 2.2);
      f.put('tipped', 'table', room(1.2, -5.6), { yaw: yaw + 0.5, roll: 1.49 * t });
      f.put('tipped2', 'table', room(-0.9, -7.4), { yaw: yaw - 0.7, roll: -1.49 * t });
    }
    f.light('hallBroken', room(0, -5.5, 2.4), Math.sin(f.t * 13) * Math.sin(f.t * 5.1) > 0.35 ? 260 : 1050, 9, WARM);
  }
  // Beaten, he goes back to his bench and counts.
  if (f.has('host/beaten')) {
    f.actor('counting', 'quartermaster', room(-1.55, -2.7), 'write', yaw + Math.PI);
    f.light('countLight', room(-1.35, -3.6, 1.6), 260, 4, WARM);
  }

  // ---- His stock, with the releases a little brighter than the rest
  const spilled = f.has('cases/spill'), tip = spilled ? clamp(f.age('cases/spill') / 0.76) : 0, trolley = f.at('barricade', -0.76 * tip, -1 + 0.26 * tip, 0, yaw);
  f.put('baggage', 'cart', trolley, { yaw, roll: -tip * 1.49 });
  for (let i = 0; i < 3; i++) f.put('load' + i, 'crate', f.at(trolley, -tip * (0.8 + i * 0.5), (1 - tip) * (1.34 + i * 0.47), tip * (i - 1) * 0.72, yaw), { yaw: yaw + tip * i, roll: tip * Math.PI });
  if (f.active('cutBand')) { f.put('strap', 'band', 'cutBand', { yaw }); if (broken) f.light('strapLight', f.at('stack', 0.6, 0.4, 0.7, yaw), 330, 3.4, WARM); }
  if (spilled) for (let i = 0; i < 4; i++) f.put('flour' + i, 'crate', f.at('stack', i * 0.55 * tip, -1.5 * tip, 0.6 * tip * (1 + (i % 2)), yaw), { yaw: yaw + i * 0.54, roll: (i - 1) * tip * 0.25 });
  if (f.active('pullChain')) {
    f.put('chain', 'chain', f.at('pullChain', 0, 1), { yaw, roll: 0.08 * Math.sin(f.t * 2.4) });
    f.put('catch', 'latch', 'shootLatch', { yaw, size: 1.35 });
    if (broken) f.light('chainLight', f.at('chain', 0, 0.7, 0.5, yaw), 360, 4, WARM);
  }
  if (f.active('breakerPin')) f.put('cold', 'pin', 'breakerPin', { yaw, size: 1.6, roll: f.recent('cooler/bang', 0.8) ? 0.25 * Math.sin(f.t * 40) : 0 });
  if (broken) { f.light('hatch', f.at('hatch', 0, 2.8), 620, 5, 0xa4ddff); f.lamp('roofLamp', room(-3.2, 4.8, 3.62), true, 520); }

  // ---- Her van: engine on, lights on, full of people who are not coming out
  const van = f.s.vehicles.find((v) => v.kind === 'suburban');
  if (van && van.health > 0) {
    const turn = 2 * Math.atan2(van.rotation[1], van.rotation[3]), on = (x: number, y: number, z: number) => f.at(van.position, x, y, z, turn);
    if (broken) {
      f.light('vanBeam', on(0, 0.95, -7), 2600, 20, 0xffe9c8);
      f.light('vanTail', on(0, 0.9, 3), 460, 7, RED);
      f.light('vanCab', on(0, 1.4, 0), 140, 3, WARM);
      for (let i = 0; i < 3; i++) f.actor('kid' + i, (['student', 'neighbour', 'roommate'] as const)[i], on(i === 1 ? 0.4 : -0.4, 0.4, 0.9 - (i >> 1) * 1.1), 'sit', turn);
    } else f.light('vanOff', on(0, 1.2, 0), 60, 3, WARM);
  }

  // ---- The road afterwards. Lamps, far out, that were not there a minute ago.
  if (last) {
    const t = f.age('camp/silence');
    for (let i = 0; i < 16; i++) if (t > 4 + i * 0.35) {
      const a = 1.1 + i * 0.33, at: Vec3 = [2688 + Math.sin(a) * 46, -32, -398 + Math.cos(a) * 40 - 6];
      f.lamp('ring' + i, at, i % 2 === 0, 300);
    }
    f.light('motelFar', [2741, -26.2, -432], 2200, 20, 0xffdf9e);
  }
  void mix; void face;
};
