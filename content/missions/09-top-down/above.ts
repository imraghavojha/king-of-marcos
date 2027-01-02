import type { MissionContext } from '../../../src/sim/mission.ts';
import type { World } from '../../../src/sim/world.ts';
import { pose } from '../../../src/sim/roles.ts';
import { anim } from '../../../src/sim/state.ts';
import type { PlayerState } from '../../../src/shared/types.ts';
import { fit } from '../../../src/shared/stride.ts';
import { host, mark, since } from '../06-home-court/host.ts';
import { building, DOOR, floorOf, nineLeaves, inTower, spot } from './places.ts';
import { near, unaware } from './life.ts';
import { lines } from './lines.ts';
import { calm } from './voice.ts';
import { freeze, ON_FOOT } from './people.ts';
import { fell, living, standing } from './tower.ts';
import { split } from './lean.ts';

// What there is to do above eight: a mast that has to stand up again before anybody hears them, and somebody behind a door that no
// longer opens because the whole house has gone crooked.
type C = MissionContext;

// ---- The roof. The stone that takes the corner takes the aerial as well, in the middle of her sentence.
export const cutOff = (c: C) => c.used('radio') && since(c, 'warn/0') > 0.4;
export function mast(c: C) {
  const up = standing(c).some((p) => floorOf(p) >= 11), ready = cutOff(c) && up;
  if (ready && mark(c, 'mast/down')) c.act({ signal: 'mast/down' });
  // It does not stay up by itself. The next gust, and she is gone again in the middle of a sentence.
  if (since(c, 'radio/answered') > SLIPS && mark(c, 'mast/slips')) c.act({ signal: 'mast/slips' });
  for (const [id, on] of [['mast', ready], ['answer', ready && c.used('mast')], ['stay', ready && since(c, 'mast/slips') > 0.5]] as const) {
    const q = c.prop(id);
    if (q && !c.used(id) && q.active !== on) c.act({ setProp: id, active: on });
  }
}
/** She has said what she has to say. Somebody has held the mast for that long, and the others the roof. */
export const spoken = (c: C) => since(c, 'mast/held') > 5 || since(c, 'radio/answered') > 16;
const SLIPS = 4.6;
/** Where one goes next up there. */
export const roofGoal = (c: C) => (!c.used('radio') || (c.used('mast') && !(since(c, 'mast/slips') >= 0 && !c.used('stay'))) ? 'radio' : cutOff(c) ? 'mast' : spot(12, -5.2, 8.6));

// ---- The door on nine
/** Seconds after which he has got it open himself, from the inside. That is loud. */
const SHOULDER = 20;
/** The wall it is in, and the two beside his room. Whoever makes a hole has made a way. */
const WALLS: [x: number, y: number][] = [[-5.42, -10.68], [-7.83, -12.86], [-3, -12.86]];
/** Looked up once for each world: it means going through every wall of the town. */
const found = new WeakMap<object, number[]>();
function walls(w: World) {
  let list = found.get(w);
  if (!list) {
    list = [];
    for (const [i, q] of w.boxes.entries()) if (q.b === building && q.owner === i && q.panel.kind === 'partition' && Math.abs(q.panel.center[1] - spot(9, 0, 0, 1.74)[1]) < 0.3 && WALLS.some((a) => near(a, inTower(q.panel.center[0], q.panel.center[2])) < 0.3)) list.push(i);
    found.set(w, list);
  }
  return list;
}
export function opened(c: C) {
  if (c.counters['door/open'] || c.used('door') || since(c, 'door/heard') > SHOULDER) return true;
  if (split(c)) return true;
  if (c.tick % 5) return false;
  const w = host(c).world, door = w.panelBase(DOOR);
  if (door !== undefined && !(w.hp[door] > 0)) return true;
  return walls(w).some((i) => !(w.hp[i] > 0));
}
export const heard = (c: C) => since(c, 'door/heard') >= 0;
const before = (c: C) => living(c).some((p) => floorOf(p) === 9 && near([-5.4, -9.8], inTower(p.position[0], p.position[2])) < 2.6);
/** Two ways to him: the bar the sleepers on ten have beside them, or a hole in the wall, which everybody up there hears. */
export function door(c: C) {
  const n = c.counters, found = !!n['guard/found'], on = (id: string, active: boolean) => { const q = c.prop(id); if (q && !c.used(id) && q.active !== active) c.act({ setProp: id, active }); };
  if (found || split(c)) return on('bar', false), on('door', false);
  if (before(c) && mark(c, 'door/heard')) c.act({ signal: 'door/heard' });
  on('bar', living(c).some((p) => floorOf(p) === 10));
  on('door', c.used('bar') && living(c).some((p) => floorOf(p) === 9));
  if (c.used('bar') && mark(c, 'bar/taken')) {
    const p = c.nearest('bar');
    if (p) c.act({ signal: 'bar/on/' + p.id });
  }
  // The half of the house they stand in tips, and they with it.
  if (split(c) && mark(c, 'door/off')) for (const { id } of nineLeaves) c.act({ piece: id, do: 'remove' });
  if (!opened(c) || !mark(c, 'door/open')) return;
  c.act({ setProp: 'nineShut', active: false });
  if (!split(c)) for (const { id } of nineLeaves) c.act({ piece: id, do: 'start' });
  c.act({ signal: 'door/open' });
  // Loud enough for a floor above.
  if (!c.used('door')) wake(c);
}
/** Where one goes: the door, up the stairs to the bar, the door. */
export const doorGoal = (c: C) => {
  if (opened(c)) return 'post';
  if (c.used('bar')) return 'door';
  return living(c).some((p) => floorOf(p) === 10) ? 'bar' : spot(10, 2, -0.6);
};
/** Whoever has got in, or stands in the hole. */
export const reaches = (c: C) => (opened(c) ? standing(c).find((p) => floorOf(p) === 9 && near([-5.4, -12.3], inTower(p.position[0], p.position[2])) < 3.4) : undefined);

