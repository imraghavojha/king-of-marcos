import { LIES } from '../quills.ts';
import { tippedTables } from '../../core/supper.ts';
import { ANIMS, UNITS } from '../../../shared/constants.ts';
import { Course, toWorld } from '../../../shared/course.ts';
import { BOSSES } from '../../../shared/look.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { bay, bowls, counted, delivery, doors, eaters, fires, glow, HEAD, HOOK, indoors, laundry, leaks, leavers, letter, nets, off, riggers, room, speaker, stew, stoves, tins, tooth, trays, VAN_FRONT, VAN_REAR, wagon, washYaw, way, yaw } from '../../../../content/missions/03-dine-in/places.ts';
import { BOWLS, goes } from '../../../../content/missions/03-dine-in/kitchen.ts';
import { BOY } from '../../../../content/missions/03-dine-in/boy.ts';
import { BELT } from '../../../../content/missions/03-dine-in/ride.ts';
import { course, T } from '../../../../content/missions/03-dine-in/sign.ts';
import { inCans } from '../../combat/seat.ts';
import { clamp, face, mix, type Frame, type Score } from '../score.ts';
import { borne } from '../../core/borne.ts';

// Black, violet neon, red lamps. The hall is the one warm room in it, until the violet comes in through the roof.
const NEON = 0x9a4dff, RED = 0xff3524, WARM = 0xffb469, FIRE = 0xff8a36, NIGHT = 0x8fa4d8, FLOUR = 0xf1ead8;
/** Seconds from the fight to the floor. */
const SITS = 0.8;
/** The pose of somebody who eats, as the simulation numbers it. */
const EATS = 2;
/** Tops of the five posts with lamps on the way to the house: the ground there (-32.31, -31.89, -32.06, -32.83, -32.52) and the post. */
const WAY_TOPS = [-30.945, -30.523, -30.688, -31.461, -31.155];
const flicker = (f: Frame, k: number) => 1 + 0.15 * Math.sin(f.t * 8.7 + k * 2.1) + 0.08 * Math.sin(f.t * 21 + k);
/** Neon that has not been serviced since the owners ran. */
const hum = (f: Frame) => (1 - 0.32 * clamp((Math.sin(f.t * 1.7) - 0.94) / 0.06)) * (0.96 + 0.04 * Math.sin(f.t * 60));
const hung = new Course(course), SIGN = hung.piece('sign'), BELTED = hung.piece('belt'), still = hung.state;
/** Seconds since something happened that stays so. Whoever was not there to see it is told by the mission a second later. */
const since = (f: Frame, cue: string, now: string) => (f.has(cue) ? f.age(cue) : f.has('now/' + now) ? 99 : -1);
inCans(fires.map(([at]) => at));
/** `own`: the simulation has no fire there, so the flames come from here. */
function fire(f: Frame, key: string, at: Vec3, cd: number, radius: number, own = false) {
  f.put(key + 'can', 'fireCan', at, { ground: true });
  if (own) f.put(key + 'flames', 'torchFire', f.at(at, 0, 0.46), { size: 0.72 + 0.06 * Math.sin(f.t * 2.3 + at[0]) });
  f.light(key, f.at(at, 0, 1.3), cd * flicker(f, at[0]), radius, FIRE);
}
/** A rope between two points, piece by piece. A piece reaches upwards from where it is put. */
function rope(f: Frame, key: string, from: Vec3, to: Vec3) {
  const far = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]), n = Math.max(1, Math.ceil(far / 1.9)), flat = Math.hypot(to[0] - from[0], to[2] - from[2]);
  for (let i = 0; i < n; i++) f.put(key + i, 'rope', mix(from, to, i / n), { yaw: face(from, to), pitch: Math.atan2(-flat, to[1] - from[1]), size: far / n / 1.95 });
}

/** The violet sign: on its ropes, on its way down, on the table. Its light goes where it goes. */
function sign(f: Frame) {
  hung.state = f.s.course ?? still;
  const start = f.s.course?.starts[SIGN] ?? 0, t = start && f.s.tick > start ? (f.s.tick - start) / 30 : -1, pose = hung.poseAt(SIGN, f.s.tick), at = (x: number, y: number, z = 0) => toWorld(pose, [x, y, z]);
  // The men on the roof have had it on ropes all evening. They pull, and it gives a hand's breadth, and it hums.
  if (t < T.through + 0.6) for (const [i, x] of [-1.7, 0, 1.7].entries()) {
    const pull = f.recent('roof/heave', 6) ? 0.12 * Math.sin(f.t * 3 + i) : 0, hand = riggers[i];
    rope(f, 'haul' + i, at(x, 3.3), [hand[0] + pull, hand[1] + 1.15 + pull * 0.4, hand[2]]);
  }
  // Torn loose they hang into the hall.
  else for (const [i, x] of [-1.6, 1.5].entries()) { const from = room(x, -4.6 - i, 3.5); rope(f, 'loose' + i, from, [from[0] + 0.22 * Math.sin(f.t * 1.3 + i), from[1] - 1.7, from[2] + 0.12 * Math.sin(f.t * 1.1)]); }
  const n = hum(f) * (t < 0 ? 1 : t < T.down ? (Math.sin(f.t * 31) * Math.sin(f.t * 7.3) > 0.4 ? 0.3 : 1.15) : Math.sin(f.t * 2.3) > 0.9 ? 0.15 : 0.7);
  // In front of its face, and once it is inside the hall also behind it: the walls turn violet.
  f.light('neonFront', t < 0 ? room(0, -13.5, 4.6) : at(0, 1.7, 1.5), (t < 0 ? 1050 : 1900) * n, t < 0 ? 10 : 15, NEON);
  if (t > T.roof) f.light('neonBelow', at(0, 2.2, -0.9), 1100 * n, 11, NEON);
  f.light('neonLane', room(-9.5, -4, 3.4), (t < T.roof ? 630 : 260) * n, 8, NEON);
  if (t < 0) return t;
  // The roof was not made for that. What was the roof comes down first, then the night, and the rain of the street falls on the soup.
  if (t > T.roof - 0.1 && t < T.roof + 2.4) for (let i = 0; i < 5; i++) { const k = t - T.roof + 0.1; f.put('shaken' + i, 'dust', room(-3 + i * 1.3, -4.6 - (i % 2) * 1.6, 3.1 - k * 1.1), { size: 0.7 + k * 0.3, yaw: i }); }
  if (t > T.through - 0.1) {
    const k = t - T.through + 0.1;
    if (k < 4.5) for (let i = 0; i < 8; i++) {
      const a = i * 0.8, out = 1.2 + k * 1.1;
      f.put('burst' + i, i % 2 ? 'steam' : 'dust', room(-0.6 + Math.cos(a) * out, -5 + Math.sin(a) * out, 0.6 + (i % 3) * 0.5 + k * 0.15), { size: 1.4 + k * 0.9 });
    }
    f.light('sky', room(-0.5, -5.2, 4.6), 1500, 12, NIGHT);
  }
  if (t > T.hangs && t < T.down + 6) for (let i = 0; i < 3; i++) if (Math.sin(f.t * 17 + i * 2.6) > 0.8) f.light('arc' + i, at(-1.8 + i * 1.8, 2.9), 900, 5, 0xe8e2ff);
  return t;
}

