import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

test('decoded MP4 measures a 10 ms offset and rejects 80 ms of drift', t => {
  const dir = mkdtempSync(join(tmpdir(), 'kom-sync-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const clip = join(dir, 'clock.mp4');
  execFileSync('ffmpeg', ['-nostdin', '-loglevel', 'error',
    '-f', 'lavfi', '-i', "color=c=black:r=30:s=128x72:d=2,drawbox=x=50:y=18:w=28:h=28:color=white:t=fill:enable='eq(n,15)+eq(n,45)'",
    '-f', 'lavfi', '-i', "aevalsrc='if(between(t,0.510,0.511)+between(t,1.580,1.581),0.7,0)':s=48000:d=2",
    '-c:v', 'libx264', '-threads', '1', '-c:a', 'aac', '-ac', '2', clip]);
  const result = spawnSync(process.execPath, [fileURLToPath(new URL('./sync.mjs', import.meta.url)), clip, '15', '45'], { encoding: 'utf8' });
  assert.equal(result.status, 1, result.stderr);
  const [early, late] = JSON.parse(result.stdout);
  assert.equal(early.pass, true);
  assert.equal(late.pass, false);
  assert.ok(Math.abs(early.deltaMs - 10) <= 1 && Math.abs(late.deltaMs - 80) <= 1);
});
