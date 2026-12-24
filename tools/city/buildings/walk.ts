import { loadCity } from './compile.ts';
import { generate, type Generated } from './grammar.ts';

// One walk through the whole town for all tests that look at every house. Building the town takes most of a minute, so
// tests/run.mjs lets these files share a process (TOGETHER), and each house is built once and shown to all of them.
export const town = await loadCity();
/** Called for every building. `make` builds it, so whoever leaves one out before that costs nothing. */
type Look = (b: (typeof town.buildings)[number], i: number, make: () => Generated) => void;
const looks: Look[] = [];
let walked = false;

/** Says at the top of a file what to look at. Keep the findings only: the whole town at once does not fit well in memory. */
export function look(at: Look) {
  if (walked) throw new Error('The walk is over: say what to look at at the top of the file, not in a test.');
  looks.push(at);
}
/** First line of every test that uses the findings. Only the first call walks. */
export function walk() {
  if (walked) return;
  walked = true;
  town.buildings.forEach((b, i) => {
    let made: Generated | undefined;
    for (const at of looks) at(b, i, () => (made ??= generate(b, i, town.site(i))));
  });
}