/** The table, and what everybody can count on it. */
function supper(f: Frame) {
  const wrap = since(f, 'meal/wrap', 'wrap'), tally = f.recent('ledger/tally', 6), down = f.has('spoon/down'), spot = (x: number, up: number, d: number) => room(-1.35 + x, -3.3 + d, up);
  // He asks a face, so he turns to it.
  let turn = 0.05;
  const asked = f.s.players.findIndex((_, i) => f.recent('ask/' + i, 9)), whom = f.s.players[asked];
  if (whom && !tally) { const d = face(HEAD, whom.position) - (yaw + Math.PI); turn = Math.max(-0.75, Math.min(0.75, Math.atan2(Math.sin(d), Math.cos(d)))); }
  f.actor('quartermaster', 'quartermaster', room(-1.55, -2.7), tally ? 'write' : wrap >= 0 && wrap < 7 ? 'wrap' : down ? 'sit' : 'eat', yaw + Math.PI + (tally ? -0.2 : turn));
  f.light('supper', spot(0, 1.95, -0.6), 900, 5.5, WARM);
  f.light('candles', spot(0.4, 1.25, -0.7), 110 * flicker(f, 2), 2.4, 0xffa04f);
  // Before him, where he can write in it.
  f.put('ledger', 'ledger', spot(-0.07, 0.83, -0.12), { yaw });
  f.put('quill', 'quill', spot(tally ? 0.03 : 0.16, tally ? 0.86 : 0.83, -0.12), { yaw, roll: LIES, writes: tally });
  if (wrap >= 0) f.put('parcel', 'parcel', spot(-0.5, 0.84, -0.6), { yaw, size: 0.5 + 0.5 * clamp(wrap / 3) });
  // Four places are laid, whoever comes. They steam until somebody eats, and an empty one is an empty one.
  for (let i = 0; i < 4; i++) {
    const p = f.s.players[i], sits = p?.stunt?.kind === 'squeeze', at = sits ? along(p.position, i) : room(-1.55 + (i % 2 ? 0.2 : -0.2), -4.4 - (i >> 1) * 1.3, 0.816);
    f.put('bowl' + i, f.has('bowl/' + i) ? 'soupBowlEmpty' : 'soupBowl', at);
    if (!f.has('bowl/' + i)) f.put('steam' + i, 'steam', f.at(at, 0, 0.26), { size: 0.24 });
    if (f.recent('bowl/' + i, 1.4)) f.light('ate' + i, f.at(at, 0, 0.7), 70, 1.8, WARM);
    // Whoever is asked sits in the light.
    if (i === asked) f.light('asked', f.at(p!.position, 0, 2.05), 300, 3, WARM);
    if (f.recent('hand/' + i, 0.7) && p) f.light('hand' + i, f.at(p.position, 0, 0.7), 260, 2, 0xffffff);
  }
  for (const [i, d] of [-3.7, -5.1, -6.5].entries()) f.put('loaf' + i, 'loaf', room(-1.55, d, 0.816), { yaw: i * 1.3 });
  // A candle in front of each of the eight. It burns as long as he eats: that is how many are left.
  const v = f.s.soldiers, pose = v.pose;
  for (const [i, at] of eaters.entries()) {
    const to = f.at(at, (HEAD[0] - at[0]) * 0.14, 0.92, (HEAD[2] - at[2]) * 0.14);
    let eats = !pose;
    for (let k = 0; !eats && k < v.count; k++) eats = pose![k] === EATS && Math.hypot(v.x[k] - at[0], v.z[k] - at[2]) < 0.9;
    f.put('taper' + i, 'nightCandle', [to[0], to[1] - 0.16, to[2]], { yaw: i });
    if (eats) { f.put('taperFlame' + i, 'flame', f.at(to, 0, 0.014), { size: 0.3 + 0.08 * Math.sin(f.t * 9 + i) }); f.light('taperLight' + i, f.at(to, 0, 0.25), 90 * flicker(f, i), 2.6, 0xffa04f); }
  }
  // They are at work up there. It gets into the soup.
  for (const [k, cue] of ['roof/dust', 'roof/dust2'].entries()) if (f.recent(cue, 2.8)) for (let i = 0; i < 3; i++) f.put(`sift${k}${i}`, 'dust', room(-2.4 + i * 0.9, -4.2 - i * 0.7, 3 - f.age(cue) * 0.8), { size: 0.35 + k * 0.15, yaw: i });
}
/** The place on the table in front of somebody on a bench. */
function along(p: Vec3, i: number): Vec3 {
  const mid = room(-1.55, 0), into = room(-1.55, 1), dx = into[0] - mid[0], dz = into[2] - mid[2], d = Math.max(-7.2, Math.min(-3.1, (p[0] - mid[0]) * dx + (p[2] - mid[2]) * dz));
  const right = (p[0] - mid[0]) * -dz + (p[2] - mid[2]) * dx > 0 ? -1 : 1;
  return room(-1.55 - right * 0.2 + i * 0.001, d, 0.816);
}

