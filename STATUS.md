state: working
step: cloud/play-06, the gameplay pass on mission 6. All three acts are done: `out`, `dark`, and the hold before the fall in `board`. The report on the mission is below. Next mission 8, first `sparks`.

## Missing in build, from my last work on mission 8
`build` has it up to 84dcc149. Four commits after that are not in it, and are merged into this branch:
- 7c708a3a, 97bc1a28: the real swords end when his men are beaten, not at a fixed time
- f8afb20d: the held staff in `gently()` is gone, the basis of the bosses does it
- 431876ea: after the Herald the stage is dark and lanterns lead to the bus

The critic wants `swords` much shorter. That comes after mission 6, so there is no hurry with the first one.

## Report: the gameplay pass on mission 6
Whole games on seeds 1 to 8 alone and 1 to 4 with four, `zz-acts`, on 12bb555c with my work. Each cell: enemy near / attacks / health lost a minute / longest nothing.

| act | alone before | alone after | four before | four after |
|---|---|---|---|---|
| `out` | 26 % / 2.6 % / 0 / 11 s | 46 % / 3.8 % / 3 / 9 s | 47 % / 0.4 % / 0 / 10 s | 61 % / 2.4 % / 0 / 5 s |
| `board` with the fall | 42 % / 0.4 % / 2 / 12 s | 53 % / 6.2 % / 16 / 14 s | 31 % / 1.3 % / 9 / 1 s | 37 % / 0.9 % / 1 / 6 s |
| `dark` | 31 % / 4.1 % / 19 / 11 s | 53 % / 15.6 % / 51 / 11 s | 30 % / 0.5 % / 0 / 7 s | 77 % / 7.0 % / 10 / 5 s |

These are the last numbers, with all three acts in. The tables under Take over were made act by act, so they differ: the same seed is another game as soon as an act before it changes.
All 12 games finish, as before: 10:14 to 12:45 alone (10:02 to 12:42 before), 8:25 to 10:11 with four (8:44 to 9:13).
**Not reached:**
- **Downs.** 0 in eight games alone and 1 in four games with four. Wanted are 1 to 2.5 and 2 to 4.5 in ten minutes. The three acts hurt now, but nobody goes down in them. The bots shoot well; whether people do go down has to be seen before anybody makes it harder.
- **Near**, 60 %: alone in none of the three (46, 53 and 53 %), with four not in `board` (37 %). In `board` the fall counts too, and in it nobody is meant to fight.
- **Attacks**, 8 to 20 %: only `dark` alone gets there. `dark` with four has 7.0 %, `board` 6.2 and 0.9 %, `out` 3.8 and 2.4 %.

**What only people can judge:** whether one hears where the chain, the shield and the prayer are (the sounds do not exist yet, and without them the dark is unfair); whether the 1.4 s of silence frighten or only confuse; whether anybody thinks of shutting the door on the dog, or of the bread; whether one stays and fights on the court before the bridge or simply runs; whether the hold makes the fall smaller or bigger.

