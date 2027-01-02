// What does somebody see who has just come into an act? The first half: how he comes there. No picture, no graphics chip.
//   tools/heavy.sh node --import ./tests/fixtures/legacy-speed.mjs --experimental-strip-types --no-warnings tools/play/arrivals.ts reports/way-after/tapes "02:fare,out" [seconds he stands before he looks round]
// FROM=wash starts an earlier act than the one before, where that one ends by itself when somebody is merely put into it.
// The pilot of the lab plays the act before, as a person does, until the act asked for begins. There he lets go of everything, looks where he was looking, then right, back and left.
// That is a tape like any other (src/lab/session.ts): a lamp moved afterwards changes nothing in it, so the same one shows before and after. The other half is arrivals.mjs.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { actOf, led } from '../../src/lab/adapter.ts';
import { Player, Session, type Recipe } from '../../src/lab/session.ts';
import type { InputFrame, Snapshot } from '../../src/shared/types.ts';
import { levelFor, simBuild } from '../lab/level.ts';
import { person } from '../lab/person.ts';

const [out, asked, stand = '2'] = process.argv.slice(2), [short, names] = asked.split(':'), mission = CAMPAIGN.find((id) => id.startsWith(short))!;
mkdirSync(out, { recursive: true });
const level = await levelFor(mission), build = simBuild(), list = level().mission.acts!.map((a) => a.id);
/** Ticks for a quarter turn, and for which he then stands still. Game minutes after which the pilot gives up. SEED=2 where the tape of the first does not repeat itself (the last word of the line says so). */
const SEED = Number(process.env.SEED ?? 1), TURNS = 15, STANDS = 15, LONGEST = Number(process.env.MINUTES ?? 12) * 1800;
for (const act of names.split(',')) {
  const n = list.indexOf(act), file = join(out, `${short}-${act.replaceAll(' ', '-')}.json`);
  if (n < 0) throw new Error(`${mission} has no act ${act}: ${list.join(', ')}`);
  if (existsSync(file) && !process.env.AGAIN) { console.log(file, 'is there'); continue; }
  const before = process.env.FROM ? { act: process.env.FROM } : n > 1 ? { act: list[n - 1] } : {}, session = new Session({ mission, seed: SEED, players: [{ id: 0, character: 'raghav', name: '' }], ...before } as Recipe, level()), { game } = session, hand = person(game, SEED, 0), clock = Date.now();
  let s = { tick: 0, players: game.s.players, soldiers: game.s.army.view, vehicles: game.s.vehicles, objective: game.s.objective, props: game.s.props, people: game.s.people, pickups: game.s.pickups } as Snapshot;
  while (n && actOf(s) !== act && session.tick < LONGEST) {
    const step = session.step([hand.play(led(game, s))], hand.look);
    s = step.snapshot;
    for (const e of step.events) if (e.type === 'brought') hand.brought(e.yaw);
  }
  if (n && actOf(s) !== act) { console.log(mission, act, 'NOT REACHED, still in', actOf(s), 'at', s.players[0].position.map((v) => v.toFixed(1)).join()); continue; }
  const arrived = session.tick, p = s.players[0], at = [...p.position];
  session.do({ do: 'god', on: true });
  let yaw = hand.look[0], pitch = Math.max(-0.15, Math.min(0.1, hand.look[1]));
  if (!n) yaw = level().mission.yaw ?? 0;
  const still = () => { s = session.step([{ seq: 0, moveX: 0, moveY: 0, yaw, pitch, weaponSlot: 0, buttons: 0 } as InputFrame], [yaw, pitch]).snapshot; }, shots: number[] = [];
  for (let i = 0; i < Number(stand) * 30; i++) still();
  for (let k = 0; k < 4; k++) { for (let i = 0; i < STANDS; i++) still(); shots.push(session.tick - 2); if (k < 3) for (let i = 0; i < TURNS; i++) { yaw -= Math.PI / 2 / TURNS; still(); } }
  for (let i = 0; i < 15; i++) still();
  const facts = { mission, act, from: before.act ?? 'the opening', arrived, at, yaw: hand.look[0], vehicle: p.vehicle, shots, still: actOf(s) === act, goal: s.objective?.goal, target: s.objective?.target, way: s.players[0].way };
  const recording = session.recording(build), again = new Player(recording, level());
  while (again.session.tick < arrived) again.next();
  writeFileSync(file, JSON.stringify({ facts, recording }));
  console.log(mission, act, 'after', (arrived / 30).toFixed(0), 's at', at.map((v) => v.toFixed(1)).join(), 'yaw', facts.yaw.toFixed(2), 'goal', facts.goal, facts.target?.map((v) => v.toFixed(0)).join(), 'act now', actOf(s), `${((Date.now() - clock) / 1000).toFixed(0)} s`, again.apart === null ? 'repeats' : `DOES NOT REPEAT from ${(again.apart / 30).toFixed(0)} s, ends ${Math.hypot(...again.session.game.s.players[0].position.map((v, i) => v - at[i])).toFixed(1)} m away`);
}
