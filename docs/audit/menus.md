# Menus and signs on the screen

1 January 2027, the seven points from [the first reading](../evidence/codex/review-way-1.md). Developer tested, not yet reviewed. Merged into the lead's branch at `45acda36b`.

## What was wrong, what it is now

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

## Proof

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
- In the same film the hint to skip stays on the screen under the pause, and says "Hold Space" to whoever has used the pad in the menus only (`stage/film/film.ts:278`).

Next step: the review above.