const DEAD = ANIMS.indexOf('death');
const RIDER = UNITS.indexOf('cavalry'), SERGEANT = UNITS.indexOf('sergeant');
/** Where the soldier is who does something near this point, or null if nobody is. */
function doer(f: Frame, at: Vec3, reach: number): Vec3 | null {
  const v = f.s.soldiers;
  let best = reach, found: Vec3 | null = null;
  for (let i = 0; i < v.count; i++) { const d = Math.hypot(v.x[i] - at[0], v.z[i] - at[2]); if (d < best && Math.abs(v.y[i] - at[1]) < 2) { best = d; found = [v.x[i], v.y[i], v.z[i]]; } }
  return found;
}
/** The latest of several things that happened in a situation, and how long ago. */
function last(f: Frame, id: string, ...names: string[]): [string, number] {
  let which = '', age = 1e9;
  for (const n of names) { const a = f.age(`life/${id}/${n}`); if (a >= 0 && a < age) { age = a; which = n; } }
  return [which, age];
}
/** What people have with them who are busy with something of their own. The men are the simulation's, life.ts moves them. */
function life(f: Frame) {
  const fled = (id: string) => f.has(`life/${id}/off`), low = (at: Vec3, up = 0): Vec3 => off(at, 0, 0, up);
  const small = (key: string, at: Vec3, cd: number, radius = 3.4, color = WARM) => f.light(key, at, cd * flicker(f, at[0]), radius, color);

  // 1 The speaker. Its lamp goes on when somebody talks. In front of it lies what they have offered it.
  const [, said] = last(f, 'speaker', 'answer');
  f.light('speakerLamp', low(speaker.post, 1.5), said < 3.2 ? 420 * (0.6 + 0.4 * Math.abs(Math.sin(f.t * 19))) : 90, said < 3.2 ? 5 : 3, 0x9effc4);
  for (let i = 0; i < 3; i++) f.put('offer' + i, i ? 'tinMug' : 'loaf', off(speaker.post, 0.55 + 0.1 * i, 0.25 * i - 0.2), { ground: true, yaw: i });

  // 2 Bags that were ordered last night, in a row under the window. Beside each of them a penny, and out of the till a
  // ticket for every order since.
  for (let i = 0; i < 9; i++) {
    f.put('order' + i, 'takeawayBag', room(-6.85 - (i % 2) * 0.2, 2.6 + i * 0.28, -0.1), { ground: true, yaw: yaw + 0.2 * Math.sin(i * 5) });
    if (!f.has('pennies')) f.put('penny' + i, 'penny', room(-7.25, 2.6 + i * 0.28, -0.1), { ground: true, size: 1.3, yaw: i });
  }
  const orders = Math.min(6, Math.max(1, Math.floor(f.t / 26)));
  for (let i = 0; i < orders; i++) f.put('ticket' + i, 'paper', room(-6.55, 3.7 + 0.03 * Math.sin(i * 3), 1.9 - i * 0.17), { yaw: yaw + Math.PI / 2, roll: Math.PI / 2, size: 0.42 });
  small('tillLight', room(-7.1, 3.7, 1.6), f.recent('life/till/till', 3) ? 420 : 190);

  // 3 Eleven bowls, each with its bread. One may be the wrong way up by now.
  for (const [i, at] of bowls.entries()) {
    const over = i === 5 && f.has('life/bowls/turned'), kicked = i === 4 && f.recent('life/bowls/kick', 6);
    f.put('laid' + i, kicked || over ? 'soupBowlEmpty' : 'soupBowl', off(at, kicked ? 0.4 : 0, 0, over ? 0.07 : kicked ? 0.075 : 0), { ground: !over && !kicked, roll: over ? Math.PI : kicked ? 1.5 : 0 });
    if (!over) f.put('laidBread' + i, 'breadSlice', off(at, 0.02, -0.24, 0), { yaw: i * 0.9, ground: true });
  }
  f.lamp('laidLamp', off(bowls[10], 0.5, -0.3), true, 300);

  // 4 Under the sign the water in his bowl is violet. Ten steps further on it is water.
  const [step, since] = last(f, 'glow', 'fill', 'carry', 'show', 'pour', 'lift');
  if (step && step !== 'pour' && step !== 'lift' && !f.has('camp/run')) {
    const path = step === 'carry' ? clamp((since * 0.65) / 7.2) : step === 'show' ? 1 : 0, him = doer(f, mix(glow.under, off(glow.friend, -0.9, -0.5), path), 2.6);
    if (him) { const held = off(him, 0, 0, step === 'carry' ? 1.12 : 0.72); f.put('light in it', 'soupBowlEmpty', held); f.light('inBowl', off(held, 0, 0, 0.22), 95 * (1 - path), 1.6, NEON); }
  }
  f.put('blanket', 'groundBlanket', off(glow.friend, 0, 0.35, 0), { ground: true, yaw: 0.5 });
  for (let i = 0; i < 2; i++) if (f.has('life/glow/lift')) f.put('set down' + i, 'soupBowlEmpty', off(glow.beside, -0.7 - i * 0.3, 0.2), { ground: true });

  // 5 A letter in the rain, under somebody's shield. When his arms give way, so does the ink.
  const [hold, tired] = last(f, 'letter', 'write', 'drip', 'hold', 'point'), kind = f.has('holdShield');
  if (!fled('letter')) {
    const sinks = hold === 'drip' ? clamp(tired / 1.5) : hold === 'hold' ? 1 - clamp(tired / 0.8) : 0;
    f.put('roof of wood', 'shield', off(letter.desk, 0.1, 0.35, 1.72 - 0.55 * sinks), { yaw: 0.4, pitch: 0.12 + 0.5 * sinks, size: 1.15 });
    f.lamp('letterLamp', off(letter.desk, -0.75, 0.5), true, 380);
  }
  f.put('letterBoard', 'crate', off(letter.desk, -0.5, 0.15), { ground: true, size: 0.55, yaw: 0.3 });
  f.put('letterPage', 'letterPage', off(letter.desk, -0.5, 0.15, 0.3), { yaw: 0.4 });
  if (!fled('letter')) f.put('letterQuill', 'quill', off(letter.desk, -0.42, 0.2, 0.31), { yaw: 0.4, roll: LIES, writes: hold === 'write' });
  else if (kind) f.put('letterBread', 'loaf', off(letter.desk, -0.2, 0.7, 0), { ground: true });

  // 6 The net: over one of them, or in the air, or in the heap. It gives after somebody has been at its cords.
  const [flies, thrown] = last(f, 'nets', 'throw/0', 'throw/1', 'free');
  if (!fled('nets') && flies.startsWith('throw')) {
    const to = flies.endsWith('1') ? nets.b : nets.a, from = flies.endsWith('1') ? nets.a : nets.b, k = clamp(thrown / 0.7), at = mix(from, to, k);
    f.put('cast', 'netThrown', off(at, 0, 0, 1.3 * Math.sin(k * Math.PI) + 1.55 * k), { yaw: thrown * (1 - k), size: 0.35 + 0.65 * Math.sin(k * Math.PI * 0.6) });
  }
  f.put('heap', 'netHeap', nets.heap, { ground: true, yaw: 0.8 });
  if (f.has('cutCords')) for (let i = 0; i < 3; i++) f.put('cord' + i, 'rope', off(nets.heap, 0.6 + i * 0.12, 0.5 - i * 0.2, 0.04), { ground: true, pitch: 1.55, yaw: i * 2.1, size: 0.3 });
  f.lamp('netLamp', off(nets.heap, 1, 0.4), true, 420);

  // 7 A bundle behind the house. Afterwards two coats with the king's boar on them, folded, and what they did not want to carry.
  if (!fled('leave')) f.put('bundle', f.has('life/leave/go') ? 'foldedCoat' : 'bag', off(leavers.bundle, 0.35, 0.3), { ground: true, yaw: 0.7 });
  if (f.has('life/leave/go')) f.put('second coat', 'foldedCoat', off(leavers.wall, 0, 0), { ground: true, yaw: 2.2 });

  // 8 A car with fogged windows. Somebody in it has not had anything warm since yesterday.
  const car = f.s.vehicles.filter((v) => v.kind === 'sedan')[1];
  if (car && car.health > 0) {
    const turn = 2 * Math.atan2(car.rotation[1], car.rotation[3]), on = (x: number, y: number, z: number) => f.at(car.position, x, y, z, turn);
    f.actor('wife', 'elder', on(-0.36, 0.22, 0.1), 'sit', turn);
    f.light('wagonCab', on(0, 1.2, 0.2), 90, 2.4, WARM);
    const fed = f.has('life/car/given') ? 2 : f.has('life/car/handed') ? 1 : 0;
    for (let i = 0; i < fed; i++) { f.put('carBowl' + i, 'soupBowl', on(-0.3 + i * 0.4, 1.46, 0.1)); if (f.recent('life/car/handed', 9) || f.recent('life/car/given', 20)) f.put('carSteam' + i, 'steam', on(-0.3 + i * 0.4, 1.7, 0.1), { size: 0.2 }); }
  }
  const old = f.notes.find((n) => n.key === 'person:old'), [does, ago] = last(f, 'car', 'served', 'carry', 'handed', 'empty', 'yours', 'hide');
  // In both hands before him, and not where his heart is.
  if (old && (does === 'carry' || (does === 'served' && ago > 3))) {
    const bowl = f.at(old.position, 0, 1.06, -0.36, old.yaw); f.put('his soup', 'soupBowl', bowl, { yaw: old.yaw }); f.put('his steam', 'steam', f.at(bowl, 0, 0.28), { size: 0.18 });
    Object.assign(old, { pose: 'carry', leftHand: f.at(bowl, -0.1, 0.03, 0, old.yaw), rightHand: f.at(bowl, 0.1, 0.03, 0, old.yaw) });
  }

  // 9 A folding chair, a head torch, and three people with a cloth round the jaw. The onions are what she has earned.
  f.put('toothChair', 'chair', tooth.chair, { ground: true, yaw: 1.2 });
  f.put('toothBox', 'tools', off(tooth.she, 0.7, 0.2), { ground: true, yaw: 0.5 });
  const paid = Math.min(7, 2 + Math.floor(f.t / 26));
  for (let i = 0; i < paid; i++) f.put('onion' + i, 'onion', off(tooth.she, 0.75 + (i % 3) * 0.16, 0.65 + Math.floor(i / 3) * 0.16), { ground: true, yaw: i * 1.7 });
  if (!fled('tooth')) {
    const lit = f.recent('life/tooth/open', 6) || f.s.players.some((p) => Math.hypot(p.position[0] - tooth.light[0], p.position[2] - tooth.light[2]) < 1.6);
    const torch = off(tooth.she, 0, 0, 1.62);
    f.light('headTorch', torch, lit ? 420 : 170, 4, 0xf2f6ff);
  }
  f.lamp('toothLamp', off(tooth.chair, -0.7, 0.9), true, 420);

  // 10 The pot. It must not burn, whatever else happens.
  const spilt = f.has('life/stew/spilt');
  f.put('stewPot', spilt ? 'stewPotSpilt' : 'stewPot', off(stew.pot, 0, 0), { yaw });
  if (!spilt) { f.put('stewSteam', 'steam', off(stew.pot, 0, 0, 1.6), { size: 0.7 }); small('stewFire', off(stew.pot, -0.2, 0.2, 0.55), 260, 3, FIRE); }
  else if (f.age('life/stew/spilt') < 8) for (let i = 0; i < 5; i++) f.put('scald' + i, 'steam', off(stew.pot, Math.cos(i * 1.3) * 1.4, Math.sin(i * 1.3) * 1.4, 0.4 + f.age('life/stew/spilt') * 0.2), { size: 1.1 });
}

