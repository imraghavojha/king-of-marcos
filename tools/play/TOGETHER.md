# Two to four local players

From the repository root, with the same assets as play.mjs, run one batch per graphics turn. The session waits first for all its places in the same page queue as play.mjs.

```sh
node --experimental-strip-types --no-warnings tools/play/together.mjs --menu --out reports/together/title \
  --do "space 1 | space 1" --film "w 0.5 | d 0.5" --away 1 --do "wait 1" --back 1 --do "wait 1"
node --experimental-strip-types --no-warnings tools/play/together.mjs --players 4 --mission 02-toll-road \
  --ping 150 --loss 0.02 --out reports/together/road --do "space 1 | space 1 | space 1 | space 1" \
  --do "w 1 | rmb+lmb 0.4 | wait 1 | e"
```

- Each `--do` uses [the same keys](README.md) for up to 30 seconds. Separate players with `|`, host first. Missing or shorter tracks wait. `--film` records every frame for up to 12 seconds. The first order is an automatic 0.6 s wait. The batch closes its own muted headless Chrome, temporary profiles and loopback server.
- Each order writes a JPEG per page, with the order and player numbered from 001 and 0. Films have matching MP4 names. `views.jsonl` pairs them with frame number, wall time since the turn began, summed resident memory of the process tree, and each page’s snapshot and local prediction. Use a fresh output folder each time.
- Players in separate browser contexts have separate saves and keys. `--menu` starts Quiet Hours from Play, shows the host’s code and enters it under Join. Otherwise give `--mission` and optionally `--act`. `--away 1` closes the guest’s game and `--back 1` opens the link in that profile. `--next` waits up to 30 game seconds for the end screen, clicks through as host and waits for everybody to reload.
- `--bots <seconds>` lets the lab's person play every page at its real keys and mouse. It thinks with the state of the room, so it proves nothing about whether a stranger finds the way. Each page is compared with the room at the tick it shows: goal, props, health, weapon, stance and places. Corrections over 0.3 m, a page without a body for five seconds, somebody downed, fetched or restored are told in the log and in `bots.jsonl`, with a picture of both pages. A seat is no correction: there he is drawn with the vehicle.
- For a staged check only, `--place 1,x,y,z` puts player 1 there on the ground. `--down 1` or `--down all` applies damage. Follow with an order so the players see the result. Write down these interventions.
- Vite serves real pages. WebSockets connect to the production Room and hosted simulation in this process. The public gateway, worker scheduling and separate machines are outside this check. `--ping` is round-trip milliseconds, `--loss` a fraction. Binary packets wait half a trip each way, in order, with an extra trip plus 100 ms on loss as in tests/net/friends.ts. Change the line between orders with `--line 80,0.02`. Control messages and loading are local. `--seed` defaults to 1.
- The room and every page advance together at 30 Hz. A marker on each socket waits for delivery before drawing and before advancing the room. One player can still see an older tick through delay or interpolation. CSS, audio and loading use wall time. Films play back at game speed and cannot measure hardware latency or sustained frame rate.
