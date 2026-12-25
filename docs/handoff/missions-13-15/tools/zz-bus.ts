// where the bus of 13 is, every time it has moved 2 m: tools/zz-bus.ts <crew> <seed> <until>
import { levelFor } from './lab/level.ts'; import { play } from './lab/curve.ts';
const [crew, seed, until] = [+process.argv[2], +process.argv[3], +process.argv[4]]; let n = 0, was: any = [0, 0, 0], who = '';
const c = play({ mission: '13-bus-loop', seed, crew, minutes: until / 60 }, await levelFor('13-bus-loop'), 1500, (g: any) => {
  const { s } = g, b = s.vehicles.filter((v: any) => v.kind === 'bus').find((v: any) => v.health > 0); n++;
  if (!b) return; const w = b.occupants.join();
  if (w !== who || Math.hypot(b.position[0] - was[0], b.position[2] - was[2]) > 2) { was = [...b.position]; who = w; console.log((n / 30).toFixed(1), g.mission.acts[s.step]?.id, 'bus', b.id, b.position.map((x: number) => x.toFixed(1)).join(), 'yaw', b.yaw.toFixed(2), 'speed', b.speed.toFixed(1), 'cruise', b.cruise, 'in', `[${w}]`, 'driver', JSON.stringify(b.driver ?? null), 'p', s.players.map((p: any) => p.position.map((x: number) => x.toFixed(0)).join() + ' ' + p.use).join(' | '), '->', s.objective?.target?.map((x: number) => x.toFixed(0)).join()); }
});
console.log(JSON.stringify({ seconds: c.seconds, helped: c.helped, acts: c.acts })); process.exit(0);
