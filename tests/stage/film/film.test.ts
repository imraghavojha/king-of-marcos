import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as T from 'three/webgpu';

// Just enough of a page for a scene to run in.
const listeners: Record<string, ((e: unknown) => void)[]> = {};
class Node_ { className = ''; textContent = ''; style: Record<string, string> = {}; names = new Set<string>(); classList = { contains: (n: string) => this.names.has(n), add: (n: string) => this.names.add(n), remove: (n: string) => this.names.delete(n), toggle: (n: string, on: boolean) => (on ? this.names.add(n) : this.names.delete(n)) }; card = false; append() {} querySelector() { return this.card ? this : null; } }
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

test('a shot following the bearers stays with the stage clock across a stall and a late frame', async () => {
  const { beside } = await import('../../../src/client/stage/film/scenes/beside.ts');
  const { ctx, film, run } = stage();
  Object.assign(ctx.snapshot!, { told: [] });
  assert.ok(film.play(beside, ctx));
  run(9);
  assert.ok(film.time < 7);
  Object.assign(ctx.snapshot!, { told: [{ id: 'sky/litter', at: ctx.snapshot!.tick }] });
  run(1);
  assert.equal(film.time, 8);
  ctx.snapshot!.tick += 9 * 30;
  run(0.5);
  assert.equal(film.time, 17.5);
  film.stop(ctx);
});

