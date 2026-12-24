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
