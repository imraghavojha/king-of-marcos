import type { Game } from '../../src/sim/index.ts';
import { startAt } from '../../src/lab/adapter.ts';
import { edge, ROLL } from '../../content/missions/13-bus-loop/bridge.ts';

/** Plays the siege of the garage without anybody at the keys: for pictures of it, never for judging it. */
export function play(sim: Game) {
  startAt(sim, 'tower');
  sim.s.players.forEach((p, i) => { p.position = edge(12 + i * 1.5, -8.5, 24.95); p.yaw = 2.352 + Math.PI; });
  const tick = sim.tick.bind(sim); let n = 0, stood = 0, went = false;
  sim.tick = () => {
    const course = sim.world.course!, state = course.state;
    if (++n === 2) state.starts[0] = sim.s.time - Math.round((ROLL - 14) * 30);
    for (const p of sim.s.players) p.health = 100;
    // The moment itself waits until somebody looks at it. Nobody does here.
    if (n === 20 * 30 && !state.starts[1]) { sim.runtime.act({ piece: 'keep', do: 'start' }); sim.runtime.act({ signal: 'tower/bridge' }); }
    if (n === 7 * 30) sim.runtime.act({ signal: 'tower/street' });
    if (n === 24.5 * 30) sim.runtime.act({ signal: 'tower/burns' });
    if (n === 34 * 30) sim.runtime.act({ signal: 'hook/taut' });
    if (n === 24 * 30) for (const signal of ['ladders/up', 'winch/turns']) sim.runtime.act({ signal });
    if (state.starts[1] && sim.s.time > state.starts[1] + 75) stood++;
    if (stood > 14 * 30 && !went) { went = true; for (const signal of ['big/tips', 'bridge/tips']) sim.runtime.act({ signal }); sim.runtime.act({ piece: 'keep', do: 'then' }); }
    // The same signals as in the game, a little later than there, so that the whole fall is in the pictures.
    if (went && state.thens[1] && sim.s.time === state.thens[1] + 200) sim.runtime.act({ signal: 'tower/falls' });
    return tick();
  };
}

/** The burning tower of mission 16: caught after four seconds, falls after fifty. The player stands behind the heap and nothing can hurt him. */
export function last(sim: Game) {
  startAt(sim, 'breach');
  const tick = sim.tick.bind(sim); let n = 0;
  sim.tick = () => {
    n++;
    for (const p of sim.s.players) { p.health = 100; p.position = [-318.3, -4.3, 46.5]; }
    if (n === 4 * 30) sim.runtime.act({ piece: 'burning', do: 'start' });
    if (n === 50 * 30) { sim.runtime.act({ piece: 'burning', do: 'then' }); sim.runtime.act({ signal: 'breach/falls' }); }
    return tick();
  };
}
