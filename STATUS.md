state: done
step: all allowed stairs and the door are built, played and proven. Only the light waits for pictures
Second task on this branch: the rooms of `quad-lampasas`, `quad-taylor-murphy`, `quad-trauth-huffman`. No new branch name was given, so it stays here.

- **quad-lampasas: ready.** The lost property of the whole campus.
- **quad-taylor-murphy: ready.** The long reading room through the centuries.
- **quad-trauth-huffman: ready.** The army counts over the arch.

- **Stairs and a door, allowed on 24 December: all built.** Lampasas from the plaza floor down and up. Trauth-Huffman from the waiting hall up to 14.8 m, through a real door and the drill hall over the arch, and from the bunks down to the count.

## Take over
- `tools/city/heroes/quad-lampasas/`, `quad-taylor-murphy/`, `quad-trauth-huffman/`: new `rooms.py`, `kept.json`, `places.test.ts`; changed `model.py` (one call; in Taylor-Murphy also globes instead of office lamps, no whiteboards, no rows of chairs), `hero.json` (`clear`, and `cuts` in Lampasas and Trauth-Huffman), `NOTES.md`, `PLACES.md`, `lights.json`. `model.glb` has to be built again.
- `tools/city/heroes/old-main/`: new `things.py` (furniture and lamps the three houses share), `keep.ts` (the proof), `wayin.ts`. `props.py`: writing that lies flat was mirrored and is not any more. From the first task and not in `build` yet: `hole.ts`, longer `NOTES.md` and `PLACES.md`.
- For the stairs: `cut.json` (what may be cut) and two more records, `kept-rooms.json` (before any stair) and `kept-stairs.json` (what is in `build` today), in `quad-lampasas/` and `quad-trauth-huffman/`; `carve`, `doorway`, `door_in`, `last` in `old-main/things.py`. **The numbers of all old panels are the same, those of the first stairs included.** New: Lampasas 620 to 623, Trauth-Huffman 2246 to 2252.
- Two things in the order could not be done as written:
  - "Brick, windows without coloured curtains and `clear` for trees **as I wrote before**": that earlier text is not in this session and not in the repository. Taken to mean: brick shows on the room side of outer walls, no curtains anywhere, and `clear` outlines in `hero.json`.
  - Lampasas and Trauth-Huffman were shells without any room, stair or door. The rooms are new. Doors to the outside were not added; the stairs came later, when they were allowed.

## Tested
The stairs:

- **`places.test.ts`: 18 of 18 in Lampasas and in Trauth-Huffman**, against three records: before the rooms, before any stair, and as they are in `build` today. All 620 and 2,246 panels of `build` keep number and name. All but the 5 and 8 in `cut.json` also keep shape, material and what carries them. Those lost their hole or door and nothing else, measured in square metres; the partition `u2.w.6` keeps its size and place and has an opening. Outside, glass, far model, places, sets, circuits and the ground outdoors: unchanged. Taylor-Murphy 7 of 7, Old Main 5 of 5.
- The test found side effects and they are gone: 16 neighbours of the cuts in Lampasas and one in Trauth-Huffman would have leaned on other panels and so fallen differently. They are held to the old ones.
- `old-main/wayin.ts`, with the game's own movement and guns: 19 of 19. Lampasas down and up again, and up to the portraits and down; Trauth-Huffman over all three storeys and back, through the door both ways, through the broken window to the bunks, and from there to the count and back. Old Main's own 15 routes pass.
- Flood: the whole upper floor of Lampasas is reached. In Trauth-Huffman the flood stops at whole glass, so it does not reach the rooms over the arch; `wayin.ts` breaks the glass and does.
- Missions 12 (27 games) and 16 (23 games) in the lab, on `build` of 24 December (`0d072ba`), before and after the last two stairs and the door: the same players finish, with the same findings, line for line but for the computing time. In mission 16 everybody finishes. In mission 12 `jumper`, `sitter` and `backtracker` finish one of two games, before and after. Shown on the city data of this machine, which is older than that `build`. The first two stairs were compared the same way on the `build` before it, with the same result.
- 225 tests of the missions and the city: 205 pass, 9 fail, 11 are skipped, name by name the same before and after. One of the nine, `hero.test.ts`, fails here because its example model needs Blender, which this machine lacks. So it has shown nothing.
- Triangles inside: 64,270 and 93,941 of 120,000.

