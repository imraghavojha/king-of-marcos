import assert from 'node:assert/strict';
import test from 'node:test';
import type { InputFrame, PlayerState, SimEvent, Vec3 } from '../../src/shared/types.ts';
import { Session } from '../../src/lab/session.ts';
import type { Mission } from '../../src/sim/index.ts';
import type { Score } from '../../src/client/stage/score.ts';
import { covers, full, hides, hidden, lines, met, report, seconds, strike, thinned, Watch, type Body, type Found, type Result } from '../../tools/lab/blocked.ts';
import type { Eye } from '../../tools/lab/view.ts';

const eye: Eye = { at: [0, 1.6, 0], yaw: 0, pitch: 0, fov: (56 * Math.PI) / 180 };
const man = (at: Vec3): Body => ({ key: 'a', who: 'a man', at, shape: [[0, 0.85, 0.17], [0.85, 1.48, 0.25], [1.48, 1.78, 0.12]], allowed: false });
const me = (at: Vec3) => ({ position: at, stance: 'stand', health: 100, vehicle: null }) as PlayerState;

test('a ray meets the chest of somebody and passes beside and over him', () => {
  assert.ok(Math.abs(strike([0, 1.2, 0], [0, 0, -1], man([0, 0, -2])) - 1.75) < 1e-6);
  assert.equal(strike([0, 1.2, 0], [0, 0, -1], man([0.4, 0, -2])), Infinity);
  assert.equal(strike([0, 2, 0], [0, 0, -1], man([0, 0, -2])), Infinity);
  assert.equal(strike([0, 1.2, 0], [0, 0, 1], man([0, 0, -2])), Infinity);
  // From above, straight down on his head.
  assert.ok(Math.abs(strike([0, 3, -2], [0, -1, 0], man([0, 0, -2])) - 1.22) < 1e-6);
});
test('somebody close covers much, somebody far little, and nobody behind a wall or behind the lens', () => {
  // The lens at the height of his chest, as it is behind a player who stands lower or crouches.
  const near = covers({ ...eye, at: [0, 1.25, 0] }, man([0, 0, -0.7])), middle = covers(eye, man([0, 0, -2])), far = covers(eye, man([0, 0, -8]));
  assert.ok(near > 0.25, String(near)); assert.ok(middle > 0.05 && middle < 0.25, String(middle)); assert.ok(far < 0.02, String(far));
  assert.equal(covers(eye, man([0, 0, 1])), 0);
  assert.equal(covers({ ...eye, at: [0, 1.25, 0] }, man([0, 0, -0.7]), () => 0.1), 0);
});
test('who stands in the line hides him, who holds on to him or stands beside the line does not', () => {
  const player = me([0, 0, -4]);
  assert.equal(hides(eye, player, man([0, 0, -2])), 1);
  assert.equal(hides(eye, player, man([1, 0, -2])), 0);
  assert.equal(hides(eye, player, man([0, 0, -4.1])), 0);
  assert.equal(hides(eye, player, man([0, 0, -6])), 0);
  // A wall hides him already: that is not this man's doing.
  assert.equal(hides(eye, player, man([0, 0, -2]), () => 1), 0);
});
test('the game thins a soldier who stands in the line, and nobody beside it', () => {
  assert.ok(thinned(eye.at, me([0, 0, -4]), [0, 0, -2], false) > 0.8);
  assert.equal(thinned(eye.at, me([0, 0, -4]), [2, 0, -2], false), 0);
  assert.equal(thinned(eye.at, { ...me([0, 0, -4]), vehicle: 3 }, [0, 0, -2], false), 0);
});
test('two men at once are one blocked picture', () => { assert.equal(seconds([{ from: 0, to: 60 }, { from: 30, to: 90 }, { from: 300, to: 330 }]), 4); });

