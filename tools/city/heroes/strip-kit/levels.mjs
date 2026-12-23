import { readFileSync } from 'node:fs';
import { loadHeight } from '../../../../src/shared/height.ts';
let bytes = readFileSync('assets/built/city/ground/height.bin');
export const g = loadHeight(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
export function sample(slug, xs, ys) {
  let b = JSON.parse(readFileSync('tools/city/heroes/' + slug + '/hero.json')),
    c = Math.cos(b.yaw),
    s = Math.sin(b.yaw);
  console.log(slug, b.origin, 'x', xs.join(' '));
  for (let y of ys)
    console.log(
      y,
      xs
        .map((x) => {
          let X = b.origin[0] + x * c - y * s,
            Z = b.origin[2] - x * s - y * c;
          return (g.heightAt(X, Z) - b.origin[1]).toFixed(2) + (g.waterLevel(X, Z) > -100 ? 'w' : '');
        })
        .join(' '),
    );
}
