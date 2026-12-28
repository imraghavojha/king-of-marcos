import assert from 'node:assert/strict';
import test from 'node:test';
import { AIDS, along } from '../../content/missions/07-high-water/places.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { Button, type Vec3 } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';
import { levelFor } from '../../tools/lab/level.ts';

const level = await levelFor('07-high-water');
const begin = (act: string, players = 1) => {
  const g = new Game({ seed: 5, mission: '07-high-water', players: (['raghav', 'aadin', 'mohit', 'dhruv'] as const).slice(0, players).map((character, id) => ({ id, name: '', character })) }, level());
  startAt(g, act);
  return g;
};
/** Stands there, cannot be hurt, and makes a noise with every other second. */
function hold(g: Game, seconds: number, at: Vec3, until: () => boolean = () => false) {
  for (let i = 0; i < seconds * 30 && !until(); i++) {
    for (const p of g.s.players) {
      p.position = [at[0] + p.id * 0.6, g.world.groundHeight(at[0] + p.id * 0.6, at[2], at[1] + 0.6), at[2]];
      p.velocity = [0, 0, 0];
      p.health = 100;
      g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: 0, yaw: 0, pitch: 0, weaponSlot: 0, buttons: i % 60 < 30 ? Button.fire : 0 });
    }
    g.tick();
  }
}

test('the company with the cloth is there within the first half minute, one player or four, and not behind the lake', () => {
  for (const players of [1, 4]) {
    const g = begin('bed', players), at: Vec3 = [480, -41.3, 118], cloth = () => g.s.bands.find((b) => b.plan === 'cloth' && b.formed);
    hold(g, 40, at, () => !!cloth());
    const b = cloth(), v = g.s.army.view;
    assert.ok(b, `${players}: nobody came`);
    assert.ok(b.slots.some((i) => g.s.army.hp[i] > 0 && Math.hypot(v.x[i] - at[0], v.z[i] - at[2]) < 40), `${players}: they are far away`);
  }
});

test('something for his wounds and for his gun lies on the way along the east bank, where one can walk to it', () => {
  const g = begin('bed');
  hold(g, 1, [480, -41.3, 118]);
  for (const at of AIDS) {
    assert.ok(g.s.pickups.some((p) => Math.hypot(p.position[0] - at[0], p.position[2] - at[2]) < 1.5), at.join());
    // On top of the bank, not under its wall.
    assert.ok(along(at[0], at[2]).off > 10 && g.world.groundHeight(at[0], at[2], at[1] + 0.6) > -42, at.join());
  }
});
