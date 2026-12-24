state: ready
step: `tools/city/heroes/west-elliott-c` is ready (and `west-elliott-b` with the promenade, `west-elliott-a`, `west-encino`); working on `west-tank`
## Take over
- `tools/city/heroes/west-encino`: Encino Hall (c21082). It needs `tools/city/heroes/west-kit` (shared pieces).
- `tools/city/heroes/west-elliott-a`: Elliott Hall A (c24629). It needs `west-kit` too.
- `tools/city/heroes/west-elliott-b`: Elliott Hall B (c28581) and the stepped promenade beside the student centre. It needs `west-kit` too.
- `tools/city/heroes/west-elliott-c`: Elliott Hall C (c38358), the common house. It needs `west-kit` too.
## Tested
- Setup: `tools/cloud/setup.sh` ready in 103 s, types and simulation tests pass, lab 01 plays 9 games.
- `west-encino`: model 2,640 panels, 73,860 triangles outside (about 19,000 of them in the set `occupied`), 123,720 inside, far 310. It stages.
  12 of 12 routes in walks.json walked. Reachability with `--ways`: every place reached; one way in only for the roof (stair B) and the two
  stores under the lecture halls. Leaks: only at window panes, which are single faces.
  The stage notes "23 panels still stand with the ground storey gone" (seat counters and two glass rails).
- `west-elliott-a`: model 1,113 panels, 39,878 triangles outside, 61,042 inside, far 28. It stages. 6 of 6 routes walked. Reachability: every
  place reached; the laundry, the kitchen and the training room have one door each. Leaks: only at window panes.
  The stage notes "85 panels still stand with the ground storey gone": they are the inner walls and cupboards of the ground floor itself.
- `west-elliott-b`: model 1,287 panels, 52,899 triangles outside (the promenade is about half of them), 61,230 inside, far 28. It stages.
  11 of 11 routes walked, two of them down the whole promenade past the student centre's real panels. Reachability: every place in and round the
  house reached; the upper promenade lies outside that search and is covered by the two routes only. The darkroom has one door.
  Leaks: only at window panes. The stage notes a height of 13.2 m: that is a lamp on the promenade, which is higher ground.
- `west-elliott-c`: model 577 panels, 27,568 triangles outside, 28,630 inside, far 40. It stages. 11 of 11 routes walked, one of them up the
  steps to Elliott B; the routes of A (6) and B (11) were walked again beside it. Reachability: every place reached, only the lavatories have
  one door. Leaks: only at window panes. The stage notes "2 panels still stand": the upper half of the oak flight and its rail.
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

`west-elliott-b`, 3 pm, clear, the last two as they are indoors with the power on:
1. Down the promenade from its top: camera (-634.8, 21.5, 74.8) target (-569.4, 8.5, 62.9). Do the student centre's round beds stand well in it?
2. The galleries from Elliott C: camera (-509.1, 6.0, 96.4) target (-526.8, 5.0, 88.5)
3. Up the promenade from its foot: camera (-521.0, 12.5, 61.5) target (-570.4, 9.5, 61.2)
4. North end and the light well: camera (-562.3, 6.9, 93.8) target (-542.7, 4.5, 83.6)
5. Inside, study abroad: camera (-523.2, 5.3, 84.0) target (-525.0, 5.2, 83.2)
6. Inside, darkroom: camera (-520.2, 5.3, 71.6) target (-523.4, 4.7, 77.8)

`west-elliott-c`, 3 pm, clear, the last two as they are indoors with the power on:
1. The corner towards Elliott A: camera (-484.8, 5.0, 112.3) target (-515.0, 5.0, 104.5)
2. The terrace from Elliott B's steps: camera (-522.9, 6.7, 87.1) target (-515.8, 4.5, 105.0)
3. South gable and door: camera (-497.9, 3.5, 94.0) target (-515.0, 4.9, 104.5)
4. Along the patio: camera (-500.6, 4.0, 111.1) target (-512.8, 2.5, 116.0)
5. Inside, the common room: camera (-507.5, 3.4, 111.1) target (-520.4, 3.5, 97.2)
6. Inside, the kitchen: camera (-509.2, 3.3, 103.2) target (-502.8, 2.7, 105.4)
## Needs from others
- docs/CAMPUS.md: the rows of Elliott A, B and C are hero buildings now too (`west-elliott-a`, `west-elliott-b`, `west-elliott-c`).
- docs/CAMPUS.md: the row of Encino Hall says "box"; it is a hero building now (`west-encino`).
## Open
Water tank; pumps; Parking Services.
