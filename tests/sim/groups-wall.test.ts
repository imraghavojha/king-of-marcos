import test from 'node:test';
import assert from 'node:assert/strict';
import { ANIMS, B, alive, field, go, groups, gunner, look, phases, run, wall, UNITS } from './groups-field.ts';

const over = (g: import('./groups-field.ts').Game, band: { state: string; since: number }) => () => g.s.players[0].health <= 0 || (band.state === 'broken' && g.s.time - band.since > 60);
const why = (e: Parameters<typeof phases>[0], id: string) => phases(e, `band/${id}/broken/`)[0]?.phase.split('/')[3];

test('shield wall: from forty metres it is a line, and it is heard before it shoots', () => {
  const { g, band } = field({ kind: 'shieldWall', far: 40 });
  const v = g.s.army.view;
  let wide = 0,
    deep = 0;
  const all = run(g, 14, (_t, g, k) => void look(g, k, band.x, band.z), (_e, t) => {
    if (t !== 120) return;
    const men = band.men.filter((i) => v.unit[i] !== UNITS.indexOf('crossbowman'));
    wide = Math.max(...men.map((i) => v.x[i])) - Math.min(...men.map((i) => v.x[i]));
    deep = Math.max(...men.map((i) => v.z[i])) - Math.min(...men.map((i) => v.z[i]));
  });
  assert.ok(wide > 2.4 && wide < 4.5, 'shoulder to shoulder, ' + wide);
  assert.ok(deep < 0.5, 'one line, ' + deep);
  // A step every 0.8 s, one sound for all of them.
  const steps = phases(all, 'band/shieldWall/step').map((e) => e.t);
  assert.ok(steps.length >= 8);
  steps.slice(1).forEach((t, n) => assert.equal(t - steps[n], 24));
});

test('shield wall: a second and more between the shutters and the bolts, and a step aside is enough', () => {
  for (const aside of [false, true]) {
    const { g, band } = field({ kind: 'shieldWall', seed: 5 });
    const all = run(g, 12, (_t, g, k) => {
      look(g, k, band.x, band.z);
      g.s.kit[k].frame.moveX = aside && band.state === 'striking' ? 1 : 0;
    }, () => band.state === 'coming' && band.strikes === 1);
    const tell = phases(all, 'bolts/brace')[0].t,
      warned = all.find((e) => e.type === 'rangedWarning')!.t,
      bolts = all.filter((e) => e.type === 'projectile'),
      hits = all.filter((e) => e.type === 'playerHurt');
    assert.ok(bolts.length >= 2, 'one volley of all of them');
    assert.ok(bolts[0].t - tell >= 33 && bolts[0].t - warned >= 33, 'time to act: ' + (bolts[0].t - tell));
    if (aside) assert.equal(hits.length, 0, 'whoever moves is not hit');
    else assert.ok(hits.reduce((n, e) => n + (e.type === 'playerHurt' ? e.amount : 0), 0) <= 45, 'whoever stands still survives one volley');
  }
});

test('shield wall: waiting until it opens costs a quarter of the shots, and with a pistol it is the only way', () => {
  const play = (weapon: 'carbine' | 'pistol', waits: boolean) => {
    let won = 0,
      shots = 0;
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const { g, band } = field({ kind: 'shieldWall', seed, weapons: [weapon] });
      const hand = gunner(seed, (g, i, d) => d - (waits && g.s.army.view.unit[i] === UNITS.indexOf('crossbowman') ? 6 : 0), () => !waits || (band.state !== 'coming' && band.state !== 'forming'));
      const all = run(g, 40, (t, g, k) => {
        hand(t, g, k);
        g.s.kit[k].frame.moveX = band.state === 'striking' ? 1 : 0;
      }, over(g, band));
      if (band.state === 'broken' && g.s.players[0].health > 0) won++;
      shots += all.filter((e) => e.type === 'shot').length;
    }
    return { won, shots };
  };
  const wise = play('carbine', true),
    hasty = play('carbine', false);
  assert.ok(wise.won >= 7, 'wise ' + wise.won);
  assert.ok(wise.shots * 2.5 < hasty.shots, `${wise.shots} against ${hasty.shots} shots`);
  const small = play('pistol', true).won,
    vain = play('pistol', false).won;
  assert.ok(small >= 5 && vain <= small - 3, `with a pistol ${small} against ${vain}`);
});

test('shield wall: alone and without a shot, round its end it breaks, and they run', () => {
  const { g, band } = field({ kind: 'shieldWall', weapons: ['knife'] });
  let left = 0,
    bare = 0,
    fled = 0;
  const v = g.s.army.view,
    shields = alive(g).filter((i) => v.shield[i]).length;
  const all = run(g, 25, (_t, g, k) => {
    const p = g.s.players[k].position,
      a = Math.atan2(p[0] - band.x, p[2] - band.z) + 0.6,
      r = Math.max(7, Math.hypot(p[0] - band.x, p[2] - band.z) * 0.97);
    look(g, k, band.x, band.z);
    go(g, k, band.x + Math.sin(a) * r, band.z + Math.cos(a) * r);
    g.s.kit[k].frame.buttons = B.sprint;
  }, () => {
    if (band.state !== 'broken' || g.s.time - band.since !== 25) return;
    left = alive(g).length;
    bare = shields - alive(g).filter((i) => v.shield[i]).length;
    fled = alive(g).filter((i) => ANIMS[v.anim[i]] === 'flee' || ANIMS[v.anim[i]] === 'kneel').length;
    return true;
  });
  assert.equal(why(all, 'shieldWall'), 'flank');
  assert.equal(left, 7, 'nobody had to die');
  assert.ok(fled >= 4, 'most of them turn: ' + fled);
  assert.ok(bare >= 2, 'shields on the ground: ' + bare);
  assert.ok(g.s.players[0].health > 50);
});

