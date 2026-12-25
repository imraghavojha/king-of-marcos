# The small things of props.ts

Branch `cloud/small-things`, from `cloud/evening-2` at 87bef5a3. All ten have a real model. **Nobody has seen one of them yet:** only the painted sheet and numbers were looked at. The pictures come first, see STATUS.md.

`tools/heavy.sh tools/models/things/make.sh` writes `assets/built/things/things.glb`. How it works and how to add a thing: [tools/models/things/README.md](../../tools/models/things/README.md). The game's side is `src/client/stage/real.ts`; `stage/index.ts` asks it first and takes the drawn thing when it has none.

**To leave one out:** take its name out of `REAL` in `real.ts`. The drawn one is back and nothing has to be built again.

## Where they stand

Counted with `tools/models/things/where.ts`, 25 December. Nobody played: every act was started directly and its stage read as it begins and after each signal of the mission.
"Near" is 4 m from the straight way start, goal, next start, and from everything used by hand. So it is an estimate: it knows no walls and no detours, and 0 means not seen this way, not never.

| thing | missions near | acts | copies | mission (two of its places) |
|---|---|---|---|---|
| flame | 15 | 97 | 152 | 1 (doorWick, kitWick), 3 (tinLampwick, way#wick), 4 (walterFlame, oddsFlame), 5 (boothLampwick, lobby#wick), 6 (candleFlame-#, candleFlame#), 7 (pileLampwick, fordLampwick), 8 (torch#wick, mirrorLampwick), 9 (radioLampwick, wick#), 10 (benchwick, wax#), 11 (wick#, hoodwick), 12 (guide#wick, deskdeskwick), 13 (floor#wick), 14 (match, tableLampwick), 15 (romeFlame), 16 (shirts/lampwick, laces/lampwick) |
| **lamp** | 14 | 94 | 118 | 1 (doorLamp, kitLamp), 3 (tinLamp, way#), 4 (usher), 5 (boothLamp, lobby#), 6 (candle-#, candle#), 7 (pileLamp, fordLamp), 8 (torch#, mirrorLamp), 9 (radioLamp, guardLamp), 10 (bench, rugLamp), 11 (hood), 12 (guide#, deskdesk), 13 (floor#, alarm), 14 (wait/lamp, tableLamp), 16 (shirts/lamp, laces/lamp) |
| **post** | 8 | 28 | 44 | 1 (noticePost), 3 (wayPost#, linePost-#), 5 (boothPost), 6 (hornPost, leashPost), 8 (stake#), 9 (candle#, room#), 14 (flag/ruleFoot), 16 (shirts/post#) |
| **rope** | 7 | 48 | 39 | 3 (cord#, haul#), 5 (lineDown), 6 (whip#, bannerRope#), 8 (sawnRope, bridgeRope-#), 9 (sling, loose), 10 (stayRope), 12 (rope#, bellRope); farther: 16 |
| **crate** | 7 | 34 | 46 | 3 (letterBoard, stoveBox#), 4 (seat#, desk), 6 (saintSeat, phoneBox), 9 (floor#, cover#), 12 (stool#), 14 (flag/crate, wedge/table), 16 (shirts/lampFoot); farther: 1, 10 |
| **ledger** | 7 | 21 | 18 | 3 (ledger, countBook), 5 (coatBook, lineBook), 6 (list), 10 (dues), 12 (pagedesk, pagekettle), 14 (wait/book, wedge/book), 16 (receipts/book, book); farther: 2, 9 |
| **paper** | 6 | 52 | 31 | 3 (ticket#), 6 (coatNote), 8 (flake#, script), 10 (list, flake#), 12 (sheet#), 14 (flag/rule); farther: 13 |
| **bucket** | 6 | 25 | 10 | 1 (kitBucket), 4 (bucket), 6 (waxBucket), 7 (riceBucket), 8 (paintPot), 9 (room#, floor#) |
| **parcel** | 5 | 22 | 19 | 1 (gift#), 3 (parcel), 6 (coatParcel), 9 (floor#, room#), 16 (relief/satchel); farther: 14 |
| **quill** | 5 | 15 | 7 | 3 (letterQuill, quill), 6 (quill), 12 (quill#), 14 (wedge/pen), 16 (receipts/quill); farther: 9 |
| led | 4 | 17 | 25 | 1 (beacon, iceLed), 9 (radioLed, sweeperLed), 12 (micLed, exitSign), 13 (eye#, buttonLed) |
| ladder | 4 | 15 | 5 | 6 (roofLadder), 7 (ladder#), 9 (ladder#), 16 (ladder#); farther: 2, 4, 10 |
| band | 3 | 31 | 8 | 3 (strap), 8 (rig/swing-rag, rig/deck-rag), 9 (rag) |
| door | 3 | 6 | 6 | 1 (leaf), 5 (hillDoorLeaf), 9 (room#, floor#) |
| pin | 2 | 26 | 8 | 8 (fly/#, tie#), 10 (stayPin, smallPin) |
| breaker | 2 | 21 | 2 | 8 (base), 15 (alarmBox) |
| cart | 2 | 10 | 3 | 3 (cart, baggage), 4 (#/cart); farther: 6 |
| cover | 2 | 3 | 11 | 12 (returned#, volume), 16 (english/book) |
| lever | 1 | 12 | 1 | 8 (lever) |
| bell | 1 | 6 | 2 | 14 (wait/bell, alarm) |
| chain | 1 | 6 | 9 | 14 (chainEnd, hoistChain#); farther: 5, 6, 13 |
| bronze | 1 | 3 | 2 | 12 (bronze, bell) |
| **rockets** | 1 | 2 | 1 | 16 (rack); farther: 9 |
| control | 1 | 1 | 1 | 1 (buzzer); farther: 10 |
| rail | 1 | 1 | 1 | 2 (barAcross); farther: 9 |
| meal | 1 | 1 | 2 | 9 (room#); farther: 6 |
| latch | 0 | 0 | 0 | none |
| plunger | 0 | 0 | 0 | none |
| ledRed | 0 | 0 | 0 | none; farther: 1 |
| ledBlue | 0 | 0 | 0 | none |
| ledWhite | 0 | 0 | 0 | none; farther: 1 |
| fuse | 0 | 0 | 0 | none |
| wheel | 0 | 0 | 0 | none |

**Bold: the ten that are replaced.** `flame` and the leds are light and not things. `cover` is the same book as `ledger` and gets the same model, or a shelf would show two kinds.

## Who uses the ten, and what they need of the model

Origin, size and outline are those of the drawn ones, within 4.5 cm (tested). No mission was changed.

| thing | used by | has to stay |
|---|---|---|
| rockets | 16 rack (lit, burns, flash 1.1 m above its foot), 9 floors, 4 gift that is thrown and turns, pickup of fireworks (`common.ts`), blast `rockets` in 4 | turns about its foot; open at the top |
| lamp | `f.lamp()` everywhere; 5 swings, 6 candles, 7 watch lamp in a hand, 12 fire, 15 carried | a flame stands free at 0.18 m |
| post | stakes in 8, signs in 1, 14, 16, candles in 9 (size 0.12) up to size 1.84 | top at 1.352 m |
| rope | hangs in 5, 8, 9, 10; pulled tight between two points in 3, 6, 12, 16 (pieces of 1.95 m, one after the other) | runs from the origin to 1.96 m, the same thickness all the way |
| crate | seat, table, stack in 3, 4, 6, 9, 10, 12, 14, 16; tips over in 3 | flat top at 0.48 m |
| ledger, cover | lie open or shut in 3, 5, 6, 10, 12, 14, 16; thrown and falling in 12; stand on carts | `ledger` open, lies on y 0; `cover` shut |
| paper | tickets in 3, letters in 6, lists in 8 and 10, sheets in the air in 12, boards in 14, flakes of snow and paint in 8 and 10 (size 0.09 to 0.16) | thin, both sides, middle at the origin |
| bucket | stands in 1, 3, 7, 9, 11, 14, 15; tipped over in 4, 6, 8 | open, with an inside |
| parcel | gifts in 1, grows as it is wrapped in 3, lies in 6, 9, 14, 16 | scales evenly |
| quill | 3, 6, 9, 12, 14, 16; writes by rocking about its point | the point is the origin |

`gestures.ts` and `heave-look.ts` draw their own parcel, lamp and paper. They are as they were.
