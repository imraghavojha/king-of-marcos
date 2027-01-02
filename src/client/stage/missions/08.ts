import type { Vec3 } from '../../../shared/types.ts';
import { approachBus, BOARD_RUN, boardingCue, DRIVER_SEAT, SEATS } from '../../../../content/missions/08-command-performance/places.ts';
import { STAGE, SWING, across, stagePoint, swingAt, swingHeight } from '../../../../content/missions/08-command-performance/machines.ts';
import { LASTS, SCENES, beamAt, chargeAt, waveAt } from '../../../../content/missions/08-command-performance/scenes.ts';
import { HANDS, TABLE, scenes, tables, sewing } from '../../../../content/missions/08-command-performance/life.ts';
import { RACKS } from '../../../../content/missions/08-command-performance/wardrobe.ts';
import { painted } from './08-boards.ts';
import { curtains, stirred } from './08-velvet.ts';
import { GATE, overTrap, PROMPT } from '../../../../content/missions/08-command-performance/sets.ts';
import { boss } from '../lines.ts';
import { kingHangs, MOUTH } from '../things/index.ts';
import { PIN } from '../levers.ts';
import { clamp, face, mix, type Frame, type Score } from '../score.ts';

/** The four who play the party, in the party's clothes. The same five colours hang on the rail in the dressing room. */
const CAST = ['owner', 'roommate', 'student', 'prisoner'];
const FOOT = 0xffb964, GOLD = 0xffcf8a, WHITE = 0xf4fbff, FIRE = 0xff8a36;
/** The bill on the west bridge, nailed to the third pier, turned to whoever comes from the bank. */
export const BILL: Vec3 = [93.7, -33.5, 269.2];
export const onStageNow = (f: Frame) => f.is('queue', 'wardrobe', 'call', 'play') && !f.has('play/stops');

/** Seat and heading of the bus that carries people home. */
export function carriage(f: Frame) {
  const all = f.s.vehicles.filter((v) => v.kind === 'bus' && v.health > 0), bus = all.at(-1);
  if (!bus) return null;
  const [x, y, z, w] = bus.rotation, yaw = Math.atan2(2 * (x * z + w * y), 1 - 2 * (y * y + x * x));
  const spare = f.s.vehicles.find((v) => v.kind === 'bus') !== bus;
  return { yaw, at: (dx: number, dy: number, dz: number) => f.at(bus.position, dx, dy, dz, yaw), position: bus.position, spare };
}

type Carriage = NonNullable<ReturnType<typeof carriage>>;
/** From the spot where he stopped round the bus to the front door, up the step and along the aisle, at a run and never a jump. */
export function boards(bus: Pick<Carriage, 'yaw' | 'at' | 'position'>, from: Vec3, seat: Vec3, t: number): { at: Vec3; pose: 'run' | 'walk' | 'sit'; yaw: number } {
  const way = approachBus(bus, from);
  const outside = way.length - 1;
  way.push([0.95, 0.63, -4.9], [0, 0.63, -4.3], [0, 0.63, seat[2]], seat);
  const long = way.slice(1).map((p, n) => Math.hypot(p[0] - way[n][0], p[2] - way[n][2]));
  let left = Math.max(0, t);
  for (let n = 0; n < long.length; n++) {
    const duration = long[n] / (n < outside ? BOARD_RUN : 1.6);
    if (left < duration) {
      const at = mix(way[n], way[n + 1], left / duration);
      return { at: bus.at(...at), pose: n < outside ? 'run' : 'walk', yaw: face(bus.at(...way[n]), bus.at(...way[n + 1])) };
    }
    left -= duration;
  }
  return { at: bus.at(...seat), pose: 'sit', yaw: bus.yaw };
}

function theFour(f: Frame) {
  const playing = onStageNow(f), fell = f.age('play/beat2'), bus = carriage(f);
  for (let i = 0; i < 4; i++) {
    const note = f.notes.find((n) => n.key === 'person:cast' + i), person = f.s.people?.find((p) => p.id === 'cast' + i);
    if (!note || !person) continue;
    note.role = CAST[i];
    const [x, y, z] = person.position;
    if (person.mode === 'wait' && y < STAGE && overTrap(x, z)) {
      note.pose = 'startle';
    } else if (playing && person.mode === 'wait') {
      const [u, v] = across(person.position[0], person.position[2]), front = v > 2.4 && Math.abs(u) < 2.6, moving = note.pose === 'run';
      // They kneel where the line says so, and fall one after the other, the last a little too early.
      const drop = fell >= 0 && fell < 17 ? clamp((fell - [0.2, 1.1, 1.9, 0.9][i]) / 0.8) : 0;
      if (!moving) note.yaw = face(person.position, f.at('house'));
      note.pose = moving ? 'run' : front ? 'hide' : drop ? 'wait' : f.recent('house/laugh', 2.2) ? 'wave' : 'wait';
      note.pitch = 1.56 * drop * drop;
      note.fall = drop;
      note.position = f.at(note.position, 0, 0.12 * drop);
    } else if (bus && f.is('page', 'complete') && f.has(boardingCue(i, bus.spare))) {
      note.position = bus.at(...SEATS[i]);
      note.pose = 'sit';
      note.yaw = bus.yaw;
    } else if (bus && f.is('bridge') && f.has(boardingCue(i, bus.spare))) {
      const on = boards(bus, person.position, SEATS[i], f.age(boardingCue(i, bus.spare)));
      note.position = on.at;
      note.pose = on.pose;
      note.yaw = on.yaw;
    }
  }
  const driver = f.notes.find((n) => n.key === 'person:driver');
  if (!driver) return;
  driver.role = 'mechanic';
  if (bus && f.is('page', 'complete')) { driver.position = bus.at(...DRIVER_SEAT); driver.pose = 'sit'; driver.yaw = bus.yaw; }
  else if (f.is('bridge')) driver.pose = 'wave';
}

/** On the way home, in the second row: one cannot stop shaking, and somebody has moved over and holds them. tools/characters/people */
function thePair(f: Frame) {
  const bus = f.is('bridge', 'page', 'complete') ? carriage(f) : null, sits = (i: number) => f.notes.find(n => n.key === 'person:cast' + i && n.pose === 'sit');
  if (!bus) return;
  const shakes = sits(2), holds = sits(3);
  if (shakes) shakes.pose = 'sitShake';
  if (holds && shakes) holds.pose = 'sitHold';
}

