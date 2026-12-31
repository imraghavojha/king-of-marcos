// Whoever falls against a bonnet, a table or a low wall stays near the ground. Limbs that were inside of something when they became bodies once threw him two metres up.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { Body } from '../../src/client/characters/physical/body.ts';
import { B, STORED } from '../../src/client/characters/players/data.ts';

const folder = 'assets/built/characters/players';
test('nobody is thrown into the air by what he falls against', { skip: existsSync(`${folder}/motion.json`) ? false : 'the players are not built here' }, async () => {
  const { run, SCENES } = await import('../../tools/characters/physical/course.ts'), show = Body.prototype.show; let top = 0;
  Body.prototype.show = function (pose) { show.call(this, pose); if (this.state === 'down') top = Math.max(top, this.out.p[1]); };
  try {
    for (const [name, hy, hz] of [['bonnet', 0.5, 2.2], ['table', 0.38, 0.5], ['low wall', 0.38, 0.16]] as const) for (const away of [0.1, 0.2, 0.3, 0.45]) for (const [x, z] of [[2, -3], [-2, -3], [0.3, -4], [0.3, -5.5]]) {
      SCENES.thrown = { title: name, seconds: 2, view: [0, 0, 5], things: () => [{ ...SCENES['over-wall'].things!(0)[0], hy, y: hy, hz, z: -hz - 0.2 - away }], blows: [[0.5, { kind: 'shove', part: 'torso', push: [x, 0.3, z] }, { floored: 60, metres: 0.3 }]] };
      top = 0; await run('thrown', 'b', { folder }); assert.ok(top < 1.25, `${name} ${away} m away, pushed ${x}, ${z}: his hips were ${top.toFixed(2)} m up`);
    }
  } finally { Body.prototype.show = show; delete SCENES.thrown; }
});

test('a car takes him along and does not drive through him', { skip: existsSync(`${folder}/motion.json`) ? false : 'the players are not built here' }, async () => {
  const { run, SCENES } = await import('../../tools/characters/physical/course.ts'), show = Body.prototype.show;
  for (const name of ['car-hit', 'car-tall', 'car-dead']) {
    let deep = 0, top = 0, last = 0;
    // The box goes up to the roof over its whole length, a car has a bonnet: over the first 1.15 m he is inside only below 0.9 m, behind that up to the roof.
    // Before 31 December hips that lay on the bonnet of a tall car counted as 1.1 m inside of it, and hips that hung 60 cm above it as right.
    Body.prototype.show = function (pose) { show.call(this, pose); if (this.state === 'off') return; const y = this.out.p[1]; last = y; top = Math.max(top, y); for (const t of this.things.slice(0, this.count)) if (t.kind === 'car' && y < t.y + t.hy) { const into = t.hz - Math.abs(this.out.p[2] - t.z), low = y < t.y - t.hy + 0.9; deep = Math.max(deep, low ? into : into - 1.15); } };
    try { await run(name, 'b', { folder }); } finally { Body.prototype.show = show; }
    assert.ok(deep < 0.25, `${name}: his hips were ${deep.toFixed(2)} m inside of the car`); assert.ok(top < 1.9, `${name}: his hips were ${top.toFixed(2)} m up`); assert.ok(last < 1.25, `${name}: at the end his hips are ${last.toFixed(2)} m up, over the bonnet and not on it`);
  }
});

test('a car that never touches him takes his legs away at once', { skip: existsSync(`${folder}/motion.json`) ? false : 'the players are not built here' }, async () => {
  const { run } = await import('../../tools/characters/physical/course.ts'), show = Body.prototype.show; let frames = 0, legs = 0, low = 9;
  Body.prototype.show = function (pose) { show.call(this, pose); if (this.state !== 'down') return; const p = this.out.p, t = ++frames / 60; if (frames === 18) legs = p[5 * 3 + 2] - (p[B.footL * 3 + 2] + p[B.footR * 3 + 2]) / 2; if (p[1] < 0.45) low = Math.min(low, t); };
  let log: string[]; try { log = (await run('car-thrown', 'b', { folder })).log; } finally { Body.prototype.show = show; }
  if (process.env.SAY) console.log({ legs, low });
  // He is thrown towards minus z: after 0.3 s his feet are ahead of his head. Whoever is only pushed falls forward, head first.
  assert.ok(log!.some((l) => l.includes('hit by the car'))); assert.ok(legs > 0.25, `after 0.3 s his feet are ${legs.toFixed(2)} m ahead of his head`); assert.ok(low < 0.6, `his hips are down after ${low.toFixed(2)} s`);
});

