// node --experimental-strip-types --no-warnings tests/missions/toll-road-odd-batteries.ts <how> <players> <seed>: the whole act `batteries` by somebody who does not do as he is told
const R = new URL('../..', import.meta.url).pathname, [how, crew, seed] = [process.argv[2], Number(process.argv[3]), Number(process.argv[4])];
const { Game } = await import(R + '/src/sim/index.ts'), { levelFor } = await import(R + '/tools/lab/level.ts'), { Button } = await import(R + '/src/shared/types.ts');
const level = await levelFor('02-toll-road'), who = ['raghav', 'aadin', 'mohit', 'dhruv'].slice(0, crew).map((character, id) => ({ id, character, name: '' }));
const g = new Game({ seed, mission: '02-toll-road', players: who } as any, level());
g.runtime.act({ goto: 'batteries' });
for (const v of g.s.vehicles) v.occupants = [];
g.s.players.forEach((p: any, i: number) => { p.vehicle = null; p.stance = 'stand'; const x = 2396 + i * 1.2, z = -354; p.position = [x, g.world.groundHeight(x, z, -26), z]; });
const out: string[] = []; let lost = 0, downs = 0, near = 0, n = 0, wind = 0, done = 0;
const T = () => (g.s.time / 30).toFixed(0);
for (let t = 0; t < 30 * 200; t++) {
  const c = g.s.counters, cart = g.s.props.find((q: any) => q.id === 'cart/pull'), mark = g.s.objective?.target ?? [2409, 0, -382];
  for (const p of g.s.players) {
    let moveX = 0, moveY = 0, yaw = p.yaw, pitch = 0, buttons = 0;
    const to = (q: any, near = 1) => { const dx = q[0] - p.position[0], dz = q[2] - p.position[2]; yaw = Math.atan2(-dx, -dz); moveY = Math.hypot(dx, dz) > near ? 1 : 0; return Math.hypot(dx, dz); };
    const shoots = () => { const a = g.s.army, w = a.view; let b = -1, bd = 40; for (let i = 0; i < w.count; i++) if (a.hp[i] > 0 && !a.panic[i]) { const d = Math.hypot(w.x[i] - p.position[0], w.z[i] - p.position[2]); if (d < bd) { bd = d; b = i; } } if (b < 0) return false; to([w.x[b], 0, w.z[b]], 99); pitch = Math.atan2(w.y[b] + 1.1 - p.position[1] - 1.6, bd); buttons = t % 6 < 3 ? Button.fire : 0; if (t % 150 < 3) buttons = Button.reload; return true; };
    if (how === 'still') {}
    else if (how === 'past') to([2500, 0, -400], 2);
    else if (how === 'back') { if (p.id === 0 && t > 60) to([2380, 0, -359], 3); }
    else if (how === 'shoots') { if (!shoots()) { if (to(mark, 1.4) < 2) buttons = Button.use; } }
    else if (cart?.active && p.id === 0 && how !== 'chaser') { const d = Math.hypot(cart.position[0] - p.position[0], cart.position[2] - p.position[2]); if (p.dragging) { to([2409, 0, -385]); buttons = Button.use; } else { to(cart.position, 1.4); buttons = d < 2.1 && t % 40 < 35 ? Button.use : 0; } }
    else if (to(mark, 1.4) < 2) buttons = Button.use;
    g.input(p.id, { seq: t + 1, moveX, moveY, yaw, pitch, weaponSlot: 0, buttons });
  }
  const r = g.tick();
  for (const e of r.events as any[]) {
    if (e.type === 'playerHurt') lost += e.amount; if (e.type === 'playerDowned') { downs++; out.push(T() + ' DOWN'); }
    if (e.type === 'mission' && /^(tug|battery|cart|restore)\/?/.test(e.phase)) out.push(T() + ' ' + e.phase);
  }
  if (g.s.objective?.id !== 'batteries') { done = g.s.time; break; }
  const p = g.s.players[0], a = g.s.army, w = a.view; n++; let nn = false, ww = false; for (let i = 0; i < w.count; i++) if (a.hp[i] > 0 && Math.hypot(w.x[i] - p.position[0], w.z[i] - p.position[2]) < 25) { nn = true; if (a.wind[i] && a.target[i] === p.id) ww = true; } if (nn) near++; if (ww) wind++;
}
console.log(how.padEnd(7), crew, seed, done ? `done ${(done / 30).toFixed(0)} s` : 'NOT DONE', g.s.objective?.id, `near ${(near / n * 100).toFixed(0)}% wind ${(wind / n * 100).toFixed(0)}% lost ${(lost / crew).toFixed(0)} downs ${downs} |`, out.join('  '));