/** The four small fires behind the gaps in the rows, each with a box to sit on. When he has seen them he puts wood on, and when the sergeant comes he keeps low. */
function hearths(f: Frame) {
  for (const [k, q] of stoves.entries()) {
    const [does, age] = last(f, 'told' + k, 'sits', 'wood', 'calls', 'tells', 'hush'), high = does === 'hush' ? 0.35 : does === 'calls' || does === 'tells' ? 1.5 : 1;
    if (f.has('camp/rude')) continue;
    fire(f, 'stove' + k, q.fire, 1100 * high, 9, true);
    if (does === 'wood' && age < 4) f.put('sparks' + k, 'steam', f.at(q.fire, 0, 1.1 + age * 0.3), { size: 0.3 });
    f.put('stoveBox' + k, 'crate', f.at(q.man, 0.5, 0, 0.35), { ground: true, size: 0.5, yaw: k });
  }
}
/** The lantern they get up for. It hangs in his hand, or stands on the ground with all of them round it. */
function carried(f: Frame) {
  const at = f.at('lantern');
  if (!Number.isFinite(at[0])) return;
  f.lamp('lantern', at, true, 1500);
}
/** The pot that rises, and the rain that comes through the ceiling. Both are drawn from what can be used now, so somebody who joins late sees them too. */
function idleHands(f: Frame) {
  if (!f.is('kitchen')) return;
  const live = (id: string) => f.s.props?.find((p) => p.id === id && p.active)?.position as Vec3 | undefined, over = f.age('pot/over');
  if (live('stir')) { const stirred = f.s.players.some((p) => p.use === 'work' && Math.hypot(p.position[0] - stew.pot[0], p.position[2] - stew.pot[2]) < 2); f.put('potRises', 'steam', off(stew.pot, 0, 0, 1.25), { size: stirred ? 0.6 : 1.3 + 0.2 * Math.sin(f.t * 9) }); if (!stirred) f.light('potGlow', off(stew.pot, 0, 0, 1.3), 500 * flicker(f, 3), 3.5, FIRE); }
  if (f.has('pot/over') && over < 5) for (let i = 0; i < 4; i++) f.put('potOver' + i, 'steam', off(stew.pot, Math.cos(i * 1.6) * 0.55, Math.sin(i * 1.6) * 0.55, 0.3 + over * 0.15), { size: 0.7 });
  for (const id of ['catch', 'catch2']) {
    const drip = live(id);
    if (!drip) continue;
    const floor = off(drip, 0, 0, -0.9), caught = f.s.players.some((p) => p.use === 'work' && Math.hypot(p.position[0] - drip[0], p.position[2] - drip[2]) < 1.6);
    f.put(id + 'Bucket', 'bucket', caught ? off(floor, 0, 0, 0.75) : off(floor, 0.7, 0.3), { size: 1.2 });
    for (let i = 0; i < 4; i++) { const down = (f.t * 1.6 + i * 0.25) % 1; f.put(id + 'Drop' + i, 'steam', off(floor, 0.02 * Math.sin(i * 5), 0.02 * Math.cos(i * 5), 2.7 - down * down * 2.6), { size: 0.11 }); }
    if (!caught) f.put(id + 'Splash', 'steam', off(floor, 0, 0, 0.08), { size: 0.35 + 0.08 * Math.sin(f.t * 10) });
    f.light(id + 'Light', off(floor, 0, 0, 2.3), 160 * hum(f), 3, NEON);
  }
}
/** Where a tray was in whose hands last, for when he lets go of it. */
const held_ = new Map<number, { at: Vec3; yaw: number; high: number }>();
/** Before supper: four bowls on trays, on the counter, in somebody's hands, or where they were wanted. */
export function bringing(f: Frame) {
  if (!f.is('kitchen', 'supper') || f.has('now/over')) return;
  let ready = false;
  for (const [k, id] of BOWLS.entries()) {
    // The cook sets out four trays but only fills the ones that can
    // be taken. A late arrival gets the same information in now/bowl.
    let state = 0, best = -1;
    for (let v = 0; v < 4; v++) { const a = f.cues.get(`now/bowl/${id}/${v}`) ?? -1; if (a > best) { best = a; state = v; } }
    let who = -1, held = -1;
    f.s.players.forEach((_, i) => { const a = f.cues.get(`tray/${id}/${i}`) ?? -1; if (a > held) { held = a; who = i; } });
    // What has just happened counts before what is said once a second.
    if (held > best) state = 2;
    if ((f.cues.get('tray/up/' + id) ?? -1) > Math.max(best, held)) state = 1;
    if ((f.cues.get('tray/down/' + id) ?? -1) > Math.max(best, held)) state = 3;
    const p = f.s.players[who];
    if (state === 2 && f.is('kitchen')) {
      // Pick out the waiting face, or the blue light over the cooler
      // latch. Keep the spill on the approach side of the table.
      const to = goes[id].to, at = goes[id].at;
      const spill = mix(to, at, 0.45);
      f.light('waiting/' + id, [spill[0], at[1] + 1.78, spill[2]], 340, 2.9, id === 'cold' ? 0x9ed4ff : WARM);
    }
    if (state === 2 && p) {
      // It leans before it goes over, and everybody can see that.
      const slides = f.recent('tray/slides/' + who, 0.9) ? 0.3 * Math.sin(f.age('tray/slides/' + who) * 11) : 0, spilt = (f.cues.get('tray/spilt/' + who) ?? -1) >= held, has = borne.get(p.id), age = f.age(`tray/${id}/${who}`), up = age < 0.35 ? age / 0.35 : 1,
        // Where his hands have it in this picture. It comes off the counter with them.
        to = has?.position ?? f.at(p.position, -0.42 * Math.sin(p.yaw), p.stance === 'crouch' ? 0.8 : 1.08, -0.42 * Math.cos(p.yaw)), at = up < 1 ? mix(trays[k], to, up * up * (3 - 2 * up)) : to, turned = has?.yaw ?? p.yaw, tips = has?.pitch ?? 0;
      held_.set(who, { at: [...to] as Vec3, yaw: turned, high: to[1] - p.position[1] });
      f.put('tray' + k, 'tray', at, { yaw: turned, pitch: tips, roll: slides, size: 1.05 });
      f.put('trayBowl' + k, spilt ? 'soupBowlEmpty' : 'soupBowl', f.at(at, 0.12 * slides, 0.04), { roll: slides, pitch: tips, yaw: turned });
      if (!spilt) f.put('traySteam' + k, 'steam', f.at(at, 0, 0.32), { size: 0.24 });
      if (spilt && f.recent('tray/spilt/' + who, 2)) for (let i = 0; i < 3; i++) f.put(`slop${k}${i}`, 'steam', f.at(p.position, 0.3 * Math.cos(i * 2), 0.15 + f.age('tray/spilt/' + who) * 0.3, 0.3 * Math.sin(i * 2)), { size: 0.5 });
    } else if (state <= 1 && f.is('kitchen')) {
      f.put('tray' + k, 'tray', trays[k], { yaw: yaw + 1.57, size: 1.05 });
      f.put('trayBowl' + k, state ? 'soupBowl' : 'soupBowlEmpty', f.at(trays[k], 0, 0.04));
      if (state) {
        ready = true;
        f.put('traySteam' + k, 'steam', f.at(trays[k], 0, 0.32), { size: 0.26 });
      }
    } else if (state === 3 && id !== 'cold') {
      // HEAD is at his face. The bowl belongs on the table.
      f.put('served' + k, 'soupBowl', id === 'his' ? room(-1.55, -3.06, 0.816) : f.at(goes[id].to, 0, 0.8));
    }
  }
  // Out of his hands it falls, lies there for a while, and the next one stands on the counter.
  for (const [who, was] of held_) {
    const t = f.cues.has('tray/spilt/' + who) ? f.age('tray/spilt/' + who) : 99; if (t > 7) continue;
    const down = Math.min(was.high - 0.02, 4.9 * t * t), lies = clamp(down / Math.max(0.1, was.high - 0.02)), at = f.at(was.at, 0.1 * lies, -down);
    f.put('fell/tray' + who, 'tray', at, { yaw: was.yaw + 0.5 * lies, roll: 0.5 * Math.sin(Math.PI * lies), size: 1.05 });
    f.put('fell/bowl' + who, 'soupBowlEmpty', f.at(at, 0.34 * lies, 0.04 * (1 - lies) + 0.07 * lies), { yaw: was.yaw, roll: 1.5 * lies });
  }
  if (f.is('kitchen')) f.light('pass', room(5, 4.4, 2), ready ? 420 : 95, 4, WARM);
  // He who mended the van still has his lamp.
  const boy = f.s.people?.find((p) => p.id === 'boy')?.position;
  if (boy) { f.lamp('boyLamp', f.at(boy, 0.32, 0.75), true, 260); if (f.has('answer/yes') && f.age('answer/yes') < f.age('now/boy')) f.put('boyBread', 'loaf', f.at(boy, -0.25, 1.05), { size: 0.8 }); }
  // She runs ahead through the dark, with a lamp in her hand: one sees where she is.
  const ahead = f.s.people?.find((p) => p.id === 'cook')?.position;
  if (ahead && f.is('keys', 'lane') && !indoors(ahead)) f.lamp('cookLamp', f.at(ahead, 0.32, 0.75), true, 700);
  // He calls them into the kitchen and then to the bolt. Under way his legs belong to the way.
  const was = f.age('boy/pulls') >= 0 ? 'boy/pulls' : 'boy/calls', me = f.s.players.find((p) => p.health > 0);
  if (boy && me && f.is('house') && f.has('boy/calls') && since(f, 'cooler/open', 'cook') < 0) {
    const post = was === 'boy/pulls' ? BOY.pulls : BOY.calls, bolt = room(-5.53, 6.62);
const note = f.notes.find((n) => n.key === 'person:boy');
    if (note && Math.hypot(boy[0] - post[0], boy[2] - post[2]) < 0.8) { note.pose = was === 'boy/pulls' ? 'pull' : 'beckon'; note.yaw = face(boy, was === 'boy/pulls' ? bolt : me.position); }
  }
}

