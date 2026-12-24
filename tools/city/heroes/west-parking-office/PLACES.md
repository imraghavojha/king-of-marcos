# Texas State University Parking Services: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Outside

| Place | x | y | z | Note |
|---|---|---|---|---|
| Main door | -508.1 | 8.49 | -121.25 | under the canopy |
| Corner door | -503.31 | 8.49 | -106.12 | into the west tower |
| Wardens' door | -501.47 | 8.49 | -137.13 | into the permit room |
| Yard gate | -477.31 | 5.02 | -120.27 | three arches, open to the street |

## Outside, roof

| Place | x | y | z | Note |
|---|---|---|---|---|
| Roof | -491.13 | 13.45 | -118.97 | boards lead from tower to tower |

## Ground floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Public hall | -502.31 | 8.51 | -123.79 | ropes, seven windows, the number machine |
| Behind the counter | -495.29 | 8.51 | -118.72 | the wall of clamps |
| Museum of meters | -498.45 | 8.51 | -109.94 | foot of the west tower |
| Director | -494.97 | 8.51 | -111.09 | the golden clamp |
| Control room | -489.17 | 8.51 | -114.45 | twelve pictures from the garages |
| Kitchen | -485.29 | 8.51 | -119.85 |  |
| Briefing room | -495.2 | 8.51 | -131.25 |  |
| Permit room | -497.38 | 8.51 | -134.2 | the press |
| Link | -491.78 | 8.51 | -127.57 | public way from the hall to the east tower |
| Women | -481.38 | 8.51 | -122.64 |  |
| Men | -479.55 | 8.51 | -124.63 |  |

## Lower floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Yard | -481.62 | 5.04 | -120.01 | the little white cars |
| Workshop | -490.25 | 5.04 | -113.27 |  |
| Impound store | -493.46 | 5.04 | -118.94 | bicycles, scooters, a boat |
| Foot of the east tower | -488.83 | 5.04 | -129.61 | stair and lift |

## Upper rooms

| Place | x | y | z | Note |
|---|---|---|---|---|
| Hearing room | -498.42 | 13.39 | -109.1 | west tower |
| Ticket archive | -488.63 | 13.39 | -129.83 | east tower |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`counter` 3, `depot` 6, `hall` 9, `occupied` 1, `park0` 8, `park1` 8, `tower` 3, `walk` 4, `yard` 7

# Parking Services (`c64500`)

The office of the wardens: one public floor on the slope, a yard under it, and two towers with tile roofs. It leans against the Matthews garage.

- `model.py`: walls, floors, stairs and roofs. M is the main house, L the lower floor, W the west tower, E the east tower.
- `office.py`: the public hall and the rooms behind it. `depot.py`: yard, workshop, impound store, tower rooms. `street.py`: ground outside, signs, roof, occupation.

## Documented
- Outline, ground, eave of 5.72 m, ridge of 12.73 m, two storeys and the tile colour (#b78471): `data/geo/buildings.json`.
- Two orange tile roofs and five pale squares on the flat roof between them: read from the aerial picture. The squares are drawn as skylights.
- It stands joined to the garage (the brief and the survey outline).

## Guessed
- Every wall material, door and window, all rooms, the arches and the yard under the house, the signs. No photos.
- The east tower is drawn wholly inside our outline, because the garage's wall stands directly behind it.
- The lower floor lies 3.05 m below the origin. The ground falls that way toward the south, but nothing in the survey says there is a cellar.

## What nobody else has
- The wall of clamps behind the counter: wheel clamps in yellow, orange, red and white, hung up because their owners took them off.
- The little white cars with an amber bar, three in the yard and one outside beside a sign that forbids it.
- A boat with a ticket and a clamp in the impound store. The appeals room: a high bench, and one low stool before it.

## Ways in and through
- Main door on the slanting front, corner door in the west tower, wardens' door on the north, three open arches to the yard on the south.
- Yard to hall: up the stair in the east tower. Hall to roof: a stair in each tower, and boards over the roof from one to the other.
- Yard, workshop and impound store make a ring.
- One door only: director, control room, kitchen and the two lavatories. The control room is the corner to hold.
- `walks.json` holds five routes; all walked with the game's movement.
- The lift is drawn and does not run. There is no way into the garage: its west wall is closed. See STATUS.md.

## Sets and lamps
- `occupied`: sandbags at the yard, main door, corner door and on the roof, boxes in the yard and the permit room, two cots, the map table in the
  appeals room, a radio in the archive, a standard and two banners.
- Circuits: `hall`, `counter`, `park1` (rooms of the public floor), `park0` and `depot` (lower floor), `tower`, `yard` (outside doors), `walk` (lamp posts), `occupied`.

## For whoever changes it
- Floors against the origin: lower -3.05, public 0.42, roof and tower rooms 5.3.
- The west tower's stair has a landing of 1.25 m and a slope of 37.9 degrees. A longer one blocks the way at the top.
- The stage notes that the canopy and its two posts still stand with the ground storey gone: they stand on their own feet.
- Every west building runs `../west-kit/panes.py` over its finished model: windows show off-white blinds or nothing, never curtains. Glass that lies
  flat cannot go through it; use paint there. `../west-kit/panes.ts` counts what the shader draws. `../west-kit/hung.py` finds boards and posters that cover a door or a window.
