import assert from 'node:assert/strict';
import test from 'node:test';
import { UNITS } from '../../src/shared/constants.ts';
import { handling } from '../../src/shared/vehicle.ts';
import { join } from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { Game } from '../../src/sim/index.ts';
import { addVehicle, enter, exit } from '../../src/sim/vehicles.ts';
import { anim, unit } from '../../src/sim/state.ts';
import { withinVehicle } from '../../src/shared/vehicle.ts';
import { Button, type InputFrame, type SimEvent, type Vec3 } from '../../src/shared/types.ts';
import mile from '../../content/missions/11-last-mile/index.ts';
import { areas, HALVES, roads, structures, WAGONS, wagon, WALL } from '../../content/missions/11-last-mile/places.ts';
import { nearest, steer, THIEF, track } from '../../content/missions/11-last-mile/wheel.ts';
import { lane, takes } from '../../content/missions/11-last-mile/guest.ts';
import { NO_BOWS } from '../../content/missions/11-last-mile/ahead.ts';
import { IN, OFF } from '../../content/missions/11-last-mile/into.ts';
import { past } from '../../content/missions/11-last-mile/wall.ts';

// The rules of the road on an empty plain: no houses, no hills, and nobody on the street who is not needed.
type Car = Game['s']['vehicles'][number];
function start(act: string, quiet = true, wood: typeof structures = []) {
  const mission = { ...mile, structures: wood, acts: mile.acts!.map((a) => ({ ...a, pressure: undefined })) };
  const g = new Game({ seed: 5, mission: mission.id, players: [{ id: 0, name: '', character: 'raghav' }] }, { mission, capacity: 600 });
  if (quiet) g.s.counters['pack/next'] = 1e9;
  // The town lies twenty-five metres lower than this plain.
  for (const v of g.s.vehicles) v.position[1] = 0;
  if (act !== 'load') g.s.next = act;
  return g;
}
const heard = (events: SimEvent[], phase: string) => events.some((e) => e.type === 'mission' && e.phase === phase);
function run(g: Game, seconds: number, drive: (g: Game) => Partial<InputFrame> = () => ({})) {
  const events: SimEvent[] = [];
  for (let i = 0; i < seconds * 30; i++) {
    g.s.players[0].health = 100;
    // Nobody on the street but those the test is about.
    const { view, groups, group, hp } = g.s.army;
    for (let k = 0; k < view.count; k++) if (groups[group[k]] === 'street') hp[k] = 0;
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0, ...drive(g) });
    events.push(...g.tick().events);
  }
  return events;
}
function put(g: Game, car: Car, road: keyof typeof roads, at: number, side = 0, speed = 0) {
  const t = track(roads[road]), dx = t.x[at + 1] - t.x[at], dz = t.z[at + 1] - t.z[at], d = Math.hypot(dx, dz);
  car.position = [t.x[at] - (dz / d) * side, 0, t.z[at] + (dx / d) * side];
  car.yaw = Math.atan2(-dx, -dz);
  car.rotation = [0, Math.sin(car.yaw / 2), 0, Math.cos(car.yaw / 2)];
  car.speed = speed;
}
const sit = (g: Game, car: Car) => {
  const p = g.s.players[0];
  p.position = [...car.position];
  // An act that begins on the other side of town puts them into the truck itself.
  if (p.vehicle !== car.id) assert.ok(enter(g, p));
};
/** Keeps to a street like somebody who can drive, with `wag` a full turn of the wheel to one side and the other. */
const driver = (road: keyof typeof roads, speed: number, wag = 0) => (g: Game): Partial<InputFrame> => {
  const v = g.s.vehicles[g.s.players[0].vehicle ?? 0], t = track(roads[road]), n = nearest(t, v.position[0], v.position[2]), k = Math.min(t.x.length - 1, n + 6);
  const h = Math.atan2(v.position[0] - t.x[k], v.position[2] - t.z[k]), e = Math.atan2(Math.sin(v.yaw - h), Math.cos(v.yaw - h));
  // He slows down for a bend, as one has to on tyres. With his foot down he was thirty metres off the street behind the corner by the river, and everybody off the bed.
  const wish = Math.min(speed, t.fast[n]);
  return { moveX: wag ? ((g.s.time >> 4) & 1 ? wag : -wag) : Math.max(-1, Math.min(1, e * 2.4)), moveY: v.speed < wish ? 1 : v.speed > wish + 1.5 ? -1 : 0 };
};
const aboard = (g: Game, car: Car) => { const v = g.s.army.view; let n = 0; for (let i = 0; i < v.count; i++) if (g.s.army.hp[i] > 0 && g.s.counters['on/' + v.id[i]] === car.id + 1) n++; return n; };

test('nobody can sit down in a car before the engine of the truck runs, and the moment somebody has seen to it they can', () => {
  const g = start('load'), p = g.s.players[0];
  run(g, 1.2);
  for (const car of g.s.vehicles.slice(0, 4)) {
    p.position = [car.position[0], car.position[1], car.position[2] + 1.6];
    let pressed = false;
    run(g, 0.3, () => ({ buttons: (pressed = !pressed) ? Button.use : 0 }));
    assert.equal(p.vehicle, null, car.kind);
  }
  g.s.used.push('cooler', 'bonnet');
  run(g, 0.2);
  p.position = [...g.s.vehicles[1].position];
  assert.ok(enter(g, p));
});

test('the engine starts, and it is not you who drives away', () => {
  const g = start('load');
  run(g, 0.2);
  g.s.used.push('cooler', 'bonnet');
  const events = run(g, 4), truck = g.s.vehicles[0];
  assert.ok(heard(events, 'crew/up') && heard(events, 'crew/drives'));
  assert.equal(aboard(g, truck), 3);
  assert.equal(truck.occupants.length, 0);
  assert.equal(truck.held, undefined);
});