test('shield wall: a boot opens it, and so does a blast', () => {
  const kick = field({ kind: 'shieldWall', weapons: ['knife'] }),
    v = kick.g.s.army.view;
  let all = run(kick.g, 20, (_t, g, k) => {
    const p = g.s.players[k].position,
      f = g.s.kit[k].frame;
    let near = Infinity,
      best = kick.band.men[0];
    for (const i of kick.band.men) {
      const d = Math.hypot(v.x[i] - p[0], v.z[i] - p[2]);
      if (d < near) [near, best] = [d, i];
    }
    if (best === undefined) return;
    look(g, k, v.x[best], v.z[best]);
    go(g, k, v.x[best], v.z[best]);
    f.buttons = B.sprint | (near < 2.2 ? B.melee : 0);
  }, over(kick.g, kick.band));
  assert.equal(why(all, 'shieldWall'), 'kick');
  const blast = field({ kind: 'shieldWall', mission: { objectives: [{ id: 'x', kind: 'survive', seconds: 999, triggers: [{ after: 5, actions: [{ blast: 'there', radius: 5, kind: 'dynamite', damage: 145 }] }] }], areas: { there: { center: [0, 0.4, -19], radius: 1 } } } });
  all = run(blast.g, 12, (_t, g, k) => void look(g, k, 0, -20), over(blast.g, blast.band));
  assert.equal(why(all, 'shieldWall'), 'blast');
});

test('shield wall: before a doorway it stops, and then it is no wall any more. Nobody stays outside for ever', () => {
  // A room with one door, 1.2 m wide, and he sits in the middle of it.
  const walls = [wall([-3.6, 1.5, -6], [3, 1.5, 0.12]), wall([3.6, 1.5, -6], [3, 1.5, 0.12]), wall([-6.6, 1.5, 0], [0.12, 1.5, 6]), wall([6.6, 1.5, 0], [0.12, 1.5, 6]), wall([0, 1.5, 6], [6.6, 1.5, 0.12])].map((w) => ({ ...w, health: 1e6 }));
  const { g, band } = field({ kind: 'shieldWall', walls, weapons: ['knife'] });
  let first = -1;
  const were = new Set<number>();
  const v = g.s.army.view;
  const all = run(g, 75, (_t, g, k) => {
    g.s.players[k].health = 100;
    look(g, k, 0, -6);
  }, (_e, t) => {
    const in_ = alive(g).filter((i) => v.z[i] > -5.5 && Math.abs(v.x[i]) < 6),
      n = in_.length;
    in_.forEach((i) => were.add(v.id[i]));
    if (n && first < 0) first = t;
  });
  assert.equal(why(all, 'shieldWall'), 'ground');
  const end = phases(all, 'band/shieldWall/broken')[0].t;
  assert.ok(end < 45 * 30, 'and not too late: ' + end / 30);
  assert.ok(first >= end - 30, 'he is safe in there as long as the wall stands');
  assert.ok(were.size >= 2, 'then they come in one by one: ' + were.size);
  assert.equal(phases(all, 'crowd/scatter').length, 0, 'nobody has been beaten');
});

test('shield wall: the same after a save, for a late joiner, and with one to four players', () => {
  const one = field({ kind: 'shieldWall', players: 2, seed: 8 });
  run(one.g, 6);
  const save = one.g.save(),
    after = () => {
      run(one.g, 8);
      return JSON.stringify([groups.running(one.g), one.g.s.players.map((p) => [p.position, p.health]), [...one.g.s.army.view.x.slice(0, 12)], one.g.s.seed]);
    },
    straight = after();
  one.g.restore(save);
  assert.equal(after(), straight);
  // Somebody new comes in the middle of it, beside the others.
  one.g.restore(save);
  one.g.join({ id: 7, character: one.g.s.players[0].character, name: '' });
  run(one.g, 10);
  assert.ok(groups.running(one.g)[0].strikes > 0);
  for (const players of [1, 2, 3, 4]) {
    const { g, band, men } = field({ kind: 'shieldWall', players });
    assert.deepEqual(men, groups.card('shieldWall').units(players, 'regular'));
    // Two or more: one keeps it busy, the others walk round it.
    const all = run(g, 30, (_t, g, k) => {
      look(g, k, band.x, band.z);
      if (k) go(g, k, band.x + 9 * (k % 2 ? 1 : -1), band.z - 3);
      else go(g, k, 0, band.z + 10);
    }, over(g, band));
    if (players > 1) assert.equal(why(all, 'shieldWall'), 'flank', players + ' players');
  }
});
