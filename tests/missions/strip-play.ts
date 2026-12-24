// One traced game of mission 2 or 3 on the real level, with the lab's players and rules of movement.
// node --experimental-strip-types --no-warnings tests/missions/strip-play.ts 02 control|<player> [seed] [minutes of misbehaviour] [longest, in minutes]
import { levelFor } from '../../tools/lab/level.ts';
import { disobey, seeker, type Name } from '../../tools/lab/players.ts';
import { Session } from '../../src/lab/session.ts';
import { host } from '../../content/missions/06-home-court/host.ts';
const [id = '02', who = 'control', seed = '1', bad = '2', longest = '12'] = process.argv.slice(2), mission = id === '02' ? '02-toll-road' : '03-dine-in';
const level = await levelFor(mission), pair = who === 'pair';
const s = new Session({ mission, seed: Number(seed), players: [{ id: 0, character: 'raghav', name: '' }, ...(pair ? [{ id: 1, character: 'aadin' as const, name: '' }] : [])] }, level());
const g = s.game, at = () => `${Math.floor(s.tick / 1800)}:${String(Math.floor(s.tick / 30) % 60).padStart(2, '0')}`;
let snap: any = s.step(g.s.players.map(() => ({ seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }))).snapshot, act = '', kills = 0, hurt = 0, done = false;
const bot = who === 'control' ? null : disobey(who as Name, g, Number(seed)), seek = seeker(g, Number(seed)), turn = bot ? Number(bad) * 1800 : 0;
const where = () => snap.players.map((p: any) => `${p.position.map((v: number) => Math.round(v))} hp${Math.round(p.health)}${p.vehicle !== null ? ' car' + p.vehicle : ''}`).join(' | ');
for (let god = false; s.tick < Number(longest) * 1800 && !done; ) {
  if (s.tick >= turn && !god) { god = true; if (process.env.MORTAL === undefined) s.do({ do: 'god', on: true }); s.do({ do: 'ammo', on: true }); console.log(at(), '-- now wants to finish'); }
  const out = s.step(snap.players.map((_: any, i: number) => (s.tick < turn ? bot!.play(snap, i) : seek.play(snap, i))));
  snap = out.snapshot;
  if (snap.objective?.id !== act) { act = snap.objective?.id ?? 'END'; console.log(at(), '==', act, where()); }
  for (const e of out.events as any[]) {
    if (e.type === 'line') console.log(at(), `   ${e.speaker}: ${e.id}`);
    if (e.type === 'mission' && !/^encounter|^director|^special/.test(e.phase)) console.log(at(), '   *', e.phase);
    if (e.type === 'mission' && e.phase === 'complete') done = true;
    if (/jam|crash|playerDowned|felled/.test(e.type)) console.log(at(), '   !', e.type);
    if (e.type === 'soldierDeath') kills++;
    if (e.type === 'playerHurt') hurt++;
  }
  if (s.tick % 600 === 0) console.log(at(), ' .', where(), 'awake', g.runtime.remaining(), 'kills', kills, 'hurt', hurt, 'goal', snap.objective?.target?.map((v: number) => Math.round(v)).join(), 'cars', snap.vehicles.map((v: any) => (v.health > 0 ? v.position.filter((_: number, i: number) => i !== 1).map(Math.round) : 'x')).join(' '));
}
void host;
