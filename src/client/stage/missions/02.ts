import type { Vec3 } from '../../../shared/types.ts';
import { areas, barrier, convoyWay, deck, HOOK, jam, jamYaw, NORTH, RING, wreckAt, wrecks } from '../../../../content/missions/02-toll-road/places.ts';
import { placeOf, things, yawOf } from '../../../../content/missions/02-toll-road/camp.ts';
import { stacks } from '../../../../content/missions/02-toll-road/load.ts';
import { LIP, onSpan, PIER_AT, rampAt, SPAN, TOP, WRECK, Z } from '../../../../content/missions/02-toll-road/flyover.ts';
import { clamp, face, mix, type Frame, type Score } from '../score.ts';

// Ten past five in heavy rain: slate blue, and it gets dark while they are at it. Everything warm in the picture is a headlight, a fire or a
// lantern somebody has carried here, and every one of them is a decision. Nobody has mains, except the motel.
const FIRE = 0xff8a36, HEAD = 0xffe9c8, TAIL = 0xff2a18, CANDLE = 0xffa24a, AMBER = 0xff9a20;
const ROLES = ['neighbour', 'student', 'owner', 'roommate', 'neighbour', 'mechanic', 'student', 'roommate'];
const near = (f: Frame, at: Vec3, far: number) => f.s.players.some((p) => Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) < far);
const flicker = (f: Frame, k: number) => 1 + 0.16 * Math.sin(f.t * 9.1 + k * 2.4) + 0.09 * Math.sin(f.t * 23 + k);
function fire(f: Frame, key: string, at: Vec3, cd = 1500, radius = 12) {
  // The flames are the simulation's. This is the drum around them and the light they throw.
  f.put(key + 'can', 'tollBrazier', at, { yaw: at[0], ground: true });
  f.light(key, f.at(at, 0, 1.3), cd * flicker(f, at[0]), radius, FIRE);
}
/** An iron lantern standing or hanging somewhere. Small on purpose: it lights a hand and a face, not a road. */
function lantern(f: Frame, key: string, at: Vec3, cd = 210, radius = 5.5) {
  f.put(key, 'tollLantern', at);
  f.light(key + 'candle', f.at(at, 0, 0.18), cd * flicker(f, at[2]), radius, CANDLE);
}
/** Four lenses that blink together, as long as the battery lasts. `slow`: this one is nearly empty. */
function hazards(f: Frame, key: string, at: (x: number, y: number, z: number) => Vec3, yaw: number, k: number, slow = false) {
  const beat = Math.sin(f.t * (slow ? 4.1 : 6.3) + k * 1.7);
  if (beat < 0 || (slow && Math.sin(f.t * 0.9 + k) < -0.3)) return;
  for (const [n, [x, z]] of ([[-0.72, -2.18], [0.72, -2.18], [-0.72, 2.2], [0.72, 2.2]] as const).entries()) f.put(key + 'lens' + n, 'tollBlinker', at(x, 0.72, z), { yaw });
  for (const z of [-2.5, 2.5]) f.light(key + z, at(0, 0.75, z), slow ? 260 : 520, 7.5, AMBER);
}
/** Turns a vehicle's place into a function of metres: right, up, forward is minus. It may stand on its nose. */
const frame = (v: { position: Vec3; rotation: readonly number[] }) => ({
  at: (x: number, y: number, z: number): Vec3 => {
    const [a, b, c, w] = v.rotation, tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x);
    return [v.position[0] + x + w * tx + b * tz - c * ty, v.position[1] + y + w * ty + c * tx - a * tz, v.position[2] + z + w * tz + a * ty - b * tx];
  },
});
/** The three leaves of the gate: middle, and which model. Their panels stand in places.ts. */
const LEAF = [[-414.6, 'tollLeaf'], [-409.8, 'tollLeaf'], [-406.1, 'tollWicket']] as const;

