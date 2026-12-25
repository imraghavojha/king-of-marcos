// replay.ts <recording.json> <step>: plays a recording of the lab again and says what he looks at in this step
import { readFileSync } from 'node:fs';
import { Session, Player } from '../../src/lab/session.ts';
import { levelFor } from '../lab/level.ts';
import { ANIMS } from '../../src/shared/constants.ts';
const [file, step] = process.argv.slice(2), rec = JSON.parse(readFileSync(file, 'utf8')), p = new Player(rec, (await levelFor('16-first-day'))() as never), g = p.session.game, s = g.s, a = s.army, v = a.view;
const names = (g.mission as any).acts.find((x: any) => x.id === 'breach').big.steps.map((x: any) => x.id); let t = 0;
while (!p.done) { p.next(); if (s.objective?.id !== 'breach' || names[(s.acts as any).big?.step] !== step) continue; if (t++ % 12) continue;
  const m = s.players[0], to = Math.atan2(m.position[0] + 309, m.position[2] - 27.5), off = Math.atan2(Math.sin(m.yaw - to), Math.cos(m.yaw - to)) * 57.3;
  const near = []; for (let i = 0; i < v.count; i++) if (a.hp[i] > 0) near.push([Math.hypot(v.x[i] - m.position[0], v.z[i] - m.position[2]), i]);
  near.sort((x, y) => x[0] - y[0]);
  console.log((t / 30).toFixed(1), 'me', m.position.map((n) => n.toFixed(1)).join(), 'off tower', off.toFixed(0), m.aiming ? 'AIMS' : '', near.slice(0, 5).map(([d, i]) => `${a.groups[a.group[i]] ?? '-'} ${d.toFixed(0)}m ${ANIMS[v.anim[i]]} pose${v.pose[i]}`).join(' | ')); }
