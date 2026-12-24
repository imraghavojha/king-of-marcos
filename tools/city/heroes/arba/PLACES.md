# Arba, places for mission authors

World metres, `[x, y, z]`. Heights are floors unless the note says otherwise. Made by `places.py` from the models, so run it again after a change.

Building 2 stands at `[3522.29, -31.86, -273.05]`, yaw `-2.343226412426047`. Its ground floor is -31.86, **0.22 m higher than the provisional shell**, because the surveyed ground rises that far inside the outline. Storeys are 3.25 m apart: -31.86, -28.61, -25.36, -22.11.

Every place below was reached from the player start with the game's collision at radius 0.33. `route.ts` walks the mission route, a second way down and the climb to the top floor with the real player movement along the soldiers' path field.

## Mission 1, ready to paste

| Area | Centre | Radius | What is there |
|---|---|---:|---|
| `start` | `[3524.11, -25.36, -293.69]` |  | kitchen end of the living room; `look` = yaw + PI faces the balcony wall |
| `wall` | `[3518.34, -24.11, -299.16]` | 2 | 0.45 m inside the wall on purpose. A blast centred in the wall itself is shielded by it. Radius 3.7 opens the whole 4.9 m bay |
| `hall` | `[3520.23, -25.36, -284.83]` | 2.2 | corridor between the two front doors |
| `neighbour` | `[3515.60, -24.56, -281.66]` | 2.1 | the doorway has no leaf, so the stage's own door fits it: 1.14 m wide, 2.15 m high |
| `stair` | `[3510.67, -25.36, -275.02]` | 1.3 | top of the north stair hall |
| `landing` | `[3508.31, -28.61, -275.68]` | 2.5 | second floor, inside the stair hall |
| `impact` | `[3501.82, -23.86, -281.28]` | 3 | third-floor opening of the gallery |
| `rail` | `[3501.75, -27.61, -281.35]` | 2 | rail of the second-floor gallery, floor at 3.25 above the ground floor |
| `out` | `[3500.76, -31.96, -286.21]` | 2.5 | outside the ground-floor passage |
| `ladder` | `[3501.14, -32.12, -281.94]` | 1.5 | height 4.2, tested: a player holding forward steps over the rail |
| `farLadder` | `[3516.80, -32.22, -300.66]` | 1.5 | height 7.6, tested the same way |
| `sedan` | `[3475.00, -31.90, -295.00]` | 5 | unchanged, open parking |
| `bonnet` | `[3476.00, -31.40, -295.00]` | 2 | unchanged |
| `gap` | `[3493.00, -32.00, -307.00]` | 6 | unchanged, between the two carports |
| `carport` | `[3484.40, -32.56, -319.30]` | 4 | a real carport on the aerial |
| `breezeway` | `[3499.85, -32.48, -303.30]` | 4 | the covered walk: a 17 m carport along building 2 |
| `fence` | `[3528.67, -31.88, -323.19]` | 5 | gate in the court fence |
| `paving` | `[3528.90, -32.04, -321.20]` | 6 | mouth of the path between sport court and sand |
| `hose` | `[3529.60, -31.24, -322.40]` | 5 | a real post with a coiled hose; the latch prop goes here |
| `grill` | `[3540.00, -32.04, -333.60]` | 4 | end of the path. The built grill counter is the next row |
| `grill terrace` | `[3555.36, -31.86, -329.13]` | 4 | under the grey sail, use it if the script can reach further in |
| `court` | `[3549.46, -31.86, -333.21]` | 14 | pool deck; radius 14 takes in the grill terrace and both south gates |
| `turn` | `[3557.09, -32.11, -337.38]` | 6 | gate by building 3 |
| `east` | `[3550.20, -32.03, -348.55]` | 6 | gate by building 4 |
| `west` | `[3542.39, -31.81, -329.96]` | 6 | gate from the parking side |
| `flagstones` | `[3528.11, -31.86, -343.75]` | 6 | deck by the clubhouse |
| `clinic` | `[3514.53, -31.90, -359.66]` | 3.5 | inside the lounge, behind the double glass doors |
| `road` | `[3487.00, -32.00, -326.00]` | 7 | unchanged |
| `rear` | `[3490.00, -32.00, -309.00]` | 5 | unchanged |

Ladders: `{ id: 'rail', foot: [3501.14, -32.12, -281.94], height: 4.2 }`, `{ id: 'kitchen', foot: [3516.80, -32.22, -300.66], height: 7.6 }`.

## Ways through building 2

- Each floor has two long corridors joined by two cross corridors, a stair hall at the north-west side and one at the south-east side. Each stair hall has a passage straight out to an open gallery with a rail.
- The two flats on the third floor share a drywall wall. Each panel has 151 hit points: two knife blows (100 each) or an explosion open bedroom 2 into the neighbour's living room.
- Balconies hang at floors 2 to 4 of every gabled bay. The roommates' sliding door stands open on the left half.
- Closed flat doors are breakable `door` panels. The flats left open are listed in `b.open` in each `model.py`.

## Building 2

### Building

| Place | Position | Note |
|---|---|---|
| Garden door west | `[3528.95, -31.86, -279.89]` |  |
| Garden door east | `[3515.63, -31.86, -266.21]` |  |

### Stairs

