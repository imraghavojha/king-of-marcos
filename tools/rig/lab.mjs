// Convert a Shift-F9 export to the ordinary lab format. Keep every simulation tick.
// A rolling excerpt cannot recreate the original dynamic world. Position it at the observed start.
import { readFileSync, writeFileSync } from 'node:fs';
import { Tape } from '../../src/lab/session.ts';
const [path, out, index] = process.argv.slice(2);
const { header: h, rows, marks } = JSON.parse(readFileSync(path, 'utf8'));
const data = index == null ? rows : marks.at(Number(index)).rows;
const tape = new Tape(1),
  commands = [];
let look, first;
for (const [ms, kind, ...v] of data) {
  if (kind === 'picture') look = v.slice(3, 5);
  if (kind !== 'tick') continue;
  const [seq, moveX, moveY, yaw, pitch, buttons, weaponSlot] = v;
  first ??= seq;
  tape.add([{ seq, moveX, moveY, yaw, pitch, buttons, weaponSlot }], look ? [look] : []);
}
if (!tape.length) throw Error('No simulation ticks');
if (first !== 1) {
  const pos = data.find((r) => r[1] === 'picture' && r.length >= 11)?.slice(8, 11);
  if (!pos) throw Error('Excerpt has no position');
  commands.push([0, { do: 'teleport', player: 0, to: pos }]);
  console.warn('Excerpt begins at tick ' + first + '. New world, approximate initial placement. Compare drift against the original pictures.');
}
const recipe = {
  mission: h.mission,
  campaign: h.campaign,
  seed: h.seed,
  difficulty: h.difficulty,
  players: [{ id: 0, character: h.character, name: '' }],
};
writeFileSync(out, JSON.stringify({ v: 1, build: h.build, recipe, ticks: tape.length, inputs: tape.pack(), commands, marks: [] }));
