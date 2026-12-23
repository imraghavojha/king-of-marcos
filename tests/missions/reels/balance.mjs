// Convert the opening runner's six lines per mission into a review table.
// Use a complete sample for each mission. A half-finished batch must never
// replace a full one.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const here = (path) => new URL(path, import.meta.url);
const columns =
  'mission,players,skill,completed,runs,mean_completed_s,mean_shots,mean_downs,mean_restores,mean_quiet_s,mean_no_fire_s,mean_peaks,max_soldier_slots,mean_jam_samples,mean_empty_samples,mean_wall_ms,unfinished_at';
const rows = [columns];
for (let n = 1; n <= 5; n++) {
  const inputs = ['last','final-a','full'].map((tag) => here(tag + '-' + n + '.log'));
  const lines = inputs
    .filter(existsSync)
    .map((file) =>
      readFileSync(file, 'utf8')
        .split('\n')
        .filter((l) => l.startsWith('0' + n + '-')),
    )
    .find((lines) => lines.length === 6);
  if (!lines) throw Error('No complete sample for ' + n);
  for (const line of lines) {
    const a = line.split(' ');
    if (a[3] !== 'clear' || a[6] !== '8' || a[25] !== 'dry' || a[27] !== 'ms') throw Error(line);
    const values = [a[0], a[1], ['novice', 'regular', 'expert'][Number(a[2])], a[4], a[6]];
    for (let j = 8; j <= 28; j += 2) values.push(a[j]);
    values.push(
      a
        .slice(29)
        .join(' ')
        .replace(/[\[\]']/g, '')
        .trim(),
    );
    rows.push(values.join(','));
    if ((a[2] === '1' && a[1] === '1') || a[4] !== a[6]) console.log(line);
  }
}
writeFileSync(here('current-runs.csv'), rows.join('\n') + '\n');
