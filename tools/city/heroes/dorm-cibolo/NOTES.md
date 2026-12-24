# Cibolo Hall

`python3 tools/city/heroes/dorm-cibolo/model.py` writes `model.glb`, `lights.json` and `PLACES.md` in a few seconds. No network, no packages. `--count` lists triangles by kind of part.

| File | What it makes |
|---|---|
| `model.py` | the outline, the bend, the glass room, which rooms open and how they were left |
| `middle.py` | hall, long table, kitchen, lounge, laundry, post room, the lounges above |
| `outside.py` | steps, court, sign, racks, lamps |
| `occupied.py` | the set `occupied` |
| `places.py` | named places |

Everything else is shared: `../dorm-alamito/bars.py`, `commons.py`, `yard.py`, `billet.py`, and `../dorm-san-jacinto/rooms.py`. A change there changes Alamito too: build and walk both.

## Measured, seen, guessed

- **Measured**: the outline (two straight bars about 15 m deep that meet at 104.7 degrees), eaves, seven storeys, the ground (`ground.json`): it falls by about five metres from the court to the south end. One corner is moved: the survey has (-28.9, 20.5), the model (-28.5, 22.2), so that the outer front of the south wing is straight.
- **From the brief**: blocks of white, light grey and mid grey render, windows 1.2 by 1.8, the stack of dark glass, the flat white canopy, everything named in the lobby, kitchen and lounge, corridor 1.8 m, doors every 3.5 m, fire doors every 25 m.
- **Guessed**: that the entrance is on the outer corner; which room is where; the storey heights (4.2 m below, 3.55 m above); stairs, end doors and their steps. The low glass room in the inner corner is an invention and not in the survey: 7 to 9 m each way, one storey. The two grey boxes reach 29 m, 1.6 m over the survey's one ridge.

## Plan

Ground floor: hall in the bend, the lounge (court side) and post room in the east wing, the kitchen (court side) and laundry in the south wing, rooms beyond them. Above: an open lounge in the bend, each floor with its own colour and its number on the wall, rooms on both sides of the corridors, the main stair and two dead lifts in the tower, a stair at each far end. The main stair goes up to the roof.

`pairs(...)` in `model.py` names the open rooms: `L4:bs` is the pair of modules 4 and 5 on the left of the corridor, the first stripped, the second with soldiers (`h` packed in a hurry, `l` lived in). 104 rooms open. Two neighbours share the baths in the middle, so every open room has two ways out. Shut doors have nothing behind them.

The thing one remembers is one table, almost eleven metres long, laid for thirty. It starts in the kitchen, runs through the wall and ends under the strings of light in the glass room. SUPPER AT SIX stands on the wall of the lounge beside it. The army eats there too.

## Checks

    tools/city/heroes/science-kit/try.sh dorm-cibolo
    tools/city/heroes/science-kit/walk.sh dorm-cibolo 2,10,1               also --without occupied
    tools/city/heroes/dorm-san-jacinto/ways.sh dorm-cibolo 2,10,1         which places have only one way in
    node --experimental-strip-types tools/city/heroes/dorm-san-jacinto/supports.ts dorm-cibolo 5.1

`try.sh` says that panels still stand with the ground storey gone: it only takes away what touches the earth, and the inner walls stand on the ground floor slab. `supports.ts` takes away every wall of the lowest storey, and then nothing is left. No outside source of art or code was used.
