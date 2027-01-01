import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync } from 'node:fs';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Stage } from '../../tools/lab/witness.ts';
import { quietHours } from '../../src/client/stage/missions/01.ts';
import { on, along, out, START } from '../../content/missions/01-quiet-hours/places.ts';
import { onward, waits } from '../../content/missions/01-quiet-hours/drive.ts';

test('after losing the pickup, both players can follow the turns all the way to the overpass', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '01-quiet-hours';
  const session = new Session({ mission, seed: 1, act: 'drive', players: [
    { id: 0, character: 'raghav', name: '' }, { id: 1, character: 'aadin', name: '' },
  ] }, (await levelFor(mission))());
  const { game } = session, c = game.runtime;
  const truck = c.vehicle('truck')!;
  truck.health = 0;
  assert.equal(waits(c), false, 'a wreck must not wait for passengers');
  const { snapshot } = session.step([]);
  assert.equal(truck.health, 0);
  const stage = new Stage(quietHours);
  const end = along(out.at(-1)!).s;
  for (let s = START; s < end - 26; s += 12) {
    const from = on(s).at;
    game.s.players[0].position = from;
    c.counters['drive/s'] = s;
    assert.ok(along(onward(c)).s > s, 'the destination is ahead at ' + s);
    const players = snapshot.players.map(p => ({ ...p, position: from }));
    const frame = stage.read(game, { ...snapshot, players }, []);
    const visible = frame.notes.some(n => {
      if (!n.key.startsWith('evac/')) return false;
      const next = along(n.position).s;
      return next > s && next < s + 38 && n.ground;
    });
    assert.ok(visible, 'no forward road light within walking sight at ' + s);
  }
  assert.deepEqual(onward(c), out.at(-1), 'the last direction ends on the deck');
});

test('a driver sees a solid left turn board above the bonnet before entering the junction', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '01-quiet-hours';
  const s = new Session({ mission, seed: 1, act: 'drive', players: [{ id: 0, character: 'raghav', name: '' }] }, (await levelFor(mission))());
  const { snapshot } = s.step([]);
  const sign = new Stage(quietHours).read(s.game, snapshot, []).notes.find(n => n.key === 'gate/board');
  assert.ok(sign, 'no board across the T');
  const [x, y, z] = sign.position, w = s.game.world;
  // Since it tips over it is no piece of the course any more but a panel with a weight, and that is what a car runs into (src/shared/stage-set.ts, TIPS).
  assert.ok(w.blocked(x, y + 1.5, z, 0.29, 1.7), 'nothing is there');
  assert.ok(w.boxes.some((b) => w.boxes[b.owner].panel.tips && w.hp[b.owner] > 0 && Math.hypot(b.panel.center[0] - x, b.panel.center[2] - z) < 1 && b.maxY > y + 1.5), 'a car would drive through it');
  for (const distance of [0, 10, 17]) {
    const { at: [a, b, c] } = on(START + distance);
    assert.ok(!w.covered(a, b + 2.5, c, x + Math.sin(sign.yaw) * 0.4, y + 2.4, z + Math.cos(sign.yaw) * 0.4));
    assert.ok((a - x) * Math.sin(sign.yaw) + (c - z) * Math.cos(sign.yaw) > 0);
  }
});
