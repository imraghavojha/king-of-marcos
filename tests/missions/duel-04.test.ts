import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { levelFor } from '../../tools/lab/level.ts';
import { Game } from '../../src/sim/index.ts';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import { Button, type Vec3 } from '../../src/shared/types.ts';
import { wound } from '../../src/sim/combat.ts';
import { bowl } from '../../content/missions/04-new-year/places.ts';
import { ringed, things } from '../../content/missions/04-new-year/camp.ts';

// The Champion on foot, CHAMPION.md 2: every answer he has, and every way he can be beaten.
const skip = !existsSync('assets/built/' + INDEX_PATH), level = skip ? null : await levelFor('04-new-year');

/** Him on his feet at (12, 20) and one player at (12, 28), both in the metres of the bowl. */
function duel(him: [number, number] = [12, 20], me: [number, number] = [12, 28]) {
  const g = new Game({ mission: '04-new-year', seed: 3, players: [{ id: 0, character: 'raghav', name: '' }] }, level!());
  const c = g.s.counters, a = g.s.army, v = a.view, p = g.s.players[0], said: string[] = [];
  let seq = 0;
  const tick = (at?: Vec3, keys = 0) => {
    if (at) { p.position = [...at]; p.velocity = [0, 0, 0]; }
    if (p.stance !== 'downed') p.health = 100;
    const i = a.boss.findIndex((b) => b > 0);
    g.input(0, { seq: ++seq, moveX: 0, moveY: 0, yaw: i < 0 ? p.yaw : Math.atan2(p.position[0] - v.x[i], p.position[2] - v.z[i]), pitch: 0, buttons: keys, weaponSlot: 0 });
    for (const e of g.tick().events) if (e.type === 'mission') said.push(e.phase);
  };
  const here = bowl(...me);
  for (let n = 0; n < 900 && !said.includes('round/1'); n++) tick(here);
  c['ch/now'] = c['ch/fought'] = 1;
  for (let n = 0; n < 6; n++) tick(here);
  const i = a.boss.findIndex((b) => b > 0);
  g.runtime.act({ boss: 'champion', role: 'foot', at: bowl(...him) });
  [v.x[i], , v.z[i]] = bowl(...him);
  v.y[i] = here[1];
  Object.assign(c, { 'ch/mode': 0, 'ch/at': g.s.time, 'champion/foot': g.s.time, 'ch/hits': 0, 'ch/let': 0 });
  said.length = 0;
  /** So far from him, on the side where the player is. */
  const at = (d: number): Vec3 => { const x = p.position[0] - v.x[i], z = p.position[2] - v.z[i], l = Math.hypot(x, z) || 1; return [v.x[i] + (x / l) * d, here[1], v.z[i] + (z / l) * d]; };
  const until = (what: () => boolean, each: () => void, most = 600) => { let n = 0; for (; n < most && !what(); n++) each(); return n < most; };
  // Only the two of them.
  const alone = () => { for (let k = 0; k < v.count; k++) if (k !== i) a.delay[k] = 60; };
  return { g, c, a, v, p, i, said, at, until, tick: (q?: Vec3, keys?: number) => { alone(); tick(q, keys); } };
}

test('he looks before he swings: at the end of his blade, round them, with his face to them', { skip }, () => {
  const { v, i, p, said, tick, at, until, c } = duel([12, 24]);
  assert.ok(until(() => c['ch/calm'] !== undefined, () => tick(at(3.4)), 60));
  const from = [v.x[i], v.z[i]];
  const spot: Vec3 = [...p.position];
  let far = 0;
  for (let n = 0; n < 24 && !said.includes('champion/shout'); n++) {
    tick(spot);
    const d = Math.hypot(v.x[i] - spot[0], v.z[i] - spot[2]);
    assert.ok(d > 2.5 && d < 4.6, 'stands ' + d.toFixed(2) + ' m away');
    far = Math.max(far, Math.hypot(v.x[i] - from[0], v.z[i] - from[1]));
    if (n > 12) assert.ok(Math.cos(v.yaw[i] - Math.atan2(v.x[i] - spot[0], v.z[i] - spot[2])) > 0.95, 'does not look at him');
  }
  assert.ok(far > 0.4, 'has only gone ' + far.toFixed(2) + ' m');
});

