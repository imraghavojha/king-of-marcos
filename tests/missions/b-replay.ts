// What the state looked like at the end of a lab report: node --experimental-strip-types --no-warnings tests/missions/b-replay.ts <report> [seconds before the end to start printing]
import { readFileSync } from 'node:fs';
import { levelFor } from '../../tools/lab/level.ts';
import { Player } from '../../src/lab/session.ts';
const [id, tail = '20'] = process.argv.slice(2), rec = JSON.parse(readFileSync(`reports/${id}/recording.json`, 'utf8'));
const play = new Player(rec, (await levelFor(rec.recipe.mission))()), g = play.session.game, from = rec.ticks - Number(tail) * 30;
while (!play.done) {
  const { events } = play.next(), t = play.session.tick;
  for (const e of events) if (t > from && (e.type === 'line' || (e.type === 'mission' && !/^(encounter|director|special)/.test(e.phase)))) console.log((t / 30).toFixed(1), e.type === 'line' ? e.speaker + ': ' + e.id : '* ' + e.phase);
  if (t > from && t % 300 === 0) console.log((t / 30).toFixed(0), g.s.objective?.id, g.s.players.map((p) => p.position.map((v) => v.toFixed(0)) + ' ' + p.stance).join(' | '), JSON.stringify(g.s.people.map((h) => [h.id, h.mode, ...h.position.map((v) => +v.toFixed(1))])), JSON.stringify(g.s.vehicles.map((v) => [v.tag, v.health, ...v.position.map((n) => +n.toFixed(0))])), JSON.stringify(Object.fromEntries(Object.entries(g.s.errands).map(([k, e]) => [k, [e.way.length, +e.done.toFixed(1)]]))));
}
console.log('apart', play.apart, JSON.stringify(Object.fromEntries(Object.entries(g.s.counters).filter(([k]) => /call|out|aboard|way|fear/.test(k)))));
