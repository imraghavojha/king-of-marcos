import type { Frame } from './score.ts';
import type { CrowdPose } from '../characters/army/index.ts';
import { UNITS } from '../../shared/constants.ts';
import { BOSSES } from '../../shared/look.ts';
/** Only direct named performances and passive groups. Never take a hostile
 * slot away from its actual combat, movement or death animation. */
export function direction(f: Frame, i: number): keyof typeof CrowdPose | undefined {
  const a = f.s.soldiers,
    phase = f.s.bossPhase,
    unit = UNITS[a.unit[i]],
    pose = a.pose?.[i];
  // Wave reactions through the seats. Stable ids also work after a reorder.
  const id = a.id[i];
  if (unit === 'boss') {
    const name = BOSSES[(a.look[i] & 1023) % BOSSES.length];
    if (phase === 'trial' && name === 'pilgrimCaptain') return 'sit';
    if ((phase === 'play' || f.is('Play the part')) && name === 'herald') {
      if (f.recent('house/laugh', 2.3)) return 'cheer';
      if (f.elapsed > 32.6 && f.elapsed < 37) return 'guard';
      return 'talk';
    }
    if ((phase === 'act/two' || phase === 'act/bridge') && name === 'herald') return phase === 'act/two' ? 'guard' : 'talk';
    if (phase === 'king/passage' && name === 'king' && (f.s.objective?.progress ?? 0) < 1) return 'work';
    if (phase === 'king/guard' && name === 'king')
      return f.s.weaponsLowered && !f.recent('king/parry', 2) ? 'talk' : 'guard';
    if (phase === 'supper' && name === 'quartermaster') return f.has('guards/eat') ? 'eat' : 'sit';
  } else if (phase === 'act/curtain' && pose === 6) return id % 3 ? 'guard' : 'talk';
  else if (phase === 'play' && pose === 6) {
    const reaction = f.age('house/laugh') - (id % 12) * 0.092;
    return reaction > 0 && reaction < 1.9 + (id % 4) * 0.42 ? 'cheer' : 'sit';
  } else if (phase === 'trial' && pose === 6) {
    const turn = f.age('trial/lamp') - (id % 23) * 0.071;
    return turn > 0 && turn < 3.6 && id % 4 === 0 ? 'talk' : 'guard';
  } else if (phase === 'act/three' && pose === 6) return 'guard';
  else if (f.is('Sit out the interval') && pose === 6) return f.has('house/restless') && i % 4 === 1 ? 'cheer' : 'sit';
  else if (f.is('Break up the trial') && f.has('crowd/roar') && pose === 6)
    return f.age('crowd/roar') > (id % 19) * 0.045 && id % 3 === 0 ? 'cheer' : 'guard';
  else if (f.is('Bar the loading door') && pose === 3 && i % 3 === 0) return 'talk';
  else if (f.is('Look at the dam') && pose === 3 && i % 10 === 0) return 'work';
  else if (f.is('Watch the roll call') && pose === 2) return f.has('host/recall') && i % 2 === 0 ? 'talk' : 'eat';
  else if (f.is('Watch the roll call') && unit === 'priest' && pose === 4)
    return f.has('rollcall/names') ? 'talk' : 'work';
  else if (f.is('Watch the west stand') && pose === 6 && f.has('bank/westLow')) {
    const stand = f.age('bank/westLow') - (id % 22) * 0.055;
    return stand > 0 && stand < 4 + (id % 4) * 0.63 ? 'cheer' : 'sit';
  } else if (f.is('Hold down the buzzer') && pose === 3 && f.has('host/listens')) return 'kneel';
}
