// What takes somebody off his feet by its weight: a car, a horse, a blast. How far, for how long, what it costs him, and that nothing passes through him.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Button as B, type BodyEvent, type InputFrame, type VehicleId } from '../../src/shared/types.ts';
import { handling, vehicleHeight } from '../../src/shared/vehicle.ts';
import { explode, hurt } from '../../src/sim/combat.ts';
import { resting } from '../../src/sim/control.ts';
import { DOWN } from '../../src/sim/cars.ts';
import { THROWS } from '../../src/sim/vehicles.ts';
import { AGAIN, fell, LIES } from '../../src/sim/felled.ts';
import { Course } from '../../src/shared/course.ts';
import { Game } from '../../src/sim/index.ts';
import { arena, building, config, wall } from './arenas.ts';

const SAY = !!process.env.SAY, say = (...x: unknown[]) => { if (SAY) console.log(...x); };
type Panels = ReturnType<typeof wall>[];
function yard(setup: object[] = [], n = 1, panels: Panels = []) {
  const g = new Game(config(3, n), { mission: arena({ setup: setup as never }), buildings: panels.length ? [building(...panels)] : [] });
  g.s.players.forEach((p, i) => { p.position = [i * 40, 0, 0]; });
  g.tick();
  return g;
}
let seq = 10;
function run(g: Game, ticks: number, keys: (t: number, i: number) => Partial<InputFrame> = () => ({}), each: (t: number) => void = () => {}) {
  const told: BodyEvent[] = [];
  for (let t = 0; t < ticks; t++) {
    g.s.players.forEach((p, i) => g.input(p.id, { seq: ++seq, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0, ...keys(t, i) }));
    const { events } = g.tick();
    for (const e of events) if (e.type === 'body') told.push(structuredClone(e));
    each(t);
  }
  return told;
}
const flat = (a: number[], b = [0, 0, 0]) => Math.hypot(a[0] - b[0], a[2] - b[2]);

