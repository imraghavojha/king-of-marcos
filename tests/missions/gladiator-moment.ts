// node --experimental-strip-types --no-warnings tests/missions/gladiator-moment.ts [players] [climbs|stands|runs|fights]
// Starts the big moment and prints what every player goes through, second by second.
import { Game } from '../../src/sim/index.ts';
import { Button as B } from '../../src/shared/types.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { bowl, local } from '../../content/missions/04-new-year/places.ts';
import { LADDER, TOWER } from '../../content/missions/04-new-year/moment.ts';
const [n = '1', habit = 'climbs'] = process.argv.slice(2), level = await levelFor('04-new-year');
const g = new Game({ mission: '04-new-year', seed: 2, players: Array.from({ length: Number(n) }, (_, id) => ({ id, character: 'raghav' as const, name: '' })) }, level());
g.tick();
g.runtime.act({ weaponsLowered: false });
g.s.players.forEach((p, i) => { p.position = bowl(2 + i * 2, 38, 0.3); });
for (let k = 0; k < 40; k++) g.tick();
g.s.counters.round = 4; g.s.counters.broken = g.s.time; g.s.counters.cause = 5;
let act = '', told = -1;
for (let k = 0; k < 30 * 130 && g.runtime.id; k++) {
  for (const [i, p] of g.s.players.entries()) {
    const to = p.position[1] > LADDER[1] + 9 ? bowl(TOWER.x - 6, TOWER.z) : Math.hypot(p.position[0] - LADDER[0], p.position[2] - LADDER[2]) < 1.2 ? bowl(TOWER.x - 3, TOWER.z) : LADDER, yaw = Math.atan2(p.position[0] - to[0], p.position[2] - to[2]);
    const wants = habit === 'climbs' || (habit === 'mixed' && i === 0), away = habit === 'runs';
    g.input(p.id, { seq: k, moveX: 0, moveY: g.runtime.id === 'The tower' && (wants || away) ? (g.s.counters['tm/midnight'] && !away ? 0 : 1) : 0, yaw: away ? 0.4 : yaw, pitch: 0, weaponSlot: 0, buttons: wants || away ? B.sprint : habit === 'fights' && k % 7 === 0 ? B.fire : 0 });
  }
  const events = g.tick().events, t = g.s.counters['tm/midnight'] ? ((g.s.time - g.s.counters['tm/midnight']) / 30).toFixed(1) : '-';
  for (const e of events) if (e.type === 'mission' && !/crowd|marshal|gate/.test(e.phase)) console.log((g.s.time / 30).toFixed(1).padStart(6), t.padStart(5), '   ', e.phase);
  if (g.runtime.id !== act) act = g.runtime.id;
  const every = Math.floor(g.s.time / 30);
  if (act === 'The tower' && every !== told) { told = every; console.log((g.s.time / 30).toFixed(1).padStart(6), t.padStart(5), g.s.players.map((p) => local(p.position).map((v) => v.toFixed(1)).join(',') + ' ' + p.stance + (p.stunt ? '/' + p.stunt.kind : '') + ' hp' + p.health).join(' | ')); }
  if (act === 'Out' && g.s.time - g.s.since > 60) break;
}
console.log('ends in', act || 'complete');
