/**
 * A square of the ceiling, `t` seconds after it began to tremble: 2.2 seconds later it falls and turns, strikes with an edge and goes over, one way or the other, until it
 * lies flat. They all stood there on their edge like cards. `a`: how far it is turned over, `high`: its middle, in the metres of the room.
 */
export function falls(from: number, floor: number, t: number, way: 1 | -1) {
  const fall = Math.max(0, t - 2.2), lands = Math.sqrt(Math.max(0, from - floor - 0.3) / 4.9), over = Math.max(0, fall - lands), on = 1.5 + way * over * over * 14, a = over ? Math.max(0, Math.min(Math.PI, on)) : fall ? Math.min(1.5, fall * 5) : t > 0 ? Math.sin(t * 30) * 0.02 : 0;
  return { a, turn: Math.min(0.5, fall * 1.4) * way, high: over ? floor + 0.3 * Math.sin(a) : from - 4.9 * fall * fall, lies: over > 0 && (a === 0 || a === Math.PI) };
}