| Place | Position | Note |
|---|---|---|
| north stair, floor 1 landing | `[3508.31, -31.86, -275.68]` |  |
| north gallery, floor 1 | `[3502.82, -31.86, -281.03]` |  |
| north passage, floor 1 | `[3507.81, -31.86, -280.81]` |  |
| north stair, turn above floor 1 | `[3504.46, -30.23, -279.43]` |  |
| north stair, floor 2 landing | `[3508.31, -28.61, -275.68]` |  |
| north gallery, floor 2 | `[3502.82, -28.61, -281.03]` |  |
| north passage, floor 2 | `[3507.81, -28.61, -280.81]` |  |
| north stair, turn above floor 2 | `[3504.46, -26.98, -279.43]` |  |
| north stair, floor 3 landing | `[3508.31, -25.36, -275.68]` |  |
| north gallery, floor 3 | `[3502.82, -25.36, -281.03]` |  |
| north passage, floor 3 | `[3507.81, -25.36, -280.81]` |  |
| north stair, turn above floor 3 | `[3504.46, -23.73, -279.43]` |  |
| north stair, floor 4 landing | `[3508.31, -22.11, -275.68]` |  |
| north gallery, floor 4 | `[3502.82, -22.11, -281.03]` |  |
| north passage, floor 4 | `[3507.81, -22.11, -280.81]` |  |
| south stair, floor 1 landing | `[3536.35, -31.86, -270.04]` |  |
| south gallery, floor 1 | `[3541.74, -31.86, -264.79]` |  |
| south passage, floor 1 | `[3536.81, -31.86, -265.07]` |  |
| south stair, turn above floor 1 | `[3540.20, -30.23, -266.29]` |  |
| south stair, floor 2 landing | `[3536.35, -28.61, -270.04]` |  |
| south gallery, floor 2 | `[3541.74, -28.61, -264.79]` |  |
| south passage, floor 2 | `[3536.81, -28.61, -265.07]` |  |
| south stair, turn above floor 2 | `[3540.20, -26.98, -266.29]` |  |
| south stair, floor 3 landing | `[3536.35, -25.36, -270.04]` |  |
| south gallery, floor 3 | `[3541.74, -25.36, -264.79]` |  |
| south passage, floor 3 | `[3536.81, -25.36, -265.07]` |  |
| south stair, turn above floor 3 | `[3540.20, -23.73, -266.29]` |  |
| south stair, floor 4 landing | `[3536.35, -22.11, -270.04]` |  |
| south gallery, floor 4 | `[3541.74, -22.11, -264.79]` |  |
| south passage, floor 4 | `[3536.81, -22.11, -265.07]` |  |

### Outside

| Place | Position | Note |
|---|---|---|
| Ground exit 1 | `[3533.39, -32.08, -298.20]` |  |
| Ground exit 2 | `[3546.99, -32.10, -284.64]` |  |
| Ground exit 3 | `[3497.63, -32.04, -261.50]` |  |
| Ground exit 4 | `[3511.27, -32.02, -247.98]` |  |
| Ground exit 5 | `[3503.10, -32.17, -285.33]` |  |
| Ground exit 6 | `[3541.42, -32.11, -260.65]` |  |
| Garden inside the ring | `[3522.29, -31.97, -273.05]` |  |
| North passage mouth, ground | `[3502.89, -32.17, -285.53]` |  |
| South passage mouth, ground | `[3541.62, -32.11, -260.50]` |  |
| Ladder foot, first gallery | `[3501.14, -32.12, -281.94]` | gallery floor 3.5 m above, use height 4.2: a taller one puts the climber's head against the header |
| Ladder foot, home balcony | `[3516.80, -32.22, -300.66]` | balcony 6.5 m above, use height 7.6 |
| Carport 1 of building 2, middle | `[3499.85, -32.48, -303.30]` | open roof on steel posts |
| Carport 2 of building 2, middle | `[3536.55, -32.55, -236.70]` | open roof on steel posts |
| Carport 3 of building 2, middle | `[3552.10, -32.56, -251.90]` | open roof on steel posts |

### Flats

| Place | Position | Note |
|---|---|---|
| flat north 1, floor 1 | `[3527.95, -31.86, -297.20]` |  |
| flat north 2, floor 1 | `[3521.50, -31.86, -290.58]` |  |
| flat north 5, floor 1 | `[3503.23, -31.86, -271.83]` |  |
| flat north 6, floor 1 | `[3498.33, -31.86, -266.80]` |  |
| flat south 1, floor 1 | `[3546.34, -31.86, -278.93]` |  |
| flat south 2, floor 1 | `[3541.33, -31.86, -273.79]` |  |
| flat south 4, floor 1 | `[3531.29, -31.86, -263.49]` |  |
| flat south 5, floor 1 | `[3523.77, -31.86, -255.76]` |  |
| flat south 6, floor 1 | `[3516.90, -31.86, -248.71]` |  |
| flat west 1, floor 1 | `[3529.85, -31.86, -286.90]` |  |
| flat west 2, floor 1 | `[3535.94, -31.86, -280.97]` |  |
| flat east 1, floor 1 | `[3508.64, -31.86, -265.13]` |  |
| flat east 2, floor 1 | `[3514.73, -31.86, -259.20]` |  |
| flat north 1, floor 2 | `[3527.95, -28.61, -297.20]` |  |
| flat north 2, floor 2 | `[3521.50, -28.61, -290.58]` |  |
| flat north 3, floor 2 | `[3513.89, -28.61, -282.77]` |  |
| flat north 5, floor 2 | `[3503.23, -28.61, -271.83]` |  |
| flat north 6, floor 2 | `[3498.33, -28.61, -266.80]` |  |
| flat south 1, floor 2 | `[3546.34, -28.61, -278.93]` |  |
| flat south 2, floor 2 | `[3541.33, -28.61, -273.79]` |  |
| flat south 4, floor 2 | `[3531.29, -28.61, -263.49]` |  |
| flat south 5, floor 2 | `[3523.77, -28.61, -255.76]` |  |
| flat south 6, floor 2 | `[3516.90, -28.61, -248.71]` |  |
| flat west 1, floor 2 | `[3529.85, -28.61, -286.90]` |  |
| flat west 2, floor 2 | `[3535.94, -28.61, -280.97]` |  |
| flat east 1, floor 2 | `[3508.64, -28.61, -265.13]` |  |
| flat east 2, floor 2 | `[3514.73, -28.61, -259.20]` |  |
| flat north 1, floor 3 | `[3527.95, -25.36, -297.20]` |  |
| flat north 5, floor 3 | `[3503.23, -25.36, -271.83]` |  |
| flat north 6, floor 3 | `[3498.33, -25.36, -266.80]` |  |
| flat south 1, floor 3 | `[3546.34, -25.36, -278.93]` |  |
| flat south 2, floor 3 | `[3541.33, -25.36, -273.79]` |  |
| flat south 4, floor 3 | `[3531.29, -25.36, -263.49]` |  |
| flat south 5, floor 3 | `[3523.77, -25.36, -255.76]` |  |
| flat south 6, floor 3 | `[3516.90, -25.36, -248.71]` |  |
| flat west 1, floor 3 | `[3529.85, -25.36, -286.90]` |  |
| flat west 2, floor 3 | `[3535.94, -25.36, -280.97]` |  |
| flat east 1, floor 3 | `[3508.64, -25.36, -265.13]` |  |
| flat east 2, floor 3 | `[3514.73, -25.36, -259.20]` |  |
| flat north 1, floor 4 | `[3527.95, -22.11, -297.20]` |  |
| flat north 2, floor 4 | `[3521.50, -22.11, -290.58]` |  |
| flat north 3, floor 4 | `[3513.89, -22.11, -282.77]` |  |
| flat north 5, floor 4 | `[3503.23, -22.11, -271.83]` |  |
| flat north 6, floor 4 | `[3498.33, -22.11, -266.80]` |  |
| flat south 1, floor 4 | `[3546.34, -22.11, -278.93]` |  |
| flat south 2, floor 4 | `[3541.33, -22.11, -273.79]` |  |
| flat south 4, floor 4 | `[3531.29, -22.11, -263.49]` |  |
| flat south 5, floor 4 | `[3523.77, -22.11, -255.76]` |  |
| flat south 6, floor 4 | `[3516.90, -22.11, -248.71]` |  |
| flat west 1, floor 4 | `[3529.85, -22.11, -286.90]` |  |
| flat west 2, floor 4 | `[3535.94, -22.11, -280.97]` |  |
| flat east 1, floor 4 | `[3508.64, -22.11, -265.13]` |  |
| flat east 2, floor 4 | `[3514.73, -22.11, -259.20]` |  |

