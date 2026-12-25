import { halts } from './halts.ts'; import { B } from '../../../src/client/characters/players/data.ts';
const [name, a, b, st, then] = process.argv.slice(2); const N = ['pelvis','spine2','neck','head','upperarmL','forearmL','handL','upperarmR','forearmR','handR','thighL','calfL','footL','toeL','thighR','calfR','footR','toeR']; let n = 0; const out: any[] = [];
halts(then ? JSON.parse(then) : null, '', (x: any, t: number, nm: string) => { if (nm !== name || t < +a || t > +b || n++ % +st) return; const p = x.pose.p; out.push({ t, down: [...x.going.down], j: N.map((k) => { const i = (B as any)[k] * 3; return [p[i], p[i + 1], p[i + 2]]; }) }); });
console.log(JSON.stringify(out));
