import assert from 'node:assert/strict';
import test from 'node:test';
import { startServer } from '../../server/main.ts';
import { Bot, sleep } from './bot.ts';

// And with twenty seconds of building, the inputs of the whole time were a flood to the room: it put everybody out, and then it was full.
// Until 28 December everybody read "Reconnecting" while the next mission was being built, and came into it four seconds later than it was there.
test('while the room builds the next mission nobody loses his line, and everybody knows which one it is', async () => {
  const server = await startServer({ port: 0, host: '127.0.0.1', site: '/nonexistent', log: () => {}, missions: ['battle-10', 'battle-50'], sim: new URL('./slow-sim.ts', import.meta.url).href });
  const a = new Bot(), b = new Bot(), url = `ws://127.0.0.1:${server.port}/ws`;
  try {
    await a.join({ url, name: 'One', mission: 'battle-10' }); await b.join({ url, code: a.net.code, name: 'Two' });
    await sleep(500);
    const lost: string[] = [], heard: string[][] = [[], []], at: number[] = [];
    [a, b].forEach((p, i) => { p.net.onStatus((s) => lost.push(s)); p.net.onBuilding((m) => { heard[i].push(m); at[i] ??= performance.now(); }); });
    const began = performance.now(); a.net.startMission('battle-50');
    // As many packets in these seven seconds as a page sends in twenty.
    const more = setInterval(() => { for (const p of [a, b]) (p.net as unknown as { flush(now: number): void }).flush(performance.now()); }, 14);
    while (performance.now() - began < 14_000 && !(a.net.mission === 'battle-50' && b.net.mission === 'battle-50')) await sleep(50);
    assert.equal(a.net.mission, 'battle-50'); assert.equal(b.net.mission, 'battle-50');
    assert.deepEqual(lost, [], 'nobody was told that his line is gone');
    assert.ok(performance.now() - began < 9000, `they are in after ${Math.round(performance.now() - began)} ms`);
    for (const i of [0, 1]) { assert.ok(heard[i].length > 3 && heard[i].every((m) => m === 'battle-50')); assert.ok(at[i] - began < 500, 'at once'); }
    clearInterval(more);
    const n = heard[0].length; await sleep(2500); assert.equal(heard[0].length, n, 'and no more once it is there');
    assert.deepEqual([lost, a.net.status, b.net.status], [[], 'connected', 'connected'], 'and nobody is put out afterwards');
  } finally { a.stop(); b.stop(); await server.close(); }
});
