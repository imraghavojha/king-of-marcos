# Continuing after a build change

An intact checkpoint still wins, including the retry point from before an exact quit. If the body is from another build or fails the trial step, solo and the friends host use the last checked act at or before the saved one. A removed name starts the mission. The lab can still enter any act directly. Decisions already recorded at migration survive rewinds and subsequent migrations.

**Developer tested on 736f8fba9 with the checker on this branch.** Of 143 names, the 16 openings matched. Only one further entrance met the fallback test. In 09 look the two routes put the player at (112, −35.4, 122) and (112, −35.61, 122) with the same guns, sent `film/down` and finished on tick 577. The other 126 later names go back to the opening of **that mission** after an incompatible save. This can cost most of a mission. It preserves completed missions and campaign decisions, but local fights, pickups and dialogue can recur.

The first pass on 09 counted a staged staircase as a fatal fall. The fixture now resets the fall origin as the tower tests do, and walks the car-park route out of the van encounter. Thirteen samples follow a gate the fixture could not complete. The closing cues were checked separately to completion. The existing four-player [tower test](../../../tests/missions/look-09.test.ts) also passed on the generated list, including the full collapse and retry. Exact compatible saves bypass this entire table.

## Repeating the comparison

From the root, run a separate short job for each number 01 through 16, then generate both this table and the runtime list together. For a long map use two jobs, e.g. `09:1` and `09:0`. Run both halves on the same code.

```sh
KOM_QUICK=1 tools/heavy.sh node --experimental-strip-types --no-warnings tools/lab/start-at.ts 11
KOM_QUICK=1 tools/heavy.sh node --experimental-strip-types --no-warnings tools/lab/start-at.ts --write
```

The per-mission JSON under `reports/start-at` keeps the complete lists of differences. The table prints two names per category and a count of the rest. Distances are rounded to metres. Seed 1, one player, built city. These are developer tests of the simulation. No keys, picture, browser storage, network, or complete game is claimed.

* **Logic** uses the short route in [act-route.ts](../../../tools/lab/act-route.ts). Start once at the opening, run the act logic, supply travel, elapsed time, prop activations, fight outcomes and set-piece steps, then let the engine check progression again. This preserves earlier changes in one world. **Staged after** names the first gate the fixture did not satisfy. Comparisons downstream are diagnostic only. Neither is a recording of ordinary play.
* **Bot** with a tick means an actual first arrival replaced the corresponding staged sample. To collect those samples set `KOM_ENTRIES` to an empty directory in the next seed-1 solo contact run and pass the same directory to the checker. Use a fresh directory per build. An act skipped on that route still has the short comparison. This table uses staged simulation checks throughout.
* The other side uses the same fresh save for every [startAt](../../../src/sim/start-at.ts) call, like [progression.ts](../../../tools/lab/progression.ts). Compare players, inventories, seats, active and used props, people and their condition, living group counts, vehicles and occupants, goal text and position, and counter values whose keys are read by later script code. Counter access is traced on the staged route, including computed keys. A direct start that leaves on the first tick fails. A new spawn can stand up to 5 m from the player, a person 2 m away, other points 0.5 m away, all within 1 m vertically. These are provisional tolerances for standing beside a mark.
* A quiet closing film with an explicit entrance, no goal or beacon and the same player position can qualify separately. Both worlds must complete on the same tick within 20 seconds, issue the same film cues, need no input and emit no dialogue or campaign decision. Otherwise any measured difference or unresolved gate rules out the entry. This deliberately errs toward replay. A mismatch alone does not prove the mission hangs.

## What settlement still needs

These are open script responsibilities. The shared repair applies lasting arrivals and settlement in order. It cannot infer events that only happen in a beat.

