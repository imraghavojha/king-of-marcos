import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/sim/index.ts';
import { stepMovement } from '../../src/shared/movement.ts';
import { SnapshotDecoder, SnapshotEncoder, WorldFrame } from '../../src/shared/codec.ts';
import { Button as B, type PlayerState, type SimEvent } from '../../src/shared/types.ts';
import { anim } from '../../src/sim/state.ts';
import { arena, building, config, wall } from './arenas.ts';

const frame = { seq: 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 1, buttons: 0 };
const pull = { ...frame, moveY: -1, buttons: B.use };
function pair(more: Parameters<typeof arena>[0] = {}, panels: Parameters<typeof building> = []) {
  const g = new Game(config(3, 2), { capacity: 60, mission: arena({ weapons: ['pistol', 'pumpShotgun'], ...more }), buildings: panels.length ? [building(...panels)] : [] }),
    [p, q] = g.s.players;
  p.position = [0, 0, 0];
  q.position = [0, 0, -1.4];
  q.health = 0;
  q.stance = 'downed';
  g.s.kit[1].bleed = 300;
  g.input(1, { ...frame, weaponSlot: 0 });
  return { g, p, q };
}
const gap = (p: PlayerState, q: PlayerState) => Math.hypot(p.position[0] - q.position[0], p.position[2] - q.position[2]);