test('a scene gives the player back by itself, first the controls and then the picture', () => {
  const { ctx, film, run, ui } = stage();
  assert.ok(film.play(scene, ctx)); run(1); assert.ok(film.holds); assert.deepEqual(film.facing, [1, 0]); assert.ok(ui.names.has('filming'));
  assert.ok(ctx.camera.position.distanceTo(new T.Vector3(7, 7, 7)) > 1, 'the scene has the camera');
  run(2.3); assert.ok(!film.holds && film.active, 'the player walks while the camera is still coming back'); assert.equal(film.facing, null);
  run(1); assert.ok(!film.active); assert.equal(ctx.camera.position.distanceTo(new T.Vector3(7, 7, 7)), 0); assert.ok(!ui.names.has('filming'));
});
test('the last class fades on the last camera move and releases the end menu as the campaign ends', async () => {
  const { lesson } = await import('../../../src/client/stage/film/scenes/first-day.ts');
  const { ctx, film, run, ui } = stage();
  assert.ok(film.play(lesson, ctx));
  run(15.4);
  assert.ok(film.holds && !ui.names.has('over'), 'the last reply still has the picture');
  run(2.7);
  assert.ok(!film.active && ui.names.has('over'), 'menu can open on black, 2.5 seconds after completion');
  run(1);
  assert.ok(ui.names.has('over'), 'never returns to the shoulder');
});
test('skipping the last class early does not leave a black screen while the dialogue plays', async () => {
  const { lesson } = await import('../../../src/client/stage/film/scenes/first-day.ts');
  const { ctx, film, run, ui } = stage();
  Object.assign(ctx.snapshot!, { objective: { id: 'class' } });
  film.play(lesson, ctx);
  key('keydown', 'Space'); run(1); key('keyup', 'Space'); run(1);
  assert.ok(!film.active && !ui.names.has('over'));
});
test('the camera comes down to the grass only on the frame the kneeling soldiers have gone', async () => {
  const { swords } = await import('../../../src/client/stage/film/scenes/first-day.ts');
  for (const time of [7.33, 12]) {
    const { ctx, film, run } = stage();
    Object.assign(ctx.snapshot!, { told: [] }); film.play(swords, ctx);
    run(time);
    assert.ok(ctx.camera.position.y > 10, 'above the crowd');
    Object.assign(ctx.snapshot!, { told: [{ id: 'class/fluorescents', at: ctx.snapshot!.tick }] });
    run(1 / 30);
    assert.ok(ctx.camera.position.y < 2, 'the first empty frame');
    run(8);
    assert.ok(!film.active);
  }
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
test('a card or a menu in front of the film has the keys, and the press that closed it skips nothing', () => {
  const { ctx, film, run, ui } = stage(), pad = { mapping: 'standard', buttons: [{ pressed: false }] }, had = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  const press = (code: string, repeat = false) => { let taken = false; listeners.keydown.forEach((f) => f({ code, repeat, preventDefault() { taken = true; }, stopImmediatePropagation() { taken = true; } })); return taken; };
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { getGamepads: () => [pad] } });
  try {
    film.play(scene, ctx); run(0.1);
    for (const code of ['Enter', 'Space', 'KeyE']) { ui.card = true; assert.ok(!press(code), `${code} does not reach the button`); run(0.1); ui.card = false; for (let i = 0; i < 18; i++) { assert.ok(press(code, true)); run(1 / 30); } assert.ok(film.holds, `${code}, still down from there, skips`); key('keyup', code); }
    ui.card = true; pad.buttons[0].pressed = true; run(0.1); ui.card = false; run(0.6); assert.ok(film.holds, 'A, still down from there, skips');
    pad.buttons[0].pressed = false; run(0.1); pad.buttons[0].pressed = true; run(0.6); assert.ok(!film.holds, 'pressed anew it does');
  } finally { film.stop(ctx); Object.defineProperty(globalThis, 'navigator', had!); }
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
  // `film/end`, once and last: with it the film hands the mix back to the game (since f91e1feab).
  assert.deepEqual(heard.map((h) => h.id), ['knock', 'voice/phone/1', 'film/end']); assert.deepEqual(heard[0].position, [10, 2, 5]);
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
test('things on the set are built once, hidden, and ride with a place that moves', () => {
  const { ctx, film, run } = stage(), calls: string[] = []; let x = 10, root: T.Group | undefined;
  const riding: Scene = { ...scene, place: { get origin(): [number, number, number] { return [x, 2, 5]; }, yaw: 0 }, dress(r) { root = r; calls.push('dress'); return { begin: () => calls.push('begin'), end: () => calls.push('end') }; } };
  film.build(riding, ctx); film.build(riding, ctx); assert.deepEqual(calls, ['dress']); assert.equal(root!.visible, false);
  film.play(riding, ctx); assert.ok(root!.visible); run(1); const before = ctx.camera.position.x; x = 14; run(1 / 30); film.update(1 / 30, ctx);
  assert.equal(root!.position.x, 14); assert.ok(ctx.camera.position.x - before > 3, 'the camera rides too');
  film.stop(ctx); assert.equal(root!.visible, false); film.play(riding, ctx); film.stop(ctx); assert.deepEqual(calls, ['dress', 'begin', 'end', 'begin', 'end']);
});
test('nothing of the game shows over a dark ending, and a restart brings the picture back', async () => {
  const { ending, take } = await import('../../../src/client/stage/film/compose.ts'), { ctx, film, run, ui } = stage();
  film.play(ending([take(3, { from: [0, 2, 0], look: [0, 1, -5] })]), ctx); run(6); assert.ok(!film.active); assert.ok(ui.names.has('over'));
  run(5); assert.ok(ui.names.has('over')); film.reset(ctx); run(0.1); assert.ok(!ui.names.has('over'));
});
test('every scene with a set is built while its own mission loads', async () => {
  const { readdirSync, readFileSync } = await import('node:fs'), index = readFileSync('src/client/stage/film/index.ts', 'utf8'), sets = new Function(`return ${/SETS[^=]*= (\{.*?\});/s.exec(index)![1]}`)() as Record<string, string[]>;
  const dressed = new Set<string>(); for (const f of readdirSync('src/client/stage/film/scenes')) { const text = readFileSync(`src/client/stage/film/scenes/${f}`, 'utf8'); for (const m of text.matchAll(/export const (\w+)[^\n]*= [^]*?\n\}\)?;/g)) if (/^\s+dress[,(:]|[, ]dress,/m.test(m[0])) dressed.add(m[1]); }
  assert.ok(dressed.has('wake') && dressed.has('title'));
  // A scene that is written but not in SCENES yet cannot play, so it needs nothing. A signal may have another name than its scene.
  const live = new Map(/SCENES[^=]*= \{([^}]*)\}/.exec(index)![1].split(',').map((n) => n.split(':').map((x) => x.trim())).map(([signal, name = signal]) => [signal, name])); assert.ok(live.has('wake') && live.has('title') && live.get('epiphany') === 'star');
  for (const mission of readdirSync('content/missions', { withFileTypes: true })) if (mission.isDirectory()) for (const f of readdirSync(`content/missions/${mission.name}`)) if (f.endsWith('.ts'))
    for (const m of readFileSync(`content/missions/${mission.name}/${f}`, 'utf8').matchAll(/film\/(\w+)/g)) if (dressed.has(live.get(m[1])!)) assert.ok(sets[mission.name]?.includes(m[1]), `${mission.name}: ${m[1]} is missing in SETS`);
});
test('a long look brings the subject closer, a glance or a step does not', async () => {
  const { Gaze, regard, framing, hidden } = await import('../../../src/client/stage/film/gaze.ts'), { ctx } = stage(), horse = { id: 'horse', at: [10, -5, -18] as [number, number, number], size: 6 }, clear = () => true;
  const l = ctx.local as unknown as { yaw: number; pitch: number; zoom: number; state: { velocity: number[]; stance: string; vehicle: null } }; l.state.velocity = [0, 0, 0]; l.state.vehicle = null; l.zoom = 0; l.yaw = 0; l.pitch = Math.atan2(-7, 23);
  ctx.camera.position.set(10, 2, 5); const gaze = new Gaze(); gaze.subjects = [horse];
  const run = (seconds: number) => { for (let i = 0; i < seconds * 30; i++) { ctx.camera.fov = 60; gaze.update(1 / 30, ctx, true, clear); gaze.apply(ctx); } return ctx.camera.fov; };
  assert.equal(run(0.4), 60, 'a glance'); assert.ok(run(5) < 25, 'the lens has gone in'); assert.equal(gaze.at, 'horse');
  let last = ctx.camera.fov, most = 0; l.state.velocity = [1, 0, 0]; for (let i = 0; i < 90; i++) { run(1 / 30); most = Math.max(most, Math.abs(ctx.camera.fov - last)); last = ctx.camera.fov; } assert.equal(last, 60, 'a step ends it'); assert.ok(most < 3.5, `no jump, ${most.toFixed(1)}`);
  assert.equal(regard([horse], [10, 2, 5], 1.2, 0, null, clear), null, 'not beside the view'); assert.equal(regard([horse], [10, 2, 5], 0, -0.3, null, () => false), null, 'not through a wall'); assert.ok(framing(6, 24) < 16 + 4); assert.ok(hidden([0, 1.6, 3], [0, 1.4, -9], [0, 1.35, 0]) && !hidden([0.6, 1.6, 3], [2, 1.4, -9], [0, 1.35, 0]), 'his own back');
});
test('a walk keeps the player\'s camera on its own line, closer, and gives everything back', async () => {
  const { Walks } = await import('../../../src/client/stage/film/walk.ts'), { render } = await import('../../../src/client/render/api.ts'), { ctx } = stage(), walks = new Walks(), usual = render.grade;
  let on = true, last = 60, most = 0; const walk = { on: () => on, back: 1.2, low: 0.1, lens: 36, pace: 0.4, look: () => ({ stops: -1, fill: 0 }), veil: () => 0.9 }, head: [number, number, number] = [10, 3.6, 5];
  const step = () => { ctx.camera.position.set(10, 3.8, 8); ctx.camera.fov = 60; walks.update({} as never, 1 / 30, [walk], true); walks.apply(ctx, head); most = Math.max(most, Math.abs(ctx.camera.fov - last)); last = ctx.camera.fov; };
  for (let i = 0; i < 180; i++) step(); assert.ok(Math.abs(ctx.camera.position.z - 6.2) < 0.05 && ctx.camera.position.x === 10); assert.ok(Math.abs(walks.pace - 0.4) < 0.01 && walks.veil > 0.88); assert.ok(ctx.camera.fov < 37 && render.grade.stops < -0.9 && render.fill! < 0.05);
  on = false; for (let i = 0; i < 240; i++) step(); assert.equal(ctx.camera.position.z, 8); assert.equal(walks.veil, 0); assert.equal(walks.pace, 1); assert.equal(render.grade, usual); assert.equal(render.fill, null); assert.ok(most < 1.6, `no jump, ${most.toFixed(2)}`);
});
test('the dead and the fleeing do not stop a scene, a man who was knocked down does', async () => {
  const { ANIMS } = await import('../../../src/shared/constants.ts'), can = (anim: (typeof ANIMS)[number]) => { const { ctx, film } = stage([{ x: 14, anim: ANIMS.indexOf(anim), pose: 0 }]); return film.play(scene, ctx); };
  assert.equal(ANIMS[0], 'idle'); assert.ok(can('idle') && can('death') && can('flee')); assert.ok(!can('run') && !can('knockdown') && !can('attackHigh'));
});
test('a line of the player moves their own lips, a voice on the phone does not', async () => {
  const { bodies } = await import('../../../src/client/characters/players/api.ts'), { ctx, film, run } = stage(), said: string[] = []; bodies.set(0, { say: (text: string) => said.push(text) } as never);
  film.play({ ...scene, lines: [{ at: 0.5, seconds: 1, text: 'Hey.', speaker: 'phone' }, { at: 1.5, seconds: 1, text: 'No.', speaker: 'player' }] }, ctx); run(3); bodies.delete(0); assert.deepEqual(said, ['No.']);
});
test('a scene through the player\'s own eyes leaves their body out, and gives it back', () => {
  const { ctx, film } = stage(), group = new T.Group(), animator = { pose: { p: new Float32Array(300) } } as never, body = () => film.body(0, animator, {} as never, group);
  body(); assert.ok(group.visible); film.play({ ...scene, unseen: true }, ctx); assert.equal(body(), true); assert.equal(group.visible, false); film.stop(ctx); body(); assert.ok(group.visible);
});
test('a close-up of the player keeps their body solid, a wide shot and the game itself do not touch it', () => {
  const { ctx, film, run } = stage(), group = new T.Group(), animator = { pose: { p: new Float32Array(300) } } as never, body = () => film.body(0, animator, {} as never, group);
  group.position.set(10, 3.6, 5); group.updateMatrixWorld(true); assert.equal(body(), false, 'nothing plays');
  const from = (z: number): Scene => ({ ...scene, place: { origin: [10, 3.6, 5], yaw: 0 }, control: 9, home: [8, 9], shots: [{ at: 0, eye: [[0, [0, 0, z]]], look: [[0, [0, 0, 0]]], lens: [[0, 25]] }] });
  film.play(from(-0.8), ctx); run(0.5); assert.equal(body(), true, 'the lens is near'); film.stop(ctx); assert.equal(body(), false, 'the scene is over');
  film.play(from(-4), ctx); run(0.5); assert.equal(body(), false, 'far away'); film.stop(ctx);
});

