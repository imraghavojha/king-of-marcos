import { existsSync, lstatSync, realpathSync, rmSync, symlinkSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

/** What the game needs and git does not carry. Without the last three the rooms of Arba are drawn empty while their furniture is still solid. */
const PARTS = ['assets/built/city', 'assets/built/characters', 'assets/built/vehicles', 'assets/built/audio', ...['library', 'colour', 'surface'].map((n) => `tools/city/heroes/arba-props/${n}.bin`)];

/**
 * A checkout without its built files plays, films and is judged as if it were the game. Four teams once filmed empty rooms for a night that way.
 * What the copy behind `assets/built` has is linked from there; if anything is still missing nothing starts.
 */
export function whole(root = fileURLToPath(new URL('..', import.meta.url))) {
  const lost: string[] = [];
  for (const part of PARTS) {
    const here = join(root, part);
    if (existsSync(here)) continue;
    const there = existsSync(join(root, 'assets/built')) ? join(realpathSync(join(root, 'assets/built')), '../..', part) : here;
    if (there === here || !existsSync(there)) { lost.push(part); continue; }
    if (lstatSync(here, { throwIfNoEntry: false })?.isSymbolicLink()) rmSync(here);  // a link that leads nowhere
    symlinkSync(there, here);
  }
  if (lost.length) throw Error(`This checkout is not the whole game. Missing: ${lost.join(', ')}. Link assets/built and the three files of Arba from a complete copy.`);
}
