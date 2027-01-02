# Menus and signs on the screen

1 January 2027. First the seven points from [the first reading](../evidence/codex/review-way-1.md), merged at `45acda36b`. Then [an independent look](../evidence/review-menus-1.md) refused the keyboard menus and the signs in play; its faults are repaired in the second table. Developer tested. Not yet looked at again.

## After the independent look

| Fault | Now | File |
|---|---|---|
| 1 Start was dead for Enter, Space and E | An open card or menu comes before the film, in all 16 missions. E takes the lit line in every menu | `stage/film/film.ts`, `ui/menu.ts` |
| 2, 11 Goal and captions on bright ground, too small at 1080 | A dark rim on the letters and a faint ground that fades to the sides, no box. Everything on the screen grows with its height from 720 lines on | `ui/style.css`, `ui/dom.ts` (`grown`) |
| 3 Another date threw the checkpoint away | "You lose your checkpoint in Tapo Bell." Back comes first. The same for a game with friends | `ui/menu.ts`, `ui/friends.ts` |
| 5 The date under the cursor did not start | Up and down choose in the list. Enter or A goes on to the button, and the date stays in sight | `ui/dom.ts` (`dates`) |
| 9 The mark stood on heads | It stands above whoever is before it, himself too, and beside him where there is no room above. It glides | `ui/bodies.ts` (new), `ui/index.ts` |
| 6 One press ended the game for all | For the host it is "Close game" everywhere, and it asks if somebody else is there. The guest's notice stays until he presses | `ui/friends.ts` (`closing`), `core/game.ts` |
| 7 Who waits for whom | The ready guest reads "Raghav starts the game." Whoever leaves in play stays in the list for 5 s as "Left" | `ui/friends.ts`, `ui/index.ts` |
| 8 Wrong codes | A 0, 1, I, L or O is named at once. A code that is not found: each game has a new one. "Connecting…" after 0.4 s. Back leads to the code as he wrote it | `ui/code.ts`, `ui/refusals.ts`, `core/game.ts` |
| 10 Credits | Up, down, Page, Home, End, D-pad and right stick. The text fades where there is more | `ui/credits.ts`, `ui/pads.ts` |
| 12 Small ones | Esc and B in the waiting room: first not ready, then out. The instructions go when somebody has come, and the pause has none. His own name is bright. The lit line is in sight at 640x400. Pulling out the pad opens the pause | `ui/friends.ts`, `ui/pads.ts` |
| Hint to skip under the pause | Gone there. "Hold A" also for whoever has used the pad in the menus only | `ui/style.css`, `stage/film/film.ts` |

Fault 4 (07, "Pull him in") is with the helper of mission 7.

### Proof

Pages without a graphics chip, each `KOM_QUICK=1 tools/heavy.sh node tests/client/<name>.mjs`, `ALL=1` lists every red check:

| Test | For | Now | Before (`884f65623`) |
|---|---|---|---|
| `start-keys-browser`, `first-key` (real game, all 16 missions) | 1 | pass | 12 red; 01, 02, 03 and 08 tried, all red |
| `bright-browser` (white, sky and sand, 720 and 1080) | 2, 11 | pass | |
| `dates-browser` | 3, 5 | pass | not run |
| `cues-browser`, `bodies.test.ts` | 9, 7 | pass | |
| `closing-browser` | 6, 7, 8 | pass | not run |
| `small-browser` | 10, 12 | pass | not run |
| `join-browser`, `menu-browser` | the rest of the menus | pass | |

In the real game, before and after on the same still picture:

- `tests/client/bright-game.mjs`, eight directions in each of ten missions. Worst caption 1.9:1 before, 7:1 now (16 `hill`). Worst goal 1.5:1 before, 7.6:1 now (10 `list`). Pictures: [goal](../evidence/menus/bright-goal.jpg), [caption](../evidence/menus/bright-caption.jpg); 08, 10, 16.
- `tests/client/mark-game.mjs`, up to 24 views a place. 12 `quiet`: on a body in 4 before, in none now. 10 `list`: 10, none now. 09 `lean`: 9, now 2. 08 `wardrobe`: 10, now 2. **So the test is red.** I opened the four pictures: the mark covers nobody in them. The test counts the box round a person, also behind a wall or one step further on. [Pictures](../evidence/menus/mark-on-nobody.jpg).
- `tests/net/pad-join.mjs`, two games by pad only: passes.
- [Closing a game, a wrong code, the credits, the ready guest](../evidence/menus/closing-and-codes.jpg).

