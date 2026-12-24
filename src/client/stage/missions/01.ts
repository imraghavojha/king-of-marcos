import { face, type Score } from '../score.ts';
import { clamp, mix } from '../score.ts';
import { court, DOORSTEP, front4, LAMP, LANE, MOUTH } from '../../../../content/missions/01-quiet-hours/places.ts';

// What stays in Quiet Hours for as long as the world is in that state. Things
// that happen once, around the player, are moments and belong to ../film.
const ACTS = ['home', 'run', 'armed', 'truck', 'drive', 'overpass'];
export const quietHours: Score = (f) => {
  const act = f.id === 'complete' ? ACTS.length : ACTS.indexOf(f.id);
  const people = f.s.people ?? [],
    truck = f.s.vehicles[0];

  // The neighbour films the horse and only looks up when the horn goes.
  const neighbour = people.find((p) => p.id === 'neighbour');
  if (neighbour && act === 0) {
    f.notes = f.notes.filter((n) => n.key !== 'person:neighbour');
    f.actor('person:neighbour', 'neighbour', neighbour.position, 'read', face(neighbour.position, f.at('hedge')));
    f.light('neighbourPhone', f.at(neighbour.position, 0, 1.35), 9, 1.6, 0xbfd8ff);
  }

  // The mechanic has his head under the hood until it runs.
  const mechanic = people.find((p) => p.id === 'mechanic');
  if (truck) {
    const yaw = 2 * Math.atan2(truck.rotation[1], truck.rotation[3]),
      on = (x: number, y: number, z: number) => f.at(truck.position, x, y, z, yaw);
    if (mechanic && act < 4) {
      f.notes = f.notes.filter((n) => n.key !== 'person:mechanic');
      const at = on(0.35, 0, -3.05);
      f.actor('person:mechanic', 'mechanic', at, 'work', face(at, truck.position));
      f.put('battery', 'battery', on(1.15, 0, -3.1), { yaw });
      f.light('worklight', on(0.2, 1.75, -2.6), 95, 4, 0xfff0d0);
    }
    // The amber beacon of a maintenance truck. It sweeps the walls and the fog,
    // so there is something to walk towards long before the truck itself.
    if (truck.health > 0 && act < 5) {
      const turn = f.t * 4.2;
      f.put('beacon', 'led', on(0, 1.93, 0.2), { size: 2.6 });
      for (const side of [0, Math.PI])
        f.light(
          'amber' + side,
          on(Math.sin(turn + side) * 2.6, 2.5, 0.2 + Math.cos(turn + side) * 2.6),
          1500,
          26,
          0xff9420,
        );
      // Weak and yellow while the starter drags the battery down, then full beam.
      const crank = f.age('truck/cranks'),
        drag = crank >= 0 && crank < 2.6 ? 0.35 + 0.3 * Math.sin(f.t * 23) : 1;
      f.light('highBeams', on(0, 0.95, -5.2), act >= 4 ? 2600 : 420 * drag, act >= 4 ? 40 : 20, 0xffdfae);
    }
  }

  // The run. Every stretch of it has one light with a reason, and one runs towards it. See run.ts.
  if (act >= 1 && act < 5) {
    const flicker = (n: number) => 0.82 + 0.12 * Math.sin(f.t * 11 + n) + 0.09 * Math.sin(f.t * 17.3 + n * 2.1) + 0.05 * Math.sin(f.t * 29 + n * 5),
      since = (step: string, late: number, long = 0.8) => clamp((f.age('big/' + step) - late) / long),
      broken = since('corner', 1.8),
      open = since('front', 2.1, 0.3),
      out = f.has('big/lot'),
      wing = since('wing', 1);
    // The door of building 4, on from the horn. The warmest thing outside.
    f.put('doorGlass', 'led', LAMP, { size: 0.55, far: 180 });
    f.light('doorLamp', front4(0.4, -2.2, 2.7), 3600, 27, 0xffa94e, 180);
    if (!out) {
      // Before: one lamp by the garden door. Then the gas main in the broken corner lights everything that falls.
      // Dawn in the opening above, and the lamp of the far door: both behind whoever crosses the court.
      f.light('courtSky', court(8.5, 12.5, 9), 5200 * (1 - broken * 0.6), 30, 0x9db6d6);
      f.light('farLamp', court(12.2, 8.3, 3), 1700 * (1 - broken), 17, 0xffb46a);
      f.light('courtLamp', court(-4.2, 8.4, 3.3), 800 * (1 - broken * 0.7), 15, 0xffb46a);
      if (broken > 0) {
        f.put('cornerFire', 'blaze', court(11.4, 0.6, 7), { size: 2 + 3.5 * broken });
        f.light('cornerGlow', court(7.4, 5.4, 6.2), 19000 * broken * flicker(0), 46, 0xff7d2c);
      }
      if (since('corner', 4.6) > 0) f.put('wreckFire', 'blaze', court(11.2, 3, 1.6), { size: 3.2 * since('corner', 4.6, 1.5) + 0.5 });
      // The way out is a cold bright rectangle in a dark wall.
      if (open > 0) f.light('holeLight', court(-0.7, -1.7, 2.5), 2200 * open, 15, 0xdce8ff);
    }
    // Somebody left his headlights on, straight into the passage and into the dust.
    if (f.has('big/front') && !wing) f.light('headlights', court(LANE + 0.3, MOUTH - 3.4, 1.1), 5200, 28, 0xfff1da);
    if (out) {
      const lit = since('lot', 3.6);
      if (lit > 0) {
        f.put('lotFire', 'blaze', [3602.4, -32, -337.6], { size: 5 * lit });
        f.light('lotGlow', [3599.6, -28.6, -339.6], 15000 * lit * flicker(2), 50, 0xff7a28, 170);
      }
    }
    // The shutter goes up, and the light of a staircase falls out under it.
    const lift = since('quiet', 2.5, 2.4);
    if (lift > 0 || act > 1) f.light('hallLight', front4(-3.4, -2.2, 0.7 + 1.5 * (act > 1 ? 1 : lift)), 3000 * (act > 1 ? 1 : lift), 20, 0xffc27a);
    if (wing > 0) {
      f.put('wingFireA', 'blaze', court(-5.4, -11.6, 8.4), { size: 6 * wing });
      f.put('wingFireB', 'blaze', court(4.2, -11.6, 5.2), { size: 7 * wing });
      f.light('wingGlow', court(-1, -21, 7.5), 42000 * wing * flicker(4), 78, 0xff7426, 170);
    }
  }

  // At the shutter nobody stares at the player. They look at what was their home, one has sat down, two hold on to each other.
  if (f.has('big/lot') && act < 3)
    for (const p of people) {
      const n = p.id === 'mate' ? 0 : p.id.startsWith('runner') ? Number(p.id.slice(6)) + 1 : -1;
      if (n < 0 || !DOORSTEP[n] || Math.hypot(p.position[0] - DOORSTEP[n][0], p.position[2] - DOORSTEP[n][2]) > 1.4) continue;
      const fire = court(-1, -14, 6),
        roles = ['roommate', 'student', 'neighbour', 'owner', 'student', 'prisoner', 'neighbour', 'owner', 'roommate'];
      f.notes = f.notes.filter((q) => q.key !== 'person:' + p.id);
      f.actor('person:' + p.id, roles[n], p.position, n === 6 ? 'sit' : n === 1 ? 'hide' : 'wait', face(p.position, fire) + [0.5, -0.4, 0.6, 0.35, -0.7, 0.9, 0.2, -0.5, 0.7][n], { ground: true });
    }
  // The fire of the priest on the pool deck. It stands in the glass front of the lounge.
  if (act === 2 || act === 3) {
    f.put('flockFire', 'blaze', f.at('pool', 1.5, 0.1, 2), { size: 1.7 });
    f.light('flockGlow', f.at('pool', 1.5, 1.6, 2), 2600 + 400 * Math.sin(f.t * 12) + 260 * Math.sin(f.t * 19), 24, 0xff8a36, 140);
    f.light('loungeLamp', f.at('lounge', -2.4, 1.3, -1.8), 260, 7, 0xffb866);
  }

  // The road. Each sight stays where it is, so it can be seen again in the mirror.
  if (f.has('road/house') && act >= 4) {
    // The end of the block by the river is burning, from the ground to the roof.
    f.put('houseFireA', 'blaze', [3313.5, -31.4, -268.5], { size: 5 });
    f.put('houseFireB', 'blaze', [3319, -26.2, -262], { size: 7 });
    f.put('houseFireC', 'blaze', [3327, -25.6, -255], { size: 6 });
    f.light('houseGlow', [3307, -27, -274], 5200 + 900 * Math.sin(f.t * 11) + 600 * Math.sin(f.t * 17.3), 46, 0xff7a2a, 170);
  }
  if (f.has('road/family')) {
    for (const p of people.filter((q) => q.id === 'father' || q.id === 'daughter')) {
      const me = f.s.players[0]?.position ?? p.position,
        near = Math.hypot(me[0] - p.position[0], me[2] - p.position[2]) < 60;
      f.notes = f.notes.filter((n) => n.key !== 'person:' + p.id);
      f.actor('person:' + p.id, p.id === 'father' ? 'owner' : 'student', p.position, near && p.id === 'father' ? 'wave' : 'wait', face(p.position, me), { far: 110, ground: true });
    }
  }
  // Somebody hit the hazard lights before they ran.
  if (f.has('road/jam') && f.t % 1.1 < 0.55) {
    const left = f.s.vehicles.find((v) => Math.hypot(v.position[0] - 2784, v.position[2] + 367) < 9);
    if (left) f.light('hazards', f.at(left.position, 0, 0.9, 0), 420, 13, 0xff8a1e, 120);
  }

  // One arrow, a hand deep in the steel door beside the passage, and one in the wall next to it.
  f.put('arrowInDoor', 'arrow', f.at('arrow', 0, 1, 0), { pitch: 1.38, yaw: 0.8 });
  f.put('arrowInWall', 'arrow', f.at('arrow', -0.77, 1.9, 0.79), { pitch: 1.5, yaw: 0.72 });

  // The first stone, in the air for as long as somebody needs to look up.
  const thrown = f.age('moment/stone');
  if (thrown >= 0 && thrown < 1.8) {
    const t = clamp(thrown / 1.8),
      from = f.at('corner', -60, 0, -95),
      p = mix(from, f.at('corner'), t);
    f.put('firstStone', 'rock', [p[0], p[1] + 62 * t * (1 - t) * (1.2 - 0.4 * t), p[2]], { size: 2.6, roll: t * 9, pitch: t * 5 });
  }
};
