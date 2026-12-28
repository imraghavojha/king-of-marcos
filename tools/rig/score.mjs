import { report } from './report.mjs';
if (!process.argv[2]) throw Error('Expected a recording path without .mp4');
for (const base of process.argv.slice(2)) report(base);
