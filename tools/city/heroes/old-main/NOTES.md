## Confirmed and guessed

- **Confirmed:** outline, roof shape and heights (0.3 m median miss against the 2017 lidar), every outside window, door, arch, gable, tower, trim course and colour (2014 restoration photos), the west foyer (2022 panorama), the hall ending in an arch with a straight stair (1905 photo), both stair types (1983 record), chapel ceiling boards, ribs, discs and pendants (1905 photo).
- **Moved:** the city's outline puts the building 4 m too far west and 2 m too far north. The lidar and the mapped front steps agree on the place used here. Check yourself with `quad-kit/lidar.py old-main`.
- **Guessed:** room uses, the second-floor plan, everything on the attic floor except the ceiling, the catwalk, the plain stair in the south-west room, the winding stairs in the towers, the roof hatches, blinds, the wall slab with the name and architect (exact wording and place unknown), the stained retaining wall's stone pattern.
- **Also guessed, December 2026:** everything that stands or hangs in a room. The iron columns and beams in the great room, the dark panelling, the ties and struts of the attic, the contractor's stair in the north-east corner and the bell are what a house of 1903 could have. No photo shows them.
- **Invented:** every name, notice, poster, exhibition ("One Hundred Winters"), map label and book. Books carry no titles. Nothing was copied, and no outside source was used for the rooms.
- **Hidden:** nobody has photographed the north side closely. It follows one oblique photo.

## Sets

All three are shown until somebody hides them.

- `occupation`: banners, pennons, braziers outside. As before.
- `court`: the king is here. Everything his army carried in: throne, gown carpet, trestles, banners, kitchen, infirmary, barricade, maps, bed, the things on the stairs, and the drummers' gallery.
- `after`: the morning when it is over. Rolled banners, a broom, coffee in the cross hall, a crate of lacrosse sticks marked YOURS, a sheet with "classes meet today", a note at 201. Small and out of everybody's way, so it does no harm where a mission knows neither set and shows both.

What belongs to the house stays in all of them: books, coats, plants, posters, the exhibition, sheeted furniture, bells, and the child's drawing by the place where the bed stood.

## Ways

- **To the second floor:** west stair, east stair, contractor's stair (north-east, new).
- **To the attic:** east stair, plain stair in the south-west room, contractor's stair, and a hole a player makes: three loose boards (1.4 x 1.8, health 60, two pistol rounds) over the drummers' gallery in the great room. Two risers, the gallery, shoot, the drum box, up. `hole.ts` plays it. The gallery belongs to `court`; without it the hole is only a way down.
- **To the ridge walk:** west and east catwalk stairs and the ladder, as before. Each tower has its winding stair and hatch.
- Flooded with every door open: every named place can still be reached on foot when any one door on the way is shut, except the drummers' gallery, which takes a jump.

## Cut on purpose

`cut.json` names seven floor pieces that the test expects to have changed: `f1.138`, `f1.139` and `f1.140` (second floor) and `f2.1`, `f2.6` and `f2.11` (attic) for the contractor's stair, `f2.48` for the loose boards. No mission spot stands on any of them.

## Cost

148,746 triangles outside, as before (budget 150,000). 119,745 inside (budget 120,000; 118,756 before). The dressing was paid for by leaving out faces nobody can see: backs of door casings, wall behind panelling, the ceiling above the lowered one, and corners of the round ornaments on doors and roof. There are about 250 left, so the next thing that comes in needs another to go out.

## Lamps

Circuit `court`: candles in the great room, and pale daylight on the stairs, weaker with every floor. The game must let this circuit follow the set of the same name (see `STATUS.md`); until then these lamps burn whenever the building has power.

## Checks

`places.test.ts` (what mission 16 needs is where it was), `walks.json` with `quad-kit/walk.ts` (15 routes), `hole.ts` (the hole, with the game's own movement and pistol).