function chase(wood: typeof structures = []) {
  const g = start('load', true, wood);
  run(g, 0.2);
  g.s.used.push('cooler', 'bonnet');
  run(g, 5);
  const truck = g.s.vehicles[0], car = g.s.vehicles[1];
  g.s.counters.barrels = 4;
  put(g, truck, 'river', 180, 0, 14);
  g.s.counters['truck/at'] = 180;
  put(g, car, 'river', 180, 3, 14);
  sit(g, car);
  // In the seconds of the theft itself nobody gets it back.
  g.s.counters.stolen = g.s.time - 10 * 30;
  return { g, truck, car };
}
test('whoever steps out of a moving car beside theirs rides along with them, and the thief keeps the wheel', () => {
  const { g, truck } = chase();
  run(g, 0.1, () => ({ moveY: 1 }));
  let pressed = false;
  const events = run(g, 0.4, () => { const buttons = pressed ? 0 : Button.use; pressed = true; return { moveY: 1, buttons }; });
  assert.ok(heard(events, 'leap'));
  assert.equal(g.s.players[0].vehicle, truck.id);
  // On it, not at its wheel: that comes after the garage. All three of them are still there.
  assert.deepEqual(truck.occupants, [THIEF, 0]);
  assert.equal(aboard(g, truck), 3);
  run(g, 3);
  assert.equal(g.s.players[0].vehicle, truck.id);
  assert.ok(truck.occupants[0] === THIEF && truck.speed > 4, 'he drives on, with you on it');
  assert.equal(g.mission.acts![g.s.step].id, 'chase');
});
test('whoever rides along with the thief is hurt by the men on the bed, and not beaten down', () => {
  const { g, truck } = chase();
  run(g, 0.1, () => ({ moveY: 1 }));
  let pressed = false;
  run(g, 0.4, () => { const buttons = pressed ? 0 : Button.use; pressed = true; return { moveY: 1, buttons }; });
  const p = g.s.players[0];
  assert.deepEqual(truck.occupants, [THIEF, 0]);
  p.health = 60;
  let least = 60, blows = 0;
  for (let i = 0; i < 60 * 30; i++) {
    const was = p.health;
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: 0 });
    g.tick();
    if (p.health < was) blows++;
    least = Math.min(least, p.health);
    assert.notEqual(p.stance, 'downed');
  }
  assert.ok(blows > 0 && least >= 38, `${blows} blows, least ${least}`);
});
test('they have four barrels, and one flies to where you were', () => {
  for (const dodge of [false, true]) {
    const { g, truck, car } = chase();
    g.s.counters.barrels = 3;
    put(g, car, 'river', 176, 0, 14);
    const events = run(g, 1.6, (now) => {
      if (dodge && now.s.counters.barrel !== undefined) put(now, car, 'river', nearest(track(roads.river), truck.position[0], truck.position[2]) - 4, 3, 14);
      return driver('river', 14)(now);
    });
    assert.equal(heard(events, 'crew/hits'), !dodge);
    assert.equal(heard(events, 'crew/misses'), dodge);
    assert.ok(!heard(run(g, 5, driver('river', 14)), 'crew/lifts'));
  }
});

function owned(act = 'run') {
  const g = start(act);
  run(g, 0.1);
  const truck = g.s.vehicles[0];
  truck.throttleLocked = false;
  g.s.counters.stolen = 0;
  put(g, truck, 'river', 260, 0, 15);
  sit(g, truck);
  return { g, truck };
}
test('the trunk knocks, opens, and from then on the load has a name', () => {
  const { g } = owned();
  const events = run(g, 6, driver('river', 14));
  assert.ok(heard(events, 'trunk/knock') && heard(events, 'trunk/opens'));
  assert.equal(g.s.counters.her, 1);
  assert.ok(g.s.props.find((p) => p.id === 'her')!.active);
});
function pursued(aim: 'bed' | 'guest', wag: number, seconds: number) {
  const { g, truck } = owned();
  run(g, 6, driver('river', 14));
  g.s.counters['her/safe'] = 0;
  g.s.counters['pack/n'] = aim === 'bed' ? 0 : 1;
  // Alone they are after her until she has been taken once, and only then after the bed.
  g.s.counters['her/took'] = aim === 'bed' ? 1 : 0;
  g.s.counters['pack/next'] = 0;
  const events: SimEvent[] = [];
  let landed = false;
  for (let i = 0; i < seconds * 5; i++) {
    const now = run(g, 0.2, driver('river', 14, landed ? wag : 0));
    events.push(...now);
    landed ||= heard(now, 'bed/lands');
    if (landed && wag && heard(now, 'bed/falls')) break;
  }
  return { g, truck, events };
}
test('riders come up beside you, stand up, and step over. Driving straight on does not help', () => {
  const { events } = pursued('bed', 0, 22);
  for (const phase of ['riders/horn', 'riders/stands', 'bed/lands', 'bed/raises']) assert.ok(heard(events, phase), phase);
  assert.ok(!heard(events, 'bed/falls'));
});
test('the steering wheel gets rid of them', () => {
  const { events } = pursued('bed', 1, 22);
  assert.ok(heard(events, 'bed/lands') && heard(events, 'bed/falls'));
});
test('one reaches for her. She can be won back: without a horse he does not hold her', () => {
  const { g, truck, events } = pursued('guest', 0, 18);
  assert.ok(heard(events, 'riders/reaches') && heard(events, 'guest/taken'));
  if (g.s.counters.her === 2) {
    g.s.army.hp[g.s.army.view.id.indexOf(g.s.counters['her/by'])] = 0;
    run(g, 0.2);
  }
  assert.equal(g.s.counters.her, 3);
  const her = g.s.people.find((p) => p.id === 'ybarra')!;
  truck.position = [her.position[0] + 3, 0, her.position[2]];
  truck.speed = 0;
  assert.ok(heard(run(g, 0.3), 'guest/back'));
  assert.equal(g.s.counters.her, 1);
});
test('a spear stops a car once', () => {
  const { g, truck } = owned();
  run(g, 0.2, driver('river', 14));
  const s = Math.sin(truck.yaw), c = Math.cos(truck.yaw), at = truck.position, hp = truck.health;
  g.runtime.act({ spawn: { unit: 'spearman', at: [at[0] - s * 9, 0, at[2] - c * 9], yaw: truck.yaw + Math.PI, pose: 'guard', fixed: true, group: 'test' } });
  const events = run(g, 2, driver('river', 14));
  assert.ok(heard(events, 'spear/breaks'));
  assert.ok(truck.health > hp - 80 && truck.health < hp - 40, String(truck.health));
  const v = g.s.army.view;
  for (let i = 0; i < v.count; i++) if (g.s.army.groups[g.s.army.group[i]] === 'test') assert.ok(g.s.army.hp[i] <= 0);
});
test('behind the wall it is she who counts, not the car', () => {
  assert.ok(past(wagon(0)) < 0.5 && past([-1137, 20, -4]) > 14);
  const { g, truck } = owned('wagons');
  run(g, 0.3);
  assert.equal(g.s.counters.her, 1);
  put(g, truck, 'out', 26, 0, 10);
  assert.ok(heard(run(g, 0.3, driver('out', 12)), 'gold'));
});
test('nobody is left standing in the street without a car', () => {
  const { g, truck } = owned();
  run(g, 1, driver('river', 14));
  for (const v of g.s.vehicles) v.health = 0;
  // Since the second review of driving he stays in a car that breaks until he gets out himself.
  exit(g, g.s.players[0]);
  assert.ok(heard(run(g, 1), 'lift/horn'));
  assert.ok(g.s.vehicles.some((v) => v.health > 0 && Math.hypot(v.position[0] - truck.position[0], v.position[2] - truck.position[2]) < 45));
});
test('whoever stays in his wreck finds the next car near it too, once it has rolled out', () => {
  const { g, truck } = owned();
  run(g, 1, driver('river', 14));
  for (const v of g.s.vehicles) v.health = 0;
  assert.ok(!heard(run(g, 1), 'lift/horn'), 'not while it rolls: it would stand 88 m behind him');
  assert.ok(heard(run(g, 14), 'lift/horn'));
  assert.ok(g.s.vehicles.some((v) => v.health > 0 && Math.hypot(v.position[0] - truck.position[0], v.position[2] - truck.position[2]) < 72));
});
test('every street can be driven to its end, and no wagon closes the whole of it', () => {
  for (const id of Object.keys(roads) as (keyof typeof roads)[]) {
    const g = start('run'), t = track(roads[id]);
    addVehicle(g, 'pickup', [t.x[1], 0, t.z[1]]);
    const car = g.s.vehicles[g.s.vehicles.length - 1];
    put(g, car, id, 1);
    let at = 1, off = 0;
    for (let i = 0; i < 30 * 300 && at < t.x.length - 3; i++) {
      at = steer(car, roads[id], at, 17);
      g.tick();
      off = Math.max(off, Math.hypot(t.x[at] - car.position[0], t.z[at] - car.position[2]));
    }
    assert.ok(at >= t.x.length - 3, id);
    assert.ok(off < 5.5, `${id} ${off.toFixed(1)}`);
  }
  for (const [x, , z] of HALVES) {
    const near = Object.values(roads).map((r) => { const t = track(r), n = nearest(t, x, z); return Math.hypot(t.x[n] - x, t.z[n] - z); });
    assert.ok(Math.min(...near) > 2 && Math.min(...near) < 3.2);
  }
  assert.equal(WAGONS.length, 5);
  // A single one is firewood. The wall is chained double: on foot, wagons-11.test.ts.
  const [chained, ...single] = structures;
  assert.ok(chained.panels.every((p) => p.health > 1e6) && single.every((b) => b.panels.every((p) => p.health === 130)));
});

