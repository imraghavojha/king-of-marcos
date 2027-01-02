// Every film and the moment its mission plays it. `prepare` sets what the acts before would have left behind, as tests/stage/film/passage.mjs does for the endings.
import type { Game } from '../../src/sim/index.ts';
import { place } from '../../src/lab/adapter.ts';
export interface Entry { film: string; act?: string; /** Plays when the mission is over. */ end?: true; prepare?(g: Game): void; /** Seconds of the mission before it is asked for by hand, if the mission has not asked by then. */ wait?: number; /** What the first reviewer said on 1 January. */ said?: 'good' | 'repair' | 'broken' | 'unseen' }
const at = (name: string) => (g: Game) => place(g, 0, g.point(name));
/** The car they have come in stands where the drive ends. */
const parked = (g: Game, kind: string, x: number, z: number, y: number, yaw: number) => {
  const car = g.s.vehicles.find((v) => v.kind === kind)!, [u, v, w] = car.position, over = v - g.world.groundHeight(u, w, v + 0.3);
  car.position = [x, g.world.groundHeight(x, z, y) + over, z]; car.rotation = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)]; car.speed = 0;
  return car;
};
/** Looked at in the pictures of the game and right as it is. The meter still prints them, as `looked at`, and does not count them. */
export const LOOKED: { film: string; kind: string; what: RegExp; why: string }[] = [
  { film: 'still', kind: 'alone', what: /^CapsuleGeometry/, why: 'the hand and the arm of the swimmer, they are a set of the film' },
  { film: 'court', kind: 'hangs', what: /^BoxGeometry 212 cm/, why: 'the face of the score board: the board behind it belongs to the city, which is not loaded here' },
  { film: 'playbill', kind: 'hangs', what: /^bill/, why: 'on the post of the bridge, which belongs to the city' },
];
export const FILMS: Record<string, Entry[]> = {
  '01-quiet-hours': [{ film: 'wake', said: 'repair' }, { film: 'title', act: 'overpass', prepare: at('deck'), said: 'broken' }],
  '02-toll-road': [{ film: 'hazard', said: 'repair' }, { film: 'tray', act: 'motel', prepare: (g) => { at('court')(g); g.s.counters['home/one'] = g.s.counters['home/two'] = 0; }, said: 'broken' }],
  '03-dine-in': [{ film: 'soup', said: 'repair' }, { film: 'caught', act: 'home', prepare: (g) => { g.s.players[0].netTicks = 900; }, said: 'broken' }],
  '04-new-year': [{ film: 'below', said: 'broken' }],
  '05-still-water': [{ film: 'still', said: 'repair' }, { film: 'lamp', act: 'lamp', end: true, prepare: (g) => { const [x, y, z] = g.s.props.find((p) => p.id === 'hood')!.position; place(g, 0, [x + 1, y, z]); }, said: 'repair' }],
  '06-home-court': [{ film: 'court', said: 'good' }, { film: 'lights', act: 'star', end: true, prepare: at('star'), said: 'broken' }],
  '07-high-water': [{ film: 'turtle', said: 'repair' }, { film: 'brown', act: 'after', end: true, prepare: (g) => { g.s.counters['wave/over'] = g.s.counters['dam/breaks'] = 0; }, said: 'broken' }],
  '08-command-performance': [{ film: 'playbill', said: 'broken' }, { film: 'page', act: 'page', said: 'broken' }],
  '09-top-down': [{ film: 'roof', said: 'repair' }, { film: 'brothers', act: 'drive', wait: 1, said: 'unseen' }, { film: 'down', act: 'look', prepare: at('clear'), said: 'repair' }],
  '10-epiphany': [{ film: 'epiphany', said: 'broken' }, { film: 'names', act: 'names', wait: 45, said: 'broken' }, { film: 'string', act: 'names', end: true, prepare: (g) => { g.s.counters.asks = 0; }, said: 'repair' }],
  '11-last-mile': [{ film: 'key', said: 'broken' }, { film: 'porch', act: 'porch', end: true, prepare: (g) => { const car = parked(g, 'pickup', -1513, -199, 28, 2.35); g.s.counters.her = 1; g.s.counters['her/car'] = car.id; g.s.props.find((p) => p.id === 'her')!.position = [car.position[0], car.position[1] + 0.95, car.position[2]]; place(g, 0, [-1516.5, 26.4, -199.5]); }, said: 'broken' }],
  '12-quiet-floor': [{ film: 'pen', said: 'broken' }, { film: 'roll', act: 'names', end: true, prepare: (g) => { place(g, 0, [-345.4, -3.69, 37.09]); }, said: 'broken' }],
  '13-bus-loop': [{ film: 'rain', said: 'good' }, { film: 'counted', act: 'counted', end: true, prepare: (g) => { parked(g, 'bus', -420, 221, -3, 0); place(g, 0, [-416, -4.5, 224]); }, said: 'broken' }],
  '14-office-hours': [{ film: 'printer', said: 'repair' }, { film: 'recoil', act: 'gun', wait: 1, said: 'unseen' }, { film: 'pins', act: 'last', end: true, said: 'broken' }],
  '15-open-gym': [{ film: 'broom', said: 'broken' }, { film: 'stampede', act: 'stampede', wait: 2, said: 'repair' }, { film: 'holland', act: 'last', end: true, said: 'good' }],
  '16-first-day': [{ film: 'siege', said: 'good' }, { film: 'swords', act: 'class', said: 'good' }, { film: 'lesson', act: 'class', wait: 18, said: 'broken' }, { film: 'beside', act: 'king', wait: 1, said: 'unseen' }, { film: 'absent', act: 'king', wait: 1, said: 'unseen' }],
};
