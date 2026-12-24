// Whoever falls against a bonnet, a table or a low wall stays near the ground. Limbs that were inside of something when they became bodies once threw him two metres up.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { Body } from '../../src/client/characters/physical/body.ts';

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
    let deep = 0, top = 0; Body.prototype.show = function (pose) { show.call(this, pose); if (this.state === 'off') return; top = Math.max(top, this.out.p[1]); for (const t of this.things.slice(0, this.count)) if (t.kind === 'car' && this.out.p[1] < t.y + t.hy) deep = Math.max(deep, t.hz - Math.abs(this.out.p[2] - t.z)); };
    try { await run(name, 'b', { folder }); } finally { Body.prototype.show = show; }
    assert.ok(deep < 0.25, `${name}: his hips were ${deep.toFixed(2)} m inside of the car`); assert.ok(top < 1.9, `${name}: his hips were ${top.toFixed(2)} m up`);
  }
});

test('over a low wall goes all of him, and none of him through it', { skip: existsSync(`${folder}/motion.json`) ? false : 'the players are not built here' }, async () => {
  const { run } = await import('../../tools/characters/physical/course.ts'), show = Body.prototype.show;
  for (const name of ['over-wall', 'over-wall-led']) {
    let deep = 0, top = 0, end = 0; Body.prototype.show = function (pose) { show.call(this, pose); if (this.state !== 'down') return; const p = this.out.p; top = Math.max(top, p[1]); end = p[2]; for (let i = 0; i < p.length; i += 3) if (p[i + 1] < 0.7) deep = Math.max(deep, 0.16 - Math.abs(p[i + 2] + 0.95)); };
    try { await run(name, 'b', { folder }); } finally { Body.prototype.show = show; }
    assert.ok(deep < 0.07, `${name}: a joint was ${deep.toFixed(2)} m inside of the wall`); assert.ok(top < 1.2, `${name}: his hips were ${top.toFixed(2)} m up`); assert.ok(name === 'over-wall' ? end > -0.79 : end < -1.11, `${name}: he came to rest at ${end.toFixed(2)}`);
  }
});
