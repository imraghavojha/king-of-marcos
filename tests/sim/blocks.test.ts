import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game, type Mission } from '../../src/sim/index.ts';
import { SnapshotDecoder, SnapshotEncoder, WorldFrame } from '../../src/shared/codec.ts';
import { polygon } from '../../src/sim/region.ts';
import { Button, type SimEvent, type Vec3 } from '../../src/shared/types.ts';
import { arena, building, config, wall } from './arenas.ts';

// Reasons to help each other: src/sim/blocks.ts and groups/nest.ts. Each has to work alone, and better with a friend.
const areas: Mission['areas'] = { yard: polygon([[-40, -60], [40, -60], [40, 40], [-40, 40]], 1.5, 3), there: { center: [0, 0, -12], radius: 2 } };
const yard = (players: number, mission: Partial<Mission>, panels = [wall([38, 1.5, 0], [0.1, 1.5, 2], { health: 1e9 })]) =>
  new Game(config(5, players), { mission: arena({ start: [0, 0, 0], areas, acts: [{ id: 'yard', region: ['yard'], beacon: null, population: [], quiet: true, done: () => false }], ...mission }), buildings: [building(...panels)], capacity: 600 });
let seq = 0;
const hands = (g: Game, id: number, buttons: number, moveX = 0, moveY = 0, yaw = 0) => g.input(id, { seq: ++seq, moveX, moveY, yaw, pitch: 0, weaponSlot: 0, buttons });
const heard = (events: SimEvent[], phase: string) => events.some((e) => e.type === 'mission' && e.phase === phase);

const crate: Partial<Mission> = { props: [{ id: 'safe', at: [0, 0, 0], via: 'use', heavy: { to: 'there' }, actions: [{ signal: 'safe/there' }] }] };
/** They pull it north, walking forward, one on each side. */
function drag(players: number) {
  const g = yard(players, crate);
  g.s.players.forEach((p, i) => (p.position = [i ? 0.9 : -0.9, 0, -1]));
  for (let t = 1; t < 30 * 20; t++) {
    for (const p of g.s.players) hands(g, p.id, Button.use, 0, 1);
    if (heard(g.tick().events, 'safe/there')) return { seconds: t / 30, g };
  }
  return { seconds: Infinity, g };
}
test('a heavy thing: one gets it there, two almost twice as fast, and it can be used once', () => {
  const [one, two] = [drag(1), drag(2)];
  assert.ok(one.seconds < 12, `alone ${one.seconds}`);
  assert.ok(two.seconds < one.seconds * 0.65, `${two.seconds} against ${one.seconds}`);
  for (const { g } of [one, two]) {
    assert.equal(g.s.props[0].active, false);
    assert.ok(g.s.players.every((p) => p.dragging === undefined && p.hands === undefined));
  }
});
test('two who pull against each other do not hold it still: whoever took hold first says where it goes', () => {
  const g = yard(2, crate), [a, b] = g.s.players;
  a.position = [0, 0, -1]; b.position = [0, 0, 1];
  let seconds = Infinity;
  for (let t = 1; t < 30 * 20 && seconds === Infinity; t++) {
    hands(g, a.id, Button.use, 0, 1);
    // He takes hold half a second later, from the other side, and walks the other way.
    hands(g, b.id, t > 15 ? Button.use : 0, 0, t > 15 ? -1 : 0);
    if (heard(g.tick().events, 'safe/there')) seconds = t / 30;
  }
  assert.ok(seconds < 14, `${seconds} s, it stands at ${g.s.props[0].position}`);
});
test('it stays where it is let go, and whoever has it can still shoot but not run', () => {
  const g = yard(1, crate), [p] = g.s.players;
  p.position = [0, 0, -1];
  let shots = 0;
  for (let t = 0; t < 60; t++) { hands(g, 0, Button.use | Button.sprint | (t % 20 ? 0 : Button.fire), 0, 1); shots += g.tick().events.filter((e) => e.type === 'shot').length; }
  assert.equal(p.dragging, 'safe');
  assert.ok(Math.hypot(p.velocity[0], p.velocity[2]) < 1.8 && shots > 0, `${p.velocity} ${shots}`);
  hands(g, 0, 0, 0, 1);
  g.tick();
  const at = [...g.s.props[0].position];
  for (let t = 0; t < 30; t++) { hands(g, 0, 0, 0, 1); g.tick(); }
  assert.deepEqual(g.s.props[0].position, at);
  assert.ok(at[2] < -1);
  assert.deepEqual(crate.props![0].at, [0, 0, 0], 'the next game begins where the author has put it');
});
test('a friend sees the hands on it, over the net as well', () => {
  const g = yard(2, crate);
  g.s.players.forEach((p, i) => (p.position = [i ? 0.9 : -0.9, 0, -1]));
  const frame = new WorldFrame(), encoder = new SnapshotEncoder(1), decoder = new SnapshotDecoder(1);
  let got: ReturnType<SnapshotDecoder['decode']> = null;
  for (let t = 0; t < 20; t++) {
    for (const p of g.s.players) hands(g, p.id, Button.use, 0, 1);
    const { snapshot } = g.tick();
    frame.update(snapshot);
    got = decoder.decode(encoder.encode(frame, { tolerance: new Uint8Array(600), budget: 1e5, events: [], ref: [0, 0, 0], stamp: t, echo: null } as never));
    encoder.acknowledge(decoder.ack!);
  }
  for (const p of got!.players as { dragging?: unknown; hands?: unknown; extra?: Record<string, unknown> }[]) assert.deepEqual([p.dragging, p.hands], ['safe', 2]);
});

