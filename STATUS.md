state: working
step: build `fbde4cf7` merged, the van and the endless restart in `lean` mended: lab 43 of 43, no rule broken. **Not clean:** `moments 09` calls "goes down" missed on seeds 2 and 3 (19 of 21), I am looking at it. (The commit before this one said clean; that was wrong.) Everything below is still the round before

## Take over

`origin/build` is merged up to `552917b`, and everything below was measured with that engine and with the city of `cloud-inputs-1224-1021`. You already have the first half of this round in build. Nothing outside my own files is changed; my new tests stand in the parts you split my test file into.

The new city has the tower with its beam, thank you: nothing needs compiling any more.

### 1. "It ends in `down` instead of `end`"

Reproduced with `c77885ae` and the released city, seed 1. **My mission, not the map.** The player on eight had nothing to do: the boards wait until the crown above has come down, and that waited for him to go further from it. So the lab's player went for the next thing in sight, a roll of cloth on *five*, straight below, walked out of the front window at (−8.4, 12.7), died, began again on nine and did the same thirty times.

- The rolls are there only once somebody is on seven or below.
- The boards wait twelve seconds for the crown, no longer.

### 2. "Moment never began" in `lean`, six games

Reproduced on `f295c93` with the released city, all six. **Nobody was put or led to a wrong place, and no line of the engine is wrong.** (86, 33) is where they stood after falling. Who begins in act `lean` had to fight on eight for some 25 seconds. On `86eaa4c4` it was 22; the lab's player loses patience at 25, goes up to nine and out of the window on the hill side, and then my mission left the moment out, because somebody was "already further down". It had been hanging by a thread before. Two holes of mine: in act `lean` itself neither the silence nor the fetching back applied, and "somebody is below" was asked before "fetch him".

- In `lean` the silence holds, nobody new comes near them, and whoever leaves eight is brought back after nine seconds, by whatever way.
- Whoever fights too long is pulled to the boards, and whoever runs away from them again and again sees it begin the third time.

Test: `nobody misses the moment: not for a fight, not for the stairs, and not through a window`, five ways of missing it. It fails on the version before.

### 3. "Waiting" in `cloth`, pair 1

**Your case, a pair on five, I could not reproduce**: more than a dozen games of pairs on four states, all to the end. I cannot say what it was.

One of the same name did turn up, in another place: a player who is safe on eight and does not look round had nothing to do for up to 32 seconds, because the half hangs until somebody has faced it. Now it waits ten seconds less for him. Test: `whoever is across and does not look round has the way on within half a minute`.

### 4. The late joiner

The city you had then still had the tower without the beam. `stages.ts` names the panels of the new beam, and in the old tower those numbers belong to **the house next door**. The server knocked down 12 to 40 of its panels with every stage, and nobody's machine was told. 44 panels after the first stage, 192 after the third, the numbers you had. A stage now takes only what belongs to the tower, with a test. `tests/net/life.ts 09-top-down` `late`, `loading`, `back`, `asleep`: good.

### 5. Out of the way

`Later`, `square`, `queue` and `remap` are gone, and so is my helper for men who flee (Need 8). The torn edge catches along 14 metres instead of 7, over the desks, now that the hand leads one along to where there is room (Need 5).

### 6. New: the bales

Out of "Reasons to help each other". The lift needs ballast, and that was a button beside the shaft. Now two bales stand at the far end of the red floor, 10 m away, and four men come down while one pulls. With a hand on it one has only a pistol: so one pulls and the other covers, or both pull and are nearly twice as fast. For three or four, one bale is enough. The floor is askew, and with every jolt they slide two metres by themselves: whoever does nothing gets away too, half a minute later.

### 7. What the lab found on the way

- The man behind the door on nine gets it open himself after two minutes. One player tried for four to pick up the crowbar, which wanted the key held; now it takes one press.
- Two of theirs in one place: one steps aside, whoever he is, also on the ramp, and of two who have fled into the same corner one gives up and sits down.
- **The drive was too long at its first stop.** The lab's players get out now when a car has not moved for 17 seconds, and that was how long he looked in. It takes twelve now. And whoever then walks ahead no longer ends the scene: the sister drives after him.