const still: InputFrame = { seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 };
const mission = (): Mission => ({ id: 'lab-blocked', start: [0, 0, 0], objectives: [], areas: { here: { center: [0, 0, 0], radius: 90 } }, acts: [{ id: 'one', region: ['here'], beacon: null, quiet: true, done: () => false }] });
function game(ticks: number, { at = () => {}, hands = () => ({}), score = null }: { at?: (t: number, s: Session) => SimEvent[] | void; hands?: (t: number) => Partial<InputFrame>; score?: Score | null } = {}): Found {
  const s = new Session({ mission: 'lab-blocked', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, { mission: mission() }), watch = new Watch(s.game, 1, score);
  for (let t = 0; t < ticks; t++) { const f = { ...still, ...hands(t) }, more = at(t, s) ?? [], { snapshot, events } = s.step([f]); watch.after(s.tick, snapshot, [...events, ...more], f, [0, 0]); }
  return watch.end();
}
/** Somebody of the stage between the lens and the player, from one step to another. The lens is behind him: the player looks along -z. */
const bystander = (from: number, to: number, ahead = 1): Score => (f) => { if (f.s.tick >= from && f.s.tick < to) { const p = f.s.players[0].position; f.notes.push({ key: 'gawker', model: 'actor', role: 'resident', pose: 'stand', position: [p[0] + 0.25, p[1], p[2] + ahead], yaw: 0 }); } };

test('a bystander between the lens and the player is found, with his time, his act and his name', () => {
  const g = game(240, { score: bystander(90, 150) }), [b] = g.blocks.filter((x) => x.kind === 'between');
  assert.ok(b, JSON.stringify(g.blocks)); assert.equal(b.act, 'one'); assert.match(b.who, /resident \(gawker\)/);
  assert.ok(Math.abs(b.from - 90) <= 6 && Math.abs(b.to - 150) <= 9, `${b.from} to ${b.to}`);
  assert.equal(game(240, { score: bystander(90, 150, -2) }).blocks.length, 0, 'whoever stands in front of the player hides nobody');
});
test('a friend may cross the picture for a second, and not stay there', () => {
  const run = (length: number) => {
    const two = new Session({ mission: 'lab-blocked', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }, { id: 1, character: 'aadin', name: '' }] }, { mission: mission() }), watch = new Watch(two.game, 1, null);
    for (let t = 0; t < 240; t++) {
      const [a, b] = two.game.s.players; b.position = t >= 90 && t < 90 + length ? [a.position[0] + 0.25, a.position[1], a.position[2] + 1] : [a.position[0] + 20, a.position[1], a.position[2]];
      const { snapshot, events } = two.step([still, still]), [x, y, z] = snapshot.players[0].position;
      // A lens that stays where it is: the game's own rises over a friend in the way.
      watch.after(two.tick, snapshot, events, still, [0, 0], { eye: { at: [x + 0.4, y + 1.5, z + 2.4], yaw: 0, pitch: 0, fov: 1 }, scene: false });
    }
    return watch.end().blocks.filter((x) => x.kind === 'between').length;
  };
  assert.equal(run(20), 0); assert.equal(run(80), 1);
});
test('twenty seconds of nothing are standing about, and walking, a line or an enemy end them', () => {
  assert.equal(game(600).idle.length, 1);
  assert.equal(game(330).idle.length, 0);
  assert.equal(game(600, { hands: () => ({ moveY: 1 }) }).idle.length, 0);
  assert.equal(game(600, { at: (t) => (t === 300 ? [{ type: 'pickup', player: 0, weapon: 'pistol' } as SimEvent] : undefined) }).idle.length, 0);
  assert.equal(game(600, { at: (t, s) => { if (t === 0) s.game.runtime.act({ spawn: { unit: 'levy', at: [0, 0, -12], fixed: true, count: 1, passive: true } }); } }).idle.length, 0);
});
test('the table names the worst place of each act with its time', () => {
  const g: Result = { seen: { bangs: [] }, mission: 'x', crew: 1, seed: 2, ticks: 1800, finished: true, sees: 'yes', lost: null, foot: 1800, gaps: [], acts: [{ id: 'one', from: 0, to: 1800 }], idle: [{ act: 'one', from: 900, to: 1500, at: [1, 2, 3], talk: 0 }],
    blocks: [{ kind: 'close', who: 'a man', act: 'one', from: 60, to: 90, share: 0.3, worst: 66, at: [0, 0, 0] }, { kind: 'close', who: 'a woman', act: 'one', from: 300, to: 360, share: 0.6, worst: 330, at: [4, 5, 6] }] };
  const [l] = lines([g]);
  assert.equal(l.close, 3); assert.equal(l.between, 0); assert.equal(l.about, 20);
  assert.match(l.worst.close!, /a woman for 2\.0 s, up to 60% of the picture, worst at 0:11 of the game \(seed 2\), player at 4 5 6/);
  assert.match(l.worst.about!, /20 s from 0:30/);
  assert.match(report([g]), /close: a woman/);
});
test('what hides him has a name and a place: a car, a man, and nothing in the open', () => {
  const s = new Session({ mission: 'lab-blocked', seed: 1, players: [{ id: 0, character: 'raghav', name: '' }] }, { mission: mission() }), { snapshot } = s.step([still]), player = snapshot.players[0], car = { id: 9, kind: 'sedan', position: [0, 0, -4], rotation: [0, 0, 0, 1], health: 500 };
  const look = (vehicles: unknown[], people: Body[]) => met(s.game.world, { ...snapshot, vehicles } as never, player, [0, 1, 0], [0, 0, -1], 8, people);
  assert.equal(look([], []), null);
  assert.equal(look([car], [])!.what, 'vehicle sedan');
  assert.equal(look([car], [man([0, 0, -1])])!.what, 'a man');
});
test('the time hidden is a share of the time on foot, and the same thing in the same place is one place', () => {
  const g = (seed: number, gaps: Found['gaps']): Result => ({ seen: { bangs: [] }, mission: 'x', crew: 1, seed, ticks: 1800, finished: true, sees: 'yes', lost: null, foot: 1800, gaps, acts: [], idle: [], blocks: [] }), wall = { act: 'one', what: 'wall (brick)', at: [0, 0, 0] as Vec3, thing: [0, 1, 1] as Vec3 };
  const h = hidden([g(1, [{ ...wall, from: 0, to: 90 }, { ...wall, from: 300, to: 330, at: [2, 0, 0] }]), g(2, [{ ...wall, from: 0, to: 60 }, { ...wall, from: 600, to: 630, at: [40, 0, 0] }])]);
  assert.ok(Math.abs(h.share - 7 / 120) < 1e-9); assert.equal(h.longest!.to, 90);
  assert.deepEqual(h.places.map((p) => [p.seconds, p.games]), [[6, 2], [1, 1]]);
});
test('a bystander in the way is time hidden as well', () => {
  const g = game(240, { score: bystander(90, 150) });
  assert.equal(g.gaps.length, 1); assert.match(g.gaps[0].what, /resident \(gawker\)/); assert.ok(g.foot >= 230);
});