test('a car in the game itself turns him over its bonnet, it does not push him along upright', { skip: existsSync(`${folder}/motion.json`) ? false : 'the players are not built here' }, async () => {
  const { gait } = await import('../../src/shared/gait.ts'), { real } = await import('../../tools/characters/physical/real.ts'), show = Body.prototype.show, was = gait.on; gait.on = true;
  try { for (const from of [0, 45, 90, 180, 270, 315]) { let frames = 0, up = 9, low = 9; Body.prototype.show = function (pose) { show.call(this, pose); if (this.state !== 'down') return; if (++frames === 27) up = this.out.p[B.head * 3 + 1] - this.out.p[1]; if (frames > 9) for (let i = 0; i < STORED; i++) low = Math.min(low, this.out.p[i * 3 + 1]); };
    await real('car', from); if (process.env.SAY) console.log(from, up, low); assert.ok(up < 0.5, `from ${from}: 0.45 s after it his head is still ${up.toFixed(2)} m above his hips`); assert.ok(low > -0.1, `from ${from}: a joint of his is ${(-low).toFixed(2)} m inside of the road`); } } finally { Body.prototype.show = show; gait.on = was; }
});

test('over a low wall goes all of him, and none of him through it', { skip: existsSync(`${folder}/motion.json`) ? false : 'the players are not built here' }, async () => {
  const { run } = await import('../../tools/characters/physical/course.ts'), show = Body.prototype.show;
  for (const name of ['over-wall', 'over-wall-led']) {
    let deep = 0, top = 0, end = 0; Body.prototype.show = function (pose) { show.call(this, pose); if (this.state !== 'down') return; const p = this.out.p; top = Math.max(top, p[1]); end = p[2]; for (let i = 0; i < p.length; i += 3) if (p[i + 1] < 0.7) deep = Math.max(deep, 0.16 - Math.abs(p[i + 2] + 0.95)); };
    try { await run(name, 'b', { folder }); } finally { Body.prototype.show = show; }
    assert.ok(deep < 0.07, `${name}: a joint was ${deep.toFixed(2)} m inside of the wall`); assert.ok(top < 1.2, `${name}: his hips were ${top.toFixed(2)} m up`); assert.ok(name === 'over-wall' ? end > -0.79 : end < -1.11, `${name}: he came to rest at ${end.toFixed(2)}`);
  }
});

