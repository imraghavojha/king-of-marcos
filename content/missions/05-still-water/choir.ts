import type { Vec3 } from '../../../src/shared/types.ts';
import { mark, since, user } from '../06-home-court/host.ts';
import { solid } from '../06-home-court/solid.ts';
import { calm, cue, does, faces, on, pressed, up, type C } from '../06-home-court/small.ts';
import { areas, FLOOR, hall, HALL, inHall } from './places.ts';
import { wears } from './life.ts';
import { say } from './talk.ts';

// The way in. Upstairs they let in whoever comes in a wet coat, and inside one man looks round.

/** The two openings in the wall towards the hill, each 2.1 m wide, 1.6 m to either side of the lamp. Until 1 January one leaf of a metre stood in the first and nothing in the second. */
export const OPENINGS = [-1.5, 1.7] as const, WIDE = 1.05;
export const DOOR: Vec3 = hall(OPENINGS[0], FLOOR, 6.15);
/** Shut from the inside. It stands as long as the prop `door` does. */
export const door = solid(30006, 'door', 'wood', OPENINGS.map((x) => ({ at: hall(x, FLOOR, 6.15), half: [WIDE, 1.1, 0.07] as Vec3, yaw: HALL })));
export const open = (c: C) => c.counters['door/open'] !== undefined;
/** Knock. In one of their coats it opens. Without one the ushers come out to fight. */
export function knock(c: C) {
  const k = c.counters;
  if (open(c)) { on(c, 'knock', false); on(c, 'door', false); return; }
  // Somebody is in there already. The circle of the room reaches out through the door, and whoever stood before it found it open without a knock.
  const within = c.inside('ballroom') && up(c).some((p) => { const [x, y, z] = inHall(p.position); return y > FLOOR - 1 && Math.abs(x) < 20 && z < 5.8; });
  if (c.big !== '' || within) { mark(c, 'door/open'); return; }
  const t = since(c, 'door/knock');
  if (pressed(c, 'knock')) {
    const who = user(c, 'knock') ?? [...up(c)].sort((a, b) => Math.hypot(a.position[0] - DOOR[0], a.position[2] - DOOR[2]) - Math.hypot(b.position[0] - DOOR[0], b.position[2] - DOOR[2]))[0];
    k['door/knock'] = c.tick;
    k['door/wet'] = who && wears(c, who.id) ? 1 : 0;
    cue(c, 'door/knock');
  } else if (t > 1.3 && mark(c, 'door/said/' + k['door/knock'])) {
    mark(c, 'door/open');
    cue(c, 'door/opens');
    if (!k['door/wet']) { mark(c, 'door/forced'); c.act({ group: 'ushers', pose: 'join' }); }
  }
  on(c, 'knock', t < 0 || t > 2.5);
}

/** Seconds from one look to the next, and how long one takes. */
const ROUND = 10, LOOK = 3.4;
/** The one who leads them stands beside the band and looks along the rows, every ten seconds. Whoever moves then is no Brother. */
export function watches(c: C) {
  const k = c.counters, man = calm(c, 'precentor');
  if (c.big !== '' || !man || !c.inside('ballroom')) return;
  k['choir/begins'] ??= c.tick + 60;
  const t = ((c.tick - k['choir/begins']) / 30) % ROUND, looks = c.tick >= k['choir/begins'] && t < LOOK;
  if (c.tick >= k['choir/begins'] && (c.tick - k['choir/begins']) % (ROUND * 30) === 0) cue(c, 'choir/turns');
  faces(c, 'precentor', looks ? DOOR : areas.boat.center);
  does(c, 'precentor', looks ? 'spectate' : 'guard');
  // On the last steps to the key the room itself is about to say more than that.
  if (k['choir/times'] === 1 && since(c, 'choir/seen') < 2 && !c.near('stand', 9)) say(c, 'kneel', { shout: true });
  if (!looks || t < 0.9 || since(c, 'choir/seen') >= 0 && since(c, 'choir/seen') < 6) return;
  const moves = up(c).some((p) => { const [x, y, z] = inHall(p.position); return y > FLOOR - 1 && Math.abs(x) < 20 && z < 5.8 && p.stance !== 'crouch' && Math.hypot(p.velocity[0], p.velocity[2]) > 1; });
  if (!moves) return;
  k['choir/seen'] = c.tick;
  k['choir/times'] = (k['choir/times'] ?? 0) + 1;
  cue(c, 'choir/sees');
  if (k['choir/times'] > 1 && mark(c, 'choir/ushers')) { cue(c, 'choir/ushers'); c.act({ group: 'ushers', pose: 'join' }); }
}
/** He and the two who keep the door. */
export function keepers(c: C) {
  if (!mark(c, 'keepers')) return;
  c.act({ spawn: { unit: 'lantern', at: hall(-8.4, FLOOR, -1.6), group: 'precentor', pose: 'guard', wakes: 'hurt', fixed: true, yaw: HALL, contingent: 'lantern' } });
  for (const [i, x] of [-3.1, 1.5].entries()) if (i < 1 + Math.min(1, c.players.length)) c.act({ spawn: { unit: 'lantern', at: hall(x, FLOOR, 5.3), group: 'ushers', pose: 'guard', wakes: 'hurt', fixed: true, yaw: HALL, contingent: 'lantern' } });
}

/** The side way out of the lobby has been nailed up. It ends at a wall anyhow, and now nobody goes and looks. */
export const boards = solid(30007, 'boards', 'wood', [{ at: hall(32.2, 0.2, 3.5), half: [0.06, 1.15, 1.35], yaw: HALL }]);
/**
 * The dressed stone at the back of the lobby, which holds the hill: drawn with the windows over it, it had nothing solid, and a careless player walked into it up to his rucksack
 * and was gone. The middle goes with the lobby when the hall comes down.
 */
const ashlar = (id: number, key: string, first: number, many: number) => solid(id, key, 'limestone', Array.from({ length: many }, (_, i) => ({ at: hall(-20.66 + (first + i) * 3.2, 0.01, 4.39), half: [1.6, 1.66, 1.76] as Vec3, yaw: HALL })));
export const stones = [ashlar(30050, 'stoneWest', 0, 3), ashlar(30051, 'stone', 3, 8), ashlar(30052, 'stoneEast', 11, 6),
  // The closet behind the nailed boards has no other door. Whoever was pushed out of the stone stood in it for good, with the arrow outside.
  solid(30053, 'closet', 'limestone', [{ at: hall(33.35, 0.01, 3.4), half: [1.05, 1.1, 1.2], yaw: HALL }])];
/** Through the arch and out of the lobby by its side door, round the corner of the front, and up the slope beside it: there is no step in it that one has to climb. */
export function wayDoor(c: C): Vec3 {
  const all = up(c).map((p) => inHall(p.position)).filter((p) => Math.abs(p[0]) < 60 && Math.abs(p[2]) < 40);
  if (!all.length || !all.every(([x, y, z]) => y < 2.6 && x > -34 && x < 46 && z > -9 && z < (x < 33 ? 5.85 : 7))) return areas.hillDoor.center;
  const [x, , z] = all[0];
  // Each of these borders lies in a wall or a doorway. In the open it would turn round under whoever follows it, and he would never get away.
  return x < 32.2 && z > -4.3 ? (x < 24.6 ? ARCH : SIDE) : x < 33.4 ? CORNER : SLOPE;
}
const ARCH = hall(25.8, 0.3, 0), SIDE = hall(27.6, 0.3, -6), CORNER = hall(36.5, 0.3, -6), SLOPE = hall(37, 2.3, 8.5);
