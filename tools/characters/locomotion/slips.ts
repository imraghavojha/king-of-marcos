// Rule 5 of docs/CONTACT.md for what walk-14 brought: how far does a foot that carries him slide? Blows, turns on the spot, the bed of the truck, the hold before the leap. No browser.
// node --experimental-strip-types --no-warnings tools/characters/locomotion/slips.ts [recording.json of the garage]
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
export interface Stance { foot: number; from: number; to: number; slip: number }
/** Every time a foot carried: from when to when, and the farthest it came from where it was put, without the two pictures in which it comes down and the two in which it leaves. */
export function stances(rows: readonly { t: number; down: boolean[]; spots: number[][] }[]): Stance[] {
  const out: Stance[] = []; for (const n of [0, 1]) for (let i = 0; i < rows.length; ) { if (!rows[i].down[n]) { i++; continue; } let j = i; while (j + 1 < rows.length && rows[j + 1].down[n]) j++;
    if (j - i > 4) { const a = rows[i + 2].spots[n]; let slip = 0; for (let k = i + 2; k <= j - 2; k++) { const b = rows[k].spots[n]; slip = Math.max(slip, Math.hypot(b[0] - a[0], b[2] - a[2])); } out.push({ foot: n, from: rows[i].t, to: rows[j].t, slip }); } i = j + 1; }
  return out.sort((a, b) => b.slip - a.slip);
}
export function tell(name: string, all: Stance[]) {
  const v = all.map((s) => s.slip * 100).sort((a, b) => a - b); console.log(name.padEnd(26), `${v.length} stances; half under ${v[v.length >> 1]?.toFixed(1)} cm, most ${v.at(-1)?.toFixed(1)}; over 3 cm ${v.filter((x) => x > 3).length}, over 20 cm ${v.filter((x) => x > 20).length};`, 'worst', all.slice(0, 4).map((s) => `${'LR'[s.foot]} ${s.from.toFixed(2)}-${s.to.toFixed(2)} ${(s.slip * 100).toFixed(0)}`).join(', '));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { struck, PLAN } = await import('./struck.ts'), { spot } = await import('./spot.ts'), { aboard } = await import('./riding.ts');
  for (const aims of [false, true]) tell(`blows${aims ? ', aiming' : ''}`, stances(struck(PLAN, aims).map((r) => ({ ...r, spots: r.feet }))));
  const turns = spot(), names = [...new Set(turns.map((r) => r.name))]; tell('turns on the spot', names.flatMap((n) => stances(turns.filter((r) => r.name === n).map((r) => ({ ...r, spots: r.feet })))).sort((a, b) => b.slip - a.slip));
  for (const holds of [false, true]) tell(`truck${holds ? ', with the hold' : ''}`, stances((await aboard(60, false, [-0.6, 0.72, 2.4], 0, holds)).map((r) => ({ ...r, spots: r.balls }))));
  if (process.argv[2]) spawnSync(process.execPath, ['--experimental-strip-types', '--no-warnings', fileURLToPath(new URL('./riding.ts', import.meta.url)), process.argv[2], '--slips'], { stdio: 'inherit' });
}
