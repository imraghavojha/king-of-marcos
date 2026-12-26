// No renderer. Run this file directly for the four frame rates.
// The view is the player's heading, not a perspective projection or a measurement of the pack.
import { fileURLToPath } from 'node:url';
import { CRITIC } from '../../../../../tools/characters/locomotion/course.ts';
import { shots } from '../../../../../tools/characters/locomotion/leaps.ts';
import { B } from '../../players/data.ts';

const deg = 180 / Math.PI;
interface Row {
  t: number; level: number; hips: number; bank: number; rear: number;
  knee: number; shoes: number; reaches: number; stance: number;
  ankleGap: number; flex: [number, number];
}

export function curve(rate: number) {
  const rows: Row[] = [];
  shots(CRITIC, {}, (a, t) => {
    if (t < 12.8 || t > 59 || t > 14.6 && t < 38) return;
    const { last, was } = a as unknown as { last: number[]; was: Float64Array };
    const p = a.pose.p, vx = a.going.vx, vz = a.going.vz;
    const travel = Math.atan2(-vx,-vz), camera = was[3];
    const across = (i: number, j: number, yaw: number) =>
      (p[3*i]-p[3*j])*Math.cos(yaw-a.yaw) - (p[3*i+2]-p[3*j+2])*Math.sin(yaw-a.yaw);
    const lean = (b: number, yaw: number) => deg*Math.atan2(across(b,B.pelvis,yaw),p[3*b+1]-p[1]);
    // Angle between the two leg segments. Zero means standing with a straight knee.
    function knee(hip: number, joint: number, ankle: number) {
      const part = (i: number, j: number) => [0,1,2].map(k => p[3*j+k]-p[3*i+k]);
      const thigh = part(hip,joint), shin = part(joint,ankle);
      const cosine = thigh.reduce((s,x,i) => s+x*shin[i],0)/(Math.hypot(...thigh)*Math.hypot(...shin));
      return deg*Math.acos(Math.max(-1,Math.min(1,cosine)));
    }
    rows.push({ t, level: a.floor, hips: last[1]+p[1], bank: lean(B.neck,travel), rear: lean(B.head,camera),
      knee: across(B.calfR,B.calfL,camera), shoes: across(B.footR,B.footL,camera),
      reaches: Math.max(-p[B.footR*3+2],-p[B.footL*3+2]),
      ankleGap: Math.hypot(...[0,1,2].map(i => p[B.footL*3+i]-p[B.footR*3+i])),
      flex: [knee(B.thighL,B.calfL,B.footL),knee(B.thighR,B.calfR,B.footR)],
      stance: +a.going.down[0] + 2 * +a.going.down[1] });
  }, 60/rate);
  return rows;
}

export function readings(rows: Row[]) {
  const span = (from: number,to: number) => rows.filter(r => r.t >= from - 1e-6 && r.t <= to + 1e-6);
  const standing = span(13.33,14.10), corner = span(42.31,42.80), entry = span(42.32,42.57);
  // Measure the continuous support height independently of the step cycle superimposed on it.
  function shift(from: number, to: number, height: number, up: boolean) {
    const all = span(from,to), time = (k: number) => all.find(r => up ? r.level >= height*k : r.level <= height*(1-k))?.t ?? NaN;
    const rise = all.slice(1).map((r,i) => Math.abs(r.hips-all[i].hips)*rateOf(all,i));
    return { seconds: time(0.95)-time(0.05), fastest: Math.max(...rise) };
  }
  function rateOf(all: Row[],i: number) { return 1/(all[i+1].t-all[i].t); }
  const by = (t: number) => rows.reduce((a,b)=>Math.abs(a.t-t)<Math.abs(b.t-t)?a:b);
  // Ignore contacts already under way at the start of the sample. Keep double support
  // in both legs' traces. A single-frame plant has no measured extension.
  function contacts(from: number, to: number) {
    const all = span(from,to), plants = [];
    for (const foot of [0,1]) {
      const down = (r: Row) => r.stance & (1 << foot);
      for (let i=1; i<all.length; i++) {
        if (!down(all[i]) || down(all[i-1])) continue;
        const start = i;
        while (i+1<all.length && down(all[i+1])) i++;
        if (i+1===all.length) break;
        const support = all.slice(start,i+1);
        plants.push({ foot: foot ? 'R' : 'L', at: all[start].t, duration: all[i+1].t-all[start].t,
          land: all[start].flex[foot], loaded: Math.max(...support.map(r => r.flex[foot])),
          leave: all[i].flex[foot], lift: all[i].hips-all[start].hips });
      }
    }
    return plants.sort((a,b)=>a.at-b.at);
  }
  const at = by(42.5), turn = contacts(42.3,43.25);
  return { knees: Math.min(...standing.map(r=>r.knee)), shoes: Math.min(...standing.map(r=>r.shoes)),
    gap: Math.min(...standing.map(r=>r.ankleGap)), minShoesAt: standing.reduce((a,b)=>a.shoes<b.shoes?a:b).t,
    entry: Math.max(...entry.map(r=>r.reaches)), lean: -at.bank, rear: -at.rear, peak: Math.max(...corner.map(r=>-r.bank)),
    twenty: corner.find(r=>-r.bank>=20)?.t, first: turn[0]?.at,
    contacts: { turn, block: contacts(39.5,40.3), kerb: contacts(46,46.8),
      up: contacts(54.9,56.2), down: contacts(57.2,58.6) }, blockUp: shift(39.2,40.22,0.34,true), blockDown: shift(41.1,42,0.34,false),
    kerbUp: shift(45.7,46.6,0.15,true), kerbDown: shift(47.5,48.5,0.15,false),
    stairsUp: by(55.9).hips-by(55.1).hips, stairsDown: by(58.25).hips-by(57.45).hips };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const rate of [60,30,20,15]) console.log(rate,JSON.stringify(readings(curve(rate)),(_,n)=>typeof n==='number'?+n.toFixed(3):n));
}