/** A friend drives a car along -z at somebody at x, 0. */
function road(kmh: number, { kind = 'pickup' as VehicleId, x = 0.3, walls = false, setup = [] as object[], seconds = 4, back = false, walk = {} as Partial<InputFrame>, fresh = false, alone = false } = {}) {
  const g = new Game(config(3, 2), { mission: arena({ setup: [{ vehicle: kind, at: [0, 0, 0] }, ...setup] as never }), buildings: walls ? [building(wall([0, 1.5, -1.2], [9, 1.5, 0.3], { health: 1e6 }))] : [] });
  const [driver, p] = g.s.players, v = g.s.vehicles[0], h = handling[kind], way = back ? -1 : 1;
  driver.vehicle = 0; driver.stance = 'driving'; v.occupants = [driver.id]; p.position = [x, 0, 0]; if (!fresh) g.s.counters['car/off/0'] = -60; // it has been on its way for a while
  if (alone) { driver.vehicle = null; driver.stance = 'stand'; driver.position = [60, 0, 60]; v.occupants = []; }
  v.position[2] = way * (h.length + 1.5 + kmh / 30); v.speed = v.driveSpeed = (way * kmh) / 3.6;
  let inside = 0, roof = 0, down = 0, most = 0; const full = p.health, told: BodyEvent[] = [];
  const within = (at: number[]) => { const ox = at[0] - v.position[0], oz = at[2] - v.position[2], fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw); return h.width - Math.abs(oz * fx - ox * fz) > 0 && h.length - Math.abs(ox * fx + oz * fz) > 0; };
  told.push(...run(g, seconds * 30, (_t, i) => (i ? walk : { moveY: way * v.speed * 3.6 < kmh ? way : 0 }), () => {
    if (p.floored) down++;
    if (within(p.position)) { if (p.position[1] > v.position[1] + vehicleHeight[kind] - 0.5) roof++; else inside++; }
    most = Math.max(most, p.position[1]);
  }));
  return { g, v, p, inside, roof, down, most, hurt: full - p.health, far: flat(p.position, [x, 0, 0]), told: told.filter((e) => e.player && e.who === p.id && e.cause === 'vehicle'), within };
}
test('car: above 15 km/h he is thrown and hurt by its speed, though never to death, below it he is pushed aside and loses nothing', () => {
  assert.equal(DOWN, THROWS, 'both sides go by the same speed');
  for (const kind of ['pickup', 'sedan', 'bus'] as const) for (const kmh of [6, 12, 18, 30, 50, 80]) for (const x of [0.05, 0.7]) {
    const r = road(kmh, { kind, x }), name = `${kind} ${kmh} km/h ${x}`;
    say(name.padEnd(22), 'far', r.far.toFixed(1), 'side', (r.p.position[0] - x).toFixed(1), 'lies', r.down, 'high', r.most.toFixed(2), 'inside', r.inside, 'roof', r.roof, 'car', (r.v.speed * 3.6).toFixed(0), r.told.map((e) => e.what).join());
    /* The second review: a friend flew fourteen metres and had not a scratch. */ if (kmh > 25) assert.ok(r.hurt > (kmh - 25) * 0.4 && r.hurt < 45, `${name}: ${r.hurt}`); else if (kmh < 15) assert.equal(r.hurt, 0, name); assert.equal(r.roof, 0, name); assert.ok(r.inside <= 2, `${name}: ${r.inside} ticks inside`);
    if (kmh > 15.5) { assert.equal(r.told.filter((e) => e.what === 'fall').length, 1, name); assert.ok(r.down >= LIES && r.down <= 95, `${r.down}`); assert.ok(r.far > 1 && r.far < 15, `${name}: ${r.far}`); }
    else { assert.equal(r.down, 0, name); assert.ok(!r.told.some((e) => e.what === 'fall')); assert.ok(r.far > 0.5, `${name}: ${r.far}`); }
  }
});
test('car: one that has only just started, one without a driver that hardly rolls, and a loose horse push him, and throw nobody', () => {
  for (const kmh of [25, 40]) for (const x of [0.05, 0.7]) { const r = road(kmh, { x, fresh: true }); say('fresh', kmh, x, r.told.map((e) => e.what).join(), 'inside', r.inside, 'far', r.far.toFixed(1)); assert.equal(r.down, 0, `${kmh}`); assert.ok(r.inside <= 2, `${r.inside}`); }
  for (const kmh of [6, 9]) { const r = road(kmh, { alone: true }); say('alone', kmh, r.told.map((e) => e.what).join(), 'inside', r.inside); assert.equal(r.down, 0); assert.ok(r.inside <= 2 && !r.told.some((e) => e.what === 'fall'), `${kmh}`); }
  assert.ok(road(40, { alone: true }).down > 0, 'one that comes down a hill at 40 km/h still does'); assert.equal(road(27, { kind: 'horse', alone: true }).down, 0);
});
test('no two falls are the same: by speed, by where on the bonnet, and a little by themselves', () => {
  const far = [25, 40, 55].map((kmh) => road(kmh, { x: 0.1 }).far), across = [0.05, 0.4, 0.75].map((x) => { const r = road(40, { x }); const push = r.told.find((e) => e.what === 'fall')!.push; return Math.atan2(push[0], -push[2]) * 57.3; });
  say('far', far.map((n) => n.toFixed(2)), 'degrees', across.map((n) => n.toFixed(0))); assert.ok(far[1] > far[0] + 0.3 && far[2] > far[1] + 0.3, `${far}`); assert.ok(across[2] > across[0] + 8, `${across}`);
  const r = [0, 1, 2, 3, 4, 5].map((n) => { const g = yard(), p = g.s.players[0]; run(g, 3 + n); assert.ok(fell(g, p, { x: 8, z: 0, up: 3, cause: 'vehicle' }, 'car')); run(g, 60); return flat(p.position); }); say('spread', r.map((n) => n.toFixed(2))); assert.ok(Math.max(...r) > Math.min(...r) * 1.08 && Math.max(...r) < Math.min(...r) * 1.45, `${r}`);
});
test('thrown he keeps his speed until his trunk is down, that costs him a part of it, and the rest runs out along the ground', () => {
  for (const speed of [6, 9, 13]) {
    const g = yard(), p = g.s.players[0]; run(g, 2); assert.ok(fell(g, p, { x: speed, z: 0, up: 3, cause: 'vehicle' }, 'car')); let still = -1, land = -1; const vx: number[] = [], tall: number[] = [];
    for (let t = 0; t < 90; t++) { run(g, 1); vx.push(Math.hypot(p.velocity[0], p.velocity[2])); tall.push(p.position[1]); if (t && t < 40 && vx[t - 1] - vx[t] > (land < 0 ? 1 : vx[land - 1] - vx[land])) land = t; if (land >= 0 && still < 0 && vx[t] < 0.1) still = t; }
    say('thrown', speed, 'air', vx[0].toFixed(1), 'land after', land, 'with', vx[land].toFixed(1), 'still after', still, 'high', Math.max(...tall).toFixed(2), 'all', flat(p.position).toFixed(2));
    // 3 m/s upwards, and 0.8 m down: 0.81 s. The trunk comes down with 4 m/s, and 0.6 of that rubs.
    assert.ok(land >= 22 && land <= 26, `${speed}: down after ${land}`); assert.ok(Math.abs(vx[land - 1] - vx[land] - Math.min(vx[land - 1], 2.4)) < 0.5, `${speed}: ${vx[land - 1]} to ${vx[land]}`); /* before that only his feet drag */ assert.ok(vx[14] > vx[0] * 0.97 && vx[land - 1] > vx[0] - 1.6, `${speed}: ${vx[0]} to ${vx[land - 1]} in the air`); assert.ok(still > 0 && still < 60, `${speed}: still after ${still}`); for (let t = 1; t < vx.length; t++) assert.ok(vx[t] <= vx[t - 1] + 0.01, 'nothing makes him faster');
  }
});
test('car: backwards, at a wall, and somebody who walks into its way', () => {
  for (const kmh of [10, 25]) { const r = road(kmh, { back: true }); say('back', kmh, r.far, r.inside, r.down); assert.ok(r.inside <= 2 && r.roof === 0, `${r.inside}`); assert.equal(r.down > 0, kmh > 15); }
  for (const kmh of [8, 25, 60]) for (const x of [0, 0.8]) { const r = road(kmh, { walls: true, x }); say('wall', kmh, x, r.p.position, r.v.position[2], r.inside); /* between a car at 60 km/h and a wall there is no room for a tenth of a second */ assert.ok(r.inside <= (kmh > 50 ? 3 : 2) && r.roof === 0 && (kmh > 15 ? r.hurt < 45 : r.hurt === 0), `${kmh}: ${r.inside}, ${r.hurt}`); }
  for (const x of [1.6, 2.4]) { const r = road(40, { x, walk: { moveX: -1 } }); say('walks', x, r.inside, r.down, r.told.map((e) => e.what).join()); assert.ok(r.inside <= 2 && r.roof === 0, `${r.inside}`); }
});
test('car: soldiers are thrown or pushed aside too, and lose what they always did', () => {
  for (const kmh of [8, 20, 40]) for (const at of [0.05, 0.6]) {
    const g = new Game(config(3, 2), { mission: arena({ setup: [{ vehicle: 'pickup', at: [0, 0, 0] }, { spawn: { unit: 'knight', at: [at, 0, -8], count: 1, fixed: true } }] as never }) }), [driver, p] = g.s.players, v = g.s.vehicles[0], b = g.s.army.view, a = g.s.army, h = handling.pickup;
    driver.vehicle = 0; driver.stance = 'driving'; v.occupants = [driver.id]; p.position = [60, 0, 60]; v.speed = v.driveSpeed = kmh / 3.6; b.x[0] = at; b.z[0] = -8; a.passive[0] = 1;
    v.position[2] = -8 + h.length + 1 + kmh / 30;
    let inside = 0, was = a.hp[0]; const full = was, told = run(g, 90, (_t, i) => (i ? {} : { moveY: v.speed * 3.6 < kmh ? 1 : 0 }), () => { if (a.hp[0] > 0 && Math.abs(b.x[0] - v.position[0]) < h.width && Math.abs(b.z[0] - v.position[2]) < h.length) inside++; was = a.hp[0]; });
    say('knight', kmh, at, 'inside', inside, 'health', full, '>', was, 'at', b.x[0].toFixed(1), b.z[0].toFixed(1), told.filter((e) => !e.player).map((e) => e.what).join());
    assert.ok(inside <= 2, `${kmh}: ${inside} ticks inside`); assert.equal(was < full, kmh > 11); if (was > 0 && kmh > 15) assert.ok(told.some((e) => e.what === 'fall' && !e.player));
  }
});

