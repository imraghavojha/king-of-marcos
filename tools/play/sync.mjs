// Given the first frame showing each muzzle flash (zero based), measure the sound
// in the finished MP4. Inspect the strips: frame 4 of each strip should be the flash.
// node tools/play/sync.mjs reports/sound/shots.mp4 31 3631
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const [file, ...numbers] = process.argv.slice(2);
const frames = numbers.map(Number);
if (!file || !frames.length || frames.some(n => !Number.isInteger(n) || n < 4)) throw Error('Give an MP4 and zero-based flash frame numbers (at least 4)');
const streams = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-of', 'json', file])).streams;
const video = streams.find(s => s.codec_type === 'video'), audio = streams.find(s => s.codec_type === 'audio');
if (video?.avg_frame_rate !== '30/1' || +audio?.sample_rate !== 48000 || audio.channels !== 2 || +audio.start_time !== 0 || +video.start_time !== 0) throw Error('Expected the 30 fps, 48 kHz stereo film made by sound.mjs, both tracks starting at zero');
const ff = args => execFileSync('ffmpeg', ['-nostdin', '-loglevel', 'error', '-y', ...args], { maxBuffer: 80e6 });
// Decode from the start. Seeking straight into AAC would discard decoder priming.
const pcm = ff(['-i', file, '-vn', '-f', 's16le', '-']);
const results = [];
for (const frame of frames) {
  const stem = file.replace(/\.mp4$/, '') + '-' + frame;
  ff(['-ss', ((frame - 3) / 30).toFixed(6), '-i', file, '-an', '-vf', 'scale=400:-2,tile=3x3:nb_frames=9', '-frames:v', '1', '-q:v', '2', stem + '.jpg']);
  const first = frame * 1600;
  const power = [];
  for (let ms = -120; ms < 100; ms++) {
    let sum = 0;
    for (let sample = first + ms * 48; sample < first + (ms + 1) * 48; sample++) {
      for (let channel = 0; channel < 2; channel++) sum += (pcm.readInt16LE(sample * 4 + 2 * channel) / 32768) ** 2;
    }
    power.push({ ms, db: 10 * Math.log10(Math.max(1e-12, sum / 96)) });
  }
  // Isolated shots only. Require a clear attack above the preceding ambience.
  const floor = Math.max(...power.filter(p => p.ms < -70).map(p => p.db));
  const peak = Math.max(...power.map(p => p.db));
  const threshold = Math.max(floor + 6, peak - 18);
  const onset = power.find(p => p.db >= threshold);
  writeFileSync(stem + '.csv', 'ms_from_flash,rms_dbfs\n' + power.map(p => p.ms + ',' + p.db.toFixed(2)).join('\n') + '\n');
  const pass = !!onset && Math.abs(onset.ms) < 50;
  results.push({ frame, flashSeconds: frame / 30, floor, peak, threshold, audioSeconds: onset ? frame / 30 + onset.ms / 1000 : null, deltaMs: onset?.ms ?? null, pass });
  if (!pass) process.exitCode = 1;
}
console.log(JSON.stringify(results, null, 2));
