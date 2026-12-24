state: ready
step: `tools/city/heroes/west-elliott-a` is ready (and `west-encino`); working on `west-elliott-b` and the promenade
## Take over
- `tools/city/heroes/west-encino`: Encino Hall (c21082). It needs `tools/city/heroes/west-kit` (shared pieces).
- `tools/city/heroes/west-elliott-a`: Elliott Hall A (c24629). It needs `west-kit` too.
## Tested
- Setup: `tools/cloud/setup.sh` ready in 103 s, types and simulation tests pass, lab 01 plays 9 games.
- `west-encino`: model 2,640 panels, 73,860 triangles outside (about 19,000 of them in the set `occupied`), 123,720 inside, far 310. It stages.
  12 of 12 routes in walks.json walked. Reachability with `--ways`: every place reached; one way in only for the roof (stair B) and the two
  stores under the lecture halls. Leaks: only at window panes, which are single faces.
  The stage notes "23 panels still stand with the ground storey gone" (seat counters and two glass rails).
- `west-elliott-a`: model 1,113 panels, 39,878 triangles outside, 61,042 inside, far 28. It stages. 6 of 6 routes walked. Reachability: every
  place reached; the laundry, the kitchen and the training room have one door each. Leaks: only at window panes.
  The stage notes "85 panels still stand with the ground storey gone": they are the inner walls and cupboards of the ground floor itself.
## Pictures, please
`west-encino`, 3 pm, clear, then the last one as it is indoors with the power on:
1. The bite from the lawn: camera (-627.2, 23.1, 73.4) target (-648.1, 20.1, 39.8)
2. Bus-loop front with the canopy: camera (-608.2, 19.1, 12.4) target (-633.1, 20.1, 18.5)
3. In the round court: camera (-630.6, 16.9, 48.2) target (-655.7, 19.1, 41.5). Does the great oak stand in its bed?
4. Comanche corner: camera (-715.7, 21.1, 40.9) target (-674.9, 20.1, 41.9)
5. Inside, gallery and stair: camera (-643.2, 17.0, 25.2) target (-662.9, 19.1, 41.0)
6. Inside, lecture hall 101: camera (-656.4, 16.9, 22.7) target (-665.9, 18.6, 15.4)

`west-elliott-a`, 3 pm, clear, the last two as they are indoors with the power on:
1. Gallery side from the south: camera (-481.7, 7.8, 84.4) target (-495.7, 2.8, 118.9)
2. Steps from Elliott C: camera (-503.5, 3.0, 111.9) target (-507.6, 1.8, 126.2)
3. The back, from the drive: camera (-508.7, 3.8, 155.0) target (-500.4, 3.8, 126.5)
4. Along the sunken walk: camera (-482.1, 1.2, 106.7) target (-505.8, 1.2, 121.5)
5. Inside, the room of 1963: camera (-479.2, 1.1, 111.8) target (-482.8, 0.3, 111.6)
6. Inside, second-floor stair hall with `occupied` shown: camera (-511.2, 4.5, 129.3) target (-512.5, 3.7, 132.7)
## Needs from others
- docs/CAMPUS.md: the row of Elliott A is a hero building now too (`west-elliott-a`).
- docs/CAMPUS.md: the row of Encino Hall says "box"; it is a hero building now (`west-encino`).
## Open
Elliott B, C with the promenade; water tank; pumps; Parking Services.