/** Everybody who could brush against a curtain. */
const bodies = (f: Frame): Vec3[] => {
  const a = f.s.soldiers, all: Vec3[] = f.s.players.filter((p) => p.health > 0).map((p) => p.position);
  for (const p of f.s.people ?? []) all.push(p.position);
  for (let i = 0; i < a.count; i++) if (Math.abs(a.y[i] - STAGE) < 1.7) all.push([a.x[i], a.y[i], a.z[i]]);
  return all;
};
/** Lit from in front and below by a row of footlights, and by nothing else: what is not on the stage is velvet black. */
function theStage(f: Frame, yaw: number) {
  const playing = onStageNow(f);
  // The evening is over: nothing in there is worth going back for, and the light is outside.
  const out = f.is('bridge', 'page', 'complete');
  if (!out) for (const u of [-3.4, 0, 3.4]) f.light('footlight' + u, stagePoint(u, 4.7, 0.42), 640, 6.5, FOOT);
  f.put('readerStand', 'lecternStand', 'lectern', { yaw });
  f.put('script', 'paper', stagePoint(0, 0.49, 1.135), { yaw, pitch: -1.23 });
  curtains(f, bodies(f));
  painted(f);
  if (playing) {
    const lead = f.s.people?.find((p) => p.id.startsWith('cast') && p.mode === 'wait')?.position;
    if (lead) { f.light('cast', f.at(lead, 0, 2.7), 1000, 5.5, 0xfff0d8); f.light('castFloor', f.at(lead, 0, 0.9), 220, 3, 0xffe2b8); }
    f.light('reader', stagePoint(0.93, 1.31, 2.3), 760, 4.5, 0xffbf78);
    for (const u of [-1, 1]) f.light('wing' + u, stagePoint(3.6 * u, -1.8, 2.5), 460, 5, u > 0 ? 0x8dbbff : 0xff8b57);
  }
  // First applause, then they understand.
  if (f.recent('house/applause', 2.4)) f.light('houseUp', f.at('house', 0, 2.4), 900 * (1 - f.age('house/applause') / 2.4), 9, 0xffbf86);
  const i = boss(f.s, 'herald'), a = f.s.soldiers;
  if (i < 0) return;
  const him: Vec3 = [a.x[i], a.y[i] + 1.28, a.z[i]];
  if (!playing && !out) f.light('him', f.at(him, 0, 1.9), 380, 4.6, 0xffd9a0);
  if (f.recent('herald/staff', 0.61)) f.put('swing', 'staff', him, { yaw: a.yaw[i] + 10.3 * f.age('herald/staff') });
  if (f.recent('herald/parry', 0.42)) f.put('strike', 'flash', him, { size: 0.34 });
  if (f.recent('herald/raises', 0.62) || (f.recent('herald/first/staff', 1.6))) { const t = f.age('herald/raises'); f.put('raised', 'staff', f.at(him, 0, 0.75), { yaw: a.yaw[i] + 1.57, pitch: 0.4, roll: -1.1 + 0.2 * Math.sin(t * 20) }); f.light('raisedLight', f.at(him, 0, 1.2), f.recent('herald/first/staff', 1.6) ? 900 : 420, 3.4, 0xff5a30); }
  // Down on one knee in his own dust: the four seconds after a machine has got him.
  for (const by of ['swing', 'deck', 'trap', 'flats', 'weight', 'curtain']) if (f.recent('herald/by/' + by, 1.6)) f.put('struck', 'dust', f.at(him, 0, -0.5), { size: 1.4 + f.age('herald/by/' + by) });
}

/**
 * The one thing one has to understand. An empty light on the boards, cold and thin, over the place that belongs to the
 * machine somebody stands at. He walks into it, and it turns gold and wide, and the rope or the crank does the same.
 */
function theLight(f: Frame) {
  const mark = f.s.props?.find((p) => p.id === 'mark' && p.active)?.position, i = boss(f.s, 'herald'), a = f.s.soldiers;
  if (!mark) return;
  // Gold confirms the pose too. Standing on a crouching cue used to look like success.
  const scene = SCENES.find((s) => f.is(s.id));
  const need = scene?.cues.findLast((_, k) => f.has(`cue/${scene.id}/${k}`))?.need;
  const accepts = (at: Vec3) => f.s.players.some((p) => p.health > 0 && Math.abs(p.position[1] - STAGE) < 1.2 &&
    Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) < 1.5 &&
    (need !== 'low' || p.stance === 'crouch' || p.stance === 'dive') &&
    (need !== 'still' || Math.hypot(p.velocity[0], p.velocity[2]) < 0.5));
  const full = f.is('herald') ? i >= 0 && Math.hypot(a.x[i] - mark[0], a.z[i] - mark[2]) < 1.1 : accepts(mark), beat = 1 + 0.08 * Math.sin(f.t * 5), t = f.age('mark/waits'), open = t < 0 ? 1 : clamp(t / 0.5);
  // From high above, so that it is a pool on the floor, and once more low down, so that it is seen from the wings.
  f.light('mark', f.at(mark, 0, 3.1), (full ? 1500 : 520) * beat * open, full ? 4.8 : 4, full ? 0xffc04a : 0xbcd4ff);
  f.light('markFloor', f.at(mark, 0, 0.35), (full ? 420 : 150) * open, full ? 2.6 : 1.7, full ? 0xffb030 : 0x9cc0ff);
  const also = f.s.props?.find((p) => p.id === 'mark2' && p.active)?.position;
  if (also) { const taken = accepts(also); f.light('mark2', f.at(also, 0, 3.1), (taken ? 1300 : 480) * beat, taken ? 4.6 : 3.8, taken ? 0xffc04a : 0xbcd4ff); f.light('mark2Floor', f.at(also, 0, 0.35), taken ? 380 : 140, taken ? 2.4 : 1.7, taken ? 0xffb030 : 0x9cc0ff); }
  // Dust hangs in it, and a chalk cross waits on the boards.
  for (const s of [-1, 1]) f.put('cross' + s, 'plank', f.at(mark, 0, 0.015), { yaw: 0.785 * s, size: 0.22 });
}

