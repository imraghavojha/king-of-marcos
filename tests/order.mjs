// Preloaded by tests/run.mjs. TEST_REVERSE=1: a test file runs its tests from the last to the first. What passes both ways needs
// nothing that an earlier test left behind. TEST_PART=1/3: only the second, fifth, eighth and so on, so that three cores share
// a long file and nobody has to cut it up. For one test by its name there is node's own --test-name-pattern.
import { registerHooks } from 'node:module';
import * as real from 'node:test';

const waiting = [];
let collecting = true;
const later = (run) => (...args) => (collecting ? void waiting.push(() => run(...args)) : run(...args));
// test.skip and test.only wait like the test itself. test.after and its like do not.
const held = (run) => Object.assign(later(run), run, { skip: later(run.skip), todo: later(run.todo), only: later(run.only) });
globalThis.__collected = { ...real, test: held(real.test), it: held(real.it), describe: held(real.describe), suite: held(real.suite), default: held(real.test) };
const [part, of] = (process.env.TEST_PART ?? '0/1').split('/').map(Number);
globalThis.__runCollected = () => { collecting = false; const mine = waiting.filter((_, i) => i % of === part); for (const start of process.env.TEST_REVERSE ? mine.reverse() : mine) start(); };
const names = Object.keys(real).filter((n) => n !== 'default'), isTest = (url = '') => /\.test\.(ts|mjs)$/.test(url);
// Some files get their tests from a helper beside them (missions/tower.ts, every.ts, keep.ts of the halls), so whoever of us asks for node:test gets the one that waits.
const ours = (url = '') => url.startsWith('file:') && url !== import.meta.url && !url.includes('/node_modules/');
const stand = 'data:text/javascript,' + encodeURIComponent(`const t = globalThis.__collected; export default t.default; export const { ${names.join(', ')} } = t;`);
registerHooks({
  resolve: (name, context, next) => (name === 'node:test' && ours(context.parentURL) ? { url: stand, shortCircuit: true } : next(name, context)),
  load(url, context, next) {
    const file = next(url, context);
    // The last line of the file, after everything it waits for.
    return isTest(url) ? { ...file, source: String(file.source) + '\n;globalThis.__runCollected();' } : file;
  },
});
