# Menus, joining and signs: independent look 1

Attack and Compare, 1 January 2027, build `5590786c6` (only this page added). By "menus reviewer 1", who built none of it. Real pages in a hidden browser: `tools/play/play.mjs`, and a harness of mine that gives each page its own local server (as in `tests/net/pad-join.mjs`), real clock, real key events, a simulated pad. Words: **seen** = in a picture or as text read off the page, **measured** = a number from the page, **inferred** = from the code or from what I remember of other games; I had no footage of them beside me.

## Verdict
- **Menus with the pad: accepted,** except faults 3, 5 and 10.
- **Menus with keys: refused.** With the keyboard alone nobody gets into the first mission (fault 1).
- **Joining a friend: accepted** on one computer, except faults 6, 7 and 8.
- **Signs in play: refused** (faults 2, 4 and 9). Text fades into bright ground, one sign hangs on a wall, and the way stands on heads.

## Faults, worst first
Lines marked H ran in my harness, which is not committed. They are written so that a hand or `play.mjs` can repeat them.

1. **"Start" on the mission's card is dead for the keyboard.** Seen in 01 from a fresh save, app and browser page, and in 03. H: title, Play alone, Start mission, wait until Start is lit. Enter, Enter, Space, E: nothing, the tick stays at 8. Numpad Enter or the mouse starts it. In 03 eight Enters in 5.5 s did nothing. The opening film behind the card takes the three keys first (`stage/film/film.ts:152-157`, since `3ac47acf5`, older than this menu work). The pad is not touched by it. Esc during that film opens the pause, and Enter on Resume is dead there too. Any mission that opens with a film should have it (inferred). [Picture](review-menus-1/start-dead.jpg).
2. **Goal and captions cannot be read on bright ground.** They have a thin shadow and no backing. Measured at 1280x720, Low, text against the median of its box: 08 `wardrobe` "Join the backstage line" 1.5:1 ([picture](review-menus-1/bright-goal-08.jpg)), 10 `list` "Free three of five" 1.5:1 ([picture](review-menus-1/bright-goal.jpg)), caption "That awning was four hundred dollars" 2.0:1. For comparison 14 `forge` 4.5:1, 02 `strip` 9.3:1, 05 `hall` 10.8:1. W3C asks for 3:1 for large letters. Start each with `--act`, face the lit wall or floor, press Tab. The Last of Us Part II offers a dark backing and sizes for subtitles (from memory); here there is no such switch (seen).
3. **"Start mission" on another date throws the checkpoint away without a question.** H: 03 begun, Leave, title says "Continue, December 30, Tapo Bell". Play alone, Interstate 35, Start mission, Leave. The title now says "Continue, December 30, Interstate 35", and Tapo Bell can only be begun from its start. "New campaign" asks; this does not.
4. **07 `drift`: "Pull him in" hangs on a blank wall and changes places with "Get in".** Get off the boat to about 471.3, -40.8, 158.1 and turn round. The sign means a man on the ridge of the shed (`lakeside.ts:88`), 5 m higher; in my pictures nobody is to be seen there. While I turned on the spot the one key changed its meaning six times in 2.0 s, and five times in 1.9 s at 1920x1080. [Picture](review-menus-1/pull-him-in.jpg).
5. **The date under the cursor is not the date that starts.** H, 15 missions done, The Arena chosen: Down twice to The Theatre, then Down 11 times to "Start mission". It is still The Arena, and by then that line has scrolled out of sight, so nothing on the screen says what will start. One must press A on the date first. In the two rows below it, moving is choosing. Explore has the same list. [Picture](review-menus-1/date-not-chosen.jpg).
6. **The host ends the game for everybody without a question, and the notice runs away.** "Close game" and, in play, "Leave" act at once; the word "Leave" does not say that it closes the game. The guest reads "The host closed the game. Back", and after 2.4 s he is at the title without having pressed anything (`core/game.ts:87`). Who looks away never learns why. Left 4 Dead 2 asks before leaving (from memory).
7. **Who waits for whom is half told.** The host sees "Choosing", "Ready", "Waiting for friends…": good. The guest who is ready sees only "You · Ready" and "Cancel ready"; nothing says that the host has to start ([picture](review-menus-1/guest-ready.jpg)). If a guest leaves in play, his name simply goes from the host's screen, without a word.
8. **Wrong codes.** App: six seconds, then a clear line, and the letters can be corrected: good. The code of an ended game gets the same "Check the letters", which is wrong advice. Browser page with no server behind it: black for more than 3 s without a word, then "Could not reach the server", and Back leads to the title, so the whole code is written again. A 0, which no code contains, is searched for six seconds.
9. **The mark of the way stands on heads.** 12 `quiet` at -405.9, 3.2, 33.6: on his own head ([picture](review-menus-1/mark-on-head.jpg)); also 08 `wardrobe` and 10 `list`. There the metres cannot be read. 09 `lean` at 145.4, -7.4, 70.3: on the chest of a soldier 9 m away ([picture](review-menus-1/mark-on-face.jpg)). My walker turns straight to the next point, so a person will meet it less often. The small dots already keep off his back.
10. **Credits cannot be read with pad or keys.** 17,437 px of text in a window of 518 px. Down, right stick, Tab: it stays at 0. Nothing shows that there is more.
11. **Signs do not grow with the screen.** Measured: a caption is 21 px at 720 and at 1080 lines, 2.9 and 1.9 per cent of the height. From a sofa, with a pad, that is small (inferred).
12. Small: Esc does nothing in the waiting room. Two sentences of instructions stand there and in the host's pause the whole time. His own name is dim there as if it were taken. At 640x400 "Start game" has the focus below the edge. Pulling out the pad does not pause.