| Mission | Missing from a fresh start |
|---|---|
| 01 | Carry the neighbour, breach and truck state through the run and drive. Required scene pickups now include the first rifle. |
| 02 | Leave the lane, free the diners and Harold, account for Ines, the batteries, lowered gate and convoy. |
| 03 | Keep the cook free, keys taken and van at the wash, with the arrival and hiding clocks. |
| 04 | Preserve the arena result, midnight, open grilles, tower evacuation and road party. |
| 05 | Carry the stopped bells, sky turn, current, keeper and cable car past their scenes. |
| 06 | Remove the pen gates, relocate the eight, retire the yard fight and leave the board down. |
| 07 | Record the dam break and flood ending, boat and rescues, and retire the corresponding offers. |
| 08 | Restore inspection, coats, cast substitutions, Herald result and boarding before the final reading. |
| 09 | Preserve radio and door work, fallen floors, lift, patients, restraints and van during the descent. |
| 10 | Preserve the stopped trial, released prisoners, generator, crossing, judge, key and waiting room. |
| 11 | Restore the theft, pickup and driver, trunk, Ybarra, wagon gate and the correct porch. |
| 12 | Keep the right floor, list, alarm, exits and copyist outcome. Campaign precedence alone cannot rebuild the cast. |
| 13 | Restore the queue, crossing, passenger count and coach at the bend. |
| 14 | Restore crane passage, boiler, store, gun and answer at the bench. |
| 15 | Retire gym jobs and carry the herd, riders, duel and officers to the field and ridge. |
| 16 | Preserve the siege result, breach, stockade, procession and sky outcome before class. |

## Comparisons

