import { face, type Score } from '../score.ts';

// Wait for an explicit performance phase. Neither a theatre entrance nor
// seeing the boss from the gallery should start the play.
export const performance: Score = (f) => {
  if (f.s.bossPhase === 'play' || f.s.bossPhase === 'terms') {
    const lectern = f.at('lectern'),
      audience = f.at('house');
    if (Number.isFinite(lectern[0]) && Number.isFinite(audience[0])) {
      const yaw = face(lectern, audience);
      f.actor('herald', 'herald', lectern, 'read', yaw);
      f.put('script', 'paper', f.at(lectern, 0, 1.29, -0.46, yaw), { yaw, pitch: -0.52 });
      f.light('footlight', f.at(lectern, 0, 0.28, -1.21, yaw), 265, 5);
      if (f.s.bossPhase === 'play') {
        for (const s of [-1, 1]) {
          const at = f.at(s === 1 ? 'trapEast' : 'trapWest');
          if (!Number.isFinite(at[0])) continue;
          f.route(
            'player' + s,
            s === 1 ? 'prisoner' : 'owner',
            at,
            f.at(lectern, 1.65 * s, 0, 0.62, yaw),
            f.elapsed / 5,
          );
        }
      }
    }
  }
  for (const p of f.s.props ?? [])
    if (p.active && p.id.startsWith('fly/')) f.put(p.id, 'rope', p.position, { roll: 0.09 * Math.sin(2.1 * f.t) });
};