test('the roof close-up clears the gameplay clip plane and focuses on the cup', async () => {
  const { above } = await import('../../../src/client/stage/film/scenes/top-down.ts');
  const shot = above.shots[1];
  assert.ok(shot.focus);
  for (const t of [2.05, 2.8, 3.78]) {
    const target = new T.Vector3(...point(shot.look, t));
    const focus = new T.Vector3(...point(shot.focus, t));
    const at = new T.Vector3(...point(shot.eye, t));
    assert.ok(focus.distanceTo(target) < 0.02);
    assert.ok(at.distanceTo(focus) < 0.7);
  }
  const { ctx, film, run } = stage();
  assert.ok(film.play(scene, ctx));
  ctx.camera.near = 0.9;
  run(0.5);
  assert.ok(ctx.camera.near <= 0.08);
  run(4);
  ctx.camera.near = 0.75;
  run(1 / 30);
  assert.equal(ctx.camera.near, 0.75);
});

test('a missing cue cannot keep the controls, even when no skip was requested', () => {
  const { film, ctx, run } = stage();
  Object.assign(ctx.snapshot!, { told: [], objective: { id: 'walk' } });
  film.play({ ...scene, cutOn: { signal: 'late', at: 1 } }, ctx);
  run(2);
  assert.ok(film.holds && film.time < 1);
  run(12);
  assert.ok(!film.holds && !film.active);
});

