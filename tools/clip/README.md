# The clip meter

It measures what is DRAWN. The real page runs without a window and without sound, one picture at a time; a recorder writes down where every bone, wall, car and thing was drawn; then a judge without the
graphics chip says what is inside what. The game does not know about it and has no code for it. (`npm run lab -- contact` looks at the middle points of the bodies of the rules. A man whose arm is in a door is right there and wrong here.)

    tools/clip/run.sh 06                 one mission from the beginning to the ranking. What was measured before goes to reports/clip/last/
    tools/clip/run.sh all                all sixteen missions, one browser at a time; `tools/clip/run.sh --go-on all` goes on after a stop

or step by step:

    node --experimental-strip-types --no-warnings tools/clip/plan.ts one wake            play a mission in Node until the scene comes, keep the recording (`scenes`: all of them)
    node --experimental-strip-types --no-warnings tools/clip/plan.ts play 06 --act keys --seconds 40      a stretch of play, as `npm run lab -- film` has it
    node tools/clip/capture.mjs 01-wake                                                  film it: waits in the line for the graphics chip, about 80 s for 15 s of film
    tools/clip/batch.sh 01-wake 02-tray ...                                              many, five in a turn, finished ones are left alone
    node tools/clip/judge.mjs 01-wake                                                    table, numbers, pictures with the spot marked: reports/clip/out/01-wake/
    node tools/clip/rank.mjs                                                             everything judged so far together: by recording, by cause, the worst cases
    node tools/clip/rank.mjs --compare before/result.json after/result.json              what is gone, new, better, worse. Keep a copy of `out/` before a change
    node --experimental-strip-types --no-warnings tools/clip/solid.ts 01-play-run        the second mode: drawn but not solid, solid but not drawn
    node tools/clip/audit.mjs --seed 3 --out /tmp/audit                                  draws lots: findings and clean stretches to be judged by eye, nothing chosen by hand
    node tools/clip/overlay.mjs 03-caught 20 out.jpg                                     the measured points over the picture, to see that the recording is right

After a change of the GAME plan, film and judge again. After a change of a RULE of the meter judging again is enough. Scenes are played at their own moment of the mission: filmed anywhere else, the
world would stand differently and half of the clips would be made by the tool. After a change of the simulation the old recordings go another way: `apart` in job.json says from which tick, and the table says it too; plan again then. A recording in which the scene never began is left out of the ranking.

Before and after a change, for whoever owns a mission (about 5 minutes with the line for the graphics chip):

    node --experimental-strip-types --no-warnings tools/clip/plan.ts one lights && node tools/clip/capture.mjs 06-lights && node tools/clip/judge.mjs 06-lights && cp -R reports/clip/out/06-lights /tmp/before
    ... change the game, then the first line again without the copy ...
    node tools/clip/rank.mjs --compare /tmp/before/result.json reports/clip/out/06-lights/result.json

People walk a little differently after a change, so look at what was seen and deep, not at the bare number of clips. Names: `<mission>-<scene>` as in SCENES of plan.ts, `<mission>-play-<act>` for play.

A fresh worktree needs `node_modules`, `assets/built` and the three `tools/city/heroes/arba-props/{library,colour,surface}.bin` from the main checkout, linked. Without the last Mission 1 stands there without furniture; capture.mjs refuses
then. Whatever the page complains about stands above the table as `THE PAGE SAID`.

A recording is filmed in 50 to 125 s (72 in the middle, on a busy machine) and measured in 5 to 60 s. All sixteen missions are 52 recordings. Planning plays each mission up to its scene in Node, two at once; the longest takes half an hour on a busy machine.

A recording takes 60 to 250 MB in reports/clip/raw. capture.mjs does not start with less than 33 GB free. Delete raw folders after judging: `rm -r reports/clip/raw/<name>`; the results stay in out/.

## What counts

