import type { Vec3 } from '../../../shared/types.ts';
import { BOOTS, CAKE, CANDLES, CHAIR, COLUMNS, COPIER, MESS, PANE, PHONE, PLUMB } from '../../../../content/missions/09-top-down/life.ts';
import { TO, spot, storey } from '../../../../content/missions/09-top-down/places.ts';
import { clamp, type Frame, type Model } from '../score.ts';
import { swept, swing } from './09-floors.ts';

// What the ten small situations of this tower are done with (content/missions/09-top-down/life.ts). The people in them are soldiers and
// persons of the simulation. Here is only what they hold, and what stays behind.
type Put = (key: string, model: Model, at: Vec3, turn?: number, size?: number, more?: { pitch?: number; roll?: number }) => void;
const EMBER = 0xffb25e, SCAN = 0xd8f4ff;
/** Seconds since the newest of these, and which one it was. */
const newest = (f: Frame, ...cues: string[]) => cues.reduce<[string, number]>((best, c) => (f.has(c) && f.age(c) < best[1] ? [c, f.age(c)] : best), ['', Infinity]);

export function life(f: Frame) {
  const on = new Set(f.s.players.map((p) => storey(p.position[1])));
  const near = (n: number) => on.has(n) || (n === 12 && on.has(13));
  const put: Put = (key, model, at, turn = 0, size = 1, more) => f.put('life/' + key, model, at, { yaw: TO.engines + turn, size, far: 24, ...more });
  if (near(12) && !f.has('kellam/fall/1')) watcher(f, put);
  if (near(10) && !f.has('kellam/fall/3')) {
    boots(f, put);
    if (!swept(f, 10, ...CAKE)) cake(f, put);
  }
  if (near(9) && !f.has('kellam/fall/3')) {
    if (!swept(f, 9, ...CANDLES)) candles(f, put);
    sweeper(f, put);
  }
  if (near(8) && !f.has('eight/goes')) plumb(f, put);
  if (near(7) && !f.has('kellam/fall/4') && !swept(f, 7, ...PHONE)) phone(f, put);
  if ([3, 4, 5, 6, 7].some(near) && !f.is('out', 'look')) cradle(f);
  if (near(4) && !f.has('kellam/fall/6')) copier(f, put);
  if (near(2) && !f.has('kellam/fall/6')) listener(f, put);
  if (near(1) && !f.has('kellam/fall/6')) seventh(f, put);
}

// ---- Roof. Somebody has sat up here for six nights and counted.
function watcher(f: Frame, put: Put) {
  const [x, y] = CHAIR.at, at = (dx: number, dy: number, up = 0) => spot(12, x + dx, y + dy, CHAIR.up + up);
  put('chair', 'chair', at(0, 0), Math.PI);
  put('blanket', 'shawl', at(0, 0.02, 0.86), Math.PI, 0.9);
  put('watchFlask', 'flask', at(-0.45, 0.15), 0.4);
  put('watchCup', 'tinMug', at(-0.42, 0.34), 1.1);
  // One stroke for every stone, four and one across. The last five are not finished.
  for (let i = 0; i < 33; i++) {
    const five = Math.floor(i / 5), k = i % 5, X = -0.5 + 0.24 * (five % 4), Y = 0.62 + 0.2 * Math.floor(five / 4);
    put('stroke' + i, 'chalkTick', at(k < 4 ? X + 0.035 * k : X + 0.052, Y, 0.001 * k), k < 4 ? Math.PI / 2 : 0.5, k < 4 ? 1 : 1.4);
  }
}