test('the dead lie still, also when others step over them', { skip: existsSync(`${folder}/motion.json`) ? false : 'the players are not built here' }, async () => {
  const { run, SCENES } = await import('../../tools/characters/physical/course.ts'), show = Body.prototype.show, man = (x: number, z: number) => ({ ...SCENES['run-man'].things!(0)[0], x, z });
  // Three men who come to stand where he lies, each from another side, as they do in the game.
  const walks = (t: number, at: [number, number], from: [number, number], when: number) => { const k = Math.min(1, Math.max(0, (t - when) / 0.8)); return man(from[0] + (at[0] - from[0]) * k, from[1] + (at[1] - from[1]) * k); };
  for (const [name, push, blows] of [['falls back', [0, 2.6], 0], ['falls forward', [0.4, -2.4], 0], ['falls aside', [2.4, 0.5], 0], ['is struck again', [0.3, 2.4], 6]] as const) for (const [k, seat] of [[0, 0.1], [1, 0.45], [2, 0.8]] as const) {
    SCENES.trodden = { title: name, seconds: 5, view: [0, 0, 5], things: (t) => [walks(t, [0.1, 0.3 + seat], [2, -1], 1.4), walks(t, [-0.35, seat], [-2, -1], 1.7), walks(t, [0.4, seat + 0.5], [2, 2], 2)],
      blows: [[0.5, { kind: 'shot', part: 'torso', push: [push[0], 0, push[1]], at: [0.05, 1.25, -0.1], hard: 1 }, { reel: 1.5, dead: true, floored: 9999 }], ...Array.from({ length: blows }, (_, i) => [2.4 + i * 0.3, { kind: 'shove', part: 'torso', push: [3, 1, -4] }, { metres: 0.2 }] as never)] };
    let lay = 0, low = 9, high = 0, turns = 0, side = 0, late = 0, x = 0, z = 0; const t0 = [0]; Body.prototype.show = function (pose) { show.call(this, pose); if (this.state !== 'down' || this.grounded < 0.5) return; t0[0] += 1 / 60; const p = this.out.p, up = this.out.q; if (!lay++) { x = p[0]; z = p[2]; }
      low = Math.min(low, p[1]); high = Math.max(high, p[1] - low); const w = up[3], X = up[0], Y = up[1], Z = up[2], back = 2 * (Y * Z - w * X), now = Math.abs(back) > 0.5 ? Math.sign(back) : side; if (side && now && now !== side) turns++; side = now || side; if (t0[0] > 1.5) late = Math.max(late, Math.hypot(p[0] - x, p[2] - z)); if (t0[0] <= 1.5) { x = p[0]; z = p[2]; } };
    try { await run('trodden', 'b', { folder }); } finally { Body.prototype.show = show; delete SCENES.trodden; }
    if (process.env.SAY) console.log(name, k, { lay, high: +high.toFixed(2), turns, late: +late.toFixed(2) });
    // Half a second of it was seen. Whoever has lain still for 0.4 s is not worked out any more (freeze in body.ts), and nothing is counted from then on.
    assert.ok(lay > 30, `${name} ${k}: he lies`); assert.ok(high < 0.12, `${name} ${k}: his hips rose ${high.toFixed(2)} m again`); assert.equal(turns, 0, `${name} ${k}: he turned over`); assert.ok(late < 0.05, `${name} ${k}: moved ${late.toFixed(2)} m long after`);
  }
});

test('a fence the game has thrown him over does not hold the drawn man back: he never hangs there and jumps after', { skip: existsSync(`${folder}/motion.json`) ? false : 'the players are not built here' }, async () => {
  const { run, SCENES } = await import('../../tools/characters/physical/course.ts'), show = Body.prototype.show;
  for (const kind of ['rail', 'wall'] as const) for (const high of [0.45, 0.65]) {
    SCENES.gone = { title: 'gone', seconds: 2.6, view: [1.2, 0.2, 5], things: () => [{ kind, x: 0, y: high, z: -1.1, hx: 3, hy: high, hz: 0.12, yaw: 0, vx: 0, vz: 0, ghost: true } as never], blows: [[0.5, { kind: 'shove', part: 'torso', push: [0, 2.8, -5.4] }, { floored: 60 }]] };
    let far = 0, jump = 0, was: number[] | null = null; Body.prototype.show = function (pose) { show.call(this, pose); const g = (this as unknown as { guide: { led?: boolean; x: number; z: number } | null }).guide; if (this.state !== 'down' || !g?.led) return; const p = this.out.p; far = Math.max(far, Math.hypot(p[0] - g.x, p[2] - g.z)); if (was) jump = Math.max(jump, Math.hypot(p[0] - was[0], p[2] - was[1])); was = [p[0], p[2]]; };
    try { await run('gone', 'b', { folder }); } finally { Body.prototype.show = show; delete SCENES.gone; }
    assert.ok(far < 0.7 && jump < 0.25, `${kind}, ${high * 2} m high: ${far.toFixed(2)} m from the game, ${jump.toFixed(2)} m in one picture`);
  }
});
test('who comes down on his feet beside a floor that ran on goes to the ground before he gets up, and is not pulled down there in one picture', { skip: existsSync(`${folder}/motion.json`) ? false : 'the players are not built here' }, async () => {
  const { moved } = await import('../../tools/characters/physical/moved.ts');
  for (const name of ['flat', 'flat-off']) { const o = await moved(name); assert.ok(o.jump < 0.17 && o.off < 0.45 && o.mean < 0.15 && o.lost === 0, `${name}: ${o.jump} m in one picture, ${o.off} m from the game at most, ${o.mean} on average`); }
});
test('a throw takes him as he is: out of a run, a sprint, a duck, an aim or a stagger no joint leaps, and pushed from behind he does not go down head first', { skip: existsSync(`${folder}/motion.json`) ? false : 'the players are not built here' }, async () => {
  const { start } = await import('../../tools/characters/physical/takes.ts');
  for (const does of ['stands', 'runs', 'sprints', 'sideways', 'ducks', 'aims', 'reels']) for (const from of ['behind', 'side', 'up']) { const o = await start(does, from, 44); assert.ok(o.early < 0.2, `${o.name}: ${o.early} m beyond its speed in one picture`); if (from === 'behind') assert.ok(o.dives < 0.3, `${o.name}: his head ${o.dives} m below his hips`); }
});
test('up the way he lies: he does not spin on two feet that stand, he turns with steps when he is up', { skip: existsSync(`${folder}/motion.json`) ? false : 'the players are not built here' }, async () => {
  const { moved } = await import('../../tools/characters/physical/moved.ts'); const hips: number[] = []; let most = 0;
  await moved('towed', undefined, (_t, j, _p, b) => { if (b && b.rising > 0.9 || hips.length) hips.push(Math.atan2(j[72] - j[60], j[74] - j[62])); });
  for (let i = 6; i < hips.length; i++) most = Math.max(most, Math.abs(Math.atan2(Math.sin(hips[i] - hips[i - 6]), Math.cos(hips[i] - hips[i - 6]))) * 57.3);
  assert.ok(hips.length > 60 && most < 28, `${most.toFixed(0)} degrees in a tenth of a second`);
});

