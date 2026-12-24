state: ready
step: Mission 2 is built, tested and played by machines from the first act to the last, all of it can go into build. What is left needs eyes, or somebody else's folder
## Take over
- `content/missions/02-toll-road/` (all of it), section 02 of `content/missions/SIGNALS.md`
- `src/client/stage/missions/02.ts`, `src/client/stage/missions/toll-kit.ts`: they type-check and pass the stage tests, nobody has seen them
- `tests/missions/toll-road.test.ts` (new), the part for 02 in `tests/missions/strip.test.ts`
- `src/client/stage/film/scenes/toll-road.ts` is as it was. I read both films against the new acts and they still fit

What is new since `build` had it last, in one breath: a shield wall that opens for one volley and closes; three loads by the scale, one per truck; an engine that boils on the chain; two men who build a breastwork behind the others; the deck in eleven parts; a stair up to it for whoever is on foot; a motel where nobody comes any more, because their road is gone.
## Tested
All of it on commit 0d99844, which has `build` 8e9ab0e in it.

| Command | Result |
|---|---|
| `npm run lab -- 02 --seeds 3 --budget 300` | 25 games, **25 finished**, none by accident, **no rule broken**, at most 28 KB/s. 120 minutes of play in 326 s. There was no time for 16 more of the 41 |
| `npm run lab -- moments 02 --draw` | all seven players saw every part |
| `node --test tests/missions/toll-road.test.ts` | 36 of 36: every way through, the reversal, a late joiner in six parts of it, a crew of four, save and restore |
| `node --test tests/missions/strip.test.ts` | 13 of 13 |
| `node --test --test-name-pattern=02-toll tests/missions/every-2.test.ts` | 3 of 3 |
| `node --test tests/stage/stage.test.ts` | 52 pass, 5 fail, none of them about 02, see "Needs from others" |
| `npx tsc --noEmit` | 3 errors, all in `tests/missions/c-pilot.ts` and `c-places.ts` |

The whole list of 41 games last ran on an earlier commit (a3d645a, before the last merge): 41 of 41 finished, three notes about men standing in one another.

`npm run lab -- numbers 02`, players who can be hurt, 12 minutes at most:

| Crew | Seed | Result | Knocked out | Longest act |
|---|---|---|---|---|
| 1 | 1 | **not finished**, in `out` after 720 s | 4, one checkpoint | `gate` 618 s |
| 1 | 2 | 527 s | 1 | `gate` 231 s |
| 1 | 3 | 681 s | 1 | `out` 412 s |
| 2 | 1 | 446 s | 1 | `out` 302 s |
| 2 | 2 | 271 s | 1 | `out` 142 s |
| 4 | 3 | 641 s | **16**, one checkpoint | `out` 256 s |

No wound of 210 without a tell (29 more not known), nobody of 8 struck while helpless, 91 s between two losses at the least. BAD: the same group again within two, 7 times alone and 8 together.
These six games vary a lot. One merge earlier the same crew of four finished in 348 s with nobody knocked out, and none of the three alone finished.
## Pictures, please
Hour 17.8, rain, as the acts set it. x, y, z in world metres.

**Three films of real play, one person who does not know the mission.** These decide more than anything I can measure.
1. From act `line`, two minutes. *Do they see by themselves that the wall opens for a volley and that the truck is the key? Do they find the way off the bridge and down the grass at (2505, -26, -372), or do they drive at the lit sign and into the rail?*
2. From act `out`, until the man with the tray. *Where do they look when it groans? Do they know when they are the ones who climb? Is the drop frightening, or only sudden?*
3. From act `strip` to the open gate, with sound. *Which load do they take, and why? Do the lines sound like people?*

