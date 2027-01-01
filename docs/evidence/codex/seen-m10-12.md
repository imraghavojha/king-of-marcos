# Missions 10–12 · picture and sound

Build `948060b03749fb449dcdf103aaaeab497b33446b`. Independent review, one player. Findings only. No game changes.
High, 960×540, seed 1, keyboard and mouse orders in the shared muted film-with-sound recorder. Local `reports/seen-m10-12/` holds the MP4, JSON and exact keys for each take.
Times are seconds from the first picture. Coordinates are the player's logged x, y, z at that time, including during cuts. Frames sampled over the whole film, closer around faults. Stereo mix heard separately. No real-time performance judgement.
Direct act starts skip earlier events. They test the scene as loaded, not the approach from the previous act.

## Three priorities for each mission, worst first

| Mission | First | Second | Third |
| --- | --- | --- | --- |
| 10 | Trial interrupts the roll call and a guard fills Okafor’s shot | Closing camera flies through brickwork | Horn masks the invoice line |
| 11 | Empty arrival with offscreen hit sounds | Damage arc reverses during a rooftop attack | Key tag detaches |
| 12 | Contradictory escape directions upstairs | Fire goes quiet as it reaches the player | Warnings precede the action in the pen scene |

## Failed in the recordings

* **11 · porch · 11porch · (−172.07, −25.37, 687.07).** Start at porch and touch nothing for 20 s. Seen beside the pickup at the starting shops. At 5–7.5 only barrels and the cooler, at 8–11 the house, at 12–16.7 an empty road where the truck should be. Heard sharp impacts about every two seconds and a heartbeat under that road. The log pairs `sword.bite` and `player.hurt` seven times from 5.43 to 17.17, with `heart` at 15.43. The player remains by the shops while the porch is at (−1513, 26.4, −199). Stage the arrival before rolling the ending and stop offscreen attacks. Mission and audio. This take logged a 504 “Outdated Optimize Dep”. Its effect is unknown. Repeat via gold before attributing it to continuous play.
* **10 · names · 10names · (−155.91, −21.49, 661.31).** Start directly at names, walk into the upstairs dining room, stay there past 45. Seen and heard. The trial has started again (Grace Okafor at 2.69). At 48.36–52.76 Okafor calls Dale and Marisol and they answer. At 54.12 the male reader interjects “Hector Salinas. Headlights.” The camera holds [a shield bearer](seen-m10-12/shield.jpg) instead of the woman calling Walt at 56.08 and 57.79. At 63.29, back indoors, the answer to the headlights charge finally arrives, “I mean, yeah. It’s a car.” Stop the trial when loading this act. Frame Okafor and let the silence after Walt’s name register. Mission, sound and stage. Not reproduced from continuous play.
* **10 · names · 10names · same position.** Seen at 62.6–64.9. The square cuts back to the dining room for about two seconds. The closing camera then rushes up to the window, shows [the inside of the brick surround](seen-m10-12/wall.jpg) at 64.80, black geometry over the crowd at 64.83 and the exterior square by 64.9. Cut directly between the two views of the square or take a clear route from the room. Camera and stage.
* **12 · fire · 12fire · seventh floor.** Miss the banner by turning into the lift corridor. At 51.07, (−402.54, 26.2, 20.64), “Grab the banner” points towards closed lifts. At 64.45, (−401.53, 26.2, 25.06), the archivist says “Hands on shoulders. Follow my cane” as the goal changes to “Down the south stairs”. Seen and heard. Only lift doors marked 7, a wall and books are in front of me. Nobody to follow. At 68.2 I am heading away from the stairs. Give the player still upstairs a visible way out, e.g. a reader leaving by the lit stair door, and keep the cane line with the group below. Mission. No claim the stair is blocked.
* **12 · fire · 12fire · (−411.33, 26.2, 19.49) to (−404.9, 26.2, 17.86).** At 12.6 turn right 85° then sprint to the long red counter. Heard a rapid rasp nearly bury “Leave the ink. Take the books” at 9–11. By 12.3 almost quiet. Seen at 13.6–15.2, a wall of flame in front, then around the runner, while I mainly hear steps and gear. Let the fire build towards the player and persist while close, with room for the shouted line. Audio.
* **11 · garage · 11garage · (−647.48, 25.62, −62.61) to (−652.12, 25.63, −66.25).** Start at garage. Fire at 8.5, 12.8 and 18.3, leave the view alone approaching the roof exit. Seen when the man on the cab strikes. The red damage arc points [ahead at 41.67](seen-m10-12/above.jpg), swings left and points [behind at 42.27](seen-m10-12/below.jpg). He is still directly ahead. This tells me to turn away from the threat. Keep the indication on his side for the duration of the blow. Inferred cause in `src/client/ui/index.ts:111,167`, which keeps the hit's world position as the truck drives past it. HUD.
* **12 · candles · 12open · (−351, −3.69, 40), hands off.** Heard and seen. “He’s stopped writing” begins at 0.22. “He’s going for the rope” twice from 1.55. The nib [keeps adding letters](seen-m10-12/pen.jpg) until about 4.3, leaving an ink blot. A harsh scratch covers the second warning. The cut at 6.6 shows a man still bent over the desk, his right hand hanging below the tabletop. Nobody goes for a rope in the shot. Hold those calls until the player sees a corresponding threat, and carry the pen pose across the cut. Mission and stage. Inferred possible source in `ears.ts`, where any alert brother can trigger these lines.
* **10 · market · 10open · (−208, −23.88, 636), hands off.** Heard at 10.62–13.49, Okafor gets as far as “The city. Every winter” before a metallic ping and a horn swallow her punch line. “I have the invoice” stays on screen. The log places the halyard at 11.67 and the horn at 11.82. Leave room for the whole answer before the horn. Audio.
* **10 · market · 10open · same position, no input.** Seen and heard at 0–3.7. A roaring collapse opens on an intact dome. At [0.17](seen-m10-12/spire.jpg) it has a solid spike. Through a stippled transition, [by 0.50](seen-m10-12/scales.jpg) it has a woman with scales and open arches. The log starts collapse, fall and settling sounds at 0, 0.35 and 3.20. Nothing in shot falls. Show the finished landmark from the first frame and give any offscreen crash an identifiable source. Stage and audio.
* **11 · load · 11open · (−171, −25.56, 693), hands off.** Seen 0.9–3.5, heard three starter attempts. The key turns by itself. Its [red tag swings in empty space](seen-m10-12/tag.jpg) below and to the right of the turning ring at 1.5, 2.5 and 2.9. The ring meets the tag again when the key returns upright. Show fingers turning it and keep the tag attached throughout. Stage.
* **11 · load · 11open · same position.** Heard 5.6–13.5. Almost silent on the street, then a high beep, whistle and a rush like running water at 11 s on the same sunny street. The log starts the clock, falcon, grass wind, light wind and gust within 0.06 s. Carry the street bed across the handoff so the wind does not drown the first steps. Audio.

