state: ready
step: life in mission 14, "Office Hours": all ten are in.

## Take over
- `content/missions/14-office-hours/life.ts` (new), `src/client/stage/missions/14-life.ts` (new), `tests/missions/life-14.test.ts` (new, 37 tests)
- the part "Life" at the end of `NOTES.md` (a line for each: where, why, what goes on, what one can do, what is left) and of section 14 in `SIGNALS.md`

**Hook lines in the author's files**, nothing else is touched there:
- `content/missions/14-office-hours/index.ts`: the import of `./life.ts`; `alive('life', life)` at the end of `works`; `...lifeOff, ...lifeSetup,` in `setup` after `...off,`; `...lifeProps,` at the end of `props`, so that the mission's own come first where two are in reach
- `src/client/stage/missions/14.ts`: the import of `./14-life.ts`, and `life(f);` as the first line of `officeHours`

**The ten:** wait (nobody's number is called), hats (days without an accident), printer (your seed), planes (forms that fly), hours (the professor's, for everybody), fish (nine buckets), flag, stamp, wedge (the three around the gun), aim (eyes shut).

**"gun" without a fight**, each on its own or together:
1. *flag*: raise the spare red flag, and for 26 s everybody within 46 m lies down with hands over the ears. The barrel needs 9 s to the wagons with the hoist, the match 1.
2. *stamp*: "Work on this gun has ended." The crew leaves it and queues for its copy, 55 s.
3. *wedge*: pull it, and the barrel rolls to the powder wagons by itself in 13 s. No horn, so the author's waves are not called before the shot.

## Tested
Before is my first commit (4f56e54), after is d254a33, both on the same new packs. After that I only made the reach of the props larger, and played lab and moments once more: the same three findings and the same 11 of 14. That lab run played 46 of 48 games, because my tests were running beside it and its time was over. **Not measured in the lab:** the branch after joining today's `build` (5e06bbe, with the new gait). Tests there: life-14, office, office-bench and every-6 all pass, `tsc` clean.

| | Before | After |
|---|---|---|
| `npm run lab -- 14 --seeds 3 --budget 300` | 48 games, all 34 ordinary ones finish, 5 findings, 240 min of play | 48 games, all 34 ordinary ones finish, 3 findings, 238 min of play |
| `npm run lab -- moments 14` | 10 of 14 see it | 11 of 14 see it, but not the same ones |
| `npm run lab -- curve 14` | 7:04 and 12:39, nothing to complain about | 9:04 and 6:15, nothing to complain about |

- `tests/missions/life-14.test.ts`: 37 of 37. One of them goes through "gun" with the whole crew there: flag, wedge, match, no shot, no wave, no damage taken. For every situation: it runs without a player, on the ground and through no wall; passed by, nobody looks up; watched; used; spoiled. (*hats* and *wedge* are traces without people, so there is nothing to watch but the things themselves.) All ten: the same after save and restore, the same picture for a late joiner before, in the middle and after. The things that stand on the ground do so.
- `office.test.ts` and `office-bench.test.ts`: 22 of 22. `tsc` clean.
- `c-signals`, `all`, `occupied` and `tests/stage`: 88 pass, 10 fail, and the same 10 fail without my work. One of them is mission 14: seven signals of the bench and the props `proof` and `lay` have no line in SIGNALS.md yet. They belong to the bench, so I have left them.
- `every-6`, the game's own checks of mission 14 (late joiners see the same, four players under 40 KB/s, the same after every checkpoint): pass. `b-game`, `c-game`, `opening`, `explore`, `caught`, `session`, `save`: 6 fail, all in other missions, and the same 6 without my work.

**Two things that are not simply "as before":**
- With only the first four in, two of 48 games did not finish (wanderer 1 at (-513, 7, 37), trespasser 1 at (-711, 12, 10)). None of my men or props is within 75 m of either. The second is a pit about three metres deep, and the bot hops in it until its time is over. With all ten in, the same players finish. To be sure I played these two players with twenty seeds each: 38 of 40 finish before, 39 of 40 after. The places where they get stuck have nothing to do with the ten: (-667, 12, -63) twice before; (-832, 1, 349) after, where six of the game's own hunters circle at (-836, 0, 370) and do not get to the player.
- In the ride with the crane, "runs back" now has the drop into the forge in sight for 49 % of it, before 60 %; half is needed. So I played this one player with eight seeds: the whole ride is seen in 3 of 8 games before and 2 of 8 after, and where the player looks away at the drop the share is 60, 51, 65, 49 before and 49, 48, 60, 61 after. It lies on the edge either way, and a different roll of the dice tips it. Not caused by the situations, but worth a look by the author: this player misses the ride more often than not (`npm run lab -- moments 14 --habit "runs back" --seed 2`).

## Pictures, please
**One film, 60 s, in which nobody shoots.** Mission 14, three pieces. I have let a machine walk the first one with four seeds: 33 s, no shot, no damage.
1. **0–35 s, act `gun`**, start at (-716, 14, 98). Walk to the crate at (-724.6, 15, 91.2) and raise the red flag (about second 5; the recruits stand 4 m further on). On to (-730.2, 15.6, 79.4), pull the wedge (hold for 2.4 s). Step back to (-727, 15.5, 80) and watch the barrel follow the chalk to the candle. By second 29 to the match, (-735, 15.8, 71.2), light it, look west to the wagons. The flag holds until about second 31: do not dawdle.
2. **35–47 s, act `forge`**, from (-642.5, 4.83, 202.6) to the printer at (-638, 4.83, 204). Stay at least 2 m away. Not longer than about 12 s, then the guards on the gallery see you.
3. **47–60 s, act `site`**, from (-755, -3.2, 302) to the waiting room, (-761, -3.2, 297.5). A number is called every 22 s, the first one 5 s after the start. The patrol sees you after about 10 s.

