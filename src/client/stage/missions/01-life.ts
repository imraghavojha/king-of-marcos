import type { Vec3 } from '../../../shared/types.ts';
import * as life01 from '../../../../content/missions/01-quiet-hours/life.ts';
import { face, type Frame, type Model } from '../score.ts';

// What one sees of the ten small situations of mission 1 (content/missions/01-quiet-hours/life.ts): the people of the town,
// what they and the soldiers have in their hands, and the lights. Everything follows from the tick and from the signals
// that every snapshot carries. In the act "run" and on the drive nothing of it is drawn.
const { two, YAW2 } = life01, AMBER = 0xff9a2e, WARM = 0xffb66a;
type More = { yaw?: number; pitch?: number; roll?: number; size?: number; far?: number };

export function life(f: Frame) {
  const k: life01.Clock = { t: f.t, act: f.id, age: (signal) => f.age(signal) };
  const put = (key: string, model: Model, at: Vec3, more: More = {}) => f.put('life/' + key, model, at, { far: 26, ...more });
  const folk = (p: life01.Folk, far = 45) => {
    // Whoever stands still looks at somebody who comes close. Nobody says anything.
    const guest = p.moves || p.pose === 'sit' || p.pose === 'cower' ? undefined : f.s.players.find((q) => Math.abs(q.position[1] - p.at[1]) < 1.6 && Math.hypot(q.position[0] - p.at[0], q.position[2] - p.at[2]) < 1.9);
    f.actor('life/' + p.id, 'resident', p.at, p.pose, guest ? face(p.at, guest.position) : p.yaw, { far });
  };
  // After the horn what they have left lies about for whoever is still beside it. The people have gone within ten seconds.
  const here = (at: Vec3, r = 26) => f.is('home') || (f.is('run', 'armed', 'truck') && f.s.players.some((p) => Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) < r && Math.abs(p.position[1] - at[1]) < 5));
  if (f.is('home') || here(life01.KEYS, 9)) cars(f, k, put);
  if (here(life01.SLEEPER)) stairs(f, k, put, folk);
  if (here(life01.MONITOR)) monitor(f, k, put);
  if (here(life01.DOOR)) door(f, k, put, folk);
  if (here(life01.CHALK[0].at, 40)) chalk(f, k, put);
  // These three are out of doors. They are seen from far away, and not at all while everything falls down.
  if (f.is('home', 'armed', 'truck')) { star(f, k, put); fire(f, k, put); }
  if (f.is('armed', 'truck')) { ice(f, k, put); nurse(f, k, put, folk); }
  if (f.is('truck')) lamp(f, k, put, folk);
}
type Put = (key: string, model: Model, at: Vec3, more?: More) => void;
type Show = (p: life01.Folk, far?: number) => void;

// ---- 1. The cars
function cars(f: Frame, k: life01.Clock, put: Put) {
  put('keys', 'keys', life01.KEYS, { yaw: 0.7 });
  // A dot of green on the key, or nobody finds it after the power has gone.
  f.light('life/keyLight', f.at(life01.KEYS, 0, 0.12), 5, 1.2, 0x9dffb0, 22);
  life01.CARS.forEach((at, n) => {
    if (!life01.honks(k, n)) return;
    for (const [i, [along, out]] of ([[-0.72, 2.25], [0.72, 2.25], [-0.72, -2.25], [0.72, -2.25]] as const).entries()) {
      const p: Vec3 = [at[0] - 0.71 * out + 0.71 * along, at[1] + 0.72, at[2] - 0.71 * out - 0.7 * along];
      put(`blink${n}.${i}`, 'led', p, { size: 2.4, far: 130, yaw: face(at, p) });
    }
    f.light('life/blink' + n, [at[0] - 2.4, at[1] + 1, at[2] - 2.4], 900, 11, AMBER, 130);
    f.light('life/blinkBack' + n, [at[0] + 2.2, at[1] + 1, at[2] + 2.2], 500, 9, AMBER, 130);
  });
}