### Home

| Place | Position | Note |
|---|---|---|
| Bedroom 1 | `[3517.04, -25.36, -294.67]` |  |
| Bedroom 2 | `[3513.88, -25.36, -291.25]` |  |
| Bedroom 3 | `[3521.48, -25.36, -290.35]` |  |
| Bedroom 4 | `[3518.23, -25.36, -287.01]` |  |
| Bath 1 door | `[3515.41, -25.36, -294.20]` |  |
| Bath 2 door | `[3515.92, -25.36, -291.72]` |  |
| Bath 3 door | `[3519.49, -25.36, -290.23]` |  |
| Bath 4 door | `[3520.26, -25.36, -287.50]` |  |
| Front door | `[3526.49, -25.36, -292.83]` | 1.14 m wide, no closed leaf in the opening |
| Player start | `[3524.11, -25.36, -293.69]` | faces the balcony wall |
| Living room | `[3519.98, -25.36, -295.47]` |  |
| Wall: blast here | `[3518.34, -24.11, -299.16]` | 0.4 m inside the wall, radius 3.7 |
| Stone comes to rest | `[3520.29, -25.36, -296.22]` | beside the end of the couch |
| Kitchen | `[3523.73, -25.36, -292.59]` |  |
| Hall | `[3517.42, -25.36, -291.05]` |  |
| Balcony | `[3517.41, -25.36, -300.07]` |  |

### Mission

| Place | Position | Note |
|---|---|---|
| Closet with the rifle case | `[3517.85, -25.36, -288.20]` | bedroom 4; the case stands at the left end, at the back |
| Television: middle of the picture | `[3518.95, -24.54, -295.49]` | 1.21 x 0.68 m, faces the sofa; the balcony door is 100 degrees to its left |
| Bedside crate, top | `[3518.00, -24.86, -293.57]` | clear patch 0.15 x 0.2 m towards the bed |
| Neighbour's balcony, middle | `[3509.61, -25.36, -291.13]` | she stands here; free floor 0.7 m around, 12 m from the home balcony |
| Arrow door: middle of the steel leaf, 1.4 m up | `[3504.39, -30.46, -280.98]` | shut, faces the car park; the wall behind it stays |
| Laundry: before the running dryer | `[3512.88, -31.86, -283.48]` | kneeling place, 1.5 m clear, facing the dryer |
| Hedge: where the horse eats | `[3502.44, -32.19, -317.25]` | the eaten end; 4 m are free on this side, towards building 1's far corner. The horse stands 1.6 m further and faces the hedge |

### Neighbour

| Place | Position | Note |
|---|---|---|
| Neighbour's door | `[3515.60, -25.36, -281.66]` | opening without a leaf, for the stage's own door |
| Neighbour's living room | `[3512.71, -25.36, -286.43]` |  |
| Wall between the flats | `[3513.31, -24.16, -289.62]` | drywall: a shot, a kick or a blast opens bedroom 2 |
| Bedroom | `[3508.70, -25.36, -284.90]` |  |

### Corridor

