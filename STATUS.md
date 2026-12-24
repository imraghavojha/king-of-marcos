state: ready
step: the last round is finished: three things for each of the sixteen missions, a patch for each. `shared.patch` first, it mends `pin` and `chain` for the whole game.

# The things missions play with

## Read this first: `pin` and `chain` have been overwritten since 3b8250b8

Two kits have a `pin` and a `chain`, `props.ts` and since this morning also `river.ts`, and the later one wins for the whole game. So the
cooler in 3, the bars and the three ties in 8 and the ring in 10 show the **tree trunk with two boards** from the dam (at size 1.9: 2.4 m), and
every chain in 2, 3, 6, 10, 12, 13 and 14 is one metre of tow chain lying across its way instead of hanging along it. Nothing fails; one only sees it.

`git apply src/client/stage/things/swaps/shared.patch` gives river's two their own names (`gatePin`, `towChain`) and changes the two lines of
mission 7 that mean its chain. It fits `build` and `cloud/high-water`. `07.patch` is made again on top of it: shared first, then 07. Until high-water lands, the pin of the dam is
the small one; that branch has `dropPin` there already. A line in `score.ts` or a test that refuses double names would stop the next one.

## The last round: three for each mission, worst first

Measured, not guessed: every act of all sixteen missions was run for 20 s, and for each thing with a use key I listed what the stage draws within 1.7 m of it (`none` = nothing at all). Seconds are how long one holds the key.

| | Mission | 1 | 2 | 3 |
|---|---|---|---|---|
| 1 | 10 | generator, 4 s + dragging + 3 x 3.5 s: a chemical drum with a car rim and 4 m of wire | bar on the door of the forty, 6 s: a cupboard latch | the chain that holds the ring: a clevis pin in the air |
| 2 | 9 | aerial, 5 + 14 s: a tower crane's mast at 42 % | radio: a crate, two car batteries, a broom | crowbar: a halberd's staff at 55 % |
| 3 | 5 | grate, 14 s: none | lever of the sky ride: none | the boat key on its stand: a square post |
| 4 | 1 | battery and leads, 55 s: a battery, no leads | entry phone, 20 s: a crate with a knob | parcel lockers: a wooden crate |
| 5 | 15 | halyard of the banner, 6 s: none | winch of the ramp, 2.8 s: none | saddles, 2.2 s: none; and the horn, a cupboard latch |
| 6 | 3 | bolt of the cooler, 13 s: a clevis pin | chain and catch over the hall: the same latch | cobbler's bench, 3 s: a table and a boot |
| 7 | 2 | open hood, 9 s twice and 4 s: a lid with nothing under it | windlass of the gate, 6 s | tow hook on their chain: a cupboard latch at 190 % |
| 8 | 6 | lock of the pens, 4 x 3.5 s: a cupboard latch | the last bar and the two before it: planks, the last one along the way instead of across the door | chain on the front and gate doors: links in a heap |
| 9 | 14 | the gun on the table, carried through the talk | her bench and chain, 2.2 s: a table | the tap, 1.4 s |
| 10 | 4 | lashings of the tower, 2 x 3.5 s: a torch | guy winch of the mast, 3 s | switchgear, 2.5 s: a box on two legs |
| 11 | 12 | alarm cable at the door, 4 s: a rope chain | the list and its lectern: a crate and a ledger at 150 % | the bench with the names: two crates and two planks |
| 12 | 7 | the big drum and its beaters, 14 s | the timber one carries: 60 triangles | his armour on the table, 9 s |
| 13 | 8 | the lighting board: nine faders on nothing | ropes on their pins, four places: a rope beside a square post | crank of the deck: the wheel of a valve |
| 14 | 16 | bar of the stockade, 6 s: none | the rope held to the end: a rope beside a square post | powder kegs and fire basket: crates |
| 15 | 11 | her cooler, all mission long: 228 triangles | the hamper that knocks | the casks they throw |
| 16 | 13 | the chain between bus and roof: 14 pieces, each across its way | what it is hung to on the bus: none | the bus of chairs |

All 48 are drawn, some of them as two or three things because a part of them moves. Where a mission had something worse than its third place I took that.

## Take over

- Everything is in `src/client/stage/things/` and `tests/stage/things.test.ts`. No mission, score or shared file is changed.
- `README.md` there has the table and how to use one.

