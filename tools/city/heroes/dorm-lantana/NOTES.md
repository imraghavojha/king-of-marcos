# Lantana Hall (dorm-lantana, c27635)

`python3 tools/city/heroes/dorm-lantana/model.py` writes `model.glb`, `lights.json`, `PLACES.md`, `walks.json`. No network, the same file every time.

This folder also holds what the three halls share. **`dorm-butler` and `dorm-sterry` do not build without it**, and all three need `landmark-joann/{common,things,panes,outside,roof}.py`.

| File | What |
|---|---|
| `model.py` | outline, plan of the rooms (one letter for each 3.5 m, see `shared.py`), floors, columns |
| `lobby.py`, `outside.py`, `dress.py`, `places.py` | Lantana's own: block, outside, furniture, named places and walks |
| `shared.py`, `body.py`, `furnish.py`, `portico.py`, `finish.py`, `seen.py` | shared: wings, windows and walls, furniture and room states, portico and grand stair, the end of every model, what shows through open doors |

After moving walls, floors or open doors: `python3 model.py --all-inside && python3 ../dorm-lantana/seen.py dorm-lantana && python3 model.py`.

## Sure (survey, brief)
Outline and hill from the survey, four floors, portico of three cream fins with clay screens, turquoise doors, limestone stair of 25 steps, rooms of white block 3.0 wide with one desk of 3.2 m under the window, corridor 1.8 m with a door every 3.5 m on both sides, maroon desk and white columns, black and grey terrazzo with teal doors.

## Guessed
- Which rooms open (about one in three, always in pairs with a bath between them), where the common rooms lie, the gallery round the lobby, the mural of lantana flowers, the study over the office, heights of the storeys (2.9 m), the roofs' slope.
- Number of steps on each side door: as many as the surveyed ground needs.
- Corridors are painted to the hip, each floor in its own colour, so that one knows where one is.

## The hill
The west wing runs into the hill. West of x = -22.7 there is no lowest storey, the second one stands on the ground. That is why the compiler remarks that 292 panels still stand with the ground storey gone: that half stands on the hill by itself.

## Doors
All outer doors in PLACES.md under "Ways in" stand open, also the first doors to the balconies. The doors of closed rooms are shut and have to be broken. Behind them are bare rooms with next to nothing in them. Fire doors are held open.

## The set `occupied`
The tree of the regiment in the lobby: pikes tied into a cone 4.5 m high through both storeys, shields for baubles, the king's sun on top, presents below. Nobody else has it. Also banners and standards at the portico, sandbags, 11 rooms with soldiers, the sleeping hall on level 4 with stove and washing.

## Supports, measured with furniture and set
One panel gone: at most 31 others fall (a column of the lobby at the stair, with its beams, rails and what stands on them). A row of three columns on level 2: 40 to 43. All columns of level 2: 133. One of the portico's fins: 22.

## Ways
Every open room has two ways in: from the corridor, and through the bath from its neighbour. Dead ends on purpose: the two balconies behind the screens, the flat roof (one stair).
