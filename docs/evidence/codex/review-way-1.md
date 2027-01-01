# Reading the way and the screen

Independent picture review, build `948060b03749fb449dcdf103aaaeab497b33446b`, 1 January. No game changes. **40 of 48 views assessed.** I captured 24 staged arrivals across 01–08 (11 right, 13 wrong). I also read 16 single views from other reviewers’ footage across 09–16 (5 right, 7 wrong, 4 no idea). I stopped at the lead’s usage cutoff. Eight views remain untested.

1. **The brightest route can lead away from the task.** In 01b and 01c I stood in the same place. The yellow studs sent me down the road both times. Only the second time was it time to leave. In 02b the strongest lit door pulled me away from the light I needed. Raise the hood until the repair is done. Aim a headlamp from the actual meeting point across the wet road.
2. **Tab in pause summons an unwanted marker.** See 03c below. A 0 m mark over a rider competes with the only urgent action, getting up.
3. **Join leaves pad players at a blank box.** A short label and a way to enter a code would help more than the error after the fact.

## Screen and controls at 1280×800

Browser, fresh profile, then local test save with all dates open. Real menu handlers, synthetic mouse and keys, standard pad simulated via getGamepads, no physical pad or network. Pause confirmation and endings below use exported panels with inert callbacks, as in the menu test. I did not restart a checkpoint or advance a live session. Local originals and focus log in `reports/way1/menu/`. [Join, error, calendar, checkpoint](way-1/choices.jpg) · [Settings, controls, next before and after Enter](way-1/read.jpg).
- **The Join field has no visible label.** Click Join. There’s an empty outlined strip above the names. A on the pad leaves it empty, with no way in the game to type. Enter gives “That code does not look right.” Replace that with a permanent “5-character code or invite link” hint. Add a Paste button and a character grid for the pad. The desktop nearby list is a separate path, untested.
- **Checkpoint defaults to losing progress.** Pause → Down → Enter. The red bar is on “Go back”. That discards play but could also mean close this question. Escape correctly returns to Last checkpoint. Focus Cancel first and label the other action “Restart checkpoint”.
- **Two dates can look chosen.** With Old Main current, Play → Up → Enter → Tab. The Stables is underlined, Old Main has the red bar and bright type. Focus alone does not choose a mission (`menu.ts`, play). Clicking a date selects, another click on Alone starts. Keep the underline, dim the focus-only date, call Alone “Start solo”. The top row grazes the edge when scrolled to the last date. I could read every selected name and key.
- **The pad shares sliders labelled “Mouse”.** Click Settings → Down → Left, then Esc. From Controls return with Esc, pad Up → A → Down → Left → B. Volume went 70 → 69 → 64 and focus returned. “Mouse” and “Mouse, aiming” also scale right stick turn in `core/input.ts` (inferred). Use “Look” and “Aim”. No caption size, backing or route guidance switch. “Change weapon” should say D-pad. Shorten the wrapped shoulder row to “Swap shoulder” and “What is there to do” to “Show route”.
- **End.** Enter on the next date dims it, focus drops to body and Leave is the only bright action until transition. For a delayed host request show “Starting…” there, restore focus on retry. Guest waiting line and final Credits / Leave fit. No need for an extra victory card. The title is already spare. Lab is local-only. Keep date and place.
- **Tab requests a route while paused.** [Before pause, Tab, Down, after Esc](way-1/pause.jpg). At 03c, lab down player 0, 14 frames, Esc → Tab → Down → Esc. Tab left Resume lit, Down lit Settings, then play showed a 0 m diamond over a distant rider while I was still on my knees. `ui/index.ts:39` captures Tab even under menus. Let focus advance as it does at title, suppress route requests when paused and zero-distance marks during self-rescue.
- **An enemy order reads like a player instruction.** At 03b “Reach her van” shares a screen with “Into the house! Nobody gets out of that house!” It is the marshal (`03-dine-in/lines.ts:165`). Identify offscreen commands by speaker or direction. The same text on 03c may be left over from the lab reset. Body text is legible. Give bright backgrounds optional shading.
- **04b repeats a clear cue three times.** I picked the ladder unaided. The game also gives “Climb the watchtower”, “Watchtower! Up the lit ladder!” and a diamond on the rungs. Keep the spoken hint with its caption, reserve the other two for Tab/View. 04c still shows the old line in this reset harness, so I would retest continuity by walking there.
- **07c says “Get in” when I am already aboard.** I can see the wheel from the deck. The drive prompt uses the general label for boats (`ui/prompts.ts:29–32`). Use “Steer” here. I could pick the helm from the picture but could not see the bus.