/** Something that happens within a tick, before the army moves: whoever is led by hand between two ticks has no speed. */
const within = (g: Game, moves: () => void) => { let done = -1; Object.defineProperty(g.s, 'falls', { configurable: true, enumerable: true, get: () => { if (done !== g.s.time) { done = g.s.time; moves(); } return []; } }); };
/** A rider who comes along -z, `side` off the middle. His band leads nobody here: he is set in motion by hand, until something else moves him. */
function rides(speed: number, side: number, { led = false, walk = {} as Partial<InputFrame>, lies = false } = {}) {
  const g = yard([{ spawn: { unit: 'cavalry', count: 1, at: [side, 0, 9], fixed: true } }]), a = g.s.army, b = a.view, p = g.s.players[0], full = p.health;
  let inside = 0, down = 0, deepest = 0, past = false; const told: BodyEvent[] = [];
  b.x[0] = side; b.z[0] = 9; if (lies) p.floored = 200;
  within(g, () => { b.z[0] -= speed / 30; b.yaw[0] = 0; });
  for (let t = 0; t < (18 / speed) * 30 + 40; t++) {
    a.passive[0] = 1; a.stun[0] = a.wind[0] = 0; a.delay[0] = 99; if (led) a.herd[0] = 1;
    // One step on, from where it was left: as whoever moves riders does it, before horse.ts and hoof.ts look at it.
    told.push(...run(g, 1, () => walk));
    if (p.floored && !lies) down++;
    const along = Math.max(-1.12, Math.min(1.32, (p.position[0] - b.x[0]) * -Math.sin(b.yaw[0]) + (p.position[2] - b.z[0]) * -Math.cos(b.yaw[0]))), d = Math.hypot(p.position[0] - b.x[0] + Math.sin(b.yaw[0]) * along, p.position[2] - b.z[0] + Math.cos(b.yaw[0]) * along);
    deepest = Math.max(deepest, 0.68 - d); if (d < 0.4) inside++; if (b.z[0] < -2.5) past = true;
  }
  return { inside, deepest, down, past, hurt: full - p.health, far: flat(p.position), at: [b.x[0], b.z[0]], told: told.filter((e) => e.player), who: b.id[0] };
}
test('horse: it never passes through him; past him it brushes him aside, and full in the front at more than 5 m/s he falls', () => {
  for (const led of [false, true]) for (const speed of [3, 7, 9, 13]) for (const side of [0.02, 0.3, 0.55, 0.9]) {
    const r = rides(speed, side, { led }), name = `${led ? 'led ' : ''}${speed} m/s ${side}`;
    say(name.padEnd(18), 'inside', r.inside, 'deep', r.deepest.toFixed(2), 'lies', r.down, 'far', r.far.toFixed(1), 'horse', r.at.map((n) => n.toFixed(1)).join(), r.past ? 'past' : 'STOOD', r.told.map((e) => e.what).join());
    assert.ok(r.inside <= 2, `${name}: ${r.inside} ticks inside`); assert.equal(r.hurt, 0, `${name} takes health`);
    if (speed > 5 && side < 0.1) { if (led) { assert.equal(r.down, 0, `${name}: he never saw it`); assert.ok(rides(speed, side, { led, walk: { yaw: Math.PI } }).down > 0, `${name}, seen, knocks him down`); } else assert.ok(r.down > 0, `${name} knocks him down`); }
    if (speed < 5) assert.equal(r.down, 0, name);
  }
  // Nor through his own men.
  const g = yard([{ spawn: { unit: 'cavalry', count: 1, at: [0, 0, 9], fixed: true } }, { spawn: { unit: 'levy', count: 1, at: [0.1, 0, 0], fixed: true } }]), a = g.s.army, b = a.view, r = b.flags[0] & 8 ? 0 : 1, m = 1 - r; g.s.players[0].position = [30, 0, 30]; b.x[r] = 0; b.z[r] = 9; b.x[m] = 0.1; b.z[m] = 0; let through = 0; within(g, () => { b.z[r] -= 7 / 30; b.yaw[r] = 0; });
  for (let t = 0; t < 70; t++) { for (const i of [0, 1]) { a.passive[i] = 1; a.stun[i] = a.wind[i] = 0; a.delay[i] = 99; } run(g, 1); if (Math.abs(b.x[m] - b.x[r]) < 0.35 && Math.abs(b.z[m] - b.z[r]) < 1) through++; }
  say('through his own men', through, b.x[m].toFixed(2), b.z[r].toFixed(1)); assert.ok(through <= 3 && b.z[r] < -5, `${through}`);
  const over = rides(8, 0.05, { lies: true }); say('round him who lies', over); assert.ok(over.inside <= 2 && over.past, `${over.inside}`);
});

