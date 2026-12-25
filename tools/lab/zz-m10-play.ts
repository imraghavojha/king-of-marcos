// zz-m10-play.ts [--cases 'crew=4,idle=2;walk=0.5'] [--full]: with --full every half second, else only what matters. Each case is a game of its own on one level.
// the roofs from the platform on, played by people who run south. Prints twice a second.
import { Game } from '../../src/sim/index.ts';
import { levelFor } from './level.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { Button, type Vec3 } from '../../src/shared/types.ts';
import { WAIT, passed } from '../../content/missions/10-epiphany/moment.ts';
import { along, FOOT } from '../../content/missions/10-epiphany/mast.ts';
const at = process.argv.indexOf('--cases'), full = process.argv.includes('--full'), level = await levelFor('10-epiphany');
for (const text of (at < 0 ? '' : process.argv[at + 1]).split(';')) {
const set = Object.fromEntries(text.split(',').filter(Boolean).map((q) => q.split('='))), arg = (n: string, d: number) => (set[n] === undefined ? d : +set[n]), began = Date.now(), far: number[] = [];
console.log('\n== ' + (text || 'alone'));
const crew = arg('crew', 1), idle = arg('idle', -1), pace = arg('walk', 1), drift = arg('drift', 0);
const g: any = new Game({ seed: arg('seed', 3), mission: '10-epiphany', players: ['raghav', 'aadin', 'mohit', 'dhruv'].slice(0, crew).map((character, id) => ({ id, name: '', character })) } as any, level());
startAt(g, 'star'); const c = g.runtime; let hauled = 0, black = 0;
for (let n = 0; n < 30 * 110 && !passed(c); n++) {
  const go = c.counters['mo/go'] !== undefined ? (g.s.time - c.counters['mo/go']) / 30 - 2.6 : -99;
  g.s.players.forEach((p: any, k: number) => {
    if (c.counters['mo/go'] === undefined) { p.position = [WAIT[0] + k * 0.8 - 1, g.world.groundHeight(WAIT[0] + k * 0.8 - 1, WAIT[2] - k * 0.5, WAIT[1] + 0.6), WAIT[2] - k * 0.5]; p.velocity = [0, 0, 0]; }
    const run = go > 6.3 + k * 0.4 && k !== idle && c.counters['mo/in'] === undefined, x = p.position[0], z = p.position[2];
    const to: Vec3 = z < 661.5 ? [FOOT[0], 0, 663] : [FOOT[0] + 0.3 * (k % 2 ? 1 : -1) + drift, 0, Math.min(z + 6, 731)], yaw = Math.atan2(x - to[0], z - to[2]);
    g.input(p.id, { seq: g.s.time + 1, moveX: 0, moveY: run ? pace : 0, yaw, pitch: -0.1, weaponSlot: 0, buttons: run && pace === 1 ? Button.sprint : 0 });
  });
  const events = g.tick().events;
  for (const e of events) { if (e.type === 'mission' && (full ? !e.phase.startsWith('now/') : /^(mast|dome|big|bridge|ring|moment)\//.test(e.phase) && go > -5)) console.log(`      ${go.toFixed(2)} ${e.phase}`); if (e.type === 'mission' && e.phase === 'moment/hauled') hauled++; if (e.type === 'brought') black++; if (e.type === 'stunt' && go > 5) console.log(`      ${go.toFixed(2)} p${e.player} ${e.kind}`); if (e.type === 'playerHurt') console.log('      HURT', e.player, e.amount); }
  if (go > 5 && n % (full ? 15 : 60) === 0) console.log(go.toFixed(1), g.s.players.map((p: any) => `u ${along(g.world.course, g.s.time, p.position).toFixed(1)} (${p.position.map((v: number) => v.toFixed(1)).join(' ')}) ${p.stance}${p.stunt ? '/' + p.stunt.kind : ''}${p.floored ? '/fl' + p.floored : ''} hp${Math.round(p.health)}`).join(' | '), c.big);
}
console.log('passed', passed(c), 'hauled', hauled, 'brought', black, `${((Date.now() - began) / 1000).toFixed(1)} s to play`);
}
process.stdout.write('', () => process.exit(0));
