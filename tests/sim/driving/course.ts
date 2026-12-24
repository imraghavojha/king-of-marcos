// node --experimental-strip-types --no-warnings tests/sim/driving/course.ts [station] [every]
// Plays the driving course on the real map without pictures. Alone: one line for each station. With a station: how that car moves, every so many ticks.
import { drive, LASTS, onCourse, STATIONS } from '../../../content/missions/yard/drive.ts';
import { car } from '../../../src/shared/car.ts';
import { readChassis, type Chassis } from '../../../src/shared/car-grid.ts';
import { Yard } from '../boss-yard.ts';

const DEG = 180 / Math.PI;
export interface Trace { id: string; top: number; lean: number; pitch: number; tail: number; health: number; l: number; b: number; turned: number; end: number; low: number; over: number }
export function course(tell?: (id: string, n: number, line: string) => void): Trace[] {
  const was = car.on;
  car.on = true;
  try {
    const y = Yard.open(drive), out: Trace[] = [], ticks: number[] = [];
    y.play(LASTS, () => {
      for (const v of y.g.s.vehicles) {
        const k = v.tag?.startsWith('drive/') ? Number(v.tag.slice(6)) : -1;
        if (k < 0 || !v.chassis || (ticks[k] = (ticks[k] ?? 0) + 1) > STATIONS[k].seconds * 30) continue;
        const c = readChassis(v.chassis, {} as Chassis), at = onCourse(v), t = (out[k] ??= { id: STATIONS[k].id, top: 0, lean: 0, pitch: 0, tail: 0, health: v.health, l: 0, b: 0, turned: 0, end: 0, low: 999, over: 0 });
        t.top = Math.max(t.top, v.speed * 3.6); t.lean = Math.max(t.lean, Math.abs(c.roll) * DEG); t.pitch = Math.max(t.pitch, Math.abs(c.pitch) * DEG);
        t.tail = Math.max(t.tail, Math.abs(Math.atan2(v.slip ?? 0, Math.abs(v.speed) + 1)) * DEG);
        t.health = v.health; t.l = at.l; t.b = at.b; t.turned = at.turned * DEG; t.end = v.speed * 3.6; t.low = Math.min(t.low, t.end); t.over = Math.max(t.over, c.over);
        tell?.(t.id, ticks[k], [`${(ticks[k] / 30).toFixed(2)} s`, `${at.l.toFixed(1)} along`, `${at.b.toFixed(1)} right`, `${t.end.toFixed(0)} km/h`, `turned ${t.turned.toFixed(0)}`, `aside ${(v.slip ?? 0).toFixed(1)} m/s`, `pitch ${(c.pitch * DEG).toFixed(1)}`, `roll ${(c.roll * DEG).toFixed(1)}`, `height ${v.position[1].toFixed(2)}`, `health ${v.health.toFixed(0)}`].join('  '));
      }
    });
    return out;
  } finally { car.on = was; }
}
if (process.argv[1]?.endsWith('course.ts')) {
  const [only, every = '6'] = process.argv.slice(2), all = course((id, n, line) => { if (id === only && n % Number(every) === 0) console.log(line); });
  if (!only) for (const t of all) console.log(t.id.padEnd(24), `top ${t.top.toFixed(0)} km/h, lean ${t.lean.toFixed(1)}, pitch ${t.pitch.toFixed(1)}, tail ${t.tail.toFixed(0)}, ends ${t.l.toFixed(0)} along ${t.b.toFixed(1)} right, turned ${t.turned.toFixed(0)}, ${t.end.toFixed(0)} km/h, health ${t.health.toFixed(0)}`);
}