| Place | Position | Note |
|---|---|---|
| north corridor west end, floor 1 | `[3531.39, -31.86, -296.29]` |  |
| north corridor, floor 1 | `[3520.23, -31.86, -284.83]` |  |
| north corridor at the stairs, floor 1 | `[3510.67, -31.86, -275.02]` |  |
| north corridor east end, floor 1 | `[3499.57, -31.86, -263.63]` |  |
| south corridor, floor 1 | `[3529.24, -31.86, -266.28]` |  |
| west cross corridor, floor 1 | `[3531.62, -31.86, -279.04]` |  |
| east cross corridor, floor 1 | `[3516.54, -31.86, -263.57]` |  |
| north corridor west end, floor 2 | `[3531.39, -28.61, -296.29]` |  |
| north corridor, floor 2 | `[3520.23, -28.61, -284.83]` |  |
| north corridor at the stairs, floor 2 | `[3510.67, -28.61, -275.02]` |  |
| north corridor east end, floor 2 | `[3499.57, -28.61, -263.63]` |  |
| south corridor, floor 2 | `[3529.24, -28.61, -266.28]` |  |
| west cross corridor, floor 2 | `[3531.62, -28.61, -279.04]` |  |
| east cross corridor, floor 2 | `[3516.54, -28.61, -263.57]` |  |
| north corridor west end, floor 3 | `[3531.39, -25.36, -296.29]` |  |
| north corridor, floor 3 | `[3520.23, -25.36, -284.83]` |  |
| north corridor at the stairs, floor 3 | `[3510.67, -25.36, -275.02]` |  |
| north corridor east end, floor 3 | `[3499.57, -25.36, -263.63]` |  |
| south corridor, floor 3 | `[3529.24, -25.36, -266.28]` |  |
| west cross corridor, floor 3 | `[3531.62, -25.36, -279.04]` |  |
| east cross corridor, floor 3 | `[3516.54, -25.36, -263.57]` |  |
| north corridor west end, floor 4 | `[3531.39, -22.11, -296.29]` |  |
| north corridor, floor 4 | `[3520.23, -22.11, -284.83]` |  |
| north corridor at the stairs, floor 4 | `[3510.67, -22.11, -275.02]` |  |
| north corridor east end, floor 4 | `[3499.57, -22.11, -263.63]` |  |
| south corridor, floor 4 | `[3529.24, -22.11, -266.28]` |  |
| west cross corridor, floor 4 | `[3531.62, -22.11, -279.04]` |  |
| east cross corridor, floor 4 | `[3516.54, -22.11, -263.57]` |  |

## Clubhouse and courtyard

### Clubhouse

| Place | Position | Note |
|---|---|---|
| West door | `[3506.63, -31.90, -342.20]` | 1.6 m wide |
| Front doors | `[3506.45, -31.90, -368.52]` | 2.0 m wide |
| Mail room door | `[3519.58, -31.90, -379.67]` | 1.5 m wide |
| Computer room door | `[3524.15, -31.90, -371.08]` | 1.6 m wide |
| Computer room door | `[3526.25, -31.90, -368.99]` | 1.6 m wide |
| Pool doors | `[3516.80, -31.90, -359.03]` | 2.0 m wide |
| Games room door to the pool | `[3520.29, -31.90, -348.26]` | 1.6 m wide |
| Lounge | `[3514.80, -31.90, -363.34]` |  |
| Games room | `[3512.82, -31.90, -345.72]` |  |
| Gym | `[3500.76, -31.90, -356.27]` |  |
| Bar and hall | `[3508.20, -31.90, -351.00]` |  |
| Computer room | `[3523.70, -31.90, -365.50]` |  |
| Mail room | `[3517.28, -31.90, -377.21]` |  |
| Office | `[3513.91, -31.90, -372.38]` |  |
| Behind the pool doors | `[3514.53, -31.90, -359.66]` |  |

### Courtyard

| Place | Position | Note |
|---|---|---|
| Pool, water level | `[3541.43, -32.00, -344.29]` | 1.2 m deep, walkable bottom |
| Pool beach, walk in here | `[3530.13, -32.00, -354.58]` |  |
| Spa | `[3530.71, -31.90, -361.43]` |  |
| Sport court | `[3527.11, -31.88, -331.94]` |  |
| Sport court gate, parking side | `[3528.67, -31.88, -323.19]` |  |
| Sport court gate, pool side | `[3532.06, -31.88, -336.56]` |  |
| Volleyball | `[3543.83, -31.71, -324.52]` |  |
| Volleyball gate, parking side | `[3533.46, -31.71, -314.25]` |  |
| sail1, blue | `[3543.21, -28.50, -334.55]` |  |
| sail2, blue | `[3554.71, -28.50, -337.98]` |  |
| sail3, grey | `[3553.34, -28.50, -331.73]` |  |
| Grill counter 1.1 | `[3558.75, -31.86, -330.20]` |  |
| Grill counter 1.2 | `[3557.63, -31.86, -327.94]` |  |
| Grill counter 2.1 | `[3556.12, -31.86, -326.61]` |  |
| Grill counter 2.2 | `[3554.22, -31.86, -326.19]` |  |
| Grill terrace, under the grey sail | `[3555.36, -31.86, -329.13]` |  |
| Fire pit | `[3526.98, -31.86, -347.16]` |  |
| Pool gate, parking side | `[3542.39, -31.81, -329.96]` | opening 1.9 m, leaves stand open |
| Pool gate, building 4 side | `[3550.20, -32.03, -348.55]` | opening 1.9 m, leaves stand open |
| Pool gate, building 3 side | `[3557.09, -32.11, -337.38]` | opening 1.9 m, leaves stand open |
| Pool gate, street side | `[3532.76, -31.99, -366.31]` | opening 1.9 m, leaves stand open |
| Hose post and latch | `[3529.60, -31.24, -322.40]` |  |
| Path between the courts, parking end | `[3528.90, -32.04, -321.20]` |  |
| Path between the courts, pool end | `[3540.00, -32.04, -333.60]` |  |
| Deck, middle of the west side | `[3528.11, -31.86, -343.75]` |  |
| Deck, building 4 side | `[3548.06, -31.86, -348.80]` |  |
| Deck, south end | `[3549.46, -31.86, -333.21]` |  |

### Outside

| Place | Position | Note |
|---|---|---|
| Clubhouse porch, street side | `[3504.30, -32.04, -368.95]` |  |
| Monument sign | `[3507.08, -32.10, -381.12]` |  |

## Building 1

### Building