`film.test.ts`, `pads`, `rocking`, `bodies`, `pad-orders` and `use-words`: 64 pass.

**Taken out of the line for the release, so not run on this state:** `dates-browser`, `closing-browser` and `small-browser` on the build before. `tests/net/friends-menu.mjs` (two servers, its expectations adapted to the notice that stays) passes on `ea24521e8`.

### Whoever is carried, when the carrier leaves

Until now the person only changed to waiting, 0.85 m up. Now `setDown` (`src/sim/roles.ts`) lays them on the floor where the carrier stood: when the carrier leaves, loses the line, or can no longer carry. `tests/missions/carried-leaves.test.ts`, in the real places of 1 and 9, four ways each: pass. `burden` and `drag`: 17 pass. Commit `ff8b28b7d`.

### The way of a new player

`node tests/net/new-player.mjs keys` and `… pad`: real pages, real picture at Low, two apps with a server and a save each, nothing but keys or nothing but pad presses. Twelve steps: settings, a new game, film skipped, a walk, pause with settings and controls, leave, quit, opened again and Continue, leave, a friend opens his game, joined from the title by the list, both walk, the host closes it after the question. On `ea24521e8`, 1 January 23:50: both pass, keys in 97 s, pad in 87 s; Continue puts him 0.00 m from where he left. [Pictures](../evidence/menus/new-player-keys.jpg).

**In the packed program** (Mac rehearsal from `c599b2d39`, 2 January 00:02 to 00:12, `… --packed <folder>`): the player is in the real program, a new process with a save folder of its own. All twelve steps pass three times: keys at Low (95 s), pad at Low (117 s), keys at the picture quality the program chooses itself (184 s, with `TIER=own`). Quit ends the process after 0.3 s, and Continue in the next process puts him 0.00 m from where he left. [Pictures](../evidence/menus/packed-own-quality.jpg).

- The friend's game was the same package's server and files, but in Chrome and kept to this computer: opening a game in the packed window would bring the firewall's question onto the owner's screen. So that is not tried here. Mouse lock and pad are stand-ins.
- At its own quality the first mission took 46 s to open on this busy computer (13 s at Low). In the friend's game both pages together needed about 44 s. The room waits 45 s for everybody (`loadingUntil` in `server/room.ts`) and then begins without whoever is still loading, so on a slower computer a friend can come in late. In this one run the test looked for the opening film 0.7 s after the start, saw none yet and did not skip it; the guest walked 27 s later, so it most likely ran. Not looked at in a recording.
- That rehearsal is older than the mark "Alpha 1.1" and does not show it.

### From one mission to the next

`node tests/core/next-mission.mjs [from] [to]`, build `034e64ecb`, assets `built-6`, Low, 2 January 00:24 to 01:05. Each mission from its last act: the closing film seen for a second and a half and skipped, the save, the next one offered and opened by that line, the player moves. All fifteen changes work, and after 16 the credits and the way back to the title. No error in any page. [Pictures](../evidence/menus/mission-changes.jpg): the closing film and the next mission, 1 to 16.

| From | Closing film, skipped after | Ends after, from the last act | Help of the test | Save | Next: opens in, begins with | Player moves |
|---|---|---|---|---|---|---|
| 01 | title, 0.5 s | 6 s | none | 1 done | 10 s, line (in a vehicle) | 1 m |
| 02 | tray, 0.5 s | 29 s | put at the goal 1x, home/one, home/two, life/towels | 2 done | 9 s, among | 0.9 m |
| 03 | caught, 0.5 s | 36 s | put at the goal 1x | 3 done | 17 s, Below | 2 m |
| 04 | none in the game, goes dark | 78 s | put at the goal 19x, road/home | 4 done | 10 s, shore | 0.9 m |
| 05 | end, 0.5 s | 12 s | hood | 5 done | 10 s, yard | 2 m |
| 06 | end, 0.5 s | 26 s | put at the goal 1x | 6 done | 11 s, rain | 2 m |
| 07 | end, 0.5 s | 19 s | dam/breaks, wave/over | 7 done | 10 s, queue | 1.9 m |
| 08 | page, 0.5 s | 14 s | none | 8 done | 12 s, roof | 2 m |
| 09 | down, 0.5 s | 19 s | none | 9 done | 10 s, market | 1.9 m |
| 10 | end, 0.5 s | 34 s | put at the goal 3x | 10 done | 13 s, load | 1.9 m |
| 11 | end, 0.5 s | 2 s | none | 11 done | 13 s, candles | 2 m |
| 12 | end, 0.5 s | 12 s | names | 12 done | 13 s, rain | 1.8 m |
| 13 | end, 0.5 s | 1 s | none | 13 done | 13 s, site | 1.8 m |
| 14 | end, 0.5 s | 1 s | none | 14 done | 13 s, stable | 1.9 m |
| 15 | end, 0.5 s | 1 s | none | 15 done | 11 s, wall | 2 m |
| 16 | lesson, 0.5 s | 28 s | put at the goal 1x, seat | 16 done | credits, title | - |