| Mission | Act | Reference | Differences | Continue |
|---|---|---|---|---|
| 01 | home | logic | same | home |
| 01 | run | logic | player 29 m · props life/ice, life/nurse +2 · people mate, runner3 · groups shop | home |
| 01 | armed | logic | player 10 m · props life/car, life/monitor +9 · people mate, runner3 +1 · groups shop, bridge +7 | home |
| 01 | truck | logic | props leads, life/car +5 · people mate, runner3 +5 · groups drive/street, truck/street +6 · counters dressed, ease/touched/0 +2 | home |
| 01 | drive | logic | props leads, cables +4 · people mate, runner3 +5 · groups sim/leaves0, sim/leaves1 +4 · counters ease/touched/0, ease/was/0 | home |
| 01 | overpass | logic | player or seat · props leads, cables +11 · people mechanic, mate +6 · groups shop, bridge +11 · vehicles truck, hit +1 · counters guidance/5 | home |
| 02 | line | logic | same | line |
| 02 | strip | logic | player 311 m · props life/stocking, life/kettle · groups stables · goal 179 m · counters loose, offered +1 | line |
| 02 | ines | logic | player 148 m · props bar, load/doors +7 · groups host, cornermen +17 · counters loose, offered +2 | line |
| 02 | batteries | logic | player 11 m · props bar, load/doors +9 · groups knock, trunks +20 · counters loose, offered +4 | line |
| 02 | fare | logic | props bar, load/doors +10 · groups knock, trunks +20 · counters loose, offered +5 | line |
| 02 | gate | logic | props bar, load/doors +10 · groups knock, trunks +21 · goal 162 m · counters loose, offered +7 | line |
| 02 | stall | logic | player 162 m · props bar, load/doors +10 · people walt, rosa +1 · groups knock, trunks +22 · counters way/who, freed +9 | line |
| 02 | out | logic | props bar, ines/window +3 · people walt, rosa +1 · groups knock, trunks +23 · counters way/who, freed +10 | line |
| 02 | motel | logic | player 17 m · props bar, ines/window +2 · people walt, rosa +1 · groups knock, trunks +21 · vehicles truck · counters way/who, freed +9 | line |
| 03 | among | logic | same | among |
| 03 | kitchen | logic | player 26 m · props warm/0, warm/3 · groups pickets, yard · counters mouth/act, moths/at +18 | among |
| 03 | supper | logic | groups pickets, yard · goal · counters mouth/act, mouth/until +25 | among |
| 03 | house | logic | props breakerPin · groups mess, lamp +27 · goal 7 m · counters mouth/act, mouth/until +38 | among |
| 03 | keys | logic | player 7 m · props breakerPin · groups mess, lamp +25 · counters mouth/act, mouth/until +46 | among |
| 03 | lane | logic | player 1 m · props breakerPin, keys · groups mess, house +30 · counters mouth/act, mouth/until +51 | among |
| 03 | ride | logic | player 10 m · props breakerPin, keys · people cook · groups mess, hunt +29 · vehicles van · counters mouth/act, mouth/until +35 | among |
| 03 | wash | logic | player 325 m · props breakerPin, keys · people cook · groups mess, hunt +29 · vehicles van, delivery · goal 124 m · counters mouth/act, mouth/until +31 · skip hide | among |
| 03 | hide | logic | player 154 m · props breakerPin, keys · people cook · groups mess, hunt +31 · vehicles van, delivery · counters mouth/act, mouth/until +5 · skip home | among |
| 03 | home | logic | props breakerPin, keys · people cook · groups soaped, mess +117 · vehicles van, delivery · goal 18 m · counters mouth/act, mouth/until +7 | among |
| 04 | Below | logic | same | Below |
| 04 | The bowl | logic | player 46 m · props bars, mouth +2 · people painter, trainer +1 · groups champion, wait/r1 +10 · vehicles walter · goal · counters life, falls +61 | Below |
| 04 | The tower | logic | player 77 m · props bars, mouth +2 · people painter, trainer +1 · groups champion, wait/r1 +10 · vehicles walter · counters life, falls +61 | Below |
| 04 | Out | logic | player 51 m · props bars, mouth +2 · people painter, trainer +1 · groups champion, wait/r1 +11 · vehicles walter · counters life, falls +21 | Below |
| 04 | The road | logic | player 158 m · props bars, mouth +2 · people painter, trainer +1 · groups champion, wait/r1 +20 · vehicles walter · counters rd/camp, away | Below |
| 05 | shore | logic | same | shore |
| 05 | coats | logic | player 4 m · props knock, shutter +1 · groups precentor, ushers · goal 13 m · counters ticket, cups +2 | shore |
| 05 | hall | logic | player 13 m · props door, shutter +3 · groups precentor, ushers +1 · goal 6 m · counters ticket, cups +8 | shore |
| 05 | lake | logic | props bandstand, door +4 · groups precentor, ushers +1 · counters cups, voice/until +60 | shore |
| 05 | sky | logic | props bandstand, door +12 · groups precentor, ushers +6 · vehicles glass, bell0 +4 · counters cups, voice/until +57 | shore |
| 05 | house | logic | player 21 m · props bandstand, door +13 · groups precentor, ushers +6 · vehicles glass, bell0 +4 · counters cups, voice/until +34 | shore |
| 05 | reeds | logic | props bandstand, door +13 · groups bell0, bell1 +10 · vehicles glass, bell0 +4 · counters cups, voice/until +15 | shore |
| 05 | far | staged after reeds | props bandstand, door +17 · groups bell0, bell1 +11 · vehicles bell0, bell1 +3 · counters cups, voice/until +17 | shore |
| 05 | ride | staged after reeds | props bandstand, door +18 · groups bell0, bell1 +13 · vehicles bell0, bell1 +5 · counters cups, voice/until +20 | shore |
| 05 | call | staged after reeds | props bandstand, door +18 · groups bell0, bell1 +13 · vehicles bell0, bell1 +5 · counters cups, voice/until +21 | shore |
| 05 | lamp | staged after reeds | props bandstand, door +18 · groups bell0, bell1 +13 · vehicles bell0, bell1 +5 · counters cups, line +19 | shore |
| 06 | yard | logic | same | yard |
| 06 | doors | logic | props keys · goal 38 m · counters laces/n, pilgrim +12 | yard |
| 06 | keys | logic | player 21 m · props keys · counters laces/n, pilgrim +15 | yard |
| 06 | pens | logic | counters laces/n, pilgrim +13 | yard |
| 06 | out | logic | player 15 m · props cell/NW, cell/SW +3 · groups van, host2 · counters pilgrim, saint +22 | yard |
| 06 | missing | logic | props cell/NW, cell/SW +7 · groups van, host2 · counters father, hound +18 | yard |
| 06 | ready | logic | props cell/NW, cell/SW +6 · groups van, host2 · counters father, hound +19 | yard |
| 06 | board | logic | props cell/NW, cell/SW +9 · groups van, host2 +2 · goal 8 m · counters father, hound +15 | yard |
| 06 | dark | logic | player 20 m · props cell/NW, cell/SW +4 · groups van, host2 +1 · goal 6 m · counters father, hound +29 | yard |
| 06 | zero | logic | player 6 m · props cell/NW, cell/SW +5 · groups van, host2 +1 · counters father, hound +43 | yard |
| 06 | roof | logic | player 92 m · props cell/NW, cell/SW +5 · groups van, host2 +7 · goal 23 m · counters father, hound +33 | yard |
| 06 | star | logic | player 23 m · props cell/NW, cell/SW +7 · groups van, host2 +8 · counters father, hound +15 | yard |
| 07 | rain | logic | same | rain |
| 07 | bed | logic | groups bed/street · counters dam/next, saw/was +39 | rain |
| 07 | dam | logic | counters dam/next, saw/was +39 | rain |
| 07 | drum | logic | props wedge0, wedge1 +1 · counters dam/next, saw/was +45 | rain |
| 07 | water | logic | props wedge0, wedge1 +3 · goal 2 m · counters dam/next, saw/was +74 | rain |
| 07 | tide | logic | player 38 m · props wedge0, wedge1 +4 · people angler · groups marooned, holdouts +1 · counters dam/alarm, dam/breaks +61 | rain |
| 07 | lake | logic | player 145 m · props wedge0, wedge1 +12 · people gardener, angler · groups marooned, holdouts +52 · vehicles gate, glass +1 · goal · counters dam/alarm, dam/breaks +199 | rain |
| 07 | horse | logic | player 145 m · props wedge0, wedge1 +12 · people gardener, angler · groups marooned, holdouts +52 · vehicles gate, glass +1 · goal · counters dam/alarm, dam/breaks +199 | rain |
| 07 | drift | logic | player 145 m · props wedge0, wedge1 +12 · people gardener, angler · groups marooned, holdouts +52 · vehicles gate, glass +1 · goal · counters dam/alarm, dam/breaks +199 | rain |
| 07 | after | logic | player 44 m · props wedge0, wedge1 +14 · people gardener, angler · groups marooned, holdouts +52 · vehicles gate, glass +1 · counters dam/alarm, dam/breaks +109 | rain |
| 08 | queue | logic | same | queue |
| 08 | wardrobe | logic | player 17 m · groups post · goal 10 m · counters play/began, play/line +16 | queue |
| 08 | call | logic | player 21 m · props coat/coats · groups post · counters play/began, play/line +20 | queue |
| 08 | play | logic | player 13 m · props coat/coats · groups inspector, post · counters play/began, play/line +22 | queue |
| 08 | storm | logic | player 6 m · props coat/coats · groups inspector, post · counters bend, bend/act +23 | queue |
| 08 | wood | logic | player 9 m · props rig/swing, rig/deck +3 · groups inspector, post · goal · counters bend, bend/act +23 | queue |
| 08 | battle | logic | player 9 m · props rig/swing, rig/deck +3 · groups inspector, extras +1 · goal · counters bend, bend/act +23 | queue |
| 08 | swords | logic | player 9 m · props rig/swing, rig/deck +3 · groups inspector, extras +1 · goal · counters bend, bend/act +23 | queue |
| 08 | death | logic | player 9 m · props rig/swing, rig/deck +4 · groups inspector, extras +1 · goal · counters bend, bend/act +23 | queue |
| 08 | herald | logic | props rig/swing, rig/deck +6 · groups inspector, extras +2 · counters bend, bend/act +14 | queue |
| 08 | fall | logic | props rig/swing, rig/deck +7 · groups inspector, extras +2 · counters bend, bend/act +36 | queue |
| 08 | bridge | logic | player 9 m · props coat/coats, coat/king +2 · groups inspector, extras +2 · goal 25 m · counters bend, bend/x +33 | queue |
| 08 | page | logic | props coat/coats, coat/king +2 · groups inspector, extras +3 · counters guidance/12 | queue |
| 09 | roof | logic | same | roof |
| 09 | knocking | logic | props radio, roll0 +2 · groups breach0, breach1 +4 · counters braced, floors/open +19 | roof |
| 09 | door | logic | props candles, sweeper +4 · groups breach0, breach1 +4 · goal 14 m · counters braced, floors/open +29 | roof |
| 09 | down | logic | player 12 m · props candles, sweeper +6 · groups breach0, breach1 +4 · goal 19 m · counters braced, floors/open +29 | roof |
| 09 | lean | staged after down | props plumb, radio +5 · groups breach0, breach1 +4 · counters braced, floors/open +30 | roof |
| 09 | cloth | staged after down | player 6 m · props radio, roll0 +2 · people guard · groups breach0, breach1 +6 · counters braced, floors/open +37 | roof |
| 09 | lift | staged after down | player 12 m · props radio, roll0 +2 · people guard · groups breach0, breach1 +8 · goal 9 m · counters braced, floors/open +38 | roof |
| 09 | ward | staged after down | player 12 m · props radio, load0 +1 · people guard, cleaner · groups breach0, breach1 +12 · counters braced, floors/open +47 | roof |
| 09 | saws | staged after down | props radio, lamp · people guard, cleaner · groups breach0, breach1 +13 · counters braced, floors/open +55 | roof |
| 09 | last | staged after down | player 13 m · props shore, radio +3 · people guard, cleaner · groups breach0, breach1 +11 · counters braced, floors/open +61 | roof |
| 09 | drive | staged after down | props radio, lamp · people guard, cleaner +1 · groups wounded, breach0 +14 · counters braced, floors/open +66 | roof |
| 09 | out | staged after down | player 73 m · props radio · people guard, cleaner +1 · groups wounded, breach0 +15 · counters braced, floors/open +66 | roof |
| 09 | look | staged after down | props radio · people guard, cleaner +1 · groups wounded, drive/post +13 · counters voice/until, air/0 · matched film/down | look |
| 10 | market | logic | same | market |
| 10 | place | logic | props rope, boots +2 · counters hush, life +42 | market |
| 10 | shot | logic | player 74 m · props rope, boots +2 · goal 41 m · counters hush, life +42 | market |
| 10 | houses | logic | player 41 m · props rope, awning +2 · groups houses/street · goal 50 m · counters hush, life +38 | market |
| 10 | list | logic | props plug, rope +3 · counters hush, life +41 | market |
| 10 | two | logic | props plug, rope +3 · counters hush, life +42 | market |
| 10 | one | logic | props plug, rope +3 · counters hush, life +43 | market |
| 10 | wire | logic | props plug, rope +3 · counters hush, life +44 | market |
| 10 | drag | logic | props plug, rope +3 · counters hush, life +44 | market |
| 10 | power | logic | player 13 m · props plug, rope +4 · goal 29 m · counters hush, life +45 | market |
| 10 | star | logic | player 27 m · props plug, rope +4 · groups dark · goal 23 m · counters hush, life +44 | market |
| 10 | court | logic | player 32 m · props plug, nails +5 · groups dark, below · goal 4 m · counters hush, life +49 | market |
| 10 | names | logic | props plug, nails +5 · groups dark, sim/leaves0 +4 · goal · counters hush, life +63 | market |
| 11 | load | logic | same | load |
| 11 | chase | logic | player 8 m · props cooler, bonnet +1 · groups crew, chase/street · counters stolen, life/dog/runs +40 | load |
| 11 | garage | logic | player 866 m · props cooler, bonnet +1 · groups crew, run/street · vehicles #20 · counters stolen, walks +49 | load |
| 11 | run | logic | player 871 m · props cooler, bonnet +1 · groups crew, run/street +9 · vehicles ride, #20 +1 · goal 842 m · counters stolen, walks +58 | load |
| 11 | wagons | logic | player 1146 m · props cooler, bonnet +2 · groups crew, run/street +11 · vehicles truck, #20 · goal 35 m · counters walks, lift/waits +65 | load |
| 11 | bed | logic | player 35 m · props cooler, bonnet +4 · groups crew, run/street +15 · vehicles truck, #20 · goal 938 m · counters walks, lift/waits +66 | load |
| 11 | ride | logic | player 939 m · props cooler, bonnet +4 · groups crew, run/street +15 · vehicles truck, #20 +1 · goal 1148 m · counters walks, lift/waits +73 | load |
| 11 | gold | logic | player 1149 m · props cooler, bonnet +4 · groups crew, run/street +15 · vehicles truck, #20 +1 · goal 1142 m · counters walks, lift/waits +66 | load |
| 11 | porch | logic | player 1608 m · props cooler, bonnet +4 · groups crew, run/street +16 · vehicles truck, #20 +1 · goal · counters away/12, away/13 +10 | load |
| 12 | candles | logic | same | candles |
| 12 | quiet | logic | player 43 m · props exam, strap +2 · people reader/0, reader/1 +4 · groups monk/steps, monk/circle +25 · counters people, ear/steps +36 | candles |
| 12 | dark | logic | player 45 m · props exam, strap +2 · people reader/0, reader/1 +4 · groups monk/steps, monk/circle +25 · goal 20 m · counters people, ear/steps +39 | candles |
| 12 | fire | logic | player 27 m · props list, exam +3 · people reader/0, reader/1 +4 · groups monk/steps, monk/circle +25 · counters people, ear/steps +41 | candles |
| 12 | door | logic | player 25 m · props rope, silence +13 · people reader/0, reader/1 +4 · groups monk/steps, monk/circle +25 · goal 82 m · counters people, ear/steps +27 | candles |
| 12 | names | logic | props rope, silence +14 · people reader/0, reader/1 +4 · groups copyists, blind +25 · goal · counters fire, fire/her +19 | candles |
| 13 | rain | logic | same | rain |
| 13 | queue | logic | props button, kettle +3 · people wall0, wall1 · groups out/street, street +1 · counters post/wall0, post/wall1 +8 | rain |
| 13 | tower | logic | player 72 m · props card, pan +7 · people wall0, wall1 · groups out/street, street · goal 4 m · counters post/wall0, post/wall1 +16 | rain |
| 13 | out | logic | player 33 m · props button · people wall0, wall1 +2 · groups out/street, street +1 · goal 43 m · counters life, cross/red +10 | rain |
| 13 | counted | logic | player or seat · props button, timetable · people wall0, wall1 +2 · groups out/street, street +4 · vehicles coach · counters guidance/4 | rain |
| 14 | site | logic | same | site |
| 14 | forge | logic | props life/printer, life/wait +1 · groups gun/street, forge/street +3 · counters life, way +15 | site |
| 14 | store | logic | props life/printer, life/planes · groups gun/street, store/street +3 · counters life, way +19 | site |
| 14 | gun | logic | player 3 m · props life/printer · groups gun/street, behind +2 · counters life, way +22 | site |
| 14 | learned | logic | props life/printer, life/wedge +3 · groups gun/street, behind +3 · vehicles #0 · counters life, way +23 | site |
| 14 | last | logic | props life/printer, life/aim · groups gun/street, behind +2 · vehicles #0 · counters guidance/5 | site |
| 15 | stable | logic | same | stable |
| 15 | ready | logic | player 3 m · props life/mare · people life/vet · groups camp, stampede/street +6 · vehicles ride0, ride1 +3 · counters shut/3, shut/4 +16 | stable |
| 15 | stampede | logic | props saddles, life/mare · people life/vet · groups camp, stampede/street +6 · vehicles ride0, ride1 +3 · counters shut/3, shut/4 +19 | stable |
| 15 | ride | logic | props saddles, life/tread +1 · people life/vet · groups camp, life/tie/mare +5 · vehicles ride0, ride1 +3 · counters n/goal/15, talk/to +13 | stable |
| 15 | field | logic | player 1 m · props saddles, life/tread +1 · people life/vet · groups line, camp +6 · vehicles mare, grey +6 · counters n/goal/15, talk/to +21 | stable |
| 15 | duel | logic | props saddles, life/tread +1 · people life/vet · groups rider, camp +10 · vehicles mare, grey +6 · counters n/goal/15, talk/to +26 | stable |
| 15 | officers | logic | player 158 m · props saddles, life/tread +1 · people life/vet, life/one +1 · groups rider, life/tie/mare +13 · vehicles mare, grey +8 · counters talk/to, keeps/saddles1 +38 | stable |
| 15 | ridge | logic | props saddles, life/tread +1 · people life/vet, life/one +1 · groups rider, hall/watch +21 · vehicles mare, grey +8 · counters talk/to, keeps/saddles1 +40 | stable |
| 15 | last | logic | props saddles, life/tread +1 · people life/vet, life/one +1 · groups rider, camp +22 · vehicles mare, grey +9 · counters guidance/8 | stable |
| 16 | wall | logic | same | wall |
| 16 | breach | logic | props basket · groups hill, quad/street +9 · counters still, lamps | wall |
| 16 | quad | logic | props life/shirts, life/laces +5 · people breach/0, breach/1 +2 · groups hill, quad/street +11 · counters still, lamps +6 | wall |
| 16 | hill | logic | people breach/0, breach/1 +2 · groups hill, quad/street +16 · counters still, breach/ruins +2 | wall |
| 16 | king | logic | props life/shirts, life/laces +5 · people breach/0, breach/1 +2 · groups hill, quad/street +16 · counters sky | wall |
| 16 | class | logic | props life/shirts, life/laces +8 · people breach/0, breach/1 +2 · groups hill, quad/street +13 · goal · counters guidance/5 | wall |