| Place | Position | Note |
|---|---|---|
| Garden door west | `[3445.37, -31.43, -334.71]` |  |
| Garden door east | `[3459.24, -31.43, -347.84]` |  |

### Stairs

| Place | Position | Note |
|---|---|---|
| north stair, floor 1 landing | `[3466.24, -31.43, -338.00]` |  |
| north gallery, floor 1 | `[3471.24, -31.43, -332.71]` |  |
| north passage, floor 1 | `[3466.27, -31.43, -333.13]` |  |
| north stair, turn above floor 1 | `[3469.93, -29.80, -334.10]` |  |
| north stair, floor 2 landing | `[3466.24, -28.18, -338.00]` |  |
| north gallery, floor 2 | `[3471.24, -28.18, -332.71]` |  |
| north passage, floor 2 | `[3466.27, -28.18, -333.13]` |  |
| north stair, turn above floor 2 | `[3469.93, -26.55, -334.10]` |  |
| north stair, floor 3 landing | `[3466.24, -24.93, -338.00]` |  |
| north gallery, floor 3 | `[3471.24, -24.93, -332.71]` |  |
| north passage, floor 3 | `[3466.27, -24.93, -333.13]` |  |
| south stair, floor 1 landing | `[3438.33, -31.43, -344.59]` |  |
| south gallery, floor 1 | `[3433.35, -31.43, -349.86]` |  |
| south passage, floor 1 | `[3438.32, -31.43, -349.44]` |  |
| south stair, turn above floor 1 | `[3434.64, -29.80, -348.49]` |  |
| south stair, floor 2 landing | `[3438.33, -28.18, -344.59]` |  |
| south gallery, floor 2 | `[3433.35, -28.18, -349.86]` |  |
| south passage, floor 2 | `[3438.32, -28.18, -349.44]` |  |
| south stair, turn above floor 2 | `[3434.64, -26.55, -348.49]` |  |
| south stair, floor 3 landing | `[3438.33, -24.93, -344.59]` |  |
| south gallery, floor 3 | `[3433.35, -24.93, -349.86]` |  |
| south passage, floor 3 | `[3438.32, -24.93, -349.44]` |  |

### Outside

| Place | Position | Note |
|---|---|---|
| Ground exit 1 | `[3440.74, -31.59, -317.12]` |  |
| Ground exit 2 | `[3427.55, -31.55, -331.07]` |  |
| Ground exit 3 | `[3477.06, -31.57, -351.48]` |  |
| Ground exit 4 | `[3463.87, -31.52, -365.43]` |  |
| Ground exit 5 | `[3470.52, -31.58, -328.71]` |  |
| Ground exit 6 | `[3434.09, -31.93, -353.84]` |  |
| Carport 1 of building 1, middle | `[3468.00, -32.47, -303.00]` | open roof on steel posts |
| Carport 2 of building 1, middle | `[3484.40, -32.56, -319.30]` | open roof on steel posts |

### Flats

| Place | Position | Note |
|---|---|---|
| flat north 1, floor 1 | `[3445.77, -31.43, -317.34]` |  |
| flat north 2, floor 1 | `[3452.49, -31.43, -323.69]` |  |
| flat north 3, floor 1 | `[3460.37, -31.43, -331.15]` |  |
| flat north 5, floor 1 | `[3471.47, -31.43, -341.64]` |  |
| flat north 6, floor 1 | `[3476.57, -31.43, -346.47]` |  |
| flat south 1, floor 1 | `[3428.00, -31.43, -336.13]` |  |
| flat south 2, floor 1 | `[3433.10, -31.43, -340.95]` |  |
| flat south 4, floor 1 | `[3443.98, -31.43, -351.24]` |  |
| flat south 5, floor 1 | `[3451.86, -31.43, -358.70]` |  |
| flat south 6, floor 1 | `[3458.80, -31.43, -365.25]` |  |
| flat west 1, floor 1 | `[3444.18, -31.43, -327.74]` |  |
| flat west 2, floor 1 | `[3438.34, -31.43, -333.92]` |  |
| flat east 1, floor 1 | `[3466.27, -31.43, -348.63]` |  |
| flat east 2, floor 1 | `[3460.43, -31.43, -354.81]` |  |
| flat north 1, floor 2 | `[3445.77, -28.18, -317.34]` |  |
| flat north 2, floor 2 | `[3452.49, -28.18, -323.69]` |  |
| flat north 3, floor 2 | `[3460.37, -28.18, -331.15]` |  |
| flat north 5, floor 2 | `[3471.47, -28.18, -341.64]` |  |
| flat north 6, floor 2 | `[3476.57, -28.18, -346.47]` |  |
| flat south 1, floor 2 | `[3428.00, -28.18, -336.13]` |  |
| flat south 2, floor 2 | `[3433.10, -28.18, -340.95]` |  |
| flat south 4, floor 2 | `[3443.98, -28.18, -351.24]` |  |
| flat south 5, floor 2 | `[3451.86, -28.18, -358.70]` |  |
| flat south 6, floor 2 | `[3458.80, -28.18, -365.25]` |  |
| flat west 1, floor 2 | `[3444.18, -28.18, -327.74]` |  |
| flat west 2, floor 2 | `[3438.34, -28.18, -333.92]` |  |
| flat east 1, floor 2 | `[3466.27, -28.18, -348.63]` |  |
| flat east 2, floor 2 | `[3460.43, -28.18, -354.81]` |  |
| flat north 1, floor 3 | `[3445.77, -24.93, -317.34]` |  |
| flat north 2, floor 3 | `[3452.49, -24.93, -323.69]` |  |
| flat north 3, floor 3 | `[3460.37, -24.93, -331.15]` |  |
| flat north 5, floor 3 | `[3471.47, -24.93, -341.64]` |  |
| flat north 6, floor 3 | `[3476.57, -24.93, -346.47]` |  |
| flat south 1, floor 3 | `[3428.00, -24.93, -336.13]` |  |
| flat south 2, floor 3 | `[3433.10, -24.93, -340.95]` |  |
| flat south 4, floor 3 | `[3443.98, -24.93, -351.24]` |  |
| flat south 5, floor 3 | `[3451.86, -24.93, -358.70]` |  |
| flat south 6, floor 3 | `[3458.80, -24.93, -365.25]` |  |
| flat west 1, floor 3 | `[3444.18, -24.93, -327.74]` |  |
| flat west 2, floor 3 | `[3438.34, -24.93, -333.92]` |  |
| flat east 1, floor 3 | `[3466.27, -24.93, -348.63]` |  |
| flat east 2, floor 3 | `[3460.43, -24.93, -354.81]` |  |

