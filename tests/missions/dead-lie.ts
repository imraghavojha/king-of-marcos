import assert from 'node:assert/strict';
import { play } from '../../tools/lab/balance.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { Game } from '../../src/sim/index.ts';

/** Metres of air under a dead man that nobody sees, and ticks he may take until he falls: a wall that goes is asked about every half second. */
const AIR = 0.4, WAITS = 25;
/** Plays one mission of the lab from beginning to end. Three times a second: whoever is dead and does not fall lies on something, and nobody who lives is out of the world. */
export async function deadLie(mission: string, crew: number, seed: number, least: number) {
  const level = await levelFor(mission), since = new Map<number, [tick: number, y: number]>(), wrong = new Map<number, string>(), lost = new Map<number, string>(), died = new Set<number>(), tick = Game.prototype.tick;
  let all = 0, before = 0;
  Game.prototype.tick = function (this: Game) {
    const out = tick.call(this), { army: a, vehicles } = this.s, v = a.view, w = this.world;
    all++;
    // Back at the last checkpoint: whoever was falling there lives again, and falls a second time from where he stood.
    if (this.s.time < before) since.clear();
    before = this.s.time;
    for (const p of this.s.players) if (p.health > 0 && Math.abs(p.position[1]) > 800) lost.set(-p.id, `player ${p.id} at ${p.position}`);
    for (let i = 0; i < v.count; i++) {
      if ((all + i) % 10 === 0 && a.hp[i] > 0 && !(v.y[i] > -800 && v.y[i] < 1000)) lost.set(v.id[i], `${a.groups[a.group[i]]} ${v.id[i]} at ${[v.x[i], v.y[i], v.z[i]].map((n) => n.toFixed(1))} in second ${(all / 30).toFixed(0)}`);
      // Out of the world, below it or on a square that is gone; an engine; whoever a car pushes along; whoever lies in a boat.
      if ((all + i) % 10 || a.hp[i] > 0 || v.y[i] < -800 || v.y[i] > 1e5 || v.engine[i] || a.drag[i] || (a.deck[i] && vehicles[a.deck[i] - 1]?.kind === 'glassBoat')) continue;
      const id = v.id[i], x = v.x[i], y = v.y[i], z = v.z[i], floor = w.groundHeight(x, z, y + 0.4), water = w.waterHeight(x, z), gap = y - Math.max(floor, water - floor > w.swimDepth(x, z) ? water - 1.24 : -Infinity), was = since.get(id);
      died.add(id);
      if (gap <= AIR) since.delete(id);
      else if (!was || y < was[1] - 0.05) since.set(id, [all, y]);
      else if (all - was[0] > WAITS) wrong.set(id, `${a.groups[a.group[i]]} ${id} at ${[x, y, z].map((n) => n.toFixed(1))}, ${gap.toFixed(1)} m up since second ${(was[0] / 30).toFixed(0)}`);
    }
    return out;
  };
  try {
    const { crash } = play({ mission, who: 'person', crew, hardness: 'regular', seed }, level, 12 * 1800);
    assert.equal(crash, undefined);
  } finally { Game.prototype.tick = tick; }
  assert.equal(lost.size, 0, `${lost.size} live out of the world:\n${[...lost.values()].slice(0, 12).join('\n')}`);
  assert.ok(died.size >= least, `only ${died.size} have died, that says little`);
  assert.equal(wrong.size, 0, `${wrong.size} of ${died.size} dead hang in the air:\n${[...wrong.values()].slice(0, 12).join('\n')}`);
}
