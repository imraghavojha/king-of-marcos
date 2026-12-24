state: ready
step: a way through `gun` without a shot, in front of the turning gun

## Take over
- `content/missions/14-office-hours/way.ts` (new), `src/client/stage/missions/14-way.ts` (new), `tests/missions/way-14.test.ts` (new, 16 tests)
- Three small hooks in my own files: `life.ts` (import, `...wayMen` at the end of `lifeSetup`, `way(c)` as the last line of `life`), `14-life.ts` (import, `way(f)`)
- A part "In front of the gun" at the end of "Life" in `NOTES.md` and of section 14 in `SIGNALS.md`

`index.ts`, `works.ts`, `lines.ts`, `places.ts`, `bench.ts` and `14.ts` are **not** touched. The way works without any of the lines below.

**The way: in front of the gun.** Wherever the barrel points everybody runs, so the only empty place on the lawn is the one before the muzzle. As soon as the barrel moves they all stop, make a ring round that place and point at it: there. Whoever goes there is watched and no longer fought, and has to go round with the barrel. At the first target the arm comes down, everybody covers their ears, and the match goes out. Then it turns twice as fast. At the next target it burns, and there are 3.5 s to jump aside: they hit their own camp.
- 35 s from the entrance of the lawn to the end of the act. The turning, the three targets and the prisoner's own match after the full turn are as they were.
- One shot by anybody, and there is a fight, all of it, as before. Whoever strays has 2.2 s. Whoever stays in front of it is hit (75).
- With friends one in the line is enough for all, and one of the others may light the fuse.
- The speeds fit `gait.ts`: at 13 m the line moves at 1.3 m/s to the wagons (walk 1.6) and at 2.6 m/s to the camp (jog 3.5).

`build` has moved on since (b8bc33e). My branch joins with it without a conflict, but nothing below was measured on that.

## Tested
Before is `build` ae4e10e joined into my branch (ed6bf92), after is 2a5f9dd, which has the whole way. Same packs.

**Does anybody find it?** The machine for this question knows nothing of the way. It starts the hoist, never shoots, runs to where the fewest are after it, and stands still when nobody is. Act `gun`, 15 starting numbers, up to 120 s:

| | Way shut | Way open |
|---|---|---|
| through the act | 4 of 15 | **14 of 15** |
| has stood in the line by itself | - | 14 of 15 |
| the master has lit it | - | 7, for the other 7 the prisoner after the full turn |

My first version was found by 3 of 10 and lost again after two seconds. What made the difference is that all of them stop and point.

**Somebody who knows it**: 35 s, no shot, at most 3 points of damage, 6 of 6 starting numbers. With `?gait=2`, at a jog: 36.5 s, 9 of 9.

**Machines that shoot** (they do not use the way, so this only says that nothing has got worse):

| | Before | After |
|---|---|---|
| `lab -- 14 --seeds 3 --budget 400` | 48 games, all finish, 1 finding | 48 games, all finish, 1 finding (two men in one place in `store`) |
| `lab -- moments 14` | 13 of 14 see it | 14 of 14. "runs back" sees "in" for 51 %: dice, not me |
| `lab -- curve 14` | 10:02 and 7:07, nothing to complain about | 8:54 and 8:54, nothing to complain about |
| `lab -- numbers 14`, whole mission | 5 of 6 to the end in 12 min | 4 of 6, both others stuck in `store` |
| `numbers 14 --act gun`, 8 alone | median 111 s, one over 4 min | median 92 s, none |
| the same, 4 crews | median 76 s | median 93 s, none over 4 min |
| `numbers 14 --act store`, 20 alone, up to 8 min | median 256 s, 12 over 4 min, 6 not through | median 324 s, 15 over 4 min, 6 not through |
| the same, 4 crews | median 276 s, 1 not through | median 207 s, all through |

About `store`: the way does nothing there except that one more man plays at the gun. Just as many get stuck with it as without. Alone the median is 68 s longer; shuffling the 40 times gives a difference in the mean at least as large in 41 % of cases, so I can neither show nor rule out that the extra man costs time.

**Tests**, all on the last state: `way-14` 16 of 16 (each way of meeting it, alone and four, late joiner at every half second, save and restore at three moments, chalk on the ground), `life-14` 37 of 37, `office`, `office-bench` and `every-6` 28 of 28, `tsc` clean. `c-signals` and `all`: the same 7 fail with and without me, for 14 because of the bench.

## Pictures, please
**One film, 35 s, nobody shoots.** Act `gun`, start at (-716, 14, 98).
- 0–5 s: run to the hoist (-737.6, 15.9, 81), use it. Look east along the barrel: they stop and point.
- 5–13 s: to (-721.5, 15.2, 79), and with the chalk line at a walk to (-724.8, 15, 85.2).
- 13–15 s: stay there. The arm, the ears, the match goes out.
- 17–25 s: jog along the chalk line, (-734, 15.5, 89), (-741, 16.1, 87), to (-743.2, 16.2, 85.2).
- 25 s: the arm comes down. Jump to (-749, 16.8, 79). Shot at 29 s, look south-west to the camp (-764, 106).