## Building 3

### Building

| Place | Position | Note |
|---|---|---|
| Garden door west | `[3569.53, -31.27, -308.03]` |  |
| Garden door east | `[3582.77, -31.27, -294.26]` |  |

### Stairs

| Place | Position | Note |
|---|---|---|
| north stair, floor 1 landing | `[3573.18, -31.27, -286.58]` |  |
| north gallery, floor 1 | `[3567.93, -31.27, -281.53]` |  |
| north passage, floor 1 | `[3568.19, -31.27, -286.64]` |  |
| north stair, turn above floor 1 | `[3569.31, -29.64, -282.86]` |  |
| north stair, floor 2 landing | `[3573.18, -28.02, -286.58]` |  |
| north gallery, floor 2 | `[3567.93, -28.02, -281.53]` |  |
| north passage, floor 2 | `[3568.19, -28.02, -286.64]` |  |
| north stair, turn above floor 2 | `[3569.31, -26.39, -282.86]` |  |
| north stair, floor 3 landing | `[3573.18, -24.77, -286.58]` |  |
| north gallery, floor 3 | `[3567.93, -24.77, -281.53]` |  |
| north passage, floor 3 | `[3568.19, -24.77, -286.64]` |  |
| north stair, turn above floor 3 | `[3569.31, -23.14, -282.86]` |  |
| north stair, floor 4 landing | `[3573.18, -21.52, -286.58]` |  |
| north gallery, floor 4 | `[3567.93, -21.52, -281.53]` |  |
| north passage, floor 4 | `[3568.19, -21.52, -286.64]` |  |
| south stair, floor 1 landing | `[3578.96, -31.27, -315.55]` |  |
| south gallery, floor 1 | `[3584.46, -31.27, -320.84]` |  |
| south passage, floor 1 | `[3584.09, -31.27, -315.85]` |  |
| south stair, turn above floor 1 | `[3582.84, -29.64, -319.28]` |  |
| south stair, floor 2 landing | `[3578.96, -28.02, -315.55]` |  |
| south gallery, floor 2 | `[3584.46, -28.02, -320.84]` |  |
| south passage, floor 2 | `[3584.09, -28.02, -315.85]` |  |
| south stair, turn above floor 2 | `[3582.84, -26.39, -319.28]` |  |
| south stair, floor 3 landing | `[3578.96, -24.77, -315.55]` |  |
| south gallery, floor 3 | `[3584.46, -24.77, -320.84]` |  |
| south passage, floor 3 | `[3584.09, -24.77, -315.85]` |  |
| south stair, turn above floor 3 | `[3582.84, -23.14, -319.28]` |  |
| south stair, floor 4 landing | `[3578.96, -21.52, -315.55]` |  |
| south gallery, floor 4 | `[3584.46, -21.52, -320.84]` |  |
| south passage, floor 4 | `[3584.09, -21.52, -315.85]` |  |

### Outside

| Place | Position | Note |
|---|---|---|
| Ground exit 1 | `[3551.69, -31.41, -312.74]` |  |
| Ground exit 2 | `[3565.36, -31.39, -326.22]` |  |
| Ground exit 3 | `[3587.16, -31.87, -275.84]` |  |
| Ground exit 4 | `[3600.64, -31.71, -289.52]` |  |
| Ground exit 5 | `[3563.80, -31.74, -282.35]` |  |
| Ground exit 6 | `[3588.73, -31.47, -320.38]` |  |
| Carport 1 of building 3, middle | `[3603.80, -31.99, -325.00]` | open roof on steel posts |

### Flats

