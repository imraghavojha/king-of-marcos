import { face, type Score } from '../score.ts';
export const officeHours: Score = (f) => {
  if (f.active('wheel/chain')) f.put('axle', 'chain', f.at('wheel/chain', 0, 0.76), { roll: 1.56 });
  if (f.active('sheet') || f.is('Collect the white sheet')) {
    const torn = f.is('Recover the fallen standard'),
      cloth = f.at('sheet', 0, torn ? 0.51 : 1.37);
    f.put('white', 'sheet', cloth, { roll: torn ? 0.57 : 0.065 * Math.sin(f.t * 2.4) });
    f.put('staff', 'pole', f.at('sheet', -0.92), { size: 0.63, roll: torn ? 0.36 : 0 });
    if (f.active('sheet')) {
      for (const s of [-1, 1])
        f.actor('bearer' + s, s > 0 ? 'prisoner' : 'student', f.at('sheet', s * 0.83, 0, 0.39), 'read');
      if (f.has('cloth/opens'))
        for (let i = 0; i < 3; i++)
          f.actor('released' + i, i % 2 ? 'student' : 'roommate', f.at('sheet', i - 1, 0, 2 + i * 0.6), 'walk');
    }
  }
  if (f.is('Turn the trebuchets'))
    for (const aim of ['west', 'north', 'east']) {
      const wall = aim + 'Wall',
        cast = aim + 'Cast',
        yaw = face(f.at(cast), f.at(wall));
      if (f.has('wall/' + aim)) continue;
      if (f.has('powder/' + aim)) {
        f.put(aim, 'crate', wall);
        f.put(aim + 'fuse', 'fuse', f.at(wall, 0, 0.611), { size: 0.57 });
        if (f.recent('powder/hiss', 6)) f.light(aim + 'spark', f.at(wall, 0, 0.75), 73, 3);
      } else
        for (const s of [-1, 1])
          f.put(aim + s, 'rope', f.at(cast, s * (f.has('rope/' + aim) ? 0.08 : 0.4), 0.76, -1, yaw), {
            yaw,
            pitch: -1.18,
          });
    }
  const bare = f.has('quad/four-empty-poles') || f.is('complete');
  if (f.from('Face the remaining captains'))
    for (let i = 0; i < 4; i++)
      f.put('standard' + i, bare ? 'pole' : 'flag', f.at('upper', i * 2 - 3, 0, -1.6), {
        yaw: 0.14 * Math.sin(f.t + i),
      });
};
