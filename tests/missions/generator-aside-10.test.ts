import { existsSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { INDEX_PATH } from '../../src/shared/city-load.ts';
import type { Vec3 } from '../../src/shared/types.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { HOUSES } from '../../content/missions/10-epiphany/list.ts';

const flat = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[2] - b[2]);

test('a generator that was pulled in between the tables still gets out, though nobody has room behind it', { skip: !existsSync('assets/built/' + INDEX_PATH) }, async () => {
  const mission = '10-epiphany', level = await levelFor(mission);
  // Where somebody can pull it, and where whoever pushes it can stand beside it.
  for (const [at, beside] of [[[-166, -25.4, 656.5], [-165.7, -25.4, 654.8]], [[-169, -25.4, 655], [-169.7, -25.4, 654.2]], [[-176.5, -25.4, 649], [-176.8, -25.4, 648.7]]] as [Vec3, Vec3][]) {
    const s = new Session({ mission, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }], act: 'drag' }, level()), g = s.game, it = () => g.s.props.find((p) => p.id === 'generator')!;
    for (let n = 0; n < 60; n++) s.step([]);
    it().position = [...at];
    g.s.counters['gen/there'] = g.s.time;
    g.runtime.person(HOUSES[g.s.counters['gen/who']].who)!.position = [...beside];
    for (let n = 0; n < 90 * 30 && g.s.objective?.id === 'drag'; n++) {
      const [p] = g.s.players, { view: v, hp } = g.s.army, here = it().position;
      p.position = [here[0], here[1], here[2] - 2]; p.health = 100;
      for (let j = 0; j < v.count; j++) if (!v.pose[j] && flat([v.x[j], 0, v.z[j]], here) < 9) hp[j] = 0;
      s.step([]);
    }
    assert.equal(g.s.objective?.id, 'power', `from ${at} it came to ${it().position.map((x) => x.toFixed(1))} in 90 s`);
  }
});
