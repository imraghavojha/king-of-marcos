// Same opening, workload, view and settings with and without stage. The
// rendering harness takes its own exclusive turn for each quality tier.
import { spawnSync } from 'node:child_process';
const prefix = process.argv[2] ?? 'bench';
for (const mode of ['on', 'off']) {
  const query = 'play&mission=03-dine-in&only=render,terrain,buildings' + (mode === 'on' ? ',stage' : '');
  const r = spawnSync(
    'npm',
    [
      'run',
      'bench',
      '--',
      '--query',
      query,
      '--tiers',
      'low,high',
      '--still',
      '--frames',
      '100',
      '--out',
      'refs/shots/stage/' + prefix + '-' + mode,
    ],
    { stdio: 'inherit' },
  );
  if (r.status) process.exitCode = r.status;
}
