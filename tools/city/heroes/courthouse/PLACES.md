# The courthouse square: places

World metres at foot level: x east, y up, z south. Written by `square-kit/finish.mjs`, do not edit by hand.

## For the mission

- **Seven models.** `courthouse` with the lawn and the trial, and one for each block: `square-nw`, `square-ne`, `square-east`, `square-sw`, `square-se`, `square-west`. Find ids with `heroId(index, slug)`.
- **Occupation.** Hide these sets when the square is freed, in the client with `city.hideSet` and in the simulation with `placePanels`: `courthouse` trial, awning, banners, market, braziers, barricades; `square-east` forge.
- **Lamps, bulbs, fires and baked rooms** come from [square.mjs](../square-kit/square.mjs). `const square = await mountSquare(ctx, index, { power, occupied })`, then `update(dt)` each frame, `events(events)`, `reset(broken)`, `dispose()`. `power(false)` or `power({ shops: false, street: true })` switches circuits: shops, courthouse, street, string. Fires burn while `occupied(true)`. Pair it with `city.light(slug, 0 or 1)` for the window glass.
- **Dusk.** Rooms are lit to a few hundred lux, so shop windows glow from about 16:45 on January 6 and look dark at noon.
- **Fighting indoors.** Every shop has a street door and a back door, and every party wall has boarded-up doorways, listed below with their panel numbers. They break after about 70 damage and are then 1.7 m wide. Each is one panel of kind `wall`, so a search by position finds it at x, *middle y*, z, and one point per wall is enough.
- **Opening on the roofs.** North side: climb the alley stairs behind Central Texas Ballot or Jimmy Joins, or the stairs inside Ran. All roofs from Ballot to Cyclo connect. Across the alley, Black Robbit to Root Collar connect over the Harvers roof bar. Both rows look down on the court.
- **Trial.** The court sits before the *north* door, not on the south steps, because only there can the north roofs see it. The stage is laid out around the mission's own judge and witness marks. The dock is railed on three sides. The cloth over it is a set of its own, `awning`: hide it, or break its poles, to drop it on the guards. The seats are walkable tiers.
- **Marks that still need moving** in mission 10, tested with `run.sh mission`: *taproom* and *taproomBack* to y -25.39, *pub* off the table to the Harvers room mark below, *wall2* to a Black Robbit doorway and *wall3* to a Toproom doorway. Roof marks, ladders, lookout and *wall1* fit as they are.
- **Ground cuts.** Six shops and the museum sit into the hill. The game must call `cutGround(field, index.cuts)` once on the height field, on the client and in the simulation, or the hill shows through their floors.

## courthouse

Origin -178.995, -26.59, 724.055, yaw 0.1417. Survey lots c33203.

Switchable sets: `banners` (6 panels), `trial` (37 panels), `awning` (8 panels), `braziers` (12 panels), `market` (25 panels), `barricades` (20 panels).

| Rooms | x | y | z |
|---|---:|---:|---:|
| Rotunda | -178.54 | -25.34 | 727.93 |
| South vestibule | -177.92 | -25.34 | 734.41 |
| North hall | -179.94 | -25.34 | 718.13 |
| Clerk's counter | -183.43 | -25.34 | 717.01 |
| Treasurer | -189.56 | -25.34 | 732.13 |
| Map room | -188.07 | -25.34 | 724.14 |
| Waiting room | -165.52 | -25.34 | 720.11 |
| Sheriff's office | -166.21 | -25.34 | 732.94 |
| First floor ring | -174.29 | -20.99 | 727.32 |
| Courtroom well | -190.05 | -20.99 | 728.66 |
| Courtroom gallery | -186.17 | -16.99 | 732.55 |
| Judge's chambers | -168.57 | -20.99 | 722.06 |
| Records | -188.81 | -20.99 | 720.40 |
| Second floor ring | -174.29 | -16.99 | 727.32 |
| Jury room | -184.76 | -16.99 | 711.95 |
| Attic | -170.31 | -12.99 | 725.44 |

| Stairs | x | y | z |
|---|---:|---:|---:|
| Main stair foot | -174.24 | -25.34 | 717.72 |
| Service stair foot | -171.81 | -25.34 | 729.09 |

| Doors | x | y | z |
|---|---:|---:|---:|
| Courtroom door south | -184.00 | -20.99 | 732.50 |
| Courtroom door north | -185.06 | -20.99 | 725.07 |
| Stair house door | -178.33 | -12.99 | 718.10 |
| South door | -177.61 | -25.34 | 736.59 |
| North door | -181.59 | -25.34 | 708.67 |
| East door | -162.16 | -25.34 | 724.53 |
| West door | -195.32 | -25.34 | 729.26 |