/** A gold rag and a gold lamp hang on everything that can still hurt him. Both are gone once he has seen it. */
function theMachines(f: Frame, yaw: number) {
  const gone = !f.is('queue', 'wardrobe', 'call', 'play', 'storm', 'wood', 'battle', 'swords', 'herald'), spent = (by: string) => gone || f.has('herald/by/' + by), pulse = 1 + 0.22 * Math.sin(f.t * 3.1);
  // Coming close to the rope brings the Herald into the light. Until
  // then the handle is inactive. Keep its lamp steady and only make it
  // flare once the mechanism is ready to pull.
  const hand = f.is('herald') ? f.s.objective?.target : null;
  const calling = (id: string) => {
    if (!hand) return false;
    const p = f.at(id);
    return Math.hypot(p[0] - hand[0], p[2] - hand[2]) < 0.25;
  };
  const since = f.age('rig/swung'), going = since >= 0 && since < SWING.seconds, back = since >= SWING.seconds ? clamp((since - SWING.seconds) / 2.6) : 1;
  const u = going ? swingAt(since) : since >= 0 ? SWING.reach - 2 * SWING.reach * back : -SWING.reach, up = going || since < 0 ? swingHeight(u) : 3.35 + 1.6 * Math.sin(Math.PI * back);
  const bridge = stagePoint(u, SWING.lane, up);
  f.put('hangingBridge', 'setBridge', bridge, { yaw, roll: -0.075 * u });
  for (const s of [-1, 1]) f.put('bridgeRope' + s, 'rope', stagePoint(u * 0.75 + s * 1.05, SWING.lane, up + 2.6), { size: 2.4, roll: 0.06 * u });
  if (going) f.light('bridgeRush', f.at(bridge, 0, 1.6), 520, 4, 0xffd9a0);
  for (const [id, by] of [['rig/swing', 'swing'], ['rig/deck', 'deck'], ['rig/weight', 'weight']] as const) {
    // Each stands with its front to the middle of the stage, where whoever needs it comes from.
    const at = f.at(id, 0, id === 'rig/weight' ? 1.15 : 0.35), foot = f.at(at, 0, -1.15), front = face(foot, f.at('lectern'));
    if (id === 'rig/deck') { // The first turn is his, the other six the machine makes.
      const turned = f.recent('rig/turned', 5), own = clamp((f.age('rig/turned') - 0.9) / 4.1);
      f.handled(id, 'deckWheel', { use: id, done: turned, hold: [[0, 0.205, -0.04]], round: [0, 0, 1], seconds: 0.58, pose: (k) => ({ position: f.at(foot, 0, 1, -0.24, front), yaw: front, roll: 1.9 * k + (turned ? 12 * Math.PI * own * own * (1.6 - 0.6 * own) : 0) }) }); f.put(id + '-post', 'deckGear', foot, { yaw: front }); }
    else { // He draws the pin out of its hole, and the line runs.
      f.put(id, 'pinRail', foot, { yaw: front });
      f.handled(id + '-pin', 'railPin', { use: id, done: !f.active(id) && f.has(by === 'swing' ? 'rig/swung' : 'weight/call'), ...PIN, pose: (k) => ({ position: f.at(foot, 0, 0.8 + 0.27 * k, -0.05 * k, front), yaw: front, pitch: -0.25 * k }) });
    }
    if ((f.active(id) || f.is('herald')) && !spent(by)) {
      f.put(id + '-rag', 'band', f.at(at, 0, 0.4), { yaw: 0.6 * f.t });
      const ready = f.active(id), glow = f.is('storm', 'wood', 'battle', 'swords', 'herald') && ready ? 620 : 190;
      f.light(id + '-lamp', f.at(at, 0, 0.75, 0.3), calling(id) ? (ready ? 1550 * pulse : 920) : glow * pulse, 2.8, GOLD);
    }
  }
  // The rope of the flap at the west ramp. It is only a rope: what it holds can be seen.
  f.put('bolt', 'pinRail', f.at('bolt', 0, 0), { yaw: face(f.at('bolt'), f.at('lectern')) });
  f.put('bolt-pin', 'railPin', f.at('bolt', 0, 0.8), { yaw: face(f.at('bolt'), f.at('lectern')) });
  if (f.active('bolt')) f.light('bolt-lamp', f.at('bolt', 0, 1.6, 0.3), 260 * pulse, 2.6, 0xffe2b4);
  for (const p of f.s.props ?? []) {
    if (!p.active && p.id !== 'lever') continue;
    if (p.id.startsWith('fly/')) {
      f.put('steel' + p.id, 'truss', p.position, { yaw });
      f.put(p.id, 'pin', p.position, { size: 1.61, yaw, roll: 0.1 * Math.sin(f.t * 3) });
      for (const s of [-1, 1]) f.put(p.id + s, 'rope', f.at(p.position, 0.36 * s, -1.34, 0, yaw), { yaw, roll: s * 0.18 });
      if (!spent('flats')) f.light('bar' + p.id, f.at(p.position, 0, -0.21, 0.57), 210 * pulse, 3, GOLD);
    } else if (p.id === 'lever') {
      // Its handle looks at the stage, where whoever opens the trap stands and sees him fall.
      const front = yaw + Math.PI;
      f.put('base', 'breaker', p.position, { yaw: front });
      f.handled('lever', 'lever', { use: 'lever', done: f.has('trap/open') || f.recent('trap/knocks', 1.1), hold: [[0, 0, 0.2]], round: [1, 0, 0], seconds: 0.35, pose: (k) => ({ position: f.at(p.position, 0, 0, 0.18, front), yaw: front, pitch: -0.67 + 1.3 * k }) });
      if (!spent('trap')) { f.light('leverLight', f.at(p.position, 0, 0.56, 0.54, front), calling('lever') ? (p.active ? 1550 * pulse : 920) : 210 * pulse, 3, GOLD); f.light('trapGlow', f.at('trapEast', 0, 0.12), 90 * pulse, 1.8, GOLD); }
    } else if (p.id === 'board') { f.put('sliders', 'lightDesk', f.at(p.position, 0, -0.99), { yaw }); f.light('boardLight', f.at(p.position, 0, 0.5), 130, 2.6, GOLD); }
  }
  // The house curtain hangs over the footlights on three ties. Every tie that goes lets a third of it sag.
  const cut = [0, 1, 2].filter((n) => !f.active('tie/' + n)).length, fall = f.has('curtain/fall') ? clamp(f.age('curtain/fall') / 0.9) : 0;
  // Once it is down it swings out and settles, and gives way to whoever goes past.
  const down = f.age('curtain/fall') - 0.9, by = down > 0 ? stirred(0, 3, bodies(f))[1] : 0, swings = down > 0 ? 0.05 * Math.exp(-0.9 * down) * Math.sin(3.4 * down) : 0;
  f.put('hungCurtain', 'velvetHouse', stagePoint(0, 3, (fall ? 7.4 - 3.9 * fall * fall : 8.7 - 0.45 * cut)), { yaw, pitch: 0.004 * Math.sin(f.t * 0.8) + swings + 0.1 * by, roll: fall ? 0 : cut === 1 ? 0.05 : cut === 2 ? -0.07 : 0 });
  for (const n of [0, 1, 2]) if (f.active('tie/' + n)) {
    const at = f.at('tie/' + n);
    f.put('tie' + n, 'pin', at, { size: 1.9, yaw });
    if (!spent('curtain')) { f.put('tieRag' + n, 'band', f.at(at, 0, 0.3), { yaw: 0.8 * f.t, size: 1.4 }); f.light('tieLamp' + n, f.at(at, 0, 0.2, 0.6), 230 * pulse, 3.2, GOLD); }
  }
  // His light. It settles, turns red, and lets go of a weight.
  const lit = f.s.props?.find((p) => p.id === 'spot' && p.active)?.position, called = f.s.props?.find((p) => p.id === 'weight')?.position;
  // Where the battle begins it is the brightest thing in the house: behind him is a lit door with EXIT over it.
  const stands = f.is('battle') ? f.s.objective?.target ?? undefined : undefined;
  if (stands) f.light('hunt', f.at(stands, 0, 3.2), 9000, 6, WHITE);
  else if (lit) f.light('hunt', f.at(lit, 0, 2.1), 420, 3.6, WHITE);
  // What he has written: it stands still, it turns red, and something heavy comes out of the dark. Nothing hangs there before.
  const his = f.s.props?.find((p) => p.id === 'spot')?.position, still = f.age('herald/light/still'), first = f.age('herald/writes/light');
  if (his && lit && still >= 0 && still < 1.8 && still < first) {
    f.light('hisMark', f.at(his, 0, 0.7), 320 + 420 * clamp(still), 2.8, 0xff4a2a);
    if (still > 0.45) f.put('hisWeight', 'sandbag', f.at(his, 0, 7.4 * (1 - clamp((still - 0.45) / 0.55) ** 2)), { size: 1.5, yaw: 0.4 });
  }
  if (his && f.recent('herald/weight', 1.1)) { const t = f.age('herald/weight'); f.put('hisDust', 'dust', f.at(his, 0, 0.5), { size: 1.2 + t }); f.put('hisHit', 'flash', f.at(his, 0, 0.3), { size: 0.7 * (1 - t / 1.1) }); }
  // Bread, boots and a hat, out of the dark where the seats are.
  const thrown = f.s.props?.find((p) => p.id === 'thrown')?.position, flies = f.age('house/throws');
  if (thrown && flies >= 0 && flies < 0.55) f.put('thrown', f.s.tick % 3 ? 'boot' : 'bread', f.at(mix(f.at('house', 0, 1), thrown, clamp(flies / 0.5)), 0, 1.6 * Math.sin(Math.PI * clamp(flies / 0.5))), { roll: 9 * flies });
  // The prompter's box, and whoever has just climbed out of it.
  if (f.recent('box/climbs', 1.2)) f.put('boxDust', 'dust', stagePoint(0, 3.9, 0.4), { size: 1.4 });
  if (called && f.active('weight')) {
    const t = clamp(f.age('weight/call') / 1.35), drop = clamp((t - 0.45) / 0.55), high = 7.4 * (1 - drop * drop);
    f.put('weight', 'sandbag', f.at(called, 0.12 * Math.sin(f.t * 19) * (1 - drop), high), { size: 1.25, yaw: 0.4, roll: 0.1 * Math.sin(f.t * 13) });
    f.put('weightLine', 'rope', f.at(called, 0, high + 1.1), { size: 1.7 });
    f.light('weightMark', f.at(called, 0, 0.7), 320 + 420 * t, 2.8, 0xff4a2a);
  }
  if (called && f.recent('weight/land', 1.1)) { const t = f.age('weight/land'); f.put('weightDust', 'dust', f.at(called, 0, 0.5), { size: 1.2 + t }); f.put('weightHit', 'flash', f.at(called, 0, 0.3), { size: 0.7 * (1 - t / 1.1) }); }
  if (f.recent('trap/open', 2)) f.put('sawdust', 'dust', f.at('trapEast', 0, 0.69));
}

