import test from 'node:test';
import assert from 'node:assert/strict';
import { B, UNITS, alive, field, look, phases, run, wall, why, wound } from './groups-field.ts';

const DOG = UNITS.indexOf('dog'),
  MASTER = UNITS.indexOf('falconer');

test('falconer and dogs: first the bird is over him, then the dogs, then an arrow', () => {
  const { g, band } = field({ kind: 'falconDogs', far: 30, weapons: ['knife'] });
  const all = run(g, 16, (_t, g, k) => void look(g, k, band.x, band.z), () => band.state === 'open');
  const call = phases(all, 'band/falconDogs/coming')[0].t,
    strike = phases(all, 'band/falconDogs/striking')[0].t,
    hurt = all.find((e) => e.type === 'playerHurt')!.t;
  assert.ok(strike - call >= 80, 'he is found, but nothing happens yet');
  assert.ok(hurt - strike >= 60, 'the dogs need their time: ' + (hurt - strike));
  assert.ok(g.s.players[0].health > 40);
});

test('falconer and dogs: under a roof they lose him, and give up', () => {
  const roof = [{ ...wall([0, 3, 0], [4, 0.1, 4]), kind: 'roof' as const, health: 1e6 }];
  const { g, band } = field({ kind: 'falconDogs', far: 30, walls: roof, weapons: ['knife'] });
  const all = run(g, 25, (_t, g, k) => void look(g, k, band.x, band.z), () => band.state === 'broken');
  assert.equal(phases(all, 'band/falconDogs/striking').length, 0);
  assert.equal(why(all, 'falconDogs'), 'blind');
});

test('falconer and dogs: in smoke and in water too', () => {
  for (const how of ['blind', 'water'] as const) {
    const { g, band } = field({ kind: 'falconDogs', far: 30, weapons: ['knife'] });
    // There is no river on the test field, so the world is asked to say there is one.
    if (how === 'water') g.world.waterHeight = (x, z) => (Math.hypot(x, z) < 5 ? 0.8 : -Infinity);
    const all = run(g, 25, (t, g, k) => {
      look(g, k, band.x, band.z);
      if (how === 'blind' && t % 60 === 0) g.s.smoke.push({ soldier: 60000 + t, position: [0, 1, 0], radius: 3.6, ticks: 90 });
    }, () => band.state === 'broken');
    assert.equal(why(all, 'falconDogs'), how);
  }
});

test('falconer and dogs: shoot the bird down', () => {
  let down = 0;
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const { g, band } = field({ kind: 'falconDogs', far: 30, seed, weapons: ['pumpShotgun'] });
    const all = run(g, 25, (t, g, k) => {
      const bird = g.s.birds[0],
        f = g.s.kit[k].frame,
        p = g.s.players[k];
      if (!bird) return void look(g, k, band.x, band.z);
      // He steps back, or it hangs straight over his head.
      f.moveY = -1;
      const off = look(g, k, bird.position[0], bird.position[2], bird.position[1]);
      f.buttons = !p.ammo ? B.reload : off < 0.06 && t % 24 < 3 ? B.fire | B.aim : B.aim;
    }, () => band.state === 'broken' || g.s.players[0].health <= 0);
    if (why(all, 'falconDogs') === 'blind') down++;
  }
  assert.ok(down >= 4, String(down));
});

test('falconer and dogs: without their master the dogs run', () => {
  const { g, band } = field({ kind: 'falconDogs', far: 30, weapons: ['knife'] });
  run(g, 5, (_t, g, k) => void look(g, k, band.x, band.z));
  wound(g, band.men.find((i) => g.s.army.view.unit[i] === MASTER)!, 999, [0, 0, 3], 'bullet');
  run(g, 1);
  const dogs = alive(g).filter((i) => g.s.army.view.unit[i] === DOG);
  assert.equal(band.state, 'broken');
  assert.ok(dogs.length && dogs.every((i) => g.s.army.panic[i] > 0));
});