## What helped

12 · candles → quiet · 12open, 15–31. The pools of light on the steps, then the red carpet through the glass, lead from the quad to the entrance.

11 · garage · 11garage, 42–56. The view holds both the truck and landing during the jump, then turns back in time to see the decks fall. The rumble builds with them.

## Coverage

Stopped at the lead’s quota cutoff after seven films. The waiting 12 names take was withdrawn before capture. No jobs remain. Next, repeat 11 from gold into porch and 10 from court into names to isolate direct-start faults, then record 12 names and the omitted acts.

| Mission | Watched and heard | Still outstanding |
| --- | --- | --- |
| 10 Epiphany | 10open, 30 s from market through the shop. 10names, 79.7 s through the reading and ending | place, shot, houses, list, two, one, wire, drag, power, star, court. No fight or mast climb. |
| 11 Last Mile | 11open, 34 s from load. 11garage, 68 s from garage through the ramp fight, jump, collapse and entering the pickup in run. 11porch, 30 s through the ending | chase, separate run start, wagons, bed, ride, gold. No extended drive. |
| 12 Quiet Floor | 12open, 32 s from candles through the exterior stairs into quiet. 12fire, 78.4 s from fire, gallery and wrong turn to the lifts | Separate quiet start, dark, door, names. No fight, interior ascent, successful banner or sheet descent, or ending. |

These are partial checks. No whole mission or multiplayer run. Each opening used the mission start without an act override. Reproduce a direct start with the mission number, act and keys in the matching log. No label here certifies a mission.

## Repeating the sequences

Run the shared `film-with-sound/sound.mjs` with the mission number, the indicated `--act` and these `--keys`. Omit the act override for the openings. The reading and final wide shot in 10 follow the timed fallback after the player stays inside.

* 10 · `names` · `wait 2; wait 1 turn 105 -10; w 5; wait 1 turn 87 0; w 6; e 0.4; wait 4; w 5; e 0.3; wait 25; wait 30`

* 11 · `garage` · `wait 8; rmb 0.5; rmb+lmb 0.3; wait 4; lmb 0.5; wait 5; lmb 0.5; wait 10; wait 20; wait 15; e 0.2; w 4`

* 12 · `fire` · `wait 7; wait 0.8 turn 89 -8; w 1.8; wait 3; wait 0.8 turn 85 0; w+shift 3.4; wait 4; wait 1 turn 83 -15; wait 6; w 2; wait 3; w 2; wait 5; w 1.5; wait 1 turn 90 0; w 1.8; wait 4; w 1.2 turn 90 10; w 2.6; wait 4; wait 1 turn 90 0; w+space 1.5; wait 8; w 3; wait 9`

* 10 · `start` · `wait 13; w+shift 7; wait 1 turn 25 0; w 3; wait 2 turn -60 0; w 4`

* 11 · `start` · `wait 11.2; wait 0.5 turn -22 0; w 2.1; e 0.3; wait 1; wait 0.6 turn 118 0; w 1.5; e 0.3; wait 1; w 0.5; e 0.5; wait 3; wait 2 turn 160 0; w+shift 4; e 0.5; w 5`

* 12 · `start` · `wait 15; w+shift 2 turn -8 -8; w+shift 3.8 turn 10 0; w+shift 2.5; w+shift 2.3 turn 21 0; w+shift 1.4; w 1 turn 57 0; w 3; wait 1 turn 40 0`

* 11 · `porch` · `wait 20; w 2; wait 3 turn 90 0; wait 5`