/** A crown of card, a sash, and a tree that a sewing class cut out. `at` is the top of a head. */
function dress(f: Frame, key: string, part: string, at: Vec3, yaw: number) {
  if (part === 'king') f.put(key, 'stageCrown', f.at(at, 0, -0.07), { yaw });
  else if (part === 'sergeant') f.put(key, 'stageSash', f.at(at, 0, -0.42), { yaw });
  else f.put(key, 'treeCostume', at, { yaw, roll: 0.015 * Math.sin(f.t * 2) });
}

/** She sits in a hole in the floor with a candle and the only copy that has every page. */
function thePrompter(f: Frame, yaw: number) {
  if (f.is('bridge', 'page', 'complete')) return;
  const speaks = ['storm', 'wood', 'battle'].some((s) => [0, 1, 2].some((i) => f.recent(`cue/${s}/${i}`, 3))) || ['death/swing', 'death/cut', 'fall/sparks', 'fall/castle'].some((s) => f.recent(s, 3));
  f.actor('prompter', 'elder', stagePoint(0, PROMPT.v, PROMPT.foot), speaks ? 'wave' : 'wait', yaw + Math.PI);
  f.put('promptBox', 'prompterBox', stagePoint(0, 4.35), { yaw: 0.145 });
  f.put('promptBook', 'prompterBook', stagePoint(-0.05, 4.04, 0.112), { yaw: 0.145, pitch: 0.1 });
  const lamp = stagePoint(0.36, 4.06, 0.112);
  f.put('promptLamp', 'prompterLamp', lamp, { yaw: 0.145 });
  if (!f.s.lightsOut) { f.put('promptLampwick', 'flame', f.at(lamp, 0, 0.2), { size: 0.7 }); f.light('promptLampfire', f.at(lamp, 0, 0.24), speaks ? 420 : 170, 5); }
  if (f.is('wardrobe', 'call', 'play')) {
    // On the flat beside the ramp, clear of the sergeant coming from the workshop.
    const at = f.at('dockWest', 3.1, 0, 1.6);
    const waiting = calledToWings(f) && f.is('wardrobe');
    const wave = f.recent('stage/calls', 6) || (waiting && f.t % 5 < 1.6);
    f.actor('stagehand', 'janitor', at, wave ? 'wave' : 'wait', face(at, f.at('dockWest')), { ground: true });
  }
}

