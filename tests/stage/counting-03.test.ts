import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { dineIn } from '../../src/client/stage/missions/03.ts';
import { bearing } from '../../src/client/stage/company.ts';
import { satDown } from '../../src/client/characters/army/king.ts';
import { handed, type Case } from '../../tools/lab/contact.ts';

test('the quartermaster sits down where he fought: one man all the way, never two and never none', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '03-dine-in', s = new Session({ mission, players: [{ id: 0, name: '', character: 'raghav' }], seed: 1 }, (await levelFor(mission))());
  const g = s.game, stage = new Stage(dineIn), still = { seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 };
  const step = () => { g.s.players[0].health = 100; const { snapshot, events } = s.step([still]); return { snapshot, him: stage.read(g, snapshot, events).notes.find((n) => n.key === 'counting') }; };
  step();
  g.runtime.act({ goto: 'house' });
  for (let k = 0; k < 150; k++) step();
  const v = g.s.army.view, i = v.id.indexOf(g.runtime.boss('quartermaster')?.id ?? -1);
  assert.ok(i >= 0, 'he is there and stands');
  // Turned away from where he will look when he sits.
  v.yaw[i] = 0;
  const was = [v.x[i], v.y[i], v.z[i]];
  g.runtime.act({ goto: 'keys' });
  const poses: string[] = [];
  let yaw: number | undefined, sat = 0;
  for (let k = 0; k < 90; k++) {
    const { snapshot, him } = step(), { soldiers: a } = snapshot, dead = a.anim[i] === 21, drawn = !dead || !satDown('quartermaster', snapshot.told);
    assert.equal(+drawn + +!!him, 1, `exactly one of him in step ${k}`);
    if (!him) { [was[0], was[1], was[2]] = [a.x[i], a.y[i], a.z[i]]; yaw = a.yaw[i]; continue; }
    assert.ok(Math.hypot(him.position[0] - was[0], him.position[2] - was[2]) < 0.2, 'where he stood');
    assert.ok(Math.abs(him.yaw! - yaw!) < 0.25, `turns, and is not turned: ${(him.yaw! - yaw!).toFixed(2)}`);
    yaw = him.yaw;
    if (poses.at(-1) !== him.pose) poses.push(him.pose!);
    if (him.pose === 'write') sat++;
  }
  assert.deepEqual(poses.map((p) => bearing('quartermaster', p).gesture), ['snapshot', 'kneel', 'eat'], 'on his feet, on a knee, on the floor');
  assert.ok(sat > 5);
});
test('a dead man who is no quartermaster, or one before he gave up, stays where he fell', () => {
  assert.equal(satDown('king', [{ id: 'host/beaten', at: 1 }]), false);
  assert.equal(satDown('quartermaster', []), false);
  assert.equal(satDown(undefined, [{ id: 'host/beaten', at: 1 }]), false);
});
test('the finder: one half of a man handed over is out of sight, and still he is one man', () => {
  const seen = (kind: Case['kind'], worst: number, x = 0) => ({ kind, worst, at: [x, 0, 0] }) as Case;
  assert.deepEqual(handed([seen('appears', 12)], [{ kind: 'vanishes', worst: 10, at: [0, 0, 0] }]), []);
  assert.deepEqual(handed([seen('vanishes', 10)], [{ kind: 'appears', worst: 12, at: [0, 0, 0] }]), []);
  // One for one, close by, at the same time, and the other way round.
  assert.equal(handed([seen('appears', 12), seen('appears', 12, 0.5)], [{ kind: 'vanishes', worst: 10, at: [0, 0, 0] }]).length, 1);
  assert.equal(handed([seen('appears', 12)], [{ kind: 'vanishes', worst: 10, at: [3, 0, 0] }]).length, 1);
  assert.equal(handed([seen('appears', 40)], [{ kind: 'vanishes', worst: 10, at: [0, 0, 0] }]).length, 1);
  assert.equal(handed([seen('appears', 12)], [{ kind: 'appears', worst: 10, at: [0, 0, 0] }]).length, 1);
});