| Roofs and high places | x | y | z |
|---|---:|---:|---:|
| Dome gallery east | -174.48 | -11.99 | 727.35 |
| Dome gallery south | -177.95 | -11.99 | 732.09 |
| Dome gallery west | -182.70 | -11.99 | 728.52 |
| North roof | -183.91 | -12.99 | 715.06 |

| Useful spots | x | y | z |
|---|---:|---:|---:|
| Judge | -192.16 | -20.64 | 730.88 |
| Ranger statue | -162.56 | -26.17 | 707.57 |
| Market stall 1 | -202.80 | -26.27 | 727.15 |
| Market stall 2 | -208.16 | -26.40 | 728.52 |
| Market stall 3 | -205.03 | -26.79 | 732.72 |
| Market stall 4 | -157.68 | -26.75 | 720.51 |
| Market stall 5 | -152.11 | -26.93 | 719.92 |
| Market stall 6 | -156.16 | -27.06 | 728.37 |
| Market stall 7 | -169.67 | -25.70 | 700.20 |
| Market stall 8 | -197.93 | -25.09 | 704.63 |
| Barricade gap north-west | -235.70 | -24.34 | 694.77 |
| Barricade gap north-east | -133.25 | -26.80 | 679.35 |
| Barricade gap south-west | -219.90 | -29.17 | 784.24 |
| Barricade gap south-east | -121.50 | -28.89 | 770.20 |
| Judge | -184.01 | -25.00 | 703.05 |
| Dock | -186.97 | -25.00 | 700.04 |
| Reader | -181.57 | -25.00 | 701.79 |
| Foot of the south steps | -176.37 | -27.32 | 745.30 |
| Seats west | -190.56 | -25.15 | 702.47 |
| Seats east | -177.59 | -25.34 | 700.62 |
| North walk | -183.30 | -25.17 | 695.98 |
| South walk | -173.94 | -28.32 | 762.32 |
| East lawn | -154.23 | -26.99 | 723.45 |
| West lawn | -203.33 | -26.58 | 730.46 |

| Other marks | x | y | z |
|---|---:|---:|---:|
| Awning, middle | -185.84 | -21.60 | 700.18 |

## square-nw

Origin -218.845, -23.59, 657.335, yaw -2.9912. Survey lots c37046, c33481, c37282, c39116, c20766, c22467, c28922.

| Rooms | x | y | z |
|---|---:|---:|---:|
| Central Texas Ballot | -232.32 | -23.44 | 672.34 |
| Central Texas Ballot, upstairs | -233.60 | -19.14 | 669.10 |
| Hays County Outwitter | -223.74 | -23.44 | 671.04 |
| Hays County Outwitter, upstairs | -224.87 | -19.14 | 667.78 |
| Blue Dahlio Bistro | -216.39 | -23.44 | 669.93 |
| Blue Dahlio Bistro, upstairs | -217.46 | -19.34 | 666.65 |
| Monrow Hair Studio | -210.17 | -23.44 | 668.99 |
| Monrow Hair Studio, upstairs | -211.13 | -19.34 | 665.69 |
| Ran | -204.39 | -23.44 | 668.11 |
| Ran, upstairs | -205.37 | -19.34 | 664.82 |
| Jimmy Joins | -197.99 | -23.44 | 666.94 |
| Jimmy Joins, upstairs | -199.02 | -19.24 | 663.86 |
| Cyclo | -192.03 | -23.44 | 666.24 |
| Cyclo, upstairs | -192.96 | -19.24 | 662.94 |

| Stairs | x | y | z |
|---|---:|---:|---:|
| Central Texas Ballot, stairs | -240.36 | -23.44 | 651.21 |
| Hays County Outwitter, stairs | -224.59 | -23.44 | 648.82 |
| Blue Dahlio Bistro, stairs | -222.46 | -23.44 | 651.53 |
| Monrow Hair Studio, stairs | -215.16 | -23.44 | 652.95 |
| Ran, stairs | -205.22 | -23.44 | 651.45 |
| Ran, stairs | -208.07 | -19.34 | 661.39 |
| Jimmy Joins, stairs | -203.68 | -23.44 | 650.61 |
| Cyclo, stairs | -197.82 | -23.44 | 643.25 |
| Central Texas Ballot, alley stairs | -234.38 | -23.51 | 638.54 |
| Jimmy Joins, alley stairs | -198.04 | -23.70 | 644.51 |