/** Three sets, three colours, and what goes over the boards in each. The ropes and the carpentry are the simulation's: sets.ts. */
const COLOUR: Record<string, [back: number, side: number]> = { storm: [0x3f78ff, 0x9ec4ff], wood: [0x4aa85a, 0xc8e07a], battle: [0xff4a26, 0xffa04a], swords: [0xff3418, 0xfff0d8] };
function theScenes(f: Frame, yaw: number) {
  if (!f.is('storm', 'wood', 'battle', 'swords')) return;
  const [back, side] = COLOUR[f.id], up = clamp(f.age('scene/' + f.id) / 2.5);
  // Lightning, twice, whenever the thunder sheet is shaken.
  const bang = f.is('storm') ? f.age('event/wave') : -1, bolt = bang >= 0 && (bang < 0.09 || (bang > 0.17 && bang < 0.3)) ? 5 : 1;
  f.light('backdrop', stagePoint(0, -3.2, 3.6), 1500 * up * bolt, 9, back);
  for (const s of [-1, 1]) f.light('tint' + s, stagePoint(5.4 * s, 0.4, 3.2), 620 * up, 6, side);
  const wave = f.age('event/wave'), beam = f.age('event/beam'), charge = f.age('event/charge'), arrows = f.age('event/arrows');
  if (wave >= 0 && wave < LASTS.wave) {
    // Painted boards with foam behind them, as they have done it since there were theatres.
    const u = waveAt(wave), swell = 0.12 * Math.sin(f.t * 7);
    for (let i = 0; i < 4; i++) { const v = -3.4 + 2.2 * i; f.put('wave' + i, 'waves', stagePoint(u - 0.15 * i, v, 0.025), { yaw: 0.145 + Math.PI, roll: 0.3 * swell * (i % 2 ? 1 : -1) }); f.put('foam' + i, 'spume', stagePoint(u + 0.3, v, 0.05), { size: 1.35 }); }
    f.light('waveLight', stagePoint(u, 0.5, 1.4), 900, 5, 0x8fd0ff);
  }
  if (f.is('storm')) for (let i = 0; i < 8; i++) f.put('waveRail' + i, 'waveRail', stagePoint(i % 2 ? 3.5 : -3.5, -3.4 + 2.2 * (i >> 1)), { yaw: 0.145 + Math.PI });
  if (beam >= 0 && beam < LASTS.beam) { const [u, v] = beamAt(beam); f.lamp('search', stagePoint(u, v, 2.7)); f.light('searchPool', stagePoint(u, v, 1.6), 1900, 4, 0xfff2c0); }
  if (charge >= 0 && charge < LASTS.charge) {
    const v = chargeAt(charge);
    for (let i = 0; i < 6; i++) { const at = stagePoint(-3 + 1.2 * i, v + 0.1 * (i % 2), 1.05 + 0.08 * Math.abs(Math.sin(f.t * 11 + i))); f.put('front' + i, 'shield', at, { yaw, size: 1.2 }); f.put('lance' + i, 'pole', f.at(at, 0, -0.3), { yaw, pitch: -1.2 }); }
    f.put('banner', 'warBanner', stagePoint(0, v - 0.5, 0.2), { yaw });
    f.put('rush', 'dust', stagePoint(0, v - 0.7, 0.3), { size: 2 });
  }
  if (arrows >= 0 && arrows < 4) for (let i = 0; i < 12; i++) {
    const t = clamp((arrows - 0.05 * (i % 5)) / 0.95), u = -6 + i * 1.05, end = stagePoint(u + 0.4, 4.6 + 0.3 * (i % 3), -0.02), from = stagePoint(u, -5.2, 3 + 0.3 * (i % 4));
    f.put('arrow' + i, 'arrow', f.at(mix(from, end, t), 0, 0.9 * Math.sin(Math.PI * t)), { yaw, pitch: 1.35 + 0.8 * t });
  }
  if (f.recent('herald/pratfall', 1.5)) f.put('pratfall', 'dust', stagePoint(0, 0, 0.4), { size: 1.6 });
}

/** How they died. Everything goes dark but the king, the blade, and the place where it comes through. Then all of it is light. */
function theDeath(f: Frame) {
  if (!f.is('death') || !f.has('death/king')) return;
  const up = clamp(f.age('death/king') / 2.4), still = f.has('death/still') && !f.has('death/rise'), risen = f.age('death/rise'), glow = risen >= 0 ? clamp(risen / 0.4) : 0;
  // From below, so that his shadow stands twice as high on the back wall.
  f.light('kingLow', stagePoint(0, -1.7, 0.4), still ? 90 : 1500 * up, 7, 0xffb060);
  for (const s of [-1, 1]) f.light('kingSide' + s, stagePoint(3.2 * s, -2, 3.4), still ? 0 : 420 * up, 5, 0xa04cff);
  // The blade has a light of its own, white, and brighter while it is on its way.
  const t = f.age('death/swing'), cut = f.age('death/cut'), last = cut >= 0 ? cut : t, going = last > 1.9 && last < 4;
  if (risen < 0 && !still) f.light('blade', stagePoint(0, 0.3, 2.4), going ? 1700 : 520 * up, going ? 6 : 4.5, WHITE);
  if (f.recent('death/down', 0.5)) f.light('gone', stagePoint(0, 0.3, 1.2), 2600 * (1 - f.age('death/down') / 0.5), 7, 0xff2a1a);
  if (glow) {
    for (const u of [-4, 0, 4]) f.light('all' + u, stagePoint(u, 1, 4.4), 1500 * glow, 8, 0xfff0d0);
    f.light('houseLights', f.at('house', 0, 3.2), 1300 * glow * clamp(1.6 - risen / 8), 11, 0xffbf86);
    // Hats. Nobody in the fourteenth century has ever thrown one so high.
    if (risen < 3.2) for (let i = 0; i < 9; i++) { const at = clamp((risen - 0.12 * (i % 4)) / 2.2), up = Math.sin(Math.PI * at); if (at > 0 && at < 1) f.put('hat' + i, i % 3 ? 'band' : 'boot', f.at('house', -5 + 1.25 * i, 0.6 + (3.2 + 0.4 * (i % 3)) * up, 1.5 * (i % 3) - 1), { yaw: 5 * at + i, roll: 7 * at, size: 1.5 }); }
  }
}
/** It takes the theatre one thing at a time. Each of them burns where it has fallen, and is what one sees the next one by. */
const PYRES: [cue: string, after: number, u: number, v: number, up: number, size: number][] = [['fall/sparks', 1.6, 3.6, -3.3, 0.2, 1.5], ['fall/mast', 3.3, -2.6, -3.7, 0.4, 1.7], ['fall/trees', 1.4, -6.2, -1.8, 1.9, 1.5], ['fall/trees', 2.5, 6.2, -1.8, 1.9, 1.5], ['fall/castle', 1.4, GATE.u, GATE.foot - 0.4, 0.1, 1.6], ['fall/grid', 2.8, 0, -4.1, 0.4, 2.4]];
function theFall(f: Frame) {
  if (!f.is('fall')) return;
  const t = f.age('fall/sparks'), lick = (n: number) => 0.85 + 0.2 * Math.sin(f.t * 8.3 + n * 1.9) + 0.1 * Math.sin(f.t * 19 + n * 4.1);
  if (t < 0) return;
  // Along the battens first, over everybody's head, from right to left.
  for (let i = 0; i < 2; i++) f.put('batten' + i, 'blaze', stagePoint(5 - 8 * clamp((t - i) / 14), -1.3 - 2.3 * i, 7.5), { size: 0.7 + 0.5 * clamp(t / 10) });
  f.light('loft', stagePoint(1, -2, 6.4), 2200 * clamp(t / 6) * lick(1), 12, FIRE);
  for (const [n, [cue, after, u, v, up, size]] of PYRES.entries()) {
    const burns = clamp((f.age(cue) - after) / 1.5);
    if (burns <= 0) continue;
    f.put('pyre' + n, 'blaze', stagePoint(u, v, up), { size: size * burns });
    if (n !== 3) f.light('pyreLight' + n, stagePoint(u, v + 0.8, up + 1.2), 1300 * burns * lick(n), 7.5, FIRE);
  }
  const falls = f.age('fall/castle') - GATE.falls;
  if (falls > -0.05 && falls < 1.4) for (const u of [-1.8, 1.8]) f.put('fallen' + u, 'dust', stagePoint(GATE.u + u, GATE.foot + 3, 0.4), { size: 1.6 + 1.4 * clamp(falls) });
}