What I want to know: does one understand at second 5 where they are pointing? Does one see the match come down, and that it has gone out? Is the chalk line visible in the grass, and too much or too little? Do twenty men who point and cheer look like a crowd or like twenty copies?

## Needs from others
**Author of 14.** None needs another. With 1, 2, 3 and the `shop` below all put into one copy (not tried one by one), `way-14` (16), `office` (10) and `office-bench` (12) pass, and `life-14` 37 of 37. For line 2 I had to change one of my own tests there: it relied on the chain starting again after the match. It holds with and without the line now.

1. `index.ts`, act `gun`, `beacon`: after the wedge the marker still points to the hoist. Change `!c.prop('hoist')?.active` to `(!c.prop('hoist')?.active || c.used('life/wedge'))`.
2. `works.ts`, `gun`: after the match the chain starts again by itself and turns the barrel on for 2.2 s, so the shot can leave past its target (seen: lit at 22.3, fired at 24.5 on the hoist's clock; `gun/turns` is said a second time). Change `} else if (c.id === 'gun' && turned(c) < TURN && !c.prop('hoist')?.active) {` to `} else if (c.id === 'gun' && turned(c) < TURN && !c.prop('hoist')?.active && n['gun/lit'] === undefined) {`. For the master I hold the barrel still from my side, for the other two matches I cannot.
3. `lines.ts`, part "The gun", three lines. `way.ts` says them as soon as they are there, once each, under exactly these names:
   ```ts
   dare: say('aadin', 'They’ve stopped. Why have they stopped? Oh no. They want to watch.'),
   follow: say('student', 'It goes round, so you go round! Stay in front of it!'),
   aside: say('mohit', 'His arm’s down. To the side. The SIDE!'),
   ```

**From your lab report on c81351db:**
- *"moment never began" in `forge`.* Cause found, in both recordings: the player gets to the bench from behind and breaks the chain from (-648.6, -5.1, 218.9). That is 8.6 m from the middle of `shop`, whose radius is 6.3 m, so the scene never sees them, and 2.2 s later the chain is off and the act goes on. The place in the report, (-715, 11, 123), is only where the four minutes were over. **Half a cure, tried in a copy:** in `places.ts`
  ```ts
  shop: polygon([[-658.6, 227], [-657, 222.4], [-652.6, 216.8], [-646.6, 216.8], [-645.5, 222], [-646.4, 228.4], [-653.5, 232.6], [-657.6, 231.4]], -5.07, 2.25),
  ```
  Then it begins behind the bench after 0.3 s, and still not from the arcade, the corridor or the printers. With six starting numbers each, "runs back" now sees all of it 6 of 6 times (before: once nothing of the scene, once without `talk`). **But "shoots elsewhere" misses `rule` and `talk` in 2 of 6** (numbers 1 and 4), where before nothing was missed, though number 5 showed nothing of the scene. So do not take this line without looking after the view of whoever is behind the bench. Also for the author to decide: whoever keeps their hand on the chain has it off after 2.2 s, in the middle of the first sentence.
- *"in" of the crane, 49 %.* This player jumps off the load again and again and is set back on it. When "in" begins (69.5 s in the recording) they stand on the load but still look backwards (yaw 92, then 84), jump once more, and only when they are set back at 71.0 do they look at the door (yaw 9). So about 1.5 s of the 5.6 s are gone before they see anything. The same player had 51 % in my last run and 49 % in the one before, without anything changed there. Two ideas, neither tried: let "in" begin 1.5 s earlier (`after: 10` to 8.5, and `quiet` from 5.6 to 7.1), or turn the view to the door when the step begins, as it is when somebody is set back.

**Whoever does sound:** a crowd that falls silent at `way/hush`, cheers at `way/on`, holds its breath at `way/arm` and laughs at `way/dud`; a match that hisses out.

## Could not judge
- Everything that is a picture, above all whether twenty men who point make one look there.
- Whether it is as exciting as the fight. What I can say: whoever does it is watched by 8 to 19 men from 6 to 12 m, has to change from a walk to a jog, is frightened once for nothing and once for good, and is hit if they are slow.
- Whether it is too easy once one knows it. If so: `LOST` (2.2 s) and `ARM` (1.3 s) in `way.ts` are the two numbers to turn.

## For the author: `store` is now the longest fight
Before and after my change it is the act in which games get stuck, not `gun`: 6 of 20 alone are not through after 8 minutes. In the three I looked at (without my way, numbers 12, 13 and 18) the machine spends its last minute at (-714, 11, 123), inside Supple. That is also the place in your lab report. From there I found a way on foot to the window, the drums, the hill and the lawn, so the building is open. Why the machine stays there I have not found out.
