// Counts soldiers who walk on the spot for 10 s, and pairs who stand in each other for 3 s, near a player, in real missions.
// Same measure as the rules of the lab, but every man counts once, and it says what he was doing.
// Stuck: gave up three times within two metres.
//   node --experimental-strip-types --no-warnings tests/sim/stuck.ts 02 12 --cpu 15 [--list]
import { readdirSync } from 'node:fs';
import { ANIMS, UNITS } from '../../src/shared/constants.ts';
import { actOf, isComplete, led } from '../../src/lab/adapter.ts';
import { Session } from '../../src/lab/session.ts';
import { levelFor } from '../../tools/lab/level.ts';
import { disobey, seeker, type Name } from '../../tools/lab/players.ts';

const args = process.argv.slice(2),
  list = args.includes('--list'),
  at = args.indexOf('--cpu'),
  cpu = at < 0 ? 15 : Number(args[at + 1]),
  wanted = args.filter((a, i) => !a.startsWith('--') && (at < 0 || i !== at + 1)),
  all = readdirSync(new URL('../../content/missions/', import.meta.url)).filter((f) => /^\d\d-/.test(f)).sort();
const used = () => { const { user, system } = process.cpuUsage(); return (user + system) / 1e6; };

for (const id of all.filter((m) => !wanted.length || wanted.some((w) => m.startsWith(w)))) {
  const level = await levelFor(id),
    total = { hangs: 0, held: 0, awake: 0, frozen: 0, stuck: 0, stacked: 0, men: 0, minutes: 0 },
    acts = new Set<string>(),
    lines: string[] = [];
  for (const [who, seed] of [['seeker', 1], ['seeker', 2], ['runner', 1], ['backtracker', 1], ['trespasser', 1], ['jumper', 1], ['speedrunner', 1], ['wanderer', 1]] as const) {
    const session = new Session({ mission: id, seed, players: [{ id: 0, character: 'raghav', name: '' }] }, level()),
      g = session.game;
    session.every = 1e9;
    session.do({ do: 'god', on: true });
    session.do({ do: 'ammo', on: true });
    let { snapshot } = session.step([{ seq: 1, moveX: 0, moveY: 0, yaw: g.s.players[0].yaw, pitch: 0, buttons: 0, weaponSlot: 0 }]);
    const bot = who === 'seeker' ? seeker(g, seed) : disobey(who as Name, g, seed),
      began = used(),
      still = new Map<number, [number, number, number]>(),
      pairs = new Map<string, number>(),
      men = new Set<number>(),
      gaveUp = new Set<number>();
    for (;;) {
      if (session.tick > (who === 'seeker' ? 30 * 900 : 30 * 150) || (session.tick % 60 === 0 && used() - began > (who === 'seeker' ? cpu : cpu / 3))) break;
      const out = session.step([bot.play(who === 'seeker' ? led(g, snapshot) : snapshot, 0)]);
      snapshot = out.snapshot;
      acts.add(actOf(snapshot));
      if (isComplete(out.events)) break;
      const a = g.s.army, b = a.view, p = snapshot.players[0].position;
      // Held up by a wall: every step refused. A hang is a whole second of it.
      for (let i = 0; i < b.count; i++) {
        if (!(a.hp[i] > 0) || b.pose[i] || a.passive[i] || b.engine[i] || Math.abs(b.x[i] - p[0]) > 90 || Math.abs(b.z[i] - p[2]) > 90) continue;
        total.awake++;
        if (a.jam[i] > 5) total.held++;
        if (a.jam[i] === 30) total.hangs++;
      }
      if (session.tick % 10) continue;
      const now = new Set<string>(), cells = new Map<number, number[]>();
      const tell = (i: number) => `${UNITS[b.unit[i]]}#${i} ${ANIMS[b.anim[i]]} pose ${b.pose[i]} group ${a.groups[a.group[i]] ?? ''} at ${[b.x[i], b.y[i], b.z[i]].map((n) => n.toFixed(1)).join()} ` +
        `${Math.hypot(b.x[i] - p[0], b.z[i] - p[2]).toFixed(0)} m away, jam ${a.jam[i]} detour ${a.detour[i]} coast ${a.coast[i]} passive ${a.passive[i]} calm ${a.calm[i]} cast ${a.cast[i]} panic ${a.panic[i]} band ${a.band[i]} herd ${a.herd[i]} call ${a.call[i]} hold ${a.hold[i]} deck ${a.deck[i]} rail ${a.rail[i]} orders ${a.orders[i]}${g.world.blocked(b.x[i], b.y[i], b.z[i], 0.28, 1.6) ? ' IN SOMETHING SOLID' : ''}`;
      for (let i = 0; i < b.count; i++) {
        if (!(a.hp[i] > 0) || b.engine[i] || Math.hypot(b.x[i] - p[0], b.z[i] - p[2]) > 90) { still.delete(b.id[i]); continue; }
        men.add(b.id[i]);
        // He no longer walks on the spot, but he still does not get away from it.
        if (a.balked?.[i] >= 3 && !gaveUp.has(b.id[i])) { gaveUp.add(b.id[i]); total.stuck++; lines.push(`  stuck   ${who} ${seed} ${actOf(snapshot)} tick ${session.tick}: ${tell(i)}`); }
        const was = still.get(b.id[i]), walks = (b.anim[i] === 1 || b.anim[i] === 2) && !b.pose[i];
        if (!was || !walks || Math.hypot(b.x[i] - was[0], b.z[i] - was[1]) > 0.4) still.set(b.id[i], [b.x[i], b.z[i], session.tick]);
        else if (session.tick - was[2] === 300) { total.frozen++; lines.push(`  frozen  ${who} ${seed} ${actOf(snapshot)} tick ${session.tick}: ${tell(i)}`); }
        const key = Math.floor(b.x[i]) * 100003 + Math.floor(b.z[i]), cell = cells.get(key);
        if (cell) cell.push(i); else cells.set(key, [i]);
      }
      for (const cell of cells.values()) for (let m = 0; m < cell.length; m++) for (let n = m + 1; n < cell.length; n++) {
        const i = cell[m], j = cell[n];
        if (Math.hypot(b.x[i] - b.x[j], b.z[i] - b.z[j]) > 0.22 || Math.abs(b.y[i] - b.y[j]) > 0.5) continue;
        const key = `${b.id[i]}-${b.id[j]}`, count = (pairs.get(key) ?? 0) + 1;
        now.add(key); pairs.set(key, count);
        if (count === 10) { total.stacked++; lines.push(`  stacked ${who} ${seed} ${actOf(snapshot)} tick ${session.tick}: ${tell(i)}\n          with ${tell(j)}`); }
      }
      for (const key of pairs.keys()) if (!now.has(key)) pairs.delete(key);
    }
    total.men += men.size; total.minutes += session.tick / 1800;
  }
  console.log(`${id.padEnd(24)} frozen ${String(total.frozen).padStart(3)}  stuck ${String(total.stuck).padStart(3)}  stacked ${String(total.stacked).padStart(3)}  hangs ${String(total.hangs).padStart(4)} (${(total.hangs / Math.max(1, total.awake / 1800)).toFixed(2)} per man and minute, ${((100 * total.held) / Math.max(1, total.awake)).toFixed(1)}% of the time)  of ${total.men} men in ${total.minutes.toFixed(0)} min, acts ${[...acts].join(' ')}`);
  if (list) console.log(lines.join('\n'));
}