test('somebody who only ever drives straight on gets rid of them too, only later, and is not beaten to death', () => {
  const { g, truck } = owned();
  run(g, 6, driver('river', 14));
  for (const side of [-1, 1]) g.runtime.act({ spawn: { unit: 'manAtArms', at: [truck.position[0] + side, 0, truck.position[2]], pose: 'guard', fixed: true, group: 'test' } });
  const v = g.s.army.view;
  let slot = 1;
  for (let i = 0; i < v.count; i++) if (g.s.army.groups[g.s.army.group[i]] === 'test') {
    const k = 'on/' + v.id[i];
    Object.assign(g.s.counters, { [k]: truck.id + 1, [k + '/s']: slot++, [k + '/t']: g.s.time, [k + '/g']: 1 });
    g.s.army.deck[i] = truck.id + 1;
  }
  const blows = run(g, 12, driver('river', 14)).filter((e) => e.type === 'playerHurt').length;
  assert.ok(blows > 1 && blows < 7, String(blows));
  run(g, 12, driver('river', 14));
  assert.equal(aboard(g, truck), 0);
});

test('whoever wins the truck and walks away from it is sent back to it, and the trunk opens for somebody on foot', () => {
  const { g, truck } = owned();
  run(g, 0.2);
  // What the thieves had in mind is still written on it.
  truck.route = [[0, 0, 0]];
  const p = g.s.players[0];
  // It stands. Its velocity as well: out of one that drives he goes after its door is open.
  truck.speed = 0; truck.velocity = [0, 0, 0];
  run(g, 0.2, () => ({ buttons: g.s.time % 2 ? Button.use : 0 }));
  if (p.vehicle !== null) run(g, 0.1, () => ({ buttons: g.s.time % 2 ? Button.use : 0 }));
  assert.equal(p.vehicle, null);
  p.position = [truck.position[0] + 90, 0, truck.position[2]];
  run(g, 1);
  const to = g.s.objective!.target!;
  assert.ok(Math.hypot(to[0] - truck.position[0], to[2] - truck.position[2]) < 1);
  assert.equal(g.s.counters.lid, undefined);
  p.position = [truck.position[0] + 5, 0, truck.position[2]];
  assert.ok(heard(run(g, 6), 'trunk/opens'));
});

test('nobody runs after a horse for ever: on foot she can be pulled down, and in the end he puts her down himself', () => {
  for (const near of [true, false]) {
    const { g } = pursued('guest', 0, 18);
    assert.equal(g.s.counters.her, 2);
    const p = g.s.players[0], v = g.s.army.view, by = g.s.counters['her/by'];
    for (const car of g.s.vehicles) car.occupants.length = 0;
    p.vehicle = null;
    p.stance = 'stand';
    let seconds = 0;
    for (; seconds < 90 && g.s.counters.her === 2; seconds++) {
      const i = v.id.indexOf(by);
      p.position = [v.x[i] + (near ? 2 : 30), 0, v.z[i]];
      for (let k = 0; k < 6 && g.s.counters.her === 2; k++) {
        const j = v.id.indexOf(by);
        p.position = [v.x[j] + (near ? 2 : 30), 0, v.z[j]];
        run(g, 1 / 6);
      }
    }
    assert.equal(g.s.counters.her, 3);
    // Alone he gives up after 32 s (LASTS_ALONE in guest.ts), five of which are over here. Long enough for a chase, short enough for a drive of four minutes.
    assert.ok(near ? seconds < 8 : seconds > 20 && seconds < 35, String(seconds));
  }
});

