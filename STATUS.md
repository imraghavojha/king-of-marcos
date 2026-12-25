state: handoff
step: mission 3, `roof` mended and three acts done; everything for the next session is in docs/handoff/dine-in.md

## For Soldiers
For "the men at the supper react when the sign comes through the roof".

**Build on these three:** `7a2dfc7a`, `8cb8aef7` (repairs the test of the first) and **`d7b40bd3`**. `roof` now lasts 3.5 s: `T.roof` 3.7 as before, `T.through` 6 → **7.2**, `T.hangs` 6.7 → **7.9**. `T.tears` and `T.down` are as they were. Only the times above it in `sign.ts` have changed, not a line of `signTick()`. Please take the times from `T`, never as numbers.

**a) Nobody builds the same thing here.** I have no open changes in `signTick()` or `dazed()`, and I leave both alone until your patch is there.

**b) The captain is `eater3`**, a man-at-arms at room(-5.5, -4.5), and the one who pulls him down is `eater4`, a spearman 1.8 m beside him. Nobody in the hall has a rank, so give him one if you like. Those two sit beyond the hole for somebody who stands where the moment puts him (`clear` in `index.ts`), so one sees them behind the falling sign and not in front of it. **Not the Quartermaster.** He stays the one who does not flinch: 8 s after `T.hangs` he has them count off, and that only works if he has kept his head. If `eater3` is dead or gone: `eater2`, pulled down by `eater5`, 1.3 m beside him.

**c) What must not happen in those three seconds**
1. **No word and no shout.** From `T.roof` - 0.3 to `YET` (`T.tears` - 1.4) nobody in this mission speaks, on purpose (`picture()` in `voice.ts`). "Off the table!" comes 0.7 s after the sign has started, long before. Gasps and the noise of bodies are welcome.
2. **Nobody becomes a fighter.** The one who draws keeps `passive` at 1, has no target, and gets no `wind`. No shot either: until "Where's three?" there is none in the hall. And **nobody within 8 m of a player gets pose 0**, not for a tick: that is "awake" for the lab's player, who then fights and does not look up. It was the reason why `roof` was missed. A test holds it: "the sign: as long as it comes down nobody within eight metres is awake". The riggers get up to 1.5 s in it, because they fall in awake and `signTick()` seats them only at `T.hangs` + 0.8.
3. **Nobody between the player and the hole.** The four places of `clear` and the way from there to room(-0.4, -5.8) stay free, 1.5 m wide. So the one who is thrown falls away from it, to the west wall or the street. `eater1` (1.9, -3.4) and `eater6` (4.6, -2.2) sit right beside `clear`: they only start and turn.
4. **Nobody dies and nobody is retired by the shock.** The sign itself may.
5. **Each has his old place and his old pose back afterwards**, by `T.down` at the latest. Whoever has put his spoon down stands there as `guard` and comes for you later. The others sit (`sit`, no longer `eat`) and stay: `rise()` and `settle()` in `boss.ts` go by the group name `eater0` to `eater7`, so please do not change `army.group`. 0.3 s after `T.down` `dazed()` takes everybody with pose 0 within 40 m.
6. **Not yours:** `riggers` and `roofmen`. They come down with the sign, and `signTick()` seats them at `T.hangs` + 0.8.

For the count-off itself nobody has to stand anywhere: it is only voices.

**d)** Name me the commit, and the scene gets a test and a look from here (see the handoff: another session may do it).

## Take over
From `cloud/play-03`. The first five are in `cloud/next` already; the last three stand on its fb54fb29.

