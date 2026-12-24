state: ready
step: `tools/city/heroes/west-encino` is ready; working on `west-elliott-a`, `-b`, `-c` and the promenade between them
## Take over
- `tools/city/heroes/west-encino`: Encino Hall (c21082). It needs `tools/city/heroes/west-kit` (shared pieces).
## Tested
- Setup: `tools/cloud/setup.sh` ready in 103 s, types and simulation tests pass, lab 01 plays 9 games.
- `west-encino`: model 2,640 panels, 73,860 triangles outside (about 19,000 of them in the set `occupied`), 123,720 inside, far 310. It stages.
  12 of 12 routes in walks.json walked. Reachability with `--ways`: every place reached; one way in only for the roof (stair B) and the two
  stores under the lecture halls. Leaks: only at window panes, which are single faces.
  The stage notes "23 panels still stand with the ground storey gone" (seat counters and two glass rails).
## Pictures, please
`west-encino`, 3 pm, clear, then the last one as it is indoors with the power on:
1. The bite from the lawn: camera (-627.2, 23.1, 73.4) target (-648.1, 20.1, 39.8)
2. Bus-loop front with the canopy: camera (-608.2, 19.1, 12.4) target (-633.1, 20.1, 18.5)
3. In the round court: camera (-630.6, 16.9, 48.2) target (-655.7, 19.1, 41.5). Does the great oak stand in its bed?
4. Comanche corner: camera (-715.7, 21.1, 40.9) target (-674.9, 20.1, 41.9)
5. Inside, gallery and stair: camera (-643.2, 17.0, 25.2) target (-662.9, 19.1, 41.0)
6. Inside, lecture hall 101: camera (-656.4, 16.9, 22.7) target (-665.9, 18.6, 15.4)
## Needs from others
- docs/CAMPUS.md: the row of Encino Hall says "box"; it is a hero building now (`west-encino`).
## Open
Elliott A, B, C with the promenade; water tank; pumps; Parking Services.