test('a live ending can be skipped without waiting on a black screen for the host', () => {
  const { film, ctx, run, ui } = stage();
  Object.assign(ctx.snapshot!, { objective: { id: 'walk' } });
  film.play({ ...scene, black: 7, control: Infinity }, ctx);
  key('keydown', 'Space'); run(0.65); key('keyup', 'Space'); run(0.5);
  assert.ok(!film.active && !ui.names.has('over'));
});

test('a crew member in a vehicle or on the ground prevents an ordinary scene', () => {
  const { film, ctx, me, run } = stage();
  ctx.snapshot!.players.push({ ...ctx.snapshot!.players[0], id: 3, vehicle: 0 });
  assert.equal(film.play(scene, ctx), false);
  Object.assign(ctx.snapshot!.players[1], { vehicle: null, stance: 'downed' });
  assert.equal(film.play(scene, ctx), false);
  Object.assign(ctx.snapshot!.players[1], { stance: 'stand' });
  assert.equal(film.play(scene, ctx), true);
  run(0.2);
  Object.assign(me, { vehicle: 1 });
  run(0.1);
  assert.ok(!film.holds);
});

test('a pause in the simulation does not run through the opening under the loading card', () => {
  const {film, ctx, run} = stage();
  film.play(scene, ctx); run(0.2);
  const at = film.time;
  for (let i = 0; i < 90; i++) film.camera(1 / 30,ctx);
  assert.ok(film.time < at + 0.12);
  run(4);
  assert.ok(!film.active);
});

