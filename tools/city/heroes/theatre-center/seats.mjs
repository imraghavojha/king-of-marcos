// Reproduce the local chair centres from the house risers. The sim expects feet on the deck.
import { Site } from './kit.mjs';
import fs from 'node:fs';
const s = new Site('theatre-center'),
  rows = [],
  seats = [];
for (let j = 0; j < 5; j++) {
  const row = [];
  for (let i = 0; i < 18; i++) {
    const at = s.world([(i - 8.5) * 0.71, -10.25 + j, 1.88 + 0.3 * (4 - j)]);
    const label = String.fromCharCode(69 - j) + (i + 1);
    seats.push({ label, at, yaw: s.info.yaw });
    row.push('| ' + label + ' | ' + at.join(' | ') + ' |');
  }
  rows.unshift(row.join('\n'));
}
const path = new URL('HANDOFF.md', s.dir);
const text = fs.readFileSync(path, 'utf8').split('## Mainstage seats')[0].trimEnd();
fs.writeFileSync(new URL('seats.json', s.dir), JSON.stringify(seats, null, 1) + '\n');
fs.writeFileSync(
  path,
  text +
    '\n\n## Mainstage seats\n\nThe house is empty until mission 8 supplies the soldiers. A is closest to the stage, E is at the back. All face yaw 0.145 radians. Each coordinate is a world-space foot mark on the riser under the seat centre. For 60 soldiers with a central aisle, fill seats 2 to 7 and 12 to 17 in each row. See [seats.json](seats.json) for the full list. Use one spawn per occupied seat with pose `sit`, passive and fixed both true, a common group and the listed yaw. Use the group action with pose `join` to release them.\n\n| Seat | X | Y | Z |\n|---|---:|---:|---:|\n' +
    rows.join('\n') +
    '\n',
);
