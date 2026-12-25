// UNTIL=<signal> (ends when that is heard) FROM=x,y,z (begins there) node tools/zz-stray.ts <mission> <act> <seed> [seconds]: where a stranger goes in one act, what he follows, and how far the goal is. One line for each new thing he follows, and every 10 s.
const R = '../'; const [mission, act, q, secs] = [process.argv[2], process.argv[3], +process.argv[4], +(process.argv[5] ?? 200)];
await import(R + 'tools/lab/gait.ts');
const { levelFor } = await import(R + 'tools/lab/level.ts'); const { Session } = await import(R + 'src/lab/session.ts'); const { stranger, Senses } = await import(R + 'tools/lab/stranger.ts'); const { led, isComplete, actOf } = await import(R + 'src/lab/adapter.ts'); const { loadScore } = await import(R + 'src/client/stage/missions.ts');
const s: any = new Session({ mission, seed: q, players: [{ id: 0, character: 'raghav', name: '' }], act } as any, (await levelFor(mission))()), g = s.game, senses = new Senses(g, await loadScore(mission)), who = stranger(g, q, senses);
if (process.env.FROM) { g.s.players[0].position = process.env.FROM.split(',').map(Number); g.s.players[0].velocity = [0, 0, 0]; }
s.every = 150; s.do({ do: 'god', on: true }); s.do({ do: 'ammo', on: true });
let { snapshot, events } = s.step([{ seq: 0, moveX: 0, moveY: 0, yaw: g.s.players[0].yaw, pitch: 0, buttons: 0, weaponSlot: 0 }]), list: any[] = [], was = new Map<string, number>(), end = '';
const count = () => new Map<string, number>(who.followed.map((x: string) => { const m = /^(.*?)(?: (\d+)x)?$/.exec(x)!; return [m[1], +(m[2] ?? 1)]; }));
for (let i = 0; i < secs * 30 && !end; i++) {
  senses.hear(events); if (s.tick % 15 === 0) list = senses.look(snapshot);
  const p = snapshot.players[0]; if (p.vehicle !== null) end = 'at the wheel';
  ({ snapshot, events } = s.step([who.play(snapshot, list)]));
  const now = count(), news = [...now].filter(([k, n]) => n > (was.get(k) ?? 0)).map(([k]) => k); was = now;
  if (process.env.UNTIL && events.some((e: any) => e.type === 'mission' && e.phase === process.env.UNTIL)) end = 'found it: ' + process.env.UNTIL;
  if (actOf(snapshot) !== act || isComplete(events)) end = 'found it: ' + actOf(snapshot);
  if (!news.length && i % 300) continue;
  const at = p.position, to = led(g, snapshot).objective?.target, d = to ? Math.hypot(to[0] - at[0], to[2] - at[2]) : -1, dist = (x: any) => Math.hypot(x.at[0] - at[0], x.at[1] - at[1], x.at[2] - at[2]);
  console.log(`${(i / 30).toFixed(0)} s at ${at.map((x: number) => x.toFixed(0))} goal ${to?.map((x: number) => x.toFixed(0))} (${d.toFixed(0)} m)${news.length ? ' -> ' + news.join(', ') : ''}${i % 300 ? '' : ' | lit: ' + [...list].filter((x) => dist(x) < 70).sort((a, b) => dist(a) - dist(b)).slice(0, 9).map((x) => `${x.kind[0]}:${x.name} ${dist(x).toFixed(0)}m ${x.pull.toFixed(1)}`).join(', ')}`);
}
console.log(`== ${mission} ${act} seed ${q}: ${end || 'not found in ' + secs + ' s'}. Followed ${who.followed.slice(0, 6).join(', ')}`); process.stdout.write('', () => process.exit(0));
