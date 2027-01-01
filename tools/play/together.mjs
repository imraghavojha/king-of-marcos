// One batch in the same queue as play.mjs. Load the simulation only when the GPU is free.
import { room } from './pages.mjs';
import { takeTurn } from '../bench/page.mjs';

const n = process.argv.indexOf('--players');
await room(n < 0 ? 2 : Number(process.argv[n + 1]));
let release = await takeTurn('picture');
// A long play lets others take pictures between. Its clock stands still meanwhile.
globalThis.passTurn = async () => { await release(); release = await takeTurn('picture'); };
try { await import('./room.mjs'); } finally { await release(); }
