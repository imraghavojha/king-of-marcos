state: ready
step: Life in mission 11: all ten are in, and an advice on the shape of the mission is at the end

## Take over
- New, mine: `content/missions/11-last-mile/life.ts`, `src/client/stage/missions/11-life.ts`, `tests/missions/life-11.test.ts`, the part "Life" in NOTES.md and in section 11 of SIGNALS.md.
- **Lines in files of the author, `index.ts`:** the import of `life.ts`; `...lifeSetup` at the end of `setup`; `...lifeProps` at the end of `props`; `alive('life', life)` as the first beat of `load`, `chase`, `run`, `wagons` and `gold`; in `porch`, `rest` became `rest, life`. **`src/client/stage/missions/11.ts`:** the import and one call, `life(f)`.
- Nothing of my last job was missing in `build`. It arrived there as one commit, so the old branch is joined with a merge that keeps `build` exactly as it is, and no push had to be forced.

| | Where | In one line |
|---|---|---|
| shrine | Square | A chaplain blesses a parking meter, and three men queue with a coin |
| dog | Square, behind the truck | He knows who is in the trunk. Later he sits at her door |
| jury | river road, 376 m | Three men on a beam give your driving one to three shields |
| guard | river road, 500 m | A school crossing guard shows which half the wagon leaves free |
| smith | river road, 676 m | A farrier has shod a car. All four tyres |
| mare | river road, 1144 to 1380 m | A saddled horse without a rider runs level with your door |
| drum | river road, 1684 to 1712 m | Two students roll a kettle drum up a slope. It rolls back |
| joust | river road, 2368 m | A car with a lance through the windscreen and a hoarse alarm |
| kite | soccer field | Half a tent in the wind lifts a soldier off his feet |
| light | Holland Street | A neighbour carries batteries so that the light is on before dark |

Two hands more are faster at the drum, the kite and the light. No new regions, nothing within 7 m of the middle of the five streets, no group called `street` or `pack`.

## Tested
- **Lab**, 3 seeds, 300 s. Any signal the lab has not heard before restarts its four minutes, so with my ten the ordinary lab waits longer and shows too good a number: 27 of 30 finished. For a fair comparison I repeated it in a scratch copy in which `life/` does not count:

| | Before (`f8c413c`) | With the ten (`bc06218`), `life/` not counted |
|---|---|---|
| finished | 13 of 33 | 10 of 34 |
| dead end in `chase`, about (-440, -17, -321) | 19 games | 21 games |
| dead end in `load`, (-348, -21, 591) | 1 | 1 |
| inside a wall, (-152, -26, 679) | 3 | 2 |
| new: dead ends in `gold` and `wagons`, "waiting", "nothing happens" | not found | two games of the pair |

- **The last row made me look closer, and it is not the ten.** One game ended because of an old fault in the goal (see "Open", 1). With that fault corrected in two scratch copies the pair finishes 6 of 8 without the ten and 6 of 8 with them, and dead ends in `wagons` and `gold` are there without them as well.
- **So it is about as clean as before, and not cleaner.** Three games more or less in 34 are within what one seed changes.
- **Time for whoever goes straight for the goal** (speedrunner, 8 seeds and the control): 85 minutes for nine games before, 70 with the ten. No act waits for one of them, and none of them closes a road. The difference is chance, but it is not a minute longer.
- `moments 11`: unchanged, "no big moment yet".
- Types: clean. `life-11` 21 of 21: each of the ten runs by itself, passing, watching, using and spoiling each end, the same after save and restore, and a late joiner sees the same. `last-mile` 16 of 16, `all` 32 of 32, `core/save` 2 of 2, `c-game` 2 of 2, `c-signals` for mission 11.
- Still red, and exactly as red on `f8c413c`, before I began: `opening` 5, `b-game` 1 (mission 10, ladders), `stage` 4, `people` 2 (`people.json` is not in the pack here), `c-signals` for missions 1, 2, 4 and 14. `tools/cloud/setup.sh` says NOT READY for the same reason: 11 of 644 in `tests/sim` fail (acts:129, boss-yards:23, courage:74, course:416, fifth:46, manner:41 and 48, mission-tools:181, nerve:13, specialists:338, town:284). I have not looked into those.

