# Music Building: places

World coordinates in metres: x east, y up, z south. y is the floor you stand on.

## Music, outside

| Place | x | y | z | Note |
|---|---|---|---|---|
| Court, under the oak | -164.66 | -18.27 | -147.07 | opens south |
| Main doors | -169.99 | -18.27 | -156.12 | below the canopy |
| West door | -205.87 | -18.27 | -159.68 | four steps down from the hill |
| East door | -141.21 | -18.27 | -173.91 |  |
| Loading yard | -145.46 | -21.62 | -200.84 | roll door to the instrument store |
| Stage door | -201.01 | -19.12 | -205.28 | north-west annex |

## Music, ground floor

| Place | x | y | z | Note |
|---|---|---|---|---|
| Lobby | -171.23 | -18.22 | -161.58 | brass staff in the floor, open stair on the east |
| Hall, back row | -173.08 | -18.22 | -169.77 |  |
| Stage, beside the piano | -174.52 | -19.12 | -187.9 | the panel is called piano.grand |
| Practice corridor | -194.89 | -18.22 | -166.47 | sixteen cells |
| Repair shop | -194.97 | -18.22 | -184.91 | west side |
| Choir room | -158.03 | -18.22 | -182.51 | steps rise to the east |
| Percussion | -156.51 | -18.22 | -196.18 | over the store |
| Instrument store | -156.17 | -21.62 | -197.39 | racks 1 to 4 |
| Score library | -144.38 | -18.22 | -151.66 | east wing |
| Lounge | -190.44 | -18.22 | -137.75 | west wing |

## Music, upstairs

| Place | x | y | z | Note |
|---|---|---|---|---|
| Upper foyer | -172.86 | -14.22 | -168.8 | bar and balcony doors |
| Rehearsal room | -196.44 | -14.22 | -173.3 |  |
| Studio, control room | -153.11 | -14.22 | -197.47 | window to the live room |
| The collection | -187.16 | -14.22 | -147.72 | old instruments in cases |
| Uniform store | -146.57 | -14.22 | -164.08 | marching band |

## Light circuits

`lights.json` lists every lamp. Switch power by circuit.

`backstage` 25, `choir` 14, `collection` 4, `corridor` 18, `court` 7, `foyer` 4, `front` 11, `hall` 32, `lobby` 5, `practice` 21, `stage` 5, `store` 7, `upstairs` 30, `wings` 58, `yard` 3

## Confirmed and guessed

Documented: the outline, heights, year (1956) and use come from the survey. The aerial of 2024 shows two low white wings round a court that opens south, the big flat block behind them, three long skylights on it, the small annex turned by 45 degrees at the north-west corner and a paved yard at the east. The brief gives the white paint, the blank hall and the tall glass of the lobby.

Guessed: every room, all windows and doors, the buff ribs, the bronze staff over the lobby and its tune (made up for this building), the plants on the roof, all lettering.

## What is here

- The one thing nobody else has: the staff with fourteen notes over the glass lobby, and behind it the recital hall with a raked floor, a balcony, an organ of five fields and a grand piano.
- Off the stage: sixteen practice cells on one corridor, no two alike; choir room on six steps; instrument store under the percussion room, with a roll door to the yard; recording studio; keyboard lab, theory room, score library, uniform store.
- Ways in: lobby from the court, a door from the court into each wing, the south door of each wing, west door, east door, stage door, store door and roll door. Ways through: court to lobby to hall to stage to stage door; east yard to store to stage; west door along the corridor to the east door.
- `sounds.json` holds the pianos, the kettledrums and the gong with world position, half size and yaw, for a note when they are hit.
- Set `occupied`: the choir practises here. Lectern, benches in front of the stage, candles and standards on it; bedrolls in the lobby; a cooking fire, logs, barrels and sandbags in the court; a barricade in the yard; two banners beside the staff.

## Numbers

Inside is about 134,000 triangles, over the 120,000 that HERO.md allows; the seats, the instruments and the letters take it. Outside is close to the 60,000. If the hall is slow, drop the row numbers and the racks of the store first.

Walked with the game's own movement: `quad-kit/walk.ts` with the 16 routes in `walks.json`, and `science-kit/walk.sh`, which finds every room in PLACES.md with the doors open and with the doors shut. Repair shop, percussion and the studio have one door only.
