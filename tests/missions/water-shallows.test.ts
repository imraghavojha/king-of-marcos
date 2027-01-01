import assert from 'node:assert/strict';
import test from 'node:test';
import type { Game } from '../../src/sim/index.ts';
import { Session } from '../../src/lab/session.ts';
import type { MissionContext } from '../../src/sim/mission.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { ANIMS } from '../../src/shared/constants.ts';
import { looks } from '../fixtures/looks.ts';
import { Button, type SimEvent } from '../../src/shared/types.ts';
import { LAKE } from '../../content/missions/07-high-water/basin.ts';
import { slot } from '../../content/missions/07-high-water/lake.ts';
import { crew } from '../../content/missions/07-high-water/lakeside.ts';
import { afloat, CLING, COUNTER, crewOf, EACH, EDGE, GROUND, kayak, KAYAK, LANDS, queue, QUEUE, TRIP, vests, VESTS, type Is } from '../../content/missions/07-high-water/shallows.ts';
import { highWater } from '../../src/client/stage/missions/07.ts';
import { Timeline } from '../../src/client/stage/score.ts';
import { handed } from './handed.ts';

// The edge of the lake: three small situations that go on whether anybody comes by or not.
const level = await levelFor('07-high-water');
const start = (act: string) => new Session({ mission: '07-high-water', seed: 5, act, players: [{ id: 0, name: '', character: 'raghav' }] }, level()).game;
const said = (e: SimEvent[], phase: string) => e.some((x) => x.type === 'mission' && x.phase === phase);
const man = (g: Game, k: number) => slot(g.runtime as unknown as MissionContext, crew.length - EDGE + k);
const at = (g: Game, k: number) => { const v = g.s.army.view, i = man(g, k); return [v.x[i], v.y[i], v.z[i]] as const; };
interface How { buttons?: number; stand?: readonly [number, number]; high?: number; until?(e: SimEvent[]): boolean; each?(g: Game): void }
/** Somebody who stays where he is put. */
function run(g: Game, seconds: number, { buttons = 0, stand, high, until, each }: How = {}) {
  const events: SimEvent[] = [], p = g.s.players[0];
  for (let i = 0; i < seconds * 30; i++) {
    if (stand) { p.vehicle = null; p.deck = undefined; p.velocity = [0, 0, 0]; p.position = [stand[0], high ?? g.world.groundHeight(stand[0], stand[1], -37.4), stand[1]]; }
    p.health = 100;
    g.input(0, { seq: g.s.time + 1, moveX: 0, moveY: 0, ...(buttons & Button.use ? looks(g, p) : { yaw: 0, pitch: 0 }), weaponSlot: 0, buttons });
    events.push(...g.tick().events);
    each?.(g);
    if (until?.(events)) break;
  }
  return events;
}
const flat = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[1] - b[1]);

test('nobody jumps and nobody stands in anybody, in any second of it', () => {
  const look = (name: string, f: (t: number) => Is[], end: number, fastest: number) => {
    let was = f(0);
    for (let t = 0; t <= end; t += 1 / 30) {
      const now = f(t);
      now.forEach((q, k) => {
        assert.ok(flat(q.at, was[k].at) * 30 < fastest, `${name} ${k} at ${t.toFixed(1)}: ${(flat(q.at, was[k].at) * 30).toFixed(1)} m/s`);
        assert.ok((ANIMS as readonly string[]).includes(q.anim), q.anim);
        now.forEach((o, j) => assert.ok(j <= k || flat(q.at, o.at) > 0.25, `${name}: ${k} in ${j} at ${t.toFixed(1)}`));
      });
      was = now;
    }
  };
  look('vests', (t) => vests(t), VESTS + 30, 2);
  for (const s of [3, 12, 24, 32, 40, 60]) look('told ' + s, (t) => vests(t, t - s), VESTS + 30, 2);
  look('queue', queue, EACH * QUEUE + 25, 2);
  look('kayak', (t) => crewOf(kayak(t)), 120, 2.5);
  look('pushed', (t) => crewOf(kayak(t, t - 30)), 80, 4);
});

test('he saves two, and then the third one looks down', () => {
  const g = start('lake'), far = [462, 212] as const;
  // They begin by themselves, too.
  const e = run(g, 125, { stand: far, until: (x) => said(x, 'lake/vests') });
  assert.ok(said(e, 'lake/vests'));
  run(g, TRIP, { stand: far });
  // The first is out, the other two still have hold of their planks, in water that does not reach their chests.
  assert.ok(flat([at(g, 1)[0], at(g, 1)[2]], CLING[0]) > 7);
  for (const k of [2, 3]) { const [x, y, z] = at(g, k); assert.ok(flat([x, z], CLING[k - 1]) < 0.1); assert.ok(LAKE - y > 0.4 && LAKE - y < 1.3, `${LAKE - y}`); }
  run(g, VESTS - TRIP + 12, { stand: far });
  for (const k of [0, 1, 2, 3]) assert.ok(at(g, k)[0] > 507, `${k}: ${at(g, k)}`);
});

test('whoever stands beside them saves all of them at once', () => {
  const g = start('lake');
  const e = run(g, 20, { stand: [500, 151], until: (x) => said(x, 'lake/deep') });
  assert.ok(said(e, 'lake/vests') && said(e, 'lake/deep'));
  run(g, 14, { stand: [503, 160] });
  for (const k of [1, 2, 3]) assert.ok(at(g, k)[0] > 507, `${k}: ${at(g, k)}`);
});

