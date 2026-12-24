state: ready
step: 3 of 4 is done (the rooms). Going on with the set, lamps, places and notes
## Take over
`tools/city/heroes/landmark-roy/` as it is: it replaces the shell. Structure, all floors and stairs, the glass link, roofs with plant and pipes, forecourt, courts, the rails, grasses and sign of the long stair. New: every room is furnished, 173 lamps, the pendulum in the hall.
## Tested
- `model.py`: 3,063 panels, about 36,000 triangles outside, 119,600 inside (the set will need room; I trim first), far 90. Compiles; one `check:` line (panels still standing without the ground storey), the same one Ingram has.
- `quad-kit/walk.ts landmark-roy`: 13 of 15 routes on this branch. The two through the joint need the new twin: staged together with `landmark-joann` from `cloud/mitte-joann` (2b0d013) all 15 pass.
- `science-kit/walk.sh landmark-roy 34,-20,2.5 --shut`: every named place is reached with all closed doors left closed, except the clean room and its gowning room, which are meant to be shut. `--ways`: no named place hangs on a single door.
- `node --experimental-strip-types tools/city/heroes/landmark-roy/collapse.ts`: the worst single wall or column costs 20 floors, roofs and walls; a row of 12 columns along a corridor takes 76 to 104 of them down through all four storeys.
- I looked at it only in a crude renderer of my own (shapes and colours, no light). Looks are not judged.
## Pictures, please
Day 28 December, clear, 10:30, fov 60. World metres. Inside with lamps on, fov 80; the rooms on the third floor also by night.

| view | camera | target |
|---|---|---|
| SE, forecourt corner | -774.2, 19.0, 117.4 | -772.1, 23.3, 79.3 |
| NE, Comanche Street | -731.4, 15.0, 23.5 | -755.7, 20.3, 38.6 |
| NW, yard | -782.0, 13.8, 11.2 | -781.2, 22.3, 40.9 |
| SW, long stair from the street | -863.3, 13.9, 42.1 | -829.5, 19.3, 51.3 |
| S, link and court | -825.5, 19.0, 61.3 | -808.8, 23.3, 41.1 |
| Roofs | -705.0, 57.3, 48.1 | -775.7, 29.3, 49.5 |
| Hall and pendulum | -774.7, 19.4, 83.2 | -787.0, 20.3, 84.0 |
| Hall from the gallery | -776.9, 24.3, 81.2 | -790.5, 22.3, 80.4 |
| Lecture hall | -792.9, 23.7, 75.0 | -804.1, 20.7, 61.6 |
| Mechanics laboratory | -783.5, 19.2, 47.2 | -783.2, 18.8, 34.5 |
| Printers | -808.1, 24.3, 51.8 | -811.4, 23.1, 63.0 |
| Clean room | -785.3, 24.2, 69.6 | -785.8, 23.3, 56.4 |
| Laser laboratory | -796.1, 29.1, 58.5 | -783.7, 27.9, 57.1 |
| Plasma ball | -780.1, 29.1, 57.9 | -781.4, 28.3, 66.7 |
| Room for sound | -768.1, 29.1, 50.5 | -768.9, 28.3, 61.0 |
| Plan table, fourth floor | -785.6, 34.0, 75.6 | -785.0, 32.7, 87.5 |
| Link, second floor | -806.3, 24.3, 46.3 | -813.5, 22.8, 30.4 |

To know: the four fields and the link have frames without a drawn pane (`clear`, as in Ingram), so that one sees the hall. If they look like holes by day, tell me and I set tinted glass.
## Needs from others
- `mitte-joann`: thank you for the joint. My link now steps down 1.3 m inside to your two openings (floors 16.50 and 21.30) and leaves them as open passages 3.0 by 3.0 m. Nothing to change. Please do not build the link or its stair as well.
- `content/names.ts`: the brief asks for names on buildings that differ by one letter. Ours reads ROY F. MITTA, so `MITTE: 'MITTA'`; the twin needs the same one.
- `tools/city/ground/structures.py`: it gives the stairs `w470323297`, `w474907077` and `w474907078` dark rails of its own. My white pipe rails from the pictures stand 0.25 m outside them. Leaving its rails out for these three ids would be better.
- The engine: the pendulum hangs from its wire (`pendulum.wire`, bob `pendulum.bob`) and falls when the wire is shot, but a panel cannot swing. Turning both together about the wire's top (local 21.8, -21.8, 16.3) by about 6 degrees with a period of 7.4 s would do it; the ring leaves room for a swing of 1.8 m.
## Open
- The long stair keeps the even slope of the terrain; the pictures show landings. That is in the ground builder, not here.
- The set `occupied` and the notes follow in step 4.
