// The drive of content/missions/yard/road.ts without pictures: what the truck does, and the numbers for the table beside GTA. drive-plan.ts [every so many ticks] [people]
import { Driver, place, road } from '../../content/missions/yard/road.ts';
import { Yard } from '../../tests/sim/boss-yard.ts';
const every = Number(process.argv[2] ?? 6), y = Yard.open(road, Number(process.argv[3] ?? 4)), driver = new Driver(), rows: { t: number; v: number; lat: number; m: number }[] = [];
let still = 0, was = [0, 0, 0], last = '', yaw0 = 0;
y.play(130, (n) => {
  const v = y.g.s.vehicles.find((c) => c.tag === 'film/truck');
  if (n || !v || !v.occupants.length) return {};
  const k = driver.next(v);
  return { moveX: k.x, moveY: k.y, buttons: k.buttons };
}, () => {
  const v = y.g.s.vehicles.find((c) => c.tag === 'film/truck')!, s = v.speed, turn = Math.atan2(Math.sin(v.yaw - yaw0), Math.cos(v.yaw - yaw0)) * 30; yaw0 = v.yaw;
  rows.push({ t: y.t / 30, v: s, lat: -turn * s / 9.81, m: driver.metres });
  if (driver.what !== last || y.t % every === 0) console.log(`${(y.t / 30).toFixed(2)} s  ${String(driver.metres).padStart(4)} m  ${driver.what !== last ? driver.what.toUpperCase() : ''}  ${(s * 3.6).toFixed(0)} km/h  aside ${(v.slip ?? 0).toFixed(1)}  across ${(-turn * s / 9.81).toFixed(2)} g  along ${((s - was[0]) * 30 / 9.81).toFixed(2)} g  at ${v.position.map((x) => x.toFixed(1)).join(',')}  aboard ${v.occupants.length} health ${v.health.toFixed(0)}`);
  was = [s, 0, 0]; last = driver.what;
  // Stuck: what stands there, and on with it twelve metres further.
  still = y.t > 45 && Math.abs(s) < 1.2 && driver.what !== 'brakes' ? still + 1 : 0;
  if (still > 45 && driver.metres < 1290) {
    still = 0; const W = y.g.world as any, [x, h, z] = v.position; let map = '';
    for (let j = -5; j <= 5; j += 0.5) { let row = '   '; for (let i = -8; i <= 8; i += 0.5) row += Math.abs(i) < 0.1 && Math.abs(j) < 0.1 ? 'T' : W.blocked?.(x + i, h, z + j, 0.25, 1.5, true) ? '#' : W.parkedAt?.(x + i, h, z + j, 0.25) >= 0 ? 'P' : W.groundHeight(x + i, z + j, h + 3, true) > h + 0.6 ? '^' : '.'; map += row + '\n'; }
    console.log(`STUCK at ${driver.metres} m, yaw ${v.yaw.toFixed(2)}\n${map}`);
    const to = place(driver.metres + 12); v.position[0] = to.at[0]; v.position[2] = to.at[2]; v.position[1] = W.groundHeight(to.at[0], to.at[2], h + 6, true); v.yaw = to.yaw; v.speed = 0;
  }
  return driver.metres > 1300 && Math.abs(s) < 0.5 && y.t > 300;
});
console.log(`ends after ${(y.t / 30).toFixed(1)} s at ${driver.metres} m`);
