# Gladiator

You are caught, and the army has a stadium. See [PLAN.md](PLAN.md) for the map, the rounds and the ways it can break.

- `places.ts`: the bowl in its own metres, the acts' ground, the seats, the cell doors.
- `crowd.ts`: seven blocks of spectators, what each of them likes, what they throw, how they turn.
- `evening.ts`: the rounds, the break-out, and everything that can happen out of order. It runs every tick in all four acts.
- `champion.ts`: round four. [CHAMPION.md](CHAMPION.md) is the design. Hits decide a phase, his health only shows how many are left.
- `king.ts`: what happens to whoever reaches the box, and what he does about it later.
- `camp.ts`: the ring, everything around it, and what of it stops you.
- `moment.ts`: the tower and the mast. `src/client/stage/bowl/tower.ts` draws them.
- `lines.ts`: the herald and the few others who speak.

Memory lives in the saved counters. `fav/0` to `fav/6` is the crowd, `round` the fight, `broken` the tick the evening stopped being a show, `cause` why.

`tools/heavy.sh node --experimental-strip-types --no-warnings tests/missions/gladiator-runs.ts all` plays it with eleven kinds of player, `coop` with parties, `gladiator-moment.ts` plays only the tower. `sh tests/missions/gladiator-copy.sh` makes a frozen copy to film in; there seed 777 starts at the tower. `node tests/missions/gladiator-film.mjs driver` records one of them in the real client, silently.

**Fair.** `fair()` in evening.ts: after a blow from somebody out of sight nobody strikes for 2.5 s and nobody shoots for 4 s. After a heavy one 1.3 s. In the first rounds part of each blow is given back. Measured with tests that count hits from behind, not with a feeling: before, a fighter went down 15.6 times in ten minutes, now 5 to 6.

**Plate** has to take back everything a blow does, not only the health: `stun`, `flinch`, `panic` and `morale`. Any of the four stops him where he stands.