- 2, 4, 7 and 16 were red at first by the test's own hand: it did not bring back what the acts before leave behind, ended 4 and 7 too early and did not reach the chair of 16. Repaired in `tests/core/last-act.mjs`; the table is the repeat.
- 2 begins in the pickup: there the player drives off. The others walk.
- **Two players, 1 to 2** (`tests/core/next-mission-two.mjs`): both see and skip the closing film, both saves are right, the guest is told to wait for the host, both arrive after 21 s and ride off together.
- Not shown by this: whole missions, closing films to their end, decisions carried from one mission to the next (the saves had none from skipped acts), the packed program, a pad.

The title and the pause say "Alpha 1.1" in the lower right corner, from `src/shared/version.ts`.

### Weak or not tried

- The mark does not know about walls: somebody hidden behind one still lifts it. In two pictures of 09 it stood near the upper edge with nobody to be seen under it.
- In the browser "Connecting…" came 1.9 s after the press on this busy computer: the page has to load first.
- Pulling out a pad is tried with a simulated one only. Two machines: not tried.

### For the next reviewer

The start lines at the end of this page still hold. New to try: Start with Enter in 01 from a fresh save; Play alone, another date with a checkpoint behind you; Close game with a guest in the room and in play; a code with a 0, and one of a closed game; the credits by pad.


## The seven points before that

| | Before | Now | File |
|---|---|---|---|
| 1 | Tab in the pause asked for the route; a 0 m mark while he was on his knees | Tab moves the focus and nothing else. No mark nearer than 1.5 m, none while he is down. View on the pad is the same | `ui/index.ts`, `ui/menu.ts`, `ui/pads.ts` |
| 2 | Join: a blank box, and no way to write with a pad | "5-character code or invite link", Paste, and letters to choose from while a pad is used. X deletes; after the fifth letter the focus is on Join | `ui/code.ts` (new), `ui/friends.ts` |
| 3 | "Go back" came first and threw progress away | Cancel first, then "Restart checkpoint". "New campaign" asks the same way: Back first | `ui/menu.ts` |
| 4 | Two dates looked chosen | The chosen one has its own ground; the focus is only the red bar. "Start solo". No line of the list is cut in half | `ui/menu.ts`, `ui/style.css` |
| 5 | "Mouse" also scaled the stick; "Left, right" | "Look", "Aim", "D-pad left, right", "Swap shoulder", "Show route" | `ui/menu.ts`, `ui/controls.ts` |
| 6 | The next date went dim and the focus was lost | "Starting…" after 0.7 s. After 8 s without an answer the date is back, still in focus | `ui/menu.ts` |
| 7 | An enemy's order read like one to the player | "Marshal: Into the house!", unless he talks calmly, in the picture and within 12 m | `ui/index.ts`, `stage/lines.ts` |
| | 04 said the same three times | While a friend says it, goal and mark wait. Tab shows both at once | `ui/index.ts` |
| | 07 "Get in" on his own deck | "Steer" at the wheel, "Sit down" if somebody steers | `ui/prompts.ts` |
| | "Get up" did not say how | "Hold to get up" until he has done it once | `ui/prompts.ts` |
| | A key in the open for a thing outside the picture | The key stands at the rim with an arrow that points to the thing | `ui/prompts.ts` |
| | Reserve ammunition hard to read on bright ground | Brighter, with a dark shadow | `ui/style.css` |

The app may now read the clipboard (`tools/app/main.cjs`), for Paste. `tools/play` has a pad for reviewers: `--pad`.

