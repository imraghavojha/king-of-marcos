import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as T from 'three/webgpu';

// Just enough of a page for a scene to run in.
const listeners: Record<string, ((e: unknown) => void)[]> = {};
class Node_ { className = ''; textContent = ''; style: Record<string, string> = {}; names = new Set<string>(); classList = { add: (n: string) => this.names.add(n), remove: (n: string) => this.names.delete(n), toggle: (n: string, on: boolean) => (on ? this.names.add(n) : this.names.delete(n)) }; card = false; append() {} querySelector() { return this.card ? this : null; } }
Object.assign(globalThis, { document: { createElement: () => new Node_(), head: { append() {} } }, window: { addEventListener: (n: string, f: (e: unknown) => void) => (listeners[n] ??= []).push(f) } });
const key = (type: string, code: string) => listeners[type]?.forEach((f) => f({ code, repeat: false }));

const { Film } = await import('../../../src/client/stage/film/film.ts');
const { onStageSound } = await import('../../../src/client/stage/lines.ts');
const { point, number } = await import('../../../src/client/stage/film/tracks.ts');
const { Moments, judge } = await import('../../../src/client/stage/film/moments.ts');
type Scene = import('../../../src/client/stage/film/film.ts').Scene;
type Moment = import('../../../src/client/stage/film/moments.ts').Moment;

const scene: Scene = {
  place: { origin: [10, 2, 5], yaw: 0.6 }, control: 3, home: [2.4, 3.6], facing: [1, 0],
  shots: [{ at: 0, eye: [[0, [0, 1, 0]]], look: [[0, [0, 1, -2]]], lens: [[0, 25]] }, { at: 1.5, eye: [[1.5, [1, 1, 0]], [3, [2, 1, 0]]], look: [[1.5, [0, 1, -2]]], lens: [[1.5, 40]] }],
  noises: [{ at: 0.5, id: 'knock', position: [0, 0, 0] }], lines: [{ at: 1, seconds: 1, text: 'Hey.', speaker: 'phone' }],
};
function stage(soldiers: { x: number; anim: number; pose: number }[] = []) {
  const ui = new Node_(), me = { id: 0, position: [10, 2, 5], health: 100, stance: 'stand' };
  const snapshot = { tick: 100, players: [me], soldiers: { count: soldiers.length, x: soldiers.map((s) => s.x), y: soldiers.map(() => 2), z: soldiers.map(() => 5), anim: soldiers.map((s) => s.anim), pose: soldiers.map((s) => s.pose) } };
  const ctx = { ui, scene: new T.Scene(), camera: new T.PerspectiveCamera(60, 1.6), snapshot, transport: { playerId: 0 }, local: { state: me, position: me.position, yaw: 0, pitch: 0 }, film: undefined } as never as Parameters<InstanceType<typeof Film>['play']>[1];
  const film = new Film(); film.init(ctx);
  const run = (seconds: number) => { for (let i = 0; i < Math.round(seconds * 30); i++) { (ctx.snapshot as { tick: number }).tick++; ctx.camera.position.set(7, 7, 7); ctx.camera.rotation.set(0, 1, 0); film.camera(1 / 30, ctx); } };
  return { ctx, film, run, ui, me };
}

test('a scene gives the player back by itself, first the controls and then the picture', () => {
  const { ctx, film, run, ui } = stage();
  assert.ok(film.play(scene, ctx)); run(1); assert.ok(film.holds); assert.deepEqual(film.facing, [1, 0]); assert.ok(ui.names.has('filming'));
  assert.ok(ctx.camera.position.distanceTo(new T.Vector3(7, 7, 7)) > 1, 'the scene has the camera');
  run(2.3); assert.ok(!film.holds && film.active, 'the player walks while the camera is still coming back'); assert.equal(film.facing, null);
  run(1); assert.ok(!film.active); assert.equal(ctx.camera.position.distanceTo(new T.Vector3(7, 7, 7)), 0); assert.ok(!ui.names.has('filming'));
});
test('the way back has no jump in it', () => {
  const { ctx, film, run } = stage(); film.play(scene, ctx); run(2.3); let last = ctx.camera.position.clone(), most = 0;
  for (let i = 0; i < 60; i++) { run(1 / 30); most = Math.max(most, ctx.camera.position.distanceTo(last)); last = ctx.camera.position.clone(); }
  assert.ok(most < 0.6, `largest step ${most.toFixed(2)} m`);
});
test('holding a key skips from the first frame, and a tap does not', () => {
  const { ctx, film, run } = stage(), heard: unknown[] = [], off = onStageSound((s) => heard.push(s));
  film.play(scene, ctx); run(0.1); key('keydown', 'Space'); run(0.2); key('keyup', 'Space'); run(0.2); assert.ok(film.holds, 'a tap only shows the prompt');
  key('keydown', 'Space'); run(0.7); assert.ok(!film.active && !film.holds); assert.equal(heard.at(-1), null, 'whatever still sounds is told to stop'); key('keyup', 'Space'); off();
});
test('no scene for a player in danger, and danger ends one', () => {
  const near = stage([{ x: 14, anim: 3, pose: 0 }]); assert.equal(near.film.play(scene, near.ctx), false); assert.ok(!near.film.holds);
  const calm = stage([{ x: 14, anim: 3, pose: 4 }]); assert.ok(calm.film.play(scene, calm.ctx), 'somebody at work is no danger');
  calm.run(0.5); calm.me.health = 80; calm.run(0.1); assert.ok(!calm.film.active);
});
test('a scene waits behind the loading card and for the simulation', () => {
  const { ctx, film, run, ui } = stage(); ui.card = true; film.play(scene, ctx); run(2); assert.equal(film.time, 0); ui.card = false; run(0.5); assert.ok(film.time > 0.3);
});
test('sounds and lines arrive once, in the world', () => {
  const { ctx, film, run } = stage(), heard: { id: string; position: number[] }[] = [], off = onStageSound((s) => s && heard.push(s as never)); film.play(scene, ctx); run(4); off();
  assert.deepEqual(heard.map((h) => h.id), ['knock', 'voice/phone/1']); assert.deepEqual(heard[0].position, [10, 2, 5]);
});
test('tracks pass through their keys and never overshoot a hold', () => {
  const keys: [number, [number, number, number]][] = [[0, [0, 0, 0]], [1, [1, 0, 0]], [2, [1, 0, 0]], [3, [3, 0, 0]]];
  for (const [t, v] of keys) assert.ok(Math.abs(point(keys, t)[0] - v[0]) < 1e-9);
  for (let t = 1; t <= 2; t += 0.05) assert.ok(Math.abs(point(keys, t)[0] - 1) < 1e-9); assert.equal(number([[0, 5]], 9), 5);
});