Before the stairs, for all three houses:

- **Nothing has moved.** `places.test.ts` in each of the three folders, 7 of 7 each; the record was written before the first change. Panels (636, 1,813 and 479) keep number, name, shape, material, set and what carries them. Outside, glass and far model: not one triangle changed. Places, sets, circuits, doorways and the ground outdoors are the same. Checked a second time in the compiled city: every old panel is identical. `old-main/places.test.ts`: 5 of 5, and Old Main is identical in the compiled city.
- Budget, triangles inside: Lampasas 60,992, Taylor-Murphy 83,330, Trauth-Huffman 84,967 (120,000 allowed). Panels 611, 692, 2,167 (3,000 allowed).
- `old-main/wayin.ts`, the game's own movement and pistol: 14 of 14. Through a broken arch into Lampasas, behind its counter and into its west part; through a broken window into the long exam and into advising; from both wings into the room over the arch at 15.7 m. Shut while the glass is whole.
- Flood `--ways`. Taylor-Murphy: every place reached, 75,402 standing places. Lampasas and Trauth-Huffman: every place on the same side of the glass as the start. The upper floor of Lampasas and the lower room over the arch could not be reached then.
- `quad-kit/walk.ts old-main`: 15 of 15 before and after. It has to be started where `assets/built` is the current game.
- `quad-kit/leaks.ts`, sky seen from inside: Lampasas 4 of 288,000 rays, Trauth-Huffman none from a room, Taylor-Murphy 177 of 456,000, the largest groups from its open court.
- Tests that touch the city and the missions: 217, of which 197 pass, 17 fail, 3 are skipped. Name by name the same before and after.
- Lab 12, two seeds: the same players finish as before, and `pair` finishes both games instead of one. Lab 16, two seeds: 23 of 23 games finish, 21 of 23 before. Four more seeds with `wanderer`, `runner`, `pair`: 12 of 12, 11 of 12 before.
- **Not explained:** "soldiers stacked" in the act `king` came in 9 of 23 games (5 before) and in 7 of 13 (3 before). That act is in Old Main, which is identical in both builds, so the cause is not a changed room there. It may be chance.
- One soldier walked on the spot beside Taylor-Murphy and one beside Trauth-Huffman, both outdoors and once each. Before, such soldiers stood elsewhere.
- Not seen: the real picture. Shapes were looked at with a plain-colour renderer. Light, glow and dark corners are guesses.

## Pictures, please
World metres. Hour 7.9, clear, 31 December, power on, unless the row says otherwise.