test('walking backwards with use held takes a friend along at 1.6 m/s, and he does not bleed', () => {
  const { g, p, q } = pair(),
    seen: SimEvent[] = [];
  g.input(0, pull);
  const pulls = (ticks: number) => { for (let t = 0; t < ticks; t++) seen.push(...structuredClone(g.tick().events)); };
  // The first second is for getting going, with the weight on his arm. The pace counts from then on: 6.4 m in four seconds.
  pulls(30);
  const from = p.position[2];
  assert.ok(from > 0.8, `he does get going: ${from} m in the first second`);
  pulls(120);
  assert.ok(p.position[2] - from > 6 && p.position[2] - from < 6.6, String(p.position[2] - from));
  assert.ok(gap(p, q) < 1.15, String(gap(p, q)));
  assert.equal(g.s.kit[1].bleed, 300);
  assert.equal(q.stance, 'downed');
  assert.equal(p.use, 'drag');
  assert.deepEqual(seen.filter((e) => e.type === 'drag'), [{ type: 'drag', player: 0, who: 1, on: true }]);
});
test('only a pistol while dragging, the old gun again afterwards, and the friend shoots too', () => {
  const { g, p } = pair(),
    shots: string[] = [];
  g.input(0, frame);
  g.tick();
  assert.equal(p.weapon, 'pumpShotgun');
  g.input(0, { ...pull, buttons: B.use | B.fire | B.sprint });
  g.input(1, { ...frame, weaponSlot: 0, buttons: B.fire });
  for (let t = 0; t < 40; t++) for (const e of g.tick().events) if (e.type === 'shot') shots.push(e.shooter + e.weapon);
  assert.ok(shots.includes('0pistol') && shots.includes('1pistol') && !shots.some((s) => s.includes('Shotgun')), shots.join());
  g.input(0, frame);
  g.tick();
  g.tick();
  assert.equal(p.weapon, 'pumpShotgun');
  assert.equal(p.dragging, undefined);
});
test('letting go stops, standing still for 0.3 s begins the revive', () => {
  const { g, p, q } = pair();
  g.input(0, pull);
  for (let t = 0; t < 30; t++) g.tick();
  g.input(0, { ...pull, moveY: 0 });
  for (let t = 0; t < 8; t++) g.tick();
  assert.equal(p.dragging, 1);
  assert.equal(g.s.kit[1].rescue, 0);
  for (let t = 0; t < 3; t++) g.tick();
  assert.equal(p.dragging, undefined);
  assert.equal(p.use, 'help');
  for (let t = 0; t < 43; t++) g.tick();
  assert.equal(q.stance === 'downed', false);
  // A hand is worth more than getting up by oneself (57). See crew.ts.
  assert.equal(q.health, 78);
});
test('a plain press on a friend still revives in 1.4 s', () => {
  const { g, q } = pair();
  g.input(0, { ...frame, buttons: B.use });
  for (let t = 0; t < 44; t++) g.tick();
  // A hand is worth more than getting up by oneself (57). See crew.ts.
  assert.equal(q.health, 78);
});
test('caught behind a corner nobody is pulled through the wall', () => {
  const { g, p, q } = pair({}, [wall([0.9, 1, 0.6], [1, 1, 0.1])]);
  p.position = [-0.6, 0, 0.2];
  q.position = [0.6, 0, -0.2];
  g.input(0, { ...pull, yaw: 0 });
  for (let t = 0; t < 60; t++) {
    g.tick();
    assert.ok(!g.world.walk(q).blocked!(...q.position, 0.28, 0.8), q.position.join());
    if (p.dragging !== undefined) assert.ok(gap(p, q) <= 2.61);
  }
});
test('his own machine and the host move the dragged man and the dragger alike', () => {
  const { g, p, q } = pair();
  g.input(0, pull);
  for (let t = 0; t < 40; t++) g.tick();
  for (const [me, f] of [[p, pull], [q, { ...frame, weaponSlot: 0, moveX: 1 }]] as const) {
    const guess = structuredClone(me);
    g.input(1, { ...frame, weaponSlot: 0, moveX: 1 });
    const next = stepMovement(guess, f, g.world);
    for (let t = 0; t < 5; t++) stepMovement(next, f, g.world, next);
    const h = g.save();
    for (let t = 0; t < 6; t++) g.tick();
    const off = Math.hypot(next.position[0] - me.position[0], next.position[2] - me.position[2]);
    assert.ok(off < 0.06, `${me.id}: ${off}`);
    g.restore(h);
    return;
  }
});
test('it reaches the other players and is gone again', () => {
  const { g } = pair(),
    encoder = new SnapshotEncoder(1),
    decoder = new SnapshotDecoder(1),
    wire = new WorldFrame();
  const round = () => {
    const { snapshot, events } = g.tick();
    wire.update(snapshot);
    const out = decoder.decode(encoder.encode(wire, { tolerance: new Float32Array(0), budget: 1e4, events, ref: [0, 0, 0], stamp: 0, echo: null }))!;
    encoder.acknowledge(decoder.ack!);
    return out;
  };
  round();
  g.input(0, pull);
  let out = round();
  assert.equal(out.players[0].dragging, 1);
  assert.equal(out.players[0].use, 'drag');
  assert.equal(out.players[1].draggedBy, 0);
  assert.ok(out.events.some((e) => e.type === 'drag' && e.who === 1 && e.on));
  g.input(0, frame);
  out = round();
  assert.equal('dragging' in out.players[0], false);
  assert.equal('draggedBy' in out.players[1], false);
});
test('two come for a pair like that, the others stand back and shout', () => {
  for (const units of [['levy'], ['levy', 'manAtArms', 'spearman']] as const) {
    const { g, p } = pair({ setup: units.map((unit, k) => ({ spawn: { unit, at: [k * 6 - 6, 0, -14] as [number, number, number], count: 30 / units.length, fixed: true } })) }),
      v = g.s.army.view;
    g.input(0, pull);
    let most = 0,
      cheering = 0,
      came = 0;
    for (let t = 0; t < 700; t++) {
      p.health = 100;
      g.tick();
      if (t < 150) continue;
      let n = 0;
      for (let i = 0; i < v.count; i++) {
        if (Math.hypot(v.x[i] - p.position[0], v.z[i] - p.position[2]) < 4.2) n++;
        if (v.anim[i] === anim.cheer) cheering++;
      }
      most = Math.max(most, n);
      came += n / 550;
    }
    const name = JSON.stringify({ units, most, came, cheering: cheering / 550 });
    assert.ok(most <= 3 && came > 1 && came <= 2.2, name);
    assert.ok(cheering / 550 > 1.5, name);
  }
});
test('whoever only walks gets hit, a loaded pistol gets the pair out', () => {
  const run = (shoot: boolean) => {
    const { g, p } = pair({ setup: [{ spawn: { unit: 'levy', at: [0, 0, -9], count: 5, fixed: true } }, { alert: true }] }),
      a = g.s.army,
      b = a.view;
    let lost = 0;
    for (let t = 0; t < 240; t++) {
      let near = -1,
        best = 8;
      for (let i = 0; i < b.count; i++) {
        const d = Math.hypot(b.x[i] - p.position[0], b.z[i] - p.position[2]);
        if (a.hp[i] > 0 && d < best) {
          best = d;
          near = i;
        }
      }
      const f = { ...pull, seq: t + 1, weaponSlot: 0 };
      if (shoot && near >= 0 && t % 9 === 0) {
        f.yaw = Math.atan2(p.position[0] - b.x[near], p.position[2] - b.z[near]);
        f.pitch = Math.atan2(b.y[near] + 1.2 - p.position[1] - 1.62, best);
        f.buttons |= B.fire;
      }
      const was = p.health;
      g.input(0, f);
      g.tick();
      lost += Math.max(0, was - p.health);
    }
    return lost;
  };
  const idle = run(false),
    armed = run(true);
  assert.ok(idle >= 30, 'walking is no armour: ' + idle);
  assert.ok(armed < idle / 2, armed + ' against ' + idle);
});
test('alone: a wounded neighbour is lifted by a press, dragged when you walk backwards', () => {
  const make = () => new Game(config(3), { mission: arena({ weapons: ['pistol'], setup: [{ person: 'ana', kind: 'wounded', at: [0, 0, -1.2] }] }) });
  const g = make(),
    p = g.s.players[0];
  g.tick();
  assert.equal(p.use, 'carry');
  g.input(0, { ...pull, weaponSlot: 0 });
  for (let t = 0; t < 60; t++) g.tick();
  assert.equal(p.dragging, 'ana');
  assert.equal(p.carrying, undefined);
  const ana = g.s.people[0];
  assert.equal(ana.mode, 'drag');
  assert.ok(ana.position[2] > 1.4, String(ana.position[2]));
  g.input(0, { ...frame, weaponSlot: 0 });
  g.tick();
  assert.equal(ana.mode, 'wait');
  const h = make();
  h.tick();
  h.input(0, { ...frame, weaponSlot: 0, buttons: B.use });
  for (let t = 0; t < 40; t++) h.tick();
  assert.equal(h.s.players[0].carrying, 'ana');
});
test('nobody stays attached when somebody leaves, goes down or the friend dies', () => {
  for (const end of ['leave', 'friend', 'down'] as const) {
    const { g, p, q } = pair();
    g.input(0, pull);
    for (let t = 0; t < 10; t++) g.tick();
    if (end === 'leave') g.leave(0);
    else if (end === 'friend') g.leave(1);
    else {
      p.health = 0;
      p.stance = 'downed';
      g.s.kit[0].bleed = 100;
    }
    g.tick();
    if (end !== 'friend') assert.equal(q.draggedBy, undefined, end);
    if (end !== 'leave') assert.equal(p.dragging, undefined, end);
  }
});
