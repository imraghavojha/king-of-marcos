// node tests/missions/reels/index.mjs
// Convert the bench recorder's camera samples into a compact edit list.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const dir = fileURLToPath(new URL('.', import.meta.url));
const current = process.argv.includes('--current');
const fourth = process.argv.includes('--fourth');
const entries = ['01-quiet-hours', '02-toll-road', '03-dine-in', '04-new-year', '05-still-water'];
const rows = [
  'mission,recording,objective,video_seconds,simulated_seconds,player_x,player_y,player_z,camera_x,camera_y,camera_z,yaw_radians,pitch_radians,health',
];
for (const id of entries) {
  const file = current
    ? (['-ladder', '-lights', '-rescue', '-current'].map((tag) => id + tag).find((f) => existsSync(dir + f + '.mp4')) ??
      id + '-current')
    : fourth
      ? id + '-fourth'
      : existsSync(dir + id + '-review.mp4')
        ? id + '-review'
        : id;
  if (!existsSync(dir + file + '.mp4')) continue;
  const { streams } = JSON.parse(
    execFileSync('ffprobe', [
      '-v',
      'error',
      '-show_entries',
      'stream=codec_type,nb_frames,duration,width,height,avg_frame_rate',
      '-of',
      'json',
      dir + file + '.mp4',
    ]),
  );
  const v = streams[0];
  if (streams.length !== 1 || v.codec_type !== 'video' || v.avg_frame_rate !== '20/1')
    throw Error('Unexpected stream layout ' + file);
  const marks = readFileSync(dir + file + '.jsonl', 'utf8')
    .trim()
    .split('\n')
    .map((r) => JSON.parse(r));
  if (marks.at(-1).frame > Number(v.nb_frames)) throw Error('Truncated capture ' + id);
  console.log(id, file, Number(v.duration), v.nb_frames, marks.at(-1).id);
  for (const m of marks.filter((m) => m.change)) {
    rows.push(
      [id, file + '.mp4', JSON.stringify(m.id), m.frame / 20, m.t, ...m.pos, ...m.camera, m.yaw, m.pitch, m.hp].join(
        ',',
      ),
    );
  }
}
writeFileSync(
  dir + (current ? 'current-cameras.csv' : fourth ? 'fourth-cameras.csv' : 'cameras.csv'),
  rows.join('\n') + '\n',
);
