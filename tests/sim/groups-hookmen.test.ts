import test from 'node:test';
import assert from 'node:assert/strict';
import { field, band, has, look, middle, phases, run, wall, wound, type Game } from './groups-field.ts';
import { Button as B } from '../../src/shared/types.ts';
import { controlOf } from '../../src/sim/control.ts';
import '../../src/sim/groups/index.ts';

const ID = 'hookmen';
const watch = (_t: number, g: Game, k: number) => {
  const m = middle(g);
  g.s.players[k].health = 100;
  if (m) look(g, k, m.x, m.z);
};
const near = { kind: ID, far: 14 } as const;

test('hookmen: he swings before the shields for more than a second and a half before the rope flies', () => {
  for (const level of ['easy', 'regular', 'hard'] as const) {
    const { g } = field({ ...near, level });
    let ahead = -9;
    const all = run(g, 20, (t, g, k) => {
        watch(t, g, k);
        const b = band(g), m = middle(g), [h] = has(g, 'hookman');
        if (b?.phase === 'swing' && m && h !== undefined) ahead = Math.max(ahead, g.s.army.view.z[h] - m.z);
      }, () => !!g.s.hook),
      swing = phases(all, `band/${ID}/swing`)[0];
    assert.ok(g.s.hook, `${level}: it catches one who only stands there`);
    assert.ok(g.s.time - swing.t >= 45 || all.at(-1)!.t - swing.t >= 45, `${level}: ${all.at(-1)!.t - swing.t} ticks`);
    assert.ok(ahead > 1, `${level}: ${ahead.toFixed(1)} m before the middle`);
  }
});
test('hookmen: the shields cover him until he steps out, and then he can be shot', () => {
  // How much of him a gun at eye height sees, along the line to his chest.
  const open = (g: Game) => {
    const v = g.s.army.view, [h] = has(g, 'hookman'), p = g.s.players[0].position;
    return has(g, 'pavise').every((i) => {
      const dx = v.x[h] - p[0], dz = v.z[h] - p[2], d = Math.hypot(dx, dz),
        t = ((v.x[i] - p[0]) * dx + (v.z[i] - p[2]) * dz) / d,
        side = Math.abs((v.x[i] - p[0]) * dz - (v.z[i] - p[2]) * dx) / d;
      return t > d || side > 0.6;
    });
  };
  const { g } = field(near);
  run(g, 20, watch, () => band(g)?.phase === 'near' && g.s.time - band(g)!.since > 25);
  assert.equal(open(g), false, 'covered while they come');
  run(g, 20, watch, () => band(g)?.phase === 'swing' && g.s.time - band(g)!.since > 20);
  assert.equal(open(g), true, 'open while he swings');
  for (const i of has(g, 'hookman')) wound(g, i, 999, [0, 0, -1], 'bullet');
  assert.equal(phases(run(g, 1, watch), `band/${ID}/broken`).length, 1);
});
test('hookmen: five pulls and the rope is off him, and that is the end of them', () => {
  const { g } = field(near);
  run(g, 20, watch, () => !!g.s.hook);
  assert.ok(g.s.hook);
  const all = run(g, 5, (t, g, k) => {
    watch(t, g, k);
    g.s.kit[k].frame.buttons = t % 10 < 5 ? B.use : 0;
  });
  assert.ok(all.some((e) => e.type === 'unhook' && e.how === 'torn'));
  assert.equal(phases(all, `band/${ID}/broken`).length, 1);
});
test('hookmen: a friend who runs over and lays a hand on him ends it too', () => {
  const { g } = field({ ...near, players: 2 });
  g.s.players[1].position[0] = 11;
  run(g, 20, watch, () => !!g.s.hook);
  assert.ok(g.s.hook);
  const caught = g.s.players.findIndex((p) => p.id === g.s.hook!.player), friend = 1 - caught;
  const all = run(g, 5, (t, g, k) => {
    watch(t, g, k);
    if (k !== friend) return;
    const p = g.s.players[caught].position;
    if (g.s.hook) g.s.players[friend].position = [p[0] + 1.4, p[1], p[2] + 1];
    g.s.kit[k].frame.buttons = B.use;
  });
  assert.ok(all.some((e) => e.type === 'unhook' && e.how === 'freed'));
  assert.equal(phases(all, `band/${ID}/broken`).length, 1);
});
test('hookmen: behind a wall as high as his chest the rope never gets him', () => {
  const { g } = field({ ...near, walls: [wall([0, 0.75, -1.2], [4, 0.75, 0.15])] });
  const all = run(g, 30, watch);
  assert.equal(all.filter((e) => e.type === 'hook').length, 0);
});
test('hookmen: while nothing may take his control they come with blades, and no hook is swung', () => {
  const { g } = field(near);
  const all = run(g, 14, (t, g, k) => {
    watch(t, g, k);
    controlOf(g, g.s.players[k]).next = g.s.time + 300;
  });
  assert.equal(phases(all, `band/${ID}/swing`).length, 0);
  assert.ok(phases(all, `band/${ID}/blades`).length >= 1);
});
test('hookmen: sent to cut, they stand between two players who are far apart', () => {
  const { g } = field({ ...near, far: 22, players: 2, mission: { setup: [
    ...['hookman', 'pavise', 'pavise', 'manAtArms', 'spearman'].map((unit, i) => ({ spawn: { unit: unit as 'hookman', at: [i * 1.2, 0, -20] as [number, number, number], yaw: Math.PI, fixed: true, group: 'group' } })),
    { band: 'group', plan: ID, goal: 'cut' }, { alert: true }] } });
  const put = (t: number, g: Game, k: number) => {
    watch(t, g, k);
    // The rope is not the question here.
    controlOf(g, g.s.players[k]).next = g.s.time + 60;
    g.s.players[k].position = [k ? 12 : -12, 0, 0];
  };
  run(g, 45, put);
  const m = middle(g)!;
  assert.ok(m && Math.abs(m.x) < 3 && Math.abs(m.z) < 3, `${m && m.x.toFixed(1)}, ${m && m.z.toFixed(1)}`);
});