**Lines that need a voice** (none of them from these three acts, all from the way in and the critic's five; `lines.ts`): neighbour: `walk4`, `went`, and `janitor`, which has a new text. raghav: `blowIt`, `where`, `two`, `when`. aadin: `band`. dhruv: `other`, `idleHorn`. mohit: `north`, `front`. Gone: `box`, `sameGuy`, `again`, `idleBox`.

**With Set pieces:** merged for a try with eade428d, in a copy that I have not pushed. Only `src/client/stage/missions/06.ts` clashes, in two places: keep their import of `06-fall.ts`, and one of the two numbers for `hidden/second` (0.7 mine, 0.82 theirs; I took theirs). With that `tsc` is clean and all 81 tests of the mission pass.

## Take over
**Gameplay pass, act `board`: the hold before the fall** (two commits: the act, and its staging in `06.ts`). Nothing in the big moment, and nothing in `fall.ts`, `board.ts`, `army.ts`, `06-fall.ts`.
Files: `siege.ts` (new), `index.ts`, `NOTES.md`, `SIGNALS.md`, `tests/missions/home-court.test.ts`; second commit only `src/client/stage/missions/06.ts`.
Why the danger did not arrive: the door gives after 110 s of ram, 40 to 55 s into the act. Whoever goes straight up stands at the brake after 32 to 45 s. And while somebody is up there, nobody was sent. Now they try three ways one after the other: a split plank, ropes over the stand, the door he used himself. Each heard 2.5 s before. No new spoken line.

| the hold alone, from the start of `board` to the brake (begun at `ready`, the men at the table already beaten) | enemy near | attacks | health lost a minute | longest nothing | seconds |
|---|---|---|---|---|---|
| alone, before | 78 % | 1.0 % | 0 | 11 s | 50 |
| alone, after | 91 % | 8.6 % | 20 | 7 s | 51 |
| four, before | 62 % | 1.3 % | 3 | 9 s | 43 |
| four, after | 76 % | 5.9 % | 5 | 3 s | 51 |

| the whole act with the fall in it, in whole games | enemy near | attacks | health lost a minute | longest nothing | seconds |
|---|---|---|---|---|---|
| alone, before | 42 % | 0.4 % | 2 | 12 s | 101 |
| alone, after | 53 % | 6.2 % | 16 | 14 s | 115 |
| four, before | 31 % | 1.3 % | 9 | 1 s | 86 |
| four, after | 37 % | 0.9 % | 1 | 6 s | 84 |

All 12 whole games finish, 0 downs alone, one with four (none before). **Not reached:** with four the attacks: 5.9 % in the hold (8 wanted), and in whole games nothing is won for them but the nearness. They kill faster than the men arrive.
The disobedient, alone, seeds 1 to 4, the men at the table beaten: runs past without a shot: up and through in 69 to 84 s (69 to 81 before). Stands still, and keeps running back: not finished in 4 minutes, the same before. Loaded straight into `board` there are nine unbeaten men at the table on top, and there the one who never shoots is through in about 70 s on two seeds, and needs more than 4 minutes on the other two.
**Who sets which man:** mine are `siege0` to `siege3`, up to the brake. From the brake on all of it is Set pieces' (`flood*`, `pushers`, and `scatter()`, which sends mine away).

**Gameplay pass, act `dark`: they have no light either** (two commits: the act, and its staging in `06.ts`).
Files: `blind.ts` (new), `index.ts`, `small.ts`, `roof.ts`, `NOTES.md`, `SIGNALS.md`, `tests/missions/home-court.test.ts`; second commit only `src/client/stage/missions/06.ts`.
Why the danger did not arrive: everybody came in at a door, with a torch, 40 m away and across the whole court, and was shot on the way. Whoever had barred the doors in `ready` met even fewer. Now three groups come through the hollow stand under him: a chain, a shield along the seats, a prayer, each heard for more than 8 s, then quiet for 1.4 s, then beside him. The last one jumps up about ten seconds before zero. The telephones (only for whoever took them back) light one corner for 7 s, and then they come at once. No new spoken line.

| `dark` in whole games, `zz-acts` on seeds 1 to 8 alone and 1 to 4 with four | enemy near | attacks | health lost a minute | longest nothing | seconds |
|---|---|---|---|---|---|
| alone, before | 31 % | 4.1 % | 19 | 11 s | 80 |
| alone, after | 43 % | 11.4 % | 32 | 11 s | 80 |
| four, before | 30 % | 0.5 % | 0 | 7 s | 80 |
| four, after | 52 % | 5.1 % | 9 | 9 s | 80 |

All 12 games finish, 0 downs, as before. Alone, attacks, health and the longest nothing are where they should be. **Not reached:** near (60 % wanted; the counter does not count those who are still creeping, whom one hears), and the attacks with four (8 % wanted). Begun as from a save, with no door barred, it is 72 % near and 17.7 % attacks alone, 61 % and 6.7 % with four.
The disobedient, one game each, begun at the act: shoots at once 80 s, 46 health lost (0 before). Runs back 80 s, 128 (34 before). Runs past: knocked out on the way, 158 s (80 before). Stands still: knocked out, not finished in 3 minutes, the same before.
Found on the way: men who belong to no squad got up again in the silence after the horn. Mended in `small.ts` and `roof.ts`. The test for it had passed only because the scattering of the crowd had removed them first.

**Gameplay pass, act `out`: the dog** (two commits: the act, and its staging in `06.ts`).
Files: `scent.ts` (new), `index.ts`, `NOTES.md`, `SIGNALS.md`, `tests/missions/home-court.test.ts`; second commit only `src/client/stage/missions/06.ts`.
Why the danger did not arrive: whoever had looked at the four men beforehand met nobody, and nothing at all was looking for *him*. So I added somebody who does. A dog stands at the end of the lane, visible from the start. After the second four it takes the scent: heard, then at the gate, then running. Shut the door, throw bread, be quick and quiet, or shoot and wake the rest. No new spoken line.

| `out`, `zz-acts` on seeds 1 to 8 alone and 1 to 4 with four | enemy near | attacks | health lost a minute | longest nothing | seconds |
|---|---|---|---|---|---|
| alone, before | 26 % | 2.6 % | 0 | 11 s | 67 |
| alone, after | 58 % | 6.6 % | 6 | 8 s | 71 |
| four, before | 47 % | 0.4 % | 0 | 10 s | 60 |
| four, after | 56 % | 1.1 % | 0 | 8 s | 62 |

All 12 games finish, 0 downs, as before. **Not reached:** the 60 % near is missed by 2 and 4 points, and the attacks by more: 6.6 % alone and 1.1 % with four, where 8 to 20 are wanted.
The disobedient, one game each: whoever shoots at once finishes in 90 s (146 before). Whoever stands still from the start of the act is knocked out by the men at the table before the dog comes (the same before). The bots that run past and that keep running back do not finish the act in 3 minutes, before or after. That says nothing about people. `npm run lab` has not been run on this.

**The way in of mission 6** (`horn.ts`, new). Their horn hangs on a post by the fire in the lane, and when it goes the two hundred march off: the father at the pool has seen it four times. So one of us takes it, carries it to the end of the lane and blows it. The first two notes are terrible and the yard laughs. Then the yard goes, as planned. And the men from the table take it for a call and come out of the very door we were going for, with the man who has the keys. We are in, he is out, because of our own horn.
- Ways: past the post and straight in (the hall is full then, and somebody else blows it at four), four doors, his belt while he kneels in the lane, wait at the bars until he comes home, or by force.
- With two or more there is a second horn in the north. The yard gets up for the first one and waits for the other.
- The two hundred no longer get up by the rank because of one shot. Only whoever is hit does.
- The arrow no longer turns round behind a door, in `doors`, `missing` and `star`.

**The critic's five** (critique/06.md):
1. `box` is out. The button clicks, and next is the roof.
2. `zero`: seven seconds in which nothing counts and nobody can press anything. "They're waiting for it too" at second 4. After that only the group that is hit gets up.
3. `ready` is only noise. A barred door is not tried before the dark, where the rack holds at 7 s and the chain at 19 s. My own addition: in `board` nobody comes through a door that has weights across it either, or the picture would lie.
4. `dark`: "Now? Is this when?" at 31 s, the arrow on the balls for 8 s, and at 60 s he lets them go himself. Eight men more at 47 and 60.
5. The contradicting sentences are gone with the new way in: "They're leaving" is said when they leave.
And: `ready` is no longer 104 s for everybody. It ends 12 s after the last of the four things, or at 62 s for whoever does nothing, 13 s later for each thing done.

## Tested
cloud/play-06 with `out`, `dark` and `board`: mission 6 tests 81 of 81 (11 new), the signals test, `tsc`. Not played by a person, not seen in a picture. `npm run lab` has not been run on it.

cloud/play-06 with `out`: mission 6 tests 75 of 75 (5 new), the signals test, `tsc`. Not played by a person, not seen in a picture.

`tools/cloud/setup.sh`: NOT READY. `tools/lab/arrow.ts` asks for `World.dive` three times (lake-court has mended it in 4b1fe715), and 2 of 774 simulation tests fail. None of it is mine.

Mission 6 as it was, on 30f4a17d: 64 of 65 tests (the cameras of the film failed: the test was older than the scene, mended), 28 of 30 lab games finish, the stranger lost in 7 acts.
## Pictures, please
- `board`: the loading door from the tunnel just after `siege/door` (the plank and the dust), and from the west steps down to the court at about 25 s.
- `dark`: from the middle of the block (576, 91) down to its foot while a group comes up, with and without the telephones held up (`glow/up`, 7 s).
- `out`: from the gate (600, 102) down the lane to the dog at (613, 110); the two leaves of the pool open and shut; the loaf on the table.
## Needs from others
- **Sound** (`src/client/audio`), and here the act hangs on it: `dark/chain` (every 1.4 s), `dark/scrape` (every 1.1 s), `dark/prayer` (every 2.2 s), all from under the stand and nearer each time, `dark/still` (all of it stops), `dark/up`, `glow/up`, `glow/down`. As long as they are missing nobody can hear them coming, and the act is unfair. The signals carry no place: the group is `night/dog`, `night/shield`, `night/prayer`, and with three or four `/two` behind it.
- **Sound**, too: `siege/door` (wood that splits, somebody pushing through), `siege/stands` (hooks on a rail, ropes), `siege/behind` (steps and voices). One has to hear from where.
- **Set pieces**: the half of `ram()` in `army.ts` that is for `board` is no longer used, only the noise in `ready` is. And `night`, and the table `nights` with it, in `army.ts` are no longer used by anybody. I have not touched the file. In `sitDown` in `index.ts` I mark `scatter` as well: begun from a save, it took the first men of the dark away again in the first second. eade428d changes the same file, so look at that line when merging.
- **Whoever has src/sim (`population.ts:623`)**: a patrol wakes when the floor under its next step is more than 1.5 m lower. The floor of the lane in mission 6 has a crack 1 mm wide at x 615.0 to 615.5, z 98 to 111 (`groundHeight(615.4058, 109.0849, -35.51)` gives -38.95, 0.1 m beside it -36.11), and more of them between x 603 and 614, z 122 to 132. A patrol crossing there gets up for no reason. One look at a second point 5 cm further on would do. I have gone round it.
- **Sound** (`src/client/audio`): `scent/lifts` (a chain that stops), `scent/hears` (one deep breath through the nose, then the chain pulls tight), `scent/gate` (sniffing), `scent/runs` (claws on tiles, coming nearer), `scent/claws` (scratching on wood), `scent/eats`, `leaf/shut`, `leaf/opens`. Without `scent/hears` one sees it before one hears it, and it should be the other way round.
- **Set pieces (the act `board` of mission 6)**: `fall.ts`, `board.ts`, `army.ts`, the entry `board` in `index.ts`, and the board in `src/client/stage/missions/06.ts` are yours from now on. I have nothing unpushed in them, b3ec14cc is all of it. No fault to report yet: the lab has not played `board` since b3ec14cc.
## Open
- Mission 6, `star`: whoever cuts the cable on the roof goes on fighting there if one of us splices it while the others are still at him. In one of four games with four (seed 1) he knocked somebody down after the horn. Not from this pass, and the act is on the list to leave alone, so I have not touched it.
- Mission 8, before `swords` gets shorter, as a commit of its own: the player who shoots elsewhere sees `sparks` (big.ts:81) for 28 % of its 10.0 s with the new walk (ec0bb15b). It has to be more than half, with room to spare, on seeds 1 to 3 (`npm run lab -- moments 08`).
- Not mine, leave alone: the drawing function Residents adds to `06.ts` and to `08.ts`.