| Doors | x | y | z |
|---|---:|---:|---:|
| Central Texas Ballot, back door | -240.05 | -23.44 | 639.51 |
| Hays County Outwitter, back door | -230.97 | -23.44 | 638.14 |
| Blue Dahlio Bistro, back door | -222.76 | -23.44 | 641.09 |
| Monrow Hair Studio, back door | -214.92 | -23.44 | 648.35 |
| Ran, back door | -209.19 | -23.44 | 647.48 |
| Jimmy Joins, back door | -204.34 | -23.44 | 645.58 |
| Cyclo, back door | -198.63 | -23.44 | 632.63 |
| Central Texas Ballot, street door | -232.53 | -23.44 | 676.12 |
| Hays County Outwitter, street door | -223.78 | -23.44 | 674.79 |
| Blue Dahlio Bistro, street door | -215.97 | -23.44 | 673.61 |
| Monrow Hair Studio, street door | -209.55 | -23.44 | 672.63 |
| Ran, street door | -203.86 | -23.44 | 671.77 |
| Jimmy Joins, street door | -197.78 | -23.44 | 670.85 |
| Cyclo, street door | -193.23 | -23.44 | 670.16 |

| Roofs and high places | x | y | z |
|---|---:|---:|---:|
| Central Texas Ballot, roof | -232.88 | -15.34 | 673.84 |
| Hays County Outwitter, roof | -224.15 | -15.34 | 672.52 |
| Blue Dahlio Bistro, roof | -216.74 | -15.54 | 671.40 |
| Monrow Hair Studio, roof | -210.41 | -15.64 | 670.44 |
| Jimmy Joins, roof | -198.30 | -15.34 | 668.60 |
| Cyclo, roof | -192.24 | -15.34 | 667.69 |

| Party walls to break through | x | y | z | middle y | panel |
|---|---:|---:|---:|---:|---:|
| Central Texas Ballot to Hays County Outwitter | -230.84 | -23.44 | 654.93 | -22.28 | 534 |
| Central Texas Ballot to Hays County Outwitter | -229.55 | -23.44 | 663.43 | -22.28 | 535 |
| Hays County Outwitter to Blue Dahlio Bistro | -222.68 | -23.44 | 655.71 | -22.28 | 556 |
| Hays County Outwitter to Blue Dahlio Bistro | -220.97 | -23.44 | 666.98 | -22.28 | 557 |
| Blue Dahlio Bistro to Monrow Hair Studio | -215.05 | -23.44 | 659.01 | -22.28 | 577 |
| Blue Dahlio Bistro to Monrow Hair Studio | -213.79 | -23.44 | 667.31 | -22.28 | 578 |
| Monrow Hair Studio to Ran | -209.46 | -23.44 | 657.55 | -22.28 | 592 |
| Monrow Hair Studio to Ran | -208.23 | -23.44 | 665.66 | -22.28 | 593 |
| Ran to Jimmy Joins | -203.35 | -23.44 | 658.45 | -22.28 | 610 |
| Ran to Jimmy Joins | -202.12 | -23.44 | 666.55 | -22.28 | 611 |
| Jimmy Joins to Cyclo | -196.81 | -23.44 | 655.23 | -22.28 | 634 |
| Jimmy Joins to Cyclo | -195.55 | -23.44 | 663.53 | -22.28 | 635 |

## square-ne

Origin -157.255, -26.14, 644.845, yaw -2.9959. Survey lots c34109, c40468, c27218, c22162, c27826.

| Rooms | x | y | z |
|---|---:|---:|---:|
| The Toproom, stage | -169.98 | -24.73 | 644.89 |
| Black Robbit Saloon | -179.53 | -24.59 | 663.88 |
| Black Robbit Saloon, upstairs | -180.55 | -20.59 | 660.39 |
| The Toproom | -166.93 | -25.39 | 660.41 |
| Harvers Public House | -154.56 | -25.89 | 660.22 |
| Harvers Public House, upstairs | -155.53 | -21.49 | 656.92 |
| Barfish Lounge | -146.11 | -26.19 | 658.98 |
| Barfish Lounge, upstairs | -147.00 | -21.79 | 655.47 |
| Root Collar Cafe | -138.91 | -26.19 | 657.92 |
| Root Collar Cafe, upstairs | -139.78 | -21.79 | 654.41 |
| The Toproom, kitchen | -174.23 | -25.39 | 638.64 |

| Stairs | x | y | z |
|---|---:|---:|---:|
| Black Robbit Saloon, stairs | -187.35 | -24.59 | 642.59 |
| Harvers Public House, stairs | -162.17 | -25.89 | 638.90 |
| Harvers Public House, stairs | -160.37 | -21.49 | 651.16 |
| Barfish Lounge, stairs | -152.62 | -26.19 | 637.49 |
| Root Collar Cafe, stairs | -139.91 | -26.19 | 635.63 |
| Black Robbit Saloon, alley stairs | -181.63 | -24.85 | 627.29 |
| Harvers Public House, alley stairs | -156.33 | -26.21 | 623.58 |
| Root Collar Cafe, alley stairs | -149.54 | -27.94 | 622.58 |

