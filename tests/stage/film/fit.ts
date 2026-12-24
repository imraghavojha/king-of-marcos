import { readdirSync } from 'node:fs';
const root = process.cwd(), want = ['02', '05', '06', '07', '09', '10'];
const S = await import(root + '/src/client/stage/film/index.ts');
const f = (a: any) => Array.isArray(a) ? a.map((v: number) => +(+v).toFixed(1)).join(' ') : String(a);
for (const d of readdirSync(root + '/content/missions').filter((n) => want.includes(n.slice(0, 2)))) {
  const m = (await import(`${root}/content/missions/${d}/index.ts`)).default, setup = JSON.stringify((m.setup ?? []).filter((a: any) => a.weather));
  console.log(`\n=== ${d} start ${f(m.start)} yaw ${(+m.yaw).toFixed(2)} ${setup} acts ${m.acts?.map((a: any) => a.id).join(' > ')}`);
  const say = (kind: string, s: any) => { if (!s) return console.log(kind, 'NONE'); const p = typeof s.place === 'function' ? null : s.place; const w = (q: number[]) => { if (!p) return q; const c = Math.cos(p.yaw), k = Math.sin(p.yaw); return [p.origin[0] + q[0] * c + q[2] * k, p.origin[1] + q[1], p.origin[2] - q[0] * k + q[2] * c]; };
    const last = s.shots.at(-1), first = s.shots[0]; console.log(`${kind} name ${s.name ?? '-'} place ${p ? 'fixed' : 'moves'} control ${s.control} facing ${f(s.facing)} takes ${s.shots.length}${s.shots.some((x: any) => x.place) ? ' (some own place)' : ''} | first eye ${f(w(first.eye[0][1]))} look ${f(w(first.look[0][1]))} | last eye ${f(w(last.eye.at(-1)[1]))} look ${f(w(last.look.at(-1)[1]))}`); };
  const text = readdirSync(`${root}/content/missions/${d}`).filter((n) => n.endsWith('.ts')).map((n) => require_(`${root}/content/missions/${d}/${n}`)).join('\n');
  for (const id of new Set([...text.matchAll(/['"`]film\/(\w+)/g)].map((x) => x[1]))) say('  film/' + id, (S.SCENES as any)[id]);
  say('  end', (S.ENDS as any)[d]);
  const a = m.acts?.at(-1); console.log('  last act', a?.id, 'region', f(a?.region), 'beacon', typeof a?.beacon === 'string' ? a.beacon + ' ' + f(m.areas[a.beacon]?.center) : f(typeof a?.beacon), '| done', String(a?.done).slice(0, 170));
  const b = m.acts?.[0]; console.log('  first act', b?.id, 'goal', b?.goal, 'beacon', typeof b?.beacon === 'string' ? b.beacon + ' ' + f(m.areas[b.beacon]?.center) : String(b?.beacon).slice(0, 200));
}
import { readFileSync } from 'node:fs'; function require_(p: string) { return readFileSync(p, 'utf8'); }