test('whoever hammers at the plate is shoved off', { skip }, () => {
  const { g, i, p, said, tick, at, c } = duel([12, 24]);
  for (let n = 0; n < 4; n++) tick(at(1.8));
  c['ch/calm'] = g.s.time + 200;
  for (const _ of [1, 2]) { wound(g, i, 30, [0, 0, 0], 'melee'); for (let n = 0; n < 6; n++) tick(at(1.8)); }
  assert.ok(said.includes('champion/answers'));
  let most = 0;
  for (let n = 0; n < 12; n++) { tick(); most = Math.max(most, Math.hypot(p.velocity[0], p.velocity[2])); }
  assert.ok(most > 2, 'pushed at only ' + most.toFixed(1) + ' m/s');
  assert.equal(c['ch/hits'], 0);
});

test('a kick opens him in the second half of a true swing, and not before it', { skip }, () => {
  for (const [share, opens] of [[0.8, false], [0.3, true]] as const) {
    const { a, i, said, tick, at, until, c } = duel([12, 24]);
    assert.ok(until(() => said.includes('champion/shout'), () => tick(at(1.9))), 'he never swings');
    while (a.wind[i] > a.windup[i] * share) tick(at(1.9));
    tick(at(1.9), Button.sprint | Button.melee);
    assert.equal(said.includes('champion/off'), opens, 'at ' + share);
    if (!opens) continue;
    assert.equal(c['ch/mode'], 3);
    // The foot needs its time before the hand comes.
    for (let n = 0; n < 26; n++) tick(at(1.9));
    assert.equal(a.wind[i], 0, 'he is open and swings all the same');
    tick(at(1.5), Button.melee);
    tick(at(1.5));
    assert.equal(c['ch/hits'], 1);
  }
});

test('at whoever keeps away he runs, down a line: one step off it and he is open', { skip }, () => {
  for (const aside of [false, true]) {
    const { g, v, i, said, tick, until, p, c } = duel([12, 20], [12, 29]);
    const stay: Vec3 = [...p.position];
    assert.ok(until(() => said.includes('champion/rush'), () => { v.x[i] = bowl(12, 20)[0]; v.z[i] = bowl(12, 20)[2]; tick(stay); }), 'he never comes');
    const [x, z] = [v.x[i], v.z[i]], d = Math.hypot(stay[0] - x, stay[2] - z), off: Vec3 = [stay[0] + ((stay[2] - z) / d) * 2.4, stay[1], stay[2] - ((stay[0] - x) / d) * 2.4];
    let least = 100, last = [x, z], leap = 0;
    assert.ok(until(() => said.includes('champion/open'), () => {
      tick(aside && c['ch/ex'] !== undefined ? off : stay);
      leap = Math.max(leap, Math.hypot(v.x[i] - last[0], v.z[i] - last[1]));
      last = [v.x[i], v.z[i]];
      least = Math.min(least, p.health);
    }, 220));
    assert.equal(least < 100, !aside, aside ? 'hit beside the line' : 'not hit on the line');
    assert.ok(leap < 0.36, 'jumps ' + leap.toFixed(2) + ' m in a tick');
    assert.ok(g.s.time - c['ch/at'] <= 1 && c['ch/stuck'] === (aside ? 78 : 34));
  }
});

test('a cart between them ends his run as it ended the ride', { skip }, () => {
  const cart = things.find((t) => (t.kind === 'wreck' || t.kind === 'stakes') && ringed(t.x, t.z) < 0.7)!;
  const { g, said, tick, until, p, c } = duel([cart.x + 5.5, cart.z], [cart.x - 4, cart.z]);
  const stay: Vec3 = [...p.position];
  Object.assign(c, { 'ch/mode': 6, 'ch/at': g.s.time });
  assert.ok(until(() => c['ch/hits'] === 1, () => tick(stay), 200), 'the wood does not stop him');
  assert.ok(said.includes('champion/down'));
});