| kind | when |
|---|---|
| body in world | a point of the skin is behind a drawn surface which the middle of its limb is in front of, or the line through a limb goes through one: deeper than 3 cm, in at least 3 pictures in a row. Also a hip, chest or head with the backs of triangles on all sides |
| body in body | the same against the posed skin of another person, soldier or horse |
| own body | the same body asked about itself: a hand or forearm in the own trunk or thigh, the own weapon in the trunk or head, legs outside of the coat or habit (from 5 cm on, cloth and skin touch there all the time), the head through the helmet (from 1 cm on) |
| stretched | the skin along one arm or leg is drawn out more than 25 cm beyond its length at rest: the bones may be right each for itself and the shin still end beside the shoe. A shoe or sleeve that is a piece of its own counts as joined where it touches the limb at rest. Ordinary poses stay under 25 cm |
| weapon | the weapon of a player, in the world or in somebody. Those of soldiers are parts of their bodies: `held ...`, `shield ...` |
| feet | both soles more than 4 cm above the drawn floor while he stands (`hovers over`). Soles in the floor are `body in world` |
| hand | what he should hold (a phone, bag, case, script or bread of the stage's people, the weapon of a soldier or player) is more than 10 to 12 cm from his hands. Not asked while the game has put a player's weapon into its holster or on his back (`stowed`) |
| slide | the stillest point of a sole on the ground still moves over it, more than 10 cm in one go. The deck he stands on is subtracted. Left out is a step: the other shoe stands still, and this sole as a whole is more than 1 cm higher than where it last stood. A toe that is dragged with the heel up, while the other shoe stands, is therefore not told |
| jump | hips faster than his kind can move (9 to 20 m/s), or a limb faster than 17 m/s against the hips and twice as fast as before |
| pop | somebody appears or vanishes in the middle of the view with nothing before him and no cut |
| camera | the near plane cuts a surface, or the lens is inside something closed or in a body |
| car, parked car, set piece | deeper than 8 cm (cars) or 5 cm in the world or in each other |

`how deep` is the shortest way out for the whole limb, through any side of the thing. `seen`: the seconds in which the spot is in the picture, larger than 4 of its 720 lines, with nothing drawn and nobody standing before it, and the picture is not black there. The order is by depth and by how long it is seen. Contact that is meant is counted apart, by its reason, in the
last line of each table and under `meant` in result.json: sitting (up to 9 cm), lying (6), something soft, loose rubble, a hand that touches (4.5), loose clothes and gear (12), rider and horse (14 to 20), carried (10).

`far soldiers not measured`: at most 90 soldiers of an army are written down for a picture. Bodies further away than 18 m are looked at in every third picture.

## Proof

    node tools/clip/capture.mjs 02-tray --place /tools/clip/proof.js --as proof-02-tray --seconds 15; node tools/clip/judge.mjs proof-02-tray; node tools/clip/proof.mjs proof-02-tray

stops the mission, looks at two people of the stage and does known things to them, one after the other: a wall 10, 5 and 2 cm into the back, a table through the hand, a floor 6 cm over the soles, one in the other, a jump, a slide,
floating, a box over the lens, a cart into a wall, vanishing. They are really drawn. Take a recording that begins before its scene: once a scene holds the lens it looks where it likes, and what is out of the picture is not measured. The last command says what was found and how deep.

    tools/clip/faults.sh                 or with other recordings: faults.sh 08-play-call:21 10-play-list:23 12-play-fire:6 08-play-call:17 (people of the stage, soldiers, player with a long gun, shapes; a planned job and the second in it)

is the harder proof, asked for by the owner's rules (docs/audit/drawn-clips.md has the table): in a throwaway copy of the source it builds in a hand in the own hip, the rifle through the chest, men half in a wall, feet 10 cm in the floor, two in one place, a horse in a horse, a head through its helmet, a coat through the legs, and
between them the same figures left alone, touching or side by side, which nothing may be said about. The table goes to reports/clip/FAULTS.md. Look at the pictures of the recordings before believing it: a fault that is not in the picture proves nothing.

## What it cannot see

- Of a body in itself: arm in arm, leg in leg, the pack, and the clothes of the stage's people, which are one skin with them. Whoever wears a shawl or has his hands in his sleeves is reported although it is meant. Hair, beards, crests.
- Leaves, boughs, grass, crape myrtles and junipers, wires, banners and curtains that the shader moves. Trunks are round pillars up to 3 m. Bullet holes, rubble thrown by the shader and the soldiers beyond the army's own (`Distant ranks`) are not there.
- Cloth that the shader bends is measured where it hangs at rest.
- Bushes and small plants somebody walks through, and a walking pose in the air while he falls: nobody is told.
- What stands behind leaves: they are not recorded, so `seen` is too high there.
- Glass that is only a pane of light: the second mode calls such windows solid but not drawn.
- Rooms of Mission 1 are drawn in one piece each: the table says `arba/home bed 1`, not whether it is the chair or the desk.
- What the script means. A man who lies in a car window on purpose is a clip.
- Which code did it: rank.mjs guesses from what is in what. It names the file where to start, not the line.
