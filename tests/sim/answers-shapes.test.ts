// What each answer looks like and what one can do about it. The habits come from his last mission.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Vec3 } from '../../src/shared/types.ts';
import { UNITS } from '../../src/shared/constants.ts';
import { ANSWERS, army, defend, explode, inside, leads, run, shoot, town, wound } from './choice-world.ts';
import { HABIT, had, play, has, answered, men, look } from './answers-play.ts';
import { later } from './clock.ts';

test('explosives: a group on its way keeps apart, so the best grenade gets fewer, and it kills whoever it lands on', () => {
  const caught = (habit: boolean) => {
    let killed = 0,
      apart = 0,
      games = 0;
    for (let seed = 1; seed <= 110; seed++) {
      const g = town({ seed, difficulty: 'hard', habits: habit ? [had('blast')] : [] }),
        v = g.s.army.view,
        p = g.s.players[0].position;
      let group: number[] = [];
      // The first group in sight that is still on its way to him, 12 to 34 m off.
      play(g, 60, () => group.length >= 4, () => {
        group = [...Array(v.count).keys()].filter((i) => {
          const d = Math.hypot(v.x[i] - p[0], v.z[i] - p[2]);
          return g.s.army.hp[i] > 0 && !v.pose[i] && !(v.flags[i] & 8) && d > 12 && d < 34;
        });
      });
      if (group.length < 4) continue;
      run(g, 25);
      group = men(g, group);
      games++;
      for (const i of group) apart += Math.min(...group.filter((j) => j !== i).map((j) => Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j]))) / group.length;
      const near = (i: number) => group.filter((j) => Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j]) < 3).length,
        aim = group.reduce((a, b) => (near(b) > near(a) ? b : a));
      inside(g, () => explode(g, [v.x[aim], v.y[aim] + 0.4, v.z[aim]], 6, 'grenade' as never, 210));
      run(g, 2);
      killed += group.length - men(g, group).length;
      assert.ok(g.s.army.hp[aim] <= 0, 'whoever it lands on is dead');
    }
    assert.ok(games >= 10, games + ' games');
    return { killed: killed / games, apart: apart / games, games };
  };
  const before = caught(false),
    after = caught(true);
  assert.ok(after.apart > before.apart * 1.2, JSON.stringify({ before, after }));
  // Dearer, not useless. Over 330 seeds it is 3.3 men before and 2.0 after.
  assert.ok(after.killed < before.killed * 0.85 && after.killed > before.killed * 0.45, JSON.stringify({ before, after }));
});
test('standing still: pots fly half a second before the smoke, it blinds them too, and a blast clears it', () => {
  const { g } = answered('still');
  let thrown = 0;
  play(g, 60, () => army(g).pots.length > 0 && !!(thrown = g.s.time));
  assert.ok(thrown, 'nobody threw');
  const [[lands, x, , z]] = army(g).pots,
    p = g.s.players[0],
    d = Math.hypot(x - p.position[0], z - p.position[2]);
  assert.ok(lands - thrown >= 12, 'in the air for ' + (lands - thrown) / 30);
  assert.ok(d > 4, 'between them and him, not on him: ' + d);
  run(g, 20);
  assert.ok(g.s.smoke.length >= 1);
  const cloud = [...g.s.smoke[0].position] as Vec3;
  inside(g, () => explode(g, cloud, 6, 'grenade' as never, 1));
  run(g, 2);
  assert.ok(!g.s.smoke.some((c) => Math.hypot(c.position[0] - cloud[0], c.position[2] - cloud[2]) < 2), 'cleared');
  // Without a blast it is gone after nine seconds.
  run(g, 300);
  assert.ok(g.s.smoke.length < 4);
});
test('officers: the coat is an ordinary man who shouts, nobody strikes meanwhile, and the others look at the real one', () => {
  let shouts = 0,
    looks = 0,
    free = 0,
    groups = 0,
    told = 0;
  for (let seed = 1; seed <= 20; seed++) {
    const g = town({ habits: [had('officer')], seed });
    play(g, 100, () => army(g).masks.length > 0);
    const [mask] = army(g).masks,
      { hp, max, hold, delay, view: v } = g.s.army;
    if (!mask) continue;
    groups++;
    assert.equal(UNITS[v.unit[mask.coat]], 'sergeant');
    assert.notEqual(UNITS[v.unit[mask.slot]], 'sergeant');
    assert.ok(hp[mask.coat] <= max[mask.slot], 'nothing stronger under the coat');
    assert.ok(!leads(g, mask.worn, 'sergeant') && leads(g, mask.real, UNITS[v.unit[mask.slot]]));
    const { slots } = army(g).bearers.find((b) => b.slots.includes(mask.slot))!;
    let was = 0;
    play(g, 25, () => false, () => {
      // He looks about him, because the first shout waits until somebody can see it.
      g.s.kit[0].frame.yaw = g.s.time * 0.03;
      if (v.pose[mask.slot] || !(hp[mask.slot] > 0) || !(hp[mask.coat] > 0)) return;
      if (hold[mask.coat] === 3 && !was) {
        shouts++;
        if (slots.every((i) => i === mask.slot || i === mask.coat || hp[i] <= 0 || g.s.army.wind[i] || g.s.army.stun[i] || delay[i] > 15)) free++;
      }
      was = +(hold[mask.coat] === 3);
      for (const i of slots)
        if (i !== mask.slot && hp[i] > 0 && Math.abs(Math.sin((v.yaw[i] - Math.atan2(v.x[i] - v.x[mask.slot], v.z[i] - v.z[mask.slot])) / 2)) < 0.05) looks++;
    });
    if (army(g).said.includes('officer')) told++;
  }
  // A shout nobody sees explains nothing. This was 0 of 11 when he shouted as soon as he was there.
  assert.ok(told >= groups * 0.6, `${told} of ${groups} groups were understood`);
  assert.ok(shouts >= 10, shouts + ' shouts');
  assert.ok(free >= shouts * 0.9, `${free} of ${shouts} times nobody strikes`);
  assert.ok(looks > shouts * 10, looks + ' ticks of looking at him');
});
test('officers: the coat falls and nobody runs, the real one falls and they break', () => {
  const panic = (who: 'coat' | 'slot') => {
    let ran = 0,
      games = 0,
      told = 0;
    for (let seed = 1; seed <= 24; seed++) {
      const g = town({ habits: [had('officer')], seed });
      play(g, 100, () => army(g).bearers.some((b) => b.id === 'officer' && b.slots.every((i) => !g.s.army.view.pose[i])));
      const mask = army(g).masks.at(-1),
        b = mask && army(g).bearers.find((o) => o.slots.includes(mask.slot));
      if (!mask || !b || g.s.army.hp[mask[who]] <= 0) continue;
      const others = men(g, b.slots).filter((i) => i !== mask.coat && i !== mask.slot);
      if (!others.length) continue;
      inside(g, () => wound(g, mask[who], 999, [0, 0, 0], 'bullet'));
      let worst = 0;
      const log = play(g, later(5), () => false, () => (worst = Math.max(worst, others.filter((i) => g.s.army.panic[i] > 0).length / others.length)));
      told += +!!has(log, 'says ' + ANSWERS.find((a) => a.id === 'officer')!.line);
      ran += worst;
      games++;
    }
    assert.ok(games >= 8, games + ' games');
    return { ran: ran / games, told: told / games };
  };
  const coat = panic('coat'),
    real = panic('slot');
  assert.equal(coat.told, 1, 'and a friend says so');
  assert.ok(coat.ran < 0.35 && real.ran > coat.ran + 0.3, JSON.stringify({ coat, real }));
});
test('who comes: two who look up and two ropes, dogs ahead, spears ahead, planks', () => {
  const kinds = (id: keyof typeof HABIT) => {
    // Those the director sends. Men who live there answer with what they have.
    const { g, b } = answered(id, {}, 200, (g) => !army(g).bearers.at(-1)?.home),
      v = g.s.army.view;
    return { g, b, v, units: b.slots.map((i) => (v.engine[i] === 5 ? 'planks' : UNITS[v.unit[i]])) };
  };
  const roof = kinds('roof');
  assert.deepEqual(roof.units.slice(0, 3), ['climber', 'crossbowman', 'climber']);
  assert.equal(roof.b.slots.filter((i) => roof.g.s.army.skyward[i]).length, 2);
  assert.equal(kinds('far').units.filter((u) => u === 'planks').length, 1);
  for (const id of ['run', 'wheels'] as const) {
    const { g, b, v, units } = kinds(id),
      p = g.s.players[0].position,
      goal = g.s.objective!.target!,
      turn = Math.atan2(goal[0] - p[0], goal[2] - p[2]) - Math.atan2(v.x[b.slots[0]] - p[0], v.z[b.slots[0]] - p[2]);
    if (id === 'run') assert.equal(units.filter((u) => u === 'dog').length, 2, units.join());
    else assert.ok(units.every((u) => u === 'spearman'), units.join());
    assert.ok(Math.cos(turn) > 0.5, id + ' ahead: ' + turn);
    assert.ok(b.slots.every((i) => v.pose[i]), 'they wait');
  }
});
test('indoors: they lean on one way out, smoke the other, and turn round when he comes', () => {
  let games = 0,
    fog = 0;
  for (let seed = 1; seed <= 12 && games < 4; seed++) {
    const g = town({ habits: [had('indoors')], seed, start: [-30, 0.1, 30] }),
      p = g.s.players[0];
    play(g, 120, () => army(g).bars.some((b) => b.there), () => defend(g, 34, 45));
    const b = army(g).bars.find((o) => o.there);
    if (!b) continue;
    games++;
    run(g, 20);
    if (b.other && g.s.smoke.some((c) => Math.hypot(c.position[0] - b.other![0], c.position[2] - b.other![2]) < 3)) fog++;
    assert.ok(b.ids.some((id, k) => g.s.army.view.id[b.first + k] === id && g.s.army.view.pose[b.first + k]), 'they lean there');
    p.position = [b.to[0] + 1, b.to[1], b.to[2]];
    run(g, 3);
    assert.ok(!army(g).bars.includes(b), 'they let go of the door');
    assert.ok(b.ids.some((_, k) => !g.s.army.view.pose[b.first + k]), 'and turn on him');
  }
  assert.ok(games >= 3, games + ' games');
  assert.ok(fog >= 1, 'smoke at the other one');
});
test('from far away: whoever walks behind the planks is mostly safe from the front, and not from the side', () => {
  let front = 0,
    flank = 0,
    games = 0;
  for (let seed = 1; seed <= 60 && games < 20; seed++) {
    const g = town({ seed, habits: [had('far')] }),
      v = g.s.army.view,
      p = g.s.players[0].position;
    let slots: number[] = [];
    play(g, 100, () => {
      const b = army(g).bearers.find((o) => o.id === 'far');
      if (!b) return false;
      const wall = b.slots.find((i) => v.engine[i] === 5)!,
        d = Math.hypot(v.x[wall] - p[0], v.z[wall] - p[2]);
      if (d > 34 || d < 20 || g.world.covered(p[0], 1.6, p[2], v.x[wall], 1.4, v.z[wall])) return false;
      slots = [wall, ...men(g, b.slots.filter((i) => i !== wall))];
      return true;
    });
    if (slots.length < 2) continue;
    games++;
    const [wall, man] = slots,
      hit = (from: Vec3) => {
        const was = g.s.army.hp[man],
          to: Vec3 = [v.x[man] - from[0], v.y[man] + 1.1 - from[1], v.z[man] - from[2]],
          l = Math.hypot(...to);
        inside(g, () => shoot(g, 'carbine', from, [to[0] / l, to[1] / l, to[2] / l]));
        g.tick();
        return g.s.army.hp[man] < was;
      },
      ahead = [v.x[wall] - v.x[man], v.z[wall] - v.z[man]],
      l = Math.hypot(ahead[0], ahead[1]);
    // From where the planks point, and from beside them: a friend or a wall may stand on one of the two sides.
    if (hit([v.x[man] + (ahead[0] / l) * 15, 1.6, v.z[man] + (ahead[1] / l) * 15])) front++;
    const beside = (side: number): Vec3 => [v.x[man] - (ahead[1] / l) * side, 1.6, v.z[man] + (ahead[0] / l) * side];
    if (hit(beside(2.5)) || hit(beside(-2.5))) flank++;
  }
  assert.ok(games >= 15, games + ' games');
  // Over 40 games 6 were hit from the front, because he does not always walk right behind them, and 37 from beside.
  assert.ok(front <= games * 0.35 && flank >= games * 0.75, JSON.stringify({ games, front, flank }));
});