// ---- Ten
function boots(f: Frame, put: Put) {
  const pair = (key: string, at: Vec3, turn: number, size: number) => { for (const s of [-1, 1]) put(key + s, 'boot', f.at(at, 0.1 * s, 0, 0.02 * s, TO.engines + turn), turn + 0.06 * s, size); };
  if (f.active('pair')) pair('good', f.at('pair'), 0.1, 1.05);
  // While he walks up and down in them his own stand where he sat, and they are worse.
  const [last, t] = newest(f, 'boots/on', 'boots/off', 'boots/caught', 'boots/dropped');
  if ((last === 'boots/on' && t > 2) || (last === 'boots/off' && t < 2.2)) pair('own', spot(10, BOOTS.sits[0] + 0.3, BOOTS.sits[1] - 0.3, 0.01), 0.5, 0.86);
}
function cake(f: Frame, put: Put) {
  const at = (dx: number, dy: number, up = 0) => spot(10, CAKE[0] + dx, CAKE[1] + dy, 0.81 + up), cut = f.has('cake/cut');
  put('cake', cut ? 'birthdayCakeCut' : 'birthdayCake', at(-0.02, 0), 0.4);
  put('cakeCandles', 'cakeCandles', at(-0.3, 0.06), -0.5);
  // What came off the ceiling, and a string of lights nobody has taken down.
  for (let i = 0; i < 5; i++) put('cakeDust' + i, 'plaster', at(0.42 * Math.sin(i * 2.2), 0.16 * Math.cos(i * 3.1), 0.01), i * 1.3, 0.1 + 0.02 * (i % 3), { pitch: 1.5 });
  if (cut) for (const k of [0, 1, 2]) put('slice' + k, 'cakeSlice', at(0.27 + 0.19 * (k % 2), -0.12 + 0.11 * k), 1.3 * k);
  for (let i = 0; i < 5; i++) put('party' + i, 'festive', spot(10, CAKE[0] - 1.3 + 0.52 * i, CAKE[1] + 0.5, 1.9 - 0.13 * Math.sin((i + 0.5) * 0.63)), Math.PI / 2, 1);
}

// ---- Nine
function candles(f: Frame, put: Put) {
  const lit = f.has('candles/lit'), at = (dx: number, dy: number, up = 0) => spot(9, CANDLES[0] + dx, CANDLES[1] + dy, 0.81 + up);
  // One for every night, burnt down to the wood. The seventh is whole.
  for (let i = 0; i < 7; i++) {
    put('candle' + i, i === 6 ? 'nightCandle' : 'nightCandleBurnt', at(-0.48 + 0.16 * i, 0.04 * (i % 2)), i, i === 6 ? 1 : 0.9 + 0.06 * (i % 3));
  }
  if (!lit) return;
  const wild = 0.86 + 0.14 * Math.sin(f.t * 13);
  put('candleFire', 'flame', at(0.48, 0, 0.176), 0, 0.2 * wild);
  f.light('life/candleLight', at(0.48, -0.1, 0.4), 90 * wild, 5, EMBER);
}
function sweeper(f: Frame, put: Put) {
  const p = f.at('sweeper'), off = f.has('sweeper/off'), key = 'life/sweeper';
  if (!Number.isFinite(p[0])) return;
  put('sweeper', 'sweepRobot', f.at(p, 0, -0.1), f.t * (off ? 0 : 0.3));
  if (off) return;
  put('sweeperLed', 'led', f.at(p, 0, -0.016, 0), 0, f.recent('sweeper/bump', 1.5) ? 2 : 0.9, { pitch: -Math.PI / 2 });
  f.light(key + 'Light', f.at(p, 0, 0.2), 26, 2, 0x9fd0ff);
}

// ---- Eight. A mason's line. The building has moved further from it every day, and somebody has marked where.
function plumb(f: Frame, put: Put) {
  const [x, y] = PLUMB, cut = f.has('plumb/cut'), hit = Math.min(...['stone/hit', 'cloth/hit', 'stone/beside'].map((c) => (f.has(c) ? f.age(c) : 99)));
  const lean = 0.035 * Math.sin(f.t * 1.9) + 0.5 * swing(f, 0) * Math.exp(-hit * 0.1), top = 3.1;
  put('plumbNail', 'plumbNail', spot(8, x, y, top));
  if (cut) put('bob', 'plumbBob', spot(8, x + 0.09, y + 0.05, 0.021), 0.8, 1, { pitch: Math.PI / 2 });
  else put('plumb', 'plumbLine', spot(8, x, y, top), 0, 1, { roll: lean });
  for (let i = 0; i < 6; i++) for (const s of [0, 1]) put(`mark${i}/${s}`, 'chalkTick', spot(8, x + 0.05 + 0.05 * i * (1 + 0.45 * i), y, 0.001 * s), s ? Math.PI / 2 : 0, 1.1);
  // Along where it is going to break: a chalk line, and then whoever drew it had seen enough.
  for (let i = 0; i < 5; i++) put('chalk' + i, 'chalkStroke', spot(8, -2.5 + 0.03 * Math.sin(i * 4), 1.3 + 0.92 * i, 0.001), Math.PI / 2 + 0.03 * Math.sin(i * 3), 0.95);
}