## What holds
- Pad from the first start into 01, title, dates, settings, controls and back: every B goes back one page, to the line one came from (seen). Sliders, View in the pause and after it: no sign asked for under the menu.
- The code by pad: letters, then the focus on Join after the fifth. Keys: wrong letter corrected and in within 0.6 s.
- Tab goes round and never falls out: title, dates, settings, join, controls, credits. Enter held for 0.6 s does not fall through to the next page.
- "Leave" alone in 03 keeps everything: left at 2700.5, -31.9, -379.2, continued at 2699.9, -31.9, -378.9. The checkpoint question and "New campaign" begin on the harmless line.
- W let go in the pause: he stands, and the truck rolls out. Esc four times, Menu and Esc together, A and B together: no stuck menu. Keys with the stick held: the label stays Y.
- Down: "Hold to get up", a tap says "Hold", 4.5 s of Y and he stands. Menu while down and just after death: the game goes on properly.
- A guest leaves, finds the game in the list, and is back beside the host. Host: "Continue · Home" afterwards.
- One act of each of the 16 missions watched for 35 to 50 s, asking with Tab about every 17 s. No caption came twice within a run, and none lay on another sign (the mark of the way was only counted in ten of them). An enemy's words carry his name ("Marshal:", "Quartermaster:", "Groom:", "Herald:", "Guard:").
- Very long name: cut to 16 letters, the room holds. 420x800 to 2560x1080: nothing runs out sideways.

## Point by point, after opening the builder's table and [the first reading](codex/review-way-1.md)
| Point | Now |
|---|---|
| 1 Tab and View in the pause, 0 m mark | gone with View (seen) and on his knees (seen); Tab inside the pause not pressed by me |
| 2 Blank box, no way to write by pad | gone |
| 3 "Go back" first | gone. The same loss is still to be had through "Start mission" (fault 3), which the table does not name |
| 4 Two dates look chosen | exchanged: one can tell them apart, but the chosen one is out of sight when he starts (fault 5) |
| 5 "Mouse", "Left, right" | gone |
| 6 Next date went dim | not seen |
| 7 Enemy's order like one to the player | gone |
| 04 said three times | gone: once by voice, goal and mark only on Tab |
| 07 "Get in" on his own deck | gone on deck ("Steer"); beside the boat there is fault 4 |
| "Get up" did not say how | gone. The shorter word afterwards: the page remembers that he knows it, but I did not catch the word itself |
| Key in the open for a thing outside the picture | gone: 01 `truck`, at the rim with an arrow |
| Reserve ammunition on bright ground | not judged: I had no picture of it there. Captions and goals were left as they were (fault 2) |
| First reading: shading on bright ground, caption size | as before |

## Not seen
- A menu opened while a friend helps him up, and what "Pull him in" does from the ground. Both were in the line when free space fell to 28 GB; below 30 GB `tools/guard` starts no pictures. About 2.7 GB of old sessions of everybody lie in the temporary folder of `tools/play`; I did not touch them.
- High and Medium in play, real footage of the other games, more than two players, a physical pad, two machines, the packed app, "Starting…", whether anything reads well at real speed on a television.
- `play.mjs --menu --pad` holds a press too long once a mission is paused: one Down often goes two lines. At real speed it goes one, twelve times out of twelve. That is the tool and not the game.