// ---- 2. The south stairs
function stairs(f: Frame, k: life01.Clock, put: Put, folk: Show) {
  const [px, py, pz] = life01.PRAM, yaw = YAW2 + Math.PI, awake = life01.sleeps(k), rock = awake === 'led' && k.age('life/monitor') > 8 && k.age('life/monitor') < 16 ? 0.05 * Math.sin(f.t * 3.4) : 0;
  const pram: Vec3 = f.at([px, py, pz], 0, 0, rock, yaw);
  put('pram', 'trolley', pram, { yaw, size: 0.82 });
  put('pramBed', 'cooler', f.at(pram, 0, 0.5, 0), { yaw: yaw + Math.PI / 2, size: 0.95 });
  put('pramBlanket', 'sheet', f.at(pram, 0, 0.92, 0), { yaw: yaw + Math.PI / 2, pitch: Math.PI / 2, size: 0.3 });
  put('pramUnit', 'led', f.at(pram, 0.2, 0.93, 0.1), { size: k.age('life/monitor') >= 0 && k.age('life/monitor') < 1.4 ? 2 : 0.7, yaw });
  f.light('life/pramGlow', f.at(pram, 0, 1.15, 0), 12, 2.6, WARM, 24);
  if (awake !== 'gone' || life01.over(k, 'sleeper') < 6) put('bag', 'bag', f.at(life01.BAG, 0.35, 0, 0.1), { yaw: 1.1 });
  // His lantern. It is why one sees his feet in time.
  put('lantern', 'lamp', two(-7.35, 11.6), {});
  if (!f.s.lightsOut) { put('lanternWick', 'flame', two(-7.35, 11.6, 0, 0.18), { size: 0.9 + 0.08 * Math.sin(f.t * 9) }); f.light('life/lanternGlow', two(-7.35, 11.6, 0, 0.35), 60 + 6 * Math.sin(f.t * 9), 6, WARM, 30); }
  const who = life01.socks(k), taken = who ? Math.floor(f.t / life01.SOCKS_ROUND) + (who.has >= 0 ? 1 : 0) : Math.floor(f.t / life01.SOCKS_ROUND);
  const goods: [Model, number][] = [['parcel', 1.1], ['cooler', 0.8], ['tools', 0.9], ['parcel', 0.8]];
  life01.THINGS.forEach((at, n) => { if (n >= taken) put('thing' + n, goods[n][0], at, { yaw: n * 0.7, size: goods[n][1] }); });
  // Their door is on that corridor too. It shuts behind them when it is over.
  const shut = Math.min(1, Math.max(0, life01.over(k, 'sleeper') - 6));
  put('flatLeaf', 'door', two(1.4, 11.1), { yaw: YAW2 + Math.PI - (1 - shut) * 1.5, far: 40 });
  if (!who) return;
  folk(who);
  if (who.has >= 0 && who.moves) put('held', goods[who.has][0], f.at(who.at, 0, 0.92, -0.36, who.yaw), { yaw: who.yaw, size: goods[who.has][1] });
}

// ---- 3. The monitor of that pram
function monitor(f: Frame, k: life01.Clock, put: Put) {
  const at = life01.MONITOR, yaw = YAW2 + Math.PI, state = life01.sleeps(k), talk = k.age('life/monitor');
  put('monitorChair', 'chair', at, { yaw });
  put('monitor', 'phone', f.at(at, 0, 0.62, 0.08, yaw), { yaw, pitch: -1.25, size: 1.5, far: 34 });
  // He breathes once in four seconds. Whoever goes past down there is louder than he is.
  const breath = state === 'asleep' ? 1.2 + 1.7 * Math.max(0, Math.sin((f.t * Math.PI) / 2)) : 0;
  const steps = Math.max(life01.steps(f.s.players, life01.SLEEPER), life01.steps(f.s.players, life01.PRAM)) * 6;
  const rocks = state === 'led' && talk > 8 && talk < 16 ? 1.5 + Math.sin(f.t * 3.4) : 0, bars = Math.min(5, Math.round(talk >= 0 && talk < 1.2 ? 5 : Math.max(breath, steps, rocks, 0.6)));
  for (let i = 0; i < bars; i++) put('bar' + i, 'led', f.at(at, -0.08 + i * 0.04, 0.79, 0.05, yaw), { yaw, size: 0.8, far: 34 });
  f.light('life/monitorLight', f.at(at, 0, 0.85, -0.25, yaw), 5 + 7 * bars, 2.2 + 0.25 * bars, bars > 3 ? 0xffa040 : 0x9dffb0, 34);
}