| # and view | Camera | Target | Question |
|---|---|---|---|
| N1 lampasas: the hall from the middle arch | -50.3, 0.7, 7.4 | -54.0, 0.1, 13.2 | A lost property, or a jumble? Do the lamps in the arch axes give a rhythm? |
| N2 lampasas: corridor of coats | -38.8, 0.7, 13.4 | -57.1, 0.2, 16.0 | Alive enough? |
| N3 lampasas: the watcher (through the roof floor's window side) | -44.0, 4.8, 11.7 | -39.4, 4.2, 7.0 | Can one read STILL AWAKE and the one marked lamp? |
| N4 lampasas: from the plaza, at 19:00 | -53.1, 1.4, -8.2 | -50.9, 0.9, 6.9 | Seven lit arches: too bright, too dark? |
| N5 taylor-murphy: reading room, along its whole length | -233.6, -4.5, -0.7 | -252.8, -5.5, 1.6 | Walnut: warm, or a black hole? Do the years in the floor show? |
| N6 taylor-murphy: its last bay | -253.1, -4.5, 2.0 | -258.8, -5.1, 2.4 | White books: does the surprise land? |
| N7 taylor-murphy: the river | -255.5, -8.2, -25.1 | -243.9, -9.5, -21.8 | Paper town on the floor. |
| N8 taylor-murphy: the class of 1901 | -252.4, -8.2, 0.6 | -244.7, -8.9, 5.6 |  |
| N9 taylor-murphy: printing shop | -255.4, -8.2, -15.8 | -261.3, -8.7, -23.0 | Brick with wall light. |
| N10 taylor-murphy: arcade | -251.3, -8.2, -4.8 | -252.8, -8.3, -12.5 |  |
| N11 trauth-huffman: the count, WENT OUT | -342.8, 7.9, 141.0 | -329.5, 7.1, 143.6 | The strokes on the neighbour's brick: legible? |
| N12 trauth-huffman: the count, to the Quad | -335.7, 7.9, 145.6 | -336.8, 7.5, 137.6 | Signal lamp against the window. |
| N13 trauth-huffman: behind the banners | -338.1, 11.4, 143.0 | -340.9, 10.4, 148.3 | Coats and suitcases. |
| N14 trauth-huffman: the bunks | -329.0, 11.4, 140.4 | -337.5, 10.7, 144.2 |  |
| N15 trauth-huffman: the long exam | -355.2, -2.2, 118.6 | -349.6, -5.0, 130.9 | The scarf; the gallery along the windows. |
| N16 trauth-huffman: advising | -318.1, -3.7, 142.4 | -326.1, -4.3, 125.4 |  |
| N17 trauth-huffman: the gate from the Quad, at 19:00 | -340.4, -2.4, 113.3 | -336.8, 7.0, 138.1 | Six lamps over the arch: does it look held? |
| N18 trauth-huffman: the gate from town, at 19:00 | -331.7, -3.5, 172.7 | -335.3, 7.5, 148.0 | The same from the road; lamps in the wings a rhythm? |
| N19 lampasas: the stair from its head | -49.1, 0.8, 26.9 | -50.1, -1.5, 31.8 | Clocks and daylight: does the stair invite one down? |
| N20 lampasas: the stair from its foot | -47.9, -2.8, 35.1 | -50.1, -2.5, 29.8 | Too dark under the floor? |
| N21 trauth-huffman: waiting hall with the stair | -355.8, -3.7, 143.4 | -359.7, -3.0, 134.4 | No window near: do two lamps carry the hall? |
| N22 trauth-huffman: second landing, the boots | -355.4, 5.7, 140.8 | -363.1, 4.9, 134.9 | Funny, or only untidy? |
| N23 trauth-huffman: the door that was ordered in 1987 | -358.0, 10.6, 138.5 | -354.9, 9.9, 138.0 | Does it lead one on to the arch? |
| N24 lampasas: the stair up, in the corridor of coats | -52.4, 0.8, 16.4 | -48.4, 1.4, 13.6 | Does one see from the room of the menders that it goes up? |
| N25 lampasas: its head among the portraits | -43.6, 4.9, 14.9 | -47.8, 3.4, 13.9 |  |
| N26 trauth-huffman: the count from the foot of the stair | -332.7, 8.0, 146.2 | -330.2, 8.1, 142.2 | Does the stair hide the tally? |

Still open from Old Main (rows 17 and 18: hour 9.5, `court` and `occupation` hidden, `after` shown):

| # and view | Camera | Target | Question |
|---|---|---|---|
| 1 foot of the east stair, up | 10.8, 1.7, -12.6 | 17.8, 3.1, -13.1 | Does the stair ask to be climbed? |
| 2 first landing, down | 18.9, 4.5, -15.3 | 11.3, 0.0, -12.6 | What was put down, seen from above: one group, or litter? |
| 3 first landing, along and up | 19.0, 4.5, -15.3 | 19.6, 3.5, -10.7 | Card game under the arch window: does the light come in as morning? |
| 4 head of the first flight, up | 11.3, 6.6, -13.6 | 18.3, 8.7, -13.6 | Is it quieter than picture 1? |
| 5 second landing, down | 18.8, 9.9, -15.0 | 11.8, 5.0, -12.7 | The basket of telephones by the arch, the shields two floors down. |
| 6 second landing, along and up | 18.4, 9.9, -15.2 | 19.5, 8.8, -11.1 | One chair, one book: enough, or too little? |
| 7 attic door, the shoes | 11.3, 12.4, -13.6 | 13.3, 10.8, -15.4 | Shoes, or a lump? |
| 8 attic door, up | 10.2, 12.4, -13.9 | 5.8, 17.3, -11.9 | The steel stair up into the dark roof. |
| 9 catwalk, down into the south wing | -3.6, 18.7, -10.8 | -1.6, 11.2, 1.7 | The king's bed from above, dust in the light: visible, too much? |
| 10 catwalk, along | -2.6, 18.7, -10.9 | 0.6, 17.7, -10.4 | The scarf on the rail. |
| 11 studio hall to the south wing | -4.3, 12.4, -12.6 | -2.2, 14.1, 3.3 | Round window glowing, patch of light on the floor. |
| 12 the bed and the drawing | -3.1, 12.3, -0.2 | -0.3, 11.7, 3.0 | Is the drawing the thing one sees? |
| 13 great room from the corridor door | -7.4, 6.6, -8.2 | -2.1, 6.4, 1.3 | Set `court`. Throne and candle light against the windows. |
| 14 great room from the throne | -2.6, 6.9, 0.5 | -2.3, 7.2, -8.8 | Loose boards over the gallery: can one tell they are loose? |
| 15 south entrance hall | -3.6, 1.7, -7.2 | -2.6, 0.9, 2.9 | Field kitchen and barricade. |
| 16 gallery, ground-floor hall from the west | -20.1, 1.7, -8.1 | -4.0, 1.2, -10.6 | Half taken down: does it read so? |
| 17 great room, set `after` (hide `court` and `occupation`) | -3.6, 6.6, -7.6 | -2.3, 6.4, 2.3 | The same room at 9:30, sun, empty. Clean, or unfinished? |
| 18 west foyer, set `after` | -27.8, 1.7, -7.0 | -23.9, 0.7, -7.9 | Two rolled banners, a broom, a sheet on the wall. |

## Needs from others
1. Mission 16: soldiers may stand in the rooms over the arch now. Places in `quad-trauth-huffman/PLACES.md`, windows in its `NOTES.md`. No mission file was touched.
2. New light circuits: `lampasas0`, `lampasas1`, `trauth0` (over the arch), `trauth1` (ground floor), `trauth2` to `trauth4` (above). They follow the power like all others.
3. Done in `build`, seen in the code: the lamps of a set follow the set, and `after` in Old Main is hidden (`src/sim/hero-sets.ts`).
4. Mission 16, where the class begins: hide `court` and `occupation` and show `after` in Old Main. I found no line in `content/missions/16-first-day` that shows `after` yet.

## Open
- Trauth-Huffman is not dressed on every floor; it has nine floors in two wings and a bridge. Dressed: both rooms over the arch, the rooms beside them, the whole ground floor, two rooms at the east end below. Apart from the halls round the stair, the storeys at 5.4 and 10.0 m have lamps, one long wall and things on the sills. They are for the eye from the road.
- The stage check says "54 panels still stand with the ground storey gone" for Trauth-Huffman: partitions and the foot of the stair on the ground slab, which rests on earth. 47 before the stair.
- The tower of Trauth-Huffman comes down through the roof into the mess at 14.8 m. It did before.
- Lab: soldiers of mission 16 halt inside each other on the stairs, before and after this work (see Tested).
- The height check says 29.7 m against 28.1 m, and "4 panels still stand with the ground storey gone". The first and three of the four are old. The fourth, `ne.a`, is the new contractor's stair and stands for the same reason.
- About 250 triangles are left inside. If a picture asks for more somewhere, something else has to go.
