import type { FirstDay } from '../../../../content/missions/16-first-day/index.ts';
import type { Frame } from '../score.ts';
import { clamp, face } from '../score.ts';

/** Earlier scenes come back through their people and the things they
 * handle. Read the immutable mission variant even after a late join. */
export function homecoming(f: Frame) {
  const saved = (f.m as Partial<FirstDay>).homecoming;
  if (!saved) return;
  const cast = saved.freed ?? {};
  const officers = Object.values(saved.captains ?? {}).filter((x) => x === 'paroled').length;
  if (f.is('Catch the west line', 'Bring the standard east') && saved.captains?.orsola === 'paroled') {
    const p = f.at('westRail', -0.87, 0, -0.66);
    f.actor('outrider', 'prisoner', p, 'pull', face(p, f.at('eastRail')));
    f.put('reins', 'rope', f.at(p, 0.4, 0.98, -0.06), { roll: 1.31 });
    f.put('parole', 'band', f.at(p, 0.18, 1.1), { size: 0.59 });
  }
  if (f.is('Hold the rope') && officers) {
    // Every returned commander takes a turn on the back line.
    const progress = f.s.objective?.progress ?? 0;
    for (let i = 0; i < officers; i++) {
      const p = f.at('westRail', 0.5 + 1.57 * i, 0, -0.58 - i * 0.21);
      f.actor('detail' + i, 'prisoner', p, progress < 0.7 ? 'pull' : 'wait', face(p, f.at('crack')));
      f.put('parole' + i, 'band', f.at(p, 0.17, 1.04), { size: 0.6 });
    }
  }
  if (cast.court && f.is('Take him down alive', 'Circle to the east')) {
    const boy = f.s.people?.find((p) => p.id === 'boy');
    const p = f.has('hill/relief') && boy ? boy.position : f.at('south');
    for (const side of [-1, 1])
      f.actor(
        'crew' + side,
        'prisoner',
        f.at(p, side * 1.21),
        f.has('hill/relief') ? 'walk' : 'wave',
        f.has('hill/relief') ? face(p, f.at('shelter')) : 0.35,
        { ground: true },
      );
  }
  if (!f.from('Go back downstairs')) return;
  if (!f.from('Make room')) {
    if (cast.kitchen) {
      const p = f.at('booth', -1.87, 0, -0.8);
      f.actor('breakfast', 'cook', p, 'work', -1.52, { ground: true });
      f.put('parcel', 'meal', f.at(p, 0.43, 1.08), { yaw: 0.4 });
    }
    if (cast.stadium) {
      const p = f.at('shelter', -1.9);
      f.actor('groundsman', 'mechanic', p, 'work', -1.5, { ground: true });
      f.put('toolcase', 'case', f.at(p, 0.5), { ground: true });
    }
    if (saved.bus === 'relief') {
      f.put('spareChair', 'wheelchair', f.at('booth', 1.34, 0, -1.14), { ground: true, yaw: -1.4 });
    }
    if (saved.car === 'home')
      for (const v of f.s.vehicles) {
        if (v.kind === 'sedan') f.put('lastCan', 'can', f.at(v.position, 0, 1, 1.75), {});
      }
    if (cast.square) {
      const p = f.at('rack', -1.33);
      f.actor('witness', 'prisoner', p, 'read', -1.45);
      f.put('testimony', 'paper', f.at(p, 0.29, 1.19), { pitch: 0.58 });
    }
  }
  if (!f.is('Make room', 'complete')) return;
  // The front row faces the board. Keep the aisle and the window seat
  // empty for the player and the student from the coach.
  const yaw = -1.438;
  f.put('lesson', 'firstLesson', 'whiteboard', { yaw });
  f.light('morningWindow', f.at('windowSeat', -0.7, 1.82, -0.86), 430, 4.2, 0xffdfaa);
  if (cast.court) f.actor('scorer', 'prisoner', 'courtDesk', 'sit', yaw);
  if (cast.river) f.actor('swimmer', 'neighbour', 'riverDesk', 'sit', yaw);
  if (cast.theatre) {
    f.actor('actor', 'owner', 'actorDesk', 'sit', yaw);
    f.put('mask', 'mask', f.at('actorDesk', 0.18, 0.71, 0.19), { pitch: -1.44, size: 0.51 });
  }
  if (cast.square) f.actor('reader201', 'student', 'pressDesk', 'sit', yaw);
  if (cast.binder) {
    f.actor('binder', 'scribe', 'libraryDesk', 'sit', yaw);
    f.put('copy', 'ledger', f.at('libraryDesk', 0.19, 0.71, 0.08), { yaw, size: 0.67 });
  }
  // The final page opens as the new student takes her place.
  const t = clamp(f.age('class/bag-under-chair') * 0.86);
  const page = f.at('windowSeat', 0.23, 0.714, 0.1);
  f.put('newBook', 'ledger', page, { yaw, size: 0.71 });
  f.put('newLeaf', 'cover', f.at(page, 0, 0.048), { yaw, roll: 3.1 * t, size: 0.71 });
  if (f.has('sky/thread')) {
    f.light('thinBlue', f.at(page, 0, 0.43), 52, 1.7, 0x82e8ff);
    f.put('threadBookmark', 'quill', f.at(page, 0, 0.063), { roll: 1.51, size: 0.55 });
  }
}
