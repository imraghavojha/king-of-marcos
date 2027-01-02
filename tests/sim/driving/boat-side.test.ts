// From the shore or the water into a boat: over its side with his hands. He used to be put to its helm and rose through its bottom.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Button as B, type Vec3 } from '../../../src/shared/types.ts';
import { Game } from '../../../src/sim/index.ts';
import { arena, building, config, wall } from '../arenas.ts';

for (const [name, at] of Object.entries({ 'its left side': [-2.6, 0, 0.5], 'its right side': [2.7, 0, -1], 'slantwise behind it': [2.4, 0, 2.6], 'close to it': [-1.9, 0, -2] }) as [string, Vec3][])
  for (const yaw of [0, 2.2]) test(`into a boat from ${name}, turned by ${yaw}: over the side and not through it`, () => {
    const s = Math.sin(yaw), c = Math.cos(yaw), out = (x: number, z: number): Vec3 => [x * c + z * s, 0, z * c - x * s];
    const g = new Game(config(3, 1), { mission: arena({ start: out(at[0], at[2]), setup: [{ vehicle: 'glassBoat', at: [0, 0, 0], yaw }] } as never) }), p = g.s.players[0], v = g.s.vehicles[0];
    let seq = 0, leap = 0, top = 0, through = 0, ticks = 0, over = 0, way = 0, last: Vec3 = [...p.position];
    const tick = (buttons = 0) => { g.input(0, { seq: ++seq, buttons, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0 }); g.tick(); };
    for (let t = 0; t < 5; t++) tick();
    assert.equal(p.use, 'drive');
    for (; ticks < 200 && p.vehicle === null; ticks++) {
      last = [...p.position]; tick(ticks ? 0 : B.use);
      if (p.vehicle !== null) break;
      leap = Math.max(leap, Math.hypot(...p.position.map((q, i) => q - last[i])));
      top = Math.max(top, p.position[1] - v.position[1]);
      const x = p.position[0] - v.position[0], z = p.position[2] - v.position[2], right = Math.abs(x * c - z * s), ahead = Math.abs(x * s + z * c);
      if (right < 1.4 && ahead < 4.6 && p.position[1] < v.position[1] + 0.3) through++;
      if (!over && p.deck === v.id) { over = ticks; way = Math.hypot(p.position[0] - v.position[0] + 0.55 * c + 2.55 * s, p.position[2] - v.position[2] - 0.55 * s + 2.55 * c); }
    }
    assert.equal(p.vehicle, 0, `after ${ticks} ticks at ${p.position}, ${p.stance}`);
    // He was at the wheel in the instant he was over the side. Now he goes there along the deck, at three metres a second or faster.
    assert.ok(ticks - over < 15 + way * 10, `${ticks - over} ticks for ${way.toFixed(1)} m of deck`);
    assert.ok(over > 10 && over < 75 && leap < 0.3 && top > 0.6 && !through, `${over} ticks, ${leap.toFixed(2)} m in one, ${top.toFixed(2)} m up, ${through} in the hull`);
  });

// "Get in" was shown and the key did nothing, wherever his shoulder was against her: he was sent round her end and never got there, or tried to climb with his chest at her side. 72 of 420 places.
test('into a boat from right against its side, along the whole of it: where the mark offers it the key brings him to its helm', () => {
  const failed: string[] = []; let offered = 0;
  for (const right of [1.6, 1.7, 1.82]) for (const side of [1, -1]) for (const z of [-3.5, -2.5, 0, 2.5, 3.5]) {
    const g = new Game(config(3, 1), { mission: arena({ start: [right * side, 0, z], setup: [{ vehicle: 'glassBoat', at: [0, 0, 0], yaw: 0 }] } as never) }), p = g.s.players[0];
    let seq = 0; const tick = (buttons = 0) => { g.input(0, { seq: ++seq, buttons, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0 }); g.tick(); };
    for (let t = 0; t < 8; t++) tick();
    if (p.use !== 'drive') continue;
    offered++;
    for (let t = 0; t < 260 && p.vehicle === null; t++) tick(t ? 0 : B.use);
    if (p.vehicle === null) failed.push(`${right * side} beside, ${z} along it: ${p.stance} at ${p.position.map((q) => q.toFixed(2))}`);
  }
  assert.ok(offered >= 24, `offered at ${offered} of 30`); assert.deepEqual(failed, []);
});

