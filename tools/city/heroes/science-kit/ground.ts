// Writes ground.json next to a hero: heights of the land around it in the model's own axes, so steps and beds meet the hill.
//   node --experimental-strip-types tools/city/heroes/science-kit/ground.ts landmark-ingram 80 [step]
import { readFileSync, writeFileSync } from 'node:fs';
import { loadHeight } from '../../../../src/shared/height.ts';
const root = new URL('../../../../', import.meta.url), [slug, reach, size] = process.argv.slice(2), R = Number(reach), S = Number(size ?? 2);
const info = JSON.parse(readFileSync(new URL(`tools/city/heroes/${slug}/hero.json`, root), 'utf8')), b = readFileSync(new URL('assets/built/city/ground/height.bin', root));
const land = loadHeight(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer), [ox, oy, oz] = info.origin, c = Math.cos(info.yaw), s = Math.sin(info.yaw), rows: number[][] = [];
for (let y = -R; y <= R; y += S) { const row: number[] = []; for (let x = -R; x <= R; x += S) row.push(Math.round((land.heightAt(ox + x * c - y * s, oz - x * s - y * c, 'top') - oy) * 100) / 100); rows.push(row); }
writeFileSync(new URL(`tools/city/heroes/${slug}/ground.json`, root), JSON.stringify({ reach: R, step: S, rows }));