| Commit | What | Files |
|---|---|---|
| **845b0c24** | my finished state of mission 3, merged into the candidate | as on `cloud/dine-in` |
| **e2298a54** | `keys` | `keys.ts`, `NOTES.md`, `SIGNALS.md`, `dine-in.test.ts` |
| **de227d40** | `ride` | `ride.ts`, `NOTES.md`, `SIGNALS.md`, `dine-in.test.ts` |
| **f54c5058** | `hide` | `ride.ts`, `index.ts` (two lines), `NOTES.md`, `SIGNALS.md`, `dine-in.test.ts` |
| **6827d152** | the lamps in `hide`, belongs to f54c5058 | `src/client/stage/missions/03.ts` (11 lines) |
| **7a2dfc7a**, **8cb8aef7**, **d7b40bd3** | **new, not in cloud/next yet:** the step `roof` of the big moment. All three together | `sign.ts`, `boy.ts`, `hall.ts`, `voice.ts`, `NOTES.md`, `dine-in.test.ts` |

No new spoken lines. Nothing in `src/sim` or `src/shared`.

## The step `roof`
`npm run lab -- moments 03 --draw`, with the lab's new player. Seen by how many of seven:

| Seed | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| `cloud/next` as merged | 7 | 7 | **5** | | | |
| only the longer time (3.5 s instead of 2.3) | 7 | 6 | 7 | | | |
| and nobody awake beside the table | **7** | **7** | **7** | **7** | **7** | **7** |

- **The lab's reason was right.** The man who brings the boy was made awake the moment the talk ended. He stood within 2 m of the player for the whole of it, though he was not allowed to strike. Now he is on guard until the big moment is over.
- The sign breaks through 1.2 s later (`T.through` 7.2). It tears loose, lands, and he has them count off at the same seconds as before.
- All steps pass in seeds 1 to 3: seat 7/7/7, count 6/6/6, boy 6/5/6, knock 6/5/6, groan 7/7/7, roof 7/7/7, through 7/7/7, down 6/7/7, look back 7/7/7. Those missing from count, boy and knock never got to that step, because supper ended before it (whoever shoots, and in seed 2 whoever looks away).

## Before and after
`zz-acts.ts play`, eight games alone / four games with four. Before is 845b0c24, after is all of it.

| | `keys` | `ride` | `hide` |
|---|---|---|---|
| Seconds | 29 / 25 → **43 / 31** | 60 / 51 → **61 / 47** | 55 / 52 → **30 / 24** |
| Enemy near | 100 / 99 % → 100 / 99 % | 49 / 52 % → **56 / 68 %** | 9 / 3 % → 5 / 4 % |
| Somebody attacks | 0 / 0.1 % → 0 / 0.2 % | 0.3 / 0.3 % → **10.0 / 5.8 %** | 0 / 0 % → 1.1 / 0.3 % |
| Health lost per minute | 0 / 0 → 0 / 0 | 0 / 3 → **33 / 21** | 0 / 0 → 0 / 0 |
| Longest with nothing | 0 / 0 s → 0 / 0 s | 14 / 6 s → **20** / 5 s | 18 / 18 s → **12 / 9 s** |

Whole mission: 12 of 12 games finished before and after, nobody had to be helped. 10:26 → 10:39 alone, 10:23 → 10:07 with four. Downs per 10 minutes 0.26 → 0.11 alone, 0 → 0 with four.

**What misses the target**
- `ride`, alone: 56 % near instead of 60, and once 20 s with nothing instead of 15. The act begins 10 to 19 s before anybody drives, and hardly anybody is near then. The 20 s are the game in which the player shoots both riders beside the parked car and then stays there.
- `ride`, with four: 5.8 % attacks instead of 8. Shorter pauses between the blows made it 6.0 %, so I left them.
- Downs in the whole mission are far below 1 to 2.5. These three acts will not change that: two are quiet, and in `ride` nobody below 30 hp is hit. It would have to come from `lane` and `house`, which acts.md calls right as they are.

