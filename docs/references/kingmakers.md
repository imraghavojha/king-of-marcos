# Kingmakers → guns, soldiers, renderer

Everything public up to December 23, 2026. Main source: the developers' own "Gameplay Deep Dive" of September 14, 2026 (`refs/video/kingmakers/PVsoaSB21BU.mp4`, 60 fps). Also the announcement (February 2024, `OvezgDni8z4.mp4`) and the December 2024 trailer (`op4uP7IhI_0.mp4`).

Sheets in `refs/video/kingmakers/`: whole film `d0` to `d3.jpg`; `ann.jpg`, `ea.jpg`; close up: `f-rifle.jpg` (pistol, 0.1 s steps), `f-shotgun.jpg` (switch and shot), `f-shieldbreak.jpg`, `f-tower.jpg` (rocket on a tower), `f-shot.jpg` (officer), `f-car.jpg`, `f-blast.jpg`, `f-house.jpg`, `f-cavalry.jpg`.

Status: no release date, playtest sign-up only. These numbers are **measured from video by me**, no developer has published them. Sizes assume a man of 1.85 m and a vertical field of view of about 58°. Error about ±20%, more for speeds and counts. Watched without sound.

## Camera

| | Kingmakers | Ours now (`src/client/core/camera.ts`) |
|---|---|---|
| Running: player's height in the picture | **44–47%, feet visible** | about 74%, cut at the knee |
| Running: distance | about **3.6 m** | 2.35 m, +0.35 at a sprint |
| Aiming: distance | 1.1–1.3 m, helmet = 29% of the height, body fills the left third | 1.15 m |
| Hip → aim | 0.4–0.5 s, one smooth push | 95% in 0.19 s |
| Player across the picture | 40–45% running, 20–25% aiming | similar |
| Horizon | 40–55% from the top, a lot of ground | |
| Car | about 5 m behind the seat, 1 m above it, the whole tail fills the lower third; free look while driving | 6–6.6 m |
| Blur | strong on turns, and radial at the edges when running | present, optional |

**The biggest difference is the running camera.** They show the whole body, the ground around it and who comes from the side. In a crowd that is information, not only looks.

## Guns

- **Muzzle flash:** machine pistol: orange-white ball, 15–22% of the picture's width when aiming, lit for 1–2 frames, 10 shots per second, so it seems to stand still. Rifle: a small four-pointed star, 6–8%, every second shot bigger. Shotgun: 1 frame white, then a grey cone.
- **The flash lights the world:** helmet, sleeve and shield turn orange in the same frame (9:52.8).
- **Shells** are too big and too bright on purpose: 3–6 in the air, 0.8 s, gold, they pass in front of the target.
- **Kick** is in the hands and the shoulder. The view hardly climbs: about 1–2% of the picture per shot, back before the next.
- **Weapon switch** 0.4–0.5 s, on the run. Kick or shove 0.3–0.4 s, camera pulls out to 3 m for it.
- **Hit on a body:** dark red mist, 1.5–2 m across at once, gone in 0.4–0.6 s. No fountain. Target is off his feet within 0.2 s.
- **Hit on armour or shield:** 60–80 white streaks in a half ball, 3 m in 0.4 s, bouncing on the ground, plus a puff of light dust. The man staggers one step, his shield is knocked aside, you have 0.5 s for the open side. **The difference between mist and sparks tells the player if his gun is good enough.** The developers say small calibres are deflected by heavy iron and that bigger calibres are therefore needed.
- **Rocket:** back flash as tall as the shooter, hit 0.4 s later at about 25 m: 0.2 s of fire, then a brown-black cauliflower that doubles in 0.4 s; planks and shields fly for 1.5 s; a small fire stays, smoke for more than 5 s.

## Soldiers

- **How many:** the opening wide (0:02.6) shows roughly 1500–2500, estimated by eye, not counted. Normal fighting pictures have 40–120 men, and **only 3–6 within 8 m**. The developers speak of "tens of thousands of soldiers" per mission, of which most are elsewhere on the map.
- **Spacing:** 1.0–1.5 m in a mass, 2–3 m when it attacks. No ranks. A mass has holes, a denser core, thin edges and men who run back.
- **How they come:** a front of 40–60 m that stays 12–25 m away and shuffles. Two or three leave it at a time. The rest shout, lift shields, step back when somebody falls.
- **Falls:** they are thrown away from the shot, 1–2 m for a rifle, 2–4 m for a shotgun, shields and helmets fly on their own. Bodies stay for the whole fight: 50–100 on the ground around the player. **The carpet of bodies is half of the picture.**
- **Morale:** killing a high officer can start a mass flight. Others nearby run, or attack in rage. Officers have a name and a red bar over the head, thick armour, and burst through wooden walls and their own men (9:51.1–9:52: run-up 0.4 s, wall bursts, blow lands 0.8 s after he left the ground).
- **Colour of men:** dirty steel, brown leather, and one strong colour on 1 of 4 shields.

