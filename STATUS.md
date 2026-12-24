state: working
step: tents for every camp are done, mission 2 first. Pictures T1 to T3 decide.

# The things missions play with

## Tents: what is new

Every camp has tents of cloth now. Six kinds: three wedges of different size, sag and patches, a wall tent, a round one and a low one, most of them also with the lamp out. Then what a truck leaves of the three of mission 2, two lean-tos, one adrift, and an awning that hangs, falls and lies.

- The cloth hangs between where it is held: ridge, corners, pegs, seams. A wet one hangs deeper. Seams every 0.72 m with stitches, bolts of slightly different tone, darker from the ground up and where water runs, mud at the hem, one rope loose, patches, a flap that hangs open, and something else in front of each.
- Lamp inside: the cloth glows through, brightest beside the lamp, with somebody's shadow on it. In mission 2 the shadow in the brown tent is that of a woman who really sits there.
- 1,705 to 2,481 triangles for a tent near by, 126 to 259 from 27 m on. One material for all of them, no textures of its own. The wind is a few sines on the graphics chip.
- **Nobody has seen one yet.** What it costs in milliseconds is not measured either: that needs the Mac, `npm run bench` on Low.

| Mission | Before | Now |
|---|---|---|
| 2 | three flat ridge tents | three kinds, each with its flat one; a guest in one of them |
| 1 | none | five on both sides of the road at breakfast, acts `drive` and `overpass`, all dark |
| 3 | fires and men, no tent | six on the parking spaces, one of each kind, three of them lit |
| 4 | ten flat ones on the field | ten of all six kinds, three of them lit |
| 7 | flat awnings | lean-tos while the water is below them, a tent adrift, a soaked one on the load |
| 10 | a flat awning | one that hangs, one that comes down, one that lies |
| 11 | two flat ones | two kinds |
| 15 | none | four for the staff on Blanco's lawn, three on the ridge |
| 16 | none | three behind the wall, with somebody in one, two on the Quad |
| City | flat ones on roofs | the same tents with cloth that hangs, 266 triangles at most |

## Take over

Everything is in `src/client/stage/things/` and `tests/stage/things.test.ts`; `README.md` there has the table and how to pitch one. No mission, score or shared file is changed on this branch.

| Patch in `things/swaps/` | |
|---|---|
| `02-tent` | **First.** |
| `01-tent`, `03-tent`, `04-tent`, `07-tent`, `10-tent`, `11-tent`, `15-tent`, `16-tent` | in any order, none needs another |
| `city-tent` | tents on roofs, `world/buildings/occupation.ts`. If houses are baked with what hangs on them, those have to be baked again |
| `01`, `14` | of the round before. Not in `build` 05868b40 because both missions had changed under them; made again for it |
| `13` | of the round before, still fits, is not in |
| `picture-tent-row` | for one picture only, see below. Never commit it |

All other patches of the rounds before are in `build` 05868b40, and so I have deleted them here. `build` 05868b40 is merged.

## Tested

On `build` 05868b40, with all patches in `swaps/` applied (without `picture-tent-row`):

- `tests/stage/things.test.ts`: 16 of 16. `tsc`: only the five foreign errors in `gait.test.ts`.
- Every patch applies alone, and all together in both orders tried.
- Every act of missions 1, 2, 3, 4, 10, 11, 14, 15 and 16 was run and what the stage draws was listed: all tents are drawn, no errors. Mission 7 was listed on the `build` before only.
- **Not run to the end: the test files of the missions.** They were stopped for the lab before one had finished. On the `build` before, with the patches: `toll-road` 75 of 75 (with `02-tent` only), and with all of them `gym` 24, `last-mile` 20, `first-day` 15, `water-lake` 14, `blanco-15` 28, `caught` 4, `ground-15` 3 pass; `stage.test.ts` 1 of 57 fails, as it does without them.

## Pictures, please

Tents first. Apply all `-tent` patches. Three pictures decide it, all in mission 2, which begins at 17:10 in rain; the camp stands in every act before `motel`, best with nobody near it:

- **T1, near by, lamp inside.** Camera (2591.3, -24.1, -445.6), target (2586.8, -24.6, -444.8): the lit tent with the shadow of a cloak and a hat. Then camera (2591.8, -24.1, -442.9), target (2592.4, -24.6, -438.3): the brown one with somebody in it. Is it cloth, does it hang, is that a person's shadow or a stain?
- **T2, from inside.** Camera (2593.6, -24.2, -439.3), target (2592.1, -24.7, -437.1), and in the other (2587.5, -24.2, -446.1), target (2585.8, -24.7, -444.1). Does the weave show, does the lamp blind?
- **T3, six in a row from 30 m.** With `picture-tent-row` as well: camera (2650, -30.1, -408), target (2680, -31, -408). The same from 25 m: does one see the change from far to near? Then from 6 m along the row.
- T4. Mission 2, a tent after the truck has been over it, from 4 m. Cloth on the ground, or a stone?
- T5. Mission 4, the field from the stands, and the round tent at (1330.4, -36.1, -170.1) from 6 m.
- T6. Mission 10, the awning at (-185.8, -25, 700.1), 1 s and 4 s after it comes down. Mission 7, the tent adrift.
- T7. A roof with tents of the army, from the street.

