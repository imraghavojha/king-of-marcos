import type { SimEvent } from '../../src/shared/types.ts';
import { WEAPON_STATS } from '../../src/shared/weapons.ts';
import type { Game } from '../../src/sim/index.ts';

// A supply is what the host actually handed over, after caps and sharing.
// New weapons, recoveries and checkpoint refills are separate from those grants.
export function ammunition(game: Game) {
  const seats = game.s.players.map(({ id }) => ({
    id, fired: 0, supplied: 0, gunsTaken: 0, emptied: 0, left: 0,
    dry: 0, streak: 0, longest: 0, low: 0,
  }));
  function sample(events: readonly SimEvent[], initial = false) {
    const { players, kit } = game.s;
    for (let i = 0; i < players.length; i++) {
      const p = players[i], k = kit[i], seat = seats[i];
      seat.left = 0;
      let magazines = 0, guns = 0;
      if (!p.unarmed) for (let j = 0; j < k.guns.length; j++) {
        const w = WEAPON_STATS[k.guns[j]];
        if (!w.reload.length || (j !== k.slot && k.clips[j] < 0)) continue;
        const n = j === k.slot ? p.ammo + p.reserve : k.clips[j] + k.spare[j];
        seat.left += n;
        magazines += n / w.magazine;
        guns++;
      }
      for (const e of events) {
        if (e.type === 'supply' && e.player === p.id && e.reward === 'ammo') seat.supplied += e.amount;
        if (e.type === 'pickup' && e.player === p.id && WEAPON_STATS[e.weapon].reload.length) seat.gunsTaken++;
        if (e.type === 'shot' && e.shooter === p.id && WEAPON_STATS[e.weapon].reload.length) {
          seat.fired++;
          if (p.weapon === e.weapon && !p.ammo && !p.reserve) seat.emptied++;
        }
      }
      // Don't charge an unarmed opening, a borrowed downed pistol or a drive to scarcity.
      const armed = !initial && guns && p.health > 0 && p.vehicle === null;
      if (armed && magazines < 1) seat.low++;
      if (armed && !seat.left) {
        seat.dry++;
        seat.longest = Math.max(seat.longest, ++seat.streak);
      } else seat.streak = 0;
    }
  }
  sample([], true);
  const seconds = (n: number) => +(n / 30).toFixed(2);
  return {
    sample,
    report: () => seats.map(({ dry, longest, streak, low, ...rest }) => ({
      ...rest, drySeconds: seconds(dry), longestDry: seconds(longest), belowMagazineSeconds: seconds(low),
    })),
  };
}