test('an opening written the short way: takes follow each other, control comes at the end, and the name after it', async () => {
  const { opening, take, arrive } = await import('../../../src/client/stage/film/compose.ts');
  const o = opening('Toll Road', [take(4, { from: [0, 1, 0], to: [0, 1, -1], look: [0, 1, -9], lens: 'portrait' }), take(6, { from: [3, 2, 0], look: [0, 1, -9] })], { facing: 1 });
  assert.deepEqual(o.shots.map((s) => s.at), [0, 4]); assert.ok(o.control > 9 && o.control < 10 && o.home[0] < o.control);
  const { ctx, film, run } = stage(); film.play(o, ctx); run(9.7); assert.ok(film.holds); run(0.4); assert.ok(!film.holds); run(0.6); assert.ok(!film.active);
  const nine = opening('x', arrive([5, 0, 5], 0.4, [50, 0, -50]), { facing: 0.4 }); assert.ok(nine.control < 9 && nine.shots.every((s) => s.eye.every((k) => k[1].every(Number.isFinite))));
});
test('an ending never gives the player back: it goes dark in the middle of a movement and stays dark', async () => {
  const { ending, take } = await import('../../../src/client/stage/film/compose.ts');
  const { ctx, film, run, me } = stage([{ x: 14, anim: 3, pose: 0 }]); assert.ok(film.play(ending([take(5, { from: [0, 1, 0], to: [0, 9, 0], look: [0, 1, -9] })]), ctx), 'danger does not stop an ending');
  run(1 / 15); assert.ok(ctx.camera.position.distanceTo(new T.Vector3(7, 7, 7)) < 0.2, 'it begins where the player looks from');
  me.health = 40; run(3); assert.ok(film.holds && film.active); run(4); assert.ok(!film.active); run(3);
  const dark = (film as unknown as { dom: { dark: { style: { opacity: string } } } }).dom.dark; assert.equal(dark.style.opacity, '1');
});

const clear = { eye: [0, 1.6, 0] as [number, number, number], yaw: 0, pitch: 0, clear: () => true };
test('a moment takes the place in front of the player and waits for a look', () => {
  const drawn: [number[], number][] = [], moment: Moment = { spots: [{ at: [0, 0, 20] }, { at: [6, 0, -9] }], seconds: 2, patience: 3, draw: (_, spot, t) => drawn.push([spot.at, t]) }, m = new Moments(); m.ask('x', moment, 0);
  m.update({ t: 0.1 } as never, clear); assert.deepEqual(m.state('x')!.spot!.at, [6, 0, -9]); assert.ok(m.state('x')!.start < 0, 'at the edge of the picture it waits');
  m.update({ t: 0.5 } as never, { ...clear, yaw: -0.58 }); assert.equal(m.state('x')!.start, 0.5); m.update({ t: 3 } as never, clear); assert.equal(m.state('x'), undefined, 'and it ends');
});
test('nobody looks: it plays anyway or is dropped, and never where a wall is in the way', () => {
  const at = [{ at: [6, 0, -9] as [number, number, number] }], away = { ...clear, yaw: 1.2 }, play = new Moments(), drop = new Moments(), walled = new Moments();
  play.ask('x', { spots: at, seconds: 5, patience: 2, draw() {} }, 0); drop.ask('x', { spots: at, seconds: 5, patience: 2, unseen: 'drop', draw() {} }, 0); walled.ask('x', { spots: at, seconds: 5, life: 10, draw() {} }, 0);
  for (let t = 0; t < 3; t += 0.1) { play.update({ t } as never, { ...clear, yaw: 0.2 }); drop.update({ t } as never, { ...clear, yaw: 0.2 }); walled.update({ t } as never, { ...clear, clear: () => false }); }
  assert.ok(play.state('x')!.start > 0); assert.equal(drop.state('x'), undefined); assert.equal(walled.state('x')!.spot, null); walled.update({ t: 11 } as never, clear); assert.equal(judge(at[0], { ...away, clear: () => false }).worth, 0);
});
