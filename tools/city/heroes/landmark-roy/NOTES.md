## What is sure and what is guessed

Sure, from the survey and the aerial photograph of August 2024 (`data/geo/ortho`):
- The outline, the fall of the ground from the forecourt to the yard, the roof of the main block at 21.7 m over the building's zero, the blank block at 26 m, the roof of the northern part at about 7 m.
- Three rows of eleven windows on the yard side over the northern roof, red membrane roofs, the lines of grey pipe and the places of the plant on them, the link with blue panes on the half toward the twin and a grey deck on the other, a low part on each side of the link.
- From the brief: tan brick, brown coping, four glass fields at the corner, the slot, the heights of the windows from floor to floor.

Guessed: every room. The entrance floor lies one storey over the yard, so the works (forge, gun bay, testing laboratory, bolt store) are at yard level and open to it. The sunken court, the porch and the terrace beside the link are read from shadows. The outside stairs at Comanche Street and in the garden are there because the doors need them.

## How it is made
- `python3 tools/city/heroes/landmark-roy/model.py` writes everything. `model.py` is structure, floors, stairs and walls; `roof.py`, `plant.py` (what stands on the roofs, letters, lamps outside), `outside.py`, `places.py` say what they are; `dress.py` holds the pieces the rooms share, `works.py` the yard floor and the machine hall, `rooms.py` the hall, the lecture hall and the upper floors, `occupied.py` the set, `lived.py` what fills the wide floors and gives cover there; `bearing.py` decides what each slab rests on.
- `collapse.ts` shows what falls: one wall or column takes at most a few slabs with it, a row of columns on the entrance floor takes its strip down through every floor to the roof.
- `walks.json` has the routes for `quad-kit/walk.ts`. Nine doors stand open, so all floors can be reached without breaking anything except the clean room.
- The link ends exactly on the shared line with the western twin, on the two openings the twin has there: 3.0 by 3.0 m, building y -10 to -7, without doors, floors at world y 16.50 and 21.30. Our floors are 1.3 m higher. Seven steps take that up, 4.4 m wide, and beside them a ramp of 1.55 m by 7.85 m (about 1 in 6) along the well. Between the two stands a concrete wall 1 m over our floor: cover against the twin, as the edge of the steps is cover the other way. On the second floor the low landing goes on past the ramp to the north glass, over the well. The two upper storeys have windows and no doors: the third looks into a window of the twin that sits exactly opposite (2.6 m wide, y 27.25 to 28.80, so it lies low over our floor), the fourth looks out over the twin's roof.
- Near about 58,700 triangles (limit 60,000), inside about 116,900 (limit 120,000), far 90, glass 372. Whoever adds something inside has to take something else away.
- `clear` panes: the four entrance fields and the link have frames and no drawn pane, as in Ingram.
- The building keeps its real name, ROY F. MITTE, like every building named after a person.

## The floors at a glance
| Floor | What it is | How one knows it |
|---|---|---|
| Yard | forge, gun bay, testing laboratory, curing room, stores | grey concrete, yellow band and yellow lines |
| Entrance | hall with the pendulum, lecture hall, teaching laboratories, machine hall | pale stone, brown plates |
| Second | printers, clean room, measuring, electron microscope | white with a yellow band; the clean room glows yellow through its windows |
| Third | lasers, dark laboratory, optics, room for sound, low temperature | dark blue walls, black ceilings, cold white lamps |
| Fourth | seminars, reading room, offices, room over the forecourt | green carpet and brown wood |

## The pendulum
`pendulum.wire` hangs from the slab of the fourth floor, `pendulum.bob` from the wire. Shoot the wire and the bob falls into the ring. It does not swing by itself: a panel cannot move. The wire turns about building (21.8, -21.8, 16.3); its length gives a period of about 7.2 s, and the ring leaves 1.8 m of swing to each side. One turn of its plane would take 48 hours at this latitude, which is what the board says.

## The set `occupied`
Everything the army brought, 53 panels; without it the building is a university again. Nothing permanent rests on it.
- **The great gun** (`gun.carriage`, `gun.barrel`): only here. Cast in the forge next door, 5.4 m long, it hangs in the chain hoist of the crane over its carriage and looks at 24 degrees through the big north window at Old Main (world direction from the gun bay to the hill). Shells, rammers, a table of ranges and a drawing of the shot are round it. The window still has its glass: the first shot takes it out.
- Forge: a glowing bar on the anvil, iron in the crucible, castings. Lathes: siege bolts between the centres, finished ones stacked. Clean room: powder in kegs with copper hoops, sieve and board, and no fire anywhere near. More powder beside the lift room on the yard floor.
- Hall: two banners, pikes and shields. Lecture hall: the plan of attack in front of the blackboards. Fourth floor: flags on the model of the hill, beds. Common room: a fire and a table.
- Outside: a banner on the tall blank block, fires, plates and flags on the forecourt, a bolt thrower on the highest deck.

## Light circuits
`level1` to `level4` are the floors, `works` the yard floor, `machine` the machine hall, `hall` and `lecture` those two rooms, `cleanroom` the yellow light, `lasers` the glow of beams and plasma, `link`, `stairs`, `front` and `yard` the lamps outside. `forge` is the fire of furnace and crucible, `occupied` the fire baskets: switch it off together with the set. For the fight, `works` and `machine` off with `forge` and `occupied` on leaves orange below, and `level3` and `lasers` cold white above.

## Sources
Outline and heights from the project's own survey and aerial photograph. Everything else is made for this project; the formulas are common physics. No outside models, pictures or fonts.
- Rooms load only within 7 m of the building. What shows of them through the open glass from further off is listed in `seen.json` and belongs to the outside mesh. After moving walls, floors or open windows: `python3 model.py --all-inside && python3 seen.py && python3 model.py`.
- `panes.py` keeps curtains out of the windows; its head says how.
