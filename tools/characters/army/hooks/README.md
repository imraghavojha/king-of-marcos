# Patches for files that belong to others

`git apply tools/characters/army/hooks/<name>.patch`, in this order. Tested together on `build` at 552917bc.

| Patch | What it does | In build 552917bc |
| --- | --- | --- |
| `wear-players` | players' `index.ts`: garments go on and off, what lies below them is left out. Without it nobody wears anything | no, made again for it |
| `wear-stage-08` | the costumes that float over the players go, those on the rack stay. Only together with `wear-players` | no |
| `stage-extras` | needs `wear-stage-08`. The soldiers who play the storm, the wood and the crowd wear `pack_stageWave`, `pack_stageWood`, `pack_stageCrowd`. Brings its own test | no |
| `06-home-court` | the father in mission 6 has the parcel under his arm, and it lies there when he flees. Made against 5e06bbeb, changes two lines of the test | no |
| `wear-mission-07` | the mission says who took the life jacket, so late joiners see it too | yes, in words of its own. Do not apply |
| `wear-stage-05` | the shawl that stood in for the Brother's coat goes | yes, in words of its own. Do not apply |
