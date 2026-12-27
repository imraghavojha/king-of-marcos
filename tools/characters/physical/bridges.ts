// The dead a blast leaves behind: whoever comes to rest with his hips in the air, like a bridge on hands and feet.   node --experimental-strip-types tools/characters/physical/bridges.ts [men] [blast, bullet, melee] [how near, 0 to 1] [clip] [seed]
import { DeathMotion } from '../../../src/client/characters/army/impact.ts';
import type { Man } from '../../../src/client/characters/army/march.ts';
import { J } from '../../../src/client/characters/physical/parts.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { many } from './soldiers.ts';

export interface Bridge { id: number; from: number; hips: number; chest: number; head: number; at: number; late: number; frozen: boolean }
/** `n` men one after the other, each thrown from another side while he does `clip`. Height of the joints over the ground, metres, in the last picture his body has him. */
export async function bridges(n = 48, cause = 'blast', near = 0.4, clip = 'attackHigh', seed = 0, /** Seconds a player still stands half a metre behind him, where he is thrown to; none without it. */ player = 0, rate = 60): Promise<Bridge[]> {
  const out = new Map<number, Bridge>(), every = Math.round(rate * 2 / 3), first = Math.round(rate / 2);
  await many(n, 1e9, (n * every) / rate + 8, (f, men: Man[], bodies, _crowd, ctx, time) => {
    const now = Math.floor((f - first) / every), who = men[now], b = (now + seed) * 2.399; if (player) ctx.snapshot!.players = (who && f < first + now * every + player * rate ? [{ id: 0, stance: 'stand', position: [who.position[0] + Math.sin(b) * 0.5, 0, who.position[2] + Math.cos(b) * 0.5], velocity: [0, 0, 0] }] : []) as never;
    for (const [i, m] of men.entries()) {
      m.position[0] = (i % 8) * 6; m.position[2] = Math.floor(i / 8) * 6; m.distance = 5; const at = first + i * every;
      if (f === at) { const a = (i + seed) * 2.399, impulse: Vec3 = [Math.sin(a) * near * 9, near * 8, Math.cos(a) * near * 9], p = m.position, end = { type: 'soldierDeath', impulse, cause, soldier: m.id, look: m.seed + seed, yaw: m.yaw, unit: 'levy', position: [...p] } as never;
        m.dying = new DeathMotion(m, end, ctx, undefined); m.fall = m.dying.clip; if (bodies.die(m, m.dying, end, undefined, ctx, time, f - 1)) out.set(m.id, { id: m.id, from: Math.round(a * 57.3) % 360, hips: 9, chest: 9, head: 9, at: f, late: 0, frozen: false }); m.alive = false; }
      const s = bodies.bodies.find((b) => b.man === m), r = out.get(m.id); if (s && r) { if (process.env.ONE === String(m.id) && (f - r.at) % 12 === 0) { const b = s.body as never as Record<string, any>, q = s.body.out.p, j = (i: number) => [q[i * 3] - m.position[0], q[i * 3 + 1], q[i * 3 + 2] - m.position[2]].map((v) => v.toFixed(2)).join(' '); console.log(((f - r.at) / rate).toFixed(1), 'state', s.body.state, 'life', b.life.toFixed(2), 'landed', b.landed.toFixed(2), 'down', b.down.toFixed(2), 'still', b.still, '| hips', j(J.pelvis), '| head', j(J.head), '| hands', j(J.handL), ',', j(J.handR), '| elbows', j(J.foreL), ',', j(J.foreR), '| knees', j(J.calfL), ',', j(J.calfR), '| feet', j(J.footL), ',', j(J.footR)); } const q = s.body.out.p; r.hips = q[J.pelvis * 3 + 1]; r.chest = q[J.chest * 3 + 1]; r.head = q[J.head * 3 + 1]; r.late = s.late; r.frozen = s.body.frozen; }
    }
  }, clip, rate);
  return [...out.values()];
}
if (process.argv[1]?.endsWith('bridges.ts')) {
  const [n = '48', cause = 'blast', near = '0.4', clip = 'attackHigh', seed = '0', player = '0'] = process.argv.slice(2), rows = await bridges(+n, cause, +near, clip, +seed, +player), bad = rows.filter((r) => r.hips > 0.3 || r.chest > 0.45);
  console.log(`${cause} ${near} ${clip} ${seed}, player ${player} s: ${rows.length} died by a body, ${bad.length} came to rest propped up`); for (const r of bad) console.log(`  man ${r.id} from ${r.from}: hips ${r.hips.toFixed(2)} chest ${r.chest.toFixed(2)} head ${r.head.toFixed(2)} after ${r.late.toFixed(1)} s, ${r.frozen ? 'frozen' : 'not frozen'}`);
}