Questions it should answer: does one see why they all lie down? Do they go down one after another and not all at once? Does the barrel really end at the candle? Does the printer read as "in order of size"? Does one understand that the number is nobody's?

If there is time for two stills: the queue from (-744, 18, 85) to (-750, 17.2, 90.5) (does it read as a queue?), and the lobby from (-631, -3.4, 209) to (-622, 5, 213) six seconds after `life/planes/fly` (does the folded sheet read as a paper plane?).

## Needs from others
- **Author of 14, one line:** the beacon in `gun` points to `hoist` as long as the hoist is active. After the wedge it should point to the match. In `index.ts`, act `gun`, `beacon`, change `!c.prop('hoist')?.active` to `(!c.prop('hoist')?.active || c.used('life/wedge'))`. I cannot do it from my side, because `works.ts` reads a hoist that is off as a chain that runs. Without it the goal marker sends whoever has pulled the wedge to a chain they do not need. They can still light the gun.
- **Whoever does sound:** the names in SIGNALS.md have no sounds of their own yet. The three that matter: `life/flag/up` (a shout; without it nobody looks at the flag), `life/wait/call` (a hand bell), and a long groan of wood from `life/wedge` to `life/wedge/rests`.
- **Whoever does models, not urgent:** a paper plane (now two sheets leaned together), a yellow hard hat (now the iron helmet), a wall clock (now a round shield with two hands). A hat that a player has put on is not drawn on them.

## Could not judge
- Everything that is a picture: whether the poses read from ten metres, whether the props are the right size, whether the light is too much. There is no graphics chip here.
- Whether anybody finds the ways around the gun without being told. The machines in the lab do not use them: they go for the hoist. The tests show that each way works, not that somebody thinks of it.
- Whether it is funny.

## For the author: the one change to the shape that would help most
**Put an act of pretending between `store` and `gun`, and let the gun be guarded by paper instead of men.** Everything for it is on the map.

Why, from `npm run lab -- curve 14` on the first commit (two games alone, 7:04 and 12:39; docs/GAMEPLAY.md wants 10 to 14 minutes and four kinds of play):

| Act | Seconds | Of them fighting | |
|---|---|---|---|
| site | 65 / 68 | 57 / 54 % | the crane, 36 s: good |
| forge | 26 / 17 | 65 / 35 % | the bench is the best idea of the mission, and it is the shortest act |
| store | 191 / 304 | 78 / 99 % | |
| gun | 107 / 238 | 95 / 97 % | |
| learned | 34 / 131 | 38 / 88 % | |

`store` and `gun` together are 70 and 71 % of the mission, one after the other, and both are the same: get to a thing in the open while men come from all sides. Only climbing, sabotage and the bench differ from fighting. Nobody ever has to sneak or pretend.

The change, in four steps:
1. **New act `permit`, about 2:30, after `store`.** The goal is a sheet of paper: "Work on this gun has ended." Room 2203 in Ingram, (-653, 0.03, 213), level 2, about 85 m from the store and out of the smoke. The professor has the form, because everybody asks the professor. Weapons stay outside the door.
2. **It needs a stamp and a hat.** The stamp is on the desk of whoever sits at the bench, so the forge is seen a second time, after the boiler: cold, full of steam, and with nobody at the hammer. That is the place that comes back changed. The hat makes the walk across the lawn quiet, as it already does on the site.
3. **`gun` begins quiet.** From (-716, 14, 98) past the recruits (-723, 87) to the table (-750, 91), 35 m, weapon down. Whoever shoots or runs has the fight there is now, all of it. Whoever hands in the sheet has 55 s with the crew in the queue. Then the wedge or the hoist, and the match.
4. **The shot is where the fight starts, not where it ends.** Send the first and the second wave on `gun/hits` instead of on `gun/first`, and let `learned` be the way out through them, 60 to 90 s.

In numbers: `gun` from 95 % fighting to about 40 %, the longest fight in one piece from over four minutes to under two, and the straight run from 7:04 to about 10 minutes. This is an estimate from the lengths of the ways, not a measurement.

Before that, smaller, and perhaps the first thing to look at: the forge is over 17 to 26 s after it has begun. Whoever has just learned what the bench is, is already outside.

## Missing in build from my last jobs
The halls are all there. These raw files of the two measurements are not; if you want them, `git show f54ea8f:<path>`:
- `balance2/all-01-04.txt`, `balance2/sum-01-04.txt` (missions 01-04, 144 games)
- `balance3/answers-01 02 03 06.txt`, `balance3/sum-01 02 03 06.txt` (answers to habits, 32 games)

This branch starts at `build` 77ac5f7 and has `build` 5e06bbe joined. You had already taken in d254a33 with all ten. What is new since then: the reach in `life.ts` (seven numbers), two tests, this file. It merges without a conflict.