// ---- Seven
function phone(f: Frame, put: Put) {
  const shot = f.has('phone/shot'), [last, t] = newest(f, 'phone/rings', 'phone/lifted', 'phone/down', 'phone/answered', 'phone/yours');
  const rings = !shot && (last === 'phone/rings' || last === 'phone/yours') && t < 5 && t % 2 < 1.1, up = last === 'phone/lifted' && t < 5.6, off = f.has('phone/answered');
  const at = (dx: number, dy: number, h = 0) => spot(7, PHONE[0] + dx, PHONE[1] + dy, 0.85 + h), shake = rings ? 0.02 * Math.sin(f.t * 60) : 0;
  const base = at(0, 0), turned = TO.engines + 0.7, beside = (x: number, h: number, z: number) => f.at(base, x, h, z, turned);
  put('phoneBase', 'deskPhone', base, 0.7, 1, { roll: shot ? 0.35 : shake });
  if (up) put('phoneHand', 'phoneReceiver', spot(7, PHONE[0] + 0.72, PHONE[1] - 0.1, 1.52), 1.4, 1, { pitch: 1.3 });
  else if (off || shot) put('phoneHand', 'phoneReceiver', beside(0.22, 0, -0.03), 0.7 + 0.5);
  else put('phoneHand', 'phoneReceiver', beside(0.058, 0.064 + 0.4 * Math.abs(shake), 0), 0.7, 1, { pitch: -0.2, roll: shake * 2 });
  if (up) put('phoneCord', 'phoneCordLifted', base); else put('phoneCord', off || shot ? 'phoneCordAside' : 'phoneCord', base, 0.7);
  if (!shot) put('phoneLed', 'led', beside(-0.09, 0.07, 0.085), 0, rings ? 0.6 : 0.3, { pitch: -Math.PI / 2 });
  if (rings) f.light('life/phoneLight', at(0, 0, 0.3), 120, 4, 0xffa14a);
}

// ---- Outside the back windows of six, five and four, and at last on the ground
function cradle(f: Frame) {
  const n = f.notes.find((q) => q.key === 'person:cleaner'), p = f.s.people?.find((q) => q.id === 'cleaner');
  if (!n || !p) return;
  const at = n.position, home = Math.hypot(at[0] - spot(6, ...PANE)[0], at[2] - spot(6, ...PANE)[2]) > 4, inward = TO.engines;
  n.role = 'janitor';
  if (home) return;
  n.yaw = inward;
  const t = (f.s.tick / 30) % 26, wipes = !f.has('six/lets-go') && t < 19, middle = spot(6, PANE[0], PANE[1] - 0.75), base: Vec3 = [middle[0], at[1], middle[2]];
  n.pose = t > 21.5 && t < 25 ? 'hide' : wipes ? 'work' : 'wait';
  const add = (key: string, model: Model, x: number, y: number, z: number, more: { yaw?: number; pitch?: number; roll?: number; size?: number } = {}) => f.put('life/' + key, model, f.at(base, x, y, z, inward), { far: 60, ...more, yaw: inward + (more.yaw ?? 0) });
  add('deck', 'windowCradle', 0, 0, 0);
  // It hangs from the sill of the floor above. He knows better than to trust the roof.
  add('ropes', 'cradleRopes', 0, 0, 0);
  add('bucket', 'bucket', -0.9, 0, 0.1, { size: 0.8 });
  if (!f.has('six/window')) add('lunch', 'bag', 0.95, 0, 0.1, { size: 0.7 });
  if (wipes) add('wiper', 'squeegee', 0.28 + 0.12 * Math.sin(f.t * 5), 1.2 + 0.25 * Math.sin(f.t * 2.4), -0.42, { pitch: -0.3 });
}

