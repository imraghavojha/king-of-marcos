import { loaded, waiting, roadside, showing } from '../../../../content/missions/04-new-year/gear.ts';
import type { Vec3 } from '../../../shared/types.ts';
import { ANIMS, UNITS } from '../../../shared/constants.ts';
import { FIRES, PEOPLE, ROAD } from '../../../../content/missions/04-new-year/road.ts';
import { bowl, west } from '../../../../content/missions/04-new-year/places.ts';
import type { Frame, Model } from '../score.ts';

// What the last act of this evening is done with (content/missions/04-new-year/road.ts): fires, what lies beside them, a grave, and how the
// people of the group walk. Soldiers, riders and people are of the simulation. Call it last, after life(): it changes what they do.
const WARM = 0xff9c4a, WAX = 0xffb25e, CAVALRY = UNITS.indexOf('cavalry'), DEATH = ANIMS.indexOf('death');
type Put = (key: string, model: Model, x: number, z: number, y?: number, yaw?: number, size?: number, more?: { pitch?: number; roll?: number }) => void;

export function road(f: Frame) {
  if (!f.is('Out', ROAD, 'complete')) return;
  camp(f);
  guides(f);
  if (f.is('Out')) return;
  riders(f);
  walkers(f);
}
const towards = (from: readonly number[], to: readonly number[]) => {
  const a = bowl(from[0], from[1]), b = bowl(to[0], to[1]);
  return Math.atan2(a[0] - b[0], a[2] - b[2]);
};
/** The nearest one he can be in or on the edge of. The cart and the pickup stand three metres from each other, and the first in the list was the wrong one. */
function beside(f: Frame, [x, , z]: readonly number[], fits: (v: Frame['s']['vehicles'][number]) => boolean) {
  const far = (v: Frame['s']['vehicles'][number]) => Math.hypot(v.position[0] - x, v.position[2] - z);
  return f.s.vehicles.filter((v) => fits(v) && far(v) < 3.2).sort((a, b) => far(a) - far(b))[0] as Frame['s']['vehicles'][number] | undefined;
}
/** Those who stood in the queue for the grass. They know the way under the stand, and each of them stands at a corner of it with a torch. */
function guides(f: Frame) {
  const torch = (key: string, x: number, z: number, y: number, cd = 340) => {
    f.put(`way/${key}/pole`, 'torchPole', bowl(x, z, y + 1.15), { yaw: 0, size: 1.5 });
    if (!cd) return;
    f.put(`way/${key}/flame`, 'torchFire', bowl(x, z, y + 2.08), { size: 1, far: 160 });
    f.light(`way/${key}/light`, bowl(x, z, y + 2.25), cd * (0.88 + 0.08 * Math.sin(f.t * 10.7 + x) + 0.04 * Math.sin(f.t * 22.9 + z)), 11, WARM, 160);
  };
  if (f.is('Out')) {
    // Until some of the others are out of the cells everybody points to the cells. After that, to the door.
    const held = f.s.people?.filter((p) => /^(ours|far)\//.test(p.id)) ?? [], go = f.elapsed > 15 || !held.some((p) => p.mode === 'wait') || held.filter((p) => p.mode === 'follow').length >= 7;
    // The key is the name of a speaker: "Don't leave us!" is called from the mouth of the tunnel, and not from the middle of the grass.
    torch('mouth', 40.6, 48.4, 0.2, 1050);
    f.actor('student', 'held1', bowl(40.4, 47.1, 0.18), 'point', towards([40.4, 47.1], [64.6, 45.1]), { ground: true });
    // The earth rises behind the stand: a metre and a quarter at the basket, ninety centimetres at the corner and in the gap.
    // At the far end of the tunnel, where one sees it from the grass, and brighter than any single fire out there.
    f.put('way/basket', 'fireBasket', bowl(64.6, 45.1, 1.28), { yaw: 0.7 });
    f.put('way/basketFire', 'blaze', bowl(64.6, 45.1, 2.48), { size: 0.8 });
    f.light('way/basketLight', bowl(64.6, 45.1, 2.78), 520 * (0.9 + 0.1 * Math.sin(f.t * 9.3) * Math.sin(f.t * 3.1)), 13, WARM, 150);
    torch('corner', 59.6, 44, 0.9);
    f.actor('way/corner', 'held5', bowl(59.2, 43.3, 0.2), 'point', go ? towards([59.2, 43.3], [66, 41.5]) : towards([59.2, 43.3], [57.2, 22]), { ground: true });
    // He has been standing there all the time, in the dark. Once it is time to go he lights his torch.
    torch('gap', 76.4, 41.2, 0.91, go ? 340 : 0);
    f.actor('way/gap', 'held3', bowl(75.9, 40.9, 0.2), go ? 'point' : 'wait', go ? towards([75.9, 40.9], [84, 15]) : towards([75.9, 40.9], [60, 43]), { ground: true });
    torch('door', 84.4, 17.4, 0.38);
    return;
  }
  // Two who left before them have got as far as the road, and have found a basket like all the others down here. It is the highest fire
  // of them all, and one sees it from every one on the way. The second torch is for whoever comes up and does not know: left or right?
  f.put('road/kerbBasket', 'fireBasket', bowl(209, -98.6, 4.88), { yaw: 0.4, far: 120 });
  f.put('road/kerbFire', 'blaze', bowl(209, -98.6, 6.08), { size: 0.9 });
  f.light('road/kerbLight', bowl(209, -98.6, 6.4), 700 * (0.9 + 0.1 * Math.sin(f.t * 8.7) * Math.sin(f.t * 3.3)), 14, WARM, 170);
  f.actor('road/kerb', 'janitor', bowl(208, -97, 5.4), 'point', towards([208, -97], [180, -101.5]), { far: 160, ground: true });
  torch('half', 180, -105.2, 6.7, 600);
  torch('town', 146.6, -98.4, 7.9, 500);
  f.actor('road/first', 'elder', bowl(147.4, -99.2, 7.9), 'kerb', west, { far: 120, ground: true });
}
/** Seven places where men have stopped. */
function camp(f: Frame) {
  const up = (name:string) => showing(name,f.m.course!.pieces!,f.s.course,f.s.tick);
  if (!up('road camp')) return;
  for (const list of [roadside, up('cart loaded') ? loaded : waiting])
    for (const {key,model,position,yaw,size} of list) f.put(key,model,position,{yaw,size,far:60});
  FIRES.forEach((q, k) => {
    const [x, z] = q.at, here = bowl(x, z, -1);
    if (!f.s.players.some((p) => Math.hypot(p.position[0] - here[0], p.position[2] - here[2]) < 130)) return;
    const put: Put = (key, model, dx, dz, y = -0.6, yaw = 0, size = 1, more = {}) => f.put(`road/${k}/${key}`, model, bowl(x + dx, z + dz, y), { yaw, size, ground: true, far: 60, ...more });
    if (q.lantern) {
      // Two parking bays have a hedge of grass between them. That is where the ground is soft.
      put('grave', 'grave', 0, 0, -1, west);
      put('spade', 'spade', 1.2, -1.5, -1, 0.7);
      put('helmet', 'helmet', -1.05, 0, -0.75, 0.4);
      const lamp = bowl(x + 0.9, z - 0.9, -0.9);
      f.put('road/lantern', 'lamp', lamp, { ground: true });
      f.light('road/lanternLight', f.at(lamp, 0, 0.6), 60 * (0.94 + 0.06 * Math.sin(f.t * 7.3)), 7, WAX, 90);
      return;
    }
    // A shopping trolley or a steel basket, and whatever burns: the lists, mostly.
    const heat = 0.9 + 0.1 * Math.sin(f.t * 9.1 + k) * Math.sin(f.t * 3.7 + k * 2);
    f.put(`road/${k}/fire`, 'blaze', bowl(x, z, 0.2), { size: 0.7 });
    f.light(`road/${k}/light`, bowl(x, z, 0.5), 340 * heat, 13, WARM, 150);
    // Where the smoke does not go.
    put('straw0', 'straw', q.men[0][1], q.men[0][2], -0.95, k * 1.3);
    put('straw1', 'straw', q.men[1][1], q.men[1][2], -0.95, k * 2.1 + 1);
    put('bag', 'bag', 2.6, 1.8 - k * 0.3, -1, k);
    if (k % 2) put('bottle', 'bottle', -1.2, 1.4, -0.95, 0, 1, { roll: 1.5 });
    if (k === 5) put('kit', 'aid', -1.3, 2.6, -0.95, 0.4);
  });
}
/** Three torches. One sees them come out from under the bridge long before one hears what they want. */
function riders(f: Frame) {
  if (!f.has('road/come') && !f.has('road/hunt') && !f.has('road/hooves')) return;
  const s = f.s.soldiers, behind = f.at('road/torches');
  for (let i = 0, n = 0; i < s.count && n < 8; i++) {
    // Those who come after them on foot hold theirs up in front of them.
    if (behind.includes(s.id[i]) && s.anim[i] !== DEATH) {
      const at: Vec3 = [s.x[i], s.y[i], s.z[i]], hand = f.at(at, 0.35, 1.75, -0.35, s.yaw[i]);
      f.put('road/torch' + n, 'torchFire', hand, { size: 0.7, far: 160 });
      f.light('road/torchLight' + n, f.at(hand, 0, 0.35), 170 * (0.9 + 0.1 * Math.sin(f.t * 10 + n * 2.3)), 10, WARM, 160);
      n++;
      continue;
    }
    if (s.unit[i] !== CAVALRY || s.pose?.[i] !== 8) continue;
    const at: Vec3 = [s.x[i], s.y[i], s.z[i]], hand = f.at(at, 0.55, 2.35, -0.3, s.yaw[i]);
    f.put('road/torch' + n, 'torchFire', hand, { size: 0.8, far: 160 });
    f.light('road/torchLight' + n, f.at(hand, 0, 0.4), 210 * (0.92 + 0.08 * Math.sin(f.t * 11 + n * 2)), 11, WARM, 160);
    n++;
  }
}
/** Metres from the soles to the seat of somebody who sits. */
const SEAT = 0.46;
/** Who is lame, who sleeps and who carries him travels in one prop, as places in PEOPLE. Everybody walks here: nobody in this group can run. */
function walkers(f: Frame) {
  const [lame, asleep, bears] = f.at('road/who'), over = f.has('road/end') ? f.age('road/end') : -1;
  // Both a passenger under a blanket and someone on a friend's back use
  // drag. On foot the simulation puts their feet at the same point. Once the
  // sleeper goes over the side, let the carrier stand and walk unburdened.
  const sleeper = f.s.people?.find((p) => p.id === PEOPLE[asleep]);
  const bearer = f.s.people?.find((p) => p.id === PEOPLE[bears]);
  const carried = sleeper?.mode === 'drag' && bearer && bearer.mode !== 'drag'
    && Math.abs(sleeper.position[1] - bearer.position[1]) < 0.3
    && Math.hypot(sleeper.position[0] - bearer.position[0], sleeper.position[2] - bearer.position[2]) < 0.6;
  PEOPLE.forEach((id, k) => {
    const note = f.notes.find((n) => n.key === 'person:' + id), who = f.s.people?.find((p) => p.id === id);
    if (!note || !who) return;
    const walks = note.pose === 'run' || note.pose === 'walk';
    if (who.mode === 'drag') {
      const car = beside(f, who.position, (v) => v.occupants.length > 0);
      const him = f.notes.find((n) => n.key === 'person:' + PEOPLE[bears]);
      if (k === asleep && carried && him) {
        // On his back: a knee at each of his hips, the arms round his neck, and the head on a shoulder.
        note.position = f.at(him.position, 0, 0.1, 0.24, him.yaw);
        [note.pose, note.yaw, note.ground] = ['borne', him.yaw, false];
        return;
      }
      const yaw = car ? 2 * Math.atan2(car.rotation[1], car.rotation[3]) : note.yaw;
      [note.pose, note.yaw, note.ground] = ['lie', yaw + (k % 2 ? 0.08 : -0.06), false];
      f.put('road/over' + k, 'shawl', f.at(who.position, 0, 0.3), { yaw: yaw + 0.2 * Math.sin(k * 2.1), size: 1.25, pitch: -1.5, far: 60 });
      return;
    }
    // Just up from the floor of a cart: he sits on the edge of it with his legs outside until his feet are on the ground.
    const cart = who.mode === 'wait' ? beside(f, who.position, (v) => v.kind === 'golfCart' || v.kind === 'pickup') : undefined;
    const up = cart ? who.position[1] - cart.position[1] : 0;
    if (cart && up > 0.14 && up < 1.2) {
      note.position = [who.position[0], who.position[1] - Math.min(up, SEAT), who.position[2]];
      [note.pose, note.yaw, note.ground] = ['sit', Math.atan2(cart.position[0] - who.position[0], cart.position[2] - who.position[2]), false];
      return;
    }
    // He does not put him down when the others stop: he would not get him up again.
    if (k === bears && carried) { note.pose = 'bears'; return; }
    if (who.mode === 'hide') { note.pose = 'cower'; return; }
    if (walks) { note.pose = k === lame ? 'limp' : k % 3 === 0 ? 'cold' : 'walk'; return; }
    // Up there they turn to the lights. One sits down first, and then some of the others do.
    if (over >= 0) {
      note.yaw = west + 0.25 * Math.sin(k * 2.3);
      note.pose = k === lame || over > 3 + k * 0.7 ? (k % 3 === 1 ? 'stand' : k % 3 ? 'huddle' : 'kerb') : 'stand';
    } else note.pose = k === lame ? 'breathless' : 'glance';
  });
}