test('a doorway clear at the spine alone is not a clear handoff', async () => {
  const { clearHeading } = await import('../../../src/client/stage/film/heading.ts');
  const open = { raycast: () => null };
  assert.equal(clearHeading(open, [0,0,0], 0), 0);
  const jamb = { raycast: (o: number[], d: number[]) => o[0] > 0.5 && d[2] > 0 && d[0] > -0.2 ? { distance: 0.8 } : null };
  assert.ok(clearHeading(jamb as never, [0,0,0], 0) < -0.2);
  // Mission 15 gave control back behind a pillar three metres ahead. A wall all the way is no pillar: there he looks where he should.
  const pillar = (half: number) => ({ raycast(from: number[], way: number[], limit: number) { if (way[2] > -0.1) return null; const k = (-3 - from[2]) / way[2]; return k > 0 && k < limit && Math.abs(from[0] + way[0] * k) < half ? { distance: k, surface: 'stone' } : null; } });
  const past = clearHeading(pillar(0.3) as never, [0, 0, 0], 0);
  assert.ok(Math.abs(past) > 0.1 && Math.abs(past) < 0.43, `past the pillar: ${past}`);
  assert.equal(clearHeading(pillar(20) as never, [0, 0, 0], 0), 0);
});

test('the truck opening explicitly accepts a driver', async () => {
  const { SCENES } = await import('../../../src/client/stage/film/index.ts');
  const { ctx, film, me, run } = stage();
  Object.assign(me, { vehicle: 0, stance: 'driving' });
  assert.ok(film.play(SCENES.hazard, ctx));
  run(1);
  assert.ok(film.holds);
  key('keydown','Space'); run(0.5); key('keyup','Space');
  assert.ok(!film.active);
});

// A blind player drove the whole mission home and saw neither the wounded man handed over nor the house fall: both films were refused to whoever sat in the van.
test('the end of Top Down is shown to whoever has just driven the van to it', async () => {
  const { SCENES } = await import('../../../src/client/stage/film/index.ts');
  for (const id of ['brothers', 'down']) {
    const { ctx, film, me, run } = stage();
    Object.assign(me, { vehicle: 0, stance: 'driving' });
    Object.assign(ctx.snapshot!, { objective: { id: 'look' }, vehicles: [{ id: 0, kind: 'suburban', position: [110, -34, 150], rotation: [0, 1, 0, 0] }] });
    assert.ok(film.play({ ...SCENES[id], dress: undefined }, ctx), id);
    run(3);
    assert.ok(film.holds, id);
  }
});

test('the last shot stays dark across the gap between the film and the final simulation tick', () => {
  const {film,ctx,run,ui} = stage();
  Object.assign(ctx, {level:{mission:{acts:[{id:'last'}]}}});
  Object.assign(ctx.snapshot!, {objective:{id:'last'}});
  film.play({...scene, control:Infinity, black:5},ctx);
  run(7.9); // 09 ends about half a second after the last shot.
  const dark = (film as unknown as { dom:{dark:{style:{opacity:string}}} }).dom.dark;
  assert.equal(dark.style.opacity,'1');
  assert.ok(film.active);
  Object.assign(ctx.snapshot!, {objective:null});
  run(0.3);
  assert.ok(!film.active && ui.names.has('over'));
  assert.equal(dark.style.opacity,'1');
});