| Patch | What it puts in |
|---|---|
| `shared.patch` | **First of all.** River's `pin` and `chain` get names of their own, see the top of this page |
| `10.patch` | generator, bar and hooks on the door of the forty, ring of candles with its chain and the hook that lets it go |
| `09.patch` | aerial, field radio, crowbar |
| `05.patch` | grate, lever of the sky ride, the boat key. **Made again and new**: everything the old one had is in `build`; this one holds only the three of this round |
| `01.patch` | leads on the battery, entry phone, parcel lockers with doors |
| `15.patch` | halyard on its post, winch of the ramp, saddles on a trestle, the horn on its stand |
| `03.patch` | bolt of the cooler, chain and catch of the hall, cobbler's bench; and what of the open `03` was not in yet. It fits `cloud/dine-in` too, so `03-dine-in` is gone |
| `02.patch` | open hood, windlass, tow hook and chain. Fits `cloud/toll-road` too |
| `06.patch` | locks, chains, bars; and the open `06`. Fits `cloud/command-performance` too. One line in `home-court.test.ts` goes with it |
| `14.patch` | the pipe gun, her bench and leg iron, the tap |
| `04.patch` | lashings whole and cut, mast winch, switchgear |
| `12.patch` | alarm cable whole and cut, reading desk and book, bench with the roll of names |
| `07.patch` | after `shared`: drum and beaters, the beam one carries, the armour laid down; and the open `07` |
| `07-high-water.patch` | **instead of `07`** on the branch of its author, who has most of the old `07` in by hand: the three of this round and the paddles. After `shared`. Their `brace` and `kingPost` stay as they are |
| `08.patch` | lighting desk, four pin rails, gear and wheel of the deck |
| `16.patch` | a gate with a bar in the stockade, watch baskets, kegs, posts and the line that is held |
| `11.patch` | ice chest, hamper and lid, casks |
| `13.patch` | the chain, the bracket, the chairs |

`shared` first, the others in any order. All of them together apply to `build` 30f4a17d and `tsc` has nothing to say about them.

## Tested

With `shared` and all sixteen patches applied, whole files, no test left out. The first list on `build` fbde4cf7, the second on the state just before it (same patches):

- Pass: `dine-in` 88, `toll-road` 75, `epiphany` 72, `still-water` 71, `life-16` 41, `life-15` 39, `life-14` 37, `top-down` 28, `blanco-15` 28, `water-life` 22, `way-14` 16, `quiet-floor` 16, `references` 16, `first-day` 15, `top-down-life` 15, `people` 11, `office` 10, `screen-14` 10, `voice-14` 4, `caught` 4, `ground-15` 3.
- Pass: `road-04` 32, `life-13` 29, `life-12` 27, `wagons-11` 22, `life-11` 21, `last-mile` 19, `water-lake` 14, `west` 11, `water-shallows` 7.
- **Nine tests fail, and the same nine fail without my patches:** `home-court` 1 of 65 (cameras of the film), `life-01` 1 of 17 (`lamp`), `life-04` 1 of 44 (Walter's shirt), `fire-12` 1 of 10 (the blind man killed), `quiet-hours` 1 of 5 (the thief: `STUCK in armed`), `water` 1 of 38 (crossbows: `they never formed`), `top-down-1` 1 of 1 (`lean` instead of `end`), `command` 1 of 36 (real swords), `stage.test.ts` 1 of 57 (`line cancellation`; 11 are skipped).
- `tests/stage/things.test.ts`: 10 of 10. It says nothing about how the things look: **nobody has seen any of them yet.**
- New this time: every act of every mission was run with the patches in, and all that the stage draws was listed, also with players put at the places of the mission and cues set at random. All 84 things of this round get drawn, no position is without a number. One error came up, in `shallows.ts:11` of mission 7, act `after`, and only with cues at random, in an order the game may never have.
- `build` 30f4a17d is merged since, and all patches fit it. Run again there: `life-13` 29, `turn-13` 25, `life-12` 27, `quiet-floor` 16, `rooms-12` 10 pass; `life-04`, `fire-12` and `stage.test.ts` fail as above. **Three more fail there, with and without my patches:** `people.test.ts` 2 of 14 (the hands that meet, the one who films: `Cannot read properties of undefined`, first seen with this merge) and `top-down` 1 of 28 (room at the torn edge). The other files were not run again on it.
- The mission 7 patch for the branch of its author was only checked to fit; no test was run on that branch.
- Not run: `b-game`, `gladiator`, `every-*` and the rest of the suite.

## Pictures, please

Of the last round first, after applying the patches. If there is time for eight only: A to H.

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

- Coordinator: `shared.patch` first, then the others in any order, `07-high-water` instead of `07` if that branch comes in before.
- Whoever owns `score.ts` or the stage: something that refuses a model name twice. `river.ts` took `pin` and `chain` away from `props.ts` and nothing noticed. One test that merges the names of all kits and looks for doubles is enough.
- Whoever owns `tools/lab/arrow.ts` and `tests/sim/pastime.test.ts`: the first asks `World` for `dive`, which it does not have; the second leaves out `beacon` and `parked`. That is all `tsc` prints on `build` fbde4cf7.
- Author of mission 8: `then they are given real swords` in `command.test.ts` fails, with and without my patch: "4: 132 jumps off the gantry".
- Author of mission 16: the queen in the chess game goes from (0, 3) to (2, -2), which no queen may. From (2, 3) she could.
- Author of mission 1: a wish that is still open is the bandaged hand. The stage does not know where a soldier's hand is; beside the nurse lies a roll of gauze.
- Author of mission 6: a treadmill's belt is 0.16 m above the floor and the pilgrim stands on the floor. The patch lets the machine 0.1 m into the floor, so his feet are 6 cm deep in the belt instead of 16. Better would be to raise him by 0.16 m and take the -0.1 out of `mill`.
- Whoever draws `index.ts` of the stage: the first time a thing is seen, its shape is made. `render.prepare(build(name))` while a mission loads would take that away. The shapes of all 307 together took 1.3 s in the cloud, while four test runs were going.

## Open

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
