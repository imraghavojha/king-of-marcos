# San Jacinto Hall

`python3 tools/city/heroes/dorm-san-jacinto/model.py` writes `model.glb`, `lights.json` and the places in about two seconds. No network, no packages. `--count` lists triangles by kind of part.

| File | What it makes |
|---|---|
| `model.py` | plan, outer walls, windows, arcade, court, hall, floors, stairs, corridors, suites, roofs, tower, porch, far model |
| `rooms.py` | the furniture and inner walls that all three halls share |
| `dress.py` | what stands in the rooms, corridors, lounges, laundry, game room and lobby |
| `outside.py` | walks, steps, court, racks, lamps |
| `occupied.py` | the set `occupied`: a company of the army is billeted here |
| `places.py` | named places |
| `common.bin` | the common room that existed before, kept as it was |
| `supports.ts` | does it fall down the right way; takes a slug, so the other halls use it too |
| `ways.sh`, `ways.ts` | which places have one door only; the same walk as `flood.ts --ways`, in seconds instead of an hour, any slug |

## Measured, seen, guessed

- **Measured**: the outline and its bays (survey outline, drawn at one even pitch of 12.16 m, never more than 0.3 m off), eaves and ridge height, the ground (`ground.json`), the size of desk and mattress, suite rooms, the four floors.
- **Seen from the air**: hip roofs over every bay, the court, a large square roof that stands in the middle of the court and joins the front, a narrow link from there to the north side.
- **From the brief**: tan render, paired windows with bluish glass, pink-red metal, dark segmental arches, the lantern and the porch, the corridor loop, colours inside.
- **Guessed**: the rooms on the ground floor, the inside of the hall in the court, stairs, side doors and their steps, the height of the lantern. The survey gives one ridge for the whole building, so the check says the model is 4 m too tall: that is the lantern and its spike.

The outer bedrooms are 2.4 m wide between the walls, not 2.7: two suites, a shared wall and four bedrooms must fit into one bay. Level 2 stands at 4.31 m because the kept common room does; the other storeys are 3.44 m.

## Plan

The upper floors are a loop, corridor 1.8 m wide, suites on both sides. A pair of suites shares a wall with a door in it, so an open pair has two ways in and out; `OPEN` in `model.py` says which pairs open and how each room was left (`b` stripped, `h` packed in a hurry, `l` lived in, `s` soldiers). All other doors are shut and have nothing behind them.

The lobby is the thing one remembers: two storeys of open timber in the court, a tree that nobody took down with the luggage nobody could carry, and the board where whoever leaves for the break hangs a brass tag from HERE to AWAY. Nine tags still say HERE.

## Checks

    tools/city/heroes/science-kit/try.sh dorm-san-jacinto
    tools/city/heroes/science-kit/walk.sh dorm-san-jacinto 0,-26,0.3            also --without occupied
    tools/city/heroes/dorm-san-jacinto/ways.sh dorm-san-jacinto 0,-26,0.3      which places have only one way in
    node --experimental-strip-types tools/city/heroes/dorm-san-jacinto/supports.ts dorm-san-jacinto 4.0

`ways.sh` reports the bedrooms, each of which has one door; everything else has two ways round. `probes.bin` and `site.json` are read by other tools and were not touched. No outside source of art or code was used.