test('half a wagon in the street stops nobody for long', () => {
  const g = start('run', true, structures), truck = g.s.vehicles[0], [x, , z] = HALVES[0];
  run(g, 0.1);
  g.s.counters.stolen = 0;
  const half = () => [...g.world.around(x, z, 1.5)].filter((j) => g.world.boxes[j].b >= WALL && g.world.hp[j] > 0).length;
  assert.equal(half(), 1);
  for (let t = 0; t < 10 && half(); t++) { truck.position = [x + 3.5, 0, z]; truck.speed = 0; sit(g, truck); run(g, 0.5); if (t < 2) assert.equal(half(), 1, 'not at once'); }
  assert.equal(half(), 0);
});
test('she is on the road and the car is far behind: whoever stands beside her is not left standing', () => {
  const { g, truck } = pursued('guest', 0, 18), p = g.s.players[0];
  for (const car of g.s.vehicles) car.occupants.length = 0;
  p.vehicle = null;
  p.stance = 'stand';
  // He has had enough at once, and the truck is somewhere between near and far, where nobody helped before.
  g.s.counters['her/since'] = g.s.time - 80 * 30;
  run(g, 0.3);
  assert.equal(g.s.counters.her, 3);
  const at = () => g.s.people.find((h) => h.id === 'ybarra')!.position, beside = () => { const [x, , z] = at(); p.position = [x + 1.5, 0, z]; p.velocity = [0, 0, 0]; }, events: SimEvent[] = [], [x, , z] = at();
  truck.position = [x + 55, 0, z];
  truck.speed = 0;
  for (const car of g.s.vehicles) if (car !== truck && Math.hypot(car.position[0] - x, car.position[2] - z) < 60) car.position = [x + 400, 0, z];
  for (let t = 0; t < 40 && !heard(events, 'lift/horn'); t++) { beside(); events.push(...run(g, 0.5)); }
  assert.ok(heard(events, 'lift/horn'), 'nobody comes');
  // And into one that stands there she gets by herself.
  const car = g.s.vehicles.at(-1)!, [a, , b] = at();
  car.position = [a + 4, 0, b];
  for (let t = 0; t < 8 && g.s.counters.her === 3; t++) { beside(); run(g, 0.5); }
  assert.equal(g.s.counters.her, 1);
});
test('whoever sits down in the truck first has not won it back, and is put out of it when it is stolen', () => {
  const g = start('load'), truck = g.s.vehicles[0], p = g.s.players[0];
  run(g, 0.2);
  sit(g, truck);
  run(g, 1);
  assert.equal(g.s.step, 0);
  g.s.used.push('cooler', 'bonnet');
  assert.ok(heard(run(g, 3.4), 'crew/drives'));
  assert.equal(p.vehicle, null);
  run(g, 1.2);
  assert.equal(g.mission.acts![g.s.step].id, 'chase');
});

test('nobody takes the truck back in the second in which it is stolen', () => {
  const g = start('load'), truck = g.s.vehicles[0], p = g.s.players[0];
  g.s.used.push('cooler', 'bonnet');
  assert.ok(heard(run(g, 3.4), 'crew/drives'));
  // As the engine does it for whoever presses the key: at the wheel, again and again.
  for (let t = 0; t < 5 * 30; t++) { if (t % 3 === 0) sit(g, truck); run(g, 1 / 30); assert.notEqual(g.mission.acts![g.s.step].id, 'run'); }
  assert.equal(p.vehicle, null);
  assert.ok(g.s.army.view.count >= 3 && truck.speed > 4, 'they drive on');
  run(g, 3);
  sit(g, truck);
  run(g, 0.3);
  assert.equal(p.vehicle, truck.id, 'later it counts');
  assert.ok(truck.occupants[0] === THIEF && g.mission.acts![g.s.step].id === 'chase', 'as a passenger, as far as the garage');
});
test('she never gets out into a wreck', () => {
  const { g, truck } = owned();
  run(g, 6, driver('river', 14));
  assert.equal(g.s.counters.her, 1);
  const p = g.s.players[0];
  truck.speed = 0;
  truck.occupants.length = 0;
  p.vehicle = null;
  p.position = [truck.position[0] + 9, 0, truck.position[2]];
  truck.health = 0;
  // Two more burnt ones where she would step out.
  g.s.vehicles[1].position = [truck.position[0] + 2.2, 0, truck.position[2]];
  g.s.vehicles[2].position = [truck.position[0] - 2.2, 0, truck.position[2]];
  g.s.vehicles[1].health = g.s.vehicles[2].health = 0;
  run(g, 0.5);
  assert.equal(g.s.counters.her, 3);
  const [x, , z] = g.s.people.find((h) => h.id === 'ybarra')!.position;
  for (const car of g.s.vehicles) assert.ok(!withinVehicle(car, x, z, 0.3), `she stands in ${car.kind}`);
});
test('whoever takes her rides beside the car, never on it', () => {
  for (const side of [-3, 0, 3]) {
    const { g, truck } = owned();
    run(g, 6, driver('river', 14));
    put(g, truck, 'river', 300, side, 14);
    run(g, 0.1, () => ({ moveY: 1 }));
    g.s.counters['her/safe'] = 0;
    g.runtime.act({ spawn: { unit: 'cavalry', at: [truck.position[0] + 2, 0, truck.position[2]], pose: 'guard', fixed: true, group: 'pack' } });
    const v = g.s.army.view, i = v.count - 1;
    assert.ok(takes(g.runtime as never)(i, truck), 'he takes her');
    for (let k = 0; k < 20; k++) {
      const right = Math.abs((v.x[i] - truck.position[0]) * Math.cos(truck.yaw) - (v.z[i] - truck.position[2]) * Math.sin(truck.yaw)), fore = Math.abs((v.x[i] - truck.position[0]) * Math.sin(truck.yaw) + (v.z[i] - truck.position[2]) * Math.cos(truck.yaw));
      assert.ok(right > 1.7 || fore > 3.4, `${side} ${k} ${right.toFixed(1)} ${fore.toFixed(1)}`);
      run(g, 0.1, () => ({ moveY: g.s.vehicles[0].speed < 14 ? 1 : 0 }));
    }
  }
});

test('whoever comes after them on foot finds them stalled, and the goal leads back to her when she is behind', () => {
  const g = start('load');
  run(g, 0.2);
  g.s.used.push('cooler', 'bonnet');
  run(g, 5);
  const truck = g.s.vehicles[0], p = g.s.players[0], away = () => { p.position = [truck.position[0] + 60, 0, truck.position[2] + 60]; return {}; };
  assert.ok(heard(run(g, 34, away), 'crew/stalls'));
  run(g, 4, away);
  assert.ok(Math.abs(truck.speed) < 1.5, String(truck.speed));
  // Now the other thing: she stands at the beginning of Read Street, and somebody has run ahead of her.
  const t = track(roads.out), far = owned('gold');
  far.g.s.counters.her = 3;
  far.g.runtime.act({ person: 'ybarra', kind: 'neighbour', at: [t.x[60], 0, t.z[60]] });
  for (const v of far.g.s.vehicles) v.health = 0;
  far.g.s.counters.lifts = 6;
  const q = far.g.s.players[0], n = 200;
  run(far.g, 0.3, () => { q.vehicle = null; q.position = [t.x[n], 0, t.z[n]]; return {}; });
  const to = far.g.s.objective!.target!;
  assert.ok(nearest(t, to[0], to[2]) < n - 8, 'back along the street');
});