// ---- 4. The door that falls shut
function door(f: Frame, k: life01.Clock, put: Put, folk: Show) {
  const base = two(14.05, -10.75, 2), hinge = f.at(base, 0.5, 0, 0, YAW2), seen = life01.family(k);
  // Whoever walks through pushes it open.
  const near = f.s.players.some((p) => Math.abs(p.position[1] - base[1]) < 1.6 && Math.hypot(p.position[0] - base[0], p.position[2] - base[2]) < 1.15), open = Math.max(life01.leaf(k), near ? 0.9 : 0);
  put('leaf', 'door', hinge, { yaw: YAW2 + Math.PI + open * 1.6, far: 40 });
  if (!seen) return;
  const { chair, folk: all } = seen;
  if (!f.is('home') && k.age('horn') > 10 && !f.s.players.some((p) => Math.hypot(p.position[0] - chair.at[0], p.position[2] - chair.at[2]) < 14)) return;
  put('grannyChair', 'chair', f.at(chair.at, 0, chair.up, 0), { yaw: chair.yaw });
  for (const p of all) folk(p);
  // They have a lantern of their own on the floor, and take it with them.
  const light = k.age('life/door/through') >= 0 ? f.at(chair.at, 0.42, chair.up + 0.3, 0, chair.yaw) : two(13.2, -12.4, 2);
  put('doorLamp', 'lamp', light, { far: 30 });
  if (!f.s.lightsOut) { put('doorWick', 'flame', f.at(light, 0, 0.18), { far: 30 }); f.light('life/doorLight', f.at(light, 0, 0.4), 130, 8, WARM, 40); }
}

// ---- 5. The chalk
function chalk(f: Frame, k: life01.Clock, put: Put) {
  life01.CHALK.forEach(({ at, side, strokes }, n) => {
    const wall = YAW2 + (side > 0 ? 0 : Math.PI), again = n === 0 && k.age('life/chalk/again') >= 0, wiped = n === 0 && k.age('life/chalk') >= 0 && !again;
    const line = (key: string, dx: number, dy: number, long: number, tilt = 0) => put(`chalk${n}.${key}`, 'stripe', f.at(at, dx, dy, 0, wall), { yaw: wall + Math.PI / 2, roll: Math.PI / 2, pitch: tilt, size: 0.095 * long, far: 16 });
    // A stroke stands on end: its long side is upright, its thin side looks out of the wall.
    if (wiped) { for (let i = 0; i < 3; i++) line('smear' + i, 0.05 + i * 0.06, -0.03 * i, 0.35, 0.9 - i * 0.2); return; }
    (again ? [1, 1, 1, 1, 1] : strokes).forEach((long, i) => line(String(i), i * 0.075, -0.09 * (1 - long), long * (0.96 + 0.05 * Math.sin(i * 7 + n)), 0.05 * Math.sin(i * 5 + n * 3)));
  });
  // The piece it broke off lies on the floor.
  if (k.age('life/chalk/again') < 0) put('chalkEnd', 'candle', f.at(life01.CHALK[0].at, 0.35, -1.32, 0.12, YAW2), { size: 0.35, roll: Math.PI / 2, far: 12 });
}

