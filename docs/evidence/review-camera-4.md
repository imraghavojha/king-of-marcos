# Camera: the candidate of Alpha 1.1

Camera reviewer 1, 2 January 2027, 00:15 to 01:25. Candidate `034e64ecb`, assets `built-6`, sessions `c…`, tier high. Attack.

**Verdict at 01:25: nothing I saw makes the game unplayable. One place is refused: 07 `bed` in the crowd, and it is far better than before. 13 at the bus shelter and 15 on foot, both refused in review 3, are accepted. Not seen yet: the drive in 03, the hedge of 11, the plant of 09, the films `page` of 08 and `below` of 04, the fights in 01 and 06, the bus of 13 from inside.** One thing that is not the camera: fault 22, a siege tower that appears in sight.

My measure for refusing is the one of [review 3](review-camera-3.md): he cannot be seen while somebody strikes him, or while he stands still, or for half a second and more. Picture n of a film is the first tick of the order plus 3n; 30 ticks are a second. Seen: on film. Measured: log, or asked of the simulation. Inferred: my conclusion. God mode was on in all films. CROWD and FIGHT are the orders of review 3. Its part 2 was filmed with an older asset pack than `built-3`; here everything is from `built-6`.

| Place | Verdict | What I saw |
|---|---|---|
| 07 `bed`, in the crowd | **refused**, far better | 64 men, 15 blows, `c07/0003`, `0004`. He was gone for over 9 s, now he is found at once most of the time. Gone: 108 to 125 (0.6 s, struck at 110 and 113), 354 to 390 (1.2 s), 554 to 584 (1.0 s, struck at 561). The makers say half a second at a time; it is longer. [Picture](camera-4/07-crowd.jpg) |
| 13 `queue`, bus shelter | **accepted** | Fault 20 is gone: the board holds him, he does not get behind it, and the lens stays on his side (`c13/0003`). Aiming with his back to it, 273 to 279, only cap and hands at the lower edge |
| 13 `queue`, the bus from outside | accepted | It says "Locked", so nobody drives it in this act. Pushed along its side, round its nose: always there (`c13/0004`). **From inside: not filmed** |
| 15 `field`, on foot beside an empty horse | **accepted as far as seen** | Thrown off at 1132 he stands beside an empty horse until he mounts it at about 1216: always there, the lens does not go into the horse, whoever stands before him turns to glass (`c15/0004`, `0005`). A full turn beside an empty horse, on foot: not filmed yet |
| 15 `field`, on foot, a rider comes | accepted, just | The captain rides through the lens, `c15/0005`: 1629 the whole picture is the head of his horse, 1632 to 1638 his back beside it, 1641 to 1653 nothing of him (0.5 s), 1656 there again. Nobody strikes him in it. The makers say 0.2 s. [Picture](camera-4/15-captain.jpg) |
| 15 `field`, in the saddle | accepted | Through the cavalry, two turns, aiming: good (`c15/0003`, `0004`). 1031 to 1055 his own horse throws up its head and covers him for 0.8 s, after two blows; the horse is whole in the picture |

**22. 13 `queue`: 24 s into the act a siege tower with men and torches stands around him from one picture to the next.** Not the camera, but what one sees. Seen: `c13/0004`, from -594.31, 13.46, -43.97 with the keys `wait 0.5; e; wait 3; w+shift 5; w+d 1.5; w+a 2; s 1.5` to -597.16, 13.38, -67.44. Tick 732 an empty yard, 735 he stands between its posts; it is there to the end at 865. Measured: in the simulation alone (`queue`, seed 1, nobody moves) the piece `roller` starts at tick 733 at -742, 10.8, -51, 145 m away, and has gone 2 m by 760. Inferred: the picture draws it at the end of its way. Whether it also happens to somebody who reaches `queue` by playing: not known yet. [Picture](camera-4/13-tower.jpg)