### The curve

`npm run lab -- curve 09`, one player who goes straight for the goal, seeds 1 to 4:

| | Before all this | Last round | Now |
|---|---|---|---|
| Minutes | 2:48, 3:21 | 11:46, 10:42, 9:52, 9:55 | 11:21, 11:41, 11:29, 11:17 |
| Kinds of play (counted by me) | 3 | 8 | 8 |
| Longest nothing at all | 0 s | 4 s | 7 s |

Nobody was helped on, nobody had to start again. One remark of the lab, in 1 of 4 games: "3:01 the same fight (indoors, foot), from 4:08 in down", one second over the three minutes. I left that.

## Tested

On the pushed state, `npm run lab -- 09 --seeds 3 --budget 1500`. No rule broken:

```
09-top-down
player                    finished  by accident  quiet s   KB/s  step ms   broken rules
moment, plays along       1 of 1                       0      0      0.0   
moment, looks away        1 of 1                       0      0      0.0   
moment, stops             1 of 1                       0      0      0.0   
moment, runs back         1 of 1                       0      0      0.0   
moment, shoots elsewhere  1 of 1                       0      0      0.0   
moment, goes down         1 of 1                       0      0      0.0   
moment, stays behind      1 of 1                       0      0      0.0   
wanderer                  3 of 3                       0     19      6.9   
control                   1 of 1                       0      9      6.1   
sitter                    3 of 3                       0     11      6.4   
jumper                    3 of 3                       0     13      6.6   
runner                    3 of 3                       2     25      7.5   
vandal                    3 of 3                       2     17      8.7   
backtracker               3 of 3                       0     18      6.3   
driver                    3 of 3                       2     25      7.7   
speedrunner               3 of 3                       0     12      7.2   
pair                      3 of 3                       0     14     10.0   
pacifist                  3 of 3                       0     22     12.4   
trespasser                3 of 3                       0      9      7.5   

41 games, 303 minutes of play in 753 s (2309 s of computing). Lists: content/missions/<mission>/LAB.md
```

- **Step time.** The column is the slowest hundredth of the worst game, with several games at once on four processors. One game alone on the machine: 4.2 ms with one player, 5.7 with two, about 1 on average. Below your 6, but the leaning itself still has single steps of 20 to 25 (Need 2). After the merge it was 8.6 at first: Need 1, avoided in `dazed` in `people.ts`.
- `lab -- moments 09`, seven habits, seeds 2 to 4: 20 of 21. "Runs back", once, had the first part in sight for 50 %, and more than half is asked. Played one small commit earlier, before `dazed`; the lab above has all seven habits once on the final state.
- `tests/missions/top-down*.test.ts`: 65 tests, all pass.
- `tests/net/life.ts 09-top-down`: `late`, `loading`, `asleep`, `back` good. `every-*` 47 of 48 (`14-office-hours goes on the same way every time a checkpoint ... is loaded`); `all` and `c-signals` 42 of 48 (missions 1, 2, 4, 12, 14 and 16: cues without a description). Mission 9 is good everywhere. These also one commit earlier.
- `npx tsc --noEmit`: nothing in my files. Five errors in `tools/lab/arrow.ts` (`dive` on `World`), as they stand in the build.
- **Nobody has seen any of it.** The bales are drawn where they are pulled; what that looks like I cannot say from here.

## Pictures, please

1. **Film, act `lift`, two players:** pulling the bales while four men come down. Does one understand without a word that they have to go to the shaft, and that the other one had better cover?
2. **Film, from `lift` to `ward`.** The ride on the roof of the car: is it clear that one stands on something that is being loaded? Can one see the two men below, and the basket coming up?
3. **Film, from `last` to `look`.** Do nearly two hundred men who make room look like a crowd, or like pieces being pushed? Does one see who the brother is?
4. Still, act `door`: the crooked frame with the light under it. Does one see that it will not open, and where the bar is one floor up?
5. Stills: the hospital with the crack over the beds; the archive with the three ropes, and the same ropes from outside at the windlass; the aerial lying down and standing.
6. Film, 60 s, nobody shoots, down from ten to one with a stop at each small situation: boots (10), sweeper (9), telephone (7), window cleaner (6), copier (4), listener (2), seventh bowl (1). Do they look like men with something to do?
7. Still open from before: the leaning through the player's eyes, from `lean` to `cloth`; and from outside, (175.5, −5.4, 101.7) → (148.3, −5.4, 64.4).

