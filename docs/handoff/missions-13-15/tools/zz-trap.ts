// node tools/zz-trap.ts <mission> <act> x,y,z: can somebody who stands there get away? Eight directions, walking, jumping, crouching. And what is around him.
const R = '../'; const [mission, act] = [process.argv[2], process.argv[3]], at = process.argv[4].trim().split(',').map(Number);
await import(R + 'tools/lab/gait.ts');
const { levelFor } = await import(R + 'tools/lab/level.ts'); const { Session } = await import(R + 'src/lab/session.ts'); const { Button: B } = await import(R + 'src/shared/types.ts');
const s: any = new Session({ mission, seed: 1, players: [{ id: 0, character: 'raghav', name: '' }], act } as any, (await levelFor(mission))()), g = s.game, w = g.world; s.do({ do: 'god', on: true });
const step = (yaw: number, go: number, buttons = 0) => s.step([{ seq: s.tick, moveX: 0, moveY: go, yaw, pitch: 0, buttons, weaponSlot: 0 }]);
step(0, 0); const p = g.s.players[0]; const put = () => { p.position = [...at]; p.velocity = [0, 0, 0]; p.stance = 'crouch'; };
for (const [name, b] of [['walks', 0], ['jumps', B.jump], ['crouches', B.crouch]] as const) {
  const out: string[] = [];
  for (let k = 0; k < 8; k++) { put(); for (let i = 0; i < 60; i++) step((k * Math.PI) / 4, 1, b === B.jump ? (i % 15 < 3 ? b : 0) : b); out.push(`${Math.hypot(p.position[0] - at[0], p.position[2] - at[2]).toFixed(1)}(${p.position[1].toFixed(1)})`); }
  console.log(name.padEnd(9), out.join(' '));
}
const near: any[] = [];
for (const j of w.around(at[0], at[2], 1.2)) { const { panel, owner } = w.boxes[j]; if (owner !== j || w.hp[j] <= 0) continue; const c = panel.center, h = panel.half; if (c[1] - h[1] - 0.6 > at[1] + 1.9 || c[1] + h[1] + 0.6 < at[1] - 0.8) continue; near.push(`${panel.kind}/${panel.build} centre ${c.map((x: number) => x.toFixed(2))} half ${h.map((x: number) => x.toFixed(2))} yaw ${panel.yaw.toFixed(2)} pitch ${(panel.pitch ?? 0).toFixed(2)} house ${w.boxes[j].b}`); }
console.log(near.join('\n')); process.stdout.write('', () => process.exit(0));
