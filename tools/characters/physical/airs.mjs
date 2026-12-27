// node tools/characters/physical/airs.mjs [folder for sheets]   Pushes one after the other through the game's own hook, as in the film of 24 December: how long are both soles that are drawn off the ground?
import { gait } from '../../../src/shared/gait.ts';
gait.on = true; const sheets = process.argv[2], folder = 'assets/built/characters/players'; if (sheets) process.env.PICTURES = sheets;
const { airs } = await import('./airs.ts'); const rows = await airs(folder); console.table(rows);
process.stdout.write('', () => process.exit(0));
