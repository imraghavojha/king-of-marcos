// The wrong moment, in every act of a mission: all die at its checkpoint, and at once again; one loses his line in the very moment in which all
// die; the last one standing dies while the others are away; whoever leads leaves for good while all lie there. Afterwards everybody has to be on
// his feet, in the same act or an earlier one, in no wall, not below the world, and has to see the same as everybody else.
//
//   node --experimental-strip-types --no-warnings tests/net/wrong-moment.ts <mission or number>[,…] [act] [--case all|line|last|leader] [--share 1/3]
// --share: only the first third of the acts, so that several processes can do a mission together.
import { CAMPAIGN } from '../../content/missions/index.ts';
import { acts } from '../../src/lab/adapter.ts';
import type { SimEvent } from '../../src/shared/types.ts';
import { hurt } from '../../src/sim/combat.ts';
import { Evening, LINES, type Friend } from './friends.ts';
import { settled } from './life.ts';

const args = process.argv.slice(2), at = args.indexOf('--case'), only = at < 0 ? '' : args[at + 1], part = args.indexOf('--share'), [share, shares] = (part < 0 ? '1/1' : args[part + 1]).split('/').map(Number), act = args[1]?.startsWith('--') ? undefined : args[1];
const body = (e: Evening, f: Friend) => e.game.s.players.find((p) => p.id === f.net.playerId);
const kill = (e: Evening, f: Friend) => { const p = body(e, f); if (p && p.health > 0) hurt(e.game, p, 1e4, [p.position[0] + 1, p.position[1] + 1, p.position[2]]); };
function dead(f: Friend) { const net = f.net as unknown as { open(): void; socket: { close(): void } | null }, open = net.open; net.open = () => {}; net.socket?.close(); return () => { net.open = open; net.open.call(f.net); }; }
const CASES = ['all', 'line', 'last', 'leader'];

