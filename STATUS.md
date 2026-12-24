state: working
step: waiting for the final commit of the new walk, for my share of the lab. Mission 6: the way in and the critic's five are in and pushed (b3ec14cc), 70 of 70 of its tests pass. Not measured since the critic's five: lab, curve, moments, net, all only on the final walk. Not done: the smaller points, save and restore in every act, NOTES and PLAN. Then mission 8, `sparks` first.

## Missing in build, from my last work on mission 8
`build` has it up to 84dcc149. Four commits after that are not in it, and are merged into this branch:
- 7c708a3a, 97bc1a28: the real swords end when his men are beaten, not at a fixed time
- f8afb20d: the held staff in `gently()` is gone, the basis of the bosses does it
- 431876ea: after the Herald the stage is dark and lanterns lead to the bus

The critic wants `swords` much shorter. That comes after mission 6, so there is no hurry with the first one.

## Take over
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
`tools/cloud/setup.sh`: NOT READY. `tools/lab/arrow.ts` asks for `World.dive` three times (lake-court has mended it in 4b1fe715), and 2 of 774 simulation tests fail. None of it is mine.

Mission 6 as it was, on 30f4a17d: 64 of 65 tests (the cameras of the film failed: the test was older than the scene, mended), 28 of 30 lab games finish, the stranger lost in 7 acts.
## Pictures, please
## Needs from others
- **Set pieces (the act `board` of mission 6)**: `fall.ts`, `board.ts`, `army.ts`, the entry `board` in `index.ts`, and the board in `src/client/stage/missions/06.ts` are yours from now on. I have nothing unpushed in them, b3ec14cc is all of it. No fault to report yet: the lab has not played `board` since b3ec14cc.
## Open
- Mission 8, before `swords` gets shorter, as a commit of its own: the player who shoots elsewhere sees `sparks` (big.ts:81) for 28 % of its 10.0 s with the new walk (ec0bb15b). It has to be more than half, with room to spare, on seeds 1 to 3 (`npm run lab -- moments 08`).
- Not mine, leave alone: the drawing function Residents adds to `06.ts` and to `08.ts`.