// ---- 6. The only star
function star(f: Frame, k: life01.Clock, put: Put) {
  const at = life01.STAR, off = life01.dark(k), up = 4.3, on = k.age('life/star/on'), glow = off ? 0 : on >= 0 && on < 0.5 ? (Math.floor(on * 12) % 2 ? 0.2 : 1) : 1, breath = 0.9 + 0.1 * Math.sin(f.t * 1.7);
  put('starPole', 'staff', f.at(at, 0, 1.15, 0), { roll: -Math.PI / 2, size: 2, far: 90 });
  put('starBox', 'battery', life01.BOX, { yaw: 0.6, far: 40 });
  for (let i = 0; i < 6; i++) {
    const turn = (i * Math.PI) / 3 + 0.2, foot = f.at(at, 0, 0.1, 1.75, turn), rise = Math.atan2(up - 0.2, 1.7), long = Math.hypot(up - 0.2, 1.7), size = 1.22, n = Math.round(long / (0.51 * size));
    // From the peg up to the top, one piece of string after another. In the dark they are only wire.
    if (glow) for (let j = 0; j < n; j++) put(`string${i}.${j}`, 'festive', f.at(foot, 0, (j / n) * (up - 0.2), -(j / n) * 1.7, turn), { yaw: turn, pitch: rise, size, far: 70 });
  }
  if (glow) {
    put('star', 'led', f.at(at, 0, up + 0.1, 0), { size: 7, far: 150 });
    f.light('life/starLight', f.at(at, 0, up - 0.3, 0), 1500 * glow * breath, 17, 0xffd9a0, 150);
    f.light('life/starFoot', f.at(at, 0.4, 0.9, 0.5), 260 * glow * breath, 7, 0xffc274, 90);
  }
  // What one brings to a king when one has nothing: bread, a cup, a light, a pair of boots, somebody else's toy.
  const gifts: [Model, number, number, number][] = [['bread', 1.3, 0.9, 1], ['cup', 1.55, 0.3, 1.1], ['candle', 1.1, -0.9, 1.4], ['boot', -0.2, 1.6, 1], ['boot', -0.02, 1.62, 1], ['parcel', 1.6, -0.2, 0.7], ['helmet', 0.4, 1.45, 1]];
  gifts.forEach(([model, dx, dz, size], n) => put('gift' + n, model, f.at(at, dx, 0.04, dz), { yaw: n * 1.3, size, far: 40 }));
}

// ---- 7. The fire between two lines
function fire(f: Frame, k: life01.Clock, put: Put) {
  const { FIRE: at, FIRE_YAW: yaw } = life01, on = (dx: number, dz: number, up = 0) => f.at(at, dx, up, dz, yaw), out = k.age('life/fire/spoiled'), boils = (f.t % 11) / 11, eaten = k.age('life/fire') >= 0;
  if (out < 0) {
    put('embers', 'blaze', on(0, 0, 0.02), { size: 0.42, far: 70 });
    f.light('life/embersGlow', on(0, 0, 0.5), 210 + 30 * Math.sin(f.t * 7) + 16 * Math.sin(f.t * 17), 7, 0xff8a3a, 90);
    for (const q of [-0.32, 0.32]) put('fork' + q, 'post', on(q, 0), { size: 0.42 });
    put('pot', 'bucket', on(0, 0, 0.3), { size: 0.75 });
    if (boils > 0.5) put('potSteam', 'steam', on(0, 0, 0.75 + boils * 0.3), { size: 0.35 });
  } else put('pot', 'bucket', on(0.35, 0.3, 0.12), { size: 0.75, roll: 1.5 });
  if (out >= 0 && out < 5) put('potSteam', 'steam', on(0.1, 0.1, 0.4), { size: 1.4 });
  // Four plates, washed and stacked, the broom they swept with, and room for three to sleep, all of it inside the lines.
  put('board', 'plank', on(-0.77, 0.75, 0.05), { yaw: yaw + Math.PI / 2, size: 0.42 });
  for (let i = 0; i < 4; i++) put('plate' + i, 'cup', on(-1.02 + i * 0.17, 0.75, 0.12), { yaw: i, size: 1.1 });
  if (eaten) put('spoonUp', 'cup', on(0.55, -0.4, 0.02), { size: 1.1, yaw: 2 });
  put('broom', 'broom', on(1.02, 1.6), { yaw: yaw + 2.6 });
  for (let i = 0; i < 3; i++) put('bed' + i, 'sheet', on(-0.8 + i * 0.8, -1.6, 0.05), { yaw: yaw + Math.PI / 2 + 0.04 * (i - 1), pitch: Math.PI / 2, size: 0.8 });
  // The notice. Whoever wrote it had to walk past an army to stick it on.
  put('noticePost', 'post', on(0.95, 0.2), { size: 0.62, yaw });
  put('notice', 'leaf', on(0.95, 0.29, 0.72), { yaw, pitch: 1.35, size: 1.15 });
}