| Place | Position | Note |
|---|---|---|
| flat north 1, floor 1 | `[3551.96, -31.27, -307.29]` |  |
| flat north 2, floor 1 | `[3558.37, -31.27, -300.63]` |  |
| flat north 3, floor 1 | `[3566.02, -31.27, -292.66]` |  |
| flat north 5, floor 1 | `[3576.73, -31.27, -281.52]` |  |
| flat north 6, floor 1 | `[3581.33, -31.27, -276.73]` |  |
| flat south 1, floor 1 | `[3570.81, -31.27, -325.41]` |  |
| flat south 2, floor 1 | `[3575.47, -31.27, -320.55]` |  |
| flat south 4, floor 1 | `[3585.86, -31.27, -309.75]` |  |
| flat south 5, floor 1 | `[3593.57, -31.27, -301.73]` |  |
| flat south 6, floor 1 | `[3600.18, -31.27, -294.84]` |  |
| flat west 1, floor 1 | `[3562.55, -31.27, -309.16]` |  |
| flat west 2, floor 1 | `[3568.68, -31.27, -315.05]` |  |
| flat east 1, floor 1 | `[3583.62, -31.27, -287.24]` |  |
| flat east 2, floor 1 | `[3589.75, -31.27, -293.13]` |  |
| flat north 1, floor 2 | `[3551.96, -28.02, -307.29]` |  |
| flat north 2, floor 2 | `[3558.37, -28.02, -300.63]` |  |
| flat north 3, floor 2 | `[3566.02, -28.02, -292.66]` |  |
| flat north 5, floor 2 | `[3576.73, -28.02, -281.52]` |  |
| flat north 6, floor 2 | `[3581.33, -28.02, -276.73]` |  |
| flat south 1, floor 2 | `[3570.81, -28.02, -325.41]` |  |
| flat south 2, floor 2 | `[3575.47, -28.02, -320.55]` |  |
| flat south 4, floor 2 | `[3585.86, -28.02, -309.75]` |  |
| flat south 5, floor 2 | `[3593.57, -28.02, -301.73]` |  |
| flat south 6, floor 2 | `[3600.18, -28.02, -294.84]` |  |
| flat west 1, floor 2 | `[3562.55, -28.02, -309.16]` |  |
| flat west 2, floor 2 | `[3568.68, -28.02, -315.05]` |  |
| flat east 1, floor 2 | `[3583.62, -28.02, -287.24]` |  |
| flat east 2, floor 2 | `[3589.75, -28.02, -293.13]` |  |
| flat north 1, floor 3 | `[3551.96, -24.77, -307.29]` |  |
| flat north 2, floor 3 | `[3558.37, -24.77, -300.63]` |  |
| flat north 3, floor 3 | `[3566.02, -24.77, -292.66]` |  |
| flat north 5, floor 3 | `[3576.73, -24.77, -281.52]` |  |
| flat north 6, floor 3 | `[3581.33, -24.77, -276.73]` |  |
| flat south 1, floor 3 | `[3570.81, -24.77, -325.41]` |  |
| flat south 2, floor 3 | `[3575.47, -24.77, -320.55]` |  |
| flat south 4, floor 3 | `[3585.86, -24.77, -309.75]` |  |
| flat south 5, floor 3 | `[3593.57, -24.77, -301.73]` |  |
| flat south 6, floor 3 | `[3600.18, -24.77, -294.84]` |  |
| flat west 1, floor 3 | `[3562.55, -24.77, -309.16]` |  |
| flat west 2, floor 3 | `[3568.68, -24.77, -315.05]` |  |
| flat east 1, floor 3 | `[3583.62, -24.77, -287.24]` |  |
| flat east 2, floor 3 | `[3589.75, -24.77, -293.13]` |  |
| flat north 1, floor 4 | `[3551.96, -21.52, -307.29]` |  |
| flat north 2, floor 4 | `[3558.37, -21.52, -300.63]` |  |
| flat north 3, floor 4 | `[3566.02, -21.52, -292.66]` |  |
| flat north 5, floor 4 | `[3576.73, -21.52, -281.52]` |  |
| flat north 6, floor 4 | `[3581.33, -21.52, -276.73]` |  |
| flat south 1, floor 4 | `[3570.81, -21.52, -325.41]` |  |
| flat south 2, floor 4 | `[3575.47, -21.52, -320.55]` |  |
| flat south 4, floor 4 | `[3585.86, -21.52, -309.75]` |  |
| flat south 5, floor 4 | `[3593.57, -21.52, -301.73]` |  |
| flat south 6, floor 4 | `[3600.18, -21.52, -294.84]` |  |
| flat west 1, floor 4 | `[3562.55, -21.52, -309.16]` |  |
| flat west 2, floor 4 | `[3568.68, -21.52, -315.05]` |  |
| flat east 1, floor 4 | `[3583.62, -21.52, -287.24]` |  |
| flat east 2, floor 4 | `[3589.75, -21.52, -293.13]` |  |

## Building 4

### Building

| Place | Position | Note |
|---|---|---|
| Garden door west | `[3559.34, -31.94, -372.66]` |  |
| Garden door east | `[3572.78, -31.94, -386.23]` |  |

### Stairs

| Place | Position | Note |
|---|---|---|
| north stair, floor 1 landing | `[3580.09, -31.94, -376.63]` |  |
| north gallery, floor 1 | `[3585.34, -31.94, -371.43]` |  |
| north passage, floor 1 | `[3580.35, -31.94, -371.69]` |  |
| north stair, turn above floor 1 | `[3583.91, -30.32, -372.85]` |  |
| north stair, floor 2 landing | `[3580.09, -28.69, -376.63]` |  |
| north gallery, floor 2 | `[3585.34, -28.69, -371.43]` |  |
| north passage, floor 2 | `[3580.35, -28.69, -371.69]` |  |
| north stair, turn above floor 2 | `[3583.91, -27.07, -372.85]` |  |
| north stair, floor 3 landing | `[3580.09, -25.44, -376.63]` |  |
| north gallery, floor 3 | `[3585.34, -25.44, -371.43]` |  |
| north passage, floor 3 | `[3580.35, -25.44, -371.69]` |  |
| north stair, turn above floor 3 | `[3583.91, -23.82, -372.85]` |  |
| north stair, floor 4 landing | `[3580.09, -22.19, -376.63]` |  |
| north gallery, floor 4 | `[3585.34, -22.19, -371.43]` |  |
| north passage, floor 4 | `[3580.35, -22.19, -371.69]` |  |
| south stair, floor 1 landing | `[3552.01, -31.94, -382.27]` |  |
| south gallery, floor 1 | `[3546.77, -31.94, -387.46]` |  |
| south passage, floor 1 | `[3551.76, -31.94, -387.20]` |  |
| south stair, turn above floor 1 | `[3548.19, -30.32, -386.06]` |  |
| south stair, floor 2 landing | `[3552.01, -28.69, -382.27]` |  |
| south gallery, floor 2 | `[3546.77, -28.69, -387.46]` |  |
| south passage, floor 2 | `[3551.76, -28.69, -387.20]` |  |
| south stair, turn above floor 2 | `[3548.19, -27.07, -386.06]` |  |
| south stair, floor 3 landing | `[3552.01, -25.44, -382.27]` |  |
| south gallery, floor 3 | `[3546.77, -25.44, -387.46]` |  |
| south passage, floor 3 | `[3551.76, -25.44, -387.20]` |  |
| south stair, turn above floor 3 | `[3548.19, -23.82, -386.06]` |  |
| south stair, floor 4 landing | `[3552.01, -22.19, -382.27]` |  |
| south gallery, floor 4 | `[3546.77, -22.19, -387.46]` |  |
| south passage, floor 4 | `[3551.76, -22.19, -387.20]` |  |

