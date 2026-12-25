// node --experimental-strip-types --no-warnings tests/missions/toll-road-odd-strip.ts <how> <players> <seed>: the whole act `strip` by somebody who does not do as he is told
const R = new URL('../..', import.meta.url).pathname, [how, crew, seed] = [process.argv[2], Number(process.argv[3]), Number(process.argv[4])];
const { Game } = await import(R + '/src/sim/index.ts'), { levelFor } = await import(R + '/tools/lab/level.ts'), { Button } = await import(R + '/src/shared/types.ts');
const level = await levelFor('02-toll-road'), who = ['raghav', 'aadin', 'mohit', 'dhruv'].slice(0, crew).map((character, id) => ({ id, character, name: '' }));
const g = new Game({ seed, mission: '02-toll-road', players: who } as any, level());
const v = g.runtime.vehicle('truck')!, x0 = 2500, z0 = -367;
g.runtime.act({ goto: 'strip' });
v.position = [x0, g.world.groundHeight(x0, z0, -26), z0]; v.yaw = Math.PI / 2; v.speed = 10; v.health = 500; v.occupants = g.s.players.map((p: any) => p.id);
g.s.players.forEach((p: any) => { p.vehicle = v.id; p.stance = 'driving'; });
const out: string[] = []; let lost = 0, downs = 0, near = 0, n = 0, wind = 0, minhp = 100;
const T = () => (g.s.time / 30).toFixed(1);
for (let t = 0; t < 30 * 75; t++) {
  const c = g.s.counters, open = c['trap/over'] !== undefined, shut = c['trap/shut'] !== undefined, rolled = c['trap/at'] !== undefined;
  for (const p of g.s.players) {
    let moveX = 0, moveY = 0, yaw = p.yaw, pitch = 0, buttons = 0; const inCar = p.vehicle !== null;
    if (inCar) {
      yaw = v.yaw;
      if (how === 'past') moveY = v.position[0] > 2400 ? 1 : 0;
      if (how === 'still') moveY = !rolled ? 1 : 0;
      if (how === 'back') moveY = !rolled ? 1 : -1;
      if (how === 'backs') moveY = !rolled ? 1 : shut ? -1 : 0;
      if (how === 'pushes') moveY = !rolled || v.position[0] > 2396 ? 1 : 0;
      if (how === 'shoots') { moveY = !rolled ? 1 : 0; if (rolled && Math.abs(v.speed) < 3) buttons = t % 20 < 2 ? Button.use : 0; }
      if (how === 'leaves') { moveY = !rolled ? 1 : 0; if (rolled && Math.abs(v.speed) < 3) buttons = t % 20 < 2 ? Button.use : 0; }
      // Steering: to the lane.
      if (how === 'past') { const dx = 2392 - v.position[0], dz = -360 - v.position[2]; const w = Math.atan2(-dx, -dz); let d = w - v.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); moveX = Math.max(-1, Math.min(1, -d * 2)); }
    } else if (how === 'shoots') {
      const a = g.s.army, w = a.view; let b = -1, bd = 40; for (let i = 0; i < w.count; i++) if (a.hp[i] > 0) { const d = Math.hypot(w.x[i] - p.position[0], w.z[i] - p.position[2]); if (d < bd) { bd = d; b = i; } }
      if (b >= 0) { const dx = w.x[b] - p.position[0], dz = w.z[b] - p.position[2]; yaw = Math.atan2(-dx, -dz); pitch = Math.atan2(w.y[b] + 1.1 - p.position[1] - 1.6, bd); buttons = t % 6 < 3 ? Button.fire : 0; if (bd < 4) moveY = -1; if (t % 150 < 3) buttons = Button.reload; }
    } else if (how === 'leaves') { yaw = -Math.PI / 2; moveY = 1; }
    g.input(p.id, { seq: t + 1, moveX, moveY, yaw, pitch, weaponSlot: 0, buttons });
  }
  const r = g.tick();
  for (const e of r.events as any[]) {
    if (e.type === 'playerHurt') { lost += e.amount; if (process.env.HITS) { const q = g.s.players.find((p: any) => p.id === e.player)!, a = g.s.army, w = a.view, f = e.from ?? e.direction; out.push(`${T()} p${e.player}-${e.amount.toFixed(0)}${q.vehicle === null ? 'foot' : 'car'}=${q.health.toFixed(0)}`); } } if (e.type === 'playerDowned') { downs++; out.push(T() + ' DOWN'); }
    if (e.type === 'mission' && /^trap\//.test(e.phase)) out.push(T() + ' ' + e.phase.slice(5));
  }
  const p = g.s.players[0], a = g.s.army, w = a.view; n++; let nn = false, ww = false; for (let i = 0; i < w.count; i++) if (a.hp[i] > 0 && Math.hypot(w.x[i] - p.position[0], w.z[i] - p.position[2]) < 14) { nn = true; if (a.wind[i]) ww = true; } if (nn) near++; if (ww) wind++; minhp = Math.min(minhp, p.health);
}
console.log(how.padEnd(7), crew, seed, `near ${(near / n * 100).toFixed(0)}% wind ${(wind / n * 100).toFixed(0)}% lost ${(lost / crew).toFixed(0)} low ${minhp.toFixed(0)} downs ${downs} act ${g.s.objective?.id} truck ${v.position.map((q: number) => q.toFixed(0)).join()} ${v.health.toFixed(0)} |`, out.join('  '));
