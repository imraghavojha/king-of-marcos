// Puts the recorder (record.cjs) into an installed Mac app: node tools/app/record.mjs "/Applications/King of Marcos.app". The game must not be running.
import { copyFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { signMac } from './sign-mac.mjs';

const here = dirname(fileURLToPath(import.meta.url)), app = resolve(process.argv[2]);
for (const f of ['main.cjs', 'record.cjs', 'record-page.cjs']) copyFileSync(join(here, f), join(app, 'Contents/Resources/app', f));
execFileSync('/usr/bin/plutil', ['-replace', 'NSMicrophoneUsageDescription', '-string', 'Your voice is recorded together with the game while you test it.', join(app, 'Contents/Info.plist')]);
signMac(app);
console.log('The recorder is in', app);
