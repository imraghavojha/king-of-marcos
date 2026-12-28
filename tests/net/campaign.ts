// One campaign from the first mission to the last, in one room, without a jump, played by people who do what people do: they wander, stand
// still, lag behind, lose their line, leave, come late, die during a scene and all at once. The room, the packets, the transport and the
// prediction are the real ones (friends.ts); only the clock is made here, so it goes as fast as this machine can.
//
//   node --experimental-strip-types --no-warnings tests/net/campaign.ts [from] [to] --crew 4 --seed 1 --ping 80 --calm --given '{"sky":"closed"}' --save state.json --out rows.jsonl
//
// Whoever gets no further for two minutes is put at the goal, and a minute and a half later the next act begins. Both are written down as BLOCKED.
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { type Campaign, record } from '../../content/missions/campaign.ts';
import { CAMPAIGN } from '../../content/missions/index.ts';
import { actOf, bigStep, led, place } from '../../src/lab/adapter.ts';
import type { SimEvent, Vec3 } from '../../src/shared/types.ts';
import { hurt } from '../../src/sim/combat.ts';
import { Evening, LINES, type Friend } from './friends.ts';
import { settled } from './life.ts';

const args = process.argv.slice(2), option = (name: string, or: string) => { const i = args.indexOf('--' + name); return i < 0 ? or : args[i + 1]; };
const number = (v: string | undefined, or: number) => (v && /^\d+$/.test(v) ? +v : or);
const from = number(args[0], 1), to = number(args[1], from === 1 && !args[0] ? CAMPAIGN.length : from), crew = +option('crew', '4'), seed = +option('seed', '1'), calm = args.includes('--calm');
const file = option('save', ''), out = option('out', ''), limit = +option('minutes', '35'), /** Only the changes from one mission to the next: each is over after so many seconds. */ skim = +option('skim', '0');
let campaign: Campaign = file && existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : JSON.parse(option('given', '{}'));
const e = new Evening(LINES[+option('ping', '80')], seed);
// Thirty pictures a second, as on a slow machine: half the work, the same steps.
if (!args.includes('--smooth')) e.pace = () => ({ next: 1000 / 30, busy: 0 });
let dice = seed * 48271 + 11;
const rnd = () => (dice = (dice * 16807) % 2147483647) / 2147483647, secs = (ms: number) => Math.round(ms / 100) / 10;

type Inner = { socket: { close(): void } | null; open(): void; token: string; leads: boolean; startMission(id: string): void; end(): void };
const inner = (f: Friend) => f.net as unknown as Inner;
const body = (f: Friend) => e.game.s.players.find((p) => p.id === f.net.playerId);
const here = () => e.friends.filter((f) => !gone.has(f) && f.net?.status === 'connected' && !f.busy);
const gone = new Set<Friend>(), /** Their line is cut just now. */ cut = new Set<Friend>();
const kill = (f: Friend) => { const p = body(f); if (p && p.health > 0) hurt(e.game, p, 1e4, [p.position[0] + 1, p.position[1] + 1, p.position[2]]); };
/** The line of this friend is dead until the returned function is called. */
function dead(f: Friend) { const net = inner(f), open = net.open; cut.add(f); net.open = () => {}; net.socket?.close(); return () => { cut.delete(f); net.open = open; net.open.call(f.net); }; }

await e.arrive(CAMPAIGN[from - 1]);
if (Object.keys(campaign).length) { (e.room as unknown as { campaign: Campaign }).campaign = campaign; void e.room['restart'](); await e.run(2); }
for (let i = 1; i < crew; i++) await e.arrive();
for (const f of e.friends) f.wins = true;

