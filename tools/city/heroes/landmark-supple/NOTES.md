# Supple Science: notes

`python3 tools/city/heroes/landmark-supple/model.py` writes `model.glb`, `lights.json` and `PLACES.md` (these notes are copied to its end). `model.py` holds the shell, floors and stairs, `rooms.py` the walls between rooms and level 4, `outside.py` the ground, `roof.py` what stands on the roof and hangs on the walls, `fit.py` the library of furniture and specimens, `dress.py` the plan of every room, `occupied.py` the army's set, `places.py` the places. `falls.ts` says what comes down when something is shot away. `ground.json` is the height of the land round the building, from `science-kit/ground.ts`.

**Levels** (metres above the origin, 10.07 in the world): 0.1 car park, 4.3 court, 8.5, 12.7 roof and level 4, 16.9 upper roof.

**Known**, from the brief, the survey and the 2024 aerial: the outline, three storeys of 4.2 m to the car park with a flat red roof at 12.6, higher parts to 19; buff brick with soldier courses, stained ledges, thin dark copings and stepped parapets; one square dark window with a low pane under it every 4.5 m; the gable on the court with its pointed window, two short columns, two small windows, the name and the porch with four thick columns; the small sloping red roof beside it; the little gable with the triangular hole at the car park; the open plant court on the roof with a white dome.

**Guessed**: everything indoors. Two corridors with a core between them, three stairs, level 1 dug into the hill so that the rooms on the court side start on level 2. Where the higher part stands (over the stair, west of the plant court). The windowless low wing on the path side became the aquarium hall. The glasshouse on the roof. The doors at the end toward the street, at the back path and beside the brick pier.

**Level by level**, each with its own colour below the rail: 1 blue-green (stores, workshop, boiler, cold room, the aquarium hall with its green tanks), 2 orange and wood (lobby, lecture rooms, teaching labs), 3 green (research labs, herbarium in rolling cabinets, offices), 4 white and grey with quarry tiles (insect room, preparation room, glasshouse, plant court).

**Set `occupied`**: the surgeons' table with leeches (level 3, white-blue), the copper still over blue gas flames (level 2 beside the lobby, orange), the falconer's perches in the insect room (level 4), colours and sandbags at two doors. The still is the thing that no other building has. The set carries nothing: without it nothing falls, and every room still has its own furniture. Its lamps are on the circuit `occupied`.

**Brick**: `brickTan#b49d8a`. The texture itself is grey, so the tint is the colour. It lies between the two measured in the photos, #a68b77 in shade and #b7a797 in the sun.

**Panes**: `panes.py` runs after `model.glb` is written and gives each window either off-white blinds by chance or nothing, never curtains. `BLINDS` in `model.py` says which windows may have blinds. `curtains.ts` checks the compiled building.

**Trees**: `clear` in `hero.json` holds the court with its aprons and the view to it from the south-west, the garden steps, the landings and ramps at the car park, the back, the street end and the aquarium hall. Of the survey's trees two go (both stood before the gable) and two step aside by about a metre.

**Roof**: laps of the sheets, dried puddles, patches and the caretakers' track are flat shapes in `roof.py` (`on_roof`), cut along the roof panels, so they fall with them.

**Budget**: about 700 triangles are left outside and 60 inside. Whoever adds something has to take something away. The front rooms, the lobby and the skeleton count as outside, because they are seen from the court and the car park.

**Sources**: no outside models, pictures or code. Everything is drawn by these files on the project's own kits (`quad-kit`, `science-kit`); the idea behind `panes.py` comes from `landmark-roy`. The charts, labels and room numbers are made up.