/** What goes on in the house whether anybody comes or not. The men are the simulation's; these are the things in their hands. */
function theLife(f: Frame) {
  const L = 'life/', { mirror, trestle, chair, sheet, net, shoes, knife, seat } = HANDS, gone = (id: string) => f.has(L + id + '/off'), man = (id: string, n: number) => scenes.find((s) => s.id === id)!.first[n];
  // The page she turns is the one after the one they are at.
  if (!f.has(L + 'prompter/dark')) { const t = f.age(L + 'prompter/page'); if (t >= 0 && t < 0.8) f.put('turning', 'prompterPage', stagePoint(-0.05, 4.04, 0.135), { yaw: 0.145, pitch: 0.1, roll: Math.PI * clamp(t / 0.8) }); }
  if (f.has(L + 'prompter/shows')) f.put('ahead', 'paper', stagePoint(-0.7, 4.45, 0.03), { yaw: 0.5, size: 0.9 });
  // A broom for a staff, a curtain for a robe.
  f.lamp('mirrorLamp', f.at(mirror, 0, 0.8), true, 210);
  f.put('stick', 'broom', f.at(man('understudy', 0), 0.35, gone('understudy') ? 0.05 : 1), gone('understudy') ? { roll: 1.5 } : { yaw: 1.2, roll: f.recent(L + 'understudy/speech', 7) || f.recent(L + 'understudy/again', 7) ? 0.35 * Math.sin(f.t * 5) : 0.08 });
  // A king on two trestles, and which way his mouth goes.
  const turned = f.has(L + 'smile/turned'), up = turned || f.age(L + 'smile/up') >= 0 && (f.age(L + 'smile/down') < 0 || f.age(L + 'smile/up') < f.age(L + 'smile/down'));
  if (!f.has('death/king')) { for (const [key, model] of [['kingFace', 'paperKing'], ['kingJaw', 'paperKingJaw']] as const) f.put(key, model, f.at(trestle, 0, 0, -0.1), { yaw: Math.PI }); f.put('kingMouth', 'paperKingLips', f.at(trestle, 0, MOUTH, -0.045), { yaw: Math.PI, roll: up ? 0 : Math.PI }); }
  const spilt = f.has(L + 'smile/spilt');
  f.put('paintPot', 'bucket', f.at(trestle, -1.9, spilt ? 0.15 : 0, 1.7), { roll: spilt ? 1.5 : 0 });
  if (spilt) f.light('redPaint', f.at(trestle, -1.6, 0.25, 1.6), 90, 1.4, 0xff2010);
  f.light('trestleLamp', f.at(trestle, 0, 2.3), 330, 3.6, GOLD);
  // He comes down with the face he was given.
  if (f.has('death/king')) {
    const { u, up: high, roll } = kingHangs(f.age('death/king'), f.age('death/rise')), at = (d: number, v: number): Vec3 => stagePoint(u - d * Math.sin(-roll), v, high + d * Math.cos(roll)), big = { yaw: 0.145 + Math.PI, far: 120 };
    const speaks = f.recent('death/king', 6) || f.recent('death/swing', 3) || f.recent('death/cut', 3) ? 0.2 * Math.abs(Math.sin(f.t * 5) * Math.sin(f.t * 1.7)) : 0;
    f.put('bigKing', 'paperKing', at(0, -2.87), { ...big, roll }); f.put('bigJaw', 'paperKingJaw', at(-speaks, -2.87), { ...big, roll }); f.put('bigMouth', 'paperKingLips', at(MOUTH, -2.815), { ...big, roll: roll + (turned ? 0 : Math.PI) });
  }
  // What it costs to get in: boots, a bell, bread, somebody's good hat.
  {
    f.lamp('ticketLamp', f.at(TABLE, 0.3, 0.8, -0.2), true, 260);
    for (const [n, thing] of (['boot', 'boot', 'bread', 'flask', 'boot', 'shawl'] as const).entries()) f.put('paid' + n, thing, f.at(TABLE, 0.55 - 0.2 * (n % 3), thing === 'bread' ? 0.065 : 0.02, -0.5 - 0.35 * (n >> 1)), { yaw: n });
    if (f.recent(L + 'ticket/bell', 23)) f.put('refused', 'handbell', f.at(TABLE, -0.2, 0.8, 0.1), { yaw: 0.4 });
  }
  // A woman with pins between her lips, and a levy who has been told not to breathe.
  if (!f.is('fall', 'bridge', 'page', 'complete')) f.actor('seamstress', 'neighbour', f.at(chair, 0.85, 0, 0.1), f.recent(L + 'needle/ouch', 2) ? 'wave' : 'work', 1.4, { ground: true });
  f.lamp('sewingLamp', f.at(sewing, 0, 0.8), true, 260);
  // Row one, on the aisle.
  if (!f.has('house/leaves') && !f.is('bridge', 'page', 'complete')) {
    f.actor('regular', 'elder', seat, f.recent('house/roars', 3) || f.recent(L + 'regular/hat', 3) ? 'wave' : 'sit', 0.145);
    if (f.recent(L + 'regular/soup', 14)) f.put('soupCup', 'cup', f.at(seat, 0.2, 0.75, -0.3));
    const hat = f.age(L + 'regular/hat'); if (hat >= 0 && hat < 1.3) f.put('goodHat', 'goodHat', f.at(mix(seat, stagePoint(4, 4), hat / 1.3), 0, 1.3 + 1.5 * Math.sin(Math.PI * hat / 1.3)), { roll: 8 * hat });
  }
  // Four pairs, side by side, the way one leaves them at somebody's door. Four cups, and one of them still steams.
  if (!f.has(L + 'shoes/taken')) for (let i = 0; i < 8; i++) f.put('shoe' + i, 'boot', f.at(shoes, -0.6 + 0.36 * (i >> 1) + 0.13 * (i % 2), 0.01), { yaw: 0.05 * (i % 3), size: 0.85 });
  for (let i = 0; i < 4; i++) f.put('cup' + i, 'cup', f.at(shoes, -0.55 + 0.36 * i, 0.01, 0.4));
  f.lamp('shoeLamp', f.at(shoes, 0.68, 0.01, 0.2), true, 130);
  // A rope cut halfway, and the knife still in it.
  const cut = f.has(L + 'knife/through');
  f.put('sawnRope', 'rope', f.at(knife, 0, cut ? 2.6 : 1.4), { size: cut ? 0.7 : 1.3, roll: cut ? 0 : 0.03 * Math.sin(f.t * 2) });
  f.put('breadKnife', 'knife', f.at(knife, 0.05, cut ? 0.03 : 1.15), { yaw: 0.7, size: 1.4 }); f.light('knifeLight', f.at(knife, 0, 1.7), 120, 2, GOLD);
  // A sheet of iron as tall as a man.
  const roll = Math.min(...['thunder/tries', 'thunder/rolls'].map((s) => f.age(L + s)).filter((t) => t >= 0), 9);
  f.put('thunderSheet', 'thunderSheet', f.at(sheet, 0, 0.45), { yaw: 0.9, pitch: roll < 2.4 ? 0.05 * Math.sin(f.t * 60) * (1 - roll / 2.4) : 0 }); f.light('sheetLight', f.at(sheet, 0, 2.4), 260, 3.2, GOLD);
  // Paper snow. It has been up there since the winter show, and comes down whenever it likes.
  const all = f.age(L + 'snow/falls'), some = f.age(L + 'snow/flakes'), much = all >= 0 && all < 26;
  if (!f.has(L + 'snow/falls')) f.put('snowNet', 'mesh', f.at(net, 0, 1.9), { pitch: 1.57 });
  if (much || (some >= 0 && some < 9)) for (let i = 0; i < (much ? 34 : 5); i++) {
    const t = (much ? all : some) * 0.55 + i * 0.37, fallen = (t % 4.4) / 4.4, u = much ? -6 + ((i * 3.7) % 12) : 6.6 + 0.3 * (i % 3), v = much ? -3.5 + ((i * 2.3) % 7.5) : -1 + 0.5 * i;
    f.put('flake' + i, 'paper', stagePoint(u + 0.35 * Math.sin(t * 2 + i), v, 6.6 * (1 - fallen) + 0.05), { yaw: t * 2 + i, roll: 1.2 * Math.sin(t * 3 + i), size: 0.16 });
  }
  if (much) f.light('snowLight', stagePoint(0, 0.5, 5.2), 900 * clamp((26 - all) / 6), 9, 0xdce8ff);
}