const say = (w: string) => { if (process.env.SAY) console.log(w); };
for (const name of args[0].split(',')) {
  const mission = CAMPAIGN[+name - 1] ?? name, began = performance.now();
  let tried = 0, faults = 0;
  const e = new Evening(LINES[80], +(process.env.SEED ?? 3)), left = new Set<Friend>();
  e.pace = () => ({ next: 1000 / 30, busy: 0 });
  await e.arrive(mission);
  const list = acts(e.game.mission).map((a) => a.id), here = () => e.friends.filter((f) => !left.has(f) && f.net.status === 'connected');
  for (const id of list) {
    if ((act && id !== act) || Math.floor((list.indexOf(id) * shares) / list.length) !== share - 1) continue;
    for (const what of CASES) {
      if (only && what !== only) continue;
      tried++;
      const wrong: string[] = [], bad = (w: string) => { if (wrong.length < 5 && !wrong.includes(w)) wrong.push(w); };
      try {
        while (here().length < 3) { const f = await e.arrive(); f.wins = true; }
        await e.restart(id);
        await e.run(5);
        say(`${id} ${what} begins ${Math.round(performance.now() - began)} ms, act ${e.game.s.objective?.id}`);
        let restores = 0, over = false;
        e.after = (_t, events: readonly SimEvent[]) => { for (const x of events) if (x.type === 'mission') { if (x.phase === 'restore') restores++; if (x.phase === 'complete') over = true; } };
        const crew = here(), order = list.indexOf(e.game.s.objective?.id ?? ''), up = () => over || (e.game.s.players.length > 0 && e.game.s.players.every((p) => p.health > 0 && p.stance !== 'downed' && p.stance !== 'dead'));
        // By the checkpoint, or because somebody of the mission lifts him (4): whoever is on his feet again is well.
        const rises = async (when: string, n = restores) => {
          const t = e.time.now;
          await e.run(45, () => up() && e.time.now - t > 1500);
          say(`${when} ${((e.time.now - t) / 1000).toFixed(1)} s, restores ${restores - n}, ${e.game.s.players.map((p) => p.stance).join(' ')}`);
          if (!up()) bad(`${when}: 45 s later ${e.game.s.players.map((p) => p.stance).join(' ')}, ${restores - n} restores`);
        };
        // Whoever has just been put back cannot be hurt for a moment.
        const all = async () => { const n = restores; for (let k = 0; k < 16 && restores === n && crew.some((f) => (body(e, f)?.health ?? 0) > 0); k++) { crew.forEach((f) => kill(e, f)); await e.run(0.25); } if (restores === n && crew.some((f) => (body(e, f)?.health ?? 0) > 0)) { say('cannot be hurt'); return n - 1; } return n; };
        let back: (() => void) | null = null;
        if (what === 'all') {
          await rises('all died', await all());
          // Again before anybody has taken a step.
          await rises('all died at the checkpoint', await all());
        } else if (what === 'line') {
          crew.forEach((f) => kill(e, f)); back = dead(crew[2]); await rises('all died, one without a line'); await e.run(8); back(); await e.run(12, () => crew[2].net.status === 'connected');
        } else if (what === 'last') {
          const a = dead(crew[1]), b = dead(crew[2]); await e.run(5); kill(e, crew[0]); await rises('the only one here died'); a(); b(); await e.run(12, () => crew.every((f) => f.net.status === 'connected'));
        } else {
          crew.forEach((f) => kill(e, f)); await e.run(0.5); left.add(crew[0]); crew[0].leave(); await rises('all died and whoever leads left');
        }
        if (over) continue;
        await e.run(4);
        const s = e.game.s, now = list.indexOf(s.objective?.id ?? ''), crewNow = crew.filter((f) => !left.has(f));
        if (now > order + 1) bad(`from act ${id} to ${s.objective?.id}`);
        for (const f of crewNow) {
          const p = body(e, f);
          if (f.net.status !== 'connected') { bad(`friend ${f.n} is ${f.net.status}`); continue; }
          if (!p) { bad(`friend ${f.n} has no body`); continue; }
          if (p.vehicle === null && !p.stunt && p.health > 0) {
            const [x, y, z] = p.position;
if (e.game.world.blocked(x, y + 0.4, z, 0.2, 0.7)) {
              // What is lower than 39 cm he steps onto, and his foot may be over its edge. So it begins above that.
              // Whoever climbs over a table is inside it for a moment. Whoever is still there a second and a half later stands in it.
              const was = `${p.position.map((v) => +v.toFixed(2))} ${p.stance}${p.motion?.ticks ? ' ' + p.motion.action : ''}`;
              await e.run(1.5);
              const q = body(e, f), at = q?.position;
              if (q && at && q.vehicle === null && !q.stunt && e.game.world.blocked(at[0], at[1] + 0.4, at[2], 0.2, 0.7)) bad(`friend ${f.n} stands in a wall at ${was}, then ${at.map((v) => +v.toFixed(2))} ${q.stance}`);
              else console.log(`  (${id} ${what}: friend ${f.n} was in something for a moment, ${was})`);
            }
            if (!Number.isFinite(e.game.world.groundHeight(x, z, y + 0.6))) bad(`no ground under friend ${f.n} at ${p.position.map(Math.round)}`);
          }
        }
        await settled(e, bad, 'afterwards', crewNow);
        // Do they stay on their feet, or do they rise in front of the same blow again and again?
        const n = restores; await e.run(20); if (restores - n > 1) bad(`${restores - n} times back at the checkpoint in the next 20 s`);
      } catch (error) { bad((error as Error).stack!.split('\n').slice(0, 3).join(' ')); }
      e.after = null;
      say(`${id} ${what} done, ${Math.round(process.memoryUsage().rss / 1048576)} MB`);
      if (wrong.length) { faults++; console.log(`  ${mission} ${id} ${what}: ${wrong.map((w) => w.slice(0, 220)).join(' | ')}`); }
    }
  }
  console.log(`${mission}: ${tried} tried, ${faults} wrong, ${Math.round((performance.now() - began) / 1000)} s`);
  e.end();
}
process.exit(0);
