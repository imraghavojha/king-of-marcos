// Preloaded by `node tests/run.mjs --reverse`: every test file runs its tests from the last to the first.
// What passes both ways needs nothing that an earlier test left behind.
import { registerHooks } from 'node:module';
import * as real from 'node:test';

const waiting = [];
let collecting = true;
const later = (run) => (...args) => (collecting ? void waiting.push(() => run(...args)) : run(...args));
// test.skip and test.only wait like the test itself. test.after and its like do not.
const held = (run) => Object.assign(later(run), run, { skip: later(run.skip), todo: later(run.todo), only: later(run.only) });
globalThis.__reversed = { ...real, test: held(real.test), it: held(real.it), describe: held(real.describe), suite: held(real.suite), default: held(real.test) };
globalThis.__runReversed = () => { collecting = false; for (const start of waiting.reverse()) start(); };
const names = Object.keys(real).filter((n) => n !== 'default'), isTest = (url = '') => /\.test\.(ts|mjs)$/.test(url);
const stand = 'data:text/javascript,' + encodeURIComponent(`const t = globalThis.__reversed; export default t.default; export const { ${names.join(', ')} } = t;`);
registerHooks({
  resolve: (name, context, next) => (name === 'node:test' && isTest(context.parentURL) ? { url: stand, shortCircuit: true } : next(name, context)),
  load(url, context, next) {
    const file = next(url, context);
    // The last line of the file, after everything it waits for.
    return isTest(url) ? { ...file, source: String(file.source) + '\n;globalThis.__runReversed();' } : file;
  },
});