| Doors | x | y | z |
|---|---:|---:|---:|
| Black Robbit Saloon, back door | -187.29 | -24.59 | 628.23 |
| The Toproom, back door | -177.39 | -25.39 | 626.78 |
| The Toproom, back door | -168.88 | -25.39 | 625.53 |
| Harvers Public House, back door | -162.24 | -25.89 | 624.55 |
| Barfish Lounge, back door | -153.27 | -26.19 | 623.24 |
| Root Collar Cafe, back door | -141.97 | -26.19 | 621.58 |
| Black Robbit Saloon, street door | -180.61 | -24.59 | 668.18 |
| Black Robbit Saloon, street door | -176.06 | -24.59 | 667.52 |
| The Toproom, street door | -169.93 | -25.39 | 666.62 |
| The Perch, street door | -163.99 | -25.39 | 665.74 |
| Harvers Public House, street door | -154.44 | -25.89 | 664.34 |
| Barfish Lounge, street door | -145.69 | -26.19 | 663.06 |
| Root Collar Cafe, street door | -138.66 | -26.19 | 662.03 |

| Roofs and high places | x | y | z |
|---|---:|---:|---:|
| Harvers roof bar | -153.45 | -17.39 | 657.02 |
| Harvers balcony | -154.29 | -21.49 | 665.03 |
| Black Robbit Saloon, roof | -179.76 | -16.89 | 665.73 |
| The Toproom, roof | -167.20 | -20.69 | 663.89 |
| Barfish Lounge, roof | -146.22 | -17.59 | 660.81 |
| Root Collar Cafe, roof | -139.00 | -17.59 | 659.75 |

| Party walls to break through | x | y | z | middle y | panel |
|---|---:|---:|---:|---:|---:|
| Black Robbit Saloon to The Toproom | -177.43 | -24.59 | 647.20 | -23.83 | 557 |
| Black Robbit Saloon to The Toproom | -175.37 | -24.59 | 661.25 | -23.83 | 560 |
| The Toproom to Harvers Public House | -162.39 | -25.39 | 643.58 | -24.48 | 585 |
| The Toproom to Harvers Public House | -160.27 | -25.39 | 658.02 | -24.48 | 587 |
| Harvers Public House to Barfish Lounge | -152.83 | -25.89 | 641.97 | -24.88 | 610 |
| Harvers Public House to Barfish Lounge | -151.34 | -25.89 | 652.06 | -24.88 | 611 |
| Barfish Lounge to Root Collar Cafe | -145.28 | -26.19 | 641.07 | -25.03 | 634 |
| Barfish Lounge to Root Collar Cafe | -143.33 | -26.19 | 654.32 | -25.03 | 635 |

## square-east

Origin -84.19, -28.93, 713.445, yaw 1.7033. Survey lots c30292, c41014, c33495, c40723, c38047, c36293, c39241, c23583, c25239, c33787, c32677.

Switchable sets: `forge` (7 panels).

| Rooms | x | y | z |
|---|---:|---:|---:|
| The Toffee Shop | -106.20 | -27.98 | 687.61 |
| Maylou's | -103.75 | -28.13 | 695.33 |
| Cafe on the Squire | -102.77 | -28.13 | 701.96 |
| Green Carrot | -100.97 | -28.13 | 708.66 |
| Hill Country Humider | -100.06 | -28.23 | 715.47 |
| San Marcos Tattoo Emporiom | -100.07 | -28.38 | 722.98 |
| San Marcos Barber Stop | -97.86 | -28.53 | 738.05 |
| Insurance Agency of Sun Marcos | -96.66 | -28.68 | 747.02 |
| Valentina's | -95.43 | -28.78 | 754.73 |
| Sun Marcos Pawn | -93.30 | -28.78 | 764.66 |
| Hays County Annax | -91.20 | -28.83 | 777.44 |
| Tattoo Emporiom, upstairs | -94.11 | -24.18 | 725.31 |
| County annex, first floor | -86.68 | -24.63 | 776.53 |
| County annex, second floor | -86.68 | -20.73 | 776.53 |
| Cafe on the Squire, kitchen | -85.72 | -28.13 | 698.16 |

| Stairs | x | y | z |
|---|---:|---:|---:|
| San Marcos Tattoo Emporiom, stairs | -82.08 | -28.38 | 717.20 |
| San Marcos Tattoo Emporiom, stairs | -80.36 | -28.38 | 730.04 |
| Hays County Annax, stairs | -72.03 | -28.83 | 769.08 |
| Hays County Annax, stairs | -70.59 | -24.63 | 779.93 |
| San Marcos Tattoo Emporiom, alley stairs | -70.03 | -29.30 | 726.49 |
| Hays County Annax, alley stairs | -63.67 | -28.87 | 777.26 |