test('with two of them far apart the goal stays with whoever has her in the car, also when the other goes down', () => {
  const mission = { ...mile, structures: [], acts: mile.acts!.map((a) => ({ ...a, pressure: undefined })) };
  const g = new Game({ seed: 5, mission: mission.id, players: [{ id: 0, name: '', character: 'raghav' }, { id: 1, name: '', character: 'aadin' }] }, { mission, capacity: 600 });
  for (const v of g.s.vehicles) v.position[1] = 0;
  g.s.counters['pack/next'] = 1e9;
  g.s.next = 'run';
  g.tick();
  const truck = g.s.vehicles[0], [a, b] = g.s.players, t = track(roads.river);
  put(g, truck, 'river', 260);
  sit(g, truck);
  Object.assign(g.s.counters, { lid: 1, knock: 1, stolen: 1, her: 1, 'her/car': 0 });
  for (let k = 0; k < 200; k++) {
    b.position = [-1101 + 50, 0, 18];
    b.health = k % 40 < 20 ? 100 : 0;
    a.health = 100;
    g.tick();
    if (k < 2) continue;
    const to = g.s.objective!.target!;
    assert.ok(Math.hypot(to[0] - t.x[280], to[2] - t.z[280]) < 12, `${k} ${to}`);
  }
});

test('their truck throws you aside, it does not park on you', () => {
  const g = start('load'), p = g.s.players[0], truck = g.s.vehicles[0];
  run(g, 0.2);
  g.s.used.push('cooler', 'bonnet');
  run(g, 3);
  let inside = 0, longest = 0, hits = 0, put = false;
  for (let k = 0; k < 150; k++) {
    // Right in front of it, once it really goes. Slower than 15 km/h, or with its flank, it only pushes (THROWS in src/sim/vehicles.ts).
    if (!put && truck.speed > 8 && (put = true)) p.position = [truck.position[0] - Math.sin(truck.yaw) * 4 + truck.velocity[0] * 0.1, 0, truck.position[2] - Math.cos(truck.yaw) * 4 + truck.velocity[2] * 0.1];
    run(g, 1 / 30);
    if (p.floored) hits++;
    inside = withinVehicle(truck, p.position[0], p.position[2], 0.2) ? inside + 1 : 0;
    longest = Math.max(longest, inside);
  }
  assert.ok(hits >= 1);
  assert.ok(longest < 3, String(longest));
});

test('while their truck throws you aside you stay out of the walls, and the locked door puts you back where you stood', () => {
  const g = start('load'), p = g.s.players[0], truck = g.s.vehicles[0];
  run(g, 0.2);
  g.s.used.push('cooler', 'bonnet');
  run(g, 3);
  let far = 0;
  for (let k = 0; k < 120; k++) {
    if (k === 30) p.position = [truck.position[0] - Math.sin(truck.yaw) * 6, 0, truck.position[2] - Math.cos(truck.yaw) * 6];
    const [x, , z] = p.position;
    run(g, 1 / 30, () => ({ buttons: k > 30 && k % 4 === 0 ? Button.use : 0 }));
    if (k !== 30) far = Math.max(far, Math.hypot(p.position[0] - x, p.position[2] - z));
  }
  assert.ok(far < 0.5, `${far.toFixed(2)} m in one tick`);
});

test('whoever steps onto the bed leaves his horse behind, and hands her to one who has come for her on his own', () => {
  const { g, truck } = pursued('bed', 0, 16), a = g.s.army, v = a.view;
  const men = [...v.id.subarray(0, v.count)].map((id, i) => [id, i]).filter(([id, i]) => a.hp[i] > 0 && g.s.counters['on/' + id] === truck.id + 1), ids = men.map(([id]) => id);
  assert.ok(men.length > 0);
  for (const [, i] of men) assert.ok(v.unit[i] !== unit.cavalry && !(v.flags[i] & 8));
  g.s.counters['her/safe'] = 0;
  // Alone she is taken once on the way home, and after that nobody can.
  g.s.counters['her/took'] = 1;
  assert.ok(!takes(g.runtime as never)(men[0][1], truck));
  g.s.counters['her/took'] = 0;
  // Nobody is in a saddle that was not there a tick before, and nobody is moved farther in one tick than a horse goes.
  const was = new Map<number, [number, number]>();
  let far = 0;
  for (let k = 0; k < 20 * 30 && g.s.counters.her !== 2; k++) {
    run(g, 1 / 30, driver('river', 14));
    for (let i = 0; i < v.count; i++) { const o = was.get(v.id[i]); if (o && a.hp[i] > 0) far = Math.max(far, Math.hypot(v.x[i] - o[0], v.z[i] - o[1])); was.set(v.id[i], [v.x[i], v.z[i]]); }
  }
  assert.equal(g.s.counters.her, 2, 'they have her');
  const by = v.id.indexOf(g.s.counters['her/by']);
  assert.ok(v.unit[by] === unit.cavalry && v.flags[by] & 8 && !ids.includes(v.id[by]), 'one in the saddle has her, who came for her');
  assert.ok(far < 1.6, `${far.toFixed(1)} m in one tick`);
});

test('after a restart on the street everybody is in the car, with her, and the second time as well', () => {
  const { g } = owned();
  run(g, 6, driver('river', 14));
  for (let n = 0; n < 3; n++) {
    const p = g.s.players[0], truck = g.s.vehicles[0];
    p.vehicle = null;
    truck.occupants.length = 0;
    p.position = [truck.position[0] + 60, 0, truck.position[2] + 40];
    p.stance = 'stand';
    g.s.counters.her = 3;
    // Use the real retry path. Loading this same save by hand must leave him on foot.
    g.resumeFrom(g.save());
    g.s.retry = true;
    run(g, 0.1);
    assert.equal(g.s.players[0].vehicle, truck.id, 'time ' + n);
    assert.equal(g.s.counters.her, 1);
    run(g, 2, driver('river', 14));
  }
});
test('whoever drives flat out is worth riding after as well, and while they have her the goal is she', () => {
  const { g, truck } = owned();
  run(g, 6, driver('river', 20));
  g.s.counters['her/safe'] = 0;
  g.s.counters['pack/n'] = 1;
  g.s.counters['pack/next'] = 0;
  const events: SimEvent[] = [];
  let speed = 0, i = 0;
  for (; i < 100 && !heard(events, 'riders/reaches'); i++) events.push(...run(g, 0.4, driver('river', 26))), (speed += truck.speed);
  // On the average of the way until he reaches her: for the corner by the river one has to brake, and that is where they get him.
  assert.ok(speed / i > 20, String(speed / i));
  assert.ok(heard(events, 'riders/reaches'));
  assert.ok(events.some((e) => e.type === 'line' && e.id.includes('Brake')));
  // Whether he gets her is up to the driving. If he does, she is the goal.
  g.s.counters.her = 2;
  Object.assign(g.s.counters, { 'her/by': 0, 'her/at': 100, 'her/lane': 0, 'her/pace': 12, 'her/since': g.s.time });
  run(g, 1 / 30);
  assert.equal(g.s.objective!.goal, 'Get her back');
});
test('it is over when she is home and one of you is with her', () => {
  const { g, truck } = owned('gold'), p = g.s.players[0], [x, , z] = areas.porch.center;
  g.s.counters.rival = 0;
  put(g, truck, 'out', 200);
  Object.assign(g.s.counters, { lid: 1, knock: 1, her: 1, 'her/car': truck.id });
  p.vehicle = null;
  truck.occupants.length = 0;
  truck.position = [x, 0, z];
  truck.speed = 0;
  p.position = [x + 40, 0, z];
  run(g, 1);
  assert.equal(g.mission.acts![g.s.step].id, 'gold');
  p.position = [x + 5, 0, z];
  run(g, 0.3);
  assert.equal(g.mission.acts![g.s.step].id, 'porch');
});