- **Down and ammunition.** 03c shows the circular E and “Get up”. Keep the ring. Say “Hold E” before the first attempt here because time matters. Health and the clip count stand out. In 03b the reserve sits directly on light brown trim and is harder to read than the loaded count. Give just those small figures a darker shadow. I checked the downed state. Final death and automatic reload were not observed.
- **Interaction marks.** In 01b “E Connect” is in open pavement above the studs, the hood is at the bottom edge. Point toward the offscreen cable or say “Connect leads”. Keep the key and hold progress. Prefer one nearby dot, leave distant alternatives for an explicit request.
- **Next check.** Mission owners should repeat misleading cues coming from the previous act. Screen owner should retest Join with a physical pad and two machines, then pause and recovery with Tab. No real network join, desktop build, live end transition or physical controller tested.

## Reading the table

I used the silent browser, character, clock and page queue from `tools/play` at 1280×800, High, seed 1. I found no marker switch in Settings. For each trial I hid the entire UI layer for my first look, including subtitles and dots. I looked front, right, back and left from the same spot. I wrote my choice before opening that trial's objective and waypoint data. Right means I picked the next route or thing, even if I didn't name the action. Wrong means the picture sold me a different one. ? means I couldn't choose. Changes are suggestions.
I sampled the second, middle and penultimate act by list order using lab entry and `lab.again`. I did not play the intervening sections. The lab can set the body toward the target. Views start with mission yaw. No preceding dialogue, physical approach, or assessment of motion or audio. The project notes had given some context. I had seen opening frames of 07 and 08 and a few filenames before the later acts. This tests what a newcomer can infer from the place alone.

An asterisk marks a front view taken before all buildings had finished loading. Treat these readings as provisional. I used the act reported by the game. In 03c starting `hide` brought up `home`. Stills only. The tick is the saved front view. I advanced three clock steps per quarter-turn. Reproduce with `node tools/play/play.mjs start NAME --mission ID --act ACT --size 1280x800`, hide #ui for the test and look around before checking facts. Unhide it for the controls. Local review files in `reports/way1` include first choices, full pictures, HUD copies and coordinates.

One representative still per row, left to right, then down. Some show the HUD restored for comparison. [01a–03b](way-1/set1.jpg) · [03c–06a](way-1/set2.jpg) · [06b–08c](way-1/set3.jpg).