const bang = (d: number, r = 6, panels: Panels = [], kind = 'grenade', damage = 210) => { const g = yard([], 1, panels), p = g.s.players[0]; run(g, 2); const full = p.health; explode(g, [0, 0.2, -d], r, kind as never, damage); const told = g.events.filter((e): e is BodyEvent => e.type === 'body').map((e) => structuredClone(e)), hurt = full - p.health; let down = 0, high = 0; run(g, 60, undefined, () => { if (p.floored) down++; high = Math.max(high, p.position[1]); }); return { g, p, told, hurt, down, high, far: flat(p.position) }; };
test('blast: within 3 m he is thrown, to 6 m he staggers, behind a wall and from a fire nothing', () => {
  for (const d of [0.05, 1.5, 2.8, 3.2, 4.5, 5.9]) {
    const r = bang(d, 6, [], 'grenade', 60); say('blast', d, 'far', r.far.toFixed(2), 'high', r.high.toFixed(2), 'lies', r.down, 'hurt', r.hurt, r.told.map((e) => e.what).join());
    assert.equal(r.told[0].what, d < 3 ? 'fall' : 'stagger', `${d}`); assert.equal(r.down > 0, d < 3); assert.ok(r.far > 0.3 && r.far < 5, `${r.far}`);
    assert.ok(Math.abs(r.hurt - Math.max(0, Math.ceil(60 * 0.52 * (1 - Math.hypot(d, 0.2) / 6)))) <= 1, `no more than the blast itself: ${r.hurt}`);
  }
  assert.equal(bang(2, 6, [wall([0, 1.5, -1], [3, 1.5, 0.2], { health: 1e9 })]).down, 0); assert.equal(bang(2, 6, [], 'firePot').down, 0);
});
test('a blast throws him off a roof he can live to tell of; not off one deeper than six metres, nor where the mission marks the edge as closed', () => {
  const off = (up: number, closed?: { at: [number, number, number]; radius: number }[]) => {
    const g = yard([], 1, [wall([0, up - 0.1, 0], [2, 0.1, 6], { kind: 'floor' as never, health: 1e9 })]), p = g.s.players[0]; if (closed) g.world.course = new Course({ pieces: [], closed } as never);
    p.position = [0.8, up, 0]; run(g, 3); assert.ok(p.position[1] > up - 0.2); explode(g, [-0.6, up + 0.2, 0], 6, 'grenade', 1); assert.ok(p.floored); run(g, 90); say('roof', up, !!closed, p.position.map((v) => v.toFixed(2)).join(), p.health); assert.ok(p.health > 0); return p.position[1];
  };
  assert.ok(off(3) < 0.3, 'three metres: over the edge'); assert.ok(off(7) > 6.8, 'seven metres: he stays up'); assert.ok(off(3, [{ at: [2, 3, 0], radius: 3 }]) > 2.8, 'closed: he stays up');
});
test('he falls once in eight seconds at most; whatever comes meanwhile pushes him', () => {
  const g = yard(), p = g.s.players[0]; run(g, 2); const falls: number[] = [];
  for (let t = 0; t < 600; t++) { p.health = 100; if (t % 20 === 0) explode(g, [p.position[0], 0.2, p.position[2] - 2], 6, 'grenade', 1); for (const e of g.events) if (e.type === 'body' && e.what === 'fall') falls.push(t); run(g, 1); }
  say('falls', falls); assert.ok(falls.length >= 2 && falls.length <= 3, `${falls}`); for (let n = 1; n < falls.length; n++) assert.ok(falls[n] - falls[n - 1] >= AGAIN, `${falls}`);
});
test('nobody strikes him while he lies and for 0.7 s after he stands, and then they do', () => {
  const g = yard([{ spawn: { unit: 'levy', count: 6, at: [0, 0, -2.5] } }]), p = g.s.players[0]; run(g, 1);
  assert.ok(fell(g, p, { x: 4, z: 0, up: 2.6, cause: 'vehicle' }, 'car')); assert.ok(resting(g, p));
  const blows: number[] = []; let stood = -1;
  for (let t = 0; t < 400; t++) { const was = p.health; run(g, 1); if (p.health < was) blows.push(t); if (stood < 0 && !p.floored) stood = t; p.health = Math.max(p.health, 80); }
  say('stood', stood, 'first blows', blows.slice(0, 4)); assert.ok(blows.length && blows[0] >= stood + 20, `stood ${stood}, struck ${blows[0]}`);
  const h = yard(), q = h.s.players[0]; run(h, 1); fell(h, q, { x: 4, z: 0, up: 2.6, cause: 'blast' }, 'blast'); const full = q.health; hurt(h, q, 20, [0, 0, 0], false, true); explode(h, [0, 0.2, 1], 6, 'grenade', 60); assert.equal(q.health, full);
});
test('held, carried, on a rope, in a car or dead nobody is thrown', () => {
  for (const set of [{ netTicks: 40 }, { draggedBy: 3 }, { vehicle: 0 }, { swimming: true }, { health: 0 }]) { const g = yard(); run(g, 1); assert.equal(fell(g, Object.assign(g.s.players[0], set), { x: 4, z: 0, up: 2, cause: 'blast' }, 'blast'), false, JSON.stringify(set)); }
});
test('the same twice, to the last digit', () => {
  const car = () => { seq = 10; const r = road(35, { x: 0.4 }); return JSON.stringify([r.p, r.v, r.told]); }, horse = () => { seq = 10; return JSON.stringify(rides(9, 0.1)); }, blast = () => { seq = 10; const r = bang(2); return JSON.stringify([r.p, r.told]); };
  assert.equal(car(), car()); assert.equal(horse(), horse()); assert.equal(blast(), blast());
});

test('whoever a grenade takes the last of his health from goes over with it, in the game too: he lies and waits where it threw him', () => {
  const g = yard(), p = g.s.players[0]; run(g, 2); p.health = 5; const at = [...p.position]; explode(g, [0, 0.2, -2], 6, 'grenade', 60); assert.equal(p.health, 0);
  const told = g.events.filter((e) => e.type === 'body' && e.who === p.id); assert.equal(told.length, 1); const e = told[0] as { what?: string; metres?: number; cause?: string; push?: number[] }; assert.equal(e.what, 'fall'); assert.ok(e.metres! > 0.4, 'without metres the body takes a quarter of the push'); assert.equal(e.cause, 'blast'); assert.ok(e.push![2] > 4.2 && e.push![1] > 1.5, `${e.push}`); run(g, 45); const far = Math.hypot(p.position[0] - at[0], p.position[2] - at[2]); assert.ok(far > 0.7 && far < 1.8 && p.position[2] > at[2], `${far} m`); assert.equal(p.stance, 'downed');
  run(g, 30); assert.ok(Math.abs(Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) - far) < 0.02, 'he lies still');
});