export const tollRoad: Score = (f) => {
  // Their winch is of no use once the gate lies in the road, and that is in every snapshot: whoever joins later sees it down as well.
  const late = f.is('motel', 'complete'), down = f.has('gate/falls') || !f.active('windlass'), fell = f.has('gate/falls') ? f.age('gate/falls') : 99;
  const outside = f.has('people/out') || !f.active('bar'), broken = f.has('deck/trestle') || late;

  // ---- Cars. Lights first: they are half of the picture.
  for (const [k, v] of f.s.vehicles.entries()) {
    // On the hanging span the engine is dead and the lamps are not. They shine on what is under it.
    const hangs = f.has('deck/trestle') && !f.has('deck/boom') && onSpan(v.position);
    if (v.health <= 0 && !hangs) continue;
    const { at } = frame(v), used = hangs || v.occupants.length > 0 || k === 0 || (k <= 2 && (f.has('convoy/go') || f.is('out', 'motel')));
    if (hangs && Math.sin(f.t * 31) + Math.sin(f.t * 7.3) > 1.55) continue;
    if (!used) {
      // Left in a hurry: hazards, and one of them is dying.
      if (k > 2) { const nose = at(0, 0, -1); hazards(f, 'hazard' + k, at, Math.atan2(v.position[0] - nose[0], v.position[2] - nose[2]), k, k % 2 === 1); }
      continue;
    }
    f.light('beam' + k, at(0, 0.95, -7.5), 3600, 24, HEAD);
    f.light('beamNear' + k, at(0, 0.9, -3.2), 700, 7, HEAD);
    f.light('tail' + k, at(0, 0.85, 3), v.driveSpeed !== undefined && Math.abs(v.driveSpeed) < 1 ? 340 : 120, 6, TAIL);
  }

  // ---- What it carries: in three heaps by the scale, or one of them on a truck and the others left behind.
  for (const [id, model, up, back] of [['doors', 'tollDoors', 0.42, -2.72], ['chest', 'tollChest', 0.78, 1.5], ['gas', 'tollGas', 0, 0]] as const) {
    const lies = f.s.props?.find((p) => p.id === 'load/' + id)?.position;
    if (!f.has('load/' + id)) {
      if (near(f, stacks[id], 90)) f.put('heap' + id, model, stacks[id], { yaw: 0.5, ground: true });
      if (f.active('load/' + id)) lantern(f, 'heapLight' + id, f.at(stacks[id], -0.75, 0, 0.35), 420, 4);
      continue;
    }
    // The bottles in the bed are drawn by whoever draws bottles.
    const v = lies && id !== 'gas' ? f.s.vehicles.find((q) => Math.hypot(q.position[0] - lies[0], q.position[1] - lies[1], q.position[2] - lies[2]) < 3) : undefined;
    if (!v || v.health <= 0) continue;
    const { at } = frame(v), nose = at(0, 0, -1), yaw = Math.atan2(v.position[0] - nose[0], v.position[2] - nose[2]);
    f.put('load' + id, id === 'doors' ? 'tollRam' : model, at(0, up, back), { yaw, pitch: Math.asin(clamp((nose[1] - v.position[1] + 1) / 2) * 2 - 1) });
  }
  // An engine that has had enough: steam from under the hood until somebody has poured something in, and a little after that.
  if (f.has('truck/steam') && f.age('truck/cool') < 4) {
    const hood = f.s.props?.find((p) => p.id === 'hood')?.position, k = f.has('truck/cool') ? 1 - f.age('truck/cool') / 4 : 1;
    if (hood) for (let i = 0; i < 3; i++) f.put('steam' + i, 'steam', [hood[0] + (i - 1) * 0.35, hood[1] + 0.35 + i * 0.3, hood[2] + 0.1 * Math.sin(f.t + i)], { size: (1.3 + i * 0.5) * k + 0.05 });
  }

  // ---- The queue on the interstate. Hazards, two that burn, one on its side, and flares somebody put out in time.
  if (f.is('line')) {
    for (const [k, at] of wreckAt.entries()) {
      const yaw = NORTH + wrecks[k][2], burns = k === 1 || k === 5;
      f.put('queue' + k, burns ? 'tollWreck' : k === 6 ? 'tollCarSide' : 'sedan', at, { yaw });
      if (burns) f.light('burning' + k, f.at(at, 0, 2, 0), 5200 * flicker(f, k), 24, FIRE);
      else if (k % 3 === 0 && k !== 6) hazards(f, 'queueHazard' + k, (x, y, z) => f.at(at, x, y, z, yaw), yaw, k, k === 3);
    }
    for (const [k, [side, along]] of ([[5.2, 165], [6.3, 171], [7.2, 177.5]] as const).entries()) {
      const at = deck(side, along, -25.6 - (along - 40) * 0.0098), spit = 0.75 + 0.25 * Math.sin(f.t * 37 + k * 5) * Math.sin(f.t * 23 + k);
      f.put('flare' + k, 'tollFlare', at, { yaw: NORTH + 1.2 + k, ground: true });
      f.light('flareLight' + k, f.at(at, 0, 0.35), 900 * spit, 11, 0xff3524);
      f.put('flareSmoke' + k, 'steam', f.at(at, 0.1 * Math.sin(f.t + k), 0.7), { size: 0.9 });
    }
  }
  // ---- Their camp, and what they have put across the lanes. The list is the mission's own, and says also what has been run over.
  if (!late && near(f, areas.tents.center, 260)) for (const t of things) {
    const at = placeOf(t), yaw = yawOf(t), flat = f.has('down/' + t.id);
    if (flat) f.put('camp' + t.id, t.look.startsWith('tollTent') ? 'tollFallen' : 'tollScrap', at, { yaw, ground: true, far: 150 });
    else f.put('camp' + t.id, t.look, at, { yaw, ground: true, far: t.look === 'tollLuggage' || t.look === 'tollSorted' ? 110 : 210 });
    if (flat) continue;
    if (t.look === 'tollTentA' || t.look === 'tollTentC') lantern(f, 'in' + t.id, f.at(at, 0.25, 0.1, 0.2, yaw), 330, 4.6);
    if (t.look === 'tollCrook') lantern(f, 'on' + t.id, f.at(at, 0, 1.62, -0.34, yaw), 300, 7);
    if (t.look === 'tollDesk') lantern(f, 'on' + t.id, f.at(at, 0.98, 0.82, 0.1, yaw), 300, 5);
  }

  // ---- The line on the bridge
  if (f.is('line', 'strip')) {
    for (const [k, [x, z]] of ([[-8.8, 31.4], [8.8, 31.4], [-27, 31.4], [-14.4, 31.4]] as const).entries()) fire(f, 'wallFire' + k, deck(x, z), 2300, 15);
    f.light('beamFire', deck(0, 2, -21.6), 1900 * flicker(f, 3), 16, FIRE);
    for (const side of [-1, 1]) f.put('tollFlag' + side, 'flag', deck(side * 3.6, 0, -22.2), { yaw: NORTH, size: 1.5 });
    f.light('tentFire', deck(-4, 15.4, -24.9), 900 * flicker(f, 2), 9, FIRE);
    f.put('potSteam', 'steam', deck(-4, 15.4, -24.5), { size: 1.1 });
  }
  // Rows of cars nobody will ever move again. Only those somebody could see.
  if (near(f, jam[16], 190)) for (const [k, p] of jam.entries()) if (near(f, p, 150)) f.put('jam' + k, k % 3 ? 'tollWreck' : 'sedan', p, { yaw: jamYaw + Math.PI / 2 + ((k * 37) % 7) * 0.03, ground: true });

  // ---- The strip: one sign, and people behind glass
  if (near(f, areas.bar.center, 190)) {
    f.light('sign', [2356.9, -19.6, -367], 5200, 34, 0xf3efe6);
    f.light('dining', [2377.6, -25.6, -363], 1500, 11, 0xffe2b8);
    f.light('diningDoor', [2388.6, -25.8, -358.6], 1300, 9, 0xffd7a0);
    fire(f, 'lotFire', [2406.5, -28.9, -380.5], 1500, 12);
    f.put('scale', 'table', areas.clerk.center, { yaw: 0.6, ground: true });
    f.put('list', 'ledger', f.at('clerk', 0, 0.82, 0), { yaw: 0.6 });
    lantern(f, 'clerkLamp', f.at('clerk', 0.4, 0.82), 420, 6);
    if (!outside) f.put('barAcross', 'rail', f.at('bar', 0, 1.05), { yaw: 0.48 });
    // Phones by size, shoes by size. Somebody has a system.
for (let i = 0; i < 3; i++) f.put('sorted' + i, 'tollSorted', [2396.6 + i * 4.1, -28.8, -372.4 + (i % 2) * 0.5], { yaw: Math.PI + i * 0.09, ground: true });
    if (!outside) for (let i = 0; i < 8; i++) {
      const a = 0.7 + i * 0.52, at: Vec3 = [2376.6 + Math.cos(a) * (2.4 + (i % 3) * 0.7), -28.1, -363 + Math.sin(a) * (2 + (i % 2) * 0.8)];
      f.actor('held' + i, ROLES[i], at, i % 3 === 0 ? 'hide' : i % 3 === 1 ? 'sit' : 'wait', a + 2, { ground: true });
    }
  }
  // They run for the cars as soon as somebody opens.
  const out = f.age('people/out');
  if (out >= 0 && out < 9) for (let i = 0; i < 8; i++) {
    const t = clamp((out - i * 0.45) / 6), a: Vec3 = [2387.5, -28.2, -358.8], b: Vec3 = [2404 + (i % 4) * 2.2, -28.9, -383 - (i >> 2) * 3];
    if (t > 0 && t < 1) f.actor('runs' + i, ROLES[i], mix(a, b, t), 'run', face(a, b), { ground: true });
  }

  // ---- The gate
  if (near(f, areas.gate.center, 170)) {
    for (const [k, p] of barrier.panels.entries()) if (k > 2) {
      const [x, , z] = p.center;
      f.put('wreck' + k, k % 3 ? 'tollWreck' : 'sedan', [x, -31.7, z], { yaw: ((k * 13) % 5) * 0.05, ground: true });
      // On top of each other, and no two rows alike: a burned one, one on its side, one the wrong way round.
      f.put('wreckTop' + k, k % 3 === 1 ? 'tollCarSide' : k % 3 ? 'tollWreck' : 'sedan', [x + 0.15, k % 3 === 1 ? -30.45 : -30.35, z + 0.2], { yaw: Math.PI + ((k * 7) % 5) * 0.06, roll: k % 2 ? 0.05 : 0.02, pitch: 0.02 });
      // In the gaps between them, and leaning against them: whatever the road had.
      if (k !== 5) f.put('patch' + k, k % 2 ? 'tollPallets' : 'tollPatch', [x - 1.05, -31.6, z + 2.1], { yaw: 1.57, ground: true });
      f.put('brush' + k, k % 2 ? 'tollTree' : 'tollRail', [x - 1.75, k % 2 ? -31.7 : -31.65, z + (k % 2 ? 0.3 : -0.4)], { yaw: 1.57 + ((k * 5) % 4) * 0.08, roll: k % 2 ? 0.16 : 0, ground: true });
    }
    if (!late) {
      fire(f, 'gateFireA', [2571, -31.7, -401.5], 2600, 17);
      fire(f, 'gateFireB', [2556.8, -31.6, -418.5], 1700, 13);
      fire(f, 'gapFire', [2555.2, -31.9, -428.6], 1200, 10);
    }
    if (!down) {
      f.put('winch', 'tollWinch', [2554.6, -31.2, -411], { yaw: 1.57, size: 1.15 });
      f.light('winchLight', [2555.4, -29.9, -411], 620, 6, 0xffc27a);
    }
  }
  // The chain, link by link: slack on the road, or tight between the ring and whatever pulls.
  const hooked = f.has('chain/on') && !f.has('chain/off') && !down;
  const puller = hooked ? [...f.s.vehicles].filter((v) => v.health > 0).sort((a, b) => Math.hypot(a.position[0] - RING[0], a.position[2] - RING[2]) - Math.hypot(b.position[0] - RING[0], b.position[2] - RING[2]))[0] : undefined;
  if (!down && near(f, HOOK, 90)) {
    let end: Vec3 = f.at(HOOK, 0, 0.12);
    if (puller) { const { at } = frame(puller), a = at(0, 0.6, 2.6), b = at(0, 0.6, -2.6); end = Math.hypot(a[0] - RING[0], a[2] - RING[2]) < Math.hypot(b[0] - RING[0], b[2] - RING[2]) ? a : b; }
    const long = Math.hypot(end[0] - RING[0], end[2] - RING[2]), tight = f.recent('chain/taut', 3), sag = puller ? (tight ? 0.02 : clamp((13 - long) / 8) * 0.9) : 0.95, links = 14;
    for (let i = 0; i <= links; i++) {
      const t = i / links, p = mix(RING, end, t), low = Math.min(p[1], p[1] - sag * Math.sin(Math.PI * Math.min(1, t * 1.15)));
      f.put('link' + i, 'chain', [p[0], Math.max(-31.25, low), p[2] + (tight ? 0.03 * Math.sin(f.t * 60 + i) : 0)], { yaw: face(RING, end), pitch: 1.57, size: 0.85 });
    }
    if (f.active('hook')) { f.put('hookEnd', 'latch', f.at(HOOK, 0, 0.2), { size: 1.9 }); f.light('hookLight', f.at(HOOK, 0, 0.9), 900, 6, 0xffd08a); }
  }
  // The leaves, standing: beams on end with a fire behind every gap. They lean the way the chain pulls, let go, and lie in the road for the rest of the mission.
  if (near(f, areas.gate.center, 170)) for (const [k, [z, model]] of LEAF.entries()) {
    const t = down ? clamp((fell - k * 0.12) / 1.5) : 0, strain = !down && f.recent('chain/taut', 2) ? 0.05 + 0.015 * Math.sin(f.t * 45) : 0;
    // Once it is down it bounces, once.
    const jump = down && fell - k * 0.12 > 1.5 ? 0.07 * Math.max(0, 1 - Math.abs((fell - k * 0.12 - 1.72) / 0.22)) : 0;
    f.put('leaf' + k, model, [2551 - 0.3 * t, -31.35 + 0.12 * t, z], { yaw: 1.57, pitch: -(strain + t * t * t * 1.54 - jump) });
  }
  if (down && fell > 1.5 && fell < 3) for (const [k, [z]] of LEAF.entries()) f.put('gateSpray' + k, 'spume', [2548.4, -31.3, z], { size: 2.2 });

  // ---- East of the bridge
  if (f.has('gate/falls') || f.is('out', 'motel', 'complete')) {
    if (!f.has('pumps/burn')) { f.light('canopy', [2708.6, -27.4, -373.1], 3600, 18, 0xdfe9ff); fire(f, 'storeFire', [2700, -31.7, -384], 1400, 12); }
    else f.light('pumpsBurn', [2708.6, -29.6, -373.1], 9000 * flicker(f, 5), 34, FIRE);
    f.light('motelSign', [2741, -26.2, -432], 4200, 26, 0xffdf9e);
    f.light('motelYard', [2749, -28.6, -449], 2600, 16, 0xffe0ae);
    f.light('motelDoor', [2756.4, -29.4, -460.4], 1500, 9, 0xffe0ae);
    f.light('lounge', [2765, -29.3, -470], 1700, 12, 0xffdca0);
    // The new exit. Two fires on the pier, a lamp on every second post of the trestle, and the wall between them is black.
    if (near(f, [LIP, TOP, Z], 210)) {
      for (const side of [-1, 1]) fire(f, 'pierFire' + side, [PIER_AT - 1.6, TOP, Z + side * 3.6], 2300, 16);
      if (!broken) for (const [k, x] of [1, 6, 11].entries()) for (const side of [-1, 1]) lantern(f, `post${k}${side}`, [LIP - SPAN - x, TOP + 0.98, Z + side * 3.7], 260);
      // Work lights at the foot, on a stand, pointing up it. This is the way.
      for (const side of [-1, 1]) f.light('foot' + side, rampAt(76, side * 4.2).map((v, i) => v + (i === 1 ? 2.2 : 0)) as Vec3, 1500, 15, HEAD);
      f.light('half', rampAt(34, 4.1).map((v, i) => v + (i === 1 ? 1.2 : 0)) as Vec3, 900, 12, 0xff9a20);
    }
    // What is left of it burns under the bridge that is not there any more.
    const boom = f.age('deck/boom');
    if (boom >= 0 || late) {
      f.put('deckWreck', 'tollWreck', WRECK, { yaw: 1.2, roll: 0.16, ground: true });
      f.put('deckBlaze', 'blaze', [WRECK[0], WRECK[1] + 0.6, WRECK[2]], { size: 2.6, far: 220 });
      f.light('deckFire', [WRECK[0], WRECK[1] + 3, WRECK[2]], (boom >= 0 && boom < 0.5 ? 26000 : 8200) * flicker(f, 7), 38, FIRE, 220);
    }
    f.actor('lamp', 'owner', [2744.5, -32, -437.5], late ? 'wait' : 'wave', face([2744.5, -32, -437.5], convoyWay[10]), { ground: true });
  }
  if (f.has('convoy/in') || late) for (let i = 0; i < 9; i++) {
    const a = i * 1.9, r = 2.2 + (i % 4) * 0.8;
    f.actor('safe' + i, ROLES[i % ROLES.length], [2750.4 + Math.cos(a) * r * 0.7, -32, -450.5 + Math.sin(a) * r], i % 4 === 0 ? 'hide' : 'wait', a + 2.6, { ground: true });
  }

  // ---- One man with a tray
  if (f.has('film/tray')) {
    const t = clamp((f.age('film/tray') - 4) / 7), from: Vec3 = [2722, -32.2, -409], to = areas.tray.center, at = mix(from, to, t), yaw = face(from, to);
    f.actor('steward', 'cook', at, t < 1 ? 'carry' : 'wait', yaw, { ground: true });
    f.put('stewardTray', 'tray', f.at(at, 0, 1.12, -0.42, yaw), { yaw });
    f.put('stewardCup', 'cup', f.at(at, 0.08, 1.16, -0.42, yaw));
    f.put('stewardCloth', 'sheet', f.at(at, -0.42, 1.2, -0.1, yaw), { yaw, size: 0.32 });
    lantern(f, 'stewardLamp', f.at(at, 0.45, 0.72, -0.1, yaw), 700, 6);
  }
  if (f.has('film/tray')) f.light('tapo', [2650, -26, -348], 5200, 30, 0x9a5cff);
};
