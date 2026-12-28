// Record only ordinary player input. The packaged game replays these frames in its own simulation.
import { readFileSync, writeFileSync } from 'node:fs';
import { CHARACTERS } from '../../src/shared/constants.ts';
import { led } from '../../src/lab/adapter.ts';
import { Session, settle } from '../../src/lab/session.ts';
import { levelFor } from '../lab/level.ts';
import { person } from '../lab/person.ts';
const mission = '01-quiet-hours', seed = 1, players = [{ character: CHARACTERS[0], id: 0, name: '' }];
const session = new Session({ mission, seed, players, difficulty: 'regular' }, (await levelFor(mission))());
const { game } = session, bot = person(game, seed), first = game.s;
let s = { tick: 0, players: first.players, soldiers: first.army.view, vehicles: first.vehicles, objective: first.objective, props: first.props, people: first.people, pickups: first.pickups };
const frames = [];
const prefix = process.argv[3] ? JSON.parse(readFileSync(process.argv[3], 'utf8')).frames : [];
let fight = 0;
for (let i = 0; i < 15000 && s.objective; i++) {
  const frame = prefix[i] ?? settle(bot.play(led(game, s)));
  frames.push(frame);
  const result = session.step([frame], i < prefix.length ? [frame.yaw, frame.pitch] : bot.look);
  s = result.snapshot;
  for (const event of result.events) {
    if (event.type === 'mission') console.log(s.tick, event.phase);
    if (!fight && (event.type === 'shot' || event.type === 'soldierHit' || event.type === 'playerHurt')) {
      console.log('Fight', s.tick, event.type);
      fight = s.tick;
    }
  }
  if (s.tick > prefix.length && s.tick % 300 === 0) writeFileSync(process.argv[2], JSON.stringify({ frames, fight, objective: s.objective?.id, at: s.players[0].position }));
  if (fight && s.tick > fight + 60) break;
}
console.log('End', s.tick, s.objective?.id, s.players[0].position);
if (!fight) throw Error('No fight reached');
writeFileSync(process.argv[2], JSON.stringify({ frames, fight, objective: s.objective?.id, at: s.players[0].position }));