const door: Partial<Mission> = { props: [{ id: 'winch', at: [0, 0, 0], via: 'use', hold: { open: [{ signal: 'gate/up' }], shut: [{ signal: 'gate/down' }], lasts: 3, wedge: 6 }, actions: [{ signal: 'gate/stays' }] }] };
test('a winch: open while somebody holds it and three seconds longer, and whoever is alone jams it', () => {
  const g = yard(1, door), log: [number, string][] = [];
  const run = (seconds: number, buttons: number) => { for (let t = 0; t < seconds * 30; t++) { hands(g, 0, buttons); for (const e of g.tick().events) if (e.type === 'mission') log.push([g.s.time / 30, e.phase]); } };
  const at = (phase: string) => log.find(([, p]) => p === phase)?.[0];
  run(2, Button.use);
  run(5, 0);
  assert.ok(at('gate/up')! < 0.2);
  assert.ok(Math.abs(at('gate/down')! - 5) < 0.3, String(at('gate/down')));
  assert.equal(at('gate/stays'), undefined);
  // Four more seconds of holding, and it stays.
  run(4.5, Button.use);
  assert.ok(at('gate/stays') !== undefined);
  const n = log.filter(([, p]) => p === 'gate/down').length;
  run(8, 0);
  assert.equal(log.filter(([, p]) => p === 'gate/down').length, n, 'never shuts again');
  assert.equal(g.s.props[0].active, false);
});

/** Four men behind a barrier, south of them open ground. */
function nest(players: number) {
  const g = yard(players, { start: [0, 0, 30] });
  g.runtime.act({ spawn: { unit: 'crossbowman', at: [-1, 0, -10], yaw: Math.PI, count: 2, fixed: true, group: 'nest' } });
  g.runtime.act({ spawn: { unit: 'pavise', at: [1.5, 0, -10], yaw: Math.PI, count: 2, fixed: true, group: 'nest' } });
  g.runtime.act({ band: 'nest', plan: 'nest' });
  return g;
}
const looks = (g: Game, at: readonly number[]) => { const v = g.s.army.view, i = 0; return Math.abs(Math.atan2(Math.sin(Math.atan2(v.x[i] - at[0], v.z[i] - at[2]) - v.yaw[i]), Math.cos(Math.atan2(v.x[i] - at[0], v.z[i] - at[2]) - v.yaw[i]))); };
test('a post looks at whoever shoots, lets his friend come round the side, and is lost when he stands beside it', () => {
  const g = nest(2), [a, b] = g.s.players;
  let hurtB = 0, broken = false;
  for (let t = 0; t < 30 * 30 && !broken; t++) {
    // One in front, firing past them. The other walks round from the east without a shot.
    a.position = [0, 0, 14];
    if (g.s.bands[0]?.phase === 'watch') b.position = [Math.max(3.4, b.position[0] - 0.05), 0, -12];
    else b.position = [26, 0, -12];
    a.health = b.health = 100;
    hands(g, 0, t % 25 === 0 ? Button.fire : 0, 0, 0, 0.6);
    hands(g, 1, 0);
    const { events } = g.tick();
    hurtB += events.filter((e) => e.type === 'playerHurt' && e.player === b.id).length;
    broken = heard(events, 'band/nest/broken');
    if (t > 90 && !broken && g.s.bands[0]?.formed) assert.ok(looks(g, a.position) < 0.5, `tick ${t}: ${looks(g, a.position)}`);
  }
  assert.ok(broken, 'he got there');
  assert.equal(hurtB, 0);
});
test('alone a bottle draws their eyes, and while they look there they shoot at nobody', () => {
  const g = nest(1), [p] = g.s.players;
  // Ease held still: with it they draw a few ticks sooner, and whoever has drawn when the bottle lands lets go first.
  const run = (ticks: number, buttons: (t: number) => number, yaw: number, each?: (events: SimEvent[]) => void) => { for (let t = 0; t < ticks; t++) { p.position = [0, 0, 14]; p.health = 100; g.s.ease = {}; hands(g, 0, buttons(t), 0, 0, yaw); const { events } = g.tick(); each?.(events); } };
  run(150, (t) => (t % 25 ? 0 : Button.fire), 0.6);
  assert.ok(g.s.bands[0]?.formed && looks(g, p.position) < 0.5, 'at him first');
  // He has been quiet for a while, and throws it far to the west.
  p.holding = 'bottle';
  let lands: Vec3 | undefined, turned = Infinity, shots = 0, since = 0;
  run(12, () => 0, 1.2);
  run(14, () => Button.throwItem, 1.2);
  run(150, () => 0, 1.2, (events) => {
    for (const e of events) if (e.type === 'clatter') lands ??= e.position;
    if (!lands) return;
    since++;
    if (looks(g, lands) < 0.4) turned = Math.min(turned, since);
    if (since > 12 && since < 45) shots += events.filter((e) => e.type === 'projectile' && e.kind === 'bolt').length;
  });
  assert.ok(lands, 'it was thrown');
  assert.ok(turned < 30, `they look there after ${turned} ticks`);
  assert.equal(shots, 0);
});