/** The brightest thing in town: a violet box on the roof of a small car. */
function light(f: Frame) {
  const car = f.s.vehicles.find((v) => v.kind === 'sedan');
  if (!car || !(car.health > 0) || car.position[1] < -200) return;
  const turn = 2 * Math.atan2(car.rotation[1], car.rotation[3]), on = (x: number, y: number, z: number) => f.at(car.position, x, y, z, turn);
  // Two riders have lifted it off, and it goes away between them, still lit, with the whole camp behind it.
  const taken = since(f, 'light/taken', 'taken');
  if (taken > 1.6) {
    const a = doer(f, bay(43 + Math.max(0, taken - 2.5) * 4.6, 0.6), 30);
    if (a) { f.put('topper', 'carSignLit', f.at(a, 0.2, 1.5, 0.5), { yaw: washYaw }); f.light('topperLight', f.at(a, 0.2, 2.5, 0.5), 850 * hum(f), 7, NEON); }
    return;
  }
  if (f.has('light/dead') || f.has('now/dead')) { f.put('topper', 'carSign', on(0, 1.42, 0.1), { yaw: turn }); return; }
  const out = since(f, 'light/out', 'dark'), again = since(f, 'light/on', 'lit'), driven = since(f, 'ride/on', 'drive') >= 0, wanted = f.has('delivery/lit') || f.has('now/runs') || driven;
  // It goes the way old neon goes: twice, and then not at all.
  const dead = out >= 0 && !(again >= 0 && (again < out || !f.has('light/out'))), n = !wanted ? 0 : dead ? (out < 1.1 && Math.sin(out * 23) > 0.2 ? 0.7 : 0) : again >= 0 && again < 0.6 ? 0.4 : hum(f);
  f.put('topper', n ? 'carSignLit' : 'carSign', on(0, 1.42, 0.1), { yaw: turn });
  if (n) {
    f.light('topperLight', on(0, 2.5, 0.1), 850 * n, 7, NEON);
  }
  if (driven && !dead) { f.light('carBeam', on(0, 0.8, -6.5), 2200, 18, 0xffe9c8); f.light('carTail', on(0, 0.8, 2.8), 260, 5, RED); }
  // The cable comes out of the boot, and where it ends there is a small light, because somebody has thought of that.
  if (dead) {
    const plug = f.at('plug', 0, 0);
    if (f.active('plug')) { f.put('cable', 'rope', mix(on(0, 0.95, 2), plug, 0.1), { yaw: turn, pitch: 1.2, size: 0.45 }); f.put('plugEnd', 'cableEnds', plug, { ground: true, yaw: turn }); f.light('plugLight', f.at(plug, 0, 0.7), 210 * (0.7 + 0.3 * Math.sin(f.t * 5)), 2.6, 0xfff0d0); }
    f.light('bootLight', on(0, 1.1, 2.3), 70, 2, WARM);
  }
}

const FROM_WASH = 7.5;
/** Nobody has switched it off. Two lamps, six brushes, water, foam: in there nobody sees anybody. */
function washing(f: Frame) {
  if (!f.is('ride', 'wash', 'hide', 'home', 'complete')) return;
  const me = f.s.players.find((p) => p.health > 0), o = bay(0);
  if (!me || Math.hypot(me.position[0] - o[0], me.position[2] - o[2]) > 130) return;
  const start = f.s.course?.starts[BELTED] ?? 0, t = start ? (f.s.tick - start) / 30 : -1, runs = t < BELT.gone, turn = washYaw, cold = 0xbfe4ff;
  // Soap in both eyes: a beard of it.
  const him = f.is('hide', 'home') && doer(f, bay(3, -5.6), 1.7);
  if (him) f.put('soapedFace', 'spume', f.at(him, 0, 0.95, 0), { size: 0.3 });
  f.light('washIn', bay(-6.5, 0, 3.6), 1500, 11, cold);
  f.light('washMid', bay(0.5, 0, 3.4), runs ? 1200 : 500, 8, 0xd6b8ff);
  f.light('washSign', [2356.9, -24.4, -369.6], 1700 * hum(f), 16, 0x58c8ff);
  for (const s of [-1, 1]) for (const [k, u] of [-5.4, 5.4].entries()) f.put(`washEdge${s}${k}`, 'stripe', bay(u, 1.7 * s, 4.1), { yaw: turn, pitch: 1.57, size: 1.1 });
  // Red as long as it works, green when somebody may drive out.
  f.light('washOut', bay(6.6, 2.4, 2.6), 620, 6, t > BELT.out ? 0x5cff8a : RED);
  // Here they wait for her, behind the wash: the one warm light among the cold ones.
  if (f.is('home') && !f.has('home/lights')) { f.lamp('homeLamp', bay(19, 2.4, 0.05), true, 900); f.light('homeGlow', bay(19, 0.6, 2.4), 3000, 11, WARM); }
  if (!runs) return;
  // Strips of cloth, thrown outwards. They close on the car while it goes by.
  const near = t > 0 ? -FROM_WASH + 0.44 * t : -9;
  for (const [b, u] of [-2.6, 2.4].entries()) for (const s of [-1, 1]) {
    const close = t > 0 ? clamp(1 - Math.abs(near - u) / 4) : 0, at = bay(u, s * (2.06 - 0.5 * close), 0);
    f.put(`brush${b}${s}`, 'washBrush', at, { yaw: -f.t * 5.2 * s });
  }
  // The one from above. It beats on the roof.
  for (let k = 0; k < 5; k++) f.put('hang' + k, 'washCurtain', bay(4.4 + 0.25 * Math.sin(f.t * 3 + k), -1.6 + k * 0.8, 2.72 + 0.1 * Math.sin(f.t * 7 + k)), { yaw: turn, pitch: 0.5 * Math.sin(f.t * 4.2 + k * 0.7) });
  for (let i = 0; i < 6; i++) { const u = (f.t * 1.9 + i * 0.31) % 1; f.put('jet' + i, 'spray', bay(-5 + (i >> 1) * 2.4, (i % 2 ? 1 : -1) * (1.7 - u * 1.2), 2.6 - u * 1.4), { size: 0.9, yaw: i }); }
  // Foam: over the car, on the ground, and slowly down the glass.
  if (t < BELT.foam) return;
  const k = clamp((t - BELT.foam) / 2.5), thin = clamp((BELT.gone - t) / 5), u0 = Math.min(near, 6);
  for (let i = 0; i < 14; i++) f.put('foam' + i, 'spume', bay(u0 - 2.6 + (i % 7) * 0.85, (i < 7 ? -1 : 1) * (0.55 + 0.25 * Math.sin(i * 2.7)), 0.9 + ((i * 3) % 5) * 0.2 + 0.08 * Math.sin(f.t * 1.3 + i)), { size: (0.7 + 0.12 * (i % 4)) * k * (0.4 + 0.6 * thin), yaw: i });
  for (let i = 0; i < 12; i++) f.put('haze' + i, 'steam', bay(-5.2 + (i % 6) * 2 + 0.3 * Math.sin(f.t * 0.6 + i), i < 6 ? -1.9 : 1.9, 0.9 + (i % 3) * 0.55), { size: 1.9 * k * (0.4 + 0.6 * thin), yaw: i });
  for (let i = 0; i < 4; i++) f.put('suds' + i, 'bubbles', bay(-4 + i * 2.4, i % 2 ? 1.3 : -1.3, 0.05), { ground: true, yaw: turn + i, size: 0.9 });
}
/** What people have with them in the places before and after supper. The men are the simulation's. */
function busy(f: Frame) {
  const off = (p: Vec3, x: number, z: number, y = 0): Vec3 => [p[0] + x, p[1] + y, p[2] + z];
  // 11 Tins by their pictures: beans, tomatoes, and one with a dog. That one goes from pile to pile.
  if (f.is('among', 'kitchen', 'supper') && !f.has('life/tins/off')) {
    const [does] = last(f, 'tins', 'tin', 'dog', 'open', 'taste', 'shown', 'apart'), him = doer(f, tins.shelf, 1.6);
    for (let i = 0; i < 9; i++) f.put('tin' + i, 'can', off(tins.pile, 0.17 * (i % 3) - 0.17, 0.17 * Math.floor(i / 6), 0.02 + 0.14 * (Math.floor(i / 3) % 2)), { yaw: i * 1.9 });
    if (does === 'apart' || does === 'shown') for (let i = 0; i < 3; i++) f.put('dogs' + i, 'can', off(tins.clerk, 0.4 + 0.16 * i, 0.3), { ground: true, yaw: i });
    else if (him) f.put('dogTin', 'can', off(him, 0.2, 0.2, does === 'dog' ? 1.7 : does === 'open' ? 0.6 : 1.15), { yaw: f.t * (does === 'dog' ? 0.8 : 0) });
    f.lamp('tinLamp', off(tins.pile, 0, 0, 0.32), true, 300);
  }
  if (!f.is('ride', 'wash', 'hide', 'home')) return;
  // 12 A shopping cart, a lantern on it, and a slip of paper before every door they have been to.
  if (!f.has('life/doors/off')) {
    const cart = f.at('cart', 0, -0.6);
    f.put('cart', 'trolley', cart, { ground: true, yaw: 1.57 });
    f.put('cartBag', 'bag', off(cart, 0, 0, 0.55), { size: 0.8 });
    f.lamp('cartLight', off(cart, 0.35, 0, 1.05), true, 520);
  }
  for (const [k, d] of doors.entries()) if (f.has('life/doors/slip/' + k)) f.put('slip' + k, 'paper', off(d, 0.1, 0.7, 0.02), { ground: true, yaw: k * 0.7 });
  // 13 His shirts on a line before the brushes. He is in no hurry to have them dry.
  const wrung = f.has('life/shirts/hang');
  f.put('tub', 'washTub', off(laundry.tub, 0.45, 0.2), { ground: true, yaw: washYaw });
  for (const e of [-1.3, 1.3]) f.put('linePost' + e, 'post', bay(-8.5 + e, -5.9), { ground: true, size: 1.35, yaw: washYaw });
  // The posts are 1.8 m high. What hangs in the middle hangs lowest.
  const foot = bay(-8.5, -5.9), knot = foot[1] + 1.43;
  f.put('washLine', 'washLine', [foot[0], knot, foot[2]], { yaw: washYaw + 1.57 });
  for (let i = 0; i < (wrung ? 4 : 3); i++) { const u = -0.9 + 0.62 * i, p = bay(-8.5 + u, -5.9); f.put('shirt' + i, 'wetShirt', [p[0], knot - 0.05 * (1 - (u / 1.3) ** 2), p[2]], { yaw: washYaw + 1.57, pitch: 0.12 * Math.sin(f.t * 1.7 + i) }); }
  if (!f.has('life/shirts/off')) f.lamp('tubLamp', off(laundry.tub, -0.5, 0.4, -0.29), true, 380);
}

