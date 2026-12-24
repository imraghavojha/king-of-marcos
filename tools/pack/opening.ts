import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { SoundManifest } from '../../src/client/audio/bank.ts';
import type { CityIndex } from '../../src/shared/city.ts';
import { missionFor } from '../../content/missions/campaign.ts';
import { skyBlock, skyPath } from '../../src/client/world/buildings/skyline.ts';

/** Match the tile-wide bounds used by the streaming renderer. A landmark
 * outside the radius can still belong to a tile which intersects the view. */
export async function firstView(city: CityIndex) {
  const [x,,z] = (await missionFor('01-quiet-hours')).start;
  const bounds = new Map<string, number[]>(), packs = new Map<string, string>();
  for (const b of city.buildings) {
    if (!b.panels) continue;
    const v = bounds.get(b.tile) ?? [Infinity,Infinity,-Infinity,-Infinity];
    v[0] = Math.min(v[0],b.min[0]); v[1] = Math.min(v[1],b.min[2]);
    v[2] = Math.max(v[2],b.max[0]); v[3] = Math.max(v[3],b.max[2]);
    bounds.set(b.tile,v);
  }
  const local = new Set<string>();
  for (const [tile, [x0,z0,x1,z1]] of bounds) {
    const distance = Math.hypot(Math.max(0,x0-x,x-x1), Math.max(0,z0-z,z-z1));
    // Allow 10 m for camera offset around the 210 m Low and 900 m skyline rings.
    if (distance < 910) packs.set(skyPath(skyBlock(tile)), 'skyline-east');
    if (distance < 220) {
      local.add(tile);
      packs.set('city/buildings/tiles/'+tile+'.bin','area-01-quiet-hours');
    }
  }
  for (const b of city.buildings) {
    const slug = b.hero && local.has(b.tile) && city.heroes?.[b.source];
    if (slug && !/^arba(-|$)/.test(slug)) packs.set('city/buildings/heroes/'+slug+'.mesh','east');
  }
  return packs;
}

// Split the same compressed samples without re-encoding. Keep every offset
// relative to its own bank, so the offline and installed readers agree.
export async function openingAssets(root: string, paths: string[], files: Map<string, Buffer>) {
  const bytes = (path: string) => readFile(join(root,path));
  if (paths.includes('audio/sfx.bin') && paths.includes('audio/sounds.json')) {
    const manifest: SoundManifest = JSON.parse((await bytes('audio/sounds.json')).toString()), data = await bytes('audio/sfx.bin');
    const banks: Buffer[][] = [[],[]], sizes = [0,0];
    // Everything that audio/engine.ts has ready before the game may start, or a first visit hears it late.
    const quick = /^(gun\.(pistol|huntingRifle|pumpShotgun)|mech\.(pistol|huntingRifle|pumpShotgun)|imp\.|tail\.|break\.|foot\.|body\.|player\.|bolt\.|plate\.|ricochet|crowd\.fight|volley\.|bow\.|crossbow\.|blade\.swing|shield\.hit|arrow\.pass|shell\.|land|blast\.|mail\.move|wind\.|room\.|film\.|special\.|horn\.(orsola|household)$)/;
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
  return paths.includes('city/buildings/index.json') ? firstView(JSON.parse((await bytes('city/buildings/index.json')).toString())) : new Map<string,string>();
}
