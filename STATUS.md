state: done
step: merged with `build` of December 24 (52c317e) and moved onto its base; one decision for a person under Open

## Take over
New files only, nothing of anybody else's is changed on this branch.

**The bosses**, `src/sim/bosses/`
- `basis.ts`: what they all have in common. Tell, blow, opening, wounds, phases, ways to end, save, late joiner.
- `archivist.ts` for 12, `rider.ts` with `ride.ts` for 15, `herald.ts` for 8, `champion.ts` as a study. The author of 4 has a design of their own by now (`04-new-year/CHAMPION.md`), and that is the one that counts.
- `README.md`: how a mission calls them, all signals, how to make another one, for the Quartermaster of `dine-in` for instance. `STUDY.md`: what came from where. `CHAMPION.md`: for the author of 4.

**New since the merge**
- **Control.** Whatever throws a player goes through `mayControl()`, `reach()` and `took()`: one thing at a time, 20 s apart, together with nets, hooks, dogs and grabs. A boss still wounds as often as he likes. He begins nothing against somebody who is held, and while he raises his arm nobody else may seize that player. None of the bosses pulls, blinds or holds anybody.
- **Warnings** by the factors of `pressure.ts`: 1.4 on easy, 0.7 on hard, never under 14 ticks.
- **Armour** by `armour.ts`. After the first wound his helmet is gone for the engine as well, not only in the picture.
- **Director** (`quiet.ts`). While somebody within 70 m fights a boss, the director sends nobody of his own, and for 8 s after the end. What an author sends, what has been announced already and a horn that is blown to its end still come. The boss is noted as an encounter, so the next one is something else.
- **Escort** (`escort.ts`), a band with the plan `escort`: porters with tall shields between him and the nearest player, spearmen at the sides. Off unless a mission asks for it: `escort: true` for the Herald, `escort(b)` in a boss of your own.

**Tests and yards**
- `tests/sim/boss-*.test.ts`, with `boss-rules.test.ts` for everything they share with the army; helpers `boss-ring.ts` and `boss-yard.ts`; two measures to run by hand, `boss-cost.ts` and `boss-fair.ts`.
- `content/missions/yard/bosses.ts`: five yards on the real map.

**Patches**, `src/sim/bosses/hooks/*.patch`: five changes in files that are not mine. None is applied here, none needs another, all five fit `build` at 52c317e.

## Tested
All after the merge.
- `npx tsc --noEmit`: only the error in `c-pilot.ts` that `build` has too.
- `tests/sim`: 429 tests pass, 82 of them about the bosses, none skipped. In a clean checkout with all five patches those 82 and the tests of missions 8, 12 and 15, 110 in all, pass too.
- `tests/missions` with all five patches: 275 pass, 6 fail. On `build` alone the same six fail. They are the cues without a description in 1, 3 and 4, and three others by their names: the falling floor for four players, "nobody starts with a gun", and the late joiner at the tower.
- **Cost**, 300 awake men, 4 players: whole tick 1.30 ms with nobody, 1.24 to 1.32 with one of them, which is the noise of this machine. He alone takes 0.03 to 0.04 ms on average, at worst 0.40. In a saved game 1.5 to 1.7 KB. The escort was not measured on its own; it is two to six ordinary men in a band.
- **Lab with the patches**, 2 seeds, `build` → patched: mission 8 23/23 → 23/23, mission 12 22/23 → 22/23 (the same sitter gets stuck in "quiet" on both), mission 15 20/23 → 20/23 (three get stuck in "officers" on both). No finding of a new kind that stops a game; what differs is men walking on the spot or standing in one another, one to three games each, on both sides.
- **`npm run lab -- all`**: `build` against the branch with all five patches: 81 of 227 games each, 273 and 276 minutes of play. The two tables are the same line for line, finished games and problems. The time was not enough for the others, and three to ten games a mission are few. Afterwards I changed only the rider and the patch for 15, and played 15 again on its own (above).
- **What the lab's games show of the bosses**, one game each, looked at by signals. Mission 8: the Herald is fought to his end by the `control` and the `runner`. Mission 12: both get past the Archivist with two blows and no wound, so there only the tests speak for his second and third phase. Mission 15: a `pair` beats the captain, the `control` wounds him twice and then walks on without beating him, and one `runner` gets stuck before he comes, as on `build`.
- **How long they last**, `boss-fair.ts`, flat ground, regular: all fights won, nobody went down. Median seconds for one / two / three / four players: Archivist 7/7/6/6, rider 12/10/9/9, Herald 7/4/3/3, Herald with an escort 12/6/5/4, study 14/13/10/10.