/** Fires behind the kerb, left and right in turn: the way west is the lit one, and from each of them one sees the next two. Metres off the middle of the way, measured clear on the real ground. */
const ROAD_FIRES: readonly Vec3[] = way.slice(0, -2).flatMap((a, i): Vec3[] => {
  const from = i ? way[i - 1] : delivery, far = Math.hypot(a[0] - from[0], a[2] - from[2]), n = Math.max(1, Math.round(far / 22));
  return Array.from({ length: n }, (_, k): Vec3 => {
    const p = mix(from, a, (k + 0.6) / n), side = (i + k) % 2 ? 7 : -7;
    return [p[0] - (side * (a[2] - from[2])) / far, p[1], p[2] + (side * (a[0] - from[0])) / far];
  });
});
function road(f: Frame) {
  const me = f.is('ride') && f.s.players.find((p) => p.health > 0);
  if (!me) return;
  // Only those ahead and the last one behind: the lights are few, and what has been passed says nothing any more.
  for (const [i, at] of ROAD_FIRES.entries()) if (at[0] < me.position[0] + 14 && at[0] > me.position[0] - 75) fire(f, 'road' + i, at, 1500, 11, true);
}

/** Two lamps come round the corner, side by side, as far apart as they are on a car. Then they are further apart. */
function hers(f: Frame) {
  const t = f.age('home/lights');
  if (t < 0 || t > 30) return;
  const far = Math.max(41, 64 - t * 3.4), wide = 0.75 + Math.max(0, t - 6.5) * 0.9;
  for (const s of [-1, 1]) f.light('hers' + s, bay(far + (t > 6.5 ? 0.6 * s : 0), s * Math.min(6, wide), 1 + Math.min(1.2, Math.max(0, t - 6.5) * 0.7) + 0.05 * Math.sin(f.t * 6 + s)), t < 6.5 ? 1500 : 900 * flicker(f, s), t < 6.5 ? 14 : 8, t < 6.5 ? 0xffe9c8 : FIRE);
}

