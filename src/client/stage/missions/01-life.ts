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
  put('pramBlanket', 'sheet', f.at(pram, 0, 0.88, 0), { yaw, size: 0.24 });
  put('pramUnit', 'led', f.at(pram, 0.2, 0.93, 0.1), { size: k.age('life/monitor') >= 0 && k.age('life/monitor') < 1.4 ? 2 : 0.7, yaw });
  f.light('life/pram', f.at(pram, 0, 1.15, 0), 12, 2.6, WARM, 24);
  if (awake !== 'gone' || life01.over(k, 'sleeper') < 6) put('bag', 'bag', f.at(life01.BAG, 0.35, 0, 0.1), { yaw: 1.1 });
  // His lantern. It is why one sees his feet in time.
  put('lantern', 'lamp', two(-7.35, 11.6), {});
  if (!f.s.lightsOut) { put('lanternWick', 'flame', two(-7.35, 11.6, 0, 0.18), { size: 0.9 + 0.08 * Math.sin(f.t * 9) }); f.light('life/lantern', two(-7.35, 11.6, 0, 0.35), 60 + 6 * Math.sin(f.t * 9), 6, WARM, 30); }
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
  put('monitor', 'phone', f.at(at, 0, 0.62, 0.08, yaw), { yaw, pitch: 1.25, size: 1.5, far: 34 });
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
