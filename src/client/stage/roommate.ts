// The roommate at the open fridge in mission 1, before the horn. His place and his words belong to the mission; this is what his body does meanwhile.
//
// He has a mug in his hand. When the dogs bark he turns to the window, and about then he says his line. A few seconds later he drinks, looks out again and turns
// back to the fridge, over and over, so that he never stands like a post for longer than a breath or two. At the horn the mug falls and lies where he stood.
import type { Vec3 } from '../../shared/types.ts';
import { areas } from '../../../content/missions/01-quiet-hours/places.ts';
import { sizeOf } from './people.ts';
import { clamp, face, type Frame } from './score.ts';

const FRIDGE: Vec3 = [3523.44, -25.36, -290.86], ROUND = 13;
const ease = (from: number, to: number, t: number) => { const k = clamp((t - from) / (to - from)); return k * k * (3 - 2 * k); };
/** 0 at the hip, 1 at the mouth, `lasts` seconds from start to end. The arm goes up slower than it wants to: it is hot. */
const lifts = (t: number, lasts: number) => ease(0, 0.9, t) * (1 - ease(lasts - 0.8, lasts, t));
/** What he does so many seconds after the dogs: how far he has turned to the window, and how far the mug is up. */
export function morning(dogs: number): { window: number; mug: number } {
  if (dogs < 0) return { window: 0, mug: 0 };
  // They have hardly begun when he looks. He says it to whoever is there, half turned.
  if (dogs < 4) return { window: ease(0.4, 2.2, dogs), mug: 0 };
  const t = (dogs - 4) % ROUND, first = dogs < 4 + ROUND;
  return { window: first && t < 7.4 ? 1 - 0.45 * ease(0, 1.4, t) - 0.55 * ease(5.6, 7.4, t) : ease(7.4, 9.2, t) * (1 - ease(11, 12.8, t)), mug: lifts(t - 2.2, 3.2) };
}

/** Which way he stands, half way between the open door and the room, and where the mug is, as he sees it. */
function stands(at: Vec3, dogs: number) {
  const { window, mug } = morning(dogs), inside = face(at, FRIDGE) + 0.55, out = face(at, areas.balcony.center), k = sizeOf('person:mate');
  return { mug, yaw: inside + Math.atan2(Math.sin(out - inside), Math.cos(out - inside)) * window * 0.8, own: [0.2 - 0.16 * mug, (1.02 + 0.63 * mug) * k, (-0.33 + 0.105 * mug) * k] as Vec3 };
}
export function roommate(f: Frame) {
  const note = f.notes.find((n) => n.key === 'person:mate'), dogs = f.age('moment/dogs');
  if (!note) return;
  if (f.id !== 'home') {
    const t = f.age('horn');
    if (t < 0 || !f.is('run')) return;
    const { yaw, own } = stands(areas.mate.center, dogs < 0 ? -1 : dogs - t), floor = areas.mate.center[1] + 0.04, [x, y, z] = f.at(areas.mate.center, ...own, yaw);
    f.put('mate/mug', 'tinMug', [x, Math.max(floor, y - 4.9 * t * t), z], { yaw, roll: Math.min(1.57, t * 4), far: 20 });
    return;
  }
  // On the way somewhere he belongs to the mission.
  if (note.pose !== 'wait' && note.pose !== 'stand') return;
  // A body turns a ninth of a second after its note, and the mug stays in the hand.
  // Whom he speaks to he looks at, for as long as it takes to say it.
  const me = f.s.players[0]?.position, says = me ? f.age('home/mate') : -1, turns = ease(0, 0.7, says) * (1 - ease(2.6, 3.8, says));
  const turned = (yaw: number) => (says < 0 || !me ? yaw : yaw + Math.atan2(Math.sin(face(note.position, me) - yaw), Math.cos(face(note.position, me) - yaw)) * turns * 0.85);
  const { yaw: before, mug, own } = stands(note.position, dogs), yaw = turned(before), late = stands(note.position, dogs < 0 ? dogs : Math.max(0, dogs - 0.11)).yaw + yaw - before;
  note.yaw = yaw;
  // `hark` lifts the head, as one does for the last of the tea.
  note.pose = mug > 0.6 ? 'hark' : 'stand';
  note.rightHand = f.at(note.position, own[0] + 0.07, own[1] + 0.04, own[2] + 0.02, yaw);
  f.put('mate/mug', 'tinMug', f.at(note.position, ...own, late), { yaw: late, pitch: 0.75 * ease(0.75, 1, mug), far: 20 });
}
