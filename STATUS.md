state: ready
step: Life in mission 11: all ten are in, and an advice on the shape of the mission is at the end

## Take over
- New, mine: `content/missions/11-last-mile/life.ts`, `src/client/stage/missions/11-life.ts`, `tests/missions/life-11.test.ts`, the part "Life" in NOTES.md and in section 11 of SIGNALS.md.
- **Lines in files of the author:** `index.ts`: the import of `life.ts`; `...lifeSetup` at the end of `setup`; `...lifeProps` at the end of `props`; `alive('life', life)` as the first beat of `load`, `chase`, `run`, `wagons` and `gold`; in `porch`, `rest` became `rest, life`. `src/client/stage/missions/11.ts`: the import and one call, `life(f)`. **All of them came into `build` with the first four. For the other six nothing in these two files changes.**
- `build` is merged in, up to c18095e. The author's lines are kept everywhere.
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
**Lab**, 3 seeds, 300 s, on the current state of the mission: `build` c18095e, merged into this branch.

| | All life taken out | With the ten |
|---|---|---|
| finished | 19 of 21 | 21 of 21 |
| findings | "cannot finish" in `gold`, 2 games, at (-1302, 22, 63) | none |
| time of all 21 games together | 239 min | 224 min |
| `curve 11`, 3 seeds | 16:30, 13:00, 12:58 | 13:47, 13:40, 16:13 |

- **As clean as without, and not a minute longer** (24 s more on average in the curve, 43 s less per game in the lab: both are chance). No act waits for one of the ten, and none closes a road.
- **How it was measured.** Every signal the lab has not heard before restarts the four minutes after which it gives up. The ten send new signals, so the ordinary lab waits longer and flatters them. Both columns come from scratch copies in which `life/` does not count.
- **On my first commit,** as the brief asks: 13 of 33 before; 10 of 34 with the ten, counted the same way. The dead end in `chase` was there both times (19 and 21 games), and the author has removed it since. Dead ends of the pair in `wagons` and `gold`, which I first took for my own fault, came without my ten as well.
- `moments 11`: unchanged, "no big moment yet". All ten together cost less than 0.1 ms a tick.
- After the merge: types clean, `life-11` 21 of 21, `last-mile` 19 of 19, `all` 32 of 32, `core/save` 2 of 2, `c-signals` for mission 11. `life-11` shows that each of the ten runs by itself, that passing, watching, using and spoiling each come to an end, that it is the same after save and restore, and that a late joiner sees the same.
- Before the merge, not repeated since: `c-game` 2 of 2.
- **Red, and not from here.** `c-signals` for missions 1, 2, 4, 10, 12, 14 and 16, which I have not touched. On `f8c413c`, exactly the same with and without my work: `opening` 5, `b-game` 1 (mission 10, ladders), `stage` 4, `people` 2 (`people.json` is not in the pack here). `tools/cloud/setup.sh` said NOT READY before I began: 11 of 644 in `tests/sim` (acts:129, boss-yards:23, courage:74, course:416, fifth:46, manner:41 and 48, mission-tools:181, nerve:13, specialists:338, town:284). I have not looked into those.

## Pictures, please
One film of 60 s, mission 11, alone, **nobody shoots**: 12 s on the Square between the meter and the back of the truck, turn the handle once, stroke the dog. Then the blue sedan along the river road at about 18 m/s, from the bridge to the end of the lawn (points 150 to 690 of `river`; cut the straight between 360 and 550). If a second one is possible: drum and lance, points 830 to 1200, then the soccer field from the last street.

**What I could not judge, because nothing is rendered here:** how anything looks. Above all whether the shields of the jury and the disc of the guard sit in their hands, whether three men sit on the beam or in it, whether the lance goes through the glass and not through the roof, whether the kite made from the tent reads as a kite from 60 m, and the gait of the mare. Whether the jury can be read in two seconds. And whether any of it is funny.

## Needs from others
- **Sound** (`src/client/audio/signals.ts`, table `'11'`). Without these lines most of the ten are silent, and the joke of the jury, the smith and the drum is the sound behind you. They pass the type check and use only sounds that exist:

```ts
    'life/shrine/coin': told('life/shrine', ['coins', 2], ['film.bulb.on', -4, 0.5]), 'life/shrine/over': told('life/shrine', ['light.clunk', -2]), 'life/shrine/used': told('life/shrine', ['buzzer', -6]), 'life/shrine/bread': told('life/shrine', ['cloth.snap', -8]), 'life/shrine/spoiled': told('life/shrine', ['crowd.gasp', 0]),
    'life/dog/barks': told('life/dog', ['dog.bark', 2], ['dog.bark', 1, 0.4]), 'life/dog/runs': told('life/dog', ['dog.bark', 4], ['dog.bark', 3, 0.35], ['dog.bark', 1, 0.9]), 'life/dog/home': told('porch', ['dog.bark', 2], ['dog.bark', 1, 0.5]), 'life/dog/used': mute('the barks follow'), 'life/dog/spoiled': mute('he runs'),
    'life/jury/#': told('behind', ['shield.clack', 2], ['crowd.murmur.small', 0, 0.2]), 'life/jury/3': told('behind', ['shield.clack', 4], ['crowd.roar', -4, 0.15]), 'life/jury/prize': told('me', ['forge.hammer', -8, 0.4]), 'life/jury/ducks': told('life/jury', ['shield.clack', 3], ['shield.clack', 2, 0.08]), 'life/jury/used': told('life/jury', ['coins', -2]), 'life/jury/spoiled': told('life/jury', ['drop.shield', 4], ['crowd.gasp', 0]),
    'life/guard/shows': mute('a red disc'), 'life/guard/passes': mute('the whistle follows'), 'life/guard/whistles': told('behind', ['tell.whistle', 3]), 'life/guard/despairs': mute('the wagon is loud enough'), 'life/guard/ducks': mute('after a shot'), 'life/guard/jumps': told('life/guard', ['crowd.gasp', -4]), 'life/guard/used': told('life/guard', ['light.clunk', -4]),
    'life/smith/hiss': told('life/smith', ['forge.hammer', 1], ['steam', 2, 0.1]), 'life/smith/misses': told('behind', ['forge.hammer', 4], ['strike.shout', 2, 0.25]), 'life/smith/used': told('life/smith', ['forge.hammer', 0], ['forge.hammer', -1, 0.35]), 'life/smith/spoiled': told('life/smith', ['forge.hammer', 0]),
    'life/mare/runs': told('life/mare', ['horse.neigh', 2]), 'life/mare/stands': told('life/mare', ['horse.snort', 1]), 'life/mare/used': told('life/mare', ['horse.harness', 0]), 'life/mare/spoiled': told('life/mare', ['horse.scream', 2]),
    'life/drum/rolls': told('life/drum', ['drum.stroke.weak', 4], ['cart.roll', 4, 0.2], ['drum.stroke.weak', 5, 1.6], ['drum.stroke.weak', 6, 2.8], ['drum.stroke.strong', 6, 3.8]), 'life/drum/slips/#': mute('rolls follows'), 'life/drum/helped/#': mute('it goes up'), 'life/drum/beats': told('life/drum', ['drum.stroke.strong', 4], ['drum.stroke.strong', 4, 0.55], ['drum.stroke.strong', 5, 1.1]), 'life/drum/ducks': mute('after a shot'), 'life/drum/hit': told('life/drum', ['drum.stroke.strong', 8], ['drum.stroke.weak', 4, 1.4]),
    'life/joust/chirps': told('life/joust', ['car.horn', -6]), 'life/joust/alarm': told('life/joust', ...[0, 1, 2, 3, 4, 5, 6].map((n): [string, number, number] => ['car.horn', 1, n * 1.3])), 'life/joust/used': told('life/joust', ['light.clunk', 0]), 'life/joust/shot': told('life/joust', ['spark', 3], ['car.horn', -4, 0.2]),
    'life/kite/lifts': told('life/kite', ['cloth.snap', 5]), 'life/kite/pulls': told('life/kite', ['cloth.snap', 7], ['strike.shout', 2, 0.4]), 'life/kite/used': mute('he stays down'), 'life/kite/free': told('life/kite', ['rope.cut', 3], ['cloth.snap', 6, 0.3], ['flag.flap', 4, 0.8]),
    'life/light/swaps': told('life/light', ['spark', -4], ['film.bulb.on', -2, 1.6]), 'life/light/used': told('life/light', ['film.bulb.on', 0]), 'life/light/ducks': told('life/light', ['light.clunk', 0]),
```