| Doors | x | y | z |
|---|---:|---:|---:|
| The Toffee Shop, back door | -89.87 | -27.98 | 682.93 |
| Maylou's, back door | -68.46 | -28.13 | 689.15 |
| Cafe on the Squire, back door | -67.58 | -28.13 | 695.77 |
| Green Carrot, back door | -66.68 | -28.13 | 702.54 |
| Hill Country Humider, back door | -68.34 | -28.23 | 709.74 |
| San Marcos Tattoo Emporiom, back door | -71.52 | -28.38 | 716.15 |
| San Marcos Tattoo Emporiom, back door | -69.91 | -28.38 | 728.24 |
| San Marcos Barber Stop, back door | -74.44 | -28.53 | 732.89 |
| Insurance Agency of Sun Marcos, back door | -72.74 | -28.68 | 741.85 |
| Valentina's, back door | -60.74 | -28.78 | 748.60 |
| Sun Marcos Pawn, back door | -71.02 | -28.78 | 757.79 |
| Sun Marcos Pawn, back door | -70.06 | -28.78 | 764.93 |
| Hays County Annax, back door | -63.56 | -28.83 | 778.89 |
| The Toffee Shop, street door | -109.86 | -27.98 | 688.11 |
| Maylou's, street door | -107.40 | -28.13 | 695.96 |
| Cafe on the Squire, street door | -106.40 | -28.13 | 702.74 |
| Green Carrot, street door | -104.63 | -28.13 | 709.21 |
| Hill Country Humider, street door | -103.74 | -28.23 | 715.85 |
| San Marcos Tattoo Emporiom, street door | -103.56 | -28.38 | 724.80 |
| San Marcos Tattoo Emporiom, street door | -103.20 | -28.38 | 727.53 |
| San Marcos Tattoo Emporiom, street door | -102.92 | -28.38 | 729.61 |
| San Marcos Barber Stop, street door | -101.55 | -28.53 | 738.36 |
| Insurance Agency of Sun Marcos, street door | -100.36 | -28.68 | 747.28 |
| Valentina's, street door | -99.11 | -28.78 | 755.18 |
| Sun Marcos Pawn, street door | -96.97 | -28.78 | 765.19 |
| Hays County Annax, street door | -94.85 | -28.83 | 778.02 |

| Roofs and high places | x | y | z |
|---|---:|---:|---:|
| The Toffee Shop, roof | -107.61 | -23.78 | 687.61 |
| Maylou's, roof | -105.16 | -23.83 | 695.38 |
| Cafe on the Squire, roof | -104.18 | -23.83 | 702.01 |
| Green Carrot, roof | -102.38 | -23.73 | 708.71 |
| Hill Country Humider, roof | -101.47 | -23.93 | 715.52 |
| San Marcos Tattoo Emporiom, roof | -101.04 | -20.38 | 726.26 |
| San Marcos Barber Stop, roof | -99.27 | -24.23 | 738.05 |
| Insurance Agency of Sun Marcos, roof | -98.08 | -24.48 | 747.02 |
| Valentina's, roof | -96.84 | -24.68 | 754.78 |
| Sun Marcos Pawn, roof | -94.73 | -24.48 | 764.59 |
| Hays County Annax, roof | -92.62 | -16.83 | 777.37 |

| Party walls to break through | x | y | z | middle y | panel |
|---|---:|---:|---:|---:|---:|
| The Toffee Shop to Maylou's | -101.63 | -27.98 | 691.56 | -26.89 | 665 |
| Maylou's to Cafe on the Squire | -82.42 | -28.13 | 695.71 | -26.97 | 677 |
| Maylou's to Cafe on the Squire | -93.72 | -28.13 | 697.21 | -26.97 | 678 |
| Cafe on the Squire to Green Carrot | -78.65 | -28.13 | 702.01 | -26.97 | 691 |
| Cafe on the Squire to Green Carrot | -92.13 | -28.13 | 703.81 | -26.97 | 692 |
| Green Carrot to Hill Country Humider | -80.70 | -28.13 | 709.35 | -27.02 | 706 |
| Green Carrot to Hill Country Humider | -93.78 | -28.13 | 711.09 | -27.02 | 707 |
| Hill Country Humider to San Marcos Tattoo Emporiom | -81.79 | -28.23 | 716.30 | -27.14 | 719 |
| Hill Country Humider to San Marcos Tattoo Emporiom | -94.88 | -28.23 | 718.05 | -27.14 | 720 |
| San Marcos Tattoo Emporiom to San Marcos Barber Stop | -86.20 | -28.38 | 731.67 | -27.30 | 743 |
| San Marcos Tattoo Emporiom to San Marcos Barber Stop | -98.29 | -28.38 | 733.28 | -27.30 | 744 |
| San Marcos Barber Stop to Insurance Agency of Sun Marcos | -85.38 | -28.53 | 740.84 | -27.45 | 763 |
| San Marcos Barber Stop to Insurance Agency of Sun Marcos | -96.28 | -28.53 | 742.30 | -27.45 | 764 |
| Insurance Agency of Sun Marcos to Valentina's | -81.63 | -28.68 | 749.32 | -27.57 | 775 |
| Insurance Agency of Sun Marcos to Valentina's | -93.52 | -28.68 | 750.91 | -27.57 | 776 |
| Valentina's to Sun Marcos Pawn | -82.71 | -28.78 | 756.33 | -27.62 | 790 |
| Valentina's to Sun Marcos Pawn | -88.46 | -28.78 | 757.09 | -27.62 | 791 |
| Sun Marcos Pawn to Hays County Annax | -78.19 | -28.78 | 769.04 | -27.64 | 804 |
| Sun Marcos Pawn to Hays County Annax | -87.71 | -28.78 | 770.31 | -27.64 | 805 |