/** Somebody is on their truck at that point of the thieves' way, long after the theft. */
function riding(at: number, wood: typeof structures) {
  const { g, truck, car } = chase(wood), t = track(IN);
  exit(g, g.s.players[0]);
  car.position = [0, 0, 0];
  [truck.position, truck.yaw, truck.speed] = [[t.x[at], 0, t.z[at]], Math.atan2(t.x[at] - t.x[at + 1], t.z[at] - t.z[at + 1]), 14];
  g.s.counters['truck/at'] = at;
  sit(g, truck);
  return { g, truck, t };
}
const bark = join(import.meta.dirname, '../../assets/built/vegetation/trunks.bin');
test('the thief swings between the three trees on the grass with room for the whole truck, whenever he comes', { skip: !existsSync(bark) }, () => {
  const b = readFileSync(bark), t = track(IN), h = handling.pickup, trees: number[][] = [];
  for (let i = 0; i < Math.floor((b.length - 16) / 24); i++) {
    const [x, , z, r] = [0, 1, 2, 3].map((k) => b.readFloatLE(16 + i * 24 + k * 4));
    if (r > 0.05 && Array.from({ length: 150 }, (_, k) => 890 + k).some((n) => Math.hypot(t.x[n] - x, t.z[n] - z) < 6)) trees.push([x, z, r]);
  }
  assert.ok(trees.length >= 3);
  // He sways, so it matters when he gets there. Nose and tail swing out in the bend: the whole box counts, not the line of its middle.
  for (const from of [900, 912, 924, 936, 948, 957]) {
    const { g, truck } = riding(from, []);
    let least = 99, where = '';
    // Sixteen seconds and not fifteen: on tyres he takes the bends there at 8 m/s² to the side, without them it was up to 17.
    for (let k = 0; k < 480 && g.s.counters['truck/at'] < 1040; k++) {
      run(g, 1 / 30);
      const c = Math.cos(truck.yaw), s = Math.sin(truck.yaw);
      for (const [x, z, r] of trees) {
        const dx = x - truck.position[0], dz = z - truck.position[2], gap = Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - h.width), Math.max(0, Math.abs(dx * s + dz * c) - h.length)) - r;
        if (gap < least) [least, where] = [gap, `${x.toFixed(1)}, ${z.toFixed(1)}`];
      }
    }
    assert.ok(g.s.counters['truck/at'] >= 1040, `from ${from} he only comes to ${g.s.counters['truck/at']}`);
    assert.ok(least > 0.6, `from ${from}: ${least.toFixed(2)} m to the trunk at ${where}`);
  }
});
test('with somebody on the bed the thief passes all four wagons on the free side, whenever he comes, and stops at the garage', () => {
  // The town lies lower than this plain, and its wagons with it.
  const wood = structures.map((b) => ({ ...b, min: [b.min[0], -1, b.min[2]] as Vec3, max: [b.max[0], 4, b.max[2]] as Vec3, panels: b.panels.map((p) => ({ ...p, center: [p.center[0], 1.05, p.center[2]] as Vec3 })) }));
  // He sways from side to side, so it matters when he gets there.
  for (const from of [240, 246, 252, 258]) {
    const { g, truck } = riding(from, wood), id = () => g.mission.acts![g.s.step].id;
    let slowest = 99, where = 0, seconds = 0;
    for (; seconds < 110 && id() === 'chase'; seconds += 0.1) {
      run(g, 0.1);
      const at = g.s.counters['truck/at'];
      if (seconds > 2 && at < track(IN).x.length - 40 && truck.speed < slowest) [slowest, where] = [truck.speed, at];
    }
    assert.equal(id(), 'garage');
    // On tyres he takes every bend at what they hold, and needs 91 s alone on the road (measured, 31 December). Without them it was less than 85.
    assert.ok(seconds < 95, `from ${from} he needs ${seconds.toFixed(0)} s`);
    assert.ok(slowest > 6, `from ${from} he only does ${slowest.toFixed(1)} at ${where}`);
  }
});
test('a truck that hangs with you on it does not hang for ever', () => {
  const at = OFF + 30, t = track(IN), yaw = Math.atan2(t.x[at] - t.x[at + 1], t.z[at] - t.z[at + 1]);
  const post: typeof structures = [{ ...structures[0], id: WALL + 90, min: [t.x[at] - 3, -1, t.z[at] - 3], max: [t.x[at] + 3, 3, t.z[at] + 3], panels: [{ ...structures[0].panels[0], center: [t.x[at], 1, t.z[at]], half: [1.5, 1, 0.1], yaw }] }];
  const { g, truck } = riding(OFF, post);
  let hung = 0;
  for (let k = 0; k < 120 && g.s.counters['truck/at'] < at + 20; k++) { run(g, 0.1); hung = Math.max(hung, g.s.counters['truck/hangs'] ?? 0); }
  assert.ok(hung > 30, 'the post has stopped him');
  assert.ok(g.s.counters['truck/at'] >= at + 20 && truck.health > 0, 'and he is past it');
});

