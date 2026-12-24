state: ready
step: 2 of 4 is done (the outside). Going on with the rooms
## Take over
`tools/city/heroes/landmark-roy/` as it is: it replaces the shell. Structure, all floors and stairs, the glass link, roofs with plant and pipes, forecourt, courts, the rails, grasses and sign of the long stair. Rooms are still bare.
## Tested
- `model.py`: 2,781 panels, about 36,000 triangles outside, 52,000 inside, far 90. Compiles; one `check:` line (panels still standing without the ground storey), the same one Ingram has.
- `quad-kit/walk.ts landmark-roy`: 13 of 15 routes on this branch. The two through the joint need the new twin: staged together with `landmark-joann` from `cloud/mitte-joann` (2b0d013) all 15 pass.
- `science-kit/walk.sh landmark-roy 34,-20,2.5 --shut`: every named place is reached with all closed doors left closed, except the clean room and its gowning room, which are meant to be shut. `--ways`: no named place hangs on a single door.
- `node --experimental-strip-types tools/city/heroes/landmark-roy/collapse.ts`: the worst single wall or column costs 20 floors, roofs and walls; a row of 12 columns along a corridor takes 76 to 104 of them down through all four storeys.
- I looked at it only in a crude renderer of my own (shapes and colours, no light). Looks are not judged.
## Pictures, please
Day 28 December, clear, 10:30, fov 60. World metres.

| view | camera | target |
|---|---|---|
| SE, forecourt corner | -774.2, 19.0, 117.4 | -772.1, 23.3, 79.3 |
| NE, Comanche Street | -731.4, 15.0, 23.5 | -755.7, 20.3, 38.6 |
| NW, yard | -782.0, 13.8, 11.2 | -781.2, 22.3, 40.9 |
| SW, long stair from the street | -863.3, 13.9, 42.1 | -829.5, 19.3, 51.3 |
| S, link and court | -825.5, 19.0, 61.3 | -808.8, 23.3, 41.1 |
| Roofs | -705.0, 57.3, 48.1 | -775.7, 29.3, 49.5 |

To know: the four fields and the link have frames without a drawn pane (`clear`, as in Ingram), so that one sees the hall. If they look like holes by day, tell me and I set tinted glass.
## Needs from others
- `mitte-joann`: thank you for the joint. My link now steps down 1.3 m inside to your two openings (floors 16.50 and 21.30) and leaves them as open passages 3.0 by 3.0 m. Nothing to change. Please do not build the link or its stair as well.
- `content/names.ts`: the brief asks for names on buildings that differ by one letter. Ours reads ROY F. MITTA, so `MITTE: 'MITTA'`; the twin needs the same one.
- `tools/city/ground/structures.py`: it gives the stairs `w470323297`, `w474907077` and `w474907078` dark rails of its own. My white pipe rails from the pictures stand 0.25 m outside them. Leaving its rails out for these three ids would be better.
## Open
- The long stair keeps the even slope of the terrain; the pictures show landings. That is in the ground builder, not here.
- Rooms, lamps, the set `occupied` follow in steps 3 and 4.