test('whoever is knocked down on the way up does not stay under the flight that the game sees', { skip: existsSync(`${folder}/motion.json`) ? false : 'the players are not built here' }, async () => {
  const { moved, SCENES } = await import('../../tools/characters/physical/moved.ts'), at: [number, number, number] = [0, 0, 0];
  SCENES.knocked = { course: { pieces: [{ id: 'ground', at: [0, 0, 0], blocks: [{ at: [0, -0.5, 0], half: [60, 0.5, 60] }], keys: [] }] }, start: at, act: (g, t) => { if (t === 20) g.runtime.act({ throw: [0, 6.2, -4.3] }); }, seconds: 3 };
  try {
    for (const knocks of [false, true]) {
      let under = 0, done = false;
      await moved('knocked', undefined, (t, joints, p, body) => {
        if (p.velocity[1] === 0 || !p.floored) return; // only while the game has him in the air
        const parts = (body!.body as unknown as { parts: { linvel(): { x: number; y: number; z: number }; setLinvel(v: object, wake: boolean): void }[] }).parts;
        if (knocks && !done && p.velocity[1] < 5) { done = true; for (const b of parts) { const v = b.linvel(); b.setLinvel({ x: v.x, y: -1, z: v.z }, true); } }
        under = Math.max(under, p.position[1] - joints[1]);
      });
      assert.equal(done, knocks); assert.ok(under < 0.35, `${knocks ? 'knocked down' : 'thrown'}: his hips were ${under.toFixed(2)} m under the feet of the game's man`);
    }
  } finally { delete SCENES.knocked; }
});

test('whoever falls past an edge does not leave his body lying on it', { skip: existsSync(`${folder}/motion.json`) ? false : 'the players are not built here' }, async () => {
  const { moved, SCENES } = await import('../../tools/characters/physical/moved.ts');
  SCENES.edge = { course: { pieces: [{ id: 'ground', at: [0, 0, 0], blocks: [{ at: [0, -0.5, 0], half: [60, 0.5, 60] }], keys: [] }, { id: 'deck', at: [0, 9, 0], blocks: [{ at: [0, -0.2, 3], half: [4, 0.2, 3], surface: 'metal' }], keys: [] }] }, start: [0, 9, 0.35], act: (g, t) => { if (t === 20) g.runtime.act({ throw: [0, 0.5, -1.4] }); }, seconds: 3 };
  try {
    let above = 0, back = 0;
    await moved('edge', undefined, (_, joints, p, body) => {
      if (!p.floored) return; const parts = (body!.body as unknown as { parts: { linvel(): { x: number; y: number; z: number }; setLinvel(v: object, wake: boolean): void }[] }).parts;
      if (back++ < 14) for (const b of parts) { const v = b.linvel(); b.setLinvel({ x: v.x, y: v.y, z: 0.6 }, true); } // something holds him back on the deck
      above = Math.max(above, joints[1] - p.position[1]);
    });
    assert.ok(above < 2, `his hips were ${above.toFixed(2)} m above the feet of the game's man`);
  } finally { delete SCENES.edge; }
});