test('whoever shoots at the thief at the wheel sees that it is no use: sparks, he ducks, and the bed answers', () => {
  const { g, truck, car } = chase(), v = g.s.army.view, p = g.s.players[0], events: SimEvent[] = [];
  const on = (slot: number) => { for (let i = 0; i < v.count; i++) if (g.s.army.hp[i] > 0 && g.s.counters['on/' + v.id[i]] === truck.id + 1 && g.s.counters[`on/${v.id[i]}/s`] === slot) return i; return -1; };
  // The men on the bed need four seconds until they have a hand free.
  run(g, 3);
  // Out of the car far away from them: whoever steps out beside a moving truck lands on it.
  car.position = [0, 0, 0];
  car.speed = 0;
  exit(g, p);
  run(g, 0.1);
  assert.equal(p.vehicle, null);
  const wheel = on(0), id = v.id[wheel];
  assert.ok(wheel >= 0 && on(1) >= 0, 'one drives and one stands on the bed');
  let low = 0, first = -1, aims = -1;
  for (let t = 0; t < 150; t++) {
    // From the front, past the hood: nobody stands between them there.
    const s = Math.sin(truck.yaw), k = Math.cos(truck.yaw), at: Vec3 = [truck.position[0] - s * 15 - k * 6, 0, truck.position[2] - k * 15 + s * 6];
    p.position = at;
    const dx = v.x[on(0)] - at[0], dz = v.z[on(0)] - at[2], up = v.y[on(0)] + 1.2 - (at[1] + 1.55);
    const now = run(g, 1 / 30, () => ({ yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(up, Math.hypot(dx, dz)), buttons: t < 60 && t % 6 < 3 ? Button.fire : 0 }));
    events.push(...now);
    if (first < 0 && heard(now, 'crew/ducks')) first = t;
    if (first >= 0 && aims < 0 && heard(now, 'crew/aims')) aims = t;
    if (v.anim[on(0)] === anim.cower) low++;
  }
  assert.ok(first >= 0, 'he has been hit');
  assert.ok(events.some((e) => e.type === 'impact' && e.surface === 'metal') && !events.some((e) => e.type === 'soldierHit' && e.soldier === id), 'sparks and no blood');
  assert.ok(low >= 40 && low < 140, `his head is down for ${low} ticks, and comes up again`);
  assert.ok(events.some((e) => e.type === 'rangedWarning' && e.player === 0 && e.unit === UNITS[v.unit[on(1)]] && e.ticks === 26), 'whoever he aims at is told by glint and sound');
  assert.ok(aims >= 0 && aims - first <= 1, `and somebody on the bed aims at once, not ${aims - first} ticks later`);
});

test('on the way home the mark never leads through the house at a corner, however near she is', () => {
  const g = start('run'), t = track(roads.home), p = g.s.players[0], n = nearest(t, -476, 724);
  run(g, 0.2);
  exit(g, p);
  g.s.counters['garage/back'] = 1;
  // He comes down Comanche, and she is round the corner on Hopkins: 34 m of street, 24 m through the house.
  p.position = [t.x[n - 9], 0, t.z[n - 9]];
  const off = (at: readonly number[]) => { const k = nearest(t, at[0], at[2]); return Math.hypot(t.x[k] - at[0], t.z[k] - at[2]); };
  const mark = lane(g.runtime as never, [t.x[n + 8], 0, t.z[n + 8]]), half = [(mark[0] + p.position[0]) / 2, 0, (mark[2] + p.position[2]) / 2];
  assert.ok(off(mark) < 3 && off(half) < 3, `the straight line there is ${off(half).toFixed(1)} m off the street`);
  // On the straight part it goes to her, wherever she stands.
  p.position = [t.x[n + 12], 0, t.z[n + 12]];
  const she: Vec3 = [t.x[n + 32] + 2, 0, t.z[n + 32]];
  assert.deepEqual(lane(g.runtime as never, she), she);
});
test('a rider stays behind you when the street gets another name', () => {
  const { g, truck } = pursued('bed', 0, 1), v = g.s.army.view, c = g.s.counters;
  const id = [...v.id.subarray(0, v.count)].find((q, i) => g.s.army.hp[i] > 0 && c['ride/' + q] !== undefined && c['ride/' + q + '/gap'] !== undefined)!;
  assert.ok(id !== undefined && truck.health > 0);
  const gap = c[`ride/${id}/gap`];
  // The numbers of another street, on which he would be half a mile away.
  c[`ride/${id}/n`] = 99;
  c[`ride/${id}/at`] = 5;
  run(g, 1 / 30);
  assert.ok(Math.abs(c[`ride/${id}/gap`] - gap) < 3, `${gap} points behind, and now ${c[`ride/${id}/gap`]}`);
});

