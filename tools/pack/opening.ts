import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { SoundManifest } from '../../src/client/audio/bank.ts';

// Split the same compressed samples without re-encoding. Keep every offset
// relative to its own bank, so the offline and installed readers agree.
export async function openingAssets(root: string, paths: string[], files: Map<string, Buffer>) {
  const bytes = (path: string) => readFile(join(root,path));
  if (paths.includes('audio/sfx.bin') && paths.includes('audio/sounds.json')) {
    const manifest: SoundManifest = JSON.parse((await bytes('audio/sounds.json')).toString()), data = await bytes('audio/sfx.bin');
    const banks: Buffer[][] = [[],[]], sizes = [0,0];
    const quick = /^(gun\.(pistol|huntingRifle|pumpShotgun)|mech\.(pistol|huntingRifle|pumpShotgun)|imp\.|tail\.|break\.|foot\.|body\.|player\.|bolt\.|plate\.|ricochet|crowd\.fight|volley\.|bow\.|crossbow\.|blade\.swing|shield\.hit|arrow\.pass|shell\.|land|blast\.|mail\.move|wind\.|room\.)/;
    for (const [name, entry] of Object.entries(manifest.sfx)) {
      const bank = quick.test(name) ? 0 : 1;
      if (bank) entry.extra = true;
      for (const v of entry.v) {
        const sample = data.subarray(v[0],v[0]+v[1]);
        if (sample.length !== v[1]) throw Error('Invalid sound offset for ' + name);
        banks[bank].push(sample);
        v[0] = sizes[bank]; sizes[bank] += sample.length;
      }
    }
    files.set('audio/sfx.bin',Buffer.concat(banks[0]));
    files.set('audio/extra.bin',Buffer.concat(banks[1]));
    files.set('audio/sounds.json',Buffer.from(JSON.stringify(manifest)));
  }
  // The base mip chains arrive first on a cold visit. The original bytes are
  // still used on warmed visits and for the full-resolution upgrade.
  for (const name of ['colour','relief']) {
    const path = 'city/ground/'+name+'.bc7';
    if (paths.includes(path)) files.set('city/ground/preview/'+name+'.bc7',(await bytes(path)).subarray(12*(1024*1024+512*512)));
  }
  for (const name of ['a','b']) {
    const path = 'city/buildings/textures/low/'+name+'.bc7';
    if (paths.includes(path)) {
      const raw = await bytes(path), layers = raw.length / 349552;
      if (!Number.isInteger(layers)) throw Error('Unknown building texture layout');
      files.set('city/buildings/textures/preview/'+name+'.bc7',raw.subarray(layers*512*512));
    }
  }
}
