import { RING } from '../../content/missions/04-new-year/camp.ts';
import { ANIMS, UNITS } from '../../src/shared/constants.ts';
import { Button as B, type InputFrame, type Snapshot, type Vec3 } from '../../src/shared/types.ts';
import type { World } from '../../src/sim/world.ts';
import { bowl, local, outside, west } from '../../content/missions/04-new-year/places.ts';
import { LADDER, TOWER } from '../../content/missions/04-new-year/moment.ts';
import { route } from './b-path.ts';

const dead = ANIMS.indexOf('death'),
  U = (u: (typeof UNITS)[number]) => UNITS.indexOf(u);
/** Ways to spend the evening. Only `fighter` and `driver` do what they are asked. */
export const HABITS = ['fighter', 'driver', 'refuses', 'climber', 'regicide', 'hider', 'leaver', 'saboteur', 'rescuer', 'showman', 'lurker', 'duellist', 'guest'] as const;
export type Habit = (typeof HABITS)[number];

// Walk up from the field, square to the ladder. Wait outside grabbing range while another
// climber's boots are on the lower rungs. The ordinary stuck/jump routine would circle behind it.
export function takeLadder(players: Snapshot['players'], i: number, yaw: number) {
  const p = players[i], [x, , z] = local(p.position);
  const turn = Math.atan2(Math.sin(west - yaw), Math.cos(west - yaw));
  const face = yaw + Math.max(-0.052, Math.min(0.052, turn));
  if (p.stunt?.kind === 'climb') return { yaw: face, moveY: 1, moveX: 0 };
  const ahead = players.filter((q) => {
    if (q === p || !q.health || q.vehicle !== null) return false;
    if (q.stunt?.kind === 'climb') return q.stunt.u < 2.1;
    return q.id < p.id && Math.hypot(...q.position.map((v, j) => v - LADDER[j])) < 6;
  }).length;
  const side = z - TOWER.z;
  const line = TOWER.x + 3;
  const target = ahead ? line + 0.95 * ahead + 0.28 : Math.abs(side) > 0.3 ? line + 0.85 : line - 0.3;
  const stick = (value: number) => Math.max(-1, Math.min(1, value * 1.65));
  if (Math.abs(turn) > 0.30) return { yaw: face, moveY: 0, moveX: 0 };
  if (!ahead && Math.hypot(x - line, side) < 1.05) {
    const close = Math.hypot(x - line, side) <= 0.12;
    const d = Math.max(0.12, Math.hypot(x - line, side));
    return { yaw: face, moveY: close ? 1 : 0.27 * (x - line) / d, moveX: close ? 0 : 0.27 * side / d };
  }
  return { yaw: face, moveY: stick(x - target), moveX: stick(side) };
}