// Putting on one costume casts the whole crew. The stagehand is
// hidden behind the west ramp until the last bend from the rail.
function calledToWings(f: Frame) {
  return (f.is('call') || (f.is('wardrobe') && f.has('part/coats'))) && !f.has('play/stops');
}

/** Everything that says where to go before anybody has said a word. */
function theIsland(f: Frame) {
  const flicker = (n: number) => 1 + 0.13 * Math.sin(f.t * 9 + n * 2.3) + 0.08 * Math.sin(f.t * 23 + n);
  // Torches on both rails of the west bridge, all the way to the door.
  const from: Vec3 = [89.5, -34.66, 268.6], to = f.at('forecourt'), turn = face(from, to);
  for (let i = 0; i < 12; i++) {
    const p = f.at(mix(from, to, ((i >> 1) + 0.2) / 5.6), i % 2 ? 1.75 : -1.75, 0, 0, turn);
    f.put('stake' + i, 'post', p, { ground: true });
    f.lamp('torch' + i, f.at(p, 0, 1.36), true, i % 4 === 1 || i % 4 === 2 ? 250 * flicker(i) : 0);
  }
  f.put('bill', 'playbill', BILL, { yaw: turn + 0.05 * Math.sin(f.t * 1.7), size: 1.25 });
  f.light('billLight', f.at(BILL, -0.7, 0.5, -0.5), 24 * flicker(4), 2.6, GOLD);
  // One warm door on every side.
  const home = f.is('bridge', 'page', 'complete');
  // During the show the north and south doors drew people off the
  // stage. Keep the house low until the prompter sends them outside.
  const show = f.is('storm', 'wood', 'battle', 'swords', 'death', 'herald', 'fall');
  const swimming = f.s.players.some(p => p.swimming);
  for (const [n, door] of (['westDoor', 'northDoor', 'eastDoor', 'southDoor'] as const).entries()) {
    const light = home ? (door === 'southDoor' ? 3200 : 260) : show && !swimming ? 220 : 1300;
    f.light(door + 'Lamp', f.at(door, 0, 2.5), light * flicker(n + 7), 7.5, FOOT);
  }
  // On the way home there are lanterns on the causeway, one after the other, all the way to the bus.
  if (f.is('bridge')) {
    const path = f.s.objective?.target;
    if (path) f.light('escapeTurn', f.at(path, 0, 1.9), 1250, 7, FOOT);
  }
  if (home) for (const [n, [x, y, z]] of ([[153.4, -35.3, 293], [154.3, -35.4, 299.5], [155.5, -35.5, 306], [156.3, -35.6, 312.5], [156.6, -35.8, 319]] as Vec3[]).entries()) f.lamp('homeward' + n, [x, y, z], true, 420 * flicker(n + 31));
  // Carry the warm light through the west door into the aisle. On the
  // bridge the rescue lamps at the broken rail used to lead down to the pond.
  if (f.is('queue', 'wardrobe')) f.light('westAisle', [129, -33.65, 262.8], 1550, 8, FOOT);
  const landing = (show || f.is('queue')) && !swimming ? 125 : 300;
  // A lantern on the edge wherever the rail is broken out, for whoever is in the water.
  for (const [n, [x, z]] of [[136.1, 233.2], [126.3, 242.1], [122.9, 270.6], [127.2, 279.3], [132.4, 284.6], [138, 287.4], [146.5, 289.3], [158.9, 285.4], [161, 235.9], [149, 230.6]].entries()) f.lamp('landing' + n, [x, -35.29, z], true, landing * flicker(n + 11));
  // The rail with your own coats, and a table with four painted faces.
  // After the call, leave enough light to change parts. Spill the
  // stage light around the corner instead of back onto the empty hooks.
  const called = calledToWings(f);
  if (f.is('wardrobe') && !called) {
    f.light('wardrobeDoor', [133.3, -33.65, 266.6], 990, 6, GOLD);
    f.light('coatRail', f.at('dressingA', 0, 1.65), 1150, 5, GOLD);
  }
  if (called) {
    // The crown and the tree are in separate rooms. Fade their door
    // lights behind the last person who leaves each room.
    for (const [room, x, z] of [['rackKing', 138.5, 275.5], ['rackTree', 144.5, 249.5]] as const) {
      const at = f.at(room);
      const near = f.s.players.reduce((d, p) => Math.min(d, Math.hypot(at[0] - p.position[0], at[2] - p.position[2])), 10);
      f.light(room + 'Exit', [x, -33.75, z], 420 * clamp((10 - near) / 4), 4.5, GOLD);
    }
    // The brick partition runs across the view from the rail. Turn at its open end.
    f.light('railExit', [138.5, -33.75, 270.4], 780, 5, GOLD);
    f.light('westPassage', [137.25, -33.75, 259.5], 650, 7, GOLD);
    f.light('westRamp', [138.5, -33.75, 251.5], 780, 6, GOLD);
    f.light('westLine', f.at('dockWest', 0, 1.8), 920, 5, FOOT);
  }
  for (const { part, at } of RACKS) {
    if (part === 'coats') f.put('rail', 'coats', f.at(at, 0, 0, 0.9), { yaw: 0 });
    else if (f.active('coat/' + part)) dress(f, 'rack/' + part, part, f.at(at, 0, 1.75), 0.6);
    if (part !== 'coats') f.put('hook/' + part, 'costumeStand', at, { yaw: 0.6 });
    if (!home && f.active('coat/' + part)) f.light('coatLight/' + part, f.at(at, 0, 2.2), called ? 110 : 420, 4.2, GOLD);
  }
  f.put('vanity', 'table', f.at('dressingB', -1.2, 0, -1.2), { yaw: 0.145 });
  for (let i = 0; i < 4; i++) f.put('mask' + i, 'mask', f.at('dressingB', -1.62 + i * 0.28, 0.83, -1.15), { yaw: i * 0.3 });
  if (!home) f.light('vanityLight', f.at('dressingB', -1.2, 1.7, -1), called ? 110 : 420, 4.4, GOLD);
}