| Useful spots | x | y | z |
|---|---:|---:|---:|
| Pawn counter | -88.74 | -28.78 | 768.63 |
| Forge | -66.97 | -28.93 | 760.89 |

## square-sw

Origin -183.94, -30.02, 807.655, yaw 0.1359. Survey lots c39004, c29899, c38875, c37659, c37974.

| Rooms | x | y | z |
|---|---:|---:|---:|
| Allstale | -172.81 | -29.42 | 797.15 |
| The Sun Market | -178.46 | -29.42 | 800.85 |
| Hohn & Hanssen | -185.20 | -29.42 | 798.84 |
| Low Office | -194.72 | -29.47 | 800.05 |
| Simon Fort Building | -206.62 | -29.52 | 800.56 |
| Simon Fort Building, upstairs | -209.26 | -25.12 | 806.98 |
| Simon Fort Building, clothing shop | -213.19 | -29.52 | 806.30 |

| Stairs | x | y | z |
|---|---:|---:|---:|
| Hohn & Hanssen, stairs | -181.04 | -29.42 | 812.61 |
| Simon Fort Building, stairs | -199.00 | -29.52 | 823.34 |
| Simon Fort Building, stairs | -214.81 | -29.52 | 825.50 |
| Simon Fort Building, alley stairs | -210.16 | -31.22 | 837.69 |

| Doors | x | y | z |
|---|---:|---:|---:|
| Allstale, back door | -169.42 | -29.42 | 813.85 |
| The Sun Market, back door | -174.36 | -29.42 | 820.98 |
| Hohn & Hanssen, back door | -180.82 | -29.42 | 821.86 |
| Low Office, back door | -188.69 | -29.47 | 820.92 |
| Low Office, back door | -195.62 | -29.47 | 821.87 |
| Simon Fort Building, back door | -197.84 | -29.52 | 835.90 |
| Simon Fort Building, back door | -212.51 | -29.52 | 837.90 |
| Allstale, street door | -171.49 | -29.42 | 794.25 |
| The Sun Market, street door | -179.22 | -29.42 | 795.30 |
| Hohn & Hanssen, street door | -185.56 | -29.42 | 796.17 |
| Low Office, street door | -195.09 | -29.47 | 797.37 |
| Simon Fort Building, street door | -208.86 | -29.52 | 798.14 |
| Simon Fort Building, second, street door | -214.31 | -29.52 | 798.89 |

| Roofs and high places | x | y | z |
|---|---:|---:|---:|
| Allstale, roof | -172.86 | -25.52 | 796.75 |
| The Sun Market, roof | -178.91 | -25.32 | 797.58 |
| Hohn & Hanssen, roof | -185.25 | -24.72 | 798.45 |
| Low Office, roof | -194.77 | -25.47 | 799.65 |
| Simon Fort Building, roof | -210.18 | -21.32 | 800.64 |

| Party walls to break through | x | y | z | middle y | panel |
|---|---:|---:|---:|---:|---:|
| Allstale to The Sun Market | -173.91 | -29.42 | 809.41 | -28.26 | 313 |
| Allstale to The Sun Market | -175.13 | -29.42 | 800.50 | -28.26 | 314 |
| The Sun Market to Hohn & Hanssen | -180.06 | -29.42 | 813.89 | -28.26 | 322 |
| The Sun Market to Hohn & Hanssen | -181.63 | -29.42 | 802.39 | -28.26 | 323 |
| Hohn & Hanssen to Low Office | -185.86 | -29.42 | 816.50 | -28.29 | 332 |
| Hohn & Hanssen to Low Office | -187.46 | -29.42 | 804.81 | -28.29 | 333 |
| Low Office to Simon Fort Building | -199.12 | -29.47 | 816.19 | -28.34 | 350 |
| Low Office to Simon Fort Building | -200.75 | -29.47 | 804.30 | -28.34 | 351 |

