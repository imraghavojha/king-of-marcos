# Gladiator

You are caught, and the army has a stadium. See [PLAN.md](PLAN.md) for the map, the rounds and the ways it can break.

- `places.ts`: the bowl in its own metres, the acts' ground, the seats, the cell doors.
- `crowd.ts`: seven blocks of spectators, what each of them likes, what they throw, how they turn.
- `evening.ts`: the rounds, the break-out, and everything that can happen out of order. It runs every tick in all four acts.
- `camp.ts`: the ring, everything around it, and what of it stops you.
- `moment.ts`: the tower and the mast. `src/client/stage/bowl/tower.ts` draws them.
- `lines.ts`: the herald and the few others who speak.

Memory lives in the saved counters. `fav/0` to `fav/6` is the crowd, `round` the fight, `broken` the tick the evening stopped being a show, `cause` why.

`tools/heavy.sh node --experimental-strip-types --no-warnings tests/missions/gladiator-runs.ts all` plays it with eleven kinds of player, `coop` with parties, `gladiator-moment.ts` plays only the tower. `sh tests/missions/gladiator-copy.sh` makes a frozen copy to film in; there seed 777 starts at the tower. `node tests/missions/gladiator-film.mjs driver` records one of them in the real client, silently.
