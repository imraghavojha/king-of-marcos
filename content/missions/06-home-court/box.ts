import { ANIMS } from '../../../src/shared/constants.ts';
import type { Vec3 } from '../../../src/shared/types.ts';
import { host, mark, since } from './host.ts';
import { cue, flat, move, on, pressed, up, violence, type C } from './small.ts';
import { areas, court, HALL } from './places.ts';
import { BARS, TUTOR } from './life.ts';
import { lines } from './lines.ts';

// The button only clicks. What it is wired to sits in an iron box under the table, and the box has a lock like everything in here. The key is
// on the ring they left in the last pen. And the man with the shoe has found his ring again: he has gone back to the bars where somebody
// used to show him how it goes, and nobody is there any more. So he tries alone, and round him stand all who wait.
/** He kneels so long, and then he stands and looks at the clock as the others do. */
export const KNEELS = 9, STANDS = 5;
const KNEEL = ANIMS.indexOf('kneel');
const WAY: Vec3[] = [court(0.4, 0, -20), court(-9.6, 0, -14), BARS];
export const HORNBOX: Vec3 = [areas.scorer.center[0] + 0.5, areas.scorer.center[1] + 0.45, areas.scorer.center[2] + 0.5];
const man = (c: C) => { const a = host(c).s.army, n = a.groups.indexOf('cobbler'); for (let i = 0; i < a.view.count; i++) if (n > 0 && a.group[i] === n && a.hp[i] > 0) return i; return -1; };
export const has = (c: C) => c.counters['box/key'] !== undefined;

export function cobbler(c: C) {
  const k = c.counters, a = host(c).s.army, v = a.view;
  // Not before the button has clicked. One sees him come in, and where he goes.
  if (c.id === 'zero' && since(c, 'zero/click') < 1) return;
  if (mark(c, 'cobbler')) { c.act({ spawn: { at: [599.6, -36.2, 53.4], unit: 'levy', group: 'cobbler', pose: 'guard', fixed: true, yaw: HALL } }); return; }
  if (since(c, 'cobbler') > 0.3 && mark(c, 'cobbler/goes')) c.act({ herd: 'cobbler', way: WAY, pace: 2.2, width: 0.1 });
  const i = man(c);
  if (i >= 0 && k['cobbler/runs'] === undefined) {
    const at: Vec3 = [v.x[i], v.y[i], v.z[i]];
    k['cobbler/x'] = at[0]; k['cobbler/y'] = at[1]; k['cobbler/z'] = at[2];
    if (k['cobbler/there'] === undefined && (flat(at, BARS) < 1.1 || since(c, 'cobbler/goes') > 26)) { mark(c, 'cobbler/there'); c.act({ herd: 'cobbler', way: null }); c.act({ group: 'cobbler', pose: 'work' }); }
    const t = since(c, 'cobbler/there'), into = t % (KNEELS + STANDS);
    if (t >= 0 && !v.pose[i]) c.act({ group: 'cobbler', pose: 'work' });
    if (t >= 0) {
      v.yaw[i] = into < KNEELS ? Math.atan2(at[0] - TUTOR[0], at[2] - TUTOR[2]) : HALL - Math.PI / 2;
      if (into < KNEELS) v.anim[i] = KNEEL;
      if (Math.round(into * 30) === 0) cue(c, 'cobbler/kneels');
      if (Math.round((into - KNEELS) * 30) === 0) cue(c, 'cobbler/stands');
    }
    // He is nobody's hero. With the first shot he lets everything fall and is gone.
    if (since(c, 'cobbler/goes') > 1 && (k['wait/over'] !== undefined || violence(c, at, 24))) { mark(c, 'cobbler/runs'); cue(c, 'cobbler/runs'); c.act({ herd: 'cobbler', way: null }); c.act({ group: 'cobbler', pose: 'flee' }); }
  }
  const down = i < 0 || k['cobbler/runs'] !== undefined;
  if (c.tick % 5 === 0) move(c, 'key22', [k['cobbler/x'] ?? BARS[0], (k['cobbler/y'] ?? BARS[1]) + (down ? 0.15 : 0.8), k['cobbler/z'] ?? BARS[2]]);
}
/** First the key, then the box. */
export function box(c: C) {
  const t = since(c, 'cobbler/there'), down = man(c) < 0 || c.counters['cobbler/runs'] !== undefined;
  if (mark(c, 'box')) cue(c, 'box/locked');
  if (since(c, 'box') > 1.6 && mark(c, 'say/box')) c.act(lines.box);
  if (since(c, 'box') > 6 && !has(c) && !down && mark(c, 'say/same')) c.act(lines.sameGuy);
  if (!has(c) && pressed(c, 'key22')) { mark(c, 'box/key'); cue(c, 'box/key'); c.act(lines.again); }
  on(c, 'key22', !has(c) && (down || (t > 0.7 && t % (KNEELS + STANDS) > 0.7 && t % (KNEELS + STANDS) < KNEELS)));
  on(c, 'box', has(c) && !c.used('box'));
  if (c.used('box') && mark(c, 'box/open')) cue(c, 'box/open');
}
export const unlocked = (c: C) => since(c, 'box/open') > 2.2;
/** Where the arrow points: at him, or back to the table. */
export const wayBox = (c: C): Vec3 => {
  if (has(c)) return areas.scorer.center;
  const k = c.counters, at: Vec3 = k['cobbler/x'] === undefined ? BARS : [k['cobbler/x'], k['cobbler/y'], k['cobbler/z']];
  return up(c).length && k['cobbler/there'] === undefined && k['cobbler/runs'] === undefined ? BARS : at;
};