## square-se

Origin -144.395, -29.65, 802.715, yaw 0.1351. Survey lots c33946, c34995, c25494, c32382.

| Rooms | x | y | z |
|---|---:|---:|---:|
| The Mark, stage | -152.80 | -28.45 | 828.48 |
| Scanio & Scania | -124.57 | -29.10 | 793.91 |
| Hill Country Counselink | -137.50 | -29.10 | 792.75 |
| Loans KAZ | -145.78 | -29.10 | 793.67 |
| The Mark | -157.43 | -29.15 | 794.40 |
| Law office upstairs | -124.63 | -24.70 | 793.72 |
| Counselling rooms, upstairs | -137.12 | -24.80 | 795.72 |
| Loans, upstairs | -145.49 | -24.80 | 796.86 |
| The Mark, stalls | -154.87 | -29.15 | 811.81 |

| Stairs | x | y | z |
|---|---:|---:|---:|
| Scanio & Scania, stairs | -115.50 | -29.10 | 809.23 |
| Scanio & Scania, stairs | -129.23 | -29.10 | 811.10 |
| Hill Country Counselink, stairs | -131.25 | -29.10 | 808.85 |
| Loans KAZ, stairs | -140.94 | -29.10 | 809.97 |
| Loans KAZ, stairs | -147.31 | -24.80 | 801.34 |
| Scanio & Scania, alley stairs | -126.44 | -30.43 | 815.42 |

| Doors | x | y | z |
|---|---:|---:|---:|
| Scanio & Scania, back door | -115.44 | -29.10 | 813.81 |
| Scanio & Scania, back door | -127.92 | -29.10 | 815.51 |
| Hill Country Counselink, back door | -132.54 | -29.10 | 814.78 |
| Loans KAZ, back door | -141.35 | -29.10 | 815.98 |
| The Mark, back door | -145.93 | -29.15 | 833.00 |
| The Mark, back door | -158.22 | -29.15 | 834.67 |
| Scanio & Scania, street door | -125.37 | -29.10 | 787.87 |
| Hill Country Counselink, street door | -137.94 | -29.10 | 789.68 |
| Loans KAZ, street door | -146.24 | -29.10 | 790.60 |
| The Mark, street door | -156.07 | -29.15 | 791.08 |
| The Mark, second, street door | -159.64 | -29.15 | 791.57 |

| Roofs and high places | x | y | z |
|---|---:|---:|---:|
| Scanio & Scania, roof | -125.09 | -20.60 | 790.15 |
| Hill Country Counselink, roof | -137.61 | -20.80 | 791.95 |
| Loans KAZ, roof | -145.88 | -20.80 | 792.88 |
| The Mark, roof | -157.54 | -21.45 | 793.60 |

| Party walls to break through | x | y | z | middle y | panel |
|---|---:|---:|---:|---:|---:|
| Scanio & Scania to Hill Country Counselink | -129.93 | -29.10 | 812.20 | -27.94 | 393 |
| Scanio & Scania to Hill Country Counselink | -132.10 | -29.10 | 796.25 | -27.94 | 394 |
| Hill Country Counselink to Loans KAZ | -139.69 | -29.10 | 812.82 | -27.94 | 409 |
| Hill Country Counselink to Loans KAZ | -141.76 | -29.10 | 797.56 | -27.94 | 410 |
| Loans KAZ to The Mark | -146.61 | -29.10 | 813.16 | -27.96 | 431 |
| Loans KAZ to The Mark | -149.06 | -29.10 | 795.12 | -27.96 | 432 |

## square-west

Origin -274.27, -26.05, 724.63, yaw -1.4181. Survey lots c33927, c34386, c40613, c21303, c36467, c37222.

| Rooms | x | y | z |
|---|---:|---:|---:|
| Nephow's | -248.04 | -27.80 | 772.80 |
| Dragon's Hair | -250.99 | -27.40 | 751.33 |
| Dragon's Hair, upstairs | -255.34 | -23.10 | 751.99 |
| Cardinal Frame & Ant | -252.44 | -26.75 | 741.58 |
| Cardinal Frame & Ant, upstairs | -256.79 | -22.55 | 742.25 |
| Hays Finance Corporatian | -254.03 | -26.20 | 730.57 |
| Hays Finance Corporatian, upstairs | -258.38 | -22.10 | 731.24 |
| LBJ Museam | -255.40 | -25.60 | 721.32 |
| LBJ Museam, upstairs | -259.75 | -21.60 | 721.99 |
| The Vacant Block | -260.11 | -24.75 | 710.82 |
| The Vacant Block, upstairs | -265.64 | -20.55 | 711.67 |

