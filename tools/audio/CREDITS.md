# Sound and music credits

The score was written and rendered for this game. Effects without an entry here are synthesised.

## Libraries and tools

| Name | By | Licence | Where | Used for |
|---|---|---|---|---|
| Free Firearm Sound Effects Library | Ben Jaszczak and Brian Nelson | CC0 1.0 | github.com/buddingmonkey/FreeFirearmsSFXLibrary | every gun |
| Sidekick sounds, medieval library | blkpanfa | CC0 1.0 | github.com/blkpanfa/sidekick-sounds | blades and shields |
| VSCO 2 Community Edition | Versilian Studios (Sam Gossner) and Ivy Audio (Simon Dalzell) | CC0 1.0 | github.com/sgossner/VSCO-2-CE | orchestra |
| Versilian Community Sample Library | Versilian Studios | CC0 1.0 | github.com/sgossner/VCSL | organ, recorders, bells, drums, piano |
| Shinyguitar, Emilyguitar, Meatbass, War Tuba, Horse Pulse, Cithara Barbarica, Aliexpress Erhu, bigcat cello | Karoryfer Samples, played by D. Smolken; the cello by Kamila Borowiak, with bigcat | CC0 1.0 | github.com/sfzinstruments | guitars, basses, low brass |
| Bagpipe, World percussion | FreePats project | CC0 1.0 | github.com/freepats | drones and frame drums |
| Microphone Array Impulse Responses (MAIR), St Paul's Hall, Huddersfield | Hyunkook Lee and Connor Millns, Applied Psychoacoustics Lab, University of Huddersfield | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | [recordings](https://github.com/APL-Huddersfield/MAIR-Library-and-Renderer) | the hall around the newer music; resampled, trimmed, filtered and laid over the instruments |
| VocalSet 1.0 | Julia Wilkins, Prem Seetharaman, Alison Wahl, Bryan Pardo | CC BY 4.0 | zenodo.org/records/1193957 | the wordless choir, cut and layered |
| Chatterbox Multilingual and Chatterbox VC | Resemble AI | MIT | [code](https://github.com/resemble-ai/chatterbox), [weights](https://huggingface.co/ResembleAI/chatterbox) | Army and player voices, conversion between synthetic voices with the built-in watermark |
| VoxCPM2 | OpenBMB | Apache 2.0 | [code](https://github.com/OpenBMB/VoxCPM), [weights](https://huggingface.co/openbmb/VoxCPM2), [MLX conversion](https://huggingface.co/mlx-community/VoxCPM2-bf16) | Directed dialogue and player calls |
| Qwen3-TTS 12Hz 1.7B VoiceDesign | Qwen team | Apache 2.0 | [code](https://github.com/QwenLM/Qwen3-TTS), [weights](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign), [MLX conversion](https://huggingface.co/mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-8bit) | Invented speakers, dialogue and individual shouts for the army |
| MLX Audio | Prince Canuma and contributors | MIT | [code](https://github.com/Blaizzy/mlx-audio) | Local inference for VoxCPM2 and Qwen3-TTS |
| Maya-1 | Maya Research | Apache 2.0 | [model and example](https://huggingface.co/maya-research/maya1) | Speech audition candidate |
| SNAC | Hubert Siuzdak | MIT | [code](https://github.com/hubertsiuzdak/snac), [weights](https://huggingface.co/hubertsiuzdak/snac_24khz) | Decoder for the Maya-1 audition |
| Kokoro 82M | hexgrad | Apache 2.0 | huggingface.co/hexgrad/Kokoro-82M | Synthetic reference speakers and earlier dialogue |
| kokoro-onnx | thewh1teagle | MIT | github.com/thewh1teagle/kokoro-onnx | the same model for machines without a graphics chip |
| Whisper small.en | OpenAI, converted by k2-fsa (sherpa-onnx, Apache 2.0) | MIT | github.com/k2-fsa/sherpa-onnx | listens to the voices and throws out what it does not understand; nothing of it is in the game |

## Made here

Made by our own scripts from noise and struck bodies, with no recording in them, CC0 1.0: everything in `sfx/acts.py` (hands, blades, doors, slides, water, and the big pieces that come down), `sfx/places.py` (what each mission is remembered by, and the blows of a big moment), `sfx/calls.py` (whistles, a hand bell and a horn that goes away), `sfx/scenes.py` (the film scenes), `sfx/tells.py` (what the bosses announce), `sfx/signals.py` (bells, the hall and the lake, the scoreboard, dam, wave and bridge), `sfx/detail.py` (saws, keys, seats, telephones, oars, a lift and other small things), `sfx/life.py` (snores, a chest that is carried, a small tune, a wedge, a pipe, a dryer, telephones; every tune in it was written for this game), `sfx/under.py` (one's own body under water: arms, bubbles, a chest that asks, and the first breath afterwards), `sfx/blaze.py` (a library that burns, and the bell that falls through it), `sfx/touch.py` (cracking walls, rubble, magazines, drawn guns), `sfx/siege.py` (the siege tower) and `sfx/ranks.py` (the far crowd, the ranks and their drum; the voices are computed, nobody was recorded or copied).

## Single recordings

From FSD50K (Fonseca et al.), a collection of clips from freesound.org. All were edited.

| Recording | By | Licence | Used in |
|---|---|---|---|
| [neck_crack.wav](https://freesound.org/s/21914/) | Halleck | CC BY 3.0 | bone |
| [horse snort 2.wav](https://freesound.org/s/32043/) | ERH | CC BY 3.0 | boss.champion, horse.snort |
| [20070325.kite.mono.wav](https://freesound.org/s/33194/) | dobroide | CC BY 3.0 | warn.falconer |
| [Grinching door in a Cathedral.flac](https://freesound.org/s/35501/) | micndom | CC BY 3.0 | bow.draw, collapse.start, crossbow.wind, film.rustle and more |
| [Pas dans la boue 2.aif](https://freesound.org/s/36362/) | roubignolle | CC BY 3.0 | blood, foot.concrete, hit.flesh, imp.concrete |
| [20070918.galloping.horse.wav](https://freesound.org/s/41180/) | dobroide | CC BY 3.0 | hoof.grass |
| [male-fight01.ogg](https://freesound.org/s/44261/) | Erdie | CC BY 3.0 | battle cry, mass.break, mass.wait, special.mob and more |
| [fuse_burning_48khz.wav](https://freesound.org/s/45650/) | elonen | CC0 1.0 | fuse |
| [carstart.wav](https://freesound.org/s/46918/) | jessestephens | CC0 1.0 | engine.start |
| [Metal Door Slam_SoundSmith.wav](https://freesound.org/s/48980/) | Lunardrive | CC0 1.0 | light.clunk |
| [rain_session_27sec_2007.wav](https://freesound.org/s/50061/) | vibe_crc | CC0 1.0 | rain.open |
| [Sounds For Earthquakes - Kitchen Utilery 2 Metal.wav](https://freesound.org/s/51105/) | RutgerMuller | CC0 1.0 | blast.grenade, boss.quartermaster, break.masonry, car.hit and more |
| [BusIdling.wav](https://freesound.org/s/51834/) | timdrussell | CC BY 3.0 | engine.bus.idle |
| [14May2008ClosestLightningStrike.mp3](https://freesound.org/s/53505/) | csengeri | CC BY 3.0 | thunder.close |
| [church_bell.wav](https://freesound.org/s/55044/) | suonidigenova | CC0 1.0 | bell.church |
| [FootstepsCarpet.wav](https://freesound.org/s/68685/) | mikaelfernstrom | CC BY 3.0 | foot.concrete |
| [CellPhoneVibrate.aif](https://freesound.org/s/69585/) | JamesOC | CC0 1.0 | film.buzz |
| [ns_footstepsWood.wav](https://freesound.org/s/71925/) | cmusounddesign | CC BY 3.0 | foot.wood |
| [FP_Footsteps_Boots_Concrete_Floor.wav](https://freesound.org/s/72030/) | cmusounddesign | CC BY 3.0 | foot.concrete |
| [Run basement 01.wav](https://freesound.org/s/73101/) | LG | CC BY 3.0 | foot.concrete |
| [Run basement 03.wav](https://freesound.org/s/73103/) | LG | CC BY 3.0 | foot.tile |
| [Run basement 06.wav](https://freesound.org/s/73106/) | LG | CC BY 3.0 | foot.concrete |
| [Run basement 07.wav](https://freesound.org/s/73107/) | LG | CC BY 3.0 | foot.tile |
| [Ropeswoosh 1.wav](https://freesound.org/s/77936/) | Benboncan | CC BY 3.0 | warn.netter |
| [Ropeswoosh 2.wav](https://freesound.org/s/77937/) | Benboncan | CC BY 3.0 | warn.netter |
| [Ropeswoosh 3.wav](https://freesound.org/s/77938/) | Benboncan | CC BY 3.0 | warn.netter |
| [Ropeswoosh 5.wav](https://freesound.org/s/78249/) | Benboncan | CC BY 3.0 | warn.netter |
| [Explosion2.wav](https://freesound.org/s/80401/) | steveygos93 | CC BY 3.0 | blast.grenade |
| [Bottle, Breaking.wav](https://freesound.org/s/84702/) | cmusounddesign | CC BY 3.0 | blast.firePot, break.glass, break.masonry, imp.concrete |
| [male scream.aif](https://freesound.org/s/85554/) | MAJ061785 | CC BY 3.0 | cry of pain, hook.caught, kick.fall, mass.break and more |
| [walk-mud01.wav](https://freesound.org/s/85604/) | JanKoehl | CC BY 3.0 | foot.concrete |
| [Bus Step Lowering FS.wav](https://freesound.org/s/87316/) | Sailor55 | CC BY 3.0 | bus.air |
| [Scream_Male_MidDistance_Outdoors.wav](https://freesound.org/s/90790/) | kMoon | CC BY 3.0 | cry of pain, hook.caught, kick.fall, mass.break and more |
| [fotsteg i djupsnö 1.wav](https://freesound.org/s/94322/) | Ryding | CC0 1.0 | foot.concrete |
| [Roar of the crowd.wav](https://freesound.org/s/99966/) | CGEffex | CC BY 3.0 | crowd.murmur.small |
| [20100711.worldcup.02.oh!.wav](https://freesound.org/s/101310/) | dobroide | CC BY 3.0 | mass.groan |
| [20100711.worldcup.04.oh!.wav](https://freesound.org/s/101312/) | dobroide | CC BY 3.0 | mass.groan |
| [20100711.worldcup.07.oh!.wav](https://freesound.org/s/101315/) | dobroide | CC BY 3.0 | mass.groan |
| [20101031.yell.wav](https://freesound.org/s/108049/) | dobroide | CC BY 3.0 | battle cry, mass.break, mass.wait, special.mob and more |
| [wood breaking.aiff](https://freesound.org/s/109359/) | SoundCollectah | CC0 1.0 | blade.clash, break.masonry, imp.concrete, shelf.fall and more |
| [kl_ex1bb.wav](https://freesound.org/s/113747/) | Klerrp | CC0 1.0 | blast.grenade |
| [chairsqueak.wav](https://freesound.org/s/117289/) | Alexsani | CC0 1.0 | chairs |
| [cell_scream5.aif](https://freesound.org/s/125130/) | thanvannispen | CC BY 3.0 | cry of pain, hook.caught, kick.fall, mass.break and more |
| [CarStartSkidCrash.wav](https://freesound.org/s/131385/) | musicmasta1 | CC0 1.0 | tire.skid |
| [Tearing_rotten_wood_6a.wav](https://freesound.org/s/132408/) | AlienXXX | CC BY 3.0 | blade.clash, break.masonry, crush, shelf.fall and more |
| [Tearing_rotten_wood_5.wav](https://freesound.org/s/132411/) | AlienXXX | CC BY 3.0 | break.masonry, treb.crank |
| [thump (on carpet)](https://freesound.org/s/133282/) | animationIsaac | CC0 1.0 | body.fall |
| [Light Rain on a Wooden Deck Loop](https://freesound.org/s/136690/) | D W | CC BY 3.0 | rain.open |
| [Stairs.wav](https://freesound.org/s/138462/) | campl | CC BY 3.0 | foot.wood |
| [Ringing a Hand Bell.wav](https://freesound.org/s/140150/) | Tewkesound | CC BY 3.0 | special.bell |
| [barkGrowl.wav](https://freesound.org/s/142641/) | GB01 | CC BY 3.0 | dog.bark, dog.growl |
| [Knock_3b.wav](https://freesound.org/s/144946/) | Adam_N | CC0 1.0 | chairs |
| [Effect-LeatherSqueak-003.wav](https://freesound.org/s/145032/) | D W | CC BY 3.0 | bow.draw, horse.harness, move.pilgrims.few, warn.hornblower and more, tack |
| [Elvis Battle Cry 1](https://freesound.org/s/157018/) | Slave2theLight | CC BY 3.0 | battle cry, mass.break, mass.wait, special.mob and more |
| [Shell_.22_Remington_02.wav](https://freesound.org/s/158991/) | CGEffex | CC BY 3.0 | pickup.ammo, shell.brass |
| [Shell_.30-06_Winchester_01.wav](https://freesound.org/s/158993/) | CGEffex | CC BY 3.0 | pickup.ammo, shell.brass |
| [Shell_.22_Remington_05.wav](https://freesound.org/s/158995/) | CGEffex | CC BY 3.0 | pickup.ammo, shell.brass |
| [Shell_9mm_luger_06.wav](https://freesound.org/s/159002/) | CGEffex | CC BY 3.0 | pickup.ammo, shell.brass |
| [Shell_9mm_luger_02.wav](https://freesound.org/s/159003/) | CGEffex | CC BY 3.0 | pickup.ammo, shell.brass |
| [Shell_9mm_luger_04.wav](https://freesound.org/s/159005/) | CGEffex | CC BY 3.0 | pickup.ammo, shell.brass |
| [Shell_9mm_luger_03.wav](https://freesound.org/s/159008/) | CGEffex | CC BY 3.0 | pickup.ammo, shell.brass |
| [CHAIR,_WOODEN_SQUEAKS2.wav](https://freesound.org/s/159645/) | rightpurdy | CC0 1.0 | chairs |
| [Howitzer Artillery Gun Shot Sound Effect 02](https://freesound.org/s/161342/) | qubodup | CC0 1.0 | blast.grenade |
| [Railgun - Extremely LOUD Cannon](https://freesound.org/s/162260/) | qubodup | CC0 1.0 | blast.grenade |
| [yell 2.wav](https://freesound.org/s/163728/) | Corsica_S | CC BY 3.0 | battle cry, mass.break, mass.wait, special.mob and more |
| [Nighthawk swoosh 1.aif](https://freesound.org/s/164201/) | Danjocross | CC0 1.0 | falcon.stoop |
| [hippodrome.horses back to stables.wav](https://freesound.org/s/166099/) | Zabuhailo | CC BY 3.0 | horse.gallop.road |
| [Gravel climbing](https://freesound.org/s/169547/) | jorickhoofd | CC BY 3.0 | blast.grenade, break.masonry, imp.concrete, warn.sapper |
| [church bell](https://freesound.org/s/172550/) | Yoram | CC BY 3.0 | bell.church |
| [RippingCloth2.wav](https://freesound.org/s/172624/) | FrogPrince79 | CC0 1.0 | warn.surgeon |
| [RippingCloth1.wav](https://freesound.org/s/172625/) | FrogPrince79 | CC0 1.0 | hook.caught |
| [MITSUBISHI IMIEV electric car HORN SHORT.wav](https://freesound.org/s/174841/) | jakobthiesen | CC BY 3.0 | car.horn |
| [Horse Galloping.wav](https://freesound.org/s/175356/) | Max_Headroom | CC0 1.0 | horse.gallop.road |
| [double breath.wav](https://freesound.org/s/176913/) | mickmon | CC0 1.0 | faint.off |
| [Male Death Scream](https://freesound.org/s/178313/) | EagleClaw | CC0 1.0 | cry of pain, hook.caught, kick.fall, mass.break and more |
| [Screams of Frustration](https://freesound.org/s/178410/) | jorickhoofd | CC BY 3.0 | cry of pain, hook.caught, kick.fall, mass.break and more |
| [Horse Clip Clopping Downhill (stereo)](https://freesound.org/s/182504/) | swiftoid | CC0 1.0 | boss.champion, horse.gallop.road, move.pilgrims.few, hoof.road, hoof.stone |
| [Wood Crack 1](https://freesound.org/s/183453/) | corkscr3w | CC0 1.0 | blade.clash, break.masonry, imp.concrete, treb.crank |
| [HWY-I90.wav](https://freesound.org/s/184609/) | davenatale | CC0 1.0 | film.call.1 |
| [cannon_boom2.wav](https://freesound.org/s/186929/) | ReadeOnly | CC0 1.0 | blast.grenade |
| [engine3_idle_loop.wav](https://freesound.org/s/186940/) | ReadeOnly | CC0 1.0 | engine.pickup.idle |
| [crackle2.wav](https://freesound.org/s/190075/) | tran5ient | CC0 1.0 | fire.small |
| [WALLA Ballpark Cheer Short Foul](https://freesound.org/s/191916/) | AshFox | CC BY 3.0 | crowd.murmur.small |
| [Four_Voices_Whispering_5.wav](https://freesound.org/s/193808/) | geoneo0 | CC0 1.0 | boss.archivist |
| [WalkNear1.wav](https://freesound.org/s/195458/) | phenoxy | CC BY 3.0 | foot.concrete |
| [rushcrapcrowd.wav](https://freesound.org/s/196310/) | NoiseCollector | CC BY 3.0 | crowd.murmur.small |
| [Horse Gallop - Loopable.mp3](https://freesound.org/s/197212/) | HebronTheatre | CC0 1.0 | hoof.road |
| [breathing](https://freesound.org/s/202271/) | dragdark | CC0 1.0 | breath.out |
| [Impacts_Splatter_Pineapple_001.wav](https://freesound.org/s/204026/) | duckduckpony | CC BY 3.0 | hit.flesh, imp.flesh |
| [Metal_BeltBuckle_Jingle_003.wav](https://freesound.org/s/204045/) | duckduckpony | CC BY 3.0 | move.pilgrims.few, warn.looter |
| [glass10.flac](https://freesound.org/s/204134/) | Craxic | CC BY 3.0 | imp.concrete, light.break |
| [yelling2.wav](https://freesound.org/s/205740/) | SamKolber | CC BY 3.0 | battle cry, mass.break, mass.wait, special.mob and more |
| [footsteps staircase carpet](https://freesound.org/s/205749/) | Yuval | CC0 1.0 | foot.carpet |
| [Drop Coins 2](https://freesound.org/s/211454/) | FlatHill | CC0 1.0 | warn.surgeon |
| [walking on the earth.mp3](https://freesound.org/s/213307/) | Taira Komori | CC BY 3.0 | foot.gravel |
| [HQ Flamethrower - Burning](https://freesound.org/s/214456/) | Quaker540 | CC0 1.0 | blast.firePot |
| [Coins H4N mic.mp3](https://freesound.org/s/214510/) | forrisday | CC BY 3.0 | boss.quartermaster |
| [The Big Speak (5) Cupboard](https://freesound.org/s/214877/) | Fantozzi | CC0 1.0 | ladder.set, shelf.creak, tone.library |
| [The Big Squeek (9) Wooden Wheelchair](https://freesound.org/s/214879/) | Fantozzi | CC0 1.0 | chair.roll |
| [ShoesWalkCarpet01.wav](https://freesound.org/s/217901/) | Otakua | CC BY 3.0 | foot.concrete, move.pilgrims.few |
| [human grunts 2](https://freesound.org/s/218894/) | Halgrimm | CC0 1.0 | two cries of pain |
| [human grunts 3](https://freesound.org/s/218895/) | Halgrimm | CC0 1.0 | porter.throw |
| [Steampunk Crossbow Shot 3](https://freesound.org/s/219455/) | qubodup | CC BY 3.0 | crossbow.loose |
| [Steampunk Crossbow Shot 1](https://freesound.org/s/219457/) | qubodup | CC BY 3.0 | crossbow.loose |
| [screaming_male_painII.mp3](https://freesound.org/s/220289/) | GabrielaUPF | CC BY 3.0 | cry of pain, hook.caught, kick.fall, mass.break and more |
| [screaming_male_painIII.mp3](https://freesound.org/s/220293/) | GabrielaUPF | CC BY 3.0 | cry of pain, hook.caught, kick.fall, mass.break and more |
| [Scream 06.wav](https://freesound.org/s/220368/) | AlSarcoli007 | CC BY 3.0 | cry of pain, hook.caught, kick.fall, mass.break and more |
| [Scream 02](https://freesound.org/s/220619/) | adriancalzon | CC BY 3.0 | cry of pain, hook.caught, kick.fall, mass.break and more |
| [Footstep Drag Indoors .wav](https://freesound.org/s/221650/) | abbahoot | CC0 1.0 | move.pilgrims.few, warn.surgeon |
| [Crit.mp3](https://freesound.org/s/222672/) | Mir_Francs | CC0 1.0 | battle cry, mass.break, mass.wait, special.mob and more |
| [Indoor stairway footsteps](https://freesound.org/s/232567/) | mario81 | CC0 1.0 | foot.concrete |
| [Corriendo en escaleras de metal.wav](https://freesound.org/s/232664/) | renatofarabeuf | CC BY 3.0 | foot.concrete |
| [Balloon_Creak_Long_Twist_7.wav](https://freesound.org/s/234202/) | Terhen | CC BY 3.0 | treb.crank |
| [Bicycle Pump - Metal - Squeak 03.wav](https://freesound.org/s/236874/) | Phi_Sound | CC BY 3.0 | warn.siphoneer |
| [Football Crowd - Near Miss ooh - Southampton Vs Hull at Saint Mary's S](https://freesound.org/s/237683/) | Quistard | CC BY 3.0 | crowd.murmur.small |
| [Work indoor demolition:destruction impact cement:concrete, 1m perspect](https://freesound.org/s/238764/) | gaby7129 | CC BY 3.0 | blast.grenade, break.masonry |
| [Scream.wav](https://freesound.org/s/249791/) | FngerSounds | CC0 1.0 | cry of pain, hook.caught, kick.fall, mass.break and more |
| [Battlecry.wav](https://freesound.org/s/249807/) | spookymodem | CC0 1.0 | battle cry, mass.break, mass.wait, special.mob and more |
| [CrowdShout.wav](https://freesound.org/s/250936/) | edwar64896 | CC BY 3.0 | crowd.murmur.small |
| [Freeway Traffic](https://freesound.org/s/251960/) | cliftonmcarlson | CC0 1.0 | film.call.1 |
| [church bell.WAV](https://freesound.org/s/252789/) | DisasterServices | CC0 1.0 | bell.church |
| [Snapping sticks and branches 03](https://freesound.org/s/257094/) | Jagadamba | CC BY 3.0 | arrow.pass, imp.concrete |
| [Paper.aif - GoSoundtrack](https://freesound.org/s/257828/) | GoSoundtrack | CC BY 3.0 | scriptorium |
| [Bones Crack.wav](https://freesound.org/s/257926/) | Kane53126 | CC0 1.0 | bone, crush, knife.stab |
| [footsteps over dry leaves .WAV](https://freesound.org/s/259697/) | jesusXXX | CC0 1.0 | foot.grass |
| [Indoor adult murmur, large group.wav](https://freesound.org/s/260123/) | SpliceSound | CC0 1.0 | mass.wait |
| [Tearing fabric 2](https://freesound.org/s/261393/) | JakLocke | CC BY 3.0 | hook.caught |
| [Explosion_002.mp3](https://freesound.org/s/268556/) | cydon | CC0 1.0 | blast.grenade |
| [Rain.wav](https://freesound.org/s/274877/) | ivolipa | CC0 1.0 | rain.open |
| [Horse Breathing.wav](https://freesound.org/s/275388/) | metaepitome | CC0 1.0 | horse.breath |
| [Water_Paddle_med_017.wav](https://freesound.org/s/316579/) | EpicWizard | CC0 1.0 | imp.concrete, lake |
| [angry mob loop.aiff](https://freesound.org/s/316640/) | benjaminharveydesign | CC0 1.0 | crowd.murmur.small |
| [River_Rapid_Vinstrommen_3.wav](https://freesound.org/s/320028/) | alex@vsi.tv | CC BY 3.0 | river.fast |
| [Breaking glass](https://freesound.org/s/321139/) | jsbarrett | CC0 1.0 | break.masonry, imp.concrete |
| [Footsteps with Concrete and Gravel](https://freesound.org/s/321543/) | Alhoon | CC0 1.0 | boss.quartermaster, foot.concrete, move.pilgrims.few |
| [15Y08M20_Herd_Of_Horses 01 Mixdown 1.wav](https://freesound.org/s/321692/) | n_audioman | CC BY 3.0 | horse.gallop.road |
| [Footsteps_In_Gravel.wav](https://freesound.org/s/321847/) | n_audioman | CC BY 3.0 | foot.concrete, move.pilgrims.few, tire.gravel, warn.climber |
| [Horse Running By In Dirt 03  (Compressed).WAV](https://freesound.org/s/321940/) | n_audioman | CC BY 3.0 | horse.gallop.road |
| [Harse Gallop Loop2.wav](https://freesound.org/s/322522/) | DeadxCreed | CC0 1.0 | hoof.grass |
| [Battle Cry 5](https://freesound.org/s/323083/) | LiamG_SFX | CC BY 3.0 | battle cry, mass.break, mass.wait, special.mob and more |
| [Battle Cry 6](https://freesound.org/s/323084/) | LiamG_SFX | CC BY 3.0 | battle cry, mass.break, mass.wait, special.mob and more |
| [Tearing pages out of a book OWI.wav](https://freesound.org/s/327519/) | DavidFrbr | CC0 1.0 | boss.archivist |
| [Footsteps, Puddles, A.wav](https://freesound.org/s/328168/) | InspectorJ | CC BY 3.0 | foot.concrete, splash.big |
| [Crowd Woos.wav](https://freesound.org/s/329331/) | xtrgamr | CC BY 3.0 | mass.groan |
| [Walking_Grass.wav](https://freesound.org/s/335176/) | jorgepotter | CC0 1.0 | foot.grass |
| [Waterfall, Large, A.wav](https://freesound.org/s/335992/) | InspectorJ | CC BY 3.0 | torrent |
| [Train Passing, Right to Left, A.wav](https://freesound.org/s/336332/) | InspectorJ | CC BY 3.0 | train.pass |
| [BS_Hit_7.wav](https://freesound.org/s/337366/) | eardeer | CC BY 3.0 | blade.clash, imp.concrete |
| [BS_Hit_27.wav](https://freesound.org/s/337375/) | eardeer | CC BY 3.0 | blade.clash, imp.concrete |
| [BS_Scrape_2.wav](https://freesound.org/s/337399/) | eardeer | CC BY 3.0 | warn.hookman |
| [Successive Small Thumps.wav](https://freesound.org/s/338211/) | Insultingspy | CC0 1.0 | body.fall |
| [Ambience_Walla_Vasaloppsrestaurangen.wav](https://freesound.org/s/338964/) | Ryding | CC BY 3.0 | crowd.murmur.small, move.pilgrims.few, move.pilgrims.many |
| [FOOTSTEPS_005.wav](https://freesound.org/s/340454/) | rollingmill | CC0 1.0 | foot.concrete |
| [Scrap_Metal_Rummaging_4.wav](https://freesound.org/s/340579/) | mickyman5000 | CC0 1.0 | blast.grenade, pickup.gun, plate.fall, plate.move |
| [Steel_Disk_Scrape_3.wav](https://freesound.org/s/340606/) | mickyman5000 | CC0 1.0 | warn.hookman |
| [Rain.wav](https://freesound.org/s/341802/) | TiesWijnen | CC BY 3.0 | rain.open |
| [SCREAMAH.wav](https://freesound.org/s/343954/) | Reitanna | CC0 1.0 | cry of pain, hook.caught, kick.fall, mass.break and more |
| [cracky ah.wav](https://freesound.org/s/344028/) | Reitanna | CC0 1.0 | cry of pain, hook.caught, kick.fall, mass.break and more |
| [Car Crash_EXT.wav](https://freesound.org/s/346299/) | PauliusI | CC0 1.0 | car.hit |
| [horse's whinny](https://freesound.org/s/347036/) | Kubuzz | CC0 1.0 | horse.neigh |
| [Lasia rikki, ikkunalasi / Glass break, window panes break on the floor](https://freesound.org/s/348106/) | YleArkisto | CC BY 3.0 | break.masonry, imp.concrete |
| [PUNCH-BOXING-02.wav](https://freesound.org/s/348243/) | newagesoup | CC0 1.0 | imp.flesh |
| [larger_waterfall.WAV](https://freesound.org/s/349441/) | snarkhart52 | CC BY 3.0 | dam.break, torrent |
| [Explosion](https://freesound.org/s/353928/) | frolickingdp1 | CC0 1.0 | blast.grenade |
| [Crowd5.wav](https://freesound.org/s/354057/) | eeease | CC0 1.0 | mass.wait |
| [Crowd4.wav](https://freesound.org/s/354058/) | eeease | CC0 1.0 | mass.wait |
| [splat2.ogg](https://freesound.org/s/361030/) | gprosser | CC0 1.0 | arrow.flesh, blade.hit, blood, bone and more |
| [Water_creek_fast_SilverFalls_May2016.aiff](https://freesound.org/s/361309/) | marcuspun | CC0 1.0 | river |
| [Run_upstairs_walk_into_my_bedroom.wav](https://freesound.org/s/361497/) | AlienXXX | CC BY 3.0 | foot.wood |
| [Dog Bark.wav](https://freesound.org/s/364662/) | TOC1 | CC0 1.0 | dog.bark |
| [Huge Explosion Part 3 - Long Crash](https://freesound.org/s/366086/) | benjaminharveydesign | CC0 1.0 | blast.boulder, break.masonry, dam.break |
| [Explosion with Debris.wav](https://freesound.org/s/367622/) | FxKid2 | CC0 1.0 | blast.grenade, break.masonry |
| [Cell phone vibrate, on table hard surface.wav](https://freesound.org/s/369839/) | SpliceSound | CC0 1.0 | film.buzz |
| [stepping on crunchy grass.wav](https://freesound.org/s/370931/) | sjturia | CC BY 3.0 | foot.grass |
| [Squeaking Chair.wav](https://freesound.org/s/371023/) | theshuggie | CC0 1.0 | chairs |
| [F4_clothes in the wind.mp3](https://freesound.org/s/371717/) | Iamgiorgio | CC0 1.0 | cloth.snap |
| [161229-Farm-Insects-Sounds-Bali.mp3](https://freesound.org/s/371880/) | Oxlaey | CC0 1.0 | night.crickets |
| [destruction of bottle.wav](https://freesound.org/s/378285/) | 13GPanska_Langerova_Lucie | CC0 1.0 | throw.bottle |
| [tearing canvas.wav](https://freesound.org/s/378297/) | 13GPanska_Langerova_Lucie | CC0 1.0 | hook.caught |
| [broken_glass.wav](https://freesound.org/s/378321/) | 13F_Panska_Tlolkova_Matilda | CC0 1.0 | throw.bottle |
| [walking in the deep snow](https://freesound.org/s/379212/) | 13F_Panska_Petruzelova_Anna | CC0 1.0 | foot.concrete, imp.concrete |
| [Rabbit Thump on Soil](https://freesound.org/s/386007/) | kessir | CC0 1.0 | body.fall |
| [Anvil - Lokomo 125 kg - Hammer on 16mm steel 1 time](https://freesound.org/s/386108/) | ldezem | CC0 1.0 | imp.concrete, move.pilgrims.few, warn.sapper |
| [Ratchet - Vlc - Tighten 4](https://freesound.org/s/386202/) | ldezem | CC0 1.0 | crossbow.wind |
| [Ratchet - Stahlwille - Tighten 1](https://freesound.org/s/386206/) | ldezem | CC0 1.0 | crossbow.wind |
| [Ratchet - Stahlwille - Tighten 1 short](https://freesound.org/s/386207/) | ldezem | CC0 1.0 | warn.siphoneer |
| [Ratchet drill - Unbranded - Tighten](https://freesound.org/s/386208/) | ldezem | CC0 1.0 | crossbow.wind |
| [Steel - Chain drop](https://freesound.org/s/386213/) | ldezem | CC0 1.0 | chain |
| [Steel - Combination drop short](https://freesound.org/s/386218/) | ldezem | CC0 1.0 | chain, pickup.ammo |
| [breathing_heavy.wav](https://freesound.org/s/386530/) | GlennM | CC BY 3.0 | boss.king, faint.off, player.breath |
| [Closing a car door](https://freesound.org/s/387195/) | Eelke | CC BY 3.0 | car.door |
| [Dart-Thud-1](https://freesound.org/s/387478/) | CosmicEmbers | CC BY 3.0 | arrow.pass |
| [Dart Thud 3](https://freesound.org/s/387479/) | CosmicEmbers | CC BY 3.0 | arrow.pass |
| [Car engine running 1](https://freesound.org/s/387671/) | Jagadamba | CC BY 3.0 | engine.start |
| [Dogs barking 4](https://freesound.org/s/387683/) | Jagadamba | CC BY 3.0 | film.dogs.near |
| [Dogs barking 1](https://freesound.org/s/387686/) | Jagadamba | CC BY 3.0 | dog.yelp, film.dogs.near, special.dogs |
| [Dogs barking 7](https://freesound.org/s/387688/) | Jagadamba | CC BY 3.0 | film.dogs.near |
| [Dogs barking 5](https://freesound.org/s/387690/) | Jagadamba | CC BY 3.0 | film.dogs.near |
| [Keys rattling jingling](https://freesound.org/s/387714/) | Jagadamba | CC BY 3.0 | warn.censer |
| [Pencil Drawing on Paper - Closer Aspect](https://freesound.org/s/387927/) | rylandbrooks | CC0 1.0 | boss.archivist |
| [Car Door Open and Close 01.wav](https://freesound.org/s/387983/) | DCPoke | CC0 1.0 | car.door |
| [Explosion.wav](https://freesound.org/s/388329/) | morganpurkis | CC0 1.0 | blast.grenade |
| [Horse and Carriage.mp3](https://freesound.org/s/388391/) | maadmacs | CC0 1.0 | hoof.road, hoof.stone |
| [Footsteps.wav](https://freesound.org/s/388504/) | singingmonk02 | CC0 1.0 | foot.concrete |
| [Tiny Hammer on Stone.wav](https://freesound.org/s/389692/) | meggiepie | CC0 1.0 | pick, special.fuse |
| [Heavy Knock on Door.wav](https://freesound.org/s/389798/) | krnash | CC0 1.0 | chairs, falcon.call, knock, pen.drop and more |
| [PenWrite01.wav](https://freesound.org/s/390826/) | nickyg11p | CC0 1.0 | quill |
| [Cry of fear - Man.wav](https://freesound.org/s/391362/) | guamorims | CC0 1.0 | cry of pain, hook.caught, kick.fall, mass.break and more |
| [crows squawking](https://freesound.org/s/391841/) | LimitSnap_Creations | CC0 1.0 | crow |
| [METAL SFX & FOLEY, Long light Screeching metal scrapes on stone.wav](https://freesound.org/s/392055/) | Alexbuk | CC0 1.0 | warn.hookman |
| [Suspiro.wav](https://freesound.org/s/392507/) | JuanD20 | CC0 1.0 | faint.off |
| [birds.wav](https://freesound.org/s/392635/) | romabelenya | CC0 1.0 | birds.dawn |
| [20170520 Kijjaz - Chihuahua Dog Growling.wav](https://freesound.org/s/393573/) | kijjaz | CC0 1.0 | dog.growl |
| [Multi- Swish](https://freesound.org/s/394103/) | deleted_user_6479820 | CC0 1.0 | bow.loose, crossbow.loose, volley.loose |
| [inhale](https://freesound.org/s/394732/) | inseedee | CC0 1.0 | breath.in |
| [tlf-walking_running_gravel_01.wav](https://freesound.org/s/394856/) | islandan | CC0 1.0 | foot.dirt |
| [tlf-walking_running_gravel_03.wav](https://freesound.org/s/394858/) | islandan | CC0 1.0 | foot.dirt |
| [tlf-walking_running_gravel_02.wav](https://freesound.org/s/394859/) | islandan | CC0 1.0 | foot.gravel |
| [cricketsDSC741.wav](https://freesound.org/s/395207/) | AGC66 | CC0 1.0 | night.crickets |
| [ClothingEquip.mp3](https://freesound.org/s/396429/) | SoundEffEcks | CC0 1.0 | body.fall, drag.loop, drop.helmet, film.rustle and more, tack, duck |
| [Male Death 2](https://freesound.org/s/396799/) | scorpion67890 | CC0 1.0 | cry of pain, hook.caught, kick.fall, mass.break and more |
| [Writing on paper](https://freesound.org/s/396879/) | pugaeme | CC BY 3.0 | pick, quill |
| [Flamethrower](https://freesound.org/s/396890/) | pugaeme | CC BY 3.0 | siphon.fire |
| [Steam.wav](https://freesound.org/s/398077/) | SukritSen | CC0 1.0 | steam |
| [ponies.wav.wav](https://freesound.org/s/398091/) | gipsi | CC0 1.0 | horse.neigh |
| [Pencil, Writing, Close, A.wav](https://freesound.org/s/398271/) | InspectorJ | CC BY 3.0 | scriptorium |
| [owl.wav](https://freesound.org/s/398734/) | Anthousai | CC0 1.0 | owl |
| [creak - front door 03.wav](https://freesound.org/s/398746/) | Anthousai | CC0 1.0 | treb.crank |
| [151920_carroll27_exhale_mono.aif](https://freesound.org/s/398944/) | carroll27 | CC0 1.0 | breath.out |
| [Male grunt.MP3](https://freesound.org/s/399626/) | SoundsForHim | CC0 1.0 | cry of pain, hook.caught, kick.fall, mass.break and more |
| [Natural Metal Coin Sound 1.wav](https://freesound.org/s/400115/) | shnur_ | CC0 1.0 | coins, falcon.call |
| [Natural Metal Coin Sound 5.wav](https://freesound.org/s/400116/) | shnur_ | CC0 1.0 | coins, falcon.call |
| [thud_me.wav](https://freesound.org/s/400188/) | opriema | CC0 1.0 | body.fall |
| [Squeaking](https://freesound.org/s/400385/) | ziglover | CC0 1.0 | chair.roll |
| [oheň_v_lese_v_noci-flame_in_night_in_woods.wav](https://freesound.org/s/400407/) | speedyrce | CC0 1.0 | fire.small |
| [oheň kamna.wav](https://freesound.org/s/400414/) | speedyrce | CC0 1.0 | fire.small |
| [HORSE BLOWS FARM AMBIANCE.wav](https://freesound.org/s/400702/) | ohmypro | CC0 1.0 | horse.snort |
| [metallic thumps.wav](https://freesound.org/s/400866/) | eardeer | CC0 1.0 | break.masonry, car.hit, crush, horse.fall and more |
| [Bottle Smash](https://freesound.org/s/401619/) | Roxis_Boy | CC0 1.0 | imp.concrete |
| [Car Keys Rattling](https://freesound.org/s/402298/) | ertoeihf | CC0 1.0 | pickup.gun |
| [Warcry Yarghh! - British Male](https://freesound.org/s/402645/) | theuncertainman | CC BY 3.0 | battle cry, mass.break, mass.wait, special.mob and more |
| [Horsewagon steady wheel.wav](https://freesound.org/s/403159/) | lefthandwinnie | CC BY 3.0 | cart.roll |
| [Footstep_Tile.wav](https://freesound.org/s/403167/) | FallujahQc | CC BY 3.0 | foot.concrete |
| [Door_Hinge03.flac](https://freesound.org/s/403353/) | corpocracy | CC BY 3.0 | move.pilgrims.few, shelf.creak |
| [Carr_alarm.wav](https://freesound.org/s/403430/) | anez | CC BY 3.0 | alarm.car |
| [Male grunts and groans](https://freesound.org/s/404327/) | pfranzen | CC BY 3.0 | cry of pain, hook.caught, kick.fall, mass.break and more |
| [WoodType_1_Footstep_LeatherBoot.wav](https://freesound.org/s/405112/) | monte32 | CC0 1.0 | foot.concrete |
| [water - ice - cooler - dropping a chunk of ice into cooler 01.wav](https://freesound.org/s/406073/) | Anthousai | CC0 1.0 | imp.concrete, splash.big |
| [hit - wooden 04.wav](https://freesound.org/s/406270/) | Anthousai | CC0 1.0 | arrow.pass, blade.clash, boss.quartermaster, imp.concrete and more |
| [hit - wooden 03.wav](https://freesound.org/s/406271/) | Anthousai | CC0 1.0 | blade.clash, boss.quartermaster, film.take, imp.concrete and more |
| [hit - wooden 02.wav](https://freesound.org/s/406272/) | Anthousai | CC0 1.0 | blade.clash, boss.quartermaster, imp.concrete, move.pilgrims.few and more |
| [hit - wooden 01.wav](https://freesound.org/s/406273/) | Anthousai | CC0 1.0 | arrow.pass, blade.clash, boss.quartermaster, imp.concrete and more |
| [hit - wooden 08.wav](https://freesound.org/s/406274/) | Anthousai | CC0 1.0 | blade.clash, boss.quartermaster, imp.concrete, move.pilgrims.few and more |
| [hit - wooden 07.wav](https://freesound.org/s/406275/) | Anthousai | CC0 1.0 | blade.clash, boss.quartermaster, imp.concrete, move.pilgrims.few and more |
| [hit - wooden 06.wav](https://freesound.org/s/406276/) | Anthousai | CC0 1.0 | blade.clash, boss.quartermaster, imp.concrete, move.pilgrims.few and more |
| [hit - wooden 05.wav](https://freesound.org/s/406277/) | Anthousai | CC0 1.0 | arrow.pass |
| [Cutlery-004.wav](https://freesound.org/s/406427/) | kretopi | CC0 1.0 | supper |
| [Cutlery-003.wav](https://freesound.org/s/406428/) | kretopi | CC0 1.0 | pickup.ammo, supper |
| [Cutlery-002.wav](https://freesound.org/s/406429/) | kretopi | CC0 1.0 | supper |
| [Blowing Out Candle_fast speed.wav](https://freesound.org/s/406644/) | tlcolbe | CC0 1.0 | warn.lantern |
| [Blowing Out Candle_softer.wav](https://freesound.org/s/406646/) | tlcolbe | CC0 1.0 | warn.lantern |
| [Blowing Out Candle_more airy.wav](https://freesound.org/s/406648/) | tlcolbe | CC0 1.0 | warn.lantern |
| [Wind_Arctic_Storm_Breeze-004.wav](https://freesound.org/s/407010/) | erothebest | CC0 1.0 | wind.light |
| [29. Respiración agitada.wav](https://freesound.org/s/409743/) | las98 | CC0 1.0 | breath.in, breath.out |
| [Dog barking.wav](https://freesound.org/s/410555/) | MichelleGrobler | CC0 1.0 | film.dogs.near |
| [keys.mp3](https://freesound.org/s/412036/) | Spooky72 | CC0 1.0 | warn.censer |
| [Major Destruction Crash Shatter (from "Pillow Fight Disaster").wav](https://freesound.org/s/412054/) | FunWithSound | CC BY 3.0 | break.masonry |
| [Grassy thud](https://freesound.org/s/412125/) | Coolshows101sound | CC BY 3.0 | body.fall, car.body, crush |
| [Short Sleigh Ride](https://freesound.org/s/413160/) | GirlWithSoundRecorder | CC BY 3.0 | move.pilgrims.few |
| [Fist Hitting Hand](https://freesound.org/s/413292/) | Timmeh515 | CC0 1.0 | imp.flesh |
| [Refrigerator Hum](https://freesound.org/s/413566/) | p0lter | CC0 1.0 | fridge |
| [wing-beat great spotted woodpecker.wav](https://freesound.org/s/413738/) | klankbeeld | CC BY 3.0 | falcon.wing |
| [Thunderstorm:Tin Roof.WAV](https://freesound.org/s/413833/) | film@sampike.co | CC BY 3.0 | rain.open |
| [Opening Garage.mp3](https://freesound.org/s/414820/) | bokal | CC0 1.0 | shutter |
| [metal bang.mp3](https://freesound.org/s/414848/) | Link-Boy | CC0 1.0 | imp.concrete, move.pilgrims.few |
| [Realistic Fire Sound.wav](https://freesound.org/s/414984/) | TheScarlettWitch89 | CC BY 3.0 | fire.small |
| [Match striking.m4a](https://freesound.org/s/415531/) | TheScarlettWitch89 | CC BY 3.0 | blast.propane, warn.firePot |
| [Paper ripping.m4a](https://freesound.org/s/415536/) | TheScarlettWitch89 | CC BY 3.0 | scriptorium |
| [Plates 3](https://freesound.org/s/417448/) | Aiwha | CC BY 3.0 | supper |
| [Plates 2](https://freesound.org/s/417449/) | Aiwha | CC BY 3.0 | supper |
| [Owllowhigh.wav](https://freesound.org/s/417720/) | ernijsyoyo | CC BY 3.0 | owl |
| [Coins.mp3](https://freesound.org/s/418860/) | LittleRainySeasons | CC0 1.0 | coins |
| [Horse Whinny, Close, A.wav](https://freesound.org/s/419231/) | InspectorJ | CC BY 3.0 | horse.neigh |
| [wind32.m4a](https://freesound.org/s/420312/) | tonik-95 | CC0 1.0 | wind.light |
| [Barking 3.wav](https://freesound.org/s/420448/) | Mrthenoronha | CC0 1.0 | dog.bark, film.dogs.near |
| [Barking 2.wav](https://freesound.org/s/420449/) | Mrthenoronha | CC0 1.0 | dog.bark, film.dogs.near |
| [Barking 5.wav](https://freesound.org/s/420452/) | Mrthenoronha | CC0 1.0 | film.dogs.near |
| [single firework.wav](https://freesound.org/s/422079/) | johnnyguitar01 | CC0 1.0 | firework.burst |
| [Swinging staff whoosh (low) 02.wav](https://freesound.org/s/422496/) | Nightflame | CC BY 3.0 | pole.swing |
| [Swinging staff whoosh (low) 08.wav](https://freesound.org/s/422498/) | Nightflame | CC BY 3.0 | pole.swing |
| [Swinging staff whoosh (strong) 01.wav](https://freesound.org/s/422506/) | Nightflame | CC BY 3.0 | hook.throw, pole.swing |
| [Swinging staff whoosh (strong) 06.wav](https://freesound.org/s/422511/) | Nightflame | CC BY 3.0 | pole.swing |
| [Swinging staff whoosh (strong) 10.wav](https://freesound.org/s/422512/) | Nightflame | CC BY 3.0 | pole.swing |
| [Swinging staff whoosh (strong) 04.wav](https://freesound.org/s/422513/) | Nightflame | CC BY 3.0 | pole.swing, porter.throw |
| [SFX Player Action: Phone Pick Up](https://freesound.org/s/422651/) | trullilulli | CC0 1.0 | film.take |
| [footsteps on metal floor.wav](https://freesound.org/s/422687/) | niamhd00145229 | CC0 1.0 | foot.concrete |
| [WindBlowing.wav](https://freesound.org/s/422859/) | ciaranm758 | CC0 1.0 | wind.light |
| [Small Briefcase of Camera Gear (or briefcase).mp3](https://freesound.org/s/424371/) | Soundmaker6621 | CC0 1.0 | gear |
| [Steam iron.wav](https://freesound.org/s/424971/) | dersinnsspace | CC0 1.0 | steam |
| [Car Accident with Squeal and Crash](https://freesound.org/s/426021/) | HoBoTrails | CC0 1.0 | car.crash |
| [M224 Mortar Firing Close 03](https://freesound.org/s/426161/) | Nanashi | CC BY 3.0 | blast.grenade |
| [Chipping Large Ice Block 2.wav](https://freesound.org/s/426204/) | kev_durr | CC BY 3.0 | blast.grenade, break.masonry, imp.concrete, pick and more |
| [Chipping large Ice Block 1.wav](https://freesound.org/s/426205/) | kev_durr | CC BY 3.0 | break.masonry, imp.concrete, pick, warn.censer and more |
| [Fire Torch_whoosh 1 (medium speed).wav](https://freesound.org/s/426208/) | kev_durr | CC BY 3.0 | fire.small, warn.firePot |
| [Fire Torch_Whoosh 2(medium speed).wav](https://freesound.org/s/426209/) | kev_durr | CC BY 3.0 | blast.firePot, fire.small, warn.firePot |
| [DOOR KNOCKING](https://freesound.org/s/426736/) | SamuelGremaud | CC0 1.0 | falcon.call, knock |
| [Forest Birds singing](https://freesound.org/s/427085/) | Maxyspb | CC0 1.0 | birds.day |
| [Rain knocking on the window sill - downpour .wav](https://freesound.org/s/427549/) | crazyadamos | CC0 1.0 | rain.open |
| [Rattling_chain_necklace_01.wav](https://freesound.org/s/431156/) | _Stregone_ | CC0 1.0 | blade.clash, boss.quartermaster, chain, imp.concrete and more |
| [bird_2.wav](https://freesound.org/s/431748/) | 0b111 | CC0 1.0 | birds.dawn |
| [rain_thunder_04.wav](https://freesound.org/s/432101/) | Ravetracer | CC0 1.0 | thunder.close |
| [CoughingFit.wav](https://freesound.org/s/432377/) | Sam54123 | CC0 1.0 | cough, mass.wait, cough.dust |
| [Dry cough.wav](https://freesound.org/s/432380/) | Fedor_Ogon | CC0 1.0 | cough, mass.wait, cough.dust |
| [howl3.wav](https://freesound.org/s/432757/) | xpoki | CC BY 3.0 | special.dogs |
| [howl2.wav](https://freesound.org/s/432758/) | xpoki | CC BY 3.0 | special.dogs |
| [Distant Thunder with Rain (2)](https://freesound.org/s/432845/) | Npeo | CC BY 3.0 | thunder.close |
| [Nissan Altima car horn honk (raw)](https://freesound.org/s/433578/) | ChrisReierson | CC0 1.0 | car.horn |
| [Keys Uncut 2.wav](https://freesound.org/s/433673/) | Spookytwigg | CC0 1.0 | boss.quartermaster, plate.move, tack |
| [Barking dog far away](https://freesound.org/s/433697/) | dersuperanton | CC BY 3.0 | film.dogs.near |
| [Candle lighting.wav](https://freesound.org/s/434145/) | mfearnley | CC0 1.0 | candle |
| [044 Fireworks.flac](https://freesound.org/s/434255/) | Parasonya | CC BY 3.0 | firework.burst |
| [049 Fireworks.flac](https://freesound.org/s/434257/) | Parasonya | CC BY 3.0 | firework.burst |
| [050 Fireworks.flac](https://freesound.org/s/434258/) | Parasonya | CC BY 3.0 | firework.burst |
| [014 Fireworks, Wind.flac](https://freesound.org/s/434260/) | Parasonya | CC BY 3.0 | firework.burst |
| [013 Fireworks, Wind.flac](https://freesound.org/s/434261/) | Parasonya | CC BY 3.0 | firework.burst |
| [2 distant thunder claps.wav](https://freesound.org/s/434352/) | mattoad | CC0 1.0 | thunder.close |
| [start a fire](https://freesound.org/s/434537/) | lifehappenedtome | CC0 1.0 | fire.small |
| [Scared Breathing 2.flac](https://freesound.org/s/434548/) | TheCurlyOne | CC0 1.0 | player.up, warn.hornblower, breath.in, breath.out |
