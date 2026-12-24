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