## Pictures, please
One film of 60 s, mission 11, alone, **nobody shoots**: 12 s on the Square between the meter and the back of the truck, turn the handle once, stroke the dog. Then the blue sedan along the river road at about 18 m/s, from the bridge to the end of the lawn (points 150 to 690 of `river`; cut the straight between 360 and 550). If a second one is possible: drum and lance, points 830 to 1200, then the soccer field from the last street.

**What I could not judge, because nothing is rendered here:** how anything looks. Above all whether the shields of the jury and the disc of the guard sit in their hands, whether three men sit on the beam or in it, whether the lance goes through the glass and not through the roof, whether the kite made from the tent reads as a kite from 60 m, and the gait of the mare. Whether the jury can be read in two seconds. And whether any of it is funny.

## Needs from others
- **Sound** (`src/client/audio/signals.ts`, table `'11'`). Without these lines most of the ten are silent, and the joke of the jury, the smith and the drum is the sound behind you. They pass the type check and use only sounds that exist:

```ts
    'life/shrine/coin': told('life/shrine', ['coins', 2], ['film.bulb.on', -4, 0.5]), 'life/shrine/over': told('life/shrine', ['light.clunk', -2]), 'life/shrine/used': told('life/shrine', ['buzzer', -6]), 'life/shrine/bread': told('life/shrine', ['cloth.snap', -8]), 'life/shrine/spoiled': told('life/shrine', ['crowd.gasp', 0]),
    'life/dog/barks': told('life/dog', ['dog.bark', 2], ['dog.bark', 1, 0.4]), 'life/dog/runs': told('life/dog', ['dog.bark', 4], ['dog.bark', 3, 0.35], ['dog.bark', 1, 0.9]), 'life/dog/home': told('porch', ['dog.bark', 2], ['dog.bark', 1, 0.5]), 'life/dog/used': seen, 'life/dog/spoiled': seen,
    'life/jury/#': told('behind', ['shield.clack', 2], ['crowd.murmur.small', 0, 0.2]), 'life/jury/3': told('behind', ['shield.clack', 4], ['crowd.roar', -4, 0.15]), 'life/jury/prize': told('me', ['forge.hammer', -8, 0.4]), 'life/jury/ducks': told('life/jury', ['shield.clack', 3], ['shield.clack', 2, 0.08]), 'life/jury/used': told('life/jury', ['coins', -2]), 'life/jury/spoiled': told('life/jury', ['drop.shield', 4], ['crowd.gasp', 0]),
    'life/guard/shows': seen, 'life/guard/passes': seen, 'life/guard/whistles': told('behind', ['tell.whistle', 3]), 'life/guard/despairs': seen, 'life/guard/ducks': seen, 'life/guard/jumps': told('life/guard', ['crowd.gasp', -4]), 'life/guard/used': told('life/guard', ['light.clunk', -4]),
    'life/smith/hiss': told('life/smith', ['forge.hammer', 1], ['steam', 2, 0.1]), 'life/smith/misses': told('behind', ['forge.hammer', 4], ['strike.shout', 2, 0.25]), 'life/smith/used': told('life/smith', ['forge.hammer', 0], ['forge.hammer', -1, 0.35]), 'life/smith/spoiled': told('life/smith', ['forge.hammer', 0]),
    'life/mare/runs': told('life/mare', ['horse.neigh', 2]), 'life/mare/stands': told('life/mare', ['horse.snort', 1]), 'life/mare/used': told('life/mare', ['horse.harness', 0]), 'life/mare/spoiled': told('life/mare', ['horse.scream', 2]),
    'life/drum/rolls': told('life/drum', ['drum.stroke.weak', 4], ['cart.roll', 4, 0.2], ['drum.stroke.weak', 5, 1.6], ['drum.stroke.weak', 6, 2.8], ['drum.stroke.strong', 6, 3.8]), 'life/drum/slips/#': seen, 'life/drum/helped/#': seen, 'life/drum/beats': told('life/drum', ['drum.stroke.strong', 4], ['drum.stroke.strong', 4, 0.55], ['drum.stroke.strong', 5, 1.1]), 'life/drum/ducks': seen, 'life/drum/hit': told('life/drum', ['drum.stroke.strong', 8], ['drum.stroke.weak', 4, 1.4]),
    'life/joust/chirps': told('life/joust', ['car.horn', -6]), 'life/joust/alarm': told('life/joust', ...[0, 1, 2, 3, 4, 5, 6].map((n): [string, number, number] => ['car.horn', 1, n * 1.3])), 'life/joust/used': told('life/joust', ['light.clunk', 0]), 'life/joust/shot': told('life/joust', ['spark', 3], ['car.horn', -4, 0.2]),
    'life/kite/lifts': told('life/kite', ['cloth.snap', 5]), 'life/kite/pulls': told('life/kite', ['cloth.snap', 7], ['strike.shout', 2, 0.4]), 'life/kite/used': seen, 'life/kite/free': told('life/kite', ['rope.cut', 3], ['cloth.snap', 6, 0.3], ['flag.flap', 4, 0.8]),
    'life/light/swaps': told('life/light', ['spark', -4], ['film.bulb.on', -2, 1.6]), 'life/light/used': told('life/light', ['film.bulb.on', 0]), 'life/light/ducks': told('life/light', ['light.clunk', 0]),
```

