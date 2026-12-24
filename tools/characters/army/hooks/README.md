# Patches for files that belong to others

`git apply tools/characters/army/hooks/<name>.patch`, in this order. Each is made against `build` at 77ac5f7d.

| Patch | What it does |
| --- | --- |
| `wear-players` | players' `index.ts`: garments go on and off, what lies below them is left out |
| `wear-mission-07` | the mission says who took the life jacket, so late joiners see it too |
| `wear-stage-05` | the shawl that stood in for the Brother's coat goes |
| `wear-stage-08` | the bell, the ribbon and the loose leaves on the players go, those on the rack stay |
| `stage-extras` | needs `wear-stage-08`. The soldiers who play the storm, the wood and the crowd wear `pack_stageWave`, `pack_stageWood`, `pack_stageCrowd`. Brings its own test |
| `town` | `folk/mind.ts` and `people.ts`: the poses `swim`, `afloat`, `vest` for people of the town, and arms for a parcel. Made against 5e06bbeb |
| `06-home-court` | needs `town` for the arms. The father in mission 6 has the parcel under his arm, and it lies there when he flees. Made against 5e06bbeb, changes two lines of the test |

The two stage patches for 05 and 08 only make sense together with `wear-players`, or nobody has a costume on.
