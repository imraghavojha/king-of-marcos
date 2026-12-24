# Alamito Hall

`python3 tools/city/heroes/dorm-alamito/model.py` writes `model.glb`, `lights.json` and `PLACES.md` in about two seconds. No network, no packages. `--count` lists triangles by kind of part.

| File | What it makes |
|---|---|
| `model.py` | the outline, the middle section, which rooms open and how they were left |
| `bars.py` | what Alamito and Cibolo share: legs, fronts, blocks of render, floors, corridors, rooms, stairs, tower, roofs, far model |
| `commons.py` | shared furniture of common rooms: curved desk and sofa, tubes of light, kitchen, laundry, post room, floor lounges |
| `middle.py` | Alamito's lobby, lounge, kitchen and the lounges above them |
| `yard.py`, `outside.py` | walks, steps, racks, sign; the names of rooms, stairs and corridors |
| `billet.py`, `occupied.py` | the set `occupied` |
| `places.py` | named places |

Beds, desks, doors and walls come from `../dorm-san-jacinto/rooms.py`.

## Measured, seen, guessed

- **Measured**: the outline (drawn as two straight bars 15.6 m deep with a bend of 41.2 degrees, never more than 0.4 m off except the outer front of the north-east wing, which stands up to 1 m further back near the bend), eaves, seven storeys, the ground (`ground.json`).
- **Seen from the air**: flat pink-red roofs with grey strips along the middle, a pale frame with machines on each wing, two higher boxes with a slot between them on the court side of the bend: the entrance. The photo leans by up to 15 m; that is why the roofs seem to stand west of the outline.
- **From the brief**: blocks of white, light grey and mid grey render, windows 1.2 by 1.8, the stack of dark glass, the flat white canopy, everything named in the lobby, kitchen and lounge, corridor 1.8 m, doors every 3.5 m, fire doors every 25 m.
- **Guessed**: which room is where, the storey heights (4.2 m below, 3.55 m above), stairs, end doors and their steps. The roof stands at 26.4 m, its parapet at 27.2; the two boxes reach 29 m, 1.6 m over the survey's one ridge.

## Plan

Corridors meet in the bend. Ground floor: lobby in the bend, lounge and post room in the west wing, kitchen and laundry in the north-east wing, rooms beyond the first fire door. Above: a lounge behind glass in the bend, 25 rooms on each side of it, the main stair and two dead lifts in the tower, a stair at each far end. The main stair goes up to the roof.

`OPEN` in `model.py` names the open pairs: about one room in three. Two neighbours share a bath in the middle with a door to each, so every open room has two ways out. Letters: `b` stripped, `h` packed in a hurry, `l` lived in, `s` soldiers. Shut doors have nothing behind them.

The lobby is the thing one remembers: a forest of light tubes, each hung at its own height, over a bow of pale birch, and behind it a wall of glass; the red bow of the sofa answers it next door under the word STAY.

## Checks

    tools/city/heroes/science-kit/try.sh dorm-alamito
    tools/city/heroes/science-kit/walk.sh dorm-alamito -5,18,1.6            also --without occupied
    tools/city/heroes/dorm-san-jacinto/ways.sh dorm-alamito -5,18,1.6      which places have only one way in
    node --experimental-strip-types tools/city/heroes/dorm-san-jacinto/supports.ts dorm-alamito 5.1

`try.sh` says that panels still stand with the ground storey gone. It only takes away what touches the earth; the inner walls stand on the ground floor slab and hold. `supports.ts` takes away every wall of the lowest storey, and then nothing is left. `ways.sh` reports one of the two baths of each pair and the roof; everything else has two ways round. No outside source of art or code was used.