Of the last round, what is not seen yet. If there is time for eight only: A to H.

- **A.** Mission 13, act `across` with `hook/taut`, from the parapet: does the chain hang from the roof down to the nose of the bus in one piece? Before it did not, every piece lay across the way.
- **B.** Mission 10, the generator in the yard from 2 m, and the ring of candles in the hall from below.
- **C.** Mission 16, the gate of the stockade from behind, at (-148.5, -7.2, 6.8) looking east: is it in front of the logs, does the bar lie in its hooks? Then 2 s after `stockade/falls`.
- **D.** Mission 8, the three pin rails and the crank at the edge of the stage, 2.5 m, seen from the lectern. Do they look at one, does the rope go up without crossing anything?
- **E.** Mission 6, the last bar: it lies across its door now and not along the way. Right so?
- **F.** Mission 7, the big drum from where one beats it.
- **G.** Mission 4, the mast winch and the lashings of the tower, whole and cut.
- **H.** Mission 11, the ice chest on her lap in the truck, and the hamper with its lid open.
- Mission 9, the field radio and the crowbar in somebody's hand. Mission 5, the grate before and after. Mission 1, the lockers with one door open. Mission 15, the halyard. Mission 3, the bolt of the cooler. Mission 2, the open hood from where one works. Mission 14, the gun on its bench. Mission 12, the desk with the book.

Of the rounds before, what is still open. If there is time for six only: 17, 18, 21, 22, 23 and 1.