test('while they decide what becomes of him nobody else touches them', { skip }, () => {
  const { g, a, v, i, said, tick, at, until, c } = duel([12, 24]);
  g.runtime.act({ spawn: { unit: 'manAtArms', at: bowl(15, 24), group: 'squires', count: 2, contingent: 'household' } });
  c['ch/hits'] = 2;
  c['ch/mode'] = 3;
  c['ch/at'] = g.s.time;
  wound(g, i, 60, [0, 0, 0], 'melee');
  tick(at(1.5));
  assert.ok(said.includes('moment/yield'));
  // These two have only now come in, and nobody has told them.
  const squires = a.groups.indexOf('squires');
  for (let k = 0; k < v.count; k++) if (a.group[k] === squires) v.pose[k] = 0;
  const me = g.s.players[0], here = at(1.5);
  let least = 100;
  until(() => said.includes('champion/spared'), () => { me.position = [...here]; me.health = 100; for (const e of g.tick().events) if (e.type === 'mission') said.push(e.phase); least = Math.min(least, me.health); }, 450);
  assert.ok(said.includes('champion/spared'));
  assert.equal(least, 100);
});

test('a shot or a stab at the bare side counts for whoever did it, also while a friend stands before the shield, and the plate still rings in front', { skip }, () => {
  for (const [side, far, key] of [[-1, 7, Button.fire], [1, 7, Button.fire], [-1, 1.5, Button.melee], [1, 1.5, Button.melee]]) {
    const g = new Game({ mission: '04-new-year', seed: 3, players: (['raghav', 'mohit'] as const).map((character, id) => ({ id, character, name: '' })) }, level!()), c = g.s.counters, a = g.s.army, v = a.view, here = bowl(12, 28), said: string[] = [];
    let seq = 0;
    const tick = (at: Vec3[], shoots = false) => {
      const i = a.boss.findIndex((b) => b > 0); seq++;
      g.s.players.forEach((p, n) => {
        p.position = [...at[n]]; p.velocity = [0, 0, 0]; p.health = 100;
        const away = i < 0 ? 1 : Math.hypot(p.position[0] - v.x[i], p.position[2] - v.z[i]);
        g.input(n, { seq, moveX: 0, moveY: 0, yaw: i < 0 ? p.yaw : Math.atan2(p.position[0] - v.x[i], p.position[2] - v.z[i]), pitch: -Math.atan2(0.4, away), buttons: n && shoots && seq % 16 === 0 ? key : 0, weaponSlot: n ? Math.max(0, g.s.kit[1].guns.indexOf('pistol')) : 0 });
      });
      for (const e of g.tick().events) if (e.type === 'mission') said.push(e.phase);
    };
    for (let n = 0; n < 900 && !said.includes('round/1'); n++) tick([here, here]);
    c['ch/now'] = c['ch/fought'] = 1;
    for (let n = 0; n < 6; n++) tick([here, here]);
    const i = a.boss.findIndex((b) => b > 0), him = bowl(12, 20), k1 = g.s.kit[1];
    if (far > 2) { k1.guns.push('pistol'); k1.clips.push(9); k1.spare.push(30); }
    g.runtime.act({ boss: 'champion', role: 'foot', at: him });
    Object.assign(c, { 'ch/mode': 0, 'ch/at': g.s.time, 'champion/foot': g.s.time, 'ch/hits': 0, 'ch/let': 0, 'ch/choice': 1 });
    for (let n = 0; n < 90 && !(c['ch/hits'] > 0); n++) {
      for (let k = 0; k < v.count; k++) if (k !== i) a.delay[k] = 60;
      [v.x[i], v.y[i], v.z[i]] = [him[0], here[1], him[2]]; v.yaw[i] = 0; c['ch/calm'] = g.s.time + 200;
      // The friend before the shield, nearer than the other, who is to his left or to his right.
      tick([[him[0], here[1], him[2] - 1.3], [him[0] + side * far, here[1], him[2]]], true);
    }
    if (side < 0) assert.ok(c['ch/hits'] > 0, `from ${far} m his bare side is not open: ${g.s.players[1].weapon}, ${said.slice(-4)}`); else assert.ok(c['ch/hits'] === 0 && said.includes('shield/sparks'), `from ${far} m the shield does not ring`);
  }
});
