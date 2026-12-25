# Mission 4 "Gladiator" (04-new-year), handover of 24 December, 18:05

## 1. Who and what
Author of mission 4: "everything about mission 4 and the stadium is yours alone". Orders come from the lead, T3 thread (thread on the Mac). Reports simply end the turn. No commits by me: the cloud coordinator commits when I name a state as final.
Mine: content/missions/04-new-year/, src/client/stage/bowl/, stage/stand.ts, stage/missions/04-road.ts, tests/missions/gladiator*, road-04.test.ts.
Shared: life.ts, idle.ts, crowd.ts `odds()`, idle-04.test.ts (session "Soldiers who fight back", I may edit life.ts), 04.ts (Residents/Civilians), audio/detail.ts (my lines for road/*), 10-epiphany/cast.ts, sim/pastime.ts, SIGNALS.md. src/client/stage/siege/* is being changed by somebody else now: leave it.

## 2. Finished (uncommitted in the shared folder; list sent to the coordinator at 18:05 for tonight's build)
- **Big moment** (moment.ts, `BEAT`, `heed`, `clear`): lab `moments 04` says yes on seeds 1 to 4 with the new lab player. Lowest shares: mast 61 %, thousands 65 %, look back 64 % (refusals allowed; "runs back" may miss). Midnight, tips, tunnel about 100 %, but they count as "all around him", which proves little.
  What helped: the goal lies two steps ahead towards the thing itself; fighters within 24 m of the landing run away from midnight on; they stay down 6.6 s in the look back.
- **Bowl under nine minutes:** 402 to 502 s in six whole games (before 306 to 711 in six, 14 min in the old version). LONGEST [0,100,110,120,150], Champion ends at 80 s on foot and 160 s in the round.
- **Whole game**, lab's person: 12:43 to 15:27. Seconds per act: Below 48-79, bowl 402-502, tower 60, Out 22-36, road 201-259 (hunt off).
- Tests: gladiator 17/17, road-04 37/37, life-04 + idle-04 47/47, types clean.

## 3. Half done
**The road in three steps** (hunt.ts, road.ts, 04-road.ts) is built and switched OFF: `HUNT = false` in hunt.ts. On its own (walk-dbg.ts) it takes 169-223 s with 0-1 downs. In whole games: solo seeds 1 and 2 199 s and 189 s without a down, seed 3 328 s with 5, seed 4 421 s with 9; two players 244 s with 2, four players 164 s with 0.
- Very next step: set HUNT = true in the clone only, print the road of whole games 3 and 4 like walk-dbg.ts does (cues, enemies near, health, weapon, love, `spared`, who follows), and find what differs from the walk on its own.
- Turn HUNT on again when whole games stay below two downs. If it stays off, the old road is what plays.
- With the hunt on, the three riders who ask at a fire do not come (they came in the same minute as the dogs). The lead does not know that yet and should agree.
**Whole game 9 to 13 min:** solo is still 13:57 to 15:27. The hunt saves up to 60 s on the road.
**Film:** see 6. Watch midnight, tips and tunnel first, then flag, tower, stands, the wave, drapes, marshals. Then the full film for the second critic, who does not know the mission.

## 4. Orders of the lead that still hold
- "Then the film, then the road in three steps, and the bowl at nine minutes at most." "The film for the second critic comes before the road."
- Road: "two and a half minutes in three steps: torches and dogs far behind; everybody into the ditch while they ride past above; then somebody who cannot go on, and whoever carries cannot shoot, while the dogs turn round."
- Bowl: "nine minutes at the most, each part of the evening different to look at and to play."
- "Seven of seven in the lab's moments 04, every step above 60 %, the game between 9 and 13 minutes."
- "On midnight, tips and tunnel: 'it is all around him' proves little. In the film I will look at those three first." On thousands: "don't turn the camera further."
- "No tests on this Mac any more." Everything through tools/cloud/send.sh.
- Picture still to be confirmed in the film: flag as real cloth, siege-kit tower, full stands with torches and banners, the crowd stands when the mast goes and runs apart where the tower lands, "tips" close with the horizon tilting and men and loose things sliding past. The red grade belongs to "The look".
- Later: something within 4 to 10 m of the player all the time in the ring; a spark, a phone light, fire through cracks after the slam; hands chained in pairs; a tipping cart. Keep "nobody gets up for the first five seconds". Hiding players who go down 33 to 50 times: leave for the balance pass.

## 5. Learnt
- Measure the road with the lab's `person`, never only with the scripted player of road-04.test.ts: he waits for the prisoners, a person jogs ahead. Before they ran along, he was caught in five of five games.
- Starting the lab at act "The road" puts him in the locked cell without prisoners. walk-dbg.ts starts it properly.
- After a restart of the checkpoint `game.s` is a new object: read it again every tick.
- Private clone /tmp/glad-git WITHOUT links to refs, assets/built, node_modules. With links send.sh stops ("code 2"): git cannot check rules behind a link. Do not touch that check.
- Setting up again after a restart (/tmp is emptied):
  `R=<repo>; mkdir -p /tmp/glad-tools/out; cp $R/docs/handoff/mission-4/* /tmp/glad-tools/; cd /tmp; git clone -q --shared --no-checkout $R glad-git; cd glad-git; git remote set-url origin "$(git -C $R remote get-url origin)"`, copy user.name and user.email from $R, then `git -C $R fetch origin; bash /tmp/glad-tools/base.sh` (origin/build + my files + the lab player's patch; drop the patch once it is in build).
- `bash /tmp/glad-tools/round.sh tsc home roadA roadB glad life moments` (any of them), `seeds2.sh` (moment, 4 seeds), `watch.sh 1x1 2x1 1x2 2x4` (whole games, seed x players) then `python3 sum.py w1x1 ...`, `walk.sh 1x1 ...` (road only), `fetch.sh <names>` for late answers, `go.sh "trace:plays along:mast,thousands:9"`. Give foreground commands under ten minutes, or use nohup and a log.
- Two jobs with the same name overwrite each other's file in /tmp/glad-tools/out.
- The guard may freeze jobs when the battery or the disk is low: do nothing, do not work around it. GPU_FIRST is not for us.

## 6. Running or waiting
Film of the moment: `nohup zsh /tmp/glad-tools/film.sh`, since 18:00, from the frozen copy /tmp/gladiator-film (commit 09a262d8 + my files). Log /tmp/glad-tools/film.log ends with "FILM ENDED", errors in m22.log. Result: refs/shots/gladiator/moment22 (film and a picture per second). It tries three times. If /tmp was emptied again: set up as in 5, link node_modules, refs and assets/built into the COPY (not the clone), run gladiator-copy.sh from the clone with GLADIATOR_COPY=/tmp/gladiator-film, then film.sh.

## 7. Not proven
- Nobody has seen the changed tower, wave, flag, drapes or the fleeing fighters in a picture.
- That the rounds of the bowl really look and play differently: built, never judged by anybody.
- The moment has not been counted on 09a262d8 itself, only on e1cccb2a with the same moment.ts.
- Strangers without the marker: got lost in Out and on the road (no light or voice at the goal). Sitter stuck in the road, jumper "out of reach" in Below. Seen at 16:19, not looked at since.
- The critic's points of the first round: the tower/flag/stands/tips list in 4 is what is still open.