## Pictures, please
After `hooks/yards.patch`, at `?mission=yard-…`:
1. `yard-archivist`: the first lift of his head, and the raised staff, from 8 m. Can it be read in that light? This decides the whole fight.
2. `yard-rider`: a film of one pass from the front, from `rider/tell/pass` until the wheel. Does she gather herself visibly, and does the line look like a line?
3. `yard-herald` and `yard-escort`, the same 20 s of each: does one see at once that the shields stop the bullets, and which side is open? This decides the question under Open.
4. `yard-herald`: the light standing still for a second beside a player. Does anybody see it? There is no picture for it in the yard yet, see below.
5. Any of them after `wound/1` and `wound/2`: is the missing helmet seen, and the limp?

## Needs from others
- **Whoever owns `content/missions/index.ts`:** `yards.patch`, five lines. Without it nobody can open the yards.
- **Whoever owns `src/sim/combat.ts`:** `wounds.patch`. It stops a boss at his next wound inside `wound()`. Without it the basis repairs it, but a death can already have gone out to the clients.
- **Whoever owns the director:** nothing to change, only to know. `quiet.ts` raises `director.next`, `acts.nextIdea` and, in a rest, `acts.restUntil` while a boss is fought, and calls `note()` once with `boss/<name>`. If those fields get another meaning, it has to follow. `calmUntil` was no use for it, because it holds back what authors send as well.
- **Whoever owns `src/sim/bands.ts`:** nothing urgent. Until a band has formed, `bandStrikes()` lets everybody within 8 m strike without asking the plan. A porter then throws his shield in his first second. The escort gets round it with `a.delay`.
- **Authors of 12, 15 and 8:** the patch for your mission, if you want him. Each also changes what your own test says, because the fight is another one.
- **Client:** sounds and pictures for the signals in bold in `src/sim/bosses/README.md`. The Archivist and the rider cannot be played fairly without sound: chain, breath, book, hooves and whistle *are* the tells. Also the light prop `spot` in `yard-herald`.
- **`content/missions/12-quiet-floor/places.ts`:** `tests/missions/c-pilot.ts` still imports `soundSources` from it, and it is not exported any more. One type error. It was so before this branch.

## Open
- **To decide: should they stay this quick to kill?** On open ground a good shot finishes them in 3 to 14 s and hardly sees the phases. That follows from "guns stay as deadly as they are" together with "never more health", and I kept both. The escort is something visible that stops bullets. For one player it makes the Herald last 12 s instead of 7. For two or more it changes one or two seconds, because they stand on different sides of him. So it is no answer for a full team; the place he stands in does more. It is off until somebody has compared the two yards.
- **Not judged: whether any of this is fun**, how it looks, how it sounds, how it feels under a thumb. Test players show that it works and can be won, nothing else. The ones in `boss-fair.ts` know where to stand and do not panic, so "nobody went down" may simply mean that it is too easy.
- In mission 12 one can still go past the Archivist without fighting him, and in 15 a player who strays for minutes may never meet the captain. Walking into the ground of the next act also ends his act, by the rule of `acts`. If he has to be beaten, the next act needs `enter: 'done'`.
- The rider does not reach upper floors. He sends dogs if he has a kennel.
- The escort is for bosses on foot. It has been tried with the Herald and with a plain test boss, not with the Archivist, whose fight is about being alone with him in the dark.
- The study rests on excerpts from a search and on general knowledge. No page could be opened here, and no timing in another game was measured. `STUDY.md` says which is which.
- The yards were walked by test players and never seen by a person.
- The ways to win by wit are each proved by a test. Whether anybody finds them unasked is unknown.