## Needs from others

Done since the last round, thank you: the map that mends itself, the guard's hand, men who flee round obstacles, the real things for the small situations, nearly all sounds, and the city with the beam. What is left:

1. **`src/sim/army.ts:475`, a fault, 7 ms a step.** `a.jam[i] === 5` calls `freePosition`, and the counter goes on only at line 1224. A man who is dazed (`a.stun`, line 587) leaves the loop before that, so it stays at 5 and he is searched a way out in every step. Seen on `552917b`: one player who goes straight for the goal, seed 1, soldier 193 on the sliding half, 546 steps. `&& !a.stun[i]`, or setting it to 6 after the search, would do.
2. `src/shared/course.ts`, `loose()`: things that have come to rest are tried again in every step for as long as the floor is steep, and all of it is worked out anew when the start of a piece changes. Leaving things alone that have rested for a second would do. (With director-learns.)
3. `src/sim/lure.ts`, `stepTo`: four ways for everybody (`lane & 3`). More than four men led to different places throw each other's way out. (With director-learns.)
4. `tools/lab/person.ts` and `players.ts`: nobody there can pull a `heavy` thing. They stand beside my bales until the house lets them slide. Holding use while `p.use === 'drag'` for something that is no person, and walking to the goal, would do. Every mission with a `heavy` needs it.
5. `src/sim`: a piece that waits. The half hangs until everybody has seen it, and for that I move `course.state.starts` myself. And a `when` for the end of a `big`; today only `goto` or `lasts` end it.
6. `src/sim`, `Land`: soldiers do not know course pieces. `rubble` in `people.ts` cuts the squares out by hand.
7. The engine takes a table top for a floor and puts people on it. `tables` in `people.ts` puts them beside it.
8. `src/sim`: `weaponsLowered` binds only the four. A truce in which the others stop too is hand work (`truce` in `below.ts`).
9. `src/sim`: a wounded man who is hidden (`mode: 'hide'`) can still be lifted by somebody standing over him. I move him away as well.
10. `src/sim/mission.ts`: `active: false` in the definition of a prop is accepted and does nothing. Only `setProp` in the setup works.
11. `src/client/audio`: `cloth/horn` (I send `host/recall` in its place), `ward/crack`, and new: `five/askew`, wood that slides over floorboards.
12. `src/client/stage/lines.ts`: a place for the speakers `surgeon` and `caller`, the second at the telephone on seven, as if down a line. Both fall back to the party.
13. Street population walks against glass at (118, −33, 59), (130, −32, 35) and (123, −31, 30).
14. `tools/city/heroes/jc-kellam`: the lobby's curved wall (panels 1709 to 1719) runs out through the outer wall beside the entrance. This mission takes three of them out, others near the tower still have it.
15. Weather: torn cloud with a hard low sun. There is only `overcast`.
16. Residents: a **window cleaner** (overall, harness, cap). `janitor` stands in for him.
17. `src/sim`: soldiers who come down the ramp in front of the tower, around (131.9, −34.0, 86.7), stand up to 0.4 m deep in it. I have not looked for the cause.

## Open

- **The whole tower does not lean, half of it does.** The other half has to stand: one jumps to it, and the rest of the mission goes down through it.
- Only in act `down`: if somebody is below eight for good before anybody has reached the boards, the leaning is left out and the boards open. From act `lean` on nobody can leave it out.
- A crew of four can split up over the new parts. The tests play one, two and four to the end, but how two of them share the lamp and the beds has only been seen by machines.
- The first stone's corner is a way down for whoever falls through it, and then the rest of the radio call is left out.
- In the opening a hand should take the cup. No body can do that yet, so it goes over the edge.
- The sloped red sheet above the beam round the roof is still only drawn. One sees it from outside.