function theBus(f: Frame) {
  const bus = carriage(f);
  if (!bus) return;
  const called = f.is('bridge', 'page', 'complete') || f.has('bus/horn'), blink = Math.sin(f.t * 6.6) > 0;
  for (const s of [-1, 1]) {
    f.light('head' + s, bus.at(s * 0.94, 0.91, -5.8), called ? 950 : 0, 15, 0xffe5c2);
    f.light('hazard' + s, bus.at(s * 1.1, 1, 5.3), f.is('page', 'complete') ? 150 : called && blink ? 700 : 0, 7, f.is('page', 'complete') ? 0xff3322 : 0xff9a20);
  }
  f.light('busStrip', bus.at(0, 2.45, -2.2), f.is('page', 'complete') ? 85 : called ? 480 : 120, 5, 0xffe2b4);
  // Until the picture is black: the mission is over a moment before that.
  if (f.is('page', 'complete')) {
    // If the reader missed the bus, the prompter turns the page in silence in the empty seat.
    const reading = f.has(boardingCue(1, bus.spare));
    f.actor('prompterRides', 'elder', reading ? bus.at(-0.93, 0.63, -3.08) : bus.at(...SEATS[1]), 'sit', bus.yaw);
    // She has the script on her knees, and turns the last leaf.
    const turned = f.is('page') ? clamp((f.elapsed - 6.2) / 0.9) : 1, page = reading ? bus.at(0.93, 1.27, -2.72) : bus.at(0.93, 1.64, -2.62);
    const pitch = reading ? -0.62 : -0.3;
    f.put(reading ? 'page' : 'prompterScript', 'lastPage', page, { yaw: bus.yaw + Math.PI, pitch, size: 0.72 });
    if (turned < 1) f.put('leaf', 'paper', f.at(page, 0, 0.02), { yaw: bus.yaw + Math.PI, pitch, roll: 2.7 * turned });
    f.light('pageLight', bus.at(0.5, 2.0, -2.8), 60, 1.8, GOLD);
    const reader = f.notes.find((n) => n.key === (reading ? 'person:cast1' : 'prompterRides'));
    if (reader) { reader.leftHand = f.at(page, -0.14, -0.03, 0.06, bus.yaw); reader.rightHand = f.at(page, 0.14, -0.03, 0.06, bus.yaw); }
  }
}

/** The torches fell when he was hit the second time. By the time you are on the bridge the whole house is burning. */
function theFire(f: Frame) {
  if (f.is('fall') || (!f.has('house/torches') && !f.is('bridge', 'page', 'complete'))) return;
  const grown = f.is('page', 'complete') ? 1 : f.is('bridge') ? 0.5 + 0.5 * clamp(f.elapsed / 45) : 0.3 * clamp(f.age('house/torches') / 20), lick = (n: number) => 0.85 + 0.2 * Math.sin(f.t * 8.3 + n * 1.9) + 0.1 * Math.sin(f.t * 19 + n * 4.1);
  // Along both edges of the stage, never in the middle of it: this is where somebody still has to fight.
  // Eight fires in all is what the low tier can carry.
  for (let i = 0; i < (f.is('bridge', 'page', 'complete') ? 3 : 6); i++) f.put('burn' + i, 'blaze', stagePoint((i % 2 ? 1 : -1) * (5.3 + 0.2 * i), -3.6 + 1.3 * i, 0.05), { size: 0.35 + 1.5 * grown });
  for (const s of [-1, 1]) f.light('burning' + s, stagePoint(5.2 * s, 0, 1.8), 1500 * grown * lick(s + 2), 9, FIRE);
  if (!f.is('bridge', 'page', 'complete')) return;
  // Seen from the water: out through the roof, and in the doors.
  for (const [n, at] of ([[134.5, -26.2, 256], [141, -25.2, 268], [149, -22.2, 262], [157, -25.6, 266], [127.4, -29.4, 262]] as Vec3[]).entries()) f.put('roof' + n, 'blaze', at, { size: (1.2 + 0.5 * (n % 3)) * 2 * grown });
  for (const s of [-1, 1]) f.light('roofFire' + s, [147 + 11 * s, -21.4, 266], 9000 * grown * lick(s + 5), 40, FIRE);
}

/** The others he has caught for his play, in the passage before the line. Drawing only: they stand along the wall, tools/characters/people. */
function theOthers(f: Frame) {
  if (!f.is('queue', 'wardrobe', 'call', 'play') || !f.s.players.some((p) => Math.hypot(p.position[0] - 137, p.position[2] - 254) < 30)) return;
  // One has been out there already and cannot stop shaking. Somebody holds them, and says nothing, because there is nothing to say.
  const wall = -Math.PI / 2, ended = f.has('play/stops');
  f.actor('others/shakes', 'student', [136.68, -35.29, 255.6], ended ? 'cower' : 'shake', wall + 0.15);
  f.actor('others/holds', 'cook', [136.66, -35.29, 256.02], ended ? 'cower' : 'comfort', wall);
  // And one still learns the lines, turned to the shelves, because there it is quiet.
  f.actor('others/learns', 'coach', [137.9, -35.29, 248.9], ended ? 'cower' : 'lines', wall - 0.5);
  f.lamp('othersLamp', [136.55, -35.29, 254.7], true, 210);
  f.lamp('learnsLamp', [137.5, -35.29, 248.2], true, 170);
}

export const performance: Score = (f) => {
  const yaw = face(f.at('lectern'), f.at('house'));
  theIsland(f);
  // The staff leave. The tables are still there for somebody who goes back.
  for (const { id, at, yaw } of tables) f.put(id, 'table', at, { yaw });
  if (!f.is('bridge', 'page', 'complete')) theLife(f);
  theBus(f);
  theFour(f);
  thePair(f);
  theFire(f);
  if (f.is('page', 'complete')) return;
  theStage(f, yaw);
  theScenes(f, yaw);
  theDeath(f);
  theFall(f);
  thePrompter(f, yaw);
  theOthers(f);
  theLight(f);
  theMachines(f, yaw);
};
