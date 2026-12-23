// node --experimental-strip-types tests/missions/b-act.ts <mission> [seed] [way] [team]
// Plays a mission made of acts the way a disobedient person would. A way is a list of places and things to do, in any
// order; after it the bot simply heads for whatever the mission shows as its goal. Prints every act, signal and stall.
import { city, ground, parked } from './b-places.ts';
import { route } from './b-path.ts';
import { habits, ways } from './b-ways.ts';
import { CAMPAIGN, loadMission } from '../../content/missions/index.ts';
import { ANIMS, CHARACTERS, UNITS } from '../../src/shared/constants.ts';
import { Button as B, type InputFrame, type Snapshot, type Vec3 } from '../../src/shared/types.ts';
import { Game } from '../../src/sim/index.ts';

export interface Step { go?: string | Vec3; use?: string; shoot?: string; wait?: number; crouch?: boolean; until?: (g: Game) => boolean; quiet?: boolean; seconds?: number; act?: string }
const [n, seed = 1] = process.argv.slice(2).map(Number), only = process.argv[4], team = Number(process.argv[5] ?? 1);
const m = await loadMission(CAMPAIGN[n - 1]), buildings = city([m.start, ...Object.values(m.areas).map((a) => a.center)], 90), land = ground(), cars = parked(), dead = ANIMS.indexOf('death'), boss = UNITS.indexOf('boss');
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
for (const [name, plan] of Object.entries(ways[n] ?? { straight: [] })) {
  const steps = [...plan];
  if (only && only !== 'all' && name !== only) continue;
  const g = new Game({ mission: m.id, seed, players: CHARACTERS.slice(0, team).map((character, id) => ({ id, character, name: character })) }, { mission: m, buildings, ground: land, parked: cars, capacity: 3000 });
  let s: Snapshot = g.tick().snapshot, act = '', downs = 0, restores = 0, calm = 0, longest = 0, where = '', lost = 0;
  const k = { step: 0, since: 0, points: [] as Vec3[], key: '', planned: -999, spot: [0, 0, 0] as Vec3, still: 0, aim: 0, slot: 0, fails: 0 }, log: string[] = [], began = performance.now();
  const say = (t: number, what: string) => log.push(String(Math.round(t / 30)).padStart(4) + ' ' + what);
  let t = 0;
  for (; s.objective && t < 30 * 900; t++) {
    if (performance.now() - began > 55000) { say(t, 'RUN TOO SLOW'); break; }
    if (s.objective.id !== act) { act = s.objective.id; say(t, 'ACT ' + act + ' at ' + s.players[0].position.map(Math.round).join() + ' foes ' + g.runtime.remaining() + ' hp ' + s.players[0].health); }
    const habit = habits[n]?.[act];
    // Out of ideas: do what people do in this act, again and again. A new act is a new idea.
    if (k.step >= steps.length && habit) steps.push(...habit.map((h) => ({ ...h, act })));
    while (steps[k.step]?.act && steps[k.step].act !== act) { k.step++; k.since = 0; lost = 0; }
    for (let i = 0; i < team; i++) {
      const p = s.players[i], pos = p.position, f: InputFrame = { seq: t + 1, moveX: 0, moveY: 0, yaw: p.yaw, pitch: 0, buttons: 0, weaponSlot: k.slot };
      if (!p.health) { f.buttons = B.use; g.input(i, f); continue; }
      const step: Step = steps[k.step] ?? {}, prop = step.use ?? step.shoot, at = prop ? s.props?.find((q) => q.id === prop) : undefined;
      let goal = (typeof step.go === 'string' ? m.areas[step.go]?.center : step.go) ?? (at ? at.position : undefined) ?? s.objective!.target ?? pos;
      if (step.use) goal = [goal[0], g.world.groundHeight(goal[0], goal[2], goal[1] + 0.5), goal[2]];
      const kit = s.pickups?.filter((q) => (q.reward === 'heal' && p.health < 50) || (q.reward === 'ammo' && p.reserve < 12)).sort((a, b) => flat(pos, a.position) - flat(pos, b.position))[0];
      if (kit && flat(pos, kit.position) < 18 && Math.abs(kit.position[1] - pos[1]) < 3 && !s.weaponsLowered) goal = kit.position;
      if (i === 0 && k.step < steps.length) {
        k.since++;
        const there = !step.go || flat(pos, typeof step.go === 'string' ? m.areas[step.go].center : step.go) < 1.8, waited = step.wait === undefined || (there && ++lost > step.wait * 30);
        const did = (!step.use || !at?.active || (k.since > 30 && g.runtime.used(step.use) && !/^rig/.test(step.use))) && (!step.shoot || g.runtime.used(step.shoot)) && (!step.until || step.until(g));
        if ((there && waited && did) || k.since > 30 * (step.seconds ?? 70)) { if (k.since > 30 * (step.seconds ?? 70)) say(t, 'gave up on ' + JSON.stringify(step.go ?? prop ?? 'step') + ' at ' + pos.map((v) => +v.toFixed(1)).join()); else say(t, 'did ' + (step.go ?? prop ?? 'step ' + k.step)); k.step++; k.since = 0; lost = 0; k.key = ''; }
      }
      if (i === 0) { if (Math.hypot(pos[0] - k.spot[0], pos[2] - k.spot[2]) > 0.7) { k.spot = [...pos]; k.still = 0; } else k.still++; }
      const key = goal.map((v) => Math.round(v / 2)).join();
      if (i === 0 && (key !== k.key || (k.still > 75 && t - k.planned > 90)) && t - k.planned > 20) { const r = route(g.world, pos, goal, 0.9, k.key === key ? 9000 : 30000); k.points = r.points; k.key = key; k.planned = t; k.fails = r.reached ? 0 : k.fails + 1; }
      const pts = i === 0 ? k.points : [s.players[0].position as Vec3];
      while (i === 0 && pts.length > 1 && flat(pos, pts[0]) < 0.4) pts.shift();
      const next = pts[0] ?? goal, close = flat(pos, goal) < (step.shoot ? 0.1 : 1.1) && Math.abs(pos[1] - goal[1]) < 1.6;
      f.yaw = Math.atan2(pos[0] - next[0], pos[2] - next[2]); f.moveY = close || step.wait !== undefined && close ? 0 : 1;
      if (i === 0 && k.still > 20 && !close) { if (t % 24 === 3) f.buttons |= B.jump; f.moveX = Math.sin(t / 11); }
      if (step.use && at && flat(pos, at.position) < 2.4 && t % 8 < 4) f.buttons |= B.use;
      if (step.crouch && close) f.buttons |= B.crouch;
      const v = s.soldiers;
      if (!step.quiet && !s.weaponsLowered) {
        let foe = -1, best = 30;
        for (let j = 0; j < v.count; j++) { if (v.pose?.[j] || v.anim[j] === dead || v.flags[j] & 16 || v.unit[j] === boss) continue; const d = Math.hypot(v.x[j] - pos[0], v.z[j] - pos[2]); if (d < best && !g.world.covered(pos[0], pos[1] + 1.45, pos[2], v.x[j], v.y[j] + 1.1, v.z[j])) { best = d; foe = j; } }
        const aimAt: Vec3 | undefined = foe >= 0 ? [v.x[foe], v.y[foe] + 1.15, v.z[foe]] : step.shoot && at?.active ? at.position : undefined;
        if (aimAt) {
          const heading = f.yaw, pace = foe >= 0 ? (best < 5 ? -0.7 : 0.6) : 0;
          f.yaw = Math.atan2(pos[0] - aimAt[0], pos[2] - aimAt[2]) + Math.sin(t * 1.7 + seed) * 0.013; f.pitch = Math.atan2(aimAt[1] - pos[1] - 1.5, flat(pos, aimAt));
          f.moveX = Math.sin(f.yaw - heading) * pace + (foe >= 0 ? Math.sin(t / 14) * 0.5 : 0); f.moveY = pace < 0 ? pace : Math.cos(f.yaw - heading) * pace;
          f.buttons |= B.aim | (t % 4 < 2 ? B.fire : 0) | (best < 1.9 && t % 20 === 0 ? B.melee : 0);
          if (!p.ammo && !p.reserve) k.slot = (k.slot + 1) % 4; else if (t % 45 === 0) k.slot = best < 9 ? 1 : best > 22 ? 2 : 0;
        } else if (p.ammo < 4 && p.reserve && t % 60 === 0) f.buttons |= B.reload;
      }
      g.input(i, f);
    }
    const out = g.tick(); s = out.snapshot;
    let event = false;
    for (const e of out.events) {
      if (e.type === 'playerDowned') { downs++; say(t, 'DOWN in ' + act); }
      if (e.type === 'line') { event = true; say(t, '  “' + e.id + '” ' + e.speaker); }
      if (e.type === 'mission' && e.phase === 'restore') { restores++; say(t, 'RESTORE'); }
      if (e.type === 'mission' && !/drum\/beat|play\/beat|weight|encounter|parry/.test(e.phase)) { event = true; if (!m.acts?.some((a) => a.id === e.phase)) say(t, '  . ' + e.phase); }
      if (e.type === 'shot' || e.type === 'playerHurt' || e.type === 'explosion') event = true;
    }
    calm = event || g.runtime.remaining() || s.objective?.target ? 0 : calm + 1;
    if (calm > longest) { longest = calm; where = act; }
    if (restores > 5) break;
  }
  const four = g.s.people.filter((h) => /^cast/.test(h.id)).map((h) => h.mode + '@' + h.position.map(Math.round).join()).join(' ');
  if (process.argv.includes('log')) console.log(log.join('\n'));
  console.log(`M${n} seed ${seed} ${name.padEnd(10)} ${s.objective ? 'STUCK in ' + s.objective.id + ' at ' + s.players[0].position.map((v) => +v.toFixed(1)).join() : 'done'} ${Math.round(t / 30)} s, downs ${downs}, restores ${restores}, longest nothing ${Math.round(longest / 30)} s ${where}, foes ${g.runtime.remaining()}${s.objective ? ' | ' + four : ''}, wall ${Math.round(performance.now() - began)} ms`);
}
