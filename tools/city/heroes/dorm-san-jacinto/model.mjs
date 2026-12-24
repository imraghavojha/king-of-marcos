// The hall is built by model.py; this file only keeps older build lists working that call model.mjs in every dorm folder.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

process.exit(spawnSync('python3', [fileURLToPath(new URL('./model.py', import.meta.url))], { stdio: 'inherit' }).status ?? 1);