## Vehicles, buildings, artillery

- **Car through a line** (1:47–2:02): 12–18 m/s, hardly slowed. Men go up over the bonnet and 2–3 m above the driver, a horse goes over the windscreen. 5–8 per pass, not fifty. The car dents and stays drivable. A pistol fires over the door the whole time.
- **Car into a wall** (9:35.5): stops within half a car length. 0.25 s of pale dust as wide as the car, then beams come down for 2 s, the hole stays and you get out through it.
- **Shell** (0:07): column of **black earth, no fireball**, 15–18 m high in 0.6 s, then a cap that spreads and falls as grains for 1.5 s. Men in a 5 m ring leave the ground, the next ring falls over, the third ducks.
- **Siege:** breach, then a stair or ramp 3–5 m wide full of men from wall to wall (6:28, 7:00 with a wall-walk); fights in floors that have already been shot away, so you see the storey below (7:24–7:40).

## Picture

- **Dark and wide-ranged:** mean brightness 50–90 of 255, shadows close to black, sky 150–180 and never white. Strong vignette.
- **Three weathers, each with two colours:** grey day (green-brown + steel blue sky), red dusk (rust + orange), blue rain dusk (navy + the orange of the guns). Blood, banners and flashes are the only saturated things.
- **Depth in four layers:** grass and one body at the camera, the crowd, a building at 40–80 m, hills in haze. Haze begins at about 100 m.
- **Interface:** most trailer pictures have none. In play: long red health line top left, round map bottom left, gun and rounds bottom right, a thin compass, goal in one line top right. Things you can pick up glow cyan on the ground. Your own men have green names.

## How to do it in San Marcos

In order of effect for cost.

1. **Camera (an hour).** `camera.ts`: hip distance 2.35 → **3.3 m** in the open, +0.4 at a sprint; inside rooms (nearest wall under 2.5 m) stay at 2.35. Aim stays 1.15 m, but push in with rate 9 instead of 16 (95% in 0.33 s) *for the picture only*, so the first shot is not later. Side offset 0.5 → 0.6 at 3.3 m. Compare the same corner in both.
2. **Mist or sparks (small).** One rule for every weapon and armour: goes through = mist of 1.6 m for 0.5 s; does not go through = 60 streaks, a clang, one step back, shield aside for 0.5 s. Nothing in between.
3. **A front that waits.** `director.ts` / `nerve.ts`: for each player at most 3 attackers (6 with four players, 8 on hard) inside 8 m, the others hold a loose front at 12–25 m and shuffle, shout, throw. Replace one 0.8–1.5 s after he falls. This makes 60 men playable and 600 look right.
4. **Bodies stay.** Freeze ragdolls into instanced corpses: 80 / 160 / 300 (Low / Medium / High), oldest and out of sight goes first. No new draw calls.
5. **Officer = switch.** One named officer per 20–30 men. Down: everybody within 25 m looks for 0.4 s, then 60% run for 8–12 s, 25% stand, 15% attack him who did it.
6. **Artillery without fire.** Black limestone earth, 16 m in 0.6 s, grains for 1.5 s, crater decal 2.5 m. Fire only for petrol and propane.
7. **Pickup truck:** 5–8 men per pass, thrown forward and up at 0.6 × car speed, car loses 4–6% per man, 15% per horse. Dent the bonnet in three steps.
8. **Grade per mission:** choose one of the three pairs; mean 55–85 by day, 30–45 by night; sky below 180; measure with `refs/tools/luma.py`.
9. **Shells and flash light:** 0.05 s point light at the muzzle, 6 m, orange; shells at 1.6 × size, 0.8 s in the air.

**Side by side test:** put our picture next to `f-shotgun.jpg` 7:58.1 (whole body, stone ground, a front of 60 men in front of a building). Same kind of place: the clubhouse at Arba or the Quad in front of Alkek.
