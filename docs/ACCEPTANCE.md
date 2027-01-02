# Acceptance

When does something work, and who may say so. Matrix of all missions: [VERIFICATION.md](VERIFICATION.md).

**Where a requirement comes from:** **[O]** the owner said so. **[M]** measured or tried, see the link. **[P]** our own working number until somebody has compared it; whoever has better evidence replaces it here.

## The ten systems

Each is judged in play, in every mission where it occurs, alone and together.

**1 Physics.** *Player:* I can lean, push, fall and drive anywhere and the world holds. *Fails:* anything visibly inside anything else, hanging, jumping, vanishing or appearing in sight [O]; an open-looking gap that blocks, a solid thing that does not. *Test:* walk, jump and drive slantwise into 30 things in each act; push things into people; break floors under them; the contact counter; the drawn-clip meter. *Compare:* bodies and debris in GTA IV, The Last of Us II. *Evidence:* both counters and real-time recordings. Counter limits ([CONTACT](CONTACT.md)) sort cases, they do not excuse them.

**2 Movement.** *Player:* he goes where I push, now. *Fails:* no visible answer within 0.1 s [O]; full speed later than 0.3 s, standing later than 0.25 s [P]; feet that slide more than 3 cm in a stance [P]; catching on frames, kerbs, stairs, corners or friends; a vault that ends badly. *Test:* every door, stair and tight corner, slantwise; all changes between walking, sprinting, crouching, diving, climbing. *Compare:* The Last of Us, Uncharted, GTA V; Left 4 Dead for response. *Evidence:* keys and picture in one real-time recording, and time from key to change.

**3 Driving.** *Player:* I get in from where I stand, and it drives like a car. *Fails:* a jump into the seat, into a wall when getting out, tipping over on a flat road, sticking, reverse that does not free it, clipping another car, a speed no such car has. *Test:* each vehicle of each mission: every side in and out, full speed, hard brake, bend, kerb, wall, reverse, crash, leave it moving. *Compare:* GTA IV and V are the minimum [O]; Kingmakers through crowds. *Evidence:* numbers beside [CAR.md](../src/shared/CAR.md) and a continuous drive.

**4 Animation.** *Player:* I do not notice it. *Fails:* popping between moves, floating or sliding feet, hands beside what they hold, limbs, clothes or weapons through bodies, swollen joints, everybody moving alike. *Test:* all changes of move from all sides, up close, players and soldiers. *Compare:* The Last of Us. *Evidence:* real-time film and the drawn-clip meter; single pictures only for details.

**5 Camera.** *Player:* I always see what I need. *Fails:* inside a wall, body or hull; more than a fifth of the picture hidden by something near [P]; jumps; the player out of sight; a view after a film that does not show the way. *Test:* turn full circle in every room, back to every wall, in every vehicle, aim beside corners. *Compare:* The Last of Us in tight rooms, GTA while driving. *Evidence:* continuous film while turning and moving.

**6 Aiming.** *Player:* I hit what the cross is on. *Fails:* a shot that lands elsewhere, a barrel blocked without a sign, aim that swings away, slower in than 0.2 s [P], hits without an answer. *Test:* marks at 2, 8 and 30 m, both shoulders, crouched, over a sill, moving, from a mount, with stick and mouse. *Compare:* The Last of Us, Left 4 Dead, Kingmakers. *Evidence:* list of cross against hit, and film.

**7 Selection.** *Player:* I get the weapon I mean. *Fails:* a wrong, lost or silently swapped weapon, a choice that is not seen in the hands and on the screen, a change that hangs during a reload, run, aim or in a car. *Test:* change in the middle of everything. *Compare:* Left 4 Dead's slots, The Last of Us' quick choice. *Evidence:* log of key, choice and picture.

**8 Interactions.** *Player:* one key, and it does what it says at the thing I look at. *Fails:* no sign, a wrong sign, nothing happens, the wrong thing, something that looks usable and is dead without a word, a hold without progress. *Test:* from every direction, two things side by side, interrupted, two players at once. *Compare:* The Last of Us' prompts, Left 4 Dead's use key. *Evidence:* list of every usable thing per act, tried.

**9 Cutscenes.** *Player:* short, clean, and I am back at once. *Fails:* clipping, jumps, people in the way, control later than 0.5 s after the end or a skip [P], a body or camera that is not where the film left it, sound that does not fit. *Test:* watch, skip at several moments, move and press keys during it, all players. *Compare:* The Last of Us, Uncharted. *Evidence:* real-time film with sound, from before the start until five seconds after the end.

**10 Progression.** *Player:* I know what I want to do, or find out quickly. *Fails:* an act that can hang, a goal out of reach, an order of doing things that breaks it, no idea what to do after a minute [P]; more than 5.0 s from the last player's fall to a picture that obeys the keys [P, decided on 31 December, [why](archive/README.md)]; a save, load, restart or rejoin that loses or breaks something. *Test:* full games from first discovery to the next mission, badly played; death, save and load at bad moments. *Compare:* Left 4 Dead's flow, The Last of Us' checkpoints. *Evidence:* whole recorded games.

## Four jobs, never two of them by the same person for the same thing

- **Build.** Investigates, repairs, tests. Hands in: what was broken, what changed, what proves it, what is weak. May say "developer tested", never "verified".
- **Compare.** Fresh. Puts our real game beside real footage, documents and code of the named games, in the same situation. Says of each point whether it was seen, measured or inferred.
- **Play blind.** Fresh. Gets the game, its controls and a short brief of its own. No code, no documents, no routes, no known faults. Plays the rendered game with keys and pictures, from start to end, and writes down every hesitation and every fault.
- **Attack.** Fresh. Tries to break it with ordinary, unexpected behaviour, and combines what was tested apart.

Reviewers choose their own scenes, give steps to repeat, repair nothing and may refuse a build. If two disagree, a third repeats the case without knowing either answer.

## Reviewers are tested first

Blind reviewers first play the old shipped version, unmarked. What they report is compared with a sealed list of its known faults: found, met but not noticed, never met, wrong alarm. Detectors get scenes with faults built in and clean ones. A person or tool that lets a clear fault pass is not believed in that category until it demonstrably finds it, on cases it has not seen.

## Evidence

- Counts from the simulation say nothing about the picture. Paused pictures say nothing about motion, response, feel or sound: for those, continuous recordings in real time.
- Every repeating fault gets a permanent test where practical, shown to fail on the broken state and to pass on the repaired one. No widened limits, left-out cases, helped players or kind camera angles. If an old test is wrong, write down why, and somebody else checks the new one.
- Bots that know the way prove that a mission can be finished, nothing more.
- Several clients on this Mac are "local multiplayer". Separate machines are named only if there were separate machines.

## States

*Not tested · Failed · Developer tested · Verified* (independently) *· Needs revalidation · Not applicable* (with reason). Each entry names mission, act, system, build, who, and evidence. A later change to that system turns it into *needs revalidation* by itself (`node tools/verify.mjs`). A film of two minutes or a bot's run certifies no mission: each one needs independent full games, first-time discovery and the passages to the missions before and after. A known fault stays *failed* until somebody independent has seen it gone in the integrated build.

**Released or called finished** only when no fundamental fault is open and nothing required is untested. Alpha 1.1 goes out on the owner's order of [1 January, 22:28](owner/2027-01-01.md) with its known faults named in the notes; it is not called finished.
