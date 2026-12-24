state: done
step: 5 of 5; one decision for a person under Open

## Take over
New files only, nothing of anybody else's is changed.
- `src/sim/bosses/`: `basis.ts` (common basis), `archivist.ts`, `rider.ts` with `ride.ts`, `herald.ts`, `champion.ts` (a study, not for mission 4 as it is). `README.md` says how a mission calls them and how to make another one, for the Quartermaster of `dine-in` for instance. `STUDY.md` says what came from where. `CHAMPION.md` is for the author of mission 4.
- `tests/sim/boss-*.test.ts` with `boss-ring.ts` and `boss-yard.ts`; two measures to run by hand, `boss-cost.ts` and `boss-fair.ts`.
- `content/missions/yard/bosses.ts`: four yards on the real map.
- `src/sim/bosses/hooks/*.patch`: five changes in files that are not mine. None is applied on this branch. None needs another.

## Tested
- `npx tsc --noEmit`: only the error in `c-pilot.ts` that was there before.
- `tests/sim`: 388 tests pass, 69 of them about the bosses, none skipped.
- A clean checkout with all five patches: the 69, and the tests of missions 8, 12 and 15 as the patches change them, 95 in all, pass. All of `tests/missions`: 265 pass and 18 fail, and it is the same 18 without the patches and without this branch.
- **Cost**, 300 awake men, 4 players. The whole tick: mean 1.29 ms before, 1.34 after without a boss, which is the noise of this machine. `boss-cost.ts`: 1.22 with nobody, 1.17 to 1.23 with one of them. He alone takes 0.03 to 0.04 ms on average, at worst 0.29. In a saved game he takes 1.5 to 1.7 KB.
- **`npm run lab -- all`**, branch without patches. Before: 124 of 220 games, 480 minutes of play. After: 83 of 220, 322 minutes. There was no time for the rest, and three or four games a mission are few. No mission shows a kind of problem that it did not show before. That was to be expected: no mission calls a boss yet.
- **Lab with the patches**, 12 players, 2 seeds, before → after: mission 8 23/23 → 23/23, mission 12 18/23 → 18/23 with the same six findings, mission 15 22/23 → 20/21 with the same two findings (two games fewer for lack of time).
- **What the lab does not show:** I looked at which signals came in the control's games. In 8 the Herald is played to his end, in 15 the rider as well. In 12 the player slips past after one blow, so there only the tests speak for the second and third phase. In 15 the one `runner` I looked at never met the captain.
- **How long they last**, `boss-fair.ts`, 12 fights for every boss, difficulty and number of players, on flat ground: all won, nobody went down, 3 to 14 s. See Open.

## Pictures, please
After `hooks/yards.patch`, at `?mission=yard-…`:
1. `yard-archivist`: the first lift of his head, and the raised staff, from 8 m. Can it be read in that light? This decides the whole fight.
2. `yard-rider`: a film of one pass from the front, from `rider/tell/pass` until the wheel. Does she gather herself visibly, and does the line look like a line?
3. `yard-herald`: the light standing still for a second beside a player. Does anybody see it? There is no picture for it in the yard yet, see below.
4. Any of them after `wound/1` and `wound/2`: is the missing helmet seen, and the limp?

## Needs from others
- **Whoever owns `content/missions/index.ts`:** `yards.patch`, four lines. Without it nobody can open the yards.
- **Whoever owns `src/sim/combat.ts`:** `wounds.patch`. It stops a boss at his next wound inside `wound()`. Without it the basis repairs it, but a death can already have gone out to the clients.
- **Authors of 12, 15 and 8:** the patch for your mission, if you want him. Each also changes what your own test says, because the fight is another one.
- **Client:** sounds and pictures for the signals in bold in `src/sim/bosses/README.md`. The Archivist and the rider cannot be played fairly without sound: chain, breath, book, hooves and whistle *are* the tells. Also the light prop `spot` in `yard-herald`.
- **`content/missions/12-quiet-floor/places.ts`:** `tests/missions/c-pilot.ts` still imports `soundSources` from it, and it is not exported any more. One type error, and no scripted player for 11 in the lab. It was so before this branch.

## Open
- **To decide: how long they last.** On open ground a good shot finishes every one of them in 3 to 14 s and hardly sees the phases (table in `src/sim/bosses/README.md`). That follows from "guns stay as deadly as they are" together with "never more health". I kept both. I had tried a guard that turns every bullet until his first move in each phase, and took it out again because it breaks the first rule and nothing on the screen would explain it. What remains is the place he stands in, or something he visibly holds.
- **Not judged: whether any of this is fun**, how it looks, how it sounds, how it feels under a thumb. Test players show that it works and that it can be won, nothing else. The ones in `boss-fair.ts` know where to stand and do not panic, so "nobody went down" does not mean it is easy for people. It may mean that it is too easy.
- The study rests on excerpts from a search and on general knowledge. No page could be opened here, and no timing in another game was measured. `STUDY.md` says which is which.
- The rider does not reach upper floors. He sends dogs if he has a kennel.
- The yards were walked by test players and never seen by a person.
- The ways to win by wit are each proved by a test. Whether anybody finds them unasked is unknown.