1. Mission 8, scene `death`, 4 s after the king has come down. Camera (147.5, -31.6, 266), target (146, -30, 255.5). Night, inside. Is it one king, or a board in front of a pile of blocks?
2. Mission 8, scene `storm`, 1.3 s after `event/wave`. Camera (147.5, -32, 267), target (146.5, -33, 257). Do the waves read as painted sea?
3. The prompter's box from the stage. Camera (145.6, -32.6, 259.3), target (147, -33.4, 262). Does she sit in it, and is her head inside the shell?
4. Mission 9, storey 4, two metres in front of the copier while a man sits on it, at `copier/flash` + 0.8 s. Is the light under the glass, and does he sit on it and not in it?
5. Mission 9, storey 7, the telephone from 1.2 m, once ringing and once after it was answered. Does the cord reach the receiver?
6. Mission 9, storey 10, the cake from 1 m, whole and cut.
7. Mission 10, the yard behind the row, 4 m in front of the first snowman at (-226, -23.6, 631), camera at z 635, after `snow/helmet`. Does the helmet sit on him?
8. Mission 10, the first door at (-178.72, -23.1, 667.3) from the street, 3 m, after `chalk/0` + 4 s. Can one read C + M + B, and is it chalk and not a lamp?
9. Mission 10, the rope of coats from the ground at (-188.3, -27, 743). Coats or sausages?
10. Mission 6, the mascot between his candles at (613.4, -36.06, 139.3), from 2.5 m on the altar's side (camera at x 610.9, y -34.9). Does the head sit on his shoulders, or do they show through?
11. Mission 6, the pilgrim at (613.6, -36.11, 119.4) from behind and to the side, 3 m. Do his feet stand on the belt, and can one read 25.9?
12. Mission 5, the fourth bell with the coat, from a boat 5 m away, dusk and fog as they are. A coat round a bell?
13. Mission 7, the table in the east camp from 1.5 m, before anybody has touched it. Does one see at once that it is this river and this dam?
14. Mission 7, the pin at (464.2, -43.15) in `water`, from where the player stands, night. Does it still catch the eye?
15. Mission 3, the table in `supper` from the door, eight candles lit. Do the flames sit on the wicks?
16. Mission 3, the net in the air between the two men, 5 m. Does one see a net or a cobweb?
17. Mission 5, act `ride`: from the cabin, down, while the creature passes under it. Skin and ribs, or a chain of sausages? Do the pieces read as one body?
18. Mission 5, act `house`: the theatre under water, from the seats towards the stage with the trident on it. Does one see that the boat in it is the crew's own, with its glass wells?
19. Mission 5, act `sky`, from the foot of the tower: both cabins and the big wheel. Does the shell sit on the cabin, and can one still get in at the open side?
20. Mission 5, the three herons at (884, -38.4, -503), (845.1, -38.6, -520) on its log, and (576, -38.5, -168): standing, then at `heron/0` + 2 s.
21. Mission 6, act `roof`, the horns at (602.3, -19.1, 84.2) from 3 m in front of them, before and after `splice`. Horns or lamps? Is it clear that the cable is cut?
22. Mission 6, the cage of basketballs at (577.7, -31.1, 77) from the row below, before and after `balls/go`. Are the balls in it, and does it stand on the row?
23. **First of all.** Mission 3, act `wash`: from the seat of the car, between two brushes that turn. Bristles, or sticks?
24. Mission 3: the sign on the roof from 6 m, lit and dark. Does one read a bowl of soup without a word?
25. Mission 7, on the branch of its author: brace and king post from the bed of the river, night, a lamp above them. Do they hold the wall, and does the chain start at the ring?
26. Mission 4, the lance rack behind the south gate at bowl (24, 66), from the groom's side, 3 m. Do the four saddles sit on their pegs, and do the lances go past them?
27. Mission 4, the slate on the barrel at bowl (37.4, 19.4) from 1.5 m. Can one see who is the favourite?
28. Mission 12, storey 4, the chessboard at (-384, 13.8, 66) from 1 m by lamplight. Can one tell the men from one another?
29. Mission 12, storey 4, the chest on its way between its two men, from the side. Do their hands meet the loops of rope?
30. Mission 14, the printer on its sheet, from 2 m, standing. Parts laid out by size, or rubbish?
31. Mission 15, the groom leading the mare, from the side, 4 m. Does the rope go from the ring under her chin to his hand?
32. Mission 16, the chessboard on its bench from 1 m, and the ironing board with a shirt on it.
33. Mission 1, the ice machine at (3471.9, -31.4, -333.6) from 2.5 m in front of it, while ice falls. Does the helmet stand on the grate?
34. Mission 1, the pram at (3539.8, -31.9, -263.1) from 2 m. A pram, and nobody in it?
35. Mission 11, the meter at (-157, -26.2, 698) from its west side, 1.5 m, before and after `life/shrine/used`. Does the flag come up behind the glass?
36. **Mission 11, the tent in the air** from the street at (-1280, 23, 60), with the man on the ground in the picture. Half a tent, or a striped wing? Does the rope reach the knot?
37. Mission 11, the three shields and the STOP paddle from the car at 40 m, at 15 m/s. Can one count the shields, can one read the word?
38. Mission 13, the line of bags at (-551, 14.3, -19.2) before and 3 s after `cases/fall`. Do they lie on the floor, along the line?
39. Mission 13, the cart on the ramp, half way up, from the side. Do its wheels stand on the ramp?
40. Mission 13, the sign at (-498.2, 9.9, -80.2) from the other pavement: hand, man, and shot dead.

## Needs from others

- Whoever owns `tools/city/heroes/strip-gate/toll.py`: the camp at the toll gate (`"tent end"`, `"canvas"`) is baked into the hero house and is four pairs of flat boards, 3.81 by 2.74 m at a tilt of 0.83. Missions 1 and 2 leave that set out. Everywhere else it still stands. Best leave the two boards and `"tent end"` out of the set and put `tentTollOut` and `tentSoaked` there; or give each board six rows and let the middle hang 0.17 m below the straight line between ridge and hem.
- Content authors of 1, 3, 15, 16: the new tents are drawn and have no collision, as the ten of mission 4 never had. They stand where nobody walks by plan: free of walls, and 3 m from everything the stage or the soldiers put there in a trial of every act. Whoever wants them solid adds two panels each, as mission 2 has them.
- Whoever owns `tests/sim/gait.test.ts`: five calls with one argument where two are wanted. That is all `tsc` prints on `build` 05868b40.
- Whoever owns `score.ts` or the stage: something that refuses a model name twice. `river.ts` took `pin` and `chain` away from `props.ts` and nothing noticed. One test that merges the names of all kits and looks for doubles is enough.
- Author of mission 8: `then they are given real swords` in `command.test.ts` fails, with and without my patch: "4: 132 jumps off the gantry".
- Author of mission 16: the queen in the chess game goes from (0, 3) to (2, -2), which no queen may. From (2, 3) she could.
- Author of mission 1: a wish that is still open is the bandaged hand. The stage does not know where a soldier's hand is; beside the nurse lies a roll of gauze.
- Author of mission 6: a treadmill's belt is 0.16 m above the floor and the pilgrim stands on the floor. The patch lets the machine 0.1 m into the floor, so his feet are 6 cm deep in the belt instead of 16. Better would be to raise him by 0.16 m and take the -0.1 out of `mill`.
- Whoever draws `index.ts` of the stage: the first time a thing is seen, its shape is made. `render.prepare(build(name))` while a mission loads would take that away. The shapes of all 307 together took 1.3 s in the cloud, while four test runs were going.