// A player who had never seen the game waded at the side of the boat of mission 5, and stood in the middle of it with his legs under its boards. It had no body for people.
for (const run of [0, B.sprint]) test(`${run ? 'at a run' : 'on foot'}, wading into it from twelve sides: nobody gets into the hull`, () => {
  for (let k = 0; k < 12; k++) {
    const t = (k / 12) * 2 * Math.PI + 0.1, g = new Game(config(3, 1), { mission: arena({ start: [Math.sin(t) * 7, 0, Math.cos(t) * 7], setup: [{ vehicle: 'glassBoat', at: [0, 0, 0], yaw: 0.7 }] } as never) }), p = g.s.players[0], v = g.s.vehicles[0];
    let deep = 0;
    for (let i = 0; i < 90; i++) {
      // Its bottom rests on nothing here: it is held where it would float over a bed 0.8 m below it.
      v.position[0] = v.position[2] = 0; v.position[1] = 0.8; v.velocity.fill(0);
      g.input(0, { seq: i + 1, buttons: run, moveX: 0, moveY: 1, yaw: Math.atan2(p.position[0], p.position[2]), pitch: 0, weaponSlot: 0 }); g.tick();
      const s = Math.sin(v.yaw), c = Math.cos(v.yaw), side = Math.abs(p.position[0] * c - p.position[2] * s), end = Math.abs(p.position[0] * s + p.position[2] * c);
      if (p.position[1] < v.position[1] - 0.12) deep = Math.max(deep, Math.min(1.5 - side, 3.1 - end));
    }
    assert.ok(deep <= 0, `from side ${k} his middle is ${deep.toFixed(2)} m inside, at ${p.position.map((q) => q.toFixed(2))}`);
  }
});
test('on its deck one walks to the bow and no further, and off it over the side and the open stern', () => {
  for (const [name, turn] of [['bow', 0], ['stern', Math.PI], ['side', Math.PI / 2]] as const) {
    const g = new Game(config(3, 1), { mission: arena({ start: [0, 1.25, 0], setup: [{ vehicle: 'glassBoat', at: [0, 0, 0], yaw: 0 }] } as never) }), p = g.s.players[0], v = g.s.vehicles[0];
    let most = 0, last = 0;
    for (let i = 0; i < 120; i++) {
      v.position[0] = v.position[2] = 0; v.position[1] = 0.8; v.velocity.fill(0);
      if (!i) { p.position = [0, 1.25, 0]; p.vehicle = null; p.deck = v.id; }
      g.input(0, { seq: i + 1, buttons: 0, moveX: 0, moveY: i < 5 ? 0 : 1, yaw: turn, pitch: 0, weaponSlot: 0 }); g.tick();
      most = Math.max(most, Math.abs(p.position[2])); if (p.deck === v.id) last = Math.abs(p.position[2]);
    }
    if (name === 'side') assert.ok(Math.abs(p.position[0]) > 2 && p.position[1] < 0.1, `over the side: he is at ${p.position.map((q) => q.toFixed(2))}`);
    else if (name === 'stern') assert.ok(last > 4.4 && p.position[2] > 5 && p.position[1] < 0.1, `over the stern: on the deck as far as ${last.toFixed(2)} m, then at ${p.position.map((q) => q.toFixed(2))}`);
    else assert.ok(p.deck === v.id && most > 2.6 && most < 3.2 && Math.abs(p.position[1] - 1.25) < 0.02, `${name}: ${most.toFixed(2)} m from the middle, at ${p.position.map((q) => q.toFixed(2))}, deck ${p.deck}`);
  }
});

// Where no way leads over its side the key used to take him to the helm all the same, in one tick, through the hull: from under it, and from beside one that glides past.
for (const [name, at, speed] of [['under the hull', [0.3, 0, 0.4], 0], ['under its bow', [0, 0, -2.6], 0], ['beside it while it glides past at 2.5 m/s', [-2.3, 0, 0], 2.5]] as [string, Vec3, number][])
  test(`${name}: the key does not put him at the helm`, () => {
    const g = new Game(config(3, 1), { mission: arena({ start: [9, 0, 9], setup: [{ vehicle: 'glassBoat', at: [0, 0, 0], yaw: 0 }] } as never) }), p = g.s.players[0], v = g.s.vehicles[0];
    let offered = 0, before = [...p.position];
    for (let i = 0; i < 24; i++) {
      v.position = [0, 0.8, 0]; v.velocity = [0, 0, -speed]; v.speed = speed;
      if (i < 12) { p.position = [...at]; p.velocity = [0, 0, 0]; }
      before = [...p.position];
      g.input(0, { seq: i + 1, buttons: i === 6 ? B.use : 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0 }); g.tick();
      if (i < 12 && p.use === 'drive') offered++;
      assert.equal(p.vehicle, null, `tick ${i}: from ${before.map((q) => q.toFixed(2))} he is at its helm, ${p.position.map((q) => q.toFixed(2))}`);
    }
    assert.equal(offered, 0, `offered for ${offered} ticks`);
  });
test('something low stands between him and its side: he stays where he is, and is not at its helm', () => {
  const g = new Game(config(3, 1), { mission: arena({ start: [-3.1, 0, 1], structures: [building(wall([-2.6, 0.45, 1], [0.05, 0.45, 2.5]))], setup: [{ vehicle: 'glassBoat', at: [0, 0, 0], yaw: 0 }] } as never) }), p = g.s.players[0], v = g.s.vehicles[0];
  let most = 0, tried = false;
  for (let i = 0; i < 90; i++) {
    v.position = [0, 0.8, 0]; v.velocity.fill(0); const was = [...p.position];
    g.input(0, { seq: i + 1, buttons: i === 6 ? B.use : 0, moveX: 0, moveY: 0, yaw: -Math.PI / 2, pitch: 0, weaponSlot: 0 }); g.tick();
    tried ||= !!p.boards; most = Math.max(most, Math.hypot(...p.position.map((q, k) => q - was[k])));
  }
  assert.ok(tried, 'he never tried'); assert.ok(most < 0.4, `${most.toFixed(2)} m in one tick, vehicle ${p.vehicle}`);
});
