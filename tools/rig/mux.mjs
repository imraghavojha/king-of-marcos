// Annex B from the Chrome screencast. Preserve every observed compositor timestamp.
// ffmpeg writes the media before the index. Rewrite the single track's sample durations.
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { execFileSync } from 'node:child_process';

export function mux(file) {
  const { pts } = JSON.parse(gunzipSync(readFileSync(file + '.json.gz')));
  if (!pts.length) throw Error('No pictures');
  const raw = file + '.h264',
    base = file + '.index.mp4';
  execFileSync('ffmpeg', [
    '-y',
    '-v',
    'error',
    '-framerate',
    '30',
    '-f',
    'h264',
    '-i',
    raw,
    '-c:v',
    'copy',
    '-movie_timescale',
    '1000',
    '-video_track_timescale',
    '1000000',
    base,
  ]);
  const count = Number(
    execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=nb_frames', '-of', 'csv=p=0', base]),
  );
  if (count !== pts.length) throw Error('Encoder lost frames');
  const data = readFileSync(base),
    dur = pts.at(-1) - pts[0] + 33333;
  const ms = Math.ceil(dur / 1000);
  function rewrite(buf) {
    const blocks = [];
    for (let start = 0; start < buf.length;) {
      const size = buf.readUInt32BE(start),
        name = buf.toString('ascii', start + 4, start + 8);
      if (size < 8 || size + start > buf.length) throw Error('Invalid MP4 atom ' + name);
      let b = buf.subarray(start, start + size);
      if (['moov', 'trak', 'mdia', 'minf', 'stbl', 'edts'].includes(name)) {
        b = Buffer.concat([b.subarray(0, 8), rewrite(b.subarray(8))]);
        b.writeUInt32BE(b.length, 0);
      } else if (name === 'stts') {
        b = Buffer.alloc(16 + 8 * pts.length);
        b.writeUInt32BE(b.length, 0);
        b.write('stts', 4);
        b.writeUInt32BE(pts.length, 12);
        for (let i = 0; i < pts.length; i++) {
          b.writeUInt32BE(1, 16 + i * 8);
          b.writeUInt32BE(i + 1 < pts.length ? pts[i + 1] - pts[i] : 33333, 20 + i * 8);
        }
      } else if (name === 'mvhd') b.writeUInt32BE(ms, 24);
      else if (name === 'tkhd') b.writeUInt32BE(ms, 28);
      else if (name === 'mdhd') b.writeUInt32BE(dur, 24);
      else if (name === 'elst') b.writeUInt32BE(ms, 16);
      blocks.push(b);
      start += size;
    }
    return Buffer.concat(blocks);
  }
  writeFileSync(file + '.mp4', rewrite(data));
  rmSync(base);
  rmSync(raw);
}
