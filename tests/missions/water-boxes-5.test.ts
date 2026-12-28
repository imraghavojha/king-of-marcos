import { existsSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { inHouse, LAKE, POCKETS } from '../../content/missions/05-still-water/places.ts';

const mission = '05-still-water';
test('whoever steers a boat does not go through the tin boxes over the theatre, neither with the bow nor with the side, and gets away again', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const level = await levelFor(mission);
  for (const [box, side] of [[0, 0], [1, 1], [2, 2], [0, 3]]) {
    const g = new Session({ mission, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }], act: 'house' }, level()).game, [p] = g.s.players, { course } = g.world;
    for (let n = 0; n < 30; n++) g.tick();
    const v = g.s.vehicles.find((b) => b.kind === 'glassBoat')!, piece = course!.def.pieces!.findIndex((q) => q.id === 'boxes'), { at, yaw } = course!.def.pieces![piece];
    const [x, z] = POCKETS[box], c = Math.cos(yaw ?? 0), s = Math.sin(yaw ?? 0), middle = [at[0] + x * c + z * s, at[2] - x * s + z * c], turn = side * Math.PI / 2 + 0.4;
    assert.ok(Math.hypot(inHouse([middle[0], LAKE, middle[1]])[0] - x, inHouse([middle[0], LAKE, middle[1]])[2] - z) < 0.01);
    v.position = [middle[0] + Math.sin(turn) * 11, LAKE, middle[1] + Math.cos(turn) * 11]; v.yaw = turn; v.speed = 0;
    p.position = [v.position[0], LAKE + 0.45, v.position[2]]; p.vehicle = v.id; p.stance = 'driving'; v.occupants = [p.id];
    let nearest = Infinity, away = 0;
    // The deck is 2.52 m by 6.16 m.
    const deep = () => Math.max(...[-1.84, -0.92, 0, 0.92, 1.84].map((k) => course!.overlap(v.position[0] - Math.sin(v.yaw) * k, v.position[1] + 0.25, v.position[2] - Math.cos(v.yaw) * k, 1.26, 1.2)));
    let worst = 0;
    // At it, then with the wheel hard over, then back.
    for (let n = 0; n < 420; n++) {
      p.health = v.health = 100;
      g.input(0, { seq: g.s.time + 1, moveX: n > 150 && n < 270 ? (side % 2 ? 1 : -1) : 0, moveY: n < 270 ? 1 : -1, yaw: v.yaw, pitch: 0, weaponSlot: 0, buttons: 0 });
      g.tick();
      const d = Math.hypot(v.position[0] - middle[0], v.position[2] - middle[1]);
      nearest = Math.min(nearest, d); away = d; worst = Math.max(worst, deep());
    }
    assert.equal(p.vehicle, v.id);
    assert.ok(nearest < 7, `box ${box}: it never came near, ${nearest.toFixed(1)} m`);
    assert.ok(worst < 0.1, `box ${box}, from side ${side}: ${worst.toFixed(2)} m inside, nearest ${nearest.toFixed(1)}`);
    assert.ok(away > nearest + 1.5, `box ${box}: it does not get away, ${away.toFixed(1)} after ${nearest.toFixed(1)}`);
  }
});