|Mission and act|Entry x,y,z · tick|Read|My first choice|Task or first route checked afterwards|Smallest change or cue to keep|
|---|---|---|---|---|---|
|01a run|3517.8,-25.4,-294.5 · 41|Right|Turn back through door toward the person and kitchen|Follow orange jacket via rear doorway|Keep that glimpse of a person.|
|01b truck|3492.4,-32.4,-399.7 · 19|Wrong|Follow yellow studs, then left chevrons|Stay at hood, connect leads and cover mechanic|Prop hood open, hang red lead over fender until ready.|
|01c drive|3492.4,-32.4,-399.7 · 41|Right|Get in red truck and follow studs away from burning bus|Take vehicle toward overpass|Keep studs for departure.|
|02a strip|2699.5,-27.1,-581.2 · 25*|Right|Follow the broken flyover ahead past the wreck|Burger sign straight ahead, too far to identify here|Keep its silhouette against sky.|
|02b fare|2400.5,-28.8,-348.7 · 33*|Wrong|Take cart to the bright door by the fire on right|Light pool behind right, 41 m|Aim a headlamp across wet pavement from the queue toward the cart.|
|02c out|2560,-31.3,-407 · 33|Wrong|Follow the braziers to the right|Double back left round pier toward new ramp|Move one brazier to the far edge of that pier.|
|03a kitchen|2641,-32.3,-351 · 47*|Right|Neon front door left|Bowls inside diner|Keep pink reflection.|
|03b lane|2660.6,-32.3,-328.2 · 24|Wrong|Past shield into dark opening ahead|Van via back left|Sweep van lights across rear exit.|
|03c home|2678,-32.6,-314.7 · 24|Wrong|Toward isolated horse on left|Wait here for her|Show van headlights approaching this spot.|
|04a The bowl|1316.5,-36.1,-182.2 · 41|Wrong|Escape by pink tunnel behind|Fight levy on right|Keep tunnel light off until release. Pick out attackers instead.|
|04b The tower|1276.3,-36.1,-187.5 · 24|Right|Climb spotlit ladder front left|Watchtower ladder|Let that light do the work.|
|04c Out|1317.3,-36.1,-183.4 · 24|Right|Return to pink tunnel with figure in doorway|Lead prisoners out through tunnel|Keep figure in light.|
|05a coats|840.3,-34.2,-540.4 · 33|Wrong|Past the bales to the people on right|Coat desk left before upstairs key|Put lantern beside dangling coat instead of bales.|
|05b house|637.5,-39.3,-393.5 · 30|Wrong|Board the roofed boat behind|Dive toward first air pocket behind left|Break surface with bubbles above a submerged lamp.|
|05c call|607,-36.6,-183 · 24|Wrong|Climb timber steps on left|Round cabin to lamp, back left first|Bounce lamp light off outside corner.|
|06a doors|636.4,-36.1,109.8 · 35|Right|Follow 100 sign under stand ahead|Arena entrance under stands|Keep open sightline.|
|06b ready|606.7,-36.1,141.7 · 24|Wrong|Head back into daylight past guards|Barricade hall via gap by locker 21 ahead left|Leave a tipped bench pointing into that gap.|
|06c roof|638,-36.1,150 · 24|Right|Approach person in red by right lantern|Pass them through right gap to reach horn|Turn person toward gap.|
|07a bed|477,-41.6,122 · 40*|Wrong|Descend to drummer and red standard|Bridge ahead but first waypoint back left|Light the near rail leading back round the crowd.|
|07b tide|441,-41.9,214 · 36|Right|Through bright gap in reeds on left|Stay afloat, first target left|Keep strong light on water.|
|07c drift|469.8,-39.1,159 · 24|Right|Take wheel and steer boat out|Use boat to catch bus|Show bus lights beyond bow for next leg.|
|08a wardrobe|130.9,-35.3,262.2 · 47*|Wrong|Straight through blue-lit opening|Costume behind right|Hang costume in side doorway, lower ramp light.|
|08b battle|147.1,-33.7,257.5 · 24|Wrong|Read open book under centre spot|First cue sends me to trap mark|Bring up trap light with announcement.|
|08c bridge|147.1,-33.7,257.5 · 24|Right|Take EXIT opposite flames|Through that exit toward bus|Keep the lit exit clear of fire.|

## Other reviewers’ arrivals, scored separately

These are my first guesses on single, cropped stills from this round’s recordings of the same game code (film build `1aebd74c-592cb6ca`). Different cameras and resolutions. I hid the edges and bottom before viewing, with no audio. I excluded 12 quiet and 15 ride because a diamond or prompt remained visible. Some reticles remain. I had seen a few filenames and scene identifiers, so these are weaker evidence. Table compares what drew my eye with the authored task. It cannot establish whether a route is blocked.
Coordinates and seconds come from matching position logs at 30 fps. Sources are under `reports/` in the corresponding reviewers’ worktrees. `seen` is 07–09, `seen1316` is 13–16, `fights` used explicitly placed starts in 10, 12, 15 and 16. Those show local visibility only. 16 quad also logged two resource errors. Horse is the fourth driving review’s mounted still at tick 7. Some openings use the first movement after a scene. No claim that the player was free to move in every frame.
[09 roof to 12 dark](way-1/set5.jpg) · [12 fire to 16 quad](way-1/set6.jpg). Read across each row of three then down.