test('five stand in line for a tube, and look at whoever does not', () => {
  const g = start('lake');
  let e = run(g, 6, { stand: [474, 209] });
  assert.ok(said(e, 'lake/queue'));
  assert.equal(g.s.props.find((p) => p.id === 'lake/tube')!.active, true);
  assert.deepEqual(handed(g, () => {
    e = run(g, 3, { stand: [COUNTER[0] - 0.9, COUNTER[1] - 1.2], buttons: Button.use, until: (x) => said(x, 'lake/pushy') });
    assert.ok(said(e, 'lake/pushy'));
    run(g, 1.5, { stand: [474, 209] });
  }), { heal: [60], ammo: [], lies: 0 }, 'something hot was on the counter');
  const v = g.s.army.view;
  assert.ok([3, 4].every((k) => v.anim[man(g, 4 + k)] === ANIMS.indexOf('spot')));
  // It goes on all the same, and in the end five men sit on the grass in five tubes.
  run(g, EACH * QUEUE + 16, { stand: [474, 209] });
  for (let k = 0; k < QUEUE; k++) assert.ok(at(g, 4 + k)[2] > 225, `${k}: ${at(g, 4 + k)}`);
  // Somebody who waits until they are done is looked at by nobody.
  const h = start('lake');
  run(h, EACH * QUEUE + 2, { stand: [474, 209] });
  assert.ok(!said(run(h, 3, { stand: [COUNTER[0] - 0.9, COUNTER[1] - 1.2], buttons: Button.use }), 'lake/pushy'));
  assert.ok(!h.s.props.find((p) => p.id === 'lake/tube')!.active);
});

test('two in one kayak go round until somebody gives them a push', () => {
  const g = start('lake'), from = [KAYAK[0], KAYAK[1]] as const;
  let turned = 0, was = 0;
  run(g, 60, { stand: [462, 212], each: () => { const [a, , b] = at(g, 9), [c, , d] = at(g, 10), yaw = Math.atan2(a - c, b - d); turned += Math.abs(Math.atan2(Math.sin(yaw - was), Math.cos(yaw - was))); was = yaw; } });
  assert.ok(turned > 20, `${turned}`);
  assert.ok(flat([at(g, 9)[0], at(g, 9)[2]], from) < 3);
  const e = run(g, 3, { stand: [KAYAK[0] + 2.4, KAYAK[1] + 0.5], high: LAKE - 0.9, buttons: Button.use, until: (x) => said(x, 'lake/pushed') });
  assert.ok(said(e, 'lake/pushed'));
  run(g, 22, { stand: [462, 212] });
  for (const k of [9, 10]) assert.ok(flat([at(g, k)[0], at(g, k)[2]], LANDS) < 1, `${at(g, k)}`);
});

test('the stage knows the ground, and puts the things where the men are', () => {
  const g = start('lake'), w = g.world;
  for (let t = 0; t < 90; t += 1) {
    for (const q of vests(t)) assert.ok(Math.abs(GROUND.vests(q.at) - w.groundHeight(q.at[0], q.at[1], -37.4)) < 0.25, `${q.at}`);
    for (const q of queue(t)) if (q.holds) assert.ok(Math.abs(GROUND.queue(q.at) - w.groundHeight(q.at[0], q.at[1], -37.4)) < 0.25, `${q.at}`);
  }
  const m = level().mission, t = new Timeline();
  let notes = new Map<string, { position: ArrayLike<number> }>();
  const draw = () => { const { snapshot, events } = g.tick(), f = t.read(m, structuredClone(snapshot), events); highWater(f); assert.equal(new Set(f.notes.map((n) => n.key)).size, f.notes.length); notes = new Map(f.notes.map((n) => [n.key, n])); };
  for (let i = 0; i < 200; i++) draw();
  const p = g.s.players[0];
  for (let i = 0; i < 1500; i++) { p.vehicle = null; p.deck = undefined; p.health = 100; p.velocity = [0, 0, 0]; const [x, z] = i < 900 ? [474, 209] : [506, 160]; p.position = [x, w.groundHeight(x, z, -37.4), z]; draw(); }
  for (const k of ['twoInOne', 'theirPaddle0', 'cling0', 'cling2', 'hisJacket', 'hisTube0', 'hisTube1']) assert.ok(notes.has(k), k);
  const near = (key: string, k: number, d: number) => { const n = notes.get(key)!.position, [x, y, z] = at(g, k); assert.ok(Math.hypot(n[0] - x, n[2] - z) < d && n[1] > y - 0.1 && n[1] < y + 1.9, `${key} ${n[0]}, ${n[1]}, ${n[2]} at ${[x, y, z]}`); };
  near('hisJacket', 0, 0.3); near('cling2', 3, 0.3); near('hisTube0', 4, 0.3); near('twoInOne', 9, 0.9);
  assert.deepEqual(afloat(10, -1, -1), kayak(10));
});

test('it can be saved and taken up again', () => {
  const g = start('lake');
  run(g, 20, { stand: [474, 209] });
  const kept = structuredClone(g.save()), was = Array.from({ length: EDGE }, (_, k) => at(g, k));
  run(g, 12, { stand: [474, 209] });
  g.restore(kept);
  run(g, 0.1, { stand: [474, 209] });
  was.forEach((p, k) => assert.ok(Math.hypot(p[0] - at(g, k)[0], p[2] - at(g, k)[2]) < 0.6, `${k}`));
});