### Proof of the seven points

On the merged state (`45acda36b`):

- Pages without a graphics chip, each `KOM_QUICK=1 tools/heavy.sh node tests/client/<name>.mjs`: `join-browser`, `menu-browser` and `cues-browser` pass. On the build before (`fe56f3c82`) `join-browser` stops at the missing label, 13 checks of `menu-browser` and 18 of `cues-browser` are red (`ALL=1` lists them).
- `tests/client/pads.test.ts`, `rocking.test.ts`, `tests/missions/use-words.test.ts`: 21 pass.
- A real join by simulated pad only, two games with a server each: `node tests/net/pad-join.mjs`. Code written with 22 presses, and the guest walked 0.7 m on the host's screen.
- `screen-browser.mjs` passes (over a minute, so in the ordinary line). One expectation in it is new, by order of the lead: asked while on his knees, no mark.
- Later than that state: 8 px between the label and the field, in `2c06da97d`. `join-browser` passes with it.

Pictures, before above, after below: menus at 1280×800 [a](../evidence/menus/menus-1280-a.jpg), [b](../evidence/menus/menus-1280-b.jpg), [all at 1920×1080](../evidence/menus/menus-1920.jpg); [the signs in a page without the world](../evidence/menus/signs-page.jpg); [the signs in the game](../evidence/menus/signs-game.jpg) (03 home, 03 lane, 04 tower, 07 boat, 01 truck); [the join by pad](../evidence/menus/join-by-pad.jpg).

## For the reviewer

I ran every line below once, except the four under "In play" with these words. Each session is a silent hidden browser. An answer names its picture. Close with `node tools/play/play.mjs stop <name>`. Say what you expected before you look at the table above.

**Pad only**
```sh
node tools/play/play.mjs start pad --menu --pad --size 1280x800
node tools/play/play.mjs do pad "pad down; pad down; pad a; wait 0.3"
node tools/play/play.mjs do pad "pad down; pad right; pad a; pad x; pad a"
node tools/play/play.mjs start pad3 --mission 03-dine-in --act home --query "down=0" --tier low --pad --size 1280x800
node tools/play/play.mjs do pad3 "pad menu; pad view; pad down; pad b; wait 0.4"
node tools/play/play.mjs start pad1 --mission 01-quiet-hours --tier low --pad --size 1280x800
node tools/play/play.mjs do pad1 "pad menu; pad down; pad a; wait 0.2"
```
Only a mission begun without `--act` has "Last checkpoint" in its pause.
Try: write a wrong code and correct it; every menu and back out of it; choose another date; a slider; View in the pause and after it; get up by yourself (hold `pad y 4`), then see whether the word is shorter the next time.

**Keys only**
```sh
node tools/play/play.mjs start keys --menu --size 1280x800
node tools/play/play.mjs do keys "tab; tab; enter; wait 0.3"
node tools/play/play.mjs do keys "a; b; 2; wait 0.2"
node tools/play/play.mjs start keys3 --mission 03-dine-in --act home --query "down=0" --tier low --size 1280x800
node tools/play/play.mjs do keys3 "esc; tab; tab; esc; wait 0.4"
```
Try: Tab through every menu, and past its end; Esc on the checkpoint question; whether any key ever throws progress away without a question.

**Two windows**
```sh
node tests/net/pad-join.mjs reports/review/pad-join
node --experimental-strip-types --no-warnings tools/play/together.mjs --menu --out reports/review/together --do "space 1 | space 1" --do "tab 0.2 | esc 0.2" --do "wait 1"
```
The first is two games with a pad each, host and guest in separate pictures. The second is the same way in with keys.

**In play**, each with `--tier low --size 1280x800`, then `do <name> "wait 0.8"`: `--mission 03-dine-in --act lane` (who shouts?), `--mission 04-new-year --act "The tower"` (how often is it said?), `--mission 07-high-water --act drift` (what does E do?), `--mission 01-quiet-hours --act truck` (where is the cable?).

## Not tested

- A physical pad, and two machines.
- The packed app with the clipboard permission.
- "Starting…" on a real slow host. It is tested in the page only.

## Seen on the way, not mine

- `pad-join` prints once, in the opening film of 01: "Broken body: player aadin, hips 4.2 m from his place in ground" (animation).

Next step: the review above.
