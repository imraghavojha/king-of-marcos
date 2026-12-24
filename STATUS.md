state: ready
step: mission 4, the act "The road" is finished: played, tested, compared, written down.

## Take over
`build` is at 894f210 and is merged here. It already has the first version of the act, with all hook lines in `index.ts` and `04.ts` and with "no fireworks" in `evening.ts`. No new hook is needed. These files are newer here than there:
- `content/missions/04-new-year/road.ts`, `src/client/stage/missions/04-road.ts`: **please take these.** With the version in `build`, somebody who runs ahead holds the group up, and in the lab no player at all finished the mission.
- `tests/missions/road-04.test.ts` (new, 32 tests).
- `content/missions/04-new-year/life.ts`: one repair. Since `pray` in `10-epiphany/cast.ts` has a movement of its own, the one who learns to fall (situation 2) stayed where he was for the rest of the evening, and the first test of life-04 fails on `build`. He now prays on his feet.
- The part "The road" in `content/missions/04-new-year/NOTES.md`, and the lines `road/...` in section 04 of `content/missions/SIGNALS.md`.

**One test is only half changed on `build`**, and fails there and here: "the evening reaches midnight and a way out with nobody lifting a hand" in `tests/missions/gladiator.test.ts`. The lines after `run(300, ...)` have to be as follows. Tried in a copy, where it passes:
```ts
  assert.equal(act(), 'Out');
  run(4, bowl(0, 147));
  // The walk through the camp is an act of its own (road.ts), and it begins in silence.
  assert.ok(act() === 'The road' && !said.includes('stadium/encore') && !said.includes('complete'));
```

**The end of the mission** is now `roadOver()` in road.ts: everybody who came along is up on the road, and eleven seconds have passed. `away()` only ends the act "Out".

## Tested
- `road-04`: 32 of 32, in 47 s when split in four (`--test-name-pattern "^way"`, `"^riders"`, `"^camp|^group"`, `"^life of the save"`). Each way, cart and truck, the real door out of "Out", `love` from -40 to 100, the Champion with them and not, nobody, one, two, four and ten people, two and four players, a late joiner, save and restore at three places, what the stage draws.
- Times with ten people: between the fires 3:20, north 3:51, south 3:55. Alone 2:38 at a walk. Whoever always runs ahead: 3:50.
- lab 04 --seeds 3: every one of the 34 games that are played to the end finishes. Before: 23 of 23, with 11 more that did not fit into the time. The first run after the change did not finish at all, the second in 26 of 34: players who run ahead and come back held the group up. That is repaired and has tests. Played again with the new `build`: 34 of 34. In one game two patrols left over from "Out" stood in one place on the street outside. They are gone now, and that player's three games are clean.
- moments 04: the same as before, line for line, from the drawings. No real picture was taken, there is no graphics chip here.
- curve 04, before the new `build`: the same one finding as before (3:52 of the same fight in "The bowl", in 1 of 2 games). The games are three and a half minutes longer.
- every-4 and life-04 (44) pass with the new `build`. tests/sim (715) passed before it was merged, and nothing in src/sim is from here. What fails next to it fails on `build` too: `references` for 03, `speakers`, `c-signals` for 01, 02, 04, 12, 14 and 16 (none of the names it misses in 04 is from this act). `tsc` has one error, in `tests/needs/speed/ways.ts`, which came with `build`.
- Not tested: a person at the keys, the new gait together with the whole mission (one way was walked with it), and how it looks and sounds.

## Pictures, please
Two stills and one film decide whether it works:
1. Still, from the east door (local 86, 14) towards (140, -30), at the start of the act: are the seven fires enough light to read a way between them, and is the way round the outside dark enough to be another choice?
2. Still, 4 m behind the group half way: the one asleep on the other's back. He is put there by hand (0.52 m up, 0.3 m behind, pose `sit`), and he may float or stick in him.
3. Film, 25 s, `love` at -30, from `road/ask` to `road/tells`: can one tell that the man at the fire is deciding about you?

## Needs from others
- `tools/lab/shape.ts:31`: the row of '04-new-year' wants `, The road pretending` at its end (or whatever fits an act without a fight).
- Voices: 23 new lines, all in `LINES` in road.ts. Speakers: student, prisoner, aadin, mohit, dhruv, guard, rider, champion. Without a recording they are only read.
- Sounds: `road/come` (three horses under a bridge), `road/ask`, `road/turn0` to `turn6` (talk stops at one fire), `road/room`, `road/up` (wind), `road/end`. They have a description in SIGNALS.md and no sound yet.
- The owner of mission 4, not from this act: king's guards on the steps to his box walk on the spot for ten seconds when somebody stands on the other side of the wall (local -46, 27, about 1:45). 3 of 9 games of the trespasser on the commit before this act had it.

## Open
- Whoever comes out in the south, or with the truck, goes round on Stadium Drive, about 110 m more. Nothing has been put there.
- The Champion has nothing to say on the way except "Go home, boys." I left it at that.
- The riders always say "Ten people, on foot", also when fewer have come out. They were given that number in the evening.