**Stills**
| What | Camera | Target | Question |
|---|---|---|---|
| the picture of the mission | 2619, -23.5, -479 | 2596.7, -24.5, -450.7 | slate, headlights, shields: is it the one in the brief? |
| the gate falling, chain tight | 2532, -29, -404 | 2551, -29.5, -411 | does it fall into the road and look heavy? |
| loads by the scale | 2400, -26.5, -382 | 2392, -28, -377 | can one tell the three apart from the driver's seat? |
| workmen's stair | 2650, -30, -414 | 2637.3, -28, -422.6 | does it look built by those people, and like the way up? |
| the truck hanging, step `climb` | 2634, -16.5, -420 | 2620, -22, -428 | headlights on the road below, is the slab steep enough to believe? |
| after it, step `look` | 2630, -16.8, -428 | 2606, -16.4, -428 | the hole, the fire in it, the column that stands and stares |
## Needs from others
**Lab** (`tools/lab`, `src/lab`)
- `led()` in `src/lab/adapter.ts:182` replaces the mission's marker by the middle of `big.place` after 60 s in the act. Whoever sits in a car then steers straight at it. Before the last merge that held one person-like player at the stair under the bridge for two minutes; the same three games with the marker left alone (`after = 1e9`) all finished. Wanted: only when there is no target, or never for somebody in a vehicle.
- `tools/lab/players.ts`, picking things up: it takes what lies within 3 m of height, so two players stood on the workmen's stair for a minute over a rifle that lay under it. Wanted: give up after some seconds, or count the way there.
- `vandal()` and `joyride()` in `tools/lab/players.ts:215` and `:235` are never called, so `vandal` and `driver` play exactly what `runner` plays. After the `wanderer` line in `disobey().play`: `else if (name === 'vandal') { vandal(f, s, i); return f; } else if (name === 'driver') joyride(f, s, i);`. I ran them that way in a private copy; both found real faults here, now fixed.

**Engine** (`src/sim`, `src/shared`)
- `vehicles.ts:215`: one spearman stops a car, stays standing, and does it again: 476 to 26 health in 0.8 s, measured. Wanted: a pause for each man, or his spear breaks. Worked around for the mission's truck only (`spears` in `road.ts`).
- `Course.placed` in `src/shared/course.ts:332` works out the same pose many times in one tick, about a third of a tick here. Remembering the last answer took the middle tick from 2.0 to 1.27 ms. Tried on 02 in a private copy only, and before the last two merges. Rename `placed` to `find` and put in front of it:
```ts
private quick: { tick: number; key: number; slot: Placed }[] = [];
private placed(i: number, tick: number): Placed {
  const { starts, thens, held } = this.state, q = this.quick[i], on = this.def.pieces![i].on;
  const under = on === undefined ? 0 : (starts[this.index.get(on)!] ?? 0) * 31 + (thens[this.index.get(on)!] ?? 0) * 17;
  const key = starts[i] * 7 + thens[i] * 3 + under + held.length * 1e9;
  if (q && q.key === key && q.tick === (key === 0 ? 0 : tick)) return q.slot;
  const slot = this.find(i, tick);
  this.quick[i] = { tick: key === 0 ? 0 : tick, key, slot };
  return slot;
}
```
- Men the director or the street life sends stop in one another: `director` at (2726.5, -27.5, -615.5), `strip/street` at (2442.5, -26.7, -292.4), where a patrol halts on two who sit there already. Seen in the 41 games before the last merge, not in the 25 after it.
- The director repeats itself: `special/horn` is the most frequent group by far, and `numbers` calls that BAD.

**Others**
- `tests/missions/c-pilot.ts:5` imports `soundSources`, which `12-quiet-floor/places.ts` does not export; `c-places.ts:6` imports `spurs`, which `11-last-mile/places.ts` does not export.
- `tests/stage/stage.test.ts`: three tests need `assets/built/characters/people/people.json`, which is not in the cloud's packed inputs, also after running `setup.sh` again. "12-quiet-floor starts from any act" finds two things under one name (144, 145). "blackout, toppling, active shot points" fails with "Cannot set properties of undefined (setting 'position')"; I did not look for the cause.
## Open
- **Nobody has seen any of it.** No picture was taken here. Light, colours, models, faces and whether the slab is believable: not judged.
- **Whether it is fun: not judged.** Machines show that it works, that it is fair and that it can be finished. How the climb feels, whether the lines sound right, how loud the deck groans: that needs a person.
- **Alone, and between gate and ramp, it may be too much.** Seed 1 was driven 150 m off the road by five to nine pursuers and spent ten minutes in `gate`; the crew of four was knocked out 16 times, twelve of them in `out`, and not once on the build before. I left the numbers of men alone: six games that vary this much are no reason to change them. A person should say whether it is hard or tiresome.
- **"Runs back" on seed 5 misses two parts of the moment** (`hangs` 35%, `abyss` 0%). The official seed 1 sees all of it, and so did seeds 2 and 3.
- All six person-like players took the same way through the first four acts. The other ways work, a test proves each, but whether people find them I do not know.
- The marker in `line` changes every fifty metres. I do not know whether that looks like help or like nerves.