- **Lab** (`tools/lab/play.ts:120`): signals that begin with `life/` should not count as news, as `encounter/` does not. Every new signal restarts the four minutes after which a game counts as stuck. With life in a mission the lab finds a dead end later, or not at all.
- **Residents:** a school crossing guard with a paddle (`life/guard`, now `coach` with a pole and a shield), two students who push something heavy (`life/student0`, `1`), a neighbour who carries a battery (`life/bearer`).
- **Models**, if somebody has an hour: a parking meter. Mine is put together from a pole, a box and a helmet.

## Open
**1. For the author: a fault in the goal, one word.** `guest.ts:202`, `return lane(c, her(c));`. `lane` always leads 40 m on towards the west. Whoever has left her behind is led away from her, up to Holland Street, and nothing happens there: she was at (-1162, 20.6, 13.5) and waited, the players stood at (-1513, 26, -197). The same on `f8c413c`, without my files. With `lane(c, her(c), 'any')`, tried in scratch copies, that dead end did not come again in 8 games of the pair, and seed 1 of the curve took 7:09 and was helped on once, instead of 13:49 and seven times. Seed 2 was as before.

**2. For the author: the one change to the shape that would help most. Wheels first.** This is a mission about driving, and whoever plays it by its goal walks through it.
- `curve 11` before my work: slower than 9 m/s for 722 of 829 s in seed 1, and in seed 2 for all 1200 s but one. The 4:21 "of the same fight" is on foot, against riders.
- Two places. **`chase`, from the Square on:** the goal is a point on the street behind the truck. The control runs after it on foot for 4:57 and stops at (-440, -17, -321); 19 of 33 games end there. **`run`, river road at 2080 m:** the truck is lost at 3:22 when she is taken, and then he fights 8 to 12 men between 2060 and 2176 m for three minutes, while a car stands 16 to 36 m away.
- **The change:** as long as nobody drives, the goal in `chase`, `run`, `wagons` and `gold` is the nearest car that goes, within about 200 m. `lift` brings one if there is none. As soon as somebody drives, it is what it is now. That also gives the mission a kind of play it does not have, three or four times: on foot, 20 to 40 s, to the next car.
- **Tried in a scratch copy, together with 1:** 14 of 24 games finished instead of 10 of 34, and the control finished. 7 games instead of 21 stopped in `chase`, now at its end. In the curve 37% of the seconds with a fight near were spent at the wheel instead of 18% (three seeds each, both with 1), and "the same fight" is no longer reported. **Not better:** the length (14:31, 16:47, 15:36), and the machine is still helped on eight or nine times.
- **Take care of one thing.** Those 7 games stop beside the truck, which stands free at the end of the road at (-1093, 19.3, 18). His own car, three metres away, is nearer, and he gets into that again. So in `chase` the truck comes before every other car as soon as no thief is at its wheel. I have not tried that part.
- **Tried, and no help:** to switch the director off and send everybody away when nobody has had a car for 12 s. 13:42, 17:07, 17:02, and in one game a fight of 5:31.

**3. A dead end I have only seen.** With two players the driver can circle in front of the wagon wall for three minutes, at 5 to 7 m/s, while the goal jumps between (-1137, 20, -4) and a point near the second player, who is still on foot 700 m back.
