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
  if (unit === 'boss') {
    const name = BOSSES[(a.look[i] & 1023) % BOSSES.length];
    if (phase === 'trial' && name === 'pilgrimCaptain') return 'sit';
    if (phase === 'play' && name === 'herald') return 'talk';
    if (phase === 'act/two' && name === 'herald') return 'guard';
    if (phase === 'king/passage' && name === 'king' && (f.s.objective?.progress ?? 0) < 1) return 'work';
    if (phase === 'king/guard' && name === 'king') return 'guard';
    if (phase === 'supper' && name === 'quartermaster') return f.has('guards/eat') ? 'eat' : 'sit';
  } else if (phase === 'play' && pose === 6) return f.has('house/laugh') ? 'cheer' : 'sit';
  else if (phase === 'trial' && pose === 6) return 'guard';
  else if (phase === 'act/three' && pose === 6) return 'guard';
  else if (f.is('Sit out the interval') && pose === 6) return f.has('house/restless') && i % 4 === 1 ? 'cheer' : 'sit';
  else if (f.is('Break up the trial') && f.has('crowd/roar') && pose === 6) return i % 3 === 0 ? 'cheer' : 'guard';
  else if (f.is('Bar the loading door') && pose === 3 && i % 3 === 0) return 'talk';
  else if (f.is('Look at the dam') && pose === 3 && i % 10 === 0) return 'work';
  else if (f.is('Watch the roll call') && pose === 2) return f.has('host/recall') && i % 2 === 0 ? 'talk' : 'eat';
  else if (f.is('Watch the roll call') && unit === 'priest' && pose === 4)
    return f.has('rollcall/names') ? 'talk' : 'work';
  else if (f.is('Watch the west stand') && pose === 6 && i % 8 === 0) return 'cheer';
  else if (f.is('Hold down the buzzer') && pose === 3 && f.has('host/listens')) return 'kneel';
}
