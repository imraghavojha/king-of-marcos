# The research greenhouses (c64502, c64503, c23273, c30460, c36008)

Build: `python3 tools/city/heroes/west-greenhouses/model.py`, then `hero.ts build west-greenhouses`. Checks: `python3 clash.py`, `quad-kit/walk.ts west-greenhouses`, `science-kit/walk.sh west-greenhouses -3,-11,0` (with and without `--without occupied`).

## Known
- Outlines, turn, eaves and ridges, the ground: the survey (`hero.json`, `land.json`).
- Pale roofs on House 1 (c64502) and House 2 (c23273), red roofs on the head house (c64503) and on the street end of House 2, black shade cloth on c30460, bare ground where c36008 stands on paper: the aerial photograph.
- Four spurs of the footpath to four doors in the yard wall of House 1: the survey's paths. So House 1 has four rooms.
- Glass, benches, seedlings, heaters, violet lamps, a potting shed: the brief.

## Guessed
- What grows where, all rooms of the head house and of the lab, every door except the four, the loft, the yard's furniture.
- c36008 as a house that has only its hoops yet. The survey knows a building, the aerial shows none.
- Texas wild rice in the tanks. The plant is real, grows only in the San Marcos River and is endangered; that this yard keeps it is invented.
- The sign, the trial numbers and the notices.

## The ground between (step 8)
No folder was named for it, so the street divides it: south of West Woods Street it is `between.py` here, north of it `between.py` in `west-thornton`.
- Known: the drive with its forecourt, the step of 1.5 m in the ground south of the yard and a pale wall on it, a low wall running down the hill, the footpath up from the southern street, the pale cleared lot, the trees.
- Guessed: all that stands there. It has an owner each time: the greenhouses (seedling trial, hives, weather station, bed behind the wall), Sima Hall's contractor (pipes, stone, spoil, cabins), the street crew (barriers).
- Set `occupied`: a toll pole across the lane behind the head house, and a hunting blind on the slope that sees the yard, the lane, the steps and Sima Hall's east gap.
- Cover: every few steps in the lane and on the lot; behind the old wall one kneels unseen from the yard. The seedling trial is open on purpose.

## Glass
The game's glass is opaque and shows a painted room behind each pane. A greenhouse of it would hide everybody. So:
- Every pane IS a panel, build `glass`: it stops people, breaks from one shot, falls as shards. There are 315, each about 1.8 m wide, and the strongest has 40 health against the 60 of a rifle round.
- What one sees of a pane is what clings to it: glazing bars, mist at its foot, algae in the corners, the summer's shading paint, washed off in streaks from the gutter up. Between that one looks through.
- `CLEAR` in `plan.py` waits for a real clear pane. Put the material's name there and every pane gets its sheet.
- Broken glass gives nobody away yet. STATUS.md says what the simulation needs.

Who is seen: the violet room and the tomato rows are lit all night, so anyone in there shows from Sima Hall and from the street. Who hides: behind tanks and benches, between the vines (they hide and stop nothing), among the bananas in Room 4.

## How it is built
- `plan.py` frames, levels, colours; `glass.py` one way to build a glass house, used for both; `house1.py`, `house2.py` (with the lab), `head.py`, `shade.py`; `growing.py` plants; `gear.py` heating, lamps, furniture; `grounds.py` the yard; `camp.py` the set `occupied`; `between.py` the ground around; `far.py`; `walks.py`.
- `common.py` comes from `west-thornton`, which must be there.
- A roof pane rests on the two posts at its sides (`need` 0.5). A lost post takes its half of the truss with it, and a bay falls when both its posts are gone.
- Benches, tanks and most plants lie in the outer mesh, because rooms are only drawn within 7 m and here one looks in from the street. Seedlings, fruit and tags come close by.
- The stage says about 100 panels still stand with the ground storey gone. That check leaves floors in place, and the walls of the lab and the shed stand on their floors.
- `clear` keeps the survey's trees out of the houses and the yard. The trees along the street stay.

- A ground skin hangs on a buried `column`, never on a `floor`: above a `floor` the simulation forgets the terrain and people fall through. `clash.py` looks for that.
- The stage says the height is 8.4 m and the survey 6.4 m: that is the roof of the blind up the slope.

## Circuits
`grow` violet lamps, `house` white lamps, `heat` heaters and boiler, `walk` lamps over the doors and in the yard, `occupied` lanterns and the fire.

## Sources
Only the project's own survey data. No photographs, drawings or texts from outside were used.