test('something near that covers more than half of the picture is filled, a wall behind his back or in front of him is not', () => {
  const fills = (score: Score | null) => game(240, { score }).fills!;
  assert.deepEqual(fills(null), []);
  // Six people shoulder to shoulder right in front of the lens, and the same six on the far side of the player.
  const row = (ahead: number): Score => (f) => { if (f.s.tick >= 90 && f.s.tick < 150) { const p = f.s.players[0].position; for (let i = 0; i < 6; i++) f.notes.push({ key: `g${i}`, model: 'actor', role: 'resident', pose: 'stand', position: [p[0] - 1.1 + i * 0.4, p[1], p[2] + ahead], yaw: 0 }); } };
  const [f] = fills(row(2.4)); assert.ok(f, 'nothing found'); assert.ok(f.body); assert.ok(f.share > 0.5 && Math.abs(f.to - f.from - 60) <= 12, JSON.stringify(f));
  assert.deepEqual(fills(row(-2)), []);
  // As in a corridor: people on both sides and his way open between them.
  const lane: Score = (f) => { const p = f.s.players[0].position; for (let i = 0; i < 8; i++) for (const side of [-1, 1]) f.notes.push({ key: `l${side}${i}`, model: 'actor', role: 'resident', pose: 'stand', position: [p[0] + side * 0.95, p[1], p[2] + 3 - i * 0.4], yaw: 0 }); };
  assert.deepEqual(fills(lane), []);
});
test('filled seconds are added up place by place', () => {
  const fill = (from: number, to: number, x: number) => ({ act: 'one', from, to, what: 'wall (brick)', body: false, share: 0.7, at: [x, 0, 0] as Vec3, thing: [x, 1, 1] as Vec3 }), g = (seed: number, fills: Found['fills']): Result => ({ seen: { bangs: [] }, mission: 'x', crew: 1, seed, ticks: 1800, finished: true, sees: 'yes', lost: null, foot: 0, own: 1800, fills, gaps: [], acts: [], idle: [], blocks: [] });
  const h = full([g(1, [fill(0, 30, 0), fill(300, 330, 40)]), g(2, [fill(60, 120, 1)])]);
  assert.equal(h.seconds, 4); assert.equal(h.minutes, 2); assert.equal(h.people, 0);
  assert.deepEqual(h.places.map((p) => [p.seconds, p.longest, p.games]), [[3, 2, 2], [1, 1, 1]]);
});
