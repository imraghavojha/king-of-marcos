import { face, type Score } from '../score.ts';

export const epiphany: Score = (f) => {
  if (f.s.bossPhase !== 'trial' && f.s.bossPhase !== 'release') return;
  const bench = f.at('bench'),
    witness = f.at('witness'),
    escape = f.at('refuge');
  if (!Number.isFinite(bench[0]) || !Number.isFinite(witness[0])) return;
  const yaw = face(bench, witness);
  f.put('bench', 'table', bench, { yaw });
  f.put('record', 'ledger', f.at(bench, 0, 0.812, 0, yaw), { yaw });
  if (f.s.bossPhase === 'trial') {
    const position = f.at(bench, 0, 0, 0.65, yaw);
    f.actor('herald', 'herald', position, 'read', yaw);
    f.put('charges', 'paper', f.at(position, 0, 1.28, -0.47, yaw), { yaw, pitch: -0.49 });
    f.actor('witness', 'owner', witness, 'hide', yaw + Math.PI);
    f.put('manacles', 'chain', f.at(witness, 0, 0.62), { roll: 1.64, size: 0.39 });
  } else if (Number.isFinite(escape[0])) f.route('witness', 'owner', witness, escape, f.elapsed / 5, 'run');
};