// ---- Four
function copier(f: Frame, put: Put) {
  const [x, y] = COPIER.at, at = (dx: number, dy: number, up = 0) => spot(4, x + dx, y + dy, up), t = f.has('copier/flash') ? f.age('copier/flash') : 99;
  // Its buttons look towards the ponds, where the one stands who presses. The lid is up as long as somebody sits on the glass.
  const shut = f.has('copier/caught') ? clamp((f.age('copier/caught') - 1.6) / 0.35) : 0;
  put('copier', 'copier', at(0, 0), Math.PI / 2);
  put('copierLid', 'copierLid', at(0.3, 0, 1.045), Math.PI / 2, 1, { pitch: 1.35 * (1 - shut * shut) });
  put('copierLed', 'led', at(-0.4, 0.2, 1.02), Math.PI / 2, t < 2.6 ? 0.5 : 0.3);
  if (t < 1.7) {
    // The bar of light goes across under whoever is on it.
    const k = t / 1.7;
    put('copierBar', 'copierBar', at(0.02, -0.2 + 0.44 * k, 1.041), Math.PI / 2);
    f.light('life/copierLight', at(0, -0.3 + 0.6 * k, 1.3), 620 * Math.sin(Math.PI * k), 6, SCAN);
  }
  const sheet = f.has('copier/sheet') ? f.age('copier/sheet') : 99;
  if (sheet < 10) put('sheetOut', 'copierSheet', at(0.05 - 0.2 * clamp(sheet), -0.06, 0.765), Math.PI / 2);
  // All of them are of the same thing.
  for (let i = 0; i < 6; i++) if (f.has('copier/sheet/' + i)) put('hung' + i, 'copierSheet', spot(4, COPIER.wall[0] - 0.7 + 0.32 * i, COPIER.wall[1] + 0.5, 1.5 + 0.05 * Math.sin(i * 5)), 0, 1.15, { pitch: -Math.PI / 2, roll: 0.09 * Math.sin(i * 7) });
}

// ---- Two
function listener(f: Frame, put: Put) {
  const [last, t] = newest(f, 'two/listens', 'two/goes-on', 'two/runs');
  if (last !== 'two/listens') return;
  // Nothing moves on the whole floor, apart from this.
  for (const [k, [x, y]] of COLUMNS.entries()) {
    const fall = ((t + 0.7 * k) * 0.6) % 1;
    put('trickle' + k, 'dust', spot(2, x + 0.1, y, 2.7 - 2.5 * fall), t + k, 0.16);
  }
}

// ---- One. Six men, and seven places.
function seventh(f: Frame, put: Put) {
  const [x, y] = MESS.bowl, eaten = f.has('bowl/eaten');
  put('seat', 'crate', spot(1, x, y + 0.1), 0.1, 0.95);
  put('hisHelmet', 'helmet', spot(1, x + 0.22, y + 0.2, 0.56), 0.5);
  put('hisCup', 'tinMug', spot(1, x + 0.2, y - 0.1, 0.56), 0.9, 0.9);
  const b = f.at('bowl');
  if (!Number.isFinite(b[0])) return;
  const [last, t] = newest(f, 'bowl/down', 'bowl/up');
  // On the seat its mark is a hand above the wood, in his hands and on the floor it is where the bowl is.
  put('bowl', eaten ? 'soupBowlEmpty' : 'soupBowl', f.at(b, 0, last === 'bowl/down' ? -0.06 : 0));
  // It steams for as long as it is worth eating.
  if (!eaten && last === 'bowl/down') f.put('life/bowlSteam', 'steam', f.at(b, 0, 0.14), { size: 0.16 * clamp(1 - t / 14), far: 18 });
}
/** The windows he hangs in front of stay free, whatever else has been put over the others on that floor. */
export const free = [5, 4].map((n) => spot(n, ...PANE, 1.2));