| Stairs | x | y | z |
|---|---:|---:|---:|
| Dragon's Hair, stairs | -269.78 | -27.40 | 756.77 |
| Cardinal Frame & Ant, stairs | -270.76 | -26.75 | 750.09 |
| Hays Finance Corporatian, stairs | -275.59 | -26.20 | 737.73 |
| Hays Finance Corporatian, stairs | -278.72 | -22.10 | 730.58 |
| LBJ Museam, stairs | -278.93 | -25.60 | 728.84 |
| The Vacant Block, stairs | -281.90 | -24.75 | 708.60 |
| Cardinal Frame & Ant, alley stairs | -279.26 | -27.32 | 741.58 |
| LBJ Museam, alley stairs | -296.91 | -26.39 | 723.56 |

| Doors | x | y | z |
|---|---:|---:|---:|
| Nephow's, back door | -269.26 | -27.80 | 781.53 |
| Nephow's, back door | -271.69 | -27.80 | 765.72 |
| Dragon's Hair, back door | -276.83 | -27.40 | 756.67 |
| Cardinal Frame & Ant, back door | -277.76 | -26.75 | 750.61 |
| Cardinal Frame & Ant, back door | -279.28 | -26.75 | 740.73 |
| Hays Finance Corporatian, back door | -294.47 | -26.20 | 738.67 |
| LBJ Museam, back door | -295.64 | -25.60 | 731.05 |
| The Vacant Block, back door | -289.64 | -24.75 | 718.80 |
| The Vacant Block, back door | -290.70 | -24.75 | 711.88 |
| LBJ Museam, street door | -252.52 | -25.60 | 720.98 |
| Hays Finance Corporatian, street door | -251.16 | -26.20 | 730.18 |
| Cardinal Frame & Ant, street door | -249.24 | -26.75 | 743.29 |
| Cardinal Frame & Ant, second, street door | -250.02 | -26.75 | 738.25 |
| Dragon's Hair, street door | -248.17 | -27.40 | 750.56 |
| Nephow's, street door | -245.17 | -27.80 | 772.36 |
| Nephow's, second, street door | -246.79 | -27.80 | 761.88 |
| The Vacant Block, street door | -256.84 | -24.75 | 711.63 |

| Roofs and high places | x | y | z |
|---|---:|---:|---:|
| Nephow's, roof | -248.12 | -23.20 | 768.31 |
| Dragon's Hair, roof | -250.40 | -19.20 | 751.23 |
| Cardinal Frame & Ant, roof | -251.85 | -18.65 | 741.49 |
| Hays Finance Corporatian, roof | -253.44 | -18.20 | 730.48 |
| LBJ Museam, roof | -254.81 | -17.70 | 721.23 |
| The Vacant Block, roof | -259.32 | -16.95 | 710.69 |

| Party walls to break through | x | y | z | middle y | panel |
|---|---:|---:|---:|---:|---:|
| Nephow's to Dragon's Hair | -265.45 | -27.40 | 756.96 | -26.44 | 648 |
| Nephow's to Dragon's Hair | -255.57 | -27.40 | 755.44 | -26.44 | 650 |
| Dragon's Hair to Cardinal Frame & Ant | -263.76 | -26.75 | 749.88 | -25.91 | 668 |
| Dragon's Hair to Cardinal Frame & Ant | -254.27 | -26.75 | 748.42 | -25.91 | 670 |
| Cardinal Frame & Ant to Hays Finance Corporatian | -267.06 | -26.20 | 737.28 | -25.32 | 696 |
| Cardinal Frame & Ant to Hays Finance Corporatian | -258.17 | -26.20 | 735.91 | -25.32 | 698 |
| Hays Finance Corporatian to LBJ Museam | -271.34 | -25.60 | 728.53 | -24.74 | 720 |
| Hays Finance Corporatian to LBJ Museam | -258.49 | -25.60 | 726.55 | -24.74 | 722 |
| LBJ Museam to The Vacant Block | -276.53 | -24.75 | 719.82 | -24.02 | 748 |
| LBJ Museam to The Vacant Block | -266.05 | -24.75 | 718.21 | -24.02 | 751 |

## Counts

| Model | Panels | Near | Glass | Inside | Far | Lamps |
|---|---:|---:|---:|---:|---:|---:|
| courthouse | 1245 | 94804 | 256 | 70149 | 1115 | 109 |
| square-nw | 1060 | 50117 | 98 | 82775 | 246 | 133 |
| square-ne | 1100 | 50658 | 72 | 102022 | 174 | 127 |
| square-east | 1469 | 61215 | 102 | 115469 | 334 | 197 |
| square-sw | 652 | 30277 | 58 | 49614 | 158 | 80 |
| square-se | 740 | 29436 | 72 | 28149 | 144 | 74 |
| square-west | 1231 | 48291 | 70 | 78620 | 218 | 157 |