test('no crossbows beside the street where they would have the back of whoever works at the chain', () => {
  const t = track(roads.home), end = nearest(t, areas.wall.center[0], areas.wall.center[2]), wall = areas.wall.center;
  const bows = (from: number, n: number) => {
    const { g, truck } = owned();
    const a = g.s.army, v = a.view;
    for (let i = 0; i < v.count; i++) a.hp[i] = 0;
    truck.position = [t.x[from], g.world.groundHeight(t.x[from], t.z[from], 40), t.z[from]];
    truck.yaw = Math.atan2(t.x[from] - t.x[from + 1], t.z[from] - t.z[from + 1]);
    truck.speed = 12;
    g.s.counters['garage/back'] = 1;
    for (const key of Object.keys(g.s.counters)) if (key.startsWith('ahead/')) delete g.s.counters[key];
    g.s.counters['ahead/n'] = n;
    const old = new Set([...v.id.subarray(0, v.count)]);
    for (let i = 0; i < 12; i++) { truck.speed = 12; g.tick(); }
    return [...v.id.subarray(0, v.count)].map((id, i) => [id, i]).filter(([id, i]) => !old.has(id) && [unit.crossbowman, unit.pavise].includes(v.unit[i] as never)).map(([, i]) => Math.hypot(v.x[i] - wall[0], v.z[i] - wall[2]));
  };
  let far = 0;
  for (let n = 1; n < 6; n++) {
    for (const d of bows(end - 62 - 30, n)) assert.ok(d >= NO_BOWS, `one stands ${d.toFixed(0)} m from the wall`);
    far += bows(end - 62 - 250, n).length;
  }
  assert.ok(far > 0, 'farther away they still stand there');
});
test('whoever comes out of the garage half beaten gets his breath back before the way home', () => {
  const g = start('run', true), p = g.s.players[0];
  p.health = 27;
  g.tick();
  g.tick();
  assert.ok(p.health >= 75, String(p.health));
});
test('on a street that climbs they stand ahead of you as well, and riders come up it behind you', () => {
  const { g, truck } = owned(), t = track(roads.home), from = 300, a = g.s.army, v = a.view;
  // Eighteen metres in a hundred, as on Lindsey Street. Whoever asks for the ground from below the ground does not find it.
  const y = (x: number, z: number) => nearest(t, x, z) * 0.36;
  g.world.groundHeight = (x: number, z: number, top = 1e9) => (y(x, z) <= top ? y(x, z) : -50);
  for (let i = 0; i < v.count; i++) a.hp[i] = 0;
  const old = new Set([...v.id.subarray(0, v.count)]);
  g.s.counters['garage/back'] = 1;
  g.s.counters.lid = 1;
  g.s.counters['pack/next'] = 0;
  for (const key of Object.keys(g.s.counters)) if (key.startsWith('ahead/')) delete g.s.counters[key];
  for (let i = 0; i < 12; i++) {
    [truck.position, truck.yaw, truck.speed] = [[t.x[from], y(t.x[from], t.z[from]), t.z[from]], Math.atan2(t.x[from] - t.x[from + 1], t.z[from] - t.z[from + 1]), 12];
    g.tick();
  }
  const now = [...v.id.subarray(0, v.count)].map((id, i) => [id, i]).filter(([id]) => !old.has(id)).map(([, i]) => ({ who: a.groups[a.group[i]], at: nearest(t, v.x[i], v.z[i]) }));
  assert.ok(now.some((m) => m.who === 'street' && m.at > from + 50), 'nobody ahead');
  assert.ok(now.some((m) => m.who === 'pack' && m.at < from - 15), 'nobody behind');
});
test('whoever stands in the street on the way home and gets no farther is looked for, but not for ever', () => {
  const { g } = owned(), p = g.s.players[0], t = track(roads.home), a = g.s.army, v = a.view;
  exit(g, p);
  for (const car of g.s.vehicles) car.position = [t.x[300] + 300, 0, t.z[300]];
  g.s.counters.lifts = 6;
  let came = 0, first = 0;
  for (let k = 0; k < 90 * 30; k++) {
    [p.position, p.health] = [[t.x[300], 0, t.z[300]], 100];
    for (let i = 0; i < v.count; i++) if (a.groups[a.group[i]] === 'street') a.hp[i] = 0;
    const { events } = g.tick();
    if (!heard(events, 'riders/horn')) continue;
    came++;
    first ||= k / 30;
    const mine = [...Array(v.count).keys()].filter((i) => a.hp[i] > 0 && a.groups[a.group[i]] === 'pack');
    assert.equal(mine.length, 1, 'alone it is one');
    assert.equal(v.pose[mine[0]], 0, 'and he takes part at once');
    // He is shot, and it is quiet again.
    for (const i of mine) a.hp[i] = 0;
  }
  assert.ok(first > 5 && first < 15, `the first after ${first.toFixed(0)} s`);
  assert.equal(came, 3);
});
test('while somebody drives, the goal stays on her until she sits in the car, also when she already runs after it', () => {
  const { g, truck } = owned(), t = track(roads.home), n = 300;
  g.s.counters.lid = 1;
  g.s.counters['garage/back'] = 1;
  g.s.counters.her = 3;
  g.s.counters['her/safe'] = 1e9;
  put(g, truck, 'home', n, 0, 8);
  g.runtime.act({ person: 'ybarra', kind: 'neighbour', at: [t.x[n - 10], 0, t.z[n - 10]] });
  g.runtime.act({ person: 'ybarra', mode: 'follow', player: 0 });
  run(g, 0.2);
  assert.equal(g.s.people.find((h) => h.id === 'ybarra')!.mode, 'follow');
  const to = g.s.objective!.target!, she = g.s.people.find((h) => h.id === 'ybarra')!.position;
  assert.ok(Math.hypot(to[0] - she[0], to[2] - she[2]) < 6, `the goal is ${Math.hypot(to[0] - she[0], to[2] - she[2]).toFixed(0)} m from her`);
});
test('back to the street the goal does not lead through a garden wall', () => {
  const t = track(roads.home), n = 300, dx = t.x[n + 1] - t.x[n], dz = t.z[n + 1] - t.z[n], d = Math.hypot(dx, dz), yaw = Math.atan2(-dz, dx);
  // Six metres beside the middle of the street, ten metres long, and he stands behind it.
  const at = (side: number, fore = 0): Vec3 => [t.x[n] - (dz / d) * side + (dx / d) * fore, 0, t.z[n] + (dx / d) * side + (dz / d) * fore], [x, , z] = at(6);
  const wood: typeof structures = [{ ...structures[0], id: WALL + 90, min: [x - 9, -1, z - 9], max: [x + 9, 3, z + 9], panels: [{ ...structures[0].panels[0], center: [x, 1, z], half: [5, 1, 0.1], yaw }] }];
  const g = start('run', true, wood), p = g.s.players[0];
  run(g, 0.2);
  exit(g, p);
  g.s.counters['garage/back'] = 1;
  p.position = at(9);
  const to = lane(g.runtime as never, [t.x[n + 200], 0, t.z[n + 200]]);
  assert.ok(nearest(t, to[0], to[2]) < n + 30, 'it leads back to the street first');
  for (let u = 0; u <= 1; u += 0.02) {
    const q = [p.position[0] + (to[0] - p.position[0]) * u, 0, p.position[2] + (to[2] - p.position[2]) * u];
    assert.ok(!g.world.blocked(q[0], 0.5, q[2], 0.4, 0.8), `blocked after ${(u * 100).toFixed(0)} % of the way`);
  }
});
test('four people break more cars than one, so more of them are left at the corner', () => {
  for (const [crew, comes] of [[1, false], [4, true]] as const) {
    const mission = { ...mile, structures: [], acts: mile.acts!.map((a) => ({ ...a, pressure: undefined })) };
    const g = new Game({ seed: 5, mission: mission.id, players: ['raghav', 'aadin', 'mohit', 'dhruv'].slice(0, crew).map((character, id) => ({ id, name: '', character })) } as never, { mission, capacity: 600 }), t = track(roads.home);
    g.s.next = 'run';
    g.tick();
    for (const v of g.s.vehicles) v.health = 0;
    g.s.counters.lifts = 6;
    let horn = false;
    for (let k = 0; k < 6 * 30; k++) {
      for (const p of g.s.players) [p.vehicle, p.position, p.health] = [null, [t.x[300] + p.id, 0, t.z[300]], 100];
      horn ||= heard(g.tick().events, 'lift/horn');
    }
    assert.equal(horn, comes, `${crew} of them`);
  }
});
test('a cask goes over their tailgate when somebody walks up to the stalled truck, and when they jump the kerb with you on it', () => {
  const casks = (g: Game) => g.s.counters.barrels ?? 0;
  // On foot: from behind, and once.
  const { g, truck, car } = chase(), p = g.s.players[0];
  g.s.counters.barrels = 0;
  exit(g, p);
  car.position = [truck.position[0] + 400, 0, truck.position[2]];
  g.s.counters.lifts = 6;
  const back = (metres: number) => () => { p.position = [truck.position[0] + Math.sin(truck.yaw) * metres, 0, truck.position[2] + Math.cos(truck.yaw) * metres]; return {}; };
  assert.ok(heard(run(g, 14, back(60)), 'crew/stalls'));
  run(g, 3, back(60));
  assert.equal(casks(g), 0);
  const events = run(g, 4, back(17));
  assert.ok(heard(events, 'crew/misses') && heard(events, 'cask/1/gone'));
  run(g, 6, back(17));
  assert.equal(casks(g), 1);
  // Riding along: where the street ends and the lawns begin.
  const ride = riding(OFF - 12, []);
  ride.g.s.counters.barrels = 3;
  const jump = run(ride.g, 4);
  assert.ok(heard(jump, 'crew/misses') && jump.some((e) => e.type === 'line'), 'and it was the last one');
  assert.equal(casks(ride.g), 4);
  // Nothing left, nothing falls.
  const none = riding(OFF - 12, []);
  none.g.s.counters.barrels = 4;
  assert.ok(!heard(run(none.g, 4), 'crew/misses'));
});