// ---- 8. The ice machine. Four of the coolers we have, one on top of the other, until there is a real one.
function ice(f: Frame, k: life01.Clock, put: Put) {
  const { ICE: at, YAW1 } = life01, yaw = YAW1 - Math.PI / 2, flood = k.age('life/ice'), falls = k.age('life/ice/falls'), much = flood >= 0 && flood < 2.6;
  for (let i = 0; i < 4; i++) put('ice' + i, 'cooler', f.at(at, 0, i * 0.47, 0), { yaw, size: 1.16, far: 40 });
  put('iceLed', 'led', f.at(at, 0.22, 1.5, 0.26, yaw), { size: 1.2, far: 40 });
  f.light('life/iceLight', f.at(at, 0, 1.55, 0.6, yaw), 90 + (much ? 60 * Math.sin(f.t * 40) : 0), 5, 0xcfe6ff, 40);
  const cube = (key: string, dx: number, up: number, dz: number, turn: number) => put('cube' + key, 'rock', f.at(at, dx, up, dz, yaw), { yaw: turn, pitch: turn * 2, size: 0.085, far: 14 });
  if (falls >= 0 && falls < 0.5) for (let i = 0; i < 6; i++) cube('fall' + i, 0.05 * Math.sin(i * 4), Math.max(0.03, 0.95 - 4.9 * Math.max(0, falls - i * 0.03) ** 2), 0.3 + 0.02 * i, i + f.t * 9);
  if (much) for (let i = 0; i < 22; i++) { const t = (flood * 1.7 + i / 22) % 1; cube('pour' + i, 0.1 * Math.sin(i * 2.4) * (1 + t), Math.max(0.03, 1 - t * t * 1.2), 0.3 + 0.5 * t, i + f.t * 8); }
  // It stays on the floor.
  if (flood >= 0) for (let i = 0; i < 30; i++) if (flood > i * 0.09) cube('lies' + i, 0.75 * Math.sin(i * 2.4) * Math.sqrt(i / 30), 0.03, 0.75 + 0.6 * Math.cos(i * 2.4) * Math.sqrt(i / 30), i);
  put('iceHelmet', 'helmet', f.at(at, -0.02, 0.3, 0.36, yaw), { roll: Math.PI, size: 0.95, far: 24 });
}

// ---- 9. The garden of building 1
function nurse(f: Frame, k: life01.Clock, put: Put, folk: Show) {
  const { KIT: kit, NURSE: at } = life01, who = life01.nurse(k);
  put('kit', 'aid', kit, { yaw: 0.8, far: 34 });
  put('kitLamp', 'lamp', f.at(at, 0.75, 0, -0.55), { far: 40 });
  if (!f.s.lightsOut) { put('kitWick', 'flame', f.at(at, 0.75, 0.18, -0.55), { far: 40 }); f.light('life/kitLight', f.at(at, 0.75, 0.5, -0.55), 190, 9, WARM, 60); }
  put('kitBucket', 'bucket', f.at(life01.BURNT, -0.5, 0, 0.25), { size: 0.8 });
  if (!who) return;
  // Whoever is bleeding is called over before he has asked.
  const hurt = k.age('life/nurse/spoiled') < 0 && k.age('life/nurse') < 0 && f.s.players.find((p) => p.health > 0 && p.health < 60 && Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) < 12);
  if (hurt) f.actor('life/nurse', 'resident', who.at, 'beckon', face(who.at, hurt.position), { far: 60 }); else folk(who, 60);
}

// ---- 10. The lamp in the east lot
function lamp(f: Frame, k: life01.Clock, put: Put, folk: Show) {
  const at = life01.LAMP, bright = life01.shines(k), who = life01.dweller(k), turned = k.age('life/lamp') >= 0, yaw = turned ? 2.2 : 0.4;
  put('lampPole', 'staff', f.at(at, 0, 0.94, 0), { roll: -Math.PI / 2, size: 1.65, far: 60 });
  put('lampFoot', 'can', f.at(at, 0, 0, 0), { far: 40 });
  put('lampHead', 'case', f.at(at, 0, 3.4, 0), { yaw, size: 0.35, far: 60 });
  if (bright) {
    put('lampGlare', 'led', f.at(at, 0, 3.5, -0.2, yaw), { yaw, size: 7, far: 170 });
    f.light('life/lampLight', f.at(at, 0, 3.3, -1.4, yaw), 7000 * bright, 26, 0xf2f6ff, 170);
  }
  if (!who) return;
  put('dwellerSeat', 'cooler', life01.DWELLER, { yaw: 0.8 });
  folk(who);
}