## Open

Of the tents:

- How deep cloth sags is written nowhere I looked. 17 cm for a damp slope and 26 for a soaked one are my own numbers.
- Mission 7 and 10: which awning stands, falls or floats follows the height of the water or the cue the mission had already.
- The shadow in the lit tent of mission 2 does not move. The one in the brown tent is drawn too, and does not follow her if she moves.
- Mission 4: a fire still burns on some tents after midnight, 1.1 m over the ground. It was set for the old shape; T5 shows whether it fits.

Of the last round:

- Mission 6: the last bar lay along the way one walks. It lies across the door now. If that was meant, take the `yaw` back.
- Mission 13: the pieces of the chain leaned the wrong way, forward and down instead of back and down. Now each reaches from its upper end to the one before. The man at the winch upstairs is seen from below only, so I took the bracket and the chairs instead of the winch.
- Mission 16: the signal fire over the stockade hung in the air, 4.5 m above the ground. It has a mast now. The gate is new: whoever lifts a bar should see what it bars. It falls with its bay.
- Mission 16: the posts on the roof stood 15 to 18 cm above its boards, now they stand on them. The four who hold the line are as they were.
- Mission 8: post and rope looked to the house, now rails and crank look to the middle of the stage, where one comes from.

Of the rounds before:

What hung in the air or stood in the ground is put right in the patches; the marks of the missions are as they were:

- Mission 13: the saucepan hung 0.6 m inside the parapet, now it stands on it; so did the strokes, now they are on the wall. The fuse box had no wall, now it has a post. The bus stop stood 41 cm in the verge, its candles too. The posts at the crossing stood 37 cm in the pavement, so its button is 40 cm higher now than the place where one presses it. The bags fell sideways, now they fall along the line.
- Mission 13: her line needs a number, and none is written anywhere. I took 12.
- Mission 11: the tent flew with its far edge up, away from the wind. Now the edge towards the man is the high one. When it has come down it is a heap. The shields showed their backs to the road, now the white side.
- Mission 11: the drum is still the one of the kit. It is a drum, and `life-11.test.ts` asks for it by name.
- Mission 1: star, fire and lamp stood 6 to 7 cm in the grass, the nurse's box hung 9 cm over it.
- Mission 14: the clock hung 1.2 m in front of its wall, the sign on the door had no post.
- Mission 15: the mare's bucket and blanket hung 48 and 34 cm over the ground, the pilgrim's staff stood half a metre through the deck, the broom leaned on nothing and lies now. The treadmill there is part of the map; I left it.
- Mission 16: the door that is a blackboard stood 12 cm in the ground.
- Mission 4: the trainer's candle and rolls hung 10 cm above his table, because the ground there is lower. The patch puts them on it and turns the table by a quarter. The golf cart is a vehicle with a model of its own; I left it.
- Mission 4: the loose girth lies on the side of the pegs now, 1 m from where it lay.
- Mission 12: `MIC` in life.ts is 26 cm beside the counter, over the floor. The patch moves the drawing onto the counter, the place where one shoots or listens stays.
- Mission 12: on the head of the brother with the music there are still no headphones. The stage does not know where a soldier's head is. One sees the cord go up to him, and the headphones on the table once he has torn them off.
- Mission 12: the loudspeaker on two hangs 1 m higher than before, or its pipe would end in the air.
- `06.patch` also changes one line in `home-court.test.ts`: the treadmill is one thing now, so the test asks for `belt` and `beltMarks` instead of `belt01` and `beltMark2`. Please read it before you take it.
- Mission 6: the cage stays where it is after the balls have gone, with its gate down. Before, it vanished.
- Mission 6: both cabinets stand on pipes of their own. NOTES has them on the wall behind the top row; I did not measure where that wall is.
- Mission 5: the second heron's place is 1.85 m deep, so it stands on a log. The stakes of the string now reach 1.4 m under the surface.
- Mission 10: the oven is still a crate and the stands of its market are trays. Not on my list, not drawn.
- With `ground: true` the stage throws the height away that a mission gives. Cups that lie on their side are therefore a few centimetres deep in the ground, as they were before.
- NOTES.md of mission 9 says the cake's candles are missing; my brief says they lie beside it. The patch that is in puts a carton of small ones there. Whoever wants them missing leaves out the line with `cakeCandles`.
- The king in the shop of mission 8 stands upright, 3 m high and 2.1 m wide. I have not measured whether the shop has a wall closer than that.
