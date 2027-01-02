// The ordinary assert. With ALL=1 it lists every check that fails and goes on, to see on an old build which of them are red there and not only the first.
import real from 'node:assert/strict';

const red = [], soft = (f) => (...a) => { try { return f(...a); } catch (e) { const line = e.stack?.match(/-browser\.mjs:(\d+)/)?.[1]; red.push(line); console.log(`RED line ${line}: ${String(e.message).split('\n').filter(Boolean).slice(0, 4).join(' ').slice(0, 220)}`); return undefined; } };
export default process.env.ALL ? new Proxy(real, { get: (t, k) => (typeof t[k] === 'function' ? soft(t[k]) : t[k]) }) : real;
if (process.env.ALL) process.once('exit', () => console.log(`${red.length} red`));
