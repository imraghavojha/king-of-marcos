state: done
step: finished. Things for missions 2, 3 and 5 to 10. 8 and 9 are in `build` already; the others have a patch in `src/client/stage/things/swaps/`, fitted to `build` 5e06bbe.

# The things missions play with

## Take over

- Everything is in `src/client/stage/things/` and `tests/stage/things.test.ts`. No mission, score or shared file is changed.
- `README.md` there has the table and how to use one. The exact lines are patches in `things/swaps/`, so nobody has to type them.
- Nothing of my earlier work is missing in `build`: the four building folders are identical there; only my old `STATUS.md` was dropped.
- `build` had squashed my branch, so a plain push was refused. I tied the old branch in with `git merge -s ours` (b09bc5a, no file changes) instead of forcing.

## Tested

- `tests/stage/things.test.ts`: 10 of 10. Triangles, sizes, normals, the same twice, nothing inside out, no part that touches nothing, the README's numbers, and that the shader builds as text. It says nothing about how the things look: nobody has seen them yet.
- All seven patches (02, 03, 05, 06, 07, 09, 10) applied together on `build` 5e06bbe: `tsc` is clean. `tests/stage/stage.test.ts`: 57 tests, 41 pass, 11 skipped, 5 fail (1, 23, 34, 36, 56), and exactly so without the patches. Two of the five (36, 56) miss `assets/built/characters/people/people.json`, which was not in the packs I got.
- Mission tests with all seven patches in, on 5e06bbe, all pass: `epiphany` 68, `home-court` 65, `still-water` 63, `dine-in` 70, `water-life` 22, `west` 11, `life-01` 7, `life-04` 43.
- Three tests fail in `build` e5d77a3 with and without my patches, with the same message: `top-down` "way out: front" (he got to -11,30 at -33.2), `b-game` "10 both ladders carry a player" (coats reaches no roof), `command` "then they are given real swords" (4: death 21). I have not run these three again on 5e06bbe.
- `tools/cloud/setup.sh` on `build` 77ac5f7, before any change of mine: 644 tests, 633 pass, 11 fail. I have not run the whole suite since.

## Pictures, please

Missions 8 and 9 as they are in `build`; the others after applying their patch:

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

## Needs from others

- Nothing more for missions 8 and 9 except one line: `09.patch` gives the watcher on storey 12 a real coat instead of `shawl`.
- Author of mission 10: `git apply src/client/stage/things/swaps/10.patch`. Snowmen with helmet, blessing, cake, crown, cups, swept snow, basket, rope of coats.
- The same author, one line for the third state of the snowman, in `content/missions/10-epiphany/life.ts`, `snowman()`: in the branch that ends in `rise(c, 'snowmen'); }` put `tell(c, 'snow/trodden');` in front of the brace. The patch waits 2.5 s after that signal and then shows him trodden down. Without the line nothing breaks; he only stays whole.
- Author of mission 6: `git apply src/client/stage/things/swaps/06.patch`. Treadmill, mascot's head, balls (also the 24 in the cage, in a lighter version), dumbbells, strokes, laces, leash and bowl, coats, blanket.
- The same author, if you want to: a treadmill's belt is 0.16 m above the floor and the pilgrim stands on the floor. The patch lets the machine 0.1 m into the floor, so his feet are 6 cm deep in the belt instead of 16. Better would be to raise him by 0.16 m and take the -0.1 out of `mill`.
- Author of mission 5: `git apply src/client/stage/things/swaps/05.patch`. All four buoys and bells, the coat in its three states, coats of the cloakroom, booth bell, cups, sounding line, towels.
- Author of mission 7: `git apply src/client/stage/things/swaps/07.patch`. Pin, wedges, crate of wedges, life jackets, the table with river, dam and pegs, a cup, the bundle at the ford.
- Author of mission 3: `git apply src/client/stage/things/swaps/03.patch`. Bowls, loaves, candles, bags, pennies, net, letter, pots, onions, sacks, folded coats, fire cans. `fireCan` has glowing holes but no flames: add your own at 0.5 m if you want them.
- Author of mission 2: `git apply src/client/stage/things/swaps/02.patch`. A mug and a towel for the steward. The rest of that mission is already drawn in `toll-kit.ts`.
- Whoever draws `index.ts` of the stage: the first time a thing is seen, its shape is made. `render.prepare(build(name))` while a mission loads would take that away. All 97 together take about 0.4 s in the cloud, the slowest (`waves`) 49 ms with a cold start.

## Open

- `06.patch` and `10.patch` also change four expectations in `home-court.test.ts` and `epiphany.test.ts`. They counted the pieces of the makeshifts (eleven coats, more than fourteen strokes of chalk, three snowballs, parts of the belt), and each of these is one thing now. Authors, please read those lines before you take them.
- Mission 10 has new scenes since my list was written, and some of their things are still makeshifts: the oven is a crate, the stands are trays. They were not on the list and I have not drawn them.
- With `ground: true` the stage throws the height away that a mission gives. Cups that lie on their side (missions 5 and 10) are therefore a few centimetres deep in the ground, as they were before.
- NOTES.md of mission 10 gives the king a pint measure for a crown, my brief a paper crown. The patch puts the paper one on; NOTES would need that word changed.
- NOTES.md of mission 9 says the cake's candles are missing; my brief says they lie beside it. The patch puts a carton of small ones there. Whoever wants them missing leaves out the line with `cakeCandles`.
- The king in the shop now stands upright at the place of the trestles, 3 m high and 2.1 m wide, so that the carpenter paints his mouth at 1.5 m. I have not measured whether the shop has a wall closer than that.