/** The dark hall, once everybody has run out. Dust falls where it creaks, and a party with lanterns goes along the wall. */
function counting(f: Frame) {
  const since0 = f.age('hall/creaks'), t = since0 >= 0 ? since0 : f.t;
  if (f.active('keys')) {
    f.put('herKeys', 'keys', HOOK, { yaw, size: 1.5, roll: 0.06 * Math.sin(f.t * 1.7) });
    f.light('herKeysLight', off(HOOK, 0, 0.5, 0.35), 240 + 60 * Math.sin(f.t * 2.2), 3, WARM);
  }
  for (let i = 0; i < 4; i++) {
    const a = (t + i * 2.3) % 9.2;
    if (a < 1.6) f.put('trickle' + i, 'dust', room([-2.6, 0.9, -0.2, 2.4][i], [-3.6, -5.1, -1.9, -6.4][i], 3.1 - a * 1.9), { size: 0.35 + a * 0.25 });
  }
  if (!f.is('keys') || f.has('party/gone')) return;
  const v = f.s.soldiers;
  let k = 0;
  for (let j = 0; j < v.count && k < 4; j++) {
    const at: Vec3 = [v.x[j], v.y[j], v.z[j]];
    if (v.anim[j] === DEAD || v.pose?.[j] !== 8 || !indoors(at, 0.4) || counted.some((q) => Math.hypot(q[0] - at[0], q[2] - at[2]) < 0.8)) continue;
    f.lamp('party' + k++, [at[0], at[1] + 1.35, at[2]], true, 1000);
  }
}
export const dineIn: Score = (f) => {
  // West of the interstate nobody sees the house any more.
  bringing(f);
  light(f);
  road(f);
  washing(f);
  hers(f);
  busy(f);
  // They come back along the row, with a lantern each. Whoever gets down for a look carries his by his knee, and it goes past the gap with his boots.
  if (f.has('home/search') && !f.has('home/past') && !f.has('home/seen')) {
    const v = f.s.soldiers, mid = bay(20);
    let k = 0;
    for (let j = v.count - 1; j >= 0 && k < 2; j--) {
      if ((v.unit[j] !== RIDER && v.unit[j] !== SERGEANT) || v.anim[j] === DEAD || v.pose?.[j] === 7 || Math.hypot(v.x[j] - mid[0], v.z[j] - mid[2]) > 62) continue;
      f.lamp('search' + k++, [v.x[j], v.y[j] + (v.flags[j] & 8 ? 1.9 : 0.75), v.z[j]], true, 900);
    }
  }
  if (f.s.players.length && f.s.players.every((p) => p.position[0] < 2540)) return;

  const early = f.is('among', 'kitchen', 'supper') && !f.has('truce/broken') && !f.has('truce/over') && !f.has('now/over') && !f.s.course?.starts[SIGN], broken = !early, last = f.is('hide', 'home', 'complete');

  // ---- The place itself, from every side
  const fell = sign(f);
  f.light('neonPole', f.at('neon', 0, 6.4), 1250 * hum(f), 11, NEON);
  // The door he is sent to stands open, and it is the brightest thing on that side.
  if (f.is('among')) f.light('frontStep', f.at('porch', 0, 1.45), 1850, 7, WARM);
  f.light('neonBack', room(0, 12.6, 3), 1500, 12, RED);
  // To her van: out at the back. The kitchen has three openings and was lit the same in all of them.
  if (f.is('lane')) { f.lamp('backLamp', room(1.15, 9.9, 2.25), true, 900); f.light('backDoor', room(0, 8.6, 2), 5200, 10, WARM); }
  for (const x of [-4.6, 4.6]) f.light('red' + x, room(x, -11.2, 2.5), 1500 * flicker(f, x), 9, RED);
  // Shut, and somebody in it: the lamp over the cold room goes round, slowly, and the rest of the kitchen is dim beside it. With every
  // blow the cold comes out along the top of the door. Seen from the hall there is one thing in there that asks for somebody.
  const calls = f.is('house') && since(f, 'cooler/open', 'cook') < 0, turn = Math.max(0, Math.sin(f.t * 4.2)) ** 3;
  if (since(f, 'cooler/open', 'cook') < 0) f.light('cooler', room(-4.9, 6, 2.1), f.recent('cooler/bang', 0.5) ? 3400 : calls ? 1000 + 2400 * turn : 420, calls ? 13 : 5, 0x9ed4ff);
  if (calls && f.recent('cooler/bang', 2.2)) {
    const t = f.age('cooler/bang') / 2.2;
    for (let i = 0; i < 4; i++) f.put('coldAir' + i, 'steam', room(-5.4 + i * 0.32, 6.4 - t * (0.5 + i * 0.2), 2.05 + t * 0.7), { size: (0.5 + 1.3 * t) * (1 - t * 0.6), yaw: i });
  }
  f.light('kitchen', room(0.6, 5, 2.3), calls ? 200 : 760, 8, 0xd3ddff);
  f.light('counter', room(0.4, -1.4, 2.3), 700, 7, WARM);

  // ---- The camp: fires on parking spaces, things in rows
  if (!last) {
    for (const [k, cd] of [2300, 2000, 1900, 1500, 1500, 1500].entries()) fire(f, 'camp' + k, fires[k][0], cd, 15);
    for (let i = 0; i < 6; i++) f.put('stock' + i, i % 3 === 2 ? 'cart' : 'crate', [2640 + i * 1.7, -32.6, -379 + (i % 2) * 0.4], { yaw: 0.05 * i, ground: true });
    for (let i = 0; i < 5; i++) { const at = mix([2722, -32.3, -393.6], [2656, -32.3, -352.4], i / 4); f.lamp('way' + i, [at[0], WAY_TOPS[i], at[2]], true, i === 0 ? 1250 : 900); f.put('wayPost' + i, 'post', at, { ground: true }); }
    f.put('hoodFlag', 'flag', room(-3.4, -12.2), { yaw, size: 1.5 });
    f.put('hoodFlag2', 'flag', room(3.4, -12.2), { yaw, size: 1.5 });
  }
  life(f);
  if (early) { hearths(f); carried(f); idleHands(f); }
  // The queue and the cook who feeds it. They say thank you, unless somebody has started to shoot.
  if (early) {
    const cart = f.at('cook', 1.5, 0, 2.6), ran = f.has('camp/rude');
    f.put('cart', 'cart', cart, { yaw: 1.2, ground: true });
    f.put('pot', 'soupPot', f.at(cart, 0, 1.46));
    f.put('potSteam', 'steam', f.at(cart, 0, 2.05), { size: 0.7 });
    // Beside it on the far side of the queue: the cart stands aslant, and one metre further north was still in it.
    if (!ran) f.actor('ladle', 'cook', f.at(cart, 0, 0, 1.05, 1.2), 'work', 1.2, { ground: true });
    f.lamp('cartLamp', f.at(cart, 0.5, 1.4), true, 900);
    for (let i = 0; i < 3; i++) f.put('cups' + i, 'tinMug', f.at(cart, -0.5 + i * 0.2, 1.42, 0.35));
    if (!ran) f.actor('tailor', 'owner', f.at('cobbler', 0, 0, 1.44), f.has('camp/awl') ? 'wave' : 'work', 0, { ground: true });
    f.put('bench', 'cobblerBench', f.at('cobbler', 0, 0, 0.83), { ground: true });
    if (!f.has('camp/awl')) f.put('awl', 'awl', f.at('cobbler', 0.06, 0.82, 0.97), { yaw: 0.9 });
    f.lamp('cobblerLamp', f.at('cobbler', 0.4, 0.8, 0.83), true, 480);
    supper(f);
  }

  // ---- It is over
  if (f.is('keys', 'lane')) counting(f);
  if (broken) {
    const age = Math.max(f.age('truce/broken'), f.age('truce/over')), tipped = since(f, 'booths/tip', 'tipped');
    if (age >= 0 && age < 1.2) f.light('flashTable', room(-1.35, -3.3, 1.2), 1600 * (1 - age / 1.2), 7, 0xffd9a0);
    if (tipped >= 0) {
      const t = clamp(tipped * 2.2);
      for (const table of tippedTables(t)) f.put(table.key, 'table', table.position, { yaw: table.yaw, roll: table.roll });
      for (let i = 0; i < 5; i++) f.put('spilt' + i, 'soupBowlEmpty', room(-3 + i * 1.1, -3.4 - ((i * 3) % 4) * 0.8, 0.08), { yaw: i, roll: 1.5 });
    }
    // The warm light goes when the violet one comes in.
    f.light('hallBroken', room(2.6, -3.4, 2.4), (f.is('keys') ? 170 : fell > T.through ? 420 : 1050) * (Math.sin(f.t * 13) * Math.sin(f.t * 5.1) > 0.35 ? 0.25 : 1), 9, WARM);
    // His book, in the wreck. It lies open, and somebody has put a lamp beside it.
    // It lies there from the beginning. The lamp is lit when somebody can get at it.
    if (f.active('book') || (f.is('house') && !f.has('book/taken') && !f.has('host/beaten') && !f.has('now/beaten'))) f.put('bookLeft', 'ledger', f.at('book', 0, -0.6), { yaw: yaw + 0.4, ground: true });
    if (f.active('book')) { f.lamp('bookLamp', f.at('book', 0.45, -0.6, 0.2), true, 260); }
  }
  // The sacks are open. While that hangs in the air nobody should fire, and everybody can see how far it goes.
  const dust = f.age('dust/up'), lit = f.age('dust/lit');
  if (dust >= 0 && dust < 13 && !(lit >= 0 && lit <= dust)) {
    const grown = clamp(dust / 1.4), thin = clamp((13 - dust) / 2.5);
    for (let i = 0; i < 12; i++) { const a = i * 2.4 + f.t * 0.15, r = 3 * Math.sqrt((i + 0.5) / 12) * grown; f.put('cloud' + i, i % 3 ? 'steam' : 'dust', room(0.2 + Math.cos(a) * r, 5.4 + Math.sin(a) * r * 0.9, 0.7 + (i % 4) * 0.45), { size: (1.2 + 0.9 * grown) * (0.4 + 0.6 * thin), yaw: a }); }
    f.light('cloudLight', room(0.2, 5.2, 1.6), 900 * thin, 6, FLOUR);
  }
  // He keeps the ledger on his knees where the crew left him.
  // He was on his feet a moment ago, and turned as he fought: he takes over like that, goes down on a knee and sits.
  const sat = since(f, 'host/beaten', 'beaten');
  if (sat >= 0) {
    const at = f.s.props?.find(p => p.id === 'book')?.position ?? room(2.7, -2.2), goes = f.age('host/beaten'), rests = yaw + Math.PI + 0.5, v = f.s.soldiers;
    let from = rests;
    // The simulation leaves his place in the army empty where he stood. A late guest finds him sitting.
    if (goes >= 0 && goes < SITS) for (let i = 0; i < v.count; i++) if (UNITS[v.unit[i]] === 'boss' && BOSSES[(v.look[i] & 1023) % BOSSES.length] === 'quartermaster') from = v.yaw[i];
    const k = goes >= 0 ? clamp(goes / SITS) : 1, turned = from + Math.atan2(Math.sin(rests - from), Math.cos(rests - from)) * k * k * (3 - 2 * k);
    f.actor('counting', 'quartermaster', at, k >= 1 ? 'write' : goes < 0.25 ? 'stand' : 'cower', turned);
    if (k >= 1) f.put('countBook', 'ledger', f.at(at, 0, 0.5, 0.42, yaw), { yaw });
    f.light('countLight', f.at(at, 0, 1.7, 0.4, yaw), 260, 4, WARM);
  }

  // ---- His stock, with the releases a little brighter than the rest
  // Three crates one on the other on the counter (1 m high). When they go over, two land upside down on the floor and the middle one on the counter.
  const spill = since(f, 'cases/spill', 'cases'), spilled = spill >= 0, tip = spilled ? clamp(spill / 0.76) : 0;
  for (let i = 0; i < 3; i++) f.put('load' + i, 'crate', f.at('barricade', -tip * (1.56 + i * 0.5), (1 - tip) * (1 + i * 0.48) + tip * (i === 1 ? 1.48 : 0.48), tip * (i - 1) * 0.72, yaw), { yaw: yaw + tip * i, roll: tip * Math.PI });
  if (f.active('cutBand')) { f.put('strap', 'band', 'cutBand', { yaw }); if (broken) f.light('strapLight', f.at('stack', 0.6, 0.4, 0.7, yaw), 330, 3.4, WARM); }
  if (spilled) for (let i = 0; i < 4; i++) f.put('flour' + i, 'flourSack', f.at('stack', i * 0.55 * tip, -1.5 * tip, 0.6 * tip * (1 + (i % 2)), yaw), { yaw: yaw + i * 0.54, roll: (i - 1) * tip * 0.25 });
  if (f.active('pullChain')) {
    const swings = 0.05 * Math.sin(f.t * 2.4);
    f.put('chain', 'chainLength', f.at('pullChain', 0, 2.25), { yaw, roll: swings });
    f.put('pullHandle', 'pullHandle', f.at('pullChain', 1.95 * Math.sin(swings), 2.25 - 1.95 * Math.cos(swings), 0, yaw), { yaw, roll: swings });
    f.put('catch', 'rackCatch', 'shootLatch', { yaw: yaw + Math.PI });
    f.put('catchChain', 'chainLength', f.at('shootLatch', 0, 1.46), { yaw, size: 0.65 });
    if (broken) f.light('chainLight', f.at('chain', 0, 0.7, 0.5, yaw), 360, 4, WARM);
  }
  // The cold room: its front from wall to wall, its door, and the bolt somebody has driven through the hasp. She knocks, and all of it jumps.
  const front = room(-5.105, 6.75, 0), out = yaw + Math.PI, hinge = f.at(front, -0.46, 0, -0.005, out), opens = since(f, 'cooler/open', 'cook'), jolt = f.recent('cooler/bang', 0.8) ? Math.sin(f.t * 40) : 0;
  f.put('coolerFront', 'coolerFront', front, { yaw: out });
  // Thrown right back against its own front. Straight out it reached to the end of the wall opposite, and shut the way through the kitchen that the fallen stove opens.
  f.put('coolerLeaf', 'coolerLeaf', hinge, { yaw: out + (opens >= 0 ? 2.7 * clamp(opens / 0.9) : 0.008 * Math.max(0, jolt)) });
  // Under somebody's hands it comes up at once, and shakes.
  const pulled = opens < 0 && f.s.players.some((p) => p.use === 'work' && Math.hypot(p.position[0] - front[0], p.position[2] - front[2]) < 3.4);
  if (opens < 0) f.put('cold', 'coolerBolt', f.at(hinge, 0.88, pulled ? 0.88 + 0.02 * Math.sin(f.t * 23) : 0.8, -0.12, out), { yaw: out, roll: pulled ? 0.5 + 0.12 * Math.sin(f.t * 17) : 0.25 * jolt });
  if (broken) { f.light('hatch', f.at('hatch', 0, 2.8), calls ? 160 : 620, 5, 0xa4ddff); f.lamp('roofLamp', room(-3.2, 4.8, 3.62), true, 520); }

  // ---- Her van: full of people who are not coming out, and dark, until it catches
  const van = f.s.vehicles.find((v) => v.kind === 'suburban'), runs = since(f, 'van/catches', 'runs') >= 0;
  if (van && van.health > 0 && since(f, 'meal/load', 'runs') >= 0) {
    // The push can leave the doors fourteen metres ahead of the people
    // on the kerb. They run along the passenger side while the engine idles.
    const turn = 2 * Math.atan2(van.rotation[1], van.rotation[3]);
    const board = (id: string, role: string, from: Vec3, back: number, delay: number) => {
      if (f.s.people?.some(p => p.id === id)) return;
      const door = f.at(van.position, 1.66, 0, back, turn), seat = f.at(van.position, 0.45, 0.4, back, turn);
      const t = since(f, 'meal/load', 'runs') - delay, run = Math.min(5.8, Math.max(0.1, Math.hypot(door[0] - from[0], door[2] - from[2]) / 4.1));
      const u = clamp((t - run) / 0.9), at = t < run ? mix(from, door, clamp(t / run)) : mix(door, seat, u * u * (3 - 2 * u));
      const look = t < run ? face(from, door) : u < 1 ? face(door, seat) : id === 'cook' && taco && f.recent('delivery/lit', 6) ? face(seat, taco.position) : turn;
      f.actor('person:' + id, role, at, t <= 0 ? 'wait' : t < run ? 'run' : 'sit', look, { ground: t < run });
    };
    const taco = f.s.vehicles.find(v => v.kind === 'sedan' && Math.hypot(v.position[0] - delivery[0], v.position[2] - delivery[2]) < 3);
    // He first, from the far mark, and she behind him: the other way round their ways cross.
    board('cook', 'cook', VAN_FRONT, -0.9, 0.9);
    if (f.has('meal/boy') || f.has('now/passenger')) board('boy', 'student', VAN_REAR, 0.65, 0);
  }
  if (van && van.health > 0) {
    const turn = 2 * Math.atan2(van.rotation[1], van.rotation[3]), on = (x: number, y: number, z: number) => f.at(van.position, x, y, z, turn);
    if (broken) {
      // It coughs while somebody pushes: the lamps come up, and go out again.
      const cough = f.recent('push/cough', 1.4) ? Math.max(0, Math.sin(f.age('push/cough') * 9)) : 0, off = f.has('delivery/lit') || f.is('ride'), beam = runs ? (off ? 0 : 1) : cough * 0.6;
      // They chase lights, she says, and switches hers off. In the same second the taco goes on, and she points at it out of the window.
      if (beam > 0.05) { f.light('vanBeam', on(0, 0.95, -7), 2600 * beam, 20, 0xffe9c8); f.light('vanTail', on(0, 0.9, 3), 460 * beam, 7, RED); }
      if (cough || f.recent('van/catches', 5)) for (let i = 0; i < 3; i++) f.put('vanSmoke' + i, 'fume', on(0.5, 0.35 + i * 0.25, 3 + i * 0.5), { size: 0.8 + i * 0.4 });
      if (!runs) { f.light('vanPush', on(0, 1.5, 3.4), 180, 3.5, WARM); f.put('vanTools', 'tools', on(-1.4, 0, 0.2), { ground: true, yaw: turn }); }
      f.light('vanCab', on(0, 1.4, 0), 140, 3, WARM);
      for (let i = 0; i < 3; i++) f.actor('kid' + i, (['student', 'neighbour', 'roommate'] as const)[i], on(i === 1 ? 0.4 : -0.4, 0.4, 0.9 - (i >> 1) * 1.1), 'sit', turn);
    } else f.light('vanOff', on(0, 1.2, 0), 60, 3, WARM);
  }

  // ---- The road afterwards. Lamps, far out, that were not there a minute ago.
  if (last && !(f.s.course?.starts[BELTED])) {
    const t = f.age('camp/silence');
    for (let i = 0; i < 16; i++) if (t > 4 + i * 0.35) {
      const a = 1.1 + i * 0.33, at: Vec3 = [2688 + Math.sin(a) * 46, -32, -398 + Math.cos(a) * 40 - 6];
      f.lamp('ring' + i, at, i % 2 === 0, 300);
    }
    f.light('motelFar', [2741, -26.2, -432], 2200, 20, 0xffdf9e);
  }
};