## Why the danger did not arrive
- **`keys`:** the party stopped in the door and never went near anybody. Now the sergeant goes round with the light, twice.
- **`ride`:** two faults. The riders set off 50 m behind a car that is faster than a horse. And a lance strikes where the car was when it was drawn back, so it could never hit one that moves. Now they wait ahead and ride along, and the lance goes with them.
- **`hide`:** the lamp they come back for stands 50 m from the hiding place, so they had no reason to look there. Now he with the soap in his eyes gives them one.
- **Found on the way, repaired in 6827d152:** the two lamps in `hide` hung over the first two men within 62 m, in the game I looked at over the pilgrim with the wet shirts and over riders who were leaving.

## Those who do not do what they are told
Whole games alone, two for each kind in `keys` and `hide`, one for each in `ride`.

| | `keys` | `ride` | `hide` |
|---|---|---|---|
| runs past | heard, warned, through in 36 to 40 s | drives like everybody, 54 hp | seen in the open, one of them comes, 0 hp |
| goes back | warned, through in 50 to 53 s | never gets in | heard; found once in two games, 0 hp |
| stands still | is counted; she starts after 100 s | never gets in | the horse saves him, through in 43 to 50 s |
| shoots at once | they fight, at most 17 hp, 100 s | never gets in | a fight of 8 to 10 s, 0 hp |

Nobody is stuck. Whoever never gets into the car waits 86 s, then it goes on without him, as before.

## Tested
- `tests/missions/dine-in.test.ts`: **103 of 103** after the merge and with the new roof. `tsc` clean. `tests/stage/stage.test.ts` and `meet.test.ts`: 52 of 52.
- The lamps: read out of the staging in a real game, every 2 s. Both are on the two who search, and one goes down by the knee and up again.
- `npm run lab -- 03 --seeds 3 --budget 540` after all of it: 43 games, all finished, three findings. Strangers get lost in `among`, at (2689, -32, -373), as before. New since the merge: a man walks on the spot for 10 s in `lane`, at (2673, -32, -330), in 2 games; not looked into. And one of seven misses `down` in seed 1.
- Whole games on the new state: 12 of 12 finished, 11:39 alone and 10:32 with four. On the bare merge 11:01 and 10:15. The difference is chance: over eight more seeds alone both take 668 s, 16 of 16 finished. `house` looked harder at first as well, and those seeds showed the opposite.
- `ride` by itself on 845b0c24, and `hide` on `keys` without `ride`: `tsc` clean, their tests pass.

## Only people can judge
- **`keys`:** can one see how far his light reaches (3.6 m), and does one think of sitting down? The test player never sits in the gap for long; he fidgets and is warned.
- **`ride`:** does one see the hook and the lance coming from the driver's seat, and does one think of steering away? The test player never does. Is 9 hp a blow frightening enough?
- **`hide`:** does one understand that the noise of the horse is the time to move? Nothing says so, only the marker, which changes sides. The test player never crouches, and in all three games I followed he walked upright into the light, was found, and shot the man. So the quiet way through is proved by tests, not by games.
- Whether a man who gets off a horse in one step looks right. He is on it, and then beside it.

## Pictures, please
Three, from the player's eyes:
- `ride`, about 9 s after driving off: a rider on each side of the car.
- `hide`, about 12 s in: he gets down. And 6 s later: the lantern and the boots, seen from low under the roof.

## Needs from others
- **`src/client/audio/detail.ts`, block `'03'`: these signals are silent today.** `mirror/left`, `mirror/right` (metal, glass), `ride/lance`, `ride/door`, `ride/misses`, `ride/ford` (water, hooves), `ride/falls` (a horse and plate), `hide/down` (boots on concrete), `hide/hears`, `hide/spared`, `hide/round`, `party/in`, `party/hears`, `party/warned`, `party/vouched`.
- **The same file, `horse/blows`: most important.** It falls under the general rule and neighs. It should be `horse.snort`, close by and for about 3 s, because it tells the player when to move.
- **`src/client/characters`:** getting down from a horse, if there is ever a movement for it. In `hide` it is a jump from one to the other.

## Open
- Strangers in `among` (see Tested). It came with the new walk, and `among` is not one of the three orders, so I left it.
