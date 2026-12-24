// Beside m11-downs.ts, loaded before it (node --import <this file> … m11-downs.ts …): every restart of mission 11 and what became of it,
// and where Mrs. Ybarra stands on the road without moving. Only listens. One line of JSON on stderr when the game is over.
import { pathToFileURL } from 'node:url';

const ROOT = process.env.ROOT ?? new URL('../../', import.meta.url).pathname, from = (path: string) => import(pathToFileURL(`${ROOT.replace(/\/$/, '')}/${path}`).href);
const { Session } = await from('src/lab/session.ts');
type At = number[];
const flat = (a: At, b: At) => Math.hypot(a[0] - b[0], a[2] - b[2]), r1 = (n: number) => +n.toFixed(1), step = Session.prototype.step;
const restarts: any[] = [], stands: any[] = [], theft: any[] = [];
let still: any = null, road = 0, stolen = false;
/** Seconds of the whole game, also over a restart: the time of the engine goes back with it. */
let n = 0;
Session.prototype.step = function (this: any, ...a: any[]) {
  const g = this.game, before = g.s.acts ? g.mission.acts?.[g.s.step]?.id : '', out = step.apply(this, a), s = g.s, t = r1(++n / 30), act = g.mission.acts?.[s.step]?.id ?? 'end';
  if (out.events.some((e: any) => e.type === 'mission' && e.phase === 'restore')) {
    restarts.push({ t, act, players: s.players.map((p: any) => ({ at: p.position.map(r1), health: p.health, car: p.vehicle === null ? null : s.vehicles[p.vehicle].kind })), cars: [], down: null });
    still = null;
  }
  const last = restarts.at(-1);
  if (last) {
    for (const p of s.players) if (p.vehicle !== null && last.cars.at(-1)?.id !== p.vehicle && last.cars.length < 8) last.cars.push({ after: r1(t - last.t), id: p.vehicle, kind: s.vehicles[p.vehicle].kind, player: p.id });
    for (const e of out.events) if (e.type === 'playerDowned' && !last.down) { const p = s.players.find((q: any) => q.id === e.player); last.down = { after: r1(t - last.t), act, player: e.player, at: p.position.map(r1) }; }
  }
  if (!stolen && s.counters.stolen !== undefined) { stolen = true; theft.push(t); }
  // On the road by herself: state 3 of guest.ts.
  const her = s.counters.her === 3 ? s.people.find((h: any) => h.id === 'ybarra') : undefined;
  const close = () => { if (still && t - still.from >= 5) stands.push({ ...still, seconds: r1(t - still.from), at: still.at.map(r1), blocked: r1(still.blocked / 30), follows: r1(still.follows / 30), apart: r1(still.apart / 30) }); still = null; };
  if (!her) close();
  else {
    road++;
    if (still && flat(still.at, her.position) > 1.5) close();
    still ??= { from: t, act, at: [...her.position], blocked: 0, follows: 0, apart: 0, wreck: 99, kind: '' };
    const near = Math.min(...s.players.filter((p: any) => p.health > 0).map((p: any) => flat(p.position, her.position)));
    if (g.world.blocked(her.position[0], her.position[1] + 0.1, her.position[2], 0.35, 1.6)) still.blocked++;
    if (her.mode === 'follow') { still.follows++; if (near > 7) still.apart++; }
    for (const c of s.vehicles) if (!(c.health > 0) && c.kind !== 'horse') { const d = flat(c.position, her.position); if (d < still.wreck) [still.wreck, still.kind] = [r1(d), c.kind]; }
  }
  return out;
};
process.on('exit', () => { const t = r1(n / 30); if (still && t - still.from >= 5) stands.push({ ...still, seconds: r1(t - still.from), at: still.at.map(r1), blocked: r1(still.blocked / 30), follows: r1(still.follows / 30), apart: r1(still.apart / 30) }); console.error(JSON.stringify({ theft, onTheRoad: r1(road / 30), restarts, stands })); });