for (let k = from - 1; k < to; k++) {
  const mission = CAMPAIGN[k], began = e.time.now, real = e.time['real'].now.call(performance), notes: string[] = [], wrong: string[] = [], blocked: string[] = [], acts: string[] = [];
  const bad = (w: string) => { if (!wrong.includes(w) && wrong.length < 25) wrong.push(w); };
  // ---- Does it begin for everybody? ----
  await e.run(45, () => e.room.mission === mission && !e.room['starting'] && e.friends.every((f) => gone.has(f) || (!f.busy && f.net.mission === mission && f.snapshot?.objective)));
  for (const f of e.friends) if (!gone.has(f) && (f.net.mission !== mission || !f.snapshot?.objective)) bad(`friend ${f.n} never arrived: ${f.net.status} in ${f.net.mission}, statuses ${f.statuses.slice(-3).join(' ')}`);
  await e.run(3); await settled(e, bad, 'at the start');
  const game = e.game;
  let finished = false, act = '', actFrom = e.time.now, least = Infinity, nearer = e.time.now, pushed = false, restores = 0, downs = 0, choices: { signal: string; time: number }[] = [], bigSeen = '', trace: string[] = [], traced = 200;
  e.after = (_t, events: readonly SimEvent[]) => {
    for (const x of events) {
      if (x.type === 'playerDowned') downs++;
      if (x.type !== 'mission') continue;
      if (x.phase === 'restore') { restores++; choices = choices.filter((c) => c.time <= game.s.time); nearer = e.time.now; }
      choices.push({ signal: x.phase, time: game.s.time });
      if (x.phase === 'complete') finished = true;
      if (!/^(director|habits|answer\/.*\/over|encounter|goal\/.*\/gone)/.test(x.phase)) nearer = Math.max(nearer, e.time.now - (pushed ? 60_000 : 0));
    }
  };
  // ---- What people do ----
  type Trouble = { name: string; when: () => boolean; do: () => Promise<void> | void };
  const age = () => (e.time.now - began) / 1000, inAct = () => (e.time.now - actFrom) / 1000, last = () => here().at(-1)!, wait = (s: number, then: () => void) => e.time.at(e.time.now + s * 1000, then);
  const odd = (f: Friend, s: number, hand: Friend['hand']) => { f.hand = hand; wait(s, () => { if (f.hand === hand) f.hand = null; }); };
  const check = (name: string, after: number, f?: Friend) => wait(after, () => { jobs.push(async () => { if (finished || e.game !== game) return; await settled(e, bad, name); if (f && !gone.has(f) && !cut.has(f) && (!body(f) || f.net.status !== 'connected')) bad(`${name}: friend ${f.n} is ${f.net.status}, ${body(f) ? 'has a body' : 'has no body'}`); }); });
  const jobs: (() => Promise<void>)[] = [];
  const list: Trouble[] = calm || (skim && skim < 60) ? [] : [
    { name: 'wanders', when: () => age() > 25 + (k % 3) * 9, do: () => { let yaw = rnd() * 6; odd(last(), 30, (n) => ({ moveY: n % 160 < 130 ? 1 : 0, yaw: (yaw += n % 60 === 0 ? rnd() * 3 - 1.5 : 0), buttons: n % 45 === 0 ? 2 : 0 })); } },
    { name: 'stands still', when: () => age() > 70, do: () => { const f = here()[1] ?? here()[0]; f.idle = true; wait(45, () => { f.idle = false; }); } },
    { name: 'dies in a scene', when: () => age() > 40 && (e.game.s.openingHold || inAct() < 1.5) && !!e.game.s.objective, do: () => { const f = here()[1] ?? here()[0]; kill(f); notes.push(`(he is ${body(f)?.stance}, ${Math.round(body(f)?.health ?? -1)})`); check('after a death in a scene', 35, f); } },
    { name: 'line gone 40 s in the big moment', when: () => crew > 1 && ((e.game.s.acts.big?.step ?? -1) >= 0 || age() > 420), do: () => { const f = last(), back = dead(f); wait(40, back); check('after 40 s without a line', 55, f); } },
    { name: 'leader reloads the page', when: () => crew > 1 && age() > 150, do: async () => { const f = here()[0], { token } = inner(f), id = f.net.playerId; f.frozen = Infinity; inner(f).end(); await e.run(6); await f.sit(undefined, token); f.frozen = 0; if (f.net.playerId !== id) bad('the leader comes back as somebody else'); { const t = e.time.now, state = () => game.s.players.map((p) => `${p.id} ${p.stance}${p.vehicle !== null ? ' in a car' : ''}${p.stunt ? ' ' + p.stunt.kind : ''}${p.swimming ? ' swims' : ''} ${Math.round(p.health)}`).join(', '), first = state(); await e.run(60, () => !!body(f)); if (e.time.now - t > 3000 || !body(f)) bad(`after a reload the leader is ${body(f) ? 'without a body for' : 'still without a body after'} ${secs(e.time.now - t)} s, the others: ${first}, act ${act}`); } check('after a reload', 8, f); } },
    { name: 'everybody dies', when: () => age() > 200 && inAct() > 20, do: () => { const n = restores; here().forEach(kill); wait(30, () => { if (restores === n && !finished && !here().some((f) => (body(f)?.health ?? 0) > 0)) bad('everybody lies there 30 s after all died, nothing begins again'); }); check('after everybody died', 30); } },
    { name: 'one leaves, another comes', when: () => crew > 2 && age() > 270, do: async () => { const f = here().at(-2)!; gone.add(f); f.leave(); await e.run(14); const g = await e.arrive(undefined, 8); g.loading = 0; g.wins = true; check('after somebody new came', 8, g); } },
  ];
  // ---- Play ----
  let turn = 0;
  while (!finished && age() < limit * 60) {
    await e.run(0.5);
    if (e.game !== game) { bad('another game began by itself'); break; }
    if (out && turn % 40 === 0) writeFileSync(out + '.now', `${mission} ${Math.round(age())} s, act ${act}, downs ${downs}, restores ${restores}, blocked ${blocked.length}, wrong ${wrong.length}: ${[...blocked, ...wrong].slice(-3).join(' | ').slice(0, 600)}\n`);
    if (args.includes('--memory') && turn % 40 === 0) { (globalThis as { gc?(): void }).gc?.(); const m = process.memoryUsage(), mb = (n: number) => Math.round(n / 1048576); console.log(`  ${Math.round(age())} s: ${mb(m.rss)} MB, heap ${mb(m.heapUsed)} of ${mb(m.heapTotal)}, buffers ${mb(m.arrayBuffers)}, enemies ${game.s.army.view.count}`); }
    const s = game.s, now = actOf({ objective: s.objective } as never), big = bigStep(game);
    if (now !== act) { if (act) { acts.push(`${act} ${Math.round(inAct())}`); trace.forEach((x) => { if (inAct() > 300) blocked.push(`trace ${x}`); }); trace = []; traced = 200; if (inAct() > 300) blocked.push(`LONG: act ${act} took ${Math.round(inAct())} s`); } act = now; actFrom = nearer = e.time.now; least = Infinity; pushed = false; }
    if (big && big !== bigSeen) { bigSeen = big; nearer = e.time.now; }
    while (jobs.length) await jobs.shift()!();
    if (++turn % 6 === 0) { const i = list.findIndex((x) => x.when()); if (i >= 0 && here().length) { const [x] = list.splice(i, 1); notes.push(`${Math.round(age())} ${x.name}`); await x.do(); } }
    if (skim && age() > skim && !s.next) s.next = 'complete';
    // Do they get on?
    const goal = led(game, { ...s, objective: s.objective } as never).objective?.target, up = s.players.filter((p) => p.health > 0 && p.stance !== 'dead');
    if (goal && up.length) { const d = Math.min(...up.map((p) => Math.hypot(...p.position.map((c, j) => c - goal[j])))); if (d < least - 3) { least = d; nearer = e.time.now; } }
    if (s.players.some((p) => p.use === 'work')) nearer = Math.max(nearer, e.time.now - 30_000);
    const idle = (e.time.now - nearer) / 1000, where = () => `${act}/${big || '-'} at ${s.players.map((p) => `${p.position.map(Math.round).join(',')}${p.vehicle !== null ? 'v' : ''}${p.stunt ? ':' + p.stunt.kind : ''}${p.health <= 0 ? ':down' : ''}`).join(' ')} goal ${goal?.map(Math.round).join(',') ?? 'none'} enemies ${s.army.view.count}`;
    if (inAct() > traced) { traced += 45; if (trace.length < 14) trace.push(`${Math.round(inAct())}s ${where()} | ${s.players.map((p) => `${p.id}${p.use ? ' ' + p.use : ''}${p.dragging !== undefined ? ' holds ' + p.dragging : ''}${p.carrying ? ' carries ' + p.carrying : ''}`).join(', ')} | ${here().map((f) => `${f.net.playerId}${f.idle ? ' idle' : ''}${f.hand ? ' odd' : ''}${f.net.status !== 'connected' ? ' ' + f.net.status : ''}`).join(',')} | heavy ${game.mission.props?.flatMap((d, i) => (d.heavy && s.props[i].active ? [`${d.id} ${s.props[i].position.map((v) => v.toFixed(1))}`] : [])).join(' ') ?? ''}`); }
    if (!pushed && idle > 130) { blocked.push(`${Math.round(age())}s ${where()}`); if (goal) s.players.forEach((p, i) => { if (p.vehicle === null) place(game, i, [goal[0] + (i % 2) * 1.2, goal[1], goal[2] + (i >> 1) * 1.2] as Vec3); }); pushed = true; }
    else if (pushed && idle > 220) { blocked.push(`${Math.round(age())}s FORCED ${where()}`); const next = s.step + 1; if (game.mission.acts?.length) s.next = game.mission.acts[next]?.id ?? 'complete'; else if (next < game.mission.objectives.length) game.runtime.begin(next); nearer = e.time.now; pushed = false; }
  }
  acts.push(`${act || 'end'} ${Math.round(inAct())}`);
  const minutes = secs(e.time.now - began) / 60;
  if (!finished) blocked.push(`not finished after ${minutes.toFixed(1)} min in ${act}`);
  // ---- What is remembered, and does everybody go on? ----
  campaign = choices.reduce((c, x) => record(c, x.signal), campaign);
  e.after = null;
  await e.run(12, () => here().every((f) => f.completed > began));
  if (finished) for (const f of here()) if (f.completed < began) bad(`friend ${f.n} never heard that the mission is over`);
  const kept = (e.room as unknown as { campaign?: Campaign }).campaign;
  if (JSON.stringify(sorted(kept ?? {})) !== JSON.stringify(sorted(campaign))) bad(`the room remembers ${JSON.stringify(kept ?? null)}, the mission told ${JSON.stringify(campaign)}`);
  if (file) writeFileSync(file, JSON.stringify(campaign));
  const pulls = e.friends.flatMap((f) => f.pulls.filter((p) => p.t > began && p.metres > 1.5)), took = (e.time['real'].now.call(performance) - real) / 1000;
  const row = { mission, crew, seed, ping: +option('ping', '80'), minutes: +minutes.toFixed(1), real: Math.round(took), finished, downs, restores, blocked, wrong, notes, acts: acts.join(', '), pulls: pulls.length, campaign };
  if (out) appendFileSync(out, JSON.stringify(row) + '\n');
  console.log(`${mission} crew ${crew} seed ${seed}: ${finished ? 'ends' : 'NOT ENDED'} ${row.minutes} min (${row.real} s here), downs ${downs}, restores ${restores}, big pulls ${pulls.length}${pulls.length ? ` (${Object.entries(pulls.reduce((n: Record<string, number>, p) => ((n[p.why] = (n[p.why] ?? 0) + 1), n), {})).map(([a, b]) => `${a} ${b}`).join(', ')})` : ''}${blocked.map((b) => `\n  BLOCKED ${b.slice(0, 330)}`).join('')}${wrong.map((w) => `\n  WRONG ${w.slice(0, 260)}`).join('')}\n  did: ${notes.join(', ')}\n  acts: ${acts.join(', ')}`);
  if (k + 1 >= to) break;
  // The end screen: whoever leads presses the key. That is also when people leave, lose their line, and the one whose machine it is starts it again.
  await e.run(4);
  const next = CAMPAIGN[k + 1], leader = () => here().find((f) => f.net.leads && !cut.has(f)), what = calm ? 0 : 1 + (k % 4);
  if (what === 1 && crew > 1) { const f = last(), back = dead(f); e.time.at(e.time.now + 20_000, back); console.log('  then: one loses his line as the next begins');
    // He may be the very one with the key. Then it goes to the next one, as soon as the room has missed him.
    if (!leader()) { const t = e.time.now; await e.run(15, () => !!leader()); console.log(`  he had the key, the next one has it after ${secs(e.time.now - t)} s`); }
    leader()?.net.startMission(next); }
  else if (what === 2 && crew > 2) { const f = leader()!; gone.add(f); f.leave(); console.log('  then: whoever leads goes home at the end screen'); await e.run(8); leader()?.net.startMission(next); const g = await e.arrive(undefined, 5); g.loading = 0; g.wins = true; }
  else if (what === 3) {
    console.log('  then: the server starts again, a new room with the save of whoever led');
    const f = leader()!, all = [f, ...here().filter((g) => g !== f)];
    e.room.close('room-closed'); await e.run(3);
    for (const g of all) if (g.net.status !== 'closed') console.log(`  WRONG friend ${g.n} was not told that the room is closed: ${g.net.status}`);
    for (const g of all) { g.frozen = Infinity; g.loading = 0; g.snapshot = g.previous = null; await g.sit(g === f ? next : undefined, undefined, g === f ? campaign : undefined); g.frozen = 0; }
  } else leader()?.net.startMission(next);
  if (e.room.mission !== next) { await e.run(10, () => e.room.mission === next); if (e.room.mission !== next) { console.log('  BLOCKED nobody leads, nobody can go on'); break; } }
}
e.end();
process.exit(0);
function sorted(v: unknown): unknown { return v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)).map(([a, b]) => [a, sorted(b)])) : v; }