// ---- Ten. They sawed all night. The first time one passes they sleep, the second time they have no ceiling, and stand there looking up.
export function wake(c: C) {
  if (!mark(c, 'ten/woken')) return;
  c.act({ signal: 'ten/woken' });
  c.act({ group: 'sleepers', pose: 'join' });
}
const pace = (p: PlayerState) => Math.hypot(p.velocity[0], p.velocity[2]);
export function sleepers(c: C) {
  if (since(c, 'ten/woken') >= 0) return;
  const g = host(c), v = g.s.army.view, sky = fell(c, 2), here = living(c).filter((p) => floorOf(p) === 10);
  if (sky && mark(c, 'ten/sky')) c.act({ signal: 'ten/sky' });
  let up = false;
  // Nobody sleeps where somebody walks up and down in his boots.
  if (!here.length && c.tick % 30 === 2) unaware(c, 'sleepers', (i) => { const [x, y] = inTower(v.x[i], v.z[i]); if (x > -2.9 && x < 3 && y > 2.6 && y < 4.6) [v.x[i], v.y[i], v.z[i]] = spot(10, x, y > 3.6 ? 4.7 : 2.5); });
  unaware(c, 'sleepers', (i) => {
    const want = sky ? ON_FOOT : 1;
    if (v.pose[i] !== want) pose(g, i, sky ? 'patrol' : 'sit');
    g.s.army.calm[i] = 1;
    v.anim[i] = sky ? anim.idle : anim.kneel;
    const at = inTower(v.x[i], v.z[i]);
    for (const p of here) {
      const d = near(at, inTower(p.position[0], p.position[2])), low = p.stance === 'crouch';
      // Asleep they hear boots. Awake they hear whoever runs, and whoever walks into them.
      if (d < (sky ? 1.3 : 0.7) || (d < (sky ? 7 : 4.5) && pace(p) > fit(5.2) && !low) || (d < 24 && c.posture(p.id) === 'fire')) up = true;
    }
  });
  if (up) wake(c);
}

/**
 * Nine is quiet. Whoever was after them on the roof has lost them, or stops in the middle of the room and listens like everybody else.
 * Whoever wakes ten has those to deal with for a while, and then it is quiet again.
 */
const LOWER = ['stores', 'pondmen', 'papers', 'street'];
/** Whoever has been disturbed up here himself is not told to be quiet, and those on the bridge look after themselves: bridge.ts. */
const OURS = ['crate/0', 'crate/1', 'bridge'];
export function hush(c: C) {
  // It has split. Now everybody is awake.
  // Also for whoever begins, or begins again, right before it splits.
  const waits = since(c, 'lean/ready') >= 0;
  if (split(c) && (heard(c) || waits) && mark(c, 'hush/over')) for (const group of LOWER) if (host(c).s.army.groups.includes(group)) c.act({ group, pose: 'join' });
  if ((!heard(c) && !waits) || split(c) || (!waits && since(c, 'ten/woken') >= 0 && since(c, 'ten/woken') < 25) || c.tick % 3) return;
  const g = host(c), a = g.s.army, v = a.view;
  for (let i = 0; i < v.count; i++) {
    if (!(a.hp[i] > 0) || v.pose[i] || v.engine[i] || Math.hypot(...inTower(v.x[i], v.z[i])) > 30) continue;
    // Those who belong further down stay there, and stand still. The house makes noises they do not like.
    if (OURS.includes(a.groups[a.group[i]])) continue;
    if (LOWER.includes(a.groups[a.group[i]])) freeze(c, i);
    else if (!c.sees([v.x[i], v.y[i], v.z[i]], 45)) c.retire(v.id[i]);
    else freeze(c, i);
  }
}

/** What they say up here, each once. */
export function talk(c: C) {
  const n = c.counters;
  if (c.used('answer')) mark(c, 'radio/answered');
  if (c.used('stay')) mark(c, 'mast/held');
  if (since(c, 'mast/slips') > 0.9 && mark(c, 'said/slips')) c.act(lines.slips);
  if (c.used('radio') && mark(c, 'said/broken')) c.act(since(c, 'warn/0') < 0 ? lines.hello : lines.crackle);
  // Not over the radio: a shout waits 1.7 s for its turn, and then it is never said.
  if (since(c, 'mast/down') > 1.4 && (calm(c, 0.1) || since(c, 'mast/down') > 5) && !c.used('mast') && mark(c, 'said/mast')) c.act(lines.mast);
  const t = since(c, 'door/heard');
  if (t > 0.4 && !opened(c) && mark(c, 'said/door')) c.act(lines.door);
  if (t > 4.4 && !opened(c) && mark(c, 'said/bar')) c.act(lines.bar);
  if (n['ten/sky'] && c.used('bar') && since(c, 'bar/taken') > 1 && since(c, 'ten/woken') < 0 && since(c, 'bar/taken') < 12 && calm(c) && living(c).some((p) => floorOf(p) === 10) && mark(c, 'said/sky')) c.act(lines.sky);
}