test('a late final act that still needs play cannot trap the player in the dark', () => {
  const {film,ctx,run,ui} = stage();
  Object.assign(ctx, {level:{mission:{acts:[{id:'last'}]}}});
  Object.assign(ctx.snapshot!, {objective:{id:'last'}});
  film.play({...scene,control:Infinity,black:5},ctx);
  run(9);
  assert.ok(!film.active && !ui.names.has('over'));
  const dark = (film as unknown as { dom:{dark:{style:{opacity:string}}} }).dom.dark;
  assert.equal(dark.style.opacity,'0');
});

test('every registered scene accepts a held skip from the first shot and later, with one or four players in the snapshot', async () => {
  const {SCENES,ENDS} = await import('../../../src/client/stage/film/index.ts');
  const {ctx,film,run,me,ui} = stage();
  // The local scene controller only. No claim about network latency or
  // whether a second client that does not press Space has finished watching.
  for (const count of [1,4]) {
    const players = Array.from({length:count},(_,id)=>({...me,id,position:[10+id,2,5]}));
    Object.assign(ctx.snapshot!, {players,vehicles:[],objective:{id:'live'},told:[]});
    for (const [id,take] of [...Object.entries(SCENES),...Object.entries(ENDS)]) {
      for (const delay of [0,1.2]) {
        film.reset(ctx);
        // Keep the timing and signals. Sets that paint canvas textures
        // (the phone, for instance) require the separate browser runs.
        assert.ok(film.play({...take,dress:undefined},ctx),id);
        run(delay);
        assert.ok(film.holds,id+' before skip');
        key('keydown','Space');
        run(0.5);
        key('keyup','Space');
        assert.ok(!film.holds && !film.active,id+' after skip');
        run(0.5);
        assert.ok(!ui.names.has('over'),id+' left active play in darkness');
      }
    }
  }
});

test('return the lens within half a second even when release falls between frames', () => {
  for (const ms of [16,17,21,33,67,99]) {
    const {ctx,film} = stage();
    assert.ok(film.play(scene,ctx));
    let free = -1, home = -1;
    for (let now=0;now<4200;now+=ms) {
      ctx.snapshot!.tick++;
      film.camera(ms/1000,ctx);
      if (free<0 && !film.holds) free = now;
      if (!film.active) { home = now; break; }
    }
    assert.ok(free>=0 && home>=free);
    assert.ok(home-free<=500,`at ${ms} ms per picture, took ${home-free} ms`);
  }
});

test('a late guest joins the film where the others are, without its old sounds, or begins free when it is over', () => {
  const { ctx, film, run, ui } = stage(), heard: string[] = [], tick = ctx.snapshot!.tick;
  const off = onStageSound((n) => { if (n) heard.push(n.id); });
  try {
    assert.ok(film.play(scene, ctx, tick - 48));
    run(0.1);
    assert.ok(Math.abs(film.time - 1.7) < 0.01, String(film.time));
    assert.deepEqual(heard, []);
    film.stop(ctx);
    // His title card is still up: for the others it goes on.
    const card = ui.querySelector; ui.querySelector = (() => ({})) as never;
    const from = ctx.snapshot!.tick - 30;
    assert.ok(film.play(scene, ctx, from));
    run(1);
    ui.querySelector = card;
    run(0.1);
    assert.ok(Math.abs(film.time - 2.1) < 0.05, String(film.time));
    film.stop(ctx);
    // Who began with them sees it from its first picture.
    assert.ok(film.play(scene, ctx, ctx.snapshot!.tick - 5)); assert.equal(film.time, 0); film.stop(ctx);
    assert.equal(film.play(scene, ctx, ctx.snapshot!.tick - Math.ceil(scene.control * 30)), false);
    assert.ok(!film.holds && !film.active);
  } finally { off(); }
});

// Mission 10: the film of the names was still on the screen when the mission was over, and its end was refused.
test('the end of a mission follows a film that still runs, and an end that runs is not begun again', async () => {
  const { close, ENDS, SCENES } = await import('../../../src/client/stage/film/index.ts');
  const { ctx, film, run } = stage();
  assert.ok(film.play(SCENES.names, ctx)); run(3);
  assert.ok(film.active && !film.closes);
  assert.ok(close(film, '10-epiphany', ctx));
  assert.ok(film.closes); run(2);
  const at = film.time; assert.ok(at > 1);
  assert.ok(!close(film, '10-epiphany', ctx)); assert.equal(film.time, at);
  assert.ok(ENDS['10-epiphany'] && !close(film, '01-quiet-hours', ctx));
});
