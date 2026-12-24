state: ready
step: 4 of 4 done (structure; outside; inside; ground, set `occupied`, lamps, places, notes)
## Take over
`tools/city/heroes/landmark-supple/`, the whole folder: `model.py`, `rooms.py`, `fit.py`, `dress.py`, `outside.py`, `roof.py`, `occupied.py`, `places.py`, `lights.json`, `hero.json` (with two `cuts`), `ground.json`, `walks.json`, `falls.ts`, `NOTES.md`, `PLACES.md`. Run `python3 tools/city/heroes/landmark-supple/model.py` for `model.glb`. New since the last report: all rooms on four levels are furnished, and the set `occupied` is in.
## Tested
- Setup: Ready in 116 s (types, sim tests, lab 01).
- Staged: 2600 panels, 57,898 triangles outside, 119,937 inside, 473 far, 228 lamps. Under the budget of 60k and 120k, and under Ingram, but there is no room left inside. One note is left: 61 panels stay when the ground storey is gone. They are paving and garden beds, and one cabinet on level 2, where the hill carries the floor.
- `science-kit/walk.sh`: all named places reached, with doors open, with doors shut, and without the set. Seven ways in, three stairs. With `--ways` five places have a single door: the end room behind the stair (levels 1 and 2), the brick fin (levels 2 and 3), the upper roof.
- `quad-kit/walk.ts` with the game's movement: all three routes in `walks.json`, from the street over each stair to the roof.
- `falls.ts`: one column takes at most 21 panels with it, furniture included, a stair landing 19. All columns of level 1: 174 fall, 55 of them floors. Take the whole set away: nothing falls.
- `npx tsc --noEmit`: clean.
- `npm run lab -- 14` with this building staged: 13 of 34 games played (no time for more), 10 finished, the control finished. The 3 that did not were the same game three times: runner, vandal and driver with seed 1. Then the same 12 games (those three players, seeds 1 to 4) with the old shell and with this building: with the shell 2 did not finish (seed 4), with this building 3 (seed 1), all in the act `store`. So it is not new, but four seeds are few. See "Needs from others".
- Ceilings, floors and walls looked through with rays: no gaps. Rooms looked at with a small renderer of my own (flat colours). That says nothing about materials, lamps or glow.
- Not tested: how it looks in the game (no GPU here).
## Pictures, please
Day 24 December, all at eye level, field of view 65, clear weather unless it says otherwise. Camera, then target, in world metres.
| # | Camera | Target | Hour | Question |
|---|---|---|---|---|
| 1 court | -762.8, 16.4, 113.7 | -749.6, 18.1, 135.0 | 15 | Does the gable read as steep brick with one pointed window? Is the porch dark enough? |
| 2 porch | -751.7, 16.0, 128.3 | -750.5, 17.6, 136.2 | 15 | Name legible, brick scale right, soldier courses too strong or too weak? |
| 3 garden, west end | -794.1, 15.3, 127.4 | -769.2, 16.1, 146.0 | 11 | Are the windows deep and dark? Do beds and grass meet without gaps? |
| 4 car park | -784.8, 11.6, 191.7 | -760.5, 16.1, 163.9 | 11 | Does the long front look like brick, or flat? |
| 5 car park door | -769.9, 11.1, 179.4 | -774.4, 12.1, 173.0 | 11 | Bare crape myrtles, planter, triangular hole |
| 6 back path | -694.5, 9.9, 159.3 | -720.7, 14.1, 146.0 | 9 | Low red roof and steps; does the mission's shed still fit against the long blank wall? |
| 7 street end | -698.3, 12.4, 112.4 | -714.2, 16.1, 127.9 | 17, rain | Stains, drain pipes, wall lamp |
| 8 roof, from the air | -721.7, 31.1, 153.2 | -751.4, 23.1, 143.4 | 12 | Red roof, ducts, dome: colour against the aerial |
| 9 lobby | -754.3, 16.0, 140.2 | -746.8, 18.5, 140.5 | 15 | The whale over two storeys: does it read, or is it lost against the rafters? |
| 10 still, set on | -749.3, 16.1, 152.0 | -746.2, 15.7, 148.4 | 19 | Orange fire and blue flames: right strength? |
| 11 surgeons, set on | -759.9, 20.3, 162.1 | -757.8, 19.3, 164.7 | 19 | White-blue enough beside the other rooms? Leeches visible in their jars? |
| 12 falconer, set on | -762.1, 24.5, 142.3 | -764.0, 23.9, 144.1 | 17 | Hooded falcons: birds, or toys? |
| 13 aquarium hall | -717.5, 11.8, 154.0 | -719.5, 11.5, 161.0 | 19 | Green light from the tanks, is it strong enough to light the hall? |
| 14 corridor, level 2 | -772.1, 16.0, 160.5 | -751.4, 15.8, 157.5 | 12 | Too bare or too full? Orange and wood against the green of level 3 |
| 15 court, set on | -752.9, 16.1, 119.3 | -750.4, 18.6, 136.2 | 17 | Do the lobby and the whale show through the pointed window? |

For "set on" switch on the hero set `occupied`.
## Needs from others
- `docs/CAMPUS.md`: the row for Supple can say that it is right and can be entered.
- `landmark-kit`: `catalog.mjs` still lists `supple`. Take the line out, or building it again will write the old shell over this model.
- Mission 14: the set `occupied` and its places (PLACES.md) are there to be used. The mission does not switch the set on yet.
- Mission 14 or the lab: in the act `store` the test player can stop at a corner of the shed (-712.1, 9.1, 160.6) from where it does not see the drums. Then it wanders off and never finishes. It happens with the old shell too. A player who stands in front of the window has no trouble.
## Open
Only what the pictures show.