- **Lab** (`tools/lab/play.ts:120`): signals that begin with `life/` should not count as news, as `encounter/` does not. Every new signal restarts the four minutes after which a game counts as stuck. With life in a mission the lab finds a dead end later, or not at all.
- **Residents:** a school crossing guard with a paddle (`life/guard`, now `coach` with a pole and a shield), two students who push something heavy (`life/student0`, `1`), a neighbour who carries a battery (`life/bearer`).
- **Models**, if somebody has an hour: a parking meter. Mine is put together from a pole, a box and a helmet.

## Open
**For the author: why 19 of 33 games stopped at (-440, -17, -321) in `chase`.** Seen by replaying the control's game on `f8c413c`. **Nothing is wrong at that place.** It is only where a runner is when the four minutes of the lab are over: the last thing it had not heard before is "They took the river road." at 0:57, and it stops at 4:57.
- **He runs, and the truck keeps its distance.** From 1:00 on he runs at 7.0 m/s and the truck does 6.7 m/s on average. `flight` in `crew.ts` lets it roll at 5 m/s when it is more than 150 m ahead and at 11 m/s between 80 and 150 m. Whoever comes at 7 m/s is therefore held at 150 m: the gap was 149 to 188 m, 155 on average, for four minutes. It would have gone on like that to the end of the road.
- **He never takes a car,** because the goal is a point on the street 40 m ahead of him and never a car. "Any car. Go!" is said once, at 0:11. He runs past 13 working cars within 15 m, one of them at 1.8 m. A person would probably take one. The machine goes where the goal is.
- **Already cured in `build`:** the thieves stall when nobody has driven for 12 s (`truck/bored`). There the control finishes, and no game of mine stopped in `chase`.
- **What that leaves:** the truck can now be won without a chase. In the game I traced on `build` (seed 3 of the curve) he had it at 1:31 after 78 s on foot, and had not driven a metre. If that is not wanted, let them stall later, or bring the nearest car into the goal for the first seconds only. I have tried neither.

**For the author: the one change to the shape that would help most. Give back the wheels.** The mission is about driving, and whoever plays it by its goal mostly walks. Measured on `build` c18095e without my ten:
- In three games of `curve 11`, 94 of 1912 seconds with a fight near were spent at the wheel: 5%. "3:44 of the same fight, in the open, riders", from 6:26 in `wagons`, 2 of 3 games.
- **Where it begins:** `run`, river road, about 1010 m (seed 3, 2:24). She is pulled across a saddle, the goal becomes the rider, and the player gets out and runs after him. Her rider is faster. From there to the end, ten and a half minutes, he never sits in a car again, although one stands 13 to 30 m away for the first minute.
- **The change:** in `run`, `wagons` and `gold`, as long as nobody drives, the goal is the nearest car that goes, within 200 m, and the truck before all others. `lift` brings one if there is none. As soon as somebody drives, the goal is what it is now. That also makes a loss a short scene of its own, 20 to 40 s on foot to the next car, instead of a second mission on foot.
- **Tried in a scratch copy with the ten, in `chase` as well:** 33% of the fighting at the wheel instead of 14%, and `curve` has nothing to complain about.
- **What it does not do:** it is no shorter (16:31, 13:29, 15:39), the machine is helped on 8 times instead of 5 or 6, and the lab finishes 18 of 19 instead of 21 of 21. In `chase` it does harm, 3 to 4 minutes instead of 1 to 2, because the thieves now stall for whoever comes on foot. So leave `chase` as it is. The change without `chase` I have not tried.
- **Tried, and no help** (on `f8c413c`): to switch the director off and send everybody away when nobody has had a car for 12 s.