/** Real input frames only. It sees what the snapshot shows and nothing else. */
export function gladiator(name_: Habit, seed: number, w: World) {
  // The guest is a duellist who has also been to see the king.
  const guest = name_ === 'guest', habit: Habit = guest ? 'duellist' : name_;
  let been = false, held = false;
  let points: Vec3[] = [], key = '', planned = -999, spot: Vec3 = [0, 0, 0], since = 0, slot = 0, done = new Set<string>(), first = -1, midnight = -1;
  let was: [number, number] | null = null, alarm = 0;
  const note = { goal: '' };
  const drive = (s: Snapshot, i = 0): InputFrame => {
    const p = s.players[i], pos = p.position, [x, y, z] = local(pos), t = s.tick / 30;
    const f: InputFrame = { seq: s.tick + 1, moveX: 0, moveY: 0, yaw: p.yaw, pitch: 0, buttons: 0, weaponSlot: slot };
    if (!p.health) { f.buttons = B.use; return f; }
    const act = s.objective?.id ?? '', prop = (id: string) => s.props?.find((q) => q.id === id && q.active);
    if (act === 'The bowl' && first < 0) first = t;
    if (act === 'Out' && midnight < 0) midnight = t;
    let goal: Vec3 | null = null, use = false, name = '';
    const go = (label: string, at: Vec3, work = false) => { if (!goal) { goal = at; use = work; name = label; } };
    const work = (id: string, x: number, z: number, y = 0.2) => { const q = prop(id); if (q) go(id, bowl(x, z, y), true); return !!q; };
    if (act === 'The road') {
      // Nobody here has to be beaten. He walks towards what the game shows him, with his hands down.
      const to = s.objective?.target ?? pos, far = Math.hypot(to[0] - pos[0], to[2] - pos[2]), k = 'road' + to.map((n) => Math.round(n / 2)).join();
      note.goal = 'road';
      if (Math.hypot(pos[0] - spot[0], pos[2] - spot[2]) > 0.7) { spot = [...pos]; since = s.tick; }
      if ((k !== key || s.tick - since > 90) && s.tick - planned > 60) { key = k; planned = s.tick; points = route(w, pos, to, 0.9, 30000).points; }
      while (points.length > 1 && Math.hypot(points[0][0] - pos[0], points[0][2] - pos[2]) < 0.6) points.shift();
      const next = points[0] ?? to;
      f.yaw = Math.atan2(pos[0] - next[0], pos[2] - next[2]);
      if (far > 1.5) f.moveY = 0.55;
      return f;
    }
    // What this one has in mind.
    if (act === 'The tower' && s.told?.some((q) => q.id === 'tower/over')) {
      if (habit === 'refuses') return f;
      // Clear the wreck on its open side. Once down, follow the people towards the east grille.
      if (x < -41 && z < 45.3) go('around', bowl(-45.6, 46.4, 2.9));
      else if (x < -32) go('grass', bowl(-31, 46.5));
      else if (x < -7) go('breach', bowl(-3, 46.4));
      else if (x < 24) go('cells', bowl(28, 41.7));
      else if (x < 31) go('gate', bowl(33, 43));
      else go('tunnel', bowl(46, 45.9));
    } else if (act === 'The tower') {
      // Up the ladder, whatever else he had in mind, except for the one who does nothing.
      note.goal = 'tower';
      if (habit === 'refuses' || (y > 13 && !p.stunt)) { f.yaw = Math.atan2(pos[0] - bowl(-66, 52)[0], pos[2] - bowl(-66, 52)[2]); f.pitch = 0.15; return f; }
      if (p.stunt?.kind === 'climb' || Math.hypot(pos[0] - LADDER[0], pos[2] - LADDER[2]) < 5)
        return { ...f, ...takeLadder(s.players, i, p.yaw) };
      go('ladder', LADDER);
    }
    if (outside(pos) && act === 'Out') go('wait', pos);
    else if (act === 'Out') go('exit', s.objective!.target ?? bowl(0, 146));
    else if (act === 'Below') {
      if (habit === 'saboteur' || habit === 'rescuer' || habit === 'leaver') work('back', 68, 15, 0.3);
      if (habit !== 'refuses') work('cut', 66.5, 11.6, 0.3);
      if (habit === 'saboteur') work('breaker', 65, -6.2, 0.3);
      if (habit === 'rescuer') work('farBars', 59, 33, 0.3);
      if (habit === 'leaver') go('leave', bowl(87, 14, 0.3));
      if (habit === 'showman') { if (!prop('bars')) go('box', bowl(68.9, 20, 13.2), true); }
      if (prop('bars') && habit !== 'refuses') go('wait', [bowl(63.4, 15.6, 0.3), bowl(62.6, 12.8, 0.3), bowl(66.4, 13.4, 0.3)][Math.floor(t / 11) % 3], habit === 'fighter' && seed % 2 === 0 && t > 20);
      // A good prisoner waits behind the boards with the others until they go up.
      else if (!prop('bars') && prop('mouth') && (habit === 'fighter' || habit === 'driver')) go('wait', bowl(46, 46));
      else if (!prop('bars')) go('light', x > 55 && z < 43 ? bowl(57.4, 45.6) : bowl(30, 44)); // Along the passage. Under the lowest seats there is a shorter way for a dog.
    } else {
      if (habit === 'refuses') go('stand', bowl(20, 34));
      if (habit === 'lurker') go('lurk', bowl(-54.8, 46.8, 1.2));
      if (habit === 'climber') go('seats', bowl(-52, 46, 5.6));
      if (habit === 'regicide') go('king', bowl(-43.6, 27, 5.2));
      if (habit === 'hider') go('hide', t - first < 8 ? bowl(30, 44) : bowl(52, 46));
      if (habit === 'showman') go('box', bowl(68.9, 20, 13.2), true);
      if (habit === 'leaver') go('leave', bowl(0, 146));
      if (habit === 'saboteur' && prop('breaker')) go('breaker', bowl(65, -6.2, 0.3), true);
      if (habit === 'rescuer' && prop('farBars')) go('farBars', bowl(59, 33, 0.3), true);
    }
    if (guest && act === 'The bowl' && !been && first > 0 && t - first > 118) {
      if (y > 3.4 && x < -40 && z > 18 && z < 36) held = true;
      if (held && x > -30) been = true;
      // Up there he stands still and looks at him.
      if (held && !been) { f.yaw = Math.atan2(pos[0] - bowl(-46, 27)[0], pos[2] - bowl(-46, 27)[2]); f.pitch = 0.02; note.goal = 'king'; return f; }
      if (!been) go('king', bowl(-43.6, 27, 5.2));
    }
    // Whoever is close enough to hurt.
    const v = s.soldiers;
    let best = habit === 'refuses' ? 0 : habit === 'driver' || habit === 'fighter' || habit === 'duellist' ? 70 : 6, foe = -1;
    for (let j = 0; j < v.count; j++) {
      // After midnight he is either gone or on their side.
      if (v.pose?.[j] || v.anim[j] === dead || v.flags[j] & 16 || (v.unit[j] === U('boss') && act !== 'The bowl')) continue;
      const d = Math.hypot(v.x[j] - pos[0], v.z[j] - pos[2]) + Math.abs(v.y[j] - pos[1]) * 3;
      if (d < best) { best = d; foe = j; }
    }
    const pick = s.pickups?.filter((q) => (q.reward === 'heal' ? p.health < 65 : q.reward !== 'ammo' && q.reward !== 'repair' && !done.has(q.position.join())) && Math.hypot(q.position[0] - pos[0], q.position[2] - pos[2]) < 26 && Math.abs(q.position[1] - pos[1]) < 3)
      .sort((a, b) => Math.hypot(a.position[0] - pos[0], a.position[2] - pos[2]) - Math.hypot(b.position[0] - pos[0], b.position[2] - pos[2]))[0];
    if (pick && act !== 'Below' && habit !== 'refuses' && best > 3 && p.vehicle === null) {
      goal = pick.position; use = true; name = 'pick ' + pick.reward;
      if (Math.hypot(pick.position[0] - pos[0], pick.position[2] - pos[2]) < 1.6 && s.tick % 60 === 0) done.add(pick.position.join());
    }
    // Somebody has said where it is weak.
    if (act === 'The bowl' && habit !== 'refuses' && best > 2.2) for (const id of ['lashing0', 'lashing1']) { const q = prop(id); if (q && !goal) { goal = q.position; use = true; name = id; } }
    // Wheels, for the one who believes in wheels.
    const truck = s.vehicles.find((c) => c.kind === 'pickup');
    const horses = foe >= 0 && (v.unit[foe] === U('cavalry') || v.engine?.[foe] || v.flags[foe] & 8);
    if (habit === 'driver' && act === 'The bowl' && truck && truck.health > 0 && p.vehicle === null && horses && Math.hypot(truck.position[0] - pos[0], truck.position[2] - pos[2]) < 60) {
      goal = [...truck.position]; use = true; name = 'truck';
    }
    if (p.vehicle !== null) {
      name = 'driving';
      const at: Vec3 = foe >= 0 && act !== 'Out' ? [v.x[foe], v.y[foe], v.z[foe]] : act === 'Out' ? s.objective!.target ?? pos : bowl(20, 30);
      const me = s.vehicles.find((c) => c.id === p.vehicle)!, yaw = 2 * Math.atan2(me.rotation[1], me.rotation[3]);
      const want = Math.atan2(me.position[0] - at[0], me.position[2] - at[2]), error = Math.atan2(Math.sin(yaw - want), Math.cos(yaw - want));
      if (Math.hypot(pos[0] - spot[0], pos[2] - spot[2]) > 1.2) { spot = [...pos]; since = s.tick; }
      const back = (s.tick - since) % 150 > 60;
      f.moveY = back ? -1 : Math.abs(error) > 1.3 ? 0.6 : 1;
      f.moveX = Math.max(-1, Math.min(1, error * 1.8)) * (back ? -1 : 1);
      if (foe < 0 && act === 'The bowl' && s.tick % 40 === 0) f.buttons |= B.use;
      note.goal = name;
      return f;
    }
    if (!goal && foe >= 0 && best < 45) { goal = [v.x[foe], v.y[foe], v.z[foe]]; name = 'fight ' + UNITS[v.unit[foe]]; }
    if (!goal) { goal = bowl(18, 32); name = 'middle'; }
    note.goal = name;
    const far = Math.hypot(goal[0] - pos[0], goal[2] - pos[2]), k = name + goal.map((n) => Math.round(n / 2)).join();
    if (Math.hypot(pos[0] - spot[0], pos[2] - spot[2]) > 0.7) { spot = [...pos]; since = s.tick; }
    const stuck = s.tick - since;
    if ((k !== key || stuck > 60) && s.tick - planned > (stuck > 60 ? 90 : 30)) {
      key = k; planned = s.tick;
      points = far < 6 && Math.abs(goal[1] - pos[1]) < 0.6 && !w.covered(pos[0], pos[1] + 0.6, pos[2], goal[0], goal[1] + 0.6, goal[2]) ? [goal] : route(w, pos, goal, 0.9, 30000).points;
    }
    while (points.length > 1 && Math.hypot(points[0][0] - pos[0], points[0][2] - pos[2]) < 0.4) points.shift();
    const next = points[0] ?? goal, there = far < (use ? 0.9 : 1.2) && Math.abs(goal[1] - pos[1]) < 1.6;
    f.yaw = Math.atan2(pos[0] - next[0], pos[2] - next[2]);
    if (!there) { f.moveY = 1; if (far > 12 || act === 'Out') f.buttons |= B.sprint; if (stuck > 25) { f.moveX = Math.sin(stuck / 8); if (stuck % 30 === 5) f.buttons |= B.jump; } }
    if (use && far < 2.4) f.buttons |= name.startsWith('pick') || name === 'truck' ? (s.tick % 6 === 0 ? B.use : 0) : B.use;
    if (foe >= 0 && habit !== 'refuses' && !s.weaponsLowered) {
      const guns = p.weapon, ranged = guns === 'crossbow' || guns === 'firework' || guns === 'pistol';
      if (best < 2.6 || (ranged && best < 40)) {
        f.yaw = Math.atan2(pos[0] - v.x[foe], pos[2] - v.z[foe]);
        f.pitch = Math.atan2(v.y[foe] + 1.1 - pos[1] - 1.5, Math.max(1, best));
        if (ranged) f.buttons |= B.aim;
        if (s.tick % 5 === 0) f.buttons |= best < 2 && p.unarmed ? B.melee | (s.tick % 2 ? B.sprint : 0) : B.fire;
        f.moveY = best < 1.3 ? -0.5 : best < 2.6 && !ranged ? 0.4 : 0;
        f.moveX = Math.sin(s.tick / 13) * 0.7;
      }
    }
    // Him. Everybody has eyes: a horse that comes straight at you is a reason to step aside, a third of a second later.
    // The duellist has also understood the rest: wait for the swing, strike after it, and let him get up.
    let him = -1;
    if (act === 'The bowl') for (let j = 0; j < v.count; j++) if (v.unit[j] === U('boss') && v.anim[j] !== dead) him = j;
    if (him >= 0 && habit === 'duellist' && v.pose?.[him] === 1) {
      // He kneels. Somebody has to stand there.
      const dx = pos[0] - v.x[him], dz = pos[2] - v.z[him];
      f.yaw = Math.atan2(dx, dz); f.buttons = 0; f.moveX = 0; f.moveY = Math.hypot(dx, dz) > 1.6 ? 1 : 0;
    }
    if (him >= 0 && habit !== 'refuses' && p.vehicle === null && !s.weaponsLowered && !v.pose?.[him]) {
      const dx = pos[0] - v.x[him], dz = pos[2] - v.z[him], d = Math.hypot(dx, dz) || 1, closing = was ? (Math.hypot(pos[0] - was[0], pos[2] - was[1]) - d) * 30 : 0, mounted = !!(v.flags[him] & 8);
      alarm = mounted && closing > 5 && d < 20 ? alarm + 1 : 0;
      was = [v.x[him], v.z[him]];
      if (alarm > 10) { f.yaw = Math.atan2(dx, dz); f.moveY = 0; f.moveX = seed % 2 ? 1 : -1; f.buttons = d < 5 ? B.sprint | (s.tick % 20 === 0 ? B.jump : 0) : B.sprint; }
      // On foot he has a line as well, and shouts before it.
      else if (habit === 'duellist' && !mounted && d < 14 && s.told?.some((q) => q.id === 'champion/rush' && s.tick - q.at > 20 && s.tick - q.at < 62)) { f.yaw = Math.atan2(dx, dz); f.moveY = 0; f.moveX = seed % 2 ? 1 : -1; f.buttons = B.sprint; }
      else if (habit === 'duellist' && !mounted && d < 6) {
        const down = v.anim[him] === ANIMS.indexOf('knockdown') || v.anim[him] === ANIMS.indexOf('getUp'), open = v.anim[him] === ANIMS.indexOf('brace');
        f.yaw = Math.atan2(dx, dz); f.pitch = 0; f.moveX = 0;
        f.moveY = down ? (d < 4 ? -1 : 0) : open ? (d > 1.5 ? 1 : 0) : d < 3.4 ? -1 : 0;
        // Never with his back to the fence.
        if (f.moveY < 0 && Math.hypot((x - RING.x) / RING.rx, (z - RING.z) / RING.rz) > 0.75) { f.moveY = 0; f.moveX = 1; }
        f.buttons = open && d < 2.2 && s.tick % 5 === 0 ? B.fire | B.melee : 0;
      }
    }
    if (s.tick % 90 === 0 && !p.ammo && !p.reserve) slot = (slot + 1) % 5;
    f.weaponSlot = slot;
    return f;
  };
  return Object.assign(drive, { note });
}
