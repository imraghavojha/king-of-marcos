// Who stands in the next man? Goes through every act of a mission, lets it stand for a few seconds, and lists the groups in which men on their feet, standing still, are nearer to each other than a shield is wide.
// node --experimental-strip-types --no-warnings tools/characters/ranks.ts 07-high-water [09-top-down ...] [--part 0/3] [--json file]
// A list for places that are written down: ranks, files, rows. Who walks by himself, sits, rides, hangs or lies is not asked, nor what only comes up in the middle of an act.
import { writeFileSync } from 'node:fs';
import { Session } from '../../src/lab/session.ts';
import { ANIMS, CHARACTERS } from '../../src/shared/constants.ts';
import { ROOM } from '../../src/sim/army.ts';
import { levelFor } from '../lab/level.ts';

/** Nearer than this their chests are in each other. */ export const CHEST = 0.5;
/** At these seconds of an act. */ const LOOKS = [1, 8];
/** 0 on his own, 3 on guard, 8 a file that a scene leads: those are asked while they walk, too. */ const LED = 8, STANDS = new Set([0, 3, LED]), FILES = new Set(['walk', 'idle', 'brace', 'shieldWall']), LIES = new Set(['death', 'knockdown', 'getUp', 'climb']);
export interface Group { mission: string; act: string; at: number; group: string; men: number; close: number; chests: number; least: number; median: number; place: [number, number, number]; who: number[] }

export async function ranks(mission: string, level?: Awaited<ReturnType<typeof levelFor>>, which: (id: string, k: number) => boolean = () => true): Promise<Group[]> {
  level ??= await levelFor(mission); const first = level(), acts = (first.mission.acts?.length ? first.mission.acts : first.mission.objectives ?? []).map((a) => a.id).filter(which), out = new Map<string, Group>();
  for (const act of acts) {
    const s = new Session({ mission, seed: 1, players: [{ id: 0, character: CHARACTERS[0], name: '' }], difficulty: 'regular', act } as never, level()), a = s.game.s.army, v = a.view, idle = [{ seq: 0, moveX: 0, moveY: 0, yaw: 0, pitch: 0, buttons: 0, weaponSlot: 0 }]; let t = 0;
    for (const at of LOOKS) {
      const from = [new Float64Array(v.x.length), new Float64Array(v.x.length)]; for (; t < at * 30; t++) { if (t === at * 30 - 15) { from[0].set(v.x); from[1].set(v.z); } s.step(idle as never); }
      const men: number[] = []; for (let i = 0; i < v.count; i++) if (a.hp[i] > 0 && !v.engine?.[i] && !(v.flags[i] & 8) && v.unit[i] !== 10 && STANDS.has(v.pose?.[i] ?? 0) && (v.pose?.[i] === LED ? FILES.has(ANIMS[v.anim[i]]) : !LIES.has(ANIMS[v.anim[i]]) && Math.hypot(v.x[i] - from[0][i], v.z[i] - from[1][i]) < 0.1)) men.push(i);
      const by = new Map<string, { i: number; d: number }[]>(); for (const i of men) { let d = 9; for (const j of men) if (j !== i && Math.abs(v.y[i] - v.y[j]) < 0.8) d = Math.min(d, Math.hypot(v.x[i] - v.x[j], v.z[i] - v.z[j])); const g = a.groups[a.group[i]] || '-', list = by.get(g) ?? []; list.push({ i, d }); by.set(g, list); }
      for (const [group, list] of by) { const near = list.filter((m) => m.d < ROOM - 0.03).sort((p, q) => p.d - q.d); if (near.length < 2) continue; const w = near[0].i, key = `${group}|${Math.round(near[0].d * 20)}`, had = out.get(key); if (had && had.close >= near.length) continue;
        out.set(key, { mission, act, at, group, men: list.length, close: near.length, chests: near.filter((m) => m.d < CHEST).length, least: +near[0].d.toFixed(2), median: +near[near.length >> 1].d.toFixed(2), place: [v.x[w], v.y[w], v.z[w]].map((n) => +n.toFixed(1)) as Group['place'], who: near.slice(0, 4).map((m) => v.id[m.i]) }); }
    }
  }
  // One line for each group: the time at which most of them are too close.
  const best = new Map<string, Group>(); for (const g of out.values()) { const b = best.get(g.group); if (!b || g.close > b.close || (g.close === b.close && g.least < b.least)) best.set(g.group, g); } return [...best.values()].sort((a, b) => b.close - a.close);
}

if (process.argv[1]?.endsWith('characters/ranks.ts')) {
  const all: Group[] = [], args = process.argv.slice(2), file = args.indexOf('--json'), cut = args.indexOf('--part'), [part, parts] = cut < 0 ? [0, 1] : args[cut + 1].split('/').map(Number); for (const m of args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))) { const began = Date.now(), found = await ranks(m, undefined, (_, k) => k % parts === part); all.push(...found); for (const g of found) console.log(`${g.mission.slice(0, 2)} | ${g.act} ${g.at} s | ${g.group} | ${g.men} men, ${g.close} nearer than ${ROOM}, ${g.chests} nearer than ${CHEST} | least ${g.least}, median ${g.median} | ${g.place.join(', ')} | ${g.who.join(' ')}`); console.log(`${m}: ${found.length} groups, ${((Date.now() - began) / 1000).toFixed(0)} s`); }
  if (file >= 0) writeFileSync(args[file + 1], JSON.stringify(all, null, 1)); process.exit(0);
}