### Outside

| Place | Position | Note |
|---|---|---|
| Ground exit 1 | `[3554.87, -32.06, -354.50]` |  |
| Ground exit 2 | `[3541.22, -32.04, -368.01]` |  |
| Ground exit 3 | `[3590.90, -32.16, -390.88]` |  |
| Ground exit 4 | `[3577.25, -32.12, -404.39]` |  |
| Ground exit 5 | `[3584.82, -32.22, -367.34]` |  |
| Ground exit 6 | `[3547.30, -32.25, -391.55]` |  |
| Carport 1 of building 4, middle | `[3610.30, -32.54, -351.30]` | open roof on steel posts |

### Flats

| Place | Position | Note |
|---|---|---|
| flat north 1, floor 1 | `[3560.31, -31.94, -355.31]` |  |
| flat north 2, floor 1 | `[3566.82, -31.94, -361.88]` |  |
| flat north 3, floor 1 | `[3574.45, -31.94, -369.59]` |  |
| flat north 5, floor 1 | `[3585.20, -31.94, -380.44]` |  |
| flat north 6, floor 1 | `[3590.14, -31.94, -385.43]` |  |
| flat south 1, floor 1 | `[3541.97, -31.94, -373.48]` |  |
| flat south 2, floor 1 | `[3546.91, -31.94, -378.47]` |  |
| flat south 4, floor 1 | `[3557.44, -31.94, -389.11]` |  |
| flat south 5, floor 1 | `[3565.08, -31.94, -396.81]` |  |
| flat south 6, floor 1 | `[3571.80, -31.94, -403.60]` |  |
| flat west 1, floor 1 | `[3558.38, -31.94, -365.65]` |  |
| flat west 2, floor 1 | `[3552.34, -31.94, -371.64]` |  |
| flat east 1, floor 1 | `[3579.78, -31.94, -387.25]` |  |
| flat east 2, floor 1 | `[3573.74, -31.94, -393.24]` |  |
| flat north 1, floor 2 | `[3560.31, -28.69, -355.31]` |  |
| flat north 2, floor 2 | `[3566.82, -28.69, -361.88]` |  |
| flat north 3, floor 2 | `[3574.45, -28.69, -369.59]` |  |
| flat north 5, floor 2 | `[3585.20, -28.69, -380.44]` |  |
| flat north 6, floor 2 | `[3590.14, -28.69, -385.43]` |  |
| flat south 1, floor 2 | `[3541.97, -28.69, -373.48]` |  |
| flat south 2, floor 2 | `[3546.91, -28.69, -378.47]` |  |
| flat south 4, floor 2 | `[3557.44, -28.69, -389.11]` |  |
| flat south 5, floor 2 | `[3565.08, -28.69, -396.81]` |  |
| flat south 6, floor 2 | `[3571.80, -28.69, -403.60]` |  |
| flat west 1, floor 2 | `[3558.38, -28.69, -365.65]` |  |
| flat west 2, floor 2 | `[3552.34, -28.69, -371.64]` |  |
| flat east 1, floor 2 | `[3579.78, -28.69, -387.25]` |  |
| flat east 2, floor 2 | `[3573.74, -28.69, -393.24]` |  |
| flat north 1, floor 3 | `[3560.31, -25.44, -355.31]` |  |
| flat north 2, floor 3 | `[3566.82, -25.44, -361.88]` |  |
| flat north 3, floor 3 | `[3574.45, -25.44, -369.59]` |  |
| flat north 5, floor 3 | `[3585.20, -25.44, -380.44]` |  |
| flat north 6, floor 3 | `[3590.14, -25.44, -385.43]` |  |
| flat south 1, floor 3 | `[3541.97, -25.44, -373.48]` |  |
| flat south 2, floor 3 | `[3546.91, -25.44, -378.47]` |  |
| flat south 4, floor 3 | `[3557.44, -25.44, -389.11]` |  |
| flat south 5, floor 3 | `[3565.08, -25.44, -396.81]` |  |
| flat south 6, floor 3 | `[3571.80, -25.44, -403.60]` |  |
| flat west 1, floor 3 | `[3558.38, -25.44, -365.65]` |  |
| flat west 2, floor 3 | `[3552.34, -25.44, -371.64]` |  |
| flat east 1, floor 3 | `[3579.78, -25.44, -387.25]` |  |
| flat east 2, floor 3 | `[3573.74, -25.44, -393.24]` |  |
| flat north 1, floor 4 | `[3560.31, -22.19, -355.31]` |  |
| flat north 2, floor 4 | `[3566.82, -22.19, -361.88]` |  |
| flat north 3, floor 4 | `[3574.45, -22.19, -369.59]` |  |
| flat north 5, floor 4 | `[3585.20, -22.19, -380.44]` |  |
| flat north 6, floor 4 | `[3590.14, -22.19, -385.43]` |  |
| flat south 1, floor 4 | `[3541.97, -22.19, -373.48]` |  |
| flat south 2, floor 4 | `[3546.91, -22.19, -378.47]` |  |
| flat south 4, floor 4 | `[3557.44, -22.19, -389.11]` |  |
| flat south 5, floor 4 | `[3565.08, -22.19, -396.81]` |  |
| flat south 6, floor 4 | `[3571.80, -22.19, -403.60]` |  |
| flat west 1, floor 4 | `[3558.38, -22.19, -365.65]` |  |
| flat west 2, floor 4 | `[3552.34, -22.19, -371.64]` |  |
| flat east 1, floor 4 | `[3579.78, -22.19, -387.25]` |  |
| flat east 2, floor 4 | `[3573.74, -22.19, -393.24]` |  |