|Mission, act, file and time|x,y,z|Read|My first choice|Actual task|Change or cue to keep|
|---|---|---|---|---|---|
|09 roof · seen/m9start 11.30s|139.6,8.2,69.4|Wrong|Go down R stairwell|Reach radio on roof|Hang the handset lead over the roof box.|
|10 market · seen-m10-12/10open 13.30s|-208,-23.9,636.5|Wrong|Enter lit middle door|Find a talking pair in the market|Stage a pair in the street opening.|
|10 court · fights/10 0.33s|-180.5,-25.3,720.5|?|Only wood in front of me|Take the key|Turn the arrival away from the boards toward key holder.|
|10 names · seen-m10-12/10names 0.33s|-154.2,-21,661.1|?|Two dark openings either side of blind|Go out to the page and reader|Put a lamp on the outside rail toward the square.|
|11 load · seen-m10-12/11open 12.00s|-171.3,-25.5,692.6|Right|Crates at red pickup|Load cooler, start engine|Keep blue cooler against red.|
|11 garage · seen-m10-12/11garage 0.33s|-604.4,13,-70.1|Wrong|Through open grey service door|Hold on for garage sequence|Aim entry at truck bed, leave door in shade.|
|11 run · review-scenes-1/11garage 60.13s|-713.9,11.3,-76.8|Wrong|Cross toward smoking garage|Drive away to Holland Street|Put cab and open road in view together.|
|12 candles · seen-m10-12/12open 15.30s|-351.5,-3.7,40.1|Right|Ascend tilted slabs|Reach lit floor|Keep candle trail on slope.|
|12 dark · fights/12 0.33s|-398,17.4,67.5|Wrong|Down aisle to face by lamp|Go north to stairs for list|Carry candle trail across shelf ends to north aisle.|
|12 fire · seen-m10-12/12fire 0.33s|-413.2,26.2,14.2|Wrong|Visit person by lit table|Leave gallery after the opening beat|Move a lantern to exit threshold.|
|13 rain · review-scenes-1/m13rain 9.77s|-466.3,4.5,51.8|Right|Up left stair run|Stairs west toward bus loop|Handrails give first leg only.|
|14 site · seen1316/m14site 9.30s|-745.5,-4.2,295.8|Wrong|Meet pair at site barrier|Find stairs to crane|Continue work lights up stair.|
|15 stable · seen1316/m15stable 15.10s|-1084.1,18.8,6.5|Right|Enter through REC arch|Follow hooves into gym|Keep recognisable entrance.|
|15 field · horse 0001|-1258.1,21.9,-7.8|?|Horse facing field and two sheds|Break cavalry charge|Face the arriving riders.|
|15 duel · fights/15 0.33s|-1270,21.8,-12|?|Empty gap between fences|Unhorse captain|Raise his pennant above enclosure.|
|16 quad · fights/16 0.33s|-265,-9.8,22|Right|Through crowd toward fires left of tower|Break through stockade ahead|Silhouette crossbar against fire.|

## Eight untested views

The next arrivals to check are listed below. No result or proposed change without a picture. Recheck single views by approaching from the preceding act, especially the four explicitly placed scenes.

|Mission|Requested check|Result|
|---|---|---|
|09|knocking|Untested|
|09|lift|Untested|
|13|queue|Untested|
|13|tower|Untested|
|14|forge|Untested|
|14|gun|Untested|
|16|breach|Untested|
|16|hill|Untested|
