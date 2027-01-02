# Opening missions · staging

Use the mission id and event phase together. Names are local to one mission. Every prop has a point in the mission's places.ts or a snapshot position. Hide its interaction when inactive. One-shot props emit their own id before their actions. Restore poses, lights, broken panels and attachments from the restored state. Do not duplicate the sim's people, horses, casualties, explosions or traffic. The following directions describe visible business, never HUD copy.

## 01 · Quiet Hours

Made of acts, see its NOTES.md. `film/` plays a scene, `moment/` is staged around whoever is there. Everything lasting is drawn from the act and the snapshot, not from a signal.

| Signal or prop | What the player sees |
|---|---|
| film/wake | The phone, the call that breaks off, the dogs. Then control. |
| moment/tv | The picture on the television goes dead. |
| moment/glow | The same explosion, for real, far down Aquarena. |
| moment/dogs | Every dog barks, then all of them stop at once. |
| home/mate | The roommate says something and turns to whom he says it to. Only seen. |
| moment/power | The lights drop out a few times. |
| moment/horse | The horse at the hedge lifts its head. |
| moment/neighbour | She films it from the next balcony. |
| moment/arrow | The arrow in the steel door is still trembling. |
| moment/dryer | The man in mail turns round, on his knees. |
| moment/lights | The rows of lanterns stop walking. |
| horn | The world has changed, for good. |
| moment/horn | Everybody hears it. The horse bolts. |
| moment/stone | A stone flies in and takes the corner off building 1. |
| moment/run | Neighbours run for the truck. |
| truck/cranks | The starter drags, the headlights go yellow. |
| truck/coughs | It nearly catches. |
| cables | Someone has held the cables long enough. |
| truck/charged | The battery holds. |
| moment/truck | The engine catches, horn stuck on, high beams. Horses shy. |
| drive/spare | The truck has left somebody behind. The mechanic runs to the sedan, points at it and calls, and its lamps flash until somebody sits in it. |
| road/house | The end of a block by the river burns from the ground to the roof. |
| road/family | A father waves for the car to stop, his daughter beside him. |
| road/jam | Three empty cars across the road, one with its hazard lights on. |
| road/shop | Looters at the store on the corner. |
| road/bridge | Men wait under the interstate. |
| home/box | Somebody has emptied the parcel box by the north door. |
| run/dressed | The car park is full of what people left: cars, cases, bedding. One car stands with its nose in a post, and its horn is stuck from now on, at (3589, -340). |
| run/groans | The whole wing of building 3 groans, at (3588, -320), one second before it begins to fall. Everybody turns round at the sound. |
| dust/front | The dust of the fallen house reaches them. Only heard: it is drawn by the front of the piece. |
| run/locked | Somebody has reached the shutter, hammers on it and finds it locked. |
| lot/shot | A bolt hits the car somebody has been standing beside for four seconds. |
| lot/pull | A neighbour runs past somebody who stands still, and pulls at their sleeve. |
| lot/search | A rider with a torch gallops round the corner of building 4, past the shutter, and rides down whoever he sees. If everybody hides he slows down after 3.8 s and searches the rows of cars. Where he is if nothing holds him up: `searcher(t)` in riders.ts. |
| lot/found | He has seen somebody. |
| fire/outA | A car that people hide behind catches fire. It blows up 3.5 s later. |
| fire/outB | The same, another car. |
| fire/hazard | The same, another car. |
| fire/pole | The same, another car. |
| fire/far | The same, another car. |
| run/ride0 to run/ride3 | A pair of riders sets off behind a corner and crosses the yard at full gallop, 11.5 m/s: `RIDES` and `WAYS` in places.ts. The first one passes the door of building 3 four seconds later. |
| run/horse | A loose horse shies away from a player, with its reins trailing. |
| road/overrun | Riders come at the family that waves. Three seconds later their car burns. |
| road/patrol | A patrol car on its side, its lights still turning. |
| road/column | Thirty men cross the road on foot. |
| road/stone1 | A stone is on its way to a car ahead on the road. |
| road/runners | Neighbours run towards the car, riders behind them. |
| road/riders | Four riders overtake on the verge. |
| road/bus | A burning bus across the road. |
| road/pumps | The pumps of the 7-Eleven go up. |
| road/marching | Men march along the road in the same direction as the car. |
| road/host | From the top of the bank the whole host is in sight. |
| run/stone | A stone is thrown at building 3. |
| run/door | They have turned round and seen it. Behind them somebody finds the key. |
| big/corner | The run, 1: the east corner of the court breaks, a gas main burns in it. |
| big/front | 2: the wall beside them opens, three storeys lean over the way out. |
| big/slab | 3: the ceiling of the passage comes down in front of them. |
| big/lot | 4: the car park, riders across it, one warm lamp over a shutter that is locked. |
| big/wing | 5: somebody shouts that it goes round by the pool, everybody turns, and the wing falls before their eyes, beside the way they came. |
| big/quiet | 6: the blow of air throws them down, a neighbour pulls them up, and the shutter goes up over a lit hall. |
| flow/yard | They have left the shutter by the outside. Eight neighbours run the same way, and one overtakes and calls. |
| flow/breaks | Alone, the first fight ends: whoever of them still stands off at a distance loses heart and runs. |
| flow/four | They go through the hall. Five run ahead of them along the corridor and out by the west door. |
| flow/back | They have come out of the back of building 4. Five neighbours run past them to the clubhouse. |
| flow/rider | A rider with a torch gallops past them, towards the lot. Where he is if nothing holds him up: `passes(t)` in riders.ts. |
| flow/pool | They are at the corner of the pool. The next neighbours, and four soldiers behind the fence. |
| flow/club | They are near the clubhouse. The last neighbours run by, to the south. |
| office/cables | Jumper cables off their hook in the office. |
| film/title | The engine dies. One rider. The host. The title. |

### Life

Ten small situations, `content/missions/01-quiet-hours/life.ts`, drawn by `src/client/stage/missions/01-life.ts`. `life/<id>` is sent whenever the thing is used, `life/<id>/spoiled` once, when a noise or somebody too close has ended it.

| Signal | What happens |
|---|---|
| life/car | The key: a car 14 m further on blinks and sounds for five seconds. Three men go there. |
| life/car/answers | The same, sent from where that car stands. |
| life/car/chirps | One has leaned on a car. It blinks and sounds three times. |
| life/car/spoiled | The three run. |
| life/sleeper/stirs | The sleeper on the stairs moves. Somebody in socks stands still. |
| life/sleeper/spoiled | He wakes and runs. A door shuts. |
| life/monitor | A voice out of the pram downstairs. He goes to look and rocks it. |
| life/monitor/speaks | The same, sent from the pram. |
| life/door/open | Somebody holds the door. |
| life/door/shut | It has been let go and falls shut. |
| life/door/wedged | It is jammed and stays open. |
| life/door/through | They have carried her out. |
| life/door/spoiled | A shot. The door shuts from inside. |
| life/chalk | The four strokes beside their own door are wiped off. |
| life/chalk/again | There are five. |
| life/star | The switch on the battery. |
| life/star/off | The tree of lights goes out. |
| life/star/on | It goes on again. |
| life/star/spoiled | The three before it run. |
| life/fire | Somebody eats from the pot. |
| life/pot | A shot into the pot. |
| life/fire/spoiled | A hole in the pot, steam, the fire is out. |
| life/ice/falls | A handful of ice falls into a helmet. |
| life/ice | All of it falls. |
| life/ice/spoiled | The two run. |
| life/nurse | She gives you a bandage. |
| life/nurse/spoiled | He stands in front of her, then both run. |
| life/lamp/trips | The lamp in the east lot goes on for six seconds. |
| life/lamp | Somebody has turned it. |
| life/bulb | A shot into the lamp. |
| life/lamp/spoiled | It is dark, and nobody lives there any more. |
| buzzer, box | The buzzer in the flat opens the parcel box by the north door for as long as a hand is on it; alone it jams open after 20 s. The box can only be opened meanwhile. |
| leads | The jumper cables on their hook in the office. Used, they are in his hand. |
| life/door | Prop, held with use: the door they want to carry her through. |

## 02 · Toll Road

Made of acts, see its PLAN.md and NOTES.md. Everything lasting is drawn from the act, the props, or a signal that late joiners are told as well.

| Signal or prop | What the player sees |
|---|---|
| film/hazard | The truck in the rain, the fogged glass, the bridge with fires on it. Then control. |
| wall/brace | The shields close up. |
| wall/broken | The middle of the wall is gone, the rest runs or comes. |
| volley/line, volley/exit, volley/gap | A sergeant calls, every second shield steps back, crossbows shoot through the gaps, the wall closes. 1.9 s in all. On the interstate, on the trestle, and from the pier across the gap. |
| toll/broken | The toll beam comes down behind the truck. |
| sign/horn | A car horn under the burger sign. Repeats. |
| bar | The rail across the dining room door. |
| bar/off | It falls. |
| people/met | Somebody has come in to them. The rail is off, they stay inside. |
| host/recall | A horn on the bridge. Whoever was after the players goes back there. |
| horn/stuck | The car at the far end of the other queue. In use its horn sticks for 14 s, with all four lights. `cars/horns` every two seconds meanwhile. |
| ines/window | The window of the one car with somebody in it. |
| ines/seen | One of the men in the queue has seen a player. |
| ines/open, car/alarm | She has opened. Her alarm goes off until she is home, 40 s at most. |
| ines/afoot, ines/in/N | She walks; she sits in vehicle N. |
| ines/home | She is back with the others. |
| sign/dark | The lamp at the sign is off from here on. |
| cart/moves, cart/there | The hand cart with the batteries: somebody has the shafts; it stands between the two cars. Prop `cart/pull`. |
| cart/pull | The shafts of that cart, to be pulled to the cars. It is gone once it stands there. |
| cars/horns | The horn of one car is stuck: every two seconds for fourteen, and whoever hears it walks over. |
| fit/one, fit/two | The open hoods. Nine seconds of work each. |
| battery/one, battery/two | It is in, the engine turns, the hood is shut. |
| door/asks | Voices behind the rail: who is there, and what does a burger cost? The rail stays until they are sure. |
| people/out | Eleven people run for their cars, once both of them start. |
| harold/asked | One is missing: Harold sits in the walk-in at the back of the kitchen. Prop `harold/knock` is its door. |
| harold/knock | The door of the walk-in he sits behind, to be knocked on with use. |
| harold/knocked | Somebody knocks, after 15 s Rosa. |
| harold/out | He comes out with a tray of buns, and keeps it until the motel. |
| fare/lanterns | A clerk with a list, a man with a lantern and three to six others come along the road. Guns are down from here on. |
| fare/count | He has reached the next head. Once for each. |
| fare/brick | He has taken a brick out of somebody's hand. |
| fare/pay, fare/given | He holds out his hand; something is in it. |
| fare/paper, fare/paid | He holds out the receipt; somebody has it. |
| fare/over, fare/broken | It ended with a receipt; or with a raised gun, and he runs. |
| load/doors, load/chest, load/gas | Three heaps by the scale, offered while a truck stands there. The signal: this one was taken. The prop then travels with its car. |
| load/opened | Somebody hurt or out of ammunition stands at the tailgate, and there is something for them. |
| gate/fires | Fires behind the gate, seen through the gaps. |
| hook | The free end of the chain. Only while a truck stands next to it. |
| chain/on | It is on the hitch. |
| chain/taut | No slack left, the wheels spin. Can repeat. |
| truck/steam | The engine boils and does not pull. The prop `hood` is where a hand is needed. |
| hood | Four seconds of work at the front of the truck. |
| truck/cool | It pulls again. |
| chain/off | The truck is gone, the chain lies there again. |
| windlass | Their own winch, on the far side. |
| windlass/turned | It has run out. |
| gate/jams | The wicket flies out of it, on the chain. The two leaves lean. |
| gate/leans/1, 2, 3 | The big leaves give by one more hand, and then they fall. |
| aboard/<name> | Walt, Rosa, Teo or Ines has taken a seat, and is drawn in the car from now on. |
| gate/falls | Two leaves of roof beams and the wicket, into the road. |
| stall/dies | The first car stops in the opening: headlights out, four weak hazards, steam. Prop `stall/push` is its back bumper and moves with it. |
| stall/push | The back bumper of the car that has stopped, to be pushed with use. It moves with the car. |
| stall/all | The doors open, and the three who can push get out and do. |
| stall/starts | It catches. |
| ramp/called | One or two stand at the foot of the ramp, or on foot at the stair: the men from the houses are called up onto the deck and run. |
| rounds/out | Somebody has nothing left to shoot with: a crate is put out beside the nearer of the two cars. |
| convoy/go | The two cars start, and lead the way to the gate. |
| convoy/afoot | One is lost, its people run. |
| convoy/in | One is in the yard. |
| convoy/stops/one, convoy/stops/two | It has stopped beside somebody on foot, and the driver calls out of the window. It waits half a minute, and a whole one while somebody is fighting there. |
| leaf/down | A gangway comes down from the new bridge onto the interstate. The column behind it wants to cross. |
| deck/groans | The new deck groans and cracks, dust comes off it, and nothing has given yet. The sound is the engine's own `heave` event. |
| deck/wheel | A front wheel breaks through the deck. No car leaves it any more. |
| deck/trestle | The planks in front of the truck fold, with the shield wall. |
| deck/falls | The truck groans, tears loose and goes past whoever is climbing. |
| deck/boom | It burns below for the rest of the mission. |
| deck/over | They have looked back. |
| pumps | The pump that is shot. |
| pumps/burn | The station burns for the rest of the mission. |
| film/tray | The yard, the lamp across the road, the man with the tray. Ends the mission. |
| `down/<thing>` | A tent, the cart, the desk or a piece of the barricade has been run over and lies there for the rest of the mission. Names in `camp.ts`. |
| life/stocking, kettle, receipt, wash, phones, drill, wedding, window, roof, towels | Ten props, one for each small thing that goes on without anybody. `life.ts` has the round of each, counted from the tick. |
| `life/<id>/used` | Somebody has used it: steam from the pot or the washer, the phone in a hand, the drum, the lights of the car, the flashlight pointing elsewhere. |
| `life/<id>/spoiled` | A shot, a truck or a fist has ended it. Its people run, or fight. |
| life/kettle/whistles | The kettle on the camp stove. Every 45 s until somebody takes it off. |
| life/wedding/rattle | Cans on strings. Can repeat. |
| life/roof/warns, life/roof/ducks | The flashlight goes fast because men are near; it goes out for 15 s because somebody shot. Both can repeat. |
| trap/front | A thing. The cart that stands across the way in: shafts to lift, 2.6 s, and it rolls away by itself. |
| trap/back | A thing. The second cart, rolled out behind the truck. |
| trap/crash | The truck has driven into the front cart, faster than 6 m/s. Wood and iron. |
| trap/pole | A pole through a side window, at whoever sits there. |
| trap/slack | The hook has come off the tailgate, the rope falls slack. |
| trap/open | The trap is over, whichever way: shoved over, backed out, shafts lifted, or nobody left to hold it. |
| tug/pull | Two men take the other end of the battery cart and pull it back. |
| battery/loose | A thing. The battery somebody has carried off, where it lies or stands now. |
| battery/taken | One of them takes a battery off the cart and runs with it under his arm. |
| battery/home | One of us has the battery again: a player has picked it up, or Walt has fetched it. |

The engine adds `band/tollwall/<form, walk, open, volley, close>` and `band/tollworks/<form, work, lift, built>` for groups in the free fight, and `big/<step>` for the steps of the deck.

The engine adds `band/tollwall/<form, walk, open, volley, close>` and `band/tollworks/<form, work, lift, built>` for groups in the free fight, and `big/<step>` for the steps of the deck.

## 03 · Dine In

Made of acts, see its NOTES.md. `film/caught` belongs to the Gladiator story: it is sent once, when the last player is held. `now/<name>` repeats every second what has happened and stays so, for whoever joins late or comes back after a restart. Where the sign is, the client reads from the course (`sign`), not from a signal. `<i>` is a player, 0 to 3.

| Signal or prop | What the player sees |
|---|---|
| film/soup | Soup, a paper cup, a mail glove, the line, the men who have the violet sign on ropes. Then control. |
| camp/shadow | They look up, then at each other. |
| warm/0, warm/1, warm/2, warm/3 | Hold `use` by one of the four small fires along the lane, 5 s. 0 to 3, from the road to the door. |
| hint/<k> | The one by that fire has said what he was asked. |
| warm/shut/<k> | The sergeant has come. The one by the fire looks into his bowl. |
| warden/talks | The sergeant stops for somebody who stands in his way, and points. |
| life/told<k>/sits, wood, calls, tells, hush, off | What the one by fire k does: sits, puts wood on, has seen them, talks, keeps quiet, has run. |
| camp/rude | A gun was up on the way in. The camp runs, the guards fight. Supper takes place all the same. |
| camp/hush | He has called them off. |
| guard/open | The two at the door step aside, and one explains how to nod. |
| door/told | He has seen it done. |
| kitchen/open | They are taken for the help. The hatch is lit, four trays. |
| door/round | The one at the door sends whoever is one of too few round to the kitchen. |
| tray/up/<id> | A tray on the counter: window, cold, wall or his. |
| tray/<id>/<i> | Player i carries it. |
| tray/slides/<i> | It slides on his hands. A moment later it goes over, or not. |
| tray/spilt/<i> | It has gone over. A new one is filled. |
| tray/down/<id> | It is where it belongs. |
| pot/ladle | With three or four: somebody has been given the ladle. |
| stir | Hold `use` at the pot. `stir/open` and `stir/shut` come with it. Only there while it rises. |
| pot/rises | It wants stirring. |
| pot/over | It has boiled over. |
| catch, catch2 | Hold `use` under a leak, 5 s. `<id>/open` and `<id>/shut` come with it. |
| leak/at/<k> | With four: rain comes through the ceiling in two places at a time, 0 to 3. Where it is, the props say. |
| leak/dry/<k> | That one has stopped. The next one comes 3 s later. |
| life/stew/away | The one at the pot has gone to his shelf. |
| cooler/knock | From inside the cooler, softly. She has seen the tray. |
| wall/back | The one by the wall gets up and goes out. |
| his/looks | The Quartermaster looks at who has brought it. |
| sole | The shoe somebody holds for the cobbler. |
| camp/awl | He gives his awl away. |
| roof/heave | The men on the roof pull. The ropes jump, the sign gives a hand's breadth. |
| roof/dust | Plaster in the soup. |
| roof/dust2 | More of it. |
| supper/laid | Four bowls, a loaf, eight candles. |
| ledger/open | The book is opened. |
| ledger/tally | He writes a number down. While he writes he sees nothing. |
| ask/<i> | He turns to this player and asks. The light over that seat goes up. |
| ask/all | The last question, to everybody. |
| answer/yes | A nod was seen. |
| answer/no | A shake of the head was seen. |
| answer/none | Nobody moved. |
| boy/in | A man brings a boy with a lamp to the table. |
| boy/calls | Supper is over. The boy runs into the middle of the kitchen, where the hall can see him, and beckons. |
| boy/pulls | Somebody has come, or forty seconds are over. He runs on to the bolt of the cold room and pulls at it. |
| boltShot | The bolt of the cold room, for one shot. Can be hit from the end of supper on. |
| bowl/<i> | A spoonful, on `use`, four at most. The bowl stops steaming. |
| hand/<i> | A hand went under the table. |
| guards/eat | Bread goes round. |
| spoon/down | One of the eight stops eating. His candle goes out. |
| spoon/up | One of them goes on eating. |
| spoons/<n> | How many are down, 0 to 8. At 8 it is over. |
| meal/wrap | He wraps a portion while he talks. |
| cooler/bang | A fist against the cooler door. Repeats. |
| supper/<end> | How it ended: drawn, spoons, deal, refused, silent, slipped, late. |
| truce/broken | It ends because of us. |
| truce/over | They have finished eating. |
| camp/run | The mess line runs from the noise. |
| sign/lean | The sign leaves its feet. |
| sign/roof | It lies on the roof, over the table. |
| sign/through | It comes through, with rain and violet light. |
| sign/down | The rest of it. |
| hall/quiet | Rain through the hole. He has his men count off, and one does not answer. A shot ends it. |
| hall/creaks | The rest of the roof. Everybody who can run runs out. Dust falls for as long as somebody is in there. |
| keys/have | Her keys are off the hook. |
| party/at | Lanterns outside the front door. They come in. |
| party/in | The first of them is through the door, and goes round with his light. The others stay there. |
| round/0 … round/8 | He has got to the next place on his round: 2 the first man, 3 the row, 5 the hook, 6 the kitchen, 8 behind the gap, where he asks for three. |
| party/hears | Somebody has run in the dark. He stops and holds the light that way. |
| party/warned | Somebody stood in his light. "You. Sit down." |
| party/vouched | It happened again, and the Quartermaster speaks up for him. The light goes over to the sacks. |
| party/three | Somebody has said "Three". |
| his/word | The Quartermaster says what he makes of it. |
| party/seen | They have been found. |
| party/gone | The lanterns have gone out again. |
| booths/tip | Tables go over. |
| guards/stay | Those who had not put their spoon down keep their seats. |
| host/out | He comes from behind his flour: somebody's gun is empty, or somebody is in his kitchen. |
| host/back | He goes back to it. |
| dust/up | He has cut the sacks open. White cloud, 3.4 m, 13 s. No shot in it, his or yours. |
| dust/a | One sack. |
| dust/b | The second. |
| dust/c | The third. |
| dust/lit | Somebody has fired into it. |
| book | His book in the wreck. Hold `use` for 3.5 s. |
| book/taken | It is in somebody's hands. He gives up. |
| host/beaten | He sits down and counts. |
| kitchen/grate | The grille of the service pass comes down. |
| breakerPin | The bent pin in the cooler door. |
| cooler/unpin | It is out. |
| cooler/open | The cook. |
| cutBand | The strap around the flour. |
| cases/spill | Flour, on whoever stands there. His cover is gone. |
| pullChain | The chain of the hanging rack. |
| shootLatch | Its latch, with a bullet. |
| rack/fall | The rack comes down. |
| stray/horn | Two riders in front of somebody who walks away. |
| stray/back | He is set down where he came from. |
| lane/roll | The camp is awake. |
| lane/search | The whole camp runs to the front of the hall. They are behind it. |
| lane/loud | Somebody has seen or heard them. They turn round. |
| wall/points | The one who was by the wall sends them the wrong way. |
| push/at | Her van does not start. It wants pushing. |
| push/creak | It moves. |
| push/cough | It nearly catches. The headlights come up and go out. |
| van/catches | It runs. Its lights stay on. |
| camp/riders | Riders leave for the hall, because he was told that somebody is there. |
| cobbler/divert | The cobbler sends them the wrong way. |
| meal/load | Her van drives off. |
| meal/boy | The boy sits beside her in the van, because they have freed him. |
| delivery/locked | A door handle. She has not given them the key yet. |
| delivery/lit | The box on the roof of the delivery car goes on, violet. In the same second her own lamps go off, and she points at it. |
| ride/on | Somebody drives. They leave her and run after the light. |
| ride/horn | Two riders ahead set off, one on each side of the road, and let the car come up to them. |
| mirror/left | A hook takes the mirror on the left. The car is torn round for a moment. |
| mirror/right | The same on the right. |
| ride/lance | A lance through the window. It has hit somebody. |
| ride/door | A lance into the door. Nobody is hurt. |
| ride/misses | The lance was drawn back, and the car has steered away from it. |
| ride/ford | The water under the interstate. The horses slow down to a walk, the car does not. |
| ride/gate | Under the interstate pikes close one half of the road. |
| ride/horn2 | Two more, from the front, because it is lit again. |
| ride/falls | The narrow place. One of them does not get his horse round. The others give up. |
| crate/<i> | Player i, who does not drive, has taken a bottle from under the seat. |
| crate/out/<i> | He has thrown it. |
| horse/shies | It has come down in front of a rider. He stands for three seconds. |
| light/out | The sign goes out, and the engine with it. The plug lies behind the car. |
| light/turn | They stop, look round, and go back towards her. |
| light/plug | The plug is in again. A moment later it is lit. |
| light/on | It is lit again. They turn round once more. |
| her/followed | It stayed dark too long. They have gone after her. |
| wash/in | The belt takes the car. |
| wash/foam | Foam. Nobody sees anybody. |
| wash/door/<i> | A car door, softly: player i is out. |
| wash/horses | The riders have reached the mouth of the wash, and stop. |
| wash/found | A hand has found somebody. |
| wash/kept | Somebody is still in his seat, and the doors do not close any more. |
| camp/silence | Nobody is there any more. |
| home/search | Two riders come back, a lantern each. |
| lantern | Where the lantern is that ten men follow at 0:20, for the stage. Nobody can use it. |
| moths/up | Twenty seconds in. One of them walks off with a lantern, and ten get up and go after it. Prop `lantern`: its `position` is where the light is. |
| moths/turn | He stops and turns round. They stop. |
| moths/down | He has put it down, and they sit round it. |
| soap/told | He on the kerb, who cannot open his eyes, answers for everybody. For 5 s the riders believe him. |
| hide/down | One of them gets down. His horse stands in front of the roof. |
| horse/blows | The horse smells somebody and blows. For 3 s nobody hears a step. |
| hide/hears | A step in the quiet. He stops and holds the light that way. |
| hide/spared | He would have found somebody, but the horse shies, and he looks round at it. Once. |
| hide/round | He turns round at the end and comes back down the other side. |
| light/taken | They lift the sign off the car and ride away with it, lit. |
| light/dead | Nobody has carried the sign off. It goes out by itself on the empty car, for good. |
| home/past | They are gone. |
| home/seen | They have seen somebody. |
| home/lights | Two lights side by side. After 6.5 s they are further apart than on any car. |
| horn | From far away. |
| film/caught | The net. The players cannot act from here on. |
| speak | The button of the drive-through speaker, 0.8 s. The cook answers from the cooler. |
| pennies | The money beside the bags at the window, 1.5 s. He will have counted it. |
| turnBowl | One of the eleven bowls, 2.5 s. |
| liftFriend | An arm for the one by the wall who cannot walk alone, 3 s. |
| holdShield | The shield over the letter, 4 s. |
| cutCords | The heap of nets, 4 s. |
| secondBowl | A second bowl at the soup cart, for the car. |
| holdLight | A light for the one who pulls teeth, 4 s. |
| taste | The pot in the kitchen, 1 s. |
| turnTin | The tin with the dog on it, 1.2 s. |
| cart | The shopping cart. It moves. |
| otherEnd | The other end of his line, 3 s. |
| take/window | The tray for the one by the window, on the counter. |
| take/cold | The tray for the cook in the cooler, on the counter. |
| take/wall | The tray for the one by the wall, on the counter. |
| take/his | The tray for the Quartermaster, on the counter. |
| give/window | Where it is wanted: the one by the window. |
| give/cold | Where it is wanted: the cook in the cooler. |
| give/wall | Where it is wanted: the one by the wall. |
| give/his | Where it is wanted: the Quartermaster. |
| plug | The plug of the sign, behind the car. |
| keys | Her keys on the hook by the counter, 1.4 s. |
| push | The back of her van. It moves with it. |
| spill | The same pot, with a bullet. |
| cooler/knack | Up, and then turn. The bolt gives 5 s sooner, for whoever has listened to the speaker. |
| life/<id>/off | Shots, or the roof: whoever was busy here runs. `<id>` is speaker, bowls, glow, letter, nets, leave, car, tooth, stew, tins, doors or shirts. |
| life/speaker/order | He bows to the speaker and says what he would like. |
| life/speaker/answer | It answers, a crackling voice. He is two steps back, the others laugh. |
| life/till/ticket | The till at the drive-up window prints another order nobody will cook. Every 26 s. |
| life/till/till | The till springs open. Shells were under the tray. |
| life/bowls/wipe | He wipes the rain out of a bowl. |
| life/bowls/kick | Somebody has walked through the row. A bowl on asphalt. |
| life/bowls/turned | One lies the wrong way up. He takes a moment. |
| life/glow/fill | A bowl of rain under the violet sign. |
| life/glow/carry | He carries it over with both hands, slowly. |
| life/glow/show | Here it is only water. |
| life/glow/pour | He pours it out and goes back for more. |
| life/glow/lift | The friend gets up. |
| life/letter/write | A quill, somebody dictating. |
| life/letter/drip | The shield sinks, it rains on the page. |
| life/letter/hold | Up again. |
| life/letter/point | They point the riders the wrong way. |
| life/nets/throw/<n> | A net on number 0 or 1. |
| life/nets/free | He is out of it at last. |
| life/nets/torn | It has come apart in the air. Both look at the heap. |
| life/nets/gives | At the end: the first net on a player falls to pieces. |
| life/leave/pack | Two behind the house, packing. |
| life/leave/seen | They see somebody. |
| life/leave/go | They go. Two coats and a crossbow stay. |
| life/car/served | An old man from the car gets his soup. |
| life/car/carry | He carries it across the car park. |
| life/car/handed | In through the window. |
| life/car/empty | Back for the next one. |
| life/car/yours | Somebody else carries the second bowl. |
| life/car/given | Two bowls on the roof, steam. |
| life/car/lost | It never got there. He fetches another one. |
| life/car/locked | A door handle, twice. The battery is flat. |
| life/tooth/next | The next one sits down. |
| life/tooth/open | Her head torch, a friend holds his shoulders. |
| life/tooth/out | Out. |
| life/tooth/paid | An onion, for her trouble. |
| life/tooth/thanks | Somebody has held the light. She has something for them. |
| life/stew/stir | A ladle in the big pot. |
| life/stew/taste | He tastes. |
| life/stew/salt | Salt. |
| life/stew/share | He holds out the ladle. |
| life/stew/spilt | The pot goes over, steam, 3.2 m. |
| life/tins/tin | A tin from the shelf. |
| life/tins/dog | This one has a dog on it. |
| life/tins/open | They open it. |
| life/tins/taste | He tastes it. He should not have. |
| life/tins/shown | Somebody has turned it round for them. |
| life/tins/apart | They put those to one side. |
| life/doors/knock | They knock at a shut shop. |
| life/doors/slip/<n> | A receipt under door 0, 1 or 2. |
| life/doors/receipt | You get one as well. |
| life/shirts/wring | He wrings a shirt. |
| life/shirts/hang | He hangs it up. |
| life/shirts/warm | He warms his hands at the brushes. |
| life/shirts/held | Somebody holds the other end. |
| now/<name> | over, tipped, beaten, cases, rack, cook, wrap, runs, lit, dark, drive, boy, taken, keys: true already. |
| now/bowl/<id>/<n> | Where a bowl is: 0 not filled, 1 on the counter, 2 carried, 3 served. |

## 04 · Gladiator

Three acts, `Below`, `The bowl` and `Out`. PLAN.md in the mission folder has the map. Signals can come in almost any order. After a checkpoint the mission repeats the ones that are still true.

| Signal or prop | What the player sees |
|---|---|
| film/below | The room, the light through the seats, the tied hands. First tick only. |
| film/tunnel | A player enters the tunnel after the gate has opened. |
| moment/yield | The Champion kneels. The whole bowl goes quiet and looks at the king. |
| moment/water | A boy with a bucket between rounds. |
| below/roar | Dust jumps out of the ceiling. Somebody else's evening has ended. |
| cut | The torn corner of a partition, bright from use. |
| hands/free | The rope parts on the edge. |
| hands/cut | The escort cuts it in the tunnel instead. |
| bars | The cage door over the restroom. |
| bars/rattle | It shakes on its chain. Three of these bring the guard. |
| gate/opens | The cage door is taken away. |
| back | Planks over the other door. |
| back/open | They come off. |
| farBars | The second cell. |
| farBack | Its other door. It never opens. |
| far/open | The people in it look out, and stay where they are. |
| breaker | The stadium's main switch. |
| breaker/pulled | The lever goes down. |
| wire | The firing box at the top of the east aisle. |
| wire/live | The midnight show is armed early. |
| mastWinch | A drum and chain on a guy of the south-west mast. |
| mast/loose | The ratchet lets go. |
| valveA | The north sprinkler valve. |
| valveB | The south sprinkler valve. |
| sprinkler/a | Five heads come up out of the grass at the north end. |
| sprinkler/b | And at the south end. |
| striper | The line machine. |
| striper/burst | It goes over in a cloud of white. |
| cannon | The T-shirt cannon. |
| cannon/fire | Three rolled shirts go over the lists into the west stand. |
| horses/balk | The riders' horses refuse. |
| gift0 | The first thing thrown in, while it is in the air. |
| gift1 | The second. |
| gift2 | The third. |
| gift3 | The fourth. |
| gift4 | A bundle of bolts, while it is in the air. Only for an archer with an empty bow, once a round. |
| gift/4 | The stand that threw the bow throws the bundle to that archer. |
| freed | Prop, never seen. Where the champion is when he stands on his own feet. |
| freedTo | Prop, never seen. Three metres before him, the way he looks. |
| stadium/relay | House power on. |
| stadium/floodlights | All four banks and both boards. |
| stadium/dark | Everything off. |
| stadium/cheer | Most of the stand on its feet at once. |
| stadium/countdown | Ten seconds on the boards. |
| stadium/salvo | The show, and midnight. |
| crowd/roar | The players step into the light. |
| crowd/cheer | One block likes what it saw. |
| crowd/boo | Bread. |
| crowd/bottles | Bottles. |
| crowd/count | He is down. Everybody counts. |
| crowd/turns | Three blocks stand up and look at their own marshals. |
| marshal/0 | Two marshals of that block, north to south from 0 to 6, go under. |
| stand/breach | Somebody has climbed into the seats. |
| round/1 | Three men are pushed forward. |
| round/2 | Horse, from the south tunnel. |
| round/3 | The tower starts to roll. |
| round/4 | The Champion. |
| round/over | The stand sits down again. |
| gate/west | More men from the west doors. |
| hounds/loose | Dogs are sent into the passage where somebody is hiding. |
| tower/rolls | The sheet comes off. |
| tower/falls | It leans, then goes over to its right. |
| tower/lands | Dust, planks, a hole in whatever was there. |
| goalpost/north | The north post goes down. |
| goalpost/south | The south post goes down. |
| tower/stands | The siege tower has reached its place in the ring. It goes no further, and its lashings can be cut. |
| tower/cut0, tower/cut1 | One of its two lashings is through. With both it falls. |
| rider/horn, rider/lane0, rider/lane1 | A rider stops at the fence, and torches are thrown down along the line from prop `laneA0` to `laneB0` (or 1). 2.3 s later he rides it. |
| rider/rides0, rider/rides1 | The horse goes. |
| rider/falls | It has found a cart, stakes or the fallen tower. |
| crowd/coins | They have liked something: bread and small money from the stand. |
| bed/drum/ring | One stroke of the drums at the fence, with a blow of the players, once the stand likes them a little. |
| champion/watches | He sits on his horse outside the south gate and looks at nobody but the players. From round two. |
| champion/enters | He rides in. |
| champion/choice/shield, stakes, cloak, lance | A squire carries it to him across the whole ring: his answer to how they have fought. |
| champion/salute, champion/charge | The lance comes down, 1.2 s later he rides, in one straight line. |
| champion/reads | Before a charge: he has noticed to which side they step. |
| champion/spent | He is at the fence, and open. |
| champion/reels | Hanging in the saddle after the first fall. |
| champion/shout | A true swing on foot. A feint has none. |
| champion/feint | The arm stops. The next one is meant. |
| champion/rush | On foot, at somebody who keeps away: a shout, then a straight line, blade first. |
| champion/answers | Somebody hammers at the plate, or has kicked into a feint: the hilt and the shoulder, and they stand two metres off. |
| champion/off | Kicked while his arm was up. He staggers and is open. |
| champion/open | He has swung, and leans on it. |
| champion/hit, champion/foul | One that counts. foul: he was lying on his back. |
| champion/down, champion/risen | On his back for three seconds. risen: nobody has touched him. |
| champion/hits | He has ridden somebody down. |
| champion/waits | Whoever he wants has left the ring. |
| champion/refuses | They do not lift a hand, and he does not go on. |
| champion/taken | Four marshals lead him away. |
| king/hand | The king's hand goes down, and four men come for the Champion. |
| king/guests | Somebody has reached the box. Four guards take them by the arms. |
| king/asks, king/nods, king/struck | His one question. Then they waited, or raised a hand. |
| moment/thrown | Back in the ring, out of the box. |
| king/down | He comes down himself, with bread. |
| shield/sparks | The Champion's plate turns a blade. |
| champion/foot | He gets off and sends the horse away. |
| champion/dead | Nobody makes a sound. |
| champion/spared | He stands up again. |
| cover/0 | A drain cover grinds aside behind somebody. |
| dog/0 | A dog comes up on six metres of chain. |
| cover/1 | The same for cover 1. |
| dog/1 | A dog comes up on six metres of chain. |
| cover/2 | The same for cover 2. |
| dog/2 | A dog comes up on six metres of chain. |
| cover/3 | The same for cover 3. |
| dog/3 | A dog comes up on six metres of chain. |
| cover/4 | The same for cover 4. |
| dog/4 | A dog comes up on six metres of chain. |
| cover/5 | The same for cover 5. |
| dog/5 | A dog comes up on six metres of chain. |
| door/0 | A rider out of the dark: south tunnel. |
| door/1 | A rider out of the dark: west door north. |
| door/2 | A rider out of the dark: west door south. |
| door/3 | A rider out of the dark: north end. |
| mood0 | Not a thing. Its x is the mood of block 0. |
| mood1 | Not a thing. Its x is the mood of block 1. |
| mood2 | Not a thing. Its x is the mood of block 2. |
| mood3 | Not a thing. Its x is the mood of block 3. |
| mood4 | Not a thing. Its x is the mood of block 4. |
| mood5 | Not a thing. Its x is the mood of block 5. |
| mood6 | Not a thing. Its x is the mood of block 6. |
| shouldern | Nothing to see: n from 0 to 15, one of those who run out of the tunnel turning a shoulder past a player. x is his number + 1, y how far he bends aside in metres, z how far he staggers. x is 0: free. See runners.ts. |
| moment/dragged | Somebody who had left is dropped at the tunnel mouth. |
| king/leaves | The king gets up, looks at them, and goes up the aisle. |
| king/press | He watches from behind the glass instead. |
| king/gone | He has left already. Sent after a checkpoint. |
| evening/breaks | It has stopped being a show. |
| ring/burns | The camp has caught fire, and the ladder of the watch tower is the only way that has not. |
| moment/tower | It is open. |
| moment/hauled | Somebody who had not climbed has been pulled up by the collar. |
| tower/struck | The mast arrives at the tower's legs. |
| tower/over | It lies in the seats. |
| crowd/flood | Everybody who is left comes down past them, over the field and into the tunnel. |
| moment/lookback | It is quiet, and all of it can be seen from the end of the tunnel. |
| show/early | The rockets go up while it is still a fight. |
| rider/horn | One of the riders is about to leave the ring. |
| pad/up0 | Somebody has put a shoulder to the first pad. The same for 1 and 2. |
| pad/down0 | And let go of it. |
| pad/hit0 | A horse has met it. |
| grille/falls | Bars come down across the tunnels. |
| grille/a | The wheel of the north-east grille has been turned. |
| grille/b | The south-east one. |
| grille/s | The south one. |
| mouth/wait | They stand behind the boards at the end of the tunnel. |
| mouth/shove | Somebody pushes at them. |
| mouth/opens | They go up. |
| mast/falls | Thirty-eight metres of steel make up their mind. |
| mast/lands | It lies down across the seats with its lamps on the grass. |
| mast/down | It is down already. Sent after a checkpoint. |
| marshal/1 | The same for block 1. |
| marshal/2 | The same for block 2. |
| marshal/3 | The same for block 3. |
| marshal/4 | The same for block 4. |
| marshal/5 | The same for block 5. |
| marshal/6 | The same for block 6. |
| break/breaker | It was the lights. |
| break/show | It was an early show. |
| break/box | It was the king's box. |
| break/prisoners | It was the other prisoners. |
| break/crowd | It was the crowd. |
| break/champion | It was the end of the last fight. |
| break/left | It was somebody walking out. |
| break/mast | It was the mast. |
| break/clock | It was midnight, with nobody having won. |

Life, from `life.ts`. Whatever is only meant to be heard has no picture yet.

| Signal or prop | What the player sees |
|---|---|
| line/begins | The groundsman puts his machine down at the first column. |
| line/done | The line has reached the last one. He kneels and looks along it. |
| line/step | Somebody has walked through it wet. `life/step` is where. |
| life/string | The end of his string, on a nail at the far column. |
| line/string | It is pulled tight. He raises a hand. |
| line/blot | He has been frightened. `life/blot` is where. |
| life/end | How far the line is dry. |
| line/pull | He pulls, and the machine in the ring goes over. `striper/burst` comes with it. |
| falls/caught | One of them stands guard and the other is dead. |
| falls/asks | They ask whoever has stayed to try. |
| life/fall | The one who falls. |
| falls/deal | He falls for somebody, the long one. |
| falls/long | He does it with a prayer and an arm, for himself. |
| life/wall | The drawing in chalk. |
| wall/dark | Somebody in a hurry has blown out the candle. |
| wall/read | Somebody has read it. |
| wall/gone | The plaster comes down. |
| life/shirt | A shirt with a number, on a nail. |
| wall/shirt | Somebody has put it on. |
| shirt/seen | The families know it. |
| life/hidden | A bag and a candle under the wagon. |
| wall/found | The bag is open. |
| dogs/bark | Three dogs at once. |
| dogs/sniffs | The smallest one comes. |
| dogs/bread | Its keeper cuts his bread in half. |
| life/scraps | The bucket. |
| dogs/fed | It is empty. |
| dogs/loose | Nobody holds them. |
| dogs/knows | A dog from under a lid sits down. |
| life/step | Where somebody has walked through the paint. |
| life/blot | Where the hand was not steady. |
| life/bet | The barrel with the slate. |
| odds/bet | Somebody has put something on himself. One of them writes, the other cheers. |
| odds/won | They cheer, and put something to heal beside the barrel. |
| odds/lost | They cheer too. |
| odds/spilt | The slate is in the grass. |
| life/girth | The saddle rack. |
| girth/loose | One strap is on the ground. |
| girth/caught | He has seen it. He ties it double. |
| girth/runs | The groom runs. |
| girth/slips | The first rider falls off on his way from the door to the gate. |
| life/tape | The trainer's table. |
| tape/asks | He asks whoever has stayed to sit down. |
| tape/done | He has done it. |
| tape/bottle | He puts a bottle down outside the lists, by the gate to the cells. |
| tape/over | He is under the table. |
| life/bow | The two in the passage. |
| waltz/seen | They look at a wall. |
| waltz/foot | One has stepped on the other's foot. |
| waltz/bowed | Somebody has bowed to them, and they bow. |
| waltz/salutes | Two squires stop outside the gate and salute. |
| life/lamp | The usher's lamp. |
| count/again | He looks at his clicker from the beginning. |
| count/one | A click, for whoever has gone through. |
| count/lost | Back to nought. |
| count/lamp | The lamp is held up. |
| count/come | The first of those inside sets out for it. |
| count/fits | The number is right. |
| life/blanket | The blankets beside the cart. |
| cart/blanket | Somebody has taken one. |
| cart/lamps | A loose wire: its lamps come on. |
| cart/horn | It has been hit, and the horn does not stop. |
| road/begin | The last act: out of the door, into the car park. Fires, low voices, no order. |
| road/lift | What the three are lifting: hold use at the free end. |
| road/heat0, heat1, heat2, heat3, heat4, heat5, heat6 | Not things. x is how uneasy that fire is, 0 to 130. |
| road/who | Not a thing. x, y, z: who is lame, who sleeps, who carries him, as places in PEOPLE. |
| road/torches | Not a thing. x, y, z: the numbers of the three with torches who come after them. |
| road/hunt, road/bark | Torches and two dogs come out of the door behind them. The dogs are heard every few seconds. |
| road/caught | They have dawdled, and those behind have them. |
| road/hooves | Four riders and dogs on the road above. Everybody down at the foot of the bank. |
| road/seen, road/passed | One of them has seen somebody and turns (after an evening they liked they only look: road/looks). Or they are past. |
| road/laid, road/lifted | Whoever carried the sleeper cannot any more. A player has him on his shoulders. |
| road/turned | The dogs come back along the road. |
| road/again | Nobody took him, so two of them do. |
| road/turn0 to turn6 | Heads turn at one of the seven fires. Talk stops there. |
| road/up0 to up6 | They stand up at that fire. |
| road/enough | It is over. They sit down again. |
| road/asks | One who goes from fire to fire holds somebody by the sleeve and asks for Thomas. |
| road/lift/asks | Three of them have something too heavy half way up to a cart. |
| road/helped | It is on the cart. |
| road/wait | The ones who are being led have fallen behind and call. |
| road/late | They have found the way without the players and come up on to the road. |
| road/ride | Those who cannot walk are lifted into a cart or a truck. |
| road/in, road/out | One lies down in it. They get out again. |
| road/room | The first one gets up for the Champion and steps aside. The others do it without a sound. |
| road/come | Three horses under the bridge, far away, with torches. |
| road/ask | They stop at a fire. |
| road/looks | The man there looks at you. Nothing else is to be heard. |
| road/away | He sends them to the river. |
| road/silent | He has not seen anything. |
| road/tells | He points. |
| road/found | They have one of yours in front of them. |
| road/sir | They see who is walking there, and sit up straight. |
| road/let | Somebody has stayed where he was, and they give it up. |
| road/taken | They take one with them. |
| road/under | A hand on the edge of a blanket. |
| road/strikes | Somebody has struck one of the riders. |
| road/leave | The horses go. |
| road/up | Up on the road. It is dark and there is wind. |
| road/town | The first one sees the lights. |
| road/home | Up in the town, for whoever is there before the others: go without the stragglers. Active only while they are still on their way. |
| road/end | All of them are there. Nine seconds of nothing. Frees the stadium in the campaign. |
| lashing0, lashing1 | Those two lashings at its feet, 3.5 s of work each. Active once it stands. |
| knot0, knot1 | The same two lashings, shot through or cut with one blow. |
| laneA0, laneB0, laneA1, laneB1 | Not things. Where that line begins and ends, for the first and the second one. |
| love | Not a thing. Its x is how much the crowd likes the players. |
| grilleA, grilleB, grilleS | The three wheels that turn the bars up again, seven seconds of work: north-east, south-east, south. Active once the bars are down. |
| mouth | The two leaves in the mouth of the east tunnel, to be pushed with use until they open. |

## 05 · Still Water

`n` is a number from 0. Cues `room/…` come from the piece `room`, whose pose says where it is.

| Signal or prop | What the player sees or hears |
|---|---|
| film/still | The opening, eleven seconds: the lake, a knock on the glass from below, and them. |
| shore/fog | Fog down to ten metres. Two street lamps, and between them nothing. |
| hall/bell | One stroke of a big bell, from the hall. Every twenty seconds. |
| heron/n | A heron that stood like a post opens its wings and goes. |
| steps/beside | One footstep on wet asphalt, a few metres to the left, and never anybody there. |
| steps/stop | Half a step too many, the first time they have all stopped. Somebody says so in the same moment, in the boat that does not start at the latest. |
| booth/dark | Behind the shutter of the booth somebody puts out the light. |
| booth/light | It is lit again. |
| booth/looks | The shutter lifts by a hand's width for three seconds. Wood on wood, very softly. |
| shutter | The shutter of the ticket booth, to knock on. |
| booth/knock | Two knuckles on wood. |
| booth/gives | A hand pushes a bandage out from under the shutter. |
| booth/bolts | A bolt, from inside. After this nobody opens. |
| cup | The second cup on the jetty. |
| cup/pours | Something hot runs into tin, twice. |
| cup/drinks | He drinks from his own. |
| cup/gives | He pours the second one into the lake. |
| cup/answers | A ring on the water comes back towards him, from where there is nobody. |
| cup/shared | The two cups touch. |
| crumbs | A crust of bread on the grass. |
| flock | Five water birds behind a man. Not to be touched. |
| flock/hush | They chatter. He turns round with a finger on his lips: "Sh." Then nothing. |
| flock/fed | They have changed their minds and come over, wings half open. |
| flock/warns | All of them jump up at once and scold towards somebody whom one does not see yet. |
| flock/up | They fly off, loud. Heads turn. |
| cowl | One of their wet coats, on a hook. |
| coat/given | He hands in his coat over the counter, and it is written down. |
| coat/back | He gets it back, over the same counter. |
| coat/taken/n | Player n puts on one of their coats: wet wool. |
| coat/off/n | He is out of it again. |
| coat/ducks | The one at the counter is behind the counter. |
| line | The sounding line at the end of the jetty, to be hauled up. |
| line/knot | One knot of the line runs over the edge. A mark in the book. |
| line/taut | The line hums. |
| line/runs | It runs out of his hands, hissing, and is gone. |
| line/up | Wet rope on wood. At its end a telephone in a bag, still lit. |
| shore/alarm | The bell, very fast. Lamps on the water turn towards the shore. |
| fog/back | The booth again, from the front. |
| boat/dead | The starter turns once and stops. An empty hook where the key should be. |
| hall/lamps | Lamps on the floor of the lobby, in a row in front of the glass tanks. |
| door | The hill door of the ballroom, bolted from inside. It stands as long as the prop does. |
| boards | The side way out of the lobby, nailed up with four boards. It leads to a wall anyhow. |
| stone | nothing to stage: the dressed stone at the back of the lobby is drawn by the building. The prop makes it solid until the hall comes down |
| knock | The hill door, to knock on. |
| door/knock | Three knuckles on wood. The singing behind it goes on. |
| door/sign | A flap in the door opens, a finger points at the sign beside it, and the flap shuts. |
| door/opens | A bolt. The door swings inwards, and warm air and singing come out. |
| choir/turns | The one who leads them lowers his hand and turns round. For three and a half seconds he looks along the rows. |
| choir/sees | The singing goes on without him. Heads turn, one after the other. |
| choir/ushers | Two chairs are pushed back. The ones at the door have got up. |
| hall/listen | The choir stops. Below the floor water runs. |
| bandstand | The low stage in the ballroom. Not to be touched. |
| key | The boat key on its cork, on the hook of the music stand. |
| key/taken | The hook swings. |
| glass/falls | The roof light bursts. Grey light stands in the room like a pillar. |
| room/slides | The rest of the hall tears off behind them. Lamps roll along the floor. |
| room/splash | Black water up to the windows, and through them. |
| room/roof | Out under the open sky. The roof lies on the lake like a raft. |
| deep/passes | Beside the roof the lake lifts, longer than the roof, slides past and sinks. |
| room/leaves | The roof goes down. Lamps go on burning under it. |
| room/gone | A piece of the hall is missing and nothing is left on the water. |
| lake/begins | Three bells, each with its own note, near, further, far. |
| belln | A hand on the clapper of bell n. It is still. |
| bell/n | One stroke of bell n. Its lamp swings with it. |
| bell/hush/n | The note is cut off. Its lamp goes out. |
| pulln | A pull at the rope of bell n. |
| bell/rings/n | Bell n rings by itself for nine seconds. |
| watch/asks | Three strokes on wood, out of the fog, and then they wait: is anybody there? |
| watch/content | One stroke. The boat turns away again. |
| watch/comes | No answer. Oars, fast, and many lamps at once. |
| lake/listens | All lamps on the water stand still. Oars come out of it. |
| lake/calls | Two short strokes on wood. A lamp turns towards where the noise was. |
| lake/settles | The lamps go back to their round. |
| follower | One lamp low over the water. Not to be touched, only shot. |
| follower/lamp | It is lit, twenty metres behind them. |
| follower/out | Shot out. The ring on the water spreads. |
| boat/drifts | An empty boat comes out of the fog, side first. |
| coat | The fourth bell, in somebody's coat. |
| coat/knock | A bell under wool: only a thud. |
| coat/have | Buttons over wet wood, and a coat over the motor. From now on it hums. |
| coat/falls | A heavy coat drops into the water. |
| coat/rings | The fourth bell without its coat, brighter than the others. |
| skiff | The skipper's kayak. Where he is. |
| skipper/waves | Somebody sitting in a kayak raises a hand, palm down: slowly. |
| skipper/gives | He reaches something over, and then points. |
| skipper/flat | He and whoever is with him lie down flat. The pole drips. |
| skipper/up | He sits up again. |
| skipper/lands | A keel on gravel. Somebody gets out and runs. |
| skipper/fetches | He pushes off again, and somebody has got in. |
| skipper/gone | Two quick strokes, and reeds. |
| turtles/down | Six of them slide into the water, the biggest one last. |
| turtles/up | They climb back on their log. |
| lake/dark | Every lamp on the lake goes out in the same moment. |
| sky/opens | A crack of daylight opens on the ground of the lake and shines up through the water. |
| sky/closes | It fades to a thread. |
| hand/bell | Somebody takes out a hand bell. |
| hand/rings | It rings, small and quick. |
| follower/under | The lamp behind them goes under, still burning, and moves. |
| taken | Where it last came up: the last boat it took, the man in the reeds, the breaking end of the boardwalk. Not to be touched. |
| sunkn, sunk1n, sunk2n, sunk3n, lake/lies/n | One of those the lake has taken lies on its ground, where somebody dives. Not to be touched. |
| deep/takes | A boat goes down as if pulled by a rope, with everybody in it, and the water closes. |
| deep/turns | The lamp under the water turns towards a noise. In `ride` and `call` that is their small bell. |
| deep/loses | It swims on over the place and has lost them. |
| deep/bumps | A blow from below. The hull jumps sideways. The first time right after it has turned: it hits the crew's own boat in passing. |
| dive/down | Somebody goes under in the open lake: at a bell, or over the light. Everybody each time. |
| dive/through | The same in the narrows, under two keels with lamps on them. |
| house/opens | The crack is wider. In its light stand rows of seats, a stage and a curtain of weed, four metres down. |
| house/knock | Metal on metal, three times, from below. It is no bell. |
| dive/rows | A breath, and down out of the first tin box, over the seats. |
| dive/stage | The same out of the second, across the stage. |
| dive/fetch | The same out of the third, behind the stage. |
| house/air/n | A head comes up in tin box n: a gasp, and an echo close by. |
| house/pole | In the second tin box, and later in hers: a boat hook comes through the hole in the lid, feels about for four seconds, and goes again. Two seconds after the first sound it hits whoever has his head above the water: the ear has to warn him. |
| house/prods | A pole from above, into the ribs: in a tin box, or in their lamplight under water. |
| house/touch | In the dark something lies that is not a wall. It breathes in. |
| house/found | She stops knocking. |
| house/stirs | After the first tin box. A long drag over sand, and the place in the pit is empty. |
| sleeper | Its back, three metres behind its head, from the moment it has left the pit until she is free. Not to be touched. |
| house/comes | It has heard legs that kick. It turns, and two seconds later it can be there. |
| house/takes | It pushes him in passing, all the air goes out of him, and it lets go. |
| house/brush | It goes past under the second tin box. The water lifts everybody in it, once. |
| pipen | The pipe through tin box n. One knocks on it. |
| house/pipe | Three knocks on the pipe, by one of the crew, right beside him. What sleeps in the pit goes to its far end. |
| house/listens | It lies at the far end of the pipe, in front of the first row, and listens. |
| house/brings | It comes up under her tin box, quietly, and a great bubble goes up into it. |
| swimmer | She who has been knocking since midnight. Where she is, first behind the stage and later behind them. |
| house/trident | Iron off a wooden floor. The mermaid’s trident, and it is heavy. |
| grate | The grate that holds her foot, to be levered open. |
| house/sinks | Their own boat comes down through the green light, glass first, and sets itself on the stage. One of the lamp boats comes after it. |
| house/free | The grate jumps open. |
| house/wakes | What hung behind the stage was no curtain. It moves, all of it, for a long time. |
| house/current | It has turned round, and the whole lake goes with it. Seats, weed and lamps, all the same way. |
| walk/begins | Reeds, frogs, and very far off one small bell. |
| stringn | String n across the boardwalk, with a bell at each end. To be cut. |
| string/cut/n | A string is cut, and somebody holds the end so that it does not ring. |
| string/rings/n | Two small bells, left and right. In the reeds a man holds his breath. |
| walk/ram | It has heard that. The boardwalk jumps, and beside it the reeds are flat. |
| walk/creaks | A plank gives, softly, for half a second. |
| reedmann | Where the man in the reeds is who goes along beside them, up to his neck in the water. Not to be touched. |
| reed/along | Beside them, at the same height, reeds part against the wind. Every few seconds as long as they walk. |
| reed/stops | Half a second after them it stops as well. One reed swings back. |
| reed/breath | Nobody moves, and somebody over there breathes out. Once for each of the four. |
| reed/hears | Running feet. He turns his head towards them. Two seconds later he pulls at his string. |
| reed/come | Every bell rings, and behind them those who are left climb out of the water onto the planks and run. |
| walk/rings | All the bells along the walk ring at once, and nobody has touched a string. |
| walk/breaks | Behind them the far end of the boardwalk goes up in the air, plank by plank, and it comes nearer. |
| walk/jump | The swimmer springs across a broken plank, bending both knees as she clears it. |
| walk/wave | A wave takes whoever was in the water, and sets him down on the bank. |
| walk/gone | Posts without planks. |
| far/lamp | One lamp on the far bank. |
| keeper/shows | The old man has one hand on the hood. With the other he points up, out over the lake. |
| keeper/gone | He sits down beside his lamp, and does not get up again. Out over the lake somebody calls a name. |
| cable/lights | Three small lamps hang in the fog over the lake, close together, quite still. |
| lever | The brake in the empty cabin of the sky ride. With friends on the stairs it goes when they are in, or when nobody has got in for ten seconds. |
| flap | The hand on the hood of the last lamp, while somebody still steers by it. |
| ferry | Where the skipper's boat is, coming home out of the fog. |
| others | A boat of theirs behind its bell. One sees a lamp and hears where it is. |
| cable/pulled | Somebody has pulled the lever of the brake over. It clicks into its notch and stays there. |
| cable/goes | The brake comes off. A wheel turns that has not turned for years. |
| cable/slips | The rope slips and catches. Two cabins hang side by side, an arm’s length apart, and swing. |
| deep/whole | It passes under them, slowly, and for the first time one sees all of it: longer than the rope is high, with every lamp in it that it has ever taken. |
| cable/holds | The wheel takes hold again. |
| cable/there | Out at the mast. On the bank three men climb out and are held on to. |
| cable/back | Somebody winds. The rope comes back by hand, a metre at a time. |
| cable/home | Wood on wood. A bar goes up. |
| call/knock | Wood on wood out in the fog, three slow and two quick. The skipper, with his pole. With friends it begins in `ride` already, before anybody has climbed up; he stops after the second bell, because something else hears as well. |
| call/bell | A small bell, and it is not his. A lamp swings under it. The third time `deep/takes` comes four seconds into it: the bell breaks off in the middle of a stroke, and nothing is heard or said until `call/home`. |
| call/dark | A hand on the hood: the last lamp is covered, a line of light stays. |
| call/lit | The hood goes up again. |
| call/turns | Out there they have nothing left to look at. The bell sounds further off. |
| call/lands | Theirs have seen it. A boat comes out of the fog towards the lamp. |
| call/home | His bow on the sand. He gets out, and somebody with a blanket. |
| ring | A blue swimming ring, left over from summer. Later: where the pupil is. |
| lesson/back | Up to the hips, and then he turns round after all. |
| lesson/floats | He lets go of the ground for three seconds. The other one laughs, quietly. |
| lesson/ring | He is thrown a swimming ring. |
| lesson/thanks | A word over to the pier. The men there sit down. |
| lesson/over | The other one has him by the collar and pulls him ashore. |
| hood | The brass hood of the last lamp, on a chain. |
| lamp/snuff | A thread of smoke. |

## 06 · Home Court

Made of acts, see its NOTES.md. The board, the bridge and the rows are pieces of the course and move by themselves, the clock and the torches are drawn from the snapshot. These are the moments.

| Signal or prop | What the player sees |
|---|---|
| film/court | The opening film: the scoreboard counts to zero, and nobody plays. |
| names/on | The loudspeakers over the doors crackle. Somebody reads aloud who cannot read. |
| names/n | One name over the loudspeakers, badly, and a pause after it. Eight of them, over and over. |
| host/early | A horn in the yard. Two hundred men get up from their fires and look east. |
| host/leaves | The ranks in the yard turn and walk west, singing. The fires stay behind. |
| cell/NW | A chain through the timber gate of a pen, a latch, and a small lamp over it. Hands on the inside. |
| cell/SW | The same, on the south side towards the weight room. |
| cell/NE | The same, on the side of the kennel. |
| cell/SE | The same, on the side of the lobby. |
| pen/nw, pen/sw, pen/ne, pen/se | The chain runs out through the bars and the gate falls into the straw. Two people run for the west stand. |
| help/coach | A whistle, two fingers. Somewhere north dogs begin to whine. |
| help/nurse | She throws a bag down in front of the gate. |
| help/janitor | A bunch of keys and what they had locked away with it: cartridges. |
| help/student | The loudspeakers whistle and give an order, in a voice that is not theirs. Everybody of theirs stops and looks up. |
| dogs/loose | A door bangs in the north, and claws on maple. |
| dogs/home | Two dogs run past everybody to the pen that is open, and lie down. |
| front/locked | A chain round the handles of the front doors, and fists on the other side. Once in the dark in every game, and at the last pen if the janitor is out. |
| pens/open | All four gates lie in the straw. |
| host/returns | A long low horn from the west, three times. That many feet can be felt in the seats. |
| dock/ram | The planks across the loading door jump and dust comes from the lintel. |
| dock/breaks | The planks fly into the tunnel, and grey light with men in it falls in behind them. |
| board/brake | The brake of the hoist lets go of the scoreboard. It comes down by itself, and the bridge leans after it. |
| cable/near, cable/far | A steel cable from the roof down to a corner of the board, worn through half way: it glows and spits. One shot, and it goes. |
| board/cable | A cable goes at one corner and whips against the roof. The board hangs askew. |
| board/tears | The next cable goes. The board tips over to one side and hangs like an open door. |
| board/falls | Down to the height of a man, over a full court, with one jerk at the end of it. Those underneath stop one after another and look up. |
| board/swings | It has been caught with a jerk and swings on what still holds it. |
| board/runs | Its last cable slides along the truss, and the board goes west, into them. |
| board/hits | It goes through the first rows and across the tunnel. Dust, and the light in its four faces goes out. |
| board/lies | It lies still. Maple boards stand up all round it. |
| seats/shut | The lower rows shiver, creak, and push in under the upper ones, with everybody on them who is not quick. |
| court/quiet | Nothing. One hears the dust. The board lies in the tunnel, and behind it there are voices. |
| strahan/dark | The arena lights go out one bank at a time. |
| clock/run | The clock on the broken board comes on at 1:20 and runs. It is the only light in the hall, and it reads from the seats and from the court. |
| door/0, door/1, door/2 | A door in the dark: the lobby, the north, the weight room. First the hinge, then feet, then what they carry for a light. |
| end/south | Six seconds after a door: a chain at the south end of the west stand. They come up there. |
| end/north | The same at the north end: a shield knocks along the seats, row by row. |
| breaker | A grey box on the wall behind the top row, with a green lamp. |
| breaker/on | All lamps at once, white, with a hum. Everybody down there has a hand before his eyes. |
| breaker/off | It clacks, and it is darker than before. |
| motor | A box with a key in it at the end of the closed rows, with a small yellow lamp. |
| seats/out | The rows come out again as fast as they went in, and stop with a blow. |
| student/leans | She has both hands on the buzzer and does not let go. |
| buzzer | A red lamp on the box on the scorer's table. |
| buzzer/on | The end-of-game horn, for as long as somebody leans on it. |
| buzzer/zero | 0:00. The same horn as every evening. They stop, look at each other, and lower what they hold. |
| strahan/power | The arena lights come back. |
| front/open | The front doors stand open, and the low sun lies in the lobby. Outside two columns go by and take no notice. |
| front/coats | The freed people stop under the star. On a rail hang the coats of the guards. |
| keys | A ring of keys on the belt of the jailer. It can be taken while he kneels over his shoe, or off the floor. |
| keys/rattle | He is on his feet and has a hand on his belt. Keys, at every step. |
| keys/thrown | He throws the ring down and runs. |
| keys/have | The ring is in a hand of ours. Very quiet if he still kneels. |
| keys/jingle | Four keys, tried one after another. |
| hall/empties | Those who are left in the hall drop what they hold and run for the doors, to tell the others. |
| wave | An open hand, at the head of the passage and then at the last door. The next four come when they see it. |
| out/wave/n | Bare feet and socks, eight people, one after another, as quietly as they can. Twice. |
| out/seen/n | A lantern swings round. A shout, and boots from the lane or the pool. Once for each lantern. |
| bar | An iron bar across the last door of the passage. |
| out/opens | The bar comes off, the door opens, and the car park behind it is full of torches, all of them coming this way. |
| gateBar | A thing without a use: the beam across that door is solid for as long as this stands. |
| out/shut | The door is thrown shut again. Seven people run back up the passage. |
| one/gives | The last door gives. They walk in, two by two, and fill the corridor. |
| one/seen/cross, one/seen/look0, one/seen/look1 | A lantern in the changing room or between the weights has found somebody. The first of them calls. |
| one/found | Somebody sits on the floor behind the last lockers and breathes far too fast. |
| locker | Number twenty-two, at the other end of the room, behind the lantern. |
| one/locker | A tin door. It is louder than one would like. |
| one/breathes | Two short hisses, and a long breath. |
| one/home | Eight. Somebody counts them again. |
| rack | The weights, on their rack, beside the south gate. |
| chain | The chain of the dogs, beside the north gate. |
| wax | A bucket of floor wax in front of the west stand. |
| cage | Sixty basketballs in a cage on wheels, high in the west stand. |
| ready/rack | Iron on maple: the rack stands across the gate. |
| ready/chain | A chain through two handles, twice, and a lock. |
| ready/wax | A bucket is tipped out. The floor shines. |
| ready/cage | Small wheels, then a brake. It stands at the edge of the steps. |
| host/doors | Fists on all doors at the same time, and then none. |
| rack/holds | Somebody runs against the south gate, and swears. They go away again. |
| chain/holds | The north gate gives as far as the chain does. They go away again. |
| rack/gives | They are back with more: the leaves of the south gate fly apart, the weights roll away. |
| chain/gives | The chain breaks, and the two leaves of the north gate fly apart. |
| wax/slips | Shoes that find no hold, and a man in iron on his back. |
| balls | The brake of the cage. |
| balls/go | Sixty basketballs, down twenty rows in the dark, and what stands at the bottom goes over. |
| zero/nothing | 0:00, and no horn. They have all stopped and look up at the clock. |
| button | The buzzer under a hand. |
| zero/click | A click. Again, a click. |
| torch/looks | One of those with a torch turns his head, because somebody ran. |
| wait/over | One of them shouts an order, and it begins again. |
| wait/some | One of us has shot at them, and those he has hit get up. The rest turn their heads, look at him, and go on waiting. |
| horns/dead | The cut end of a cable knocks against tin, high over the roof, in the wind. |
| hatch | The ladder over the west steps. |
| ladder/open | A square of evening falls down on the steps. |
| roof/up | Wind. Below on the lawn behind the hall burn all their fires. |
| cutter/turns | A man with a sword and a pair of shears in his belt turns round and salutes. |
| cutter/down | A sword slides down the roof, for a long time. |
| splice | Two ends of a cable at the foot of the horns. |
| splice/begins | Tape, teeth, and a spark. |
| rope | The rope of the banner over the front. |
| rope/down | A rope through two hands, and the whole banner comes along. |

Small things that go on by themselves (`life.ts`, NOTES.md has the reasons). Each is quiet, near, and never louder than what matters.

| Signal or prop | What the player sees |
|---|---|
| laces/up | A jailer stops at the bars of the north-west pen and puts one foot up. The prisoner inside leans forward. |
| laces/bow | Leather through leather. Both of them hold their breath. |
| laces/count | He walks off, fourteen steps. The prisoner makes a stroke on the floor. |
| laces/open | A small slap of a loose lace on maple. He stops and looks down. |
| laces/falls | He starts to run, and both shoes are one. He sits on the floor and pulls at the knot. |
| names/right | A young woman, without a microphone, from a pen, says the last name as it should be. |
| names/again | The loudspeaker says it again, better. |
| register | The book on the scorer’s table, once he has gone. |
| names/book | A book is shut. |
| names/true/n | Under the star, over the loudspeakers, one name after another, right. Eight of them. |
| belt | The console of a treadmill in the weight room, and a penitent on it, barefoot. The other counts. |
| mill/mile | One small stroke on a bell. Another mile to Jerusalem. |
| mill/slows, mill/verse | His feet drag. The other reads him a verse, and he goes on. |
| mill/arrived | The belt stops. He looks at his feet, goes down, and lays his hand on the ground. |
| mill/empty | The belt runs on with nobody on it. |
| saint | Somebody with a basketball for a head sits on a box between two candles and does not move. |
| saint/bread | A penitent puts a loaf down before him and kneels. |
| saint/eats | When nobody is there he pushes the ball up a little and eats, fast. |
| saint/still | A step outside. The ball comes down, and he is a saint again. |
| saint/speaks | A muffled voice out of the ball, and a long breath. |
| saint/bolts | He runs for the passage. The ball rolls after him for a bit. |
| coat | A parcel under somebody’s arm, with a name on it. |
| father/goes | He gets up from the wall and walks towards the pool door with it. |
| father/turned | He stands before the door and says something, too quietly. Nobody answers. |
| father/back | He goes back to the wall. |
| father/writes | He writes one more line on the parcel. |
| father/gives | Paper changes hands. |
| father/hides | He is down behind the wall. The parcel lies where he sat. |
| father/meets | Under the star: a father and a daughter. |
| ringBox | On a folded seat, row fourteen, between two coats: a small box, open. |
| ring/found | The box clicks shut. |
| ring/asks | Under the star one of the eight goes down on one knee before another. |
| ring/yes | They hold each other. The others look away, or do not. |
| ball | A basketball on the free-throw line. |
| ball/goes, ball/misses | It flies. |
| ball/in | Only the net. |
| ball/rim | The rim, and a board that shakes. It can be heard in the whole hall. |
| ball/helmet | A helmet falls out of the net onto the court and spins there for a while. |
| ball/game | Eleven. |
| leash | A dog on a short rope at the north gate. The bowl is empty. |
| hound/hears | One of the eight names, and he stands up, ears first. |
| hound/scratches | He scratches at the door sill. |
| hound/free | He is off, claws on concrete, then on maple. |
| hound/up | He takes the stairs three at a time. |
| hound/growls | Low, from the bench. He looks at a door, three seconds before it opens. |
| horn | A horn on a post beside a fire. It steams. |
| bread | A loaf on the table where they had their soup. |
| throw | The loaf in a hand of ours, held out, while the dog is near enough. |
| leaf | The iron handle of the pool door, on the inside. |
| leaf/shut, leaf/opens | Two heavy leaves fall shut over a stone floor, and later they are pushed open again. |
| scent/lifts | At the end of the lane a dog stops walking. |
| scent/hears | Far down the lane a dog blows through its nose, twice, and a chain runs out. |
| scent/gate | The same nose at the gate, close to the ground, quick. |
| scent/runs | It gives tongue, once, and there are claws on tiles. |
| scent/claws | It stands up against the door, and scratches. |
| scent/up | It has seen somebody: a growl and a chain that falls. |
| scent/calls | The man with the lantern shouts for the others. |
| bread/have, bread/thrown | A crust breaks. It lands on stone and rolls. |
| scent/eats | A dog that eats, and a man who pulls at the rope for nothing. |
| scent/over | The chain goes away, or there is nobody left to hold it. |
| siege/door | The ram has split a plank of the loading door. Somebody pushes through under the beams, one after the other. |
| siege/stands | Hooks on a rail, and ropes that go tight. |
| siege/behind | Steps and voices from where he came in himself. |
| horn2 | Its twin, on the wall of the north side. Only there for a crew. |
| blow, blow2 | The horn in a hand of ours, up at the mouth for as long as somebody holds on. |
| horn/call | The same horn, and this time a man who can: long, and over all the roofs. |
| horn/waits | Two hundred men stand up, turn their heads to the other side of the house, and wait. |
| shift/south, shift/dock, shift/north, shift/front | Benches, boots, and somebody with his mouth full: the ones from the table come out of this door and ask who that was. |
| shoe/kneels | Out in the lane a man with keys on his belt goes down on one knee. |
| horn/hangs | He hangs it up and turns his back to it to warm his hands. |
| horn/toot | A wet, short, miserable note. |
| horn/answer | From the yard, one just like it, and two hundred men laughing. |
| horn/have | A hand takes it from the post. |
| horn/on/<number> | Who has it on his back now: 0 to 3 for the first horn, 10 to 13 for the second one. |
| horn/looks | He looks behind the post, in the basket, under his own hat. |
| phones | A box in the lobby with eight telephones in it. |
| phones/lights/n | One of them lights up and crawls about in the box, humming. |
| phones/covers | He holds his helmet over it, and it shines out through the holes. |
| phones/answers | He has one in his hand, and it speaks: a small voice, a question, over and over. He nods. |
| phones/have | The box is taken away from beside him. He is glad. |

## 07 · High Water

Made of acts, see its NOTES.md. The men in the bed, the dam, the standard, the bridge and the fires are drawn from the snapshot. These are the moments.

| Signal or prop | What the player sees |
|---|---|
| film/turtle | Rain on dry riverbed, a stranded turtle, and three hundred men who step round her. |
| storm/gutters | Rain sheets off the river centre roof into blocked gutters. |
| drum/beat | One beat of the drum in the middle of the bed. The files shift their weight. |
| bed/crush | Nobody down here can lift his arms. Shoulders, breath, iron. |
| bed/breaks | A company's cloth goes down. Its thirty men look for it, and run. |
| fire/nest | On the west bank, 20 m from the dam, a fire basket is lit beside crossbows and shields. |
| fire/nestEast | The same on the east bank. Only for three and four players. |
| wedge0 | An oak wedge with a rag round it in the west end of the dam. Somebody has sawn half way through it. |
| wedge1 | A brace as long as a car in the east end, with a chain from its ring to a bus. |
| wedge2 | The king post in the middle, two collars on it, and three men. |
| watch/leans | The man with the lamp leans over the parapet. The light is on the pin below him. |
| watch/calls | He has seen somebody, and shouts. |
| life/watch/stare | The man with the lamp has heard something, and holds it higher. |
| life/watch/over | He is no longer on his round. He fights. |
| life/gang/stare | The three at the king post look at somebody who comes too near without a timber. |
| life/gang/glance | Something gave way at one of the ends. They look there, and then they work faster. |
| life/gang/gone | The post is out. They stare at the place where it was. |
| life/gang/over | They have understood, and fight. |
| plank | A pile of timber on the east bank. Whoever takes one has it on the shoulder. |
| plank/up/<player> | That player has a timber on the shoulder. |
| plank/down/<player> | Not any more. |
| post/hold | The men at the post make room for somebody with a timber. |
| tow/taut | The chain between the bus and the brace is tight. The wheels spin. |
| tow/out | The brace comes out and bounces over the lawn behind the bus. |
| wedge/out | The wedge jumps out and falls into the mud. |
| dam | Nothing by itself. It is active while the dam stands. |
| dam/jet0 | A jet as thick as an arm shoots out where the west wedge was. |
| dam/jet1 | A jet as thick as an arm shoots out where the east wedge was. |
| dam/jet2 | A jet as thick as an arm shoots out where the king post was. |
| dam/mended2 | The crew has a new king post in. The jet stops. |
| dam/burst | The river comes through where the pin was, a little more every second. |
| dam/mended0 | The crew has driven the west wedge back in. The jet stops. |
| dam/mended1 | The crew has driven the east wedge back in. The jet stops. |
| drum/stops | The drum stops. Every man in the bed turns round. |
| bigDrum | The big drum on the war wagon, and nobody at it. |
| drum/turns | The last ranks have turned round and walk towards whoever beats it, and past. |
| horn | They have seen it. |
| bed/near | The first of them are at the foot of the dam. |
| band/bank/step-out | Two crossbows step out from behind the tall shield on the bank. 1.2 s until they shoot. |
| band/bank/volley | They shoot, across the bed. |
| band/bank/wind | Behind the shield again, winding. |
| band/bank/broken | The shield is down. They have nothing to stand behind. |
| band/wedge/walk | A repair crew comes along the road, the hammer in the middle, shields on the side of the player. |
| band/wedge/drive | The hammers are at work on a new wedge. Nine seconds of it, and it is in. |
| band/wedge/broken | Nobody has a hammer any more. The others look at each other. |
| band/cloth/walk | A company comes up the stairs behind its cloth, close together. |
| band/cloth/go | Three of them go in. The others stay with the cloth. |
| band/cloth/broken | The cloth goes down, and they run. |
| dam/groan | The whole wall moves a finger's width and stays there. |
| crew/runs | Whoever built the dam gets off it. |
| pin | The post that holds the middle, down in the mud between the two jets. |
| pin/bare | A light on it. The men nearest to it back away. |
| pin/out | It comes out, and for a second and a half nothing happens. |
| wave/birds | Every bird upstream leaves at once. Five seconds. |
| bed/turns | The first ranks look up at the wall, and turn round. Then the ranks behind them. |
| dam/breaks | The middle bays go first, then the ends, 0.6 s apart. |
| dam/lets | The whole river stands in the gap. |
| ladder/dam/west/topple | The west ladder goes with the wall it leaned on. |
| ladder/dam/east/topple | The east ladder goes with the wall it leaned on. |
| wave/front | A brown front as high as a door comes down the bed. |
| wave/hits | It reaches them. |
| mast/falls | Somebody runs into the war wagon. The standard goes over, across the bed. |
| storm/strikes/<n> | Lightning behind the wave, 0 to 2: 1.1, 5.4 and 9.6 s after the dam breaks, for as long as somebody still runs. 0.4 s, with a second flicker after 0.17 s. The wave stands black before it. |
| wave/takes | It has the player, and everybody round them. |
| bridge/struck | The front takes the west end of the timber bridge. |
| bridge/breaks | The planks one was thrown on begin to go, one length after the other. |
| hand/ramp | The ranger has somebody by the wrist at the torn end of the ramp. |
| wave/after | The river runs at its usual height, brown, with everything they had. |
| storm/last | 2.2 s into the look back: lightning that runs through the clouds for two seconds. The drowned field, and people in the trees who call. Then it is dark. |
| moment/lookback | From the bank: the pool, half a bridge, and an army going by. |
| lake/rises | The river has stopped going away, and comes up over the lawn. 32 s. |
| raft/holds/<n> | Somebody in iron takes hold of the edge of the door, with both arms and all his weight. The door goes down on his side, wood in water. |
| raft/off/<n> | He has let go, whatever the reason. It comes up again. |
| raft/tires/<n> | His arms have given out, or the car has knocked him off. He floats away. |
| raft/kicked/<n> | Somebody has kicked or hit him. He lets go, with a splash. |
| raft/hand | His hand at the edge, for whoever wants to pull him up. |
| raft/up/<n> | He is up, sits down and holds his knees. Water runs out of his armour. |
| raft/plank0, raft/plank1 | A plank on the door. The second one only for three and four players. |
| raft/gives/<n>/<man> | Somebody has pushed him the plank. He has it under his arms. |
| raft/believes | On the roof of the river centre, 35 m away, a lamp, a shout, and a crossbow is wound. 2.5 s until the first bolt. The same warning for all of them. |
| raft/enough | He puts it down and kneels. |
| raft/tree | A tree that has caught in the bed groans and turns, ahead. One branch hangs over the way of the door, as high as a chin. |
| raft/struck | It has somebody in the face. |
| raft/car | A car with its lights on comes free with a jolt, on the right, and turns. 3 s until it is here. |
| raft/bump | Its side against the door. |
| drift/comes | A pontoon casts off behind the bus: three beams, a lamp at the bow, six voices at an oar. It comes nearer for eleven seconds. |
| drift/throws/<k> | An iron hook flies and bites into the bus, 0 at the nose, 1 at the tail. The rope goes tight, wet, and creaks as long as it holds. |
| drift/rope0, drift/rope1 | A knife on a tight wet rope, for whoever cuts it. |
| drift/takes/<k> | Somebody else has picked the rope up. |
| drift/cut/<k> | It parts, and its end whips into the water. The bus groans and begins to turn. |
| drift/slips/<k> | It has slipped out of their hands and runs over the edge. The bus begins to turn. |
| drift/free/<metres> | The last rope is off. The number is for the stage. |
| drift/aims | On the pontoon two crossbows are wound. The same warning as raft/believes. |
| drift/whirls/<k> | Whoever has lost his rope whirls his hook over his head, iron on a rope, round and round. 2 s until he can throw. |
| drift/catches/<k> | It has somebody by the collar and takes him off the boat. After five seconds he lets go. |
| drift/rams/<n> | The boat runs into the pontoon, glass against wood. They stagger. |
| drift/enough | They put them down. |
| lake/bolt | A crossbow from the roof of the shed. The bolt stands in the door. |
| save/table | A man in all of his iron kneels on a picnic table that floats. Nine seconds, the longest. All eight work the same way: a hand over the side, within reach of the boat. |
| save/rice | The gardener up on a lamp post with a tub of wild rice. The tub goes first. |
| save/post | Two men on one lamp post. The lower one holds the upper one's boots. |
| save/roof | A crossbowman on the ridge of the hire shed, with one bolt. |
| save/drum | A sergeant in the big drum. It turns. |
| save/horse | A saddled horse at the end of the footbridge, up to her belly. She does not get in, she swims behind the boat. |
| save/bus | Four men on the roof of the bus that drifts by. The driver among them. |
| save/chair | The angler on his door, at the very end, when it goes the wrong way. |
| lake/aboard/<place> | They are in the boat now. The horse is on a rope behind it. |
| lake/ashore/<place> | They get out on the grass. |
| lake/ours | The men on the timber bridge have seen the boat, and want it. |
| lake/fouls | The propeller stops. A tent is round it. |
| lake/tent | The end of the tent, at the stern. |
| lake/free | It is out, and the boat goes again. |
| lake/horn | A bus horn from upstream, long. |
| lake/jump | The men on the timber bridge jump on the roof of the bus, one after the other. |
| lake/vests | A man in a life jacket wades out to three who hold on to planks, and brings in the first. |
| lake/deep | They look at somebody's legs, and stand up. |
| lake/queue | Five men stand in line at the window of the hire shed. |
| lake/tube | Tubes and a flask on the counter. |
| lake/pushy | Everybody in the line looks at whoever did not wait. |
| lake/kayak | Two men back to back in one kayak. It turns. |
| lake/push | The kayak, near enough to be pushed. |
| lake/pushed | It goes straight, for the first time. |
| lake/jam | Far down the river the bus hits whatever holds the water. A blow, then wood. |
| lake/gone | The lake has run out. Mud, and everything that floated lies in it. |
| storm/eases | The rain thins and the far bank comes back into view. |
| river/sound | The ordinary sound of the river returns. |
| rope/bank | The river is free. Missions after this one remember it. |
| life/shield | A round shield against a stone at the ford. Somebody means to come back for it. |
| life/rope | The loose end of a rope, and two men who pull on the other one. |
| life/wedges | A crate of six oak wedges with rags round them. It burns. |
| life/candles | Four candles in half bottles before four spades. They burn straight. |
| life/boat | A bark boat as long as a hand, with a candle. It moves to the nearest one. |
| life/vest | The last life jacket, on a hook. |
| life/vest/on/<player> | This one has it on. |
| life/bucket | A bucket beside pulled-up wild rice. Two plants more in the tub. |
| life/cup | Something hot in the cup of a flask, on a cooler. |
| life/saw | The bow saw in the west wedge goes on where somebody stopped. |
| life/ford/up0 | He takes his friend's shield on his shoulder and goes into the water. |
| life/ford/over0 | He puts down his friend's shield on the other side. |
| life/ford/up1 | He takes his own shield on his shoulder and goes into the water. |
| life/ford/over1 | He puts down his own shield on the other side. |
| life/ford/up2 | He takes a pack on his shoulder and goes into the water. |
| life/ford/over2 | He puts down a pack on the other side. |
| life/ford/up3 | He takes a cooking pot on his shoulder and goes into the water. |
| life/ford/over3 | He puts down a cooking pot on the other side. |
| life/ford/lost | He has come back for a shield that is not there. He looks round, goes over and sits down. |
| life/ford/out | The drum has stopped. He has his friend under the arm and goes up the bank. |
| life/vest/0 | The first of the three has the life jacket now. |
| life/vest/1 | The second of the three has the life jacket now. |
| life/vest/2 | The third of the three has the life jacket now. |
| life/vests/look | They run to the pool, one of them still in the jacket. |
| life/afloat | One man in an orange jacket goes round and round in the pool, waving. |
| life/stuck/free | He comes out of the mud with a jerk, without his boot. |
| life/stuck/down | They let go of the rope and lie flat. |
| life/table/pour | The engineer pours water behind the toy dam. |
| life/table/left | He pulls the left peg. It stands. |
| life/table/right | He pulls the right peg. It still stands. |
| life/table/middle | He pulls the middle one. Two levies have wet feet. |
| life/table/again | He puts the pegs back in and starts again. |
| life/leavers/away | Both drop what they hold and run west. |
| life/lit/0 | The priest lights the candle in boat 1. |
| life/lit/1 | The priest lights the candle in boat 2. |
| life/lit/2 | The priest lights the candle in boat 3. |
| life/lit/3 | The priest lights the candle in boat 4. |
| life/lit/4 | The priest lights the candle in boat 5. |
| life/lit/5 | The priest lights the candle in boat 6. |
| life/lit/6 | The priest lights the candle in boat 7. |
| life/lit/7 | The priest lights the candle in boat 8. |
| life/lit/8 | The priest lights the candle in boat 9. |
| life/keep/0 | Two hands round boat 1. Its flame stands straight and stays. |
| life/keep/1 | Two hands round boat 2. Its flame stands straight and stays. |
| life/keep/2 | Two hands round boat 3. Its flame stands straight and stays. |
| life/keep/3 | Two hands round boat 4. Its flame stands straight and stays. |
| life/keep/4 | Two hands round boat 5. Its flame stands straight and stays. |
| life/keep/5 | Two hands round boat 6. Its flame stands straight and stays. |
| life/keep/6 | Two hands round boat 7. Its flame stands straight and stays. |
| life/keep/7 | Two hands round boat 8. Its flame stands straight and stays. |
| life/keep/8 | Two hands round boat 9. Its flame stands straight and stays. |
| life/crushed/0 | Boat 1 is under a boot. |
| life/crushed/1 | Boat 2 is under a boot. |
| life/crushed/2 | Boat 3 is under a boot. |
| life/crushed/3 | Boat 4 is under a boot. |
| life/crushed/4 | Boat 5 is under a boot. |
| life/crushed/5 | Boat 6 is under a boot. |
| life/crushed/6 | Boat 7 is under a boot. |
| life/crushed/7 | Boat 8 is under a boot. |
| life/crushed/8 | Boat 9 is under a boot. |
| life/boats/prays | He goes down on his knees between his boats and does not look up. |
| life/boats/looks | He stands and looks up the river. |
| life/rice/1 | Plant 1 stands in the tub. |
| life/rice/2 | Plant 2 stands in the tub. |
| life/rice/3 | Plant 3 stands in the tub. |
| life/rice/4 | Plant 4 stands in the tub. |
| life/rice/5 | Plant 5 stands in the tub. |
| life/rice/6 | Plant 6 stands in the tub. |
| life/rice/duck | She stops where she is, bent over what she carries. |
| life/rice/up | She is up on a lamp post with her tub, before the water comes. |
| life/angler/hush | He points at whoever is loud, and turns back to his float. |
| life/ford/stare | He stops in the water with his arms full. |
| life/vests/stare | All three have seen it. Nobody says anything. |
| life/stuck/stare | They look round, the rope still in their hands. |
| life/table/stare | Three heads come up from the toy dam. |
| life/leavers/stare | Both stand with their hands half up. |
| life/boats/stare | He looks up, and prays for whoever it is. |
| life/ford/over | He drops it and draws. |
| life/vests/over | They reach for their weapons, one after another. |
| life/table/over | The table goes over, and they fight. |

## 08 · Command Performance

| Signal or prop | What the player sees |
|---|---|
| film/playbill | The opening scene: a torn bill with four painted faces on the bridge rail, the four kneeling at the footlights with sixty men laughing, the party on the bank. |
| film/page | The closing scene, one take in the bus: the burning theatre in the window, the script on a neighbour's knees, a last page with nothing on it. |
| actors/rope | Nothing by itself. The last of the four actors is free, and the campaign remembers it. |
| moment/playbill | Nothing by itself. Somebody has come up to the bill on the bridge. |
| moment/play | Nothing by itself. Somebody has seen who is on the stage. |
| moment/spotted | Both follow spots leave the play and go to whoever stopped it. |
| moment/fire | The theatre burns, inside first, then through the roof. |
| play/drum | A drum rolls inside the theatre. |
| play/beat0 | The four have run to the left wing in our clothes. |
| play/beat1 | They kneel at the footlights. |
| play/beat2 | They fall by the east trap one after another, one of them too early, and lie there for seventeen seconds. |
| play/stops | The play is over. The four run for the dressing room and the Herald leaves his lectern. |
| cast/leaves | One of the four walks off into the wings. |
| house/laugh | The house laughs, a wave through the rows. |
| house/applause | The first shot in the hall. The whole house claps, because it thinks that this is part of it. |
| house/torches | The torches at the sides of the stage fall over and the drapes catch. |
| part/coats | The party puts on its own jackets and lowers its weapons. |
| booth/dark | Every lamp in the theatre goes out for half a minute. |
| herald/staff | The staff sweeps a full circle around him. |
| herald/parry | A shot rings off his staff. |
| herald/hit1 | He looks for his hat, and his castle comes down out of the loft in front of him. |
| herald/hit2 | The same once more. Two torches have fallen over. |
| herald/hit3 | He is on one knee, and has nothing left to say. |
| herald/by/swing | The hanging bridge has hit him. Its gold lamp goes out. |
| herald/by/deck | The turntable has thrown him. The lamp at the crank goes out. |
| herald/by/trap | The floor has opened under him. The lamp at the lever goes out. |
| herald/by/flats | A flat has come down on him. The lamps on the other bars go out. |
| herald/by/weight | His own weight has hit him. The lamp at that rope goes out. |
| herald/by/curtain | The house curtain has come down on him. |
| herald/alone | He has no actors left. He closes the script and looks at the party. |
| mark/waits | An empty light on the boards, cold and thin, over a chalk cross: the place that belongs to the machine somebody stands at. |
| mark/full | He has walked into it. It turns gold and wide, and so does the lamp at the machine. |
| herald/raises | He lifts the staff over his head. It comes down in less than a second. |
| herald/first/staff | The first time he holds it up there more than twice as long, in a red light. |
| herald/writes/* | He reads the next scene aloud: a light, soldiers, or himself. |
| herald/light/still | His light stands still and turns red. A second later something heavy comes down in it. |
| herald/weight | It lands in his light, in a burst of dust. |
| castle/up | His painted castle goes back up on its ropes. |
| company/enters | His company comes up the ramps from under the stage. |
| company/above | A crossbow of his company runs along the gantry from behind the lighting booth. |
| company/west | With friends: the second lot of his company comes up the west ramp, under the flap. |
| bolt | The rope of the flap at the west ramp, on a post, with a pale lamp while it can be held. |
| bolt/open | Somebody pulls at that rope: the flap swings across the ramp, wood on wood, and nobody gets up there. |
| bolt/shut | The rope has been let go of: the flap swings back and the ramp is free. |
| bolt/wedged | The flap has been held for eight seconds and has jammed across the ramp for good. |
| post/seen | Somebody comes out onto the causeway, and the crossbows at the far end stand up behind their shields. |
| box/climbs | He climbs out of the prompter's box, hat first, after the floor has let him down. |
| trap/knocks | The lever moves, the floor knocks once and stays shut: nobody stands on it. |
| house/throws | Bread and boots fly out of the seats at one of his men. |
| house/roars | The whole house is on its feet: something has come down on him. |
| mark | Not a target. Carries the light over the place that belongs to a machine. |
| thrown | Not a target. Carries the place the seats throw at. |
| herald/silent | He lies still, and for the first time tonight nobody is talking. |
| fly/0 | A steel bar holds a painted flat above the stage by two ropes, with a gold lamp on it. |
| fly/1 | A steel bar holds a painted flat above the stage by two ropes, with a gold lamp on it. |
| fly/2 | A steel bar holds a painted flat above the stage by two ropes, with a gold lamp on it. |
| fly/fall0 | The castle flat drops at stage left and stands for a moment before it tips. |
| fly/fall1 | The forest flat comes down at stage right. |
| fly/fall2 | The sky drop falls across the back of the stage. |
| rig/swing | The rope of the hanging bridge, with a gold rag and lamp while it is ready. |
| rig/swung | The painted bridge lets go of the left wing, sweeps low across the back of the stage and is hauled back. |
| rig/deck | The crank of the turntable, with a gold rag and lamp while it is ready. |
| rig/turned | The turntable runs up to full speed for five seconds. |
| rig/weight | The rope of the weight over the follow spot, with a gold rag and lamp while it is ready. |
| lever | A brass lever stands in the floor by the east wing. The cracks of the trap it opens glow. |
| trap/open | The east trap drops open. |
| tie/0 | One tie of the curtain, lit, with a rag on it. |
| tie/1 | One tie of the curtain, lit, with a rag on it. |
| tie/2 | One tie of the curtain, lit, with a rag on it. |
| tie/cut | A third of the curtain sags. |
| curtain/fall | The house curtain comes down on its own weight. |
| board | The dimmer board in the booth, under a small lamp. |
| coat/coats | A rail with our own jackets on it, lit while they hang there. |
| coat/king | A crown on a hook. It used to be a tram bell. |
| coat/sergeant | A red sash on a hook. |
| coat/tree | A tree on a hook, mostly leaves. |
| worn/king | Not a target. Carries the crown, which sits on whoever wears it. |
| worn/sergeant | Not a target. Carries the sash. |
| worn/tree | Not a target. Carries the leaves. |
| spot | The white pool of the follow spot, at the moving prop position. |
| weight | A stage weight hangs over its landing mark in a red work light, then drops. |
| weight/call | The light stops, turns red, and a rope runs overhead. |
| weight/land | The weight goes through a board in a burst of dust. |
| bus/horn | The bus on the south bank sounds its horn and puts its lights on. |
| bus/aboard1 | The first of the four sits down in the bus. |
| bus/aboard2 | The second sits down. |
| bus/aboard3 | The third sits down. |
| bus/aboard4 | All four are in. |
| bus/in/0 | Number 1 of the four runs round to the front door and gets in. |
| bus/in/1 | Number 2 of the four runs round to the front door and gets in. |
| bus/in/2 | Number 3 of the four runs round to the front door and gets in. |
| bus/in/3 | Number 4 of the four runs round to the front door and gets in. |
| wears/* | Somebody has put on that coat: `coats`, `king`, `sergeant` or `tree`. |
| stage/calls | A stagehand at the west stairs waves the party up. |
| men/stop | Somebody who was after the party stops in the middle of a step. There is an actor in front of him. |
| scene/storm | The stage goes blue. A mast with a sail and a ship's side come down on ropes and begin to roll. |
| scene/wood | The stage goes green. Four painted trees come down one after the other. |
| scene/battle | The stage goes red. Two painted towers come down. |
| cue/storm/* | The candle in the prompter's box flares, and the prompter waves. |
| cue/wood/* | The same. |
| cue/battle/* | The same. |
| scene/swords | The towers stay, the red goes harder, and white comes in from the sides. |
| cue/swords/* | The Herald himself this time, with both arms up. |
| event/wave | Lightning twice, and painted waves with foam behind them cross the stage from left to right. |
| event/beam | A lantern on a line goes over the stage and looks for somebody. |
| event/charge | A row of painted shields runs from the back wall to the footlights. |
| event/arrows | A dozen arrows from the back of the stage. They stay in the boards for a moment. |
| event/takes | It has met somebody, who is pushed over and bruised. |
| herald/steps | He throws his book down and goes into the empty light himself. |
| herald/pratfall | A machine has gone off under him while he played your part. He lies on his back, in dust. |
| house/claps | The house claps, as one claps for somebody's children. |
| mark2 | The second light of a scene, for a second player. |
| house/chorus | Two have done the same thing at once, and the house beats time with its feet. |
| house/coughs | Somebody in the house coughs. |
| house/leaves | Sixty people get up and go for the side doors. |
| call/looks/* | A sergeant with a list stops in front of somebody: he kneels to a king, stands up straight before a sergeant, and hangs his helmet on a tree. |
| call/shoves | He takes somebody who will not bow by the neck and shows them. |
| call/through | He has seen everybody and goes back to the workshop. |
| battle/real | Somebody hands out real swords. The extras look at them, and then at the party. |
| death/king | A king as high as the house comes down on ropes, and beside him a blade on a rod. |
| death/swing | The blade creaks, waits, and goes over the boards once from one side to the other. |
| death/early | Somebody has been knocked over by it before their turn. The house laughs. |
| death/cut | The blade once more, and this time it is meant. |
| death/down | Everybody of the party falls. |
| death/still | Only the light over them stays on, and the prompter's candle. |
| death/rise | All the lights go up. Somebody has let go of the king, and he goes over sideways. Hats fly in the house. |
| men/haunted | The household has seen dead people get up. Whoever can runs for a door. |
| fall/sparks | Fire runs along the battens. A burning one comes down upstage right, and the painted flats after it. |
| fall/mast | The ship's mast drops out of the loft, stands, and goes over across the back of the stage. |
| fall/trees | Two burning trees, one on each side. |
| fall/castle | The front of the castle comes down on its feet and stands there. It has one window, and there is a light on the boards. |
| life/prompter/* | `page`: she turns a page, always the one after. `shows`: she lays the next one on the boards for somebody who got down beside her. `dark`: her candle is out. |
| candle | The candle in the prompter's box. It can be shot out. |
| life/understudy/* | A levy with a broom for a staff says the Herald's speech to a mirror. `speech`, `again`, `seen` (he kneels down and looks for something), `proud` (somebody has clapped), `off`. |
| applaud | Clap for him. |
| life/smile/* | Two carpenters paint the mouth of the king, one up and one down. `up`, `down`, `quarrel`, `turned` (somebody else has done it), `spilt`, `off`. |
| brush | Paint his mouth yourself. He wears it when he comes down in the last scene. |
| paint | The pot of red paint. |
| life/ticket/* | A table outside the west door. One pays with what one will miss: `boots`, `bell`, `no` (a bell is not enough), `sold`, `off`. |
| buy | Leave something on the table and be let in. |
| life/needle/* | A woman from the town pins up a levy on a box. `stitch`, `ouch`, `turn`, `sewn`, `holds` (the coat stays shut over the gun once), `off`. |
| life/needle/holds | The coat that has been sewn shut holds over a drawn gun, once. A thread is heard to tear. |
| sew | Have your own coat sewn up. |
| life/regular/* | An old visitor in row one. `soup`, `knits`, `yawns`, and `hat`: it comes flying for somebody who has bowed. |
| life/shoes/* | Four pairs of shoes and four cups on the floor of the dressing room. `steam`, `taken`. |
| shoes | Take their shoes along. |
| life/knife/* | A rope on the west gallery cut halfway through, the knife still in it. `creaks`, `through`. |
| sever | Cut the rest. The bridge over the stage swings. |
| life/thunder/* | A drummer tries the thunder sheet and is afraid of it. `tries`, `rolls`, `off`. |
| sheet | Shake it. Everybody on the stage looks up. |
| life/snow/* | Two levies on the east gallery look into a net full of paper snow. `flakes`, `falls` (all of it, for half a minute), `off`. |
| net | Open the net. |
| gate/stood | It has fallen round somebody who stood where the window came down. |
| fall/grid | The steel it all hung from. |

## 09 · Top Down

| Signal or prop | What the player sees |
|---|---|
| film/roof | The opening. A paper cup on the parapet walks with every blow and tips over the edge; behind it three engines and nine blocks of men stand on the lawn. Ends behind the party. |
| film/down | The ending, seen from the car park. The tower comes down floor by floor, and the picture is black before it reaches the ground. Two seconds later one sheet of paper is heard to land. |
| roof/wind | Torn cloud drags across the parapet and everything loose on the roof leans the same way. |
| roof/flags | The Guild's red standard stands on the pond corner of the roof. The first stone is meant for it. |
| radio | A radio on a crate beside the plant room, its small lamp lit. |
| radio/calls | The lamp of the radio flickers and somebody can be heard in the crackle. |
| radio/on | The radio's lamp burns steadily. |
| stone/loose | Far below one long arm swings up and stops. |
| stone/hit | The floor jolts, and every hanging lamp swings the same way. |
| stone/beside | A stone goes through the window wall beside whoever has stood still. The wind comes in and papers fly. |
| kellam/warn/n | Dust falls from the ceiling of the floor that goes next, for stages 0 to 6. |
| kellam/fall/n | That part of the tower drops past the windows, for stages 0 to 6. Both stairwells stay until the last. |
| ten/lamps | The tenth floor is where the Guild sleeps: cots, boots and coats, sheets over the windows. |
| nine/knock | Three knocks and three more, on a pipe. The guard's torch moves with them. |
| nine/quiet | The knocking has stopped. |
| pile9 | Unused office furniture is heaped across the hill stairs on nine. It can be pulled apart. |
| pile8 | Desks are stacked across the pond stairs on eight, too heavy to pull. They go down with their half of the building. |
| pile6 | Rubble and shelves lie across the hill stairs on six. They can be pulled apart. |
| guard/found | The night guard puts down his pipe and stands up. |
| guard/thermos | He pours the last of a thermos into its lid and holds it out. |
| crate | A chest with a lamp on it, wherever the two who carry it are. Once nobody has it any more the lamp can be taken. |
| crate/steps | Two men and something heavy on the stairs above nine, step by step. Their light comes down ahead of them. |
| crate/down | They set it down on the landing below nine, and talk under their breath. |
| crate/hammer | One of them has left his hammer upstairs. He comes back up for it, without a light. |
| crate/found | He has it in his hand again. |
| crate/up | They take hold of the chest and go on down. |
| crate/there | It stands in the room on eight, and one kneels down beside it. |
| crate/wonders | One of the two lifts his head and looks into the dark. |
| crate/heard | They have seen somebody, or missed somebody. Both let go of the chest and draw. |
| crate/free | Nobody is left to carry it. The lamp still burns. |
| crate/lamp/n | Player n has taken the lamp off the chest and carries it. |
| banner/up | One of theirs climbs in at the window with a red banner, and is hit by his own side's stone. |
| eight/groan | The lamps on eight begin to swing, and stop hanging straight. Two and a half seconds later a stone comes. |
| big/splits | The big moment begins: they stand at the boards on eight and look at them. Their men run. |
| big/slides | Its second part, when everything on the floor begins to slide. |
| big/hangs and falls | Its last part: all are across, and the half hangs there until they have seen it. |
| eight/goes | The building splits along the boards on eight. Daylight in the crack; the pond half of four storeys has come loose. |
| eight/slides | It drops a second step. Desks, chairs and men slide down the floor. |
| eight/hangs | The third step. Nobody can stand still on it any more, and the way out is up and over the gap. |
| eight/hauled | A friend has somebody by the collar and pulls him across. |
| eight/falls | The half that has hung there goes over into the ponds, outwards, and is gone in four seconds. |
| ladder/up11/disable | The ladder in the hole on eleven goes with its floor. |
| ladder/up10/disable | The ladder in the hole on ten goes with its floor. |
| ladder/up9/disable | The ladder in the hole on nine goes with its floor. |
| five/glow | Red light comes up the stairs from the fifth floor. |
| five/seen | A whole floor of standards on lines and tables. The people sewing drop their needles and leave by the other stairs. |
| roll0 | A roll of red cloth lies ready on a table. |
| roll1 | A roll of red cloth lies ready on a table. |
| roll2 | A roll of red cloth lies ready by the window. |
| cloth/taken | Somebody lifts a roll. The table is bare until the next one is put there. |
| cloth/on/n | Player n has the red roll over the shoulder, with an end trailing behind. |
| cloth/off/n | It is off the shoulder again. |
| hang | A window without glass where the red cloth can be hung. It is only there for somebody who carries one. |
| cloth/hung | The cloth drops over the sill and fills with wind. |
| cloth/front | It hangs over the front steps. |
| cloth/nets | It hangs over the nets. |
| cloth/window/n | The window it hangs from, as a number in WINDOWS of places.ts. |
| cloth/horn | The engines have seen red. A horn, and the arms are wound back. |
| host/recall | The same horn, for the ear. |
| cloth/took/front | Three stones have gone through the canopy and the first three blocks. A slope of rubble leads down from the steps, and the rest run. |
| cloth/took/nets | The nets are gone from the hill side. |
| ward/seen | The hospital on three. Bags swing on their stands. Nobody reaches for a weapon. |
| ward/shot | Somebody has fired in there. Two of them get up. |
| van/horn | A van on the hill road sounds its horn and blinks its lights. |
| cars/horns | The same horn, for the ear. |
| two/saws | A two-man saw stands in the first of the columns on two. |
| lobby/pillars | Tiles burst from a lobby pillar at head height. |
| ranks/look-up | The ranks on the lawn look up, then run. |
| sling | The rope of the hill engine catches the light, seen from the west window on six. |
| sling/cut | The sling parts, the arm swings empty and its crew runs. |
| look/back | They have stopped, and turned round. |
| dust/over | A wall of dust rolls over the party and past them. |
| dust/paper | Office paper comes down for a long time. |
| pair | Only for the eye: the better pair of boots on ten, wherever it is. It does nothing. |
| boots/tried | A levy on ten holds his foot beside a sleeper's boot. |
| boots/taken | He has the pair in his hands. |
| boots/on | He sits down and puts them on. His own stand beside him. |
| boots/off | They pinch, and come off again. |
| boots/back | He puts them back exactly as they stood. |
| boots/caught | Somebody has seen him before he took them. He is off down the stairs. |
| boots/dropped | The same with the boots in his hands or on his feet. The pair falls. |
| cake | A birthday cake under ceiling dust on a desk on ten. |
| cake/cut | It is cut, and helps whoever stands beside it. |
| candles | Seven candles in a row on nine, six of them burnt down. |
| candles/lit | The seventh burns. |
| sweeper | A sweeping robot on nine, still doing its rounds. |
| sweeper/bump | It has run into feet, and turns away. |
| sweeper/off | Somebody has switched it off. |
| plumb | A mason's line on eight, over a row of chalk marks. |
| plumb/cut | The line is cut and the lead falls. |
| phone | An office phone on a desk on nine, by the window, that can be answered. |
| phoneShot | The same phone, for a bullet. |
| phone/rings | It rings, twice, and its light blinks. Only while the guard does his last round. |
| phone/answered | A player has taken it. Whoever has been waiting speaks. |
| phone/shot | It is in pieces, and quiet. |
| cleaner | The window on six that the window cleaner hangs in front of. |
| six/window | He passes his lunch in through the window. |
| six/lets-go | It has become loud beside him. He lets himself down, fast. |
| copier | The copier on four that two of them play with. |
| copier/flash | A bar of light goes across under the lid. |
| copier/sheet | A sheet slides out. |
| copier/sheet/n | They hang it on the wall as number n. |
| copier/hung | They stand in front of it and admire it. |
| copier/caught | Somebody has seen them. |
| shore | A shore on two that can be kicked. |
| two/listens | The sapper has his ear on a shore and a hand in the air. Every saw stops. |
| two/goes-on | He nods, and they saw again. |
| two/hush | He has a finger up at whoever has come in behind him. |
| two/shore | Somebody has kicked the shore. |
| two/runs | It has made a sound. All of them run. |
| bowl | A seventh bowl at a place with a helmet on it, in the mess. |
| bowl/down | The cook sets it down and waits. |
| bowl/up | He takes it back. |
| bowl/eaten | A player has eaten it. The six men at the table get up. |
| mast | The aerial on the plant room can be stood up again. |
| mast/down | The stone that takes the pond corner knocks the aerial over in the middle of her sentence. One of its wires is torn. |
| mast/up | It stands again. |
| answer | The radio can be answered. |
| radio/answer | Somebody has the microphone in his hand. |
| mast/slips | A gust takes it, slowly this time. |
| stay | The aerial, to be held for as long as she talks. |
| mast/held | Somebody has held it, and she has said everything. |
| door/heard | Three knocks, right behind the door. The house has gone crooked and the frame has shut on it; his torch shows along the foot. |
| bar | A crowbar leans on a desk on ten, between two sleepers. |
| bar/taken | It is gone from there. |
| bar/on/n | Player n carries it. |
| door | The jammed door on nine, two leaves, for somebody with a bar. |
| nineShut | No picture: as long as it is active, those leaves are shut. |
| door/open | The two leaves give way into his room. Splinters, dust, and his torch in the opening. |
| ten/woken | Ten is awake: blankets fly, and everybody looks for his boots. |
| ten/sky | The ceiling of ten has gone. The sleepers stand among their cots and look at the sky. |
| eight/desks/n | Desks slide off the hill stairs on eight (0) or off the pond stairs (1): there is a way back up. |
| guard/pane | On his last round he stops at the window towards the engines and puts his hand flat on it. If one of the friends was there first, it is his own hand. |
| guard/book | He, or a friend for him, signs the book on nine: a lamp, a pen that moves. |
| mason/hangs | One of theirs hangs from the torn edge below them and calls for help. |
| mason/up | Somebody has pulled him up. |
| round/pane | The window he puts his hand on, for a friend who does it for him. |
| round/book | The book on nine, for a friend who signs it for him. |
| cloth/torn | The second cloth tears, and somebody has to fetch another. |
| five/stairs | After the third hit, or some time without one, both flights between five and three are gone. Dust comes up out of the stairwells. |
| five/after/n | Boots and voices on the stairs above five: 0 on the pond side, 1 on the hill side, where the rubble is torn away. |
| load0 | A bale of cloth in a hamper, to be carried onto the roof of the lift. |
| load1 | The same, a second one. |
| five/askew | The house gives a jolt, and whatever stands loose on the red floor slides two metres towards the shaft. Wood over floorboards. |
| lift/load0 | It stands on the lift, and the ropes creak. |
| lift/load1 | The second one stands beside it. |
| brake | The brake lever on the roof of the lift. |
| lift/brake | Somebody has let it go. |
| lift/go | A scissor gate shuts, and the lift goes down by a hand's breadth at a time. The basket of stones comes up on the other side. |
| lift/stops | It stops, level with four. Two men stand in front of it. |
| lift/chest | They have put a chest down in the car, right under the grating, with their lamp on it. |
| lift/looks | One of them points up at the grating. |
| lift/knock | He knocks twice on the wall: off it goes. |
| lift/pebbles/n | A hit on the house. Grit runs down the shaft onto one half of the roof, 0 or 1, and something big knocks from wall to wall above, louder each time. |
| lift/stone | It lands on that half of the roof and stays there. |
| lift/face | The younger of the two on four stands at the open door as they sink past, eye to eye. His mouth is open, and nothing comes out. |
| lift/jam | The basket has caught on the mesh. Sparks, a jolt, and everything hangs still. |
| hook | The basket, to be pushed off the mesh. |
| lift/hook | Somebody pushes. |
| lift/lamp | One of the two has come back to the edge of four and holds a lamp out into the shaft. |
| lift/free | The basket goes on, and so do they. |
| lift/hands | The doors on three jerk apart by a hand's breadth, and there are hands in the gap. They are bandaged. |
| lift/heard | They have been heard. The two run out from under it. |
| lift/cut | The rope is let go. Three seconds, straight down. |
| lift/down | It stands on three, and the doors fall outwards. |
| lamp | The surgeon's lamp, for somebody with a steady hand. |
| ward/light | It has been held until he had finished. |
| ward/hit | A stone hits the house while he sews. The lamp shakes, and the bags swing. |
| ward/crack | A crack runs along the ceiling over the front windows, and something trickles onto the men under it who cannot get up: two, or three when more than two of us play. |
| post | A bed on its end under that crack, to be leaned on. |
| ward/lifted | Somebody has the first of them on his back. |
| ward/plaster | A lump of the ceiling comes down on whoever has just walked under the crack with somebody on their back. |
| ward/post | Somebody gets his shoulder under a bed that stands on its end. The ceiling groans once, and nothing trickles. |
| ward/slips | He has let go. It slides back down the wall. |
| post/wedged | It stands by itself now, between the floor and the crack. |
| ward/bed/n | Number n lies in the middle of the house, beside the others. |
| ward/empty | The beds are empty. One man is left, and the surgeon beside him. |
| rope0 | A rope on a shore on two, at the pond end of the front. It goes out through the window. |
| rope1 | The same at the hill end. |
| rope2 | The same at the back. It goes round the stairs, over two blocks. |
| two/rope/n | Rope n is cut and falls. The shore stays where it is. |
| two/alarm | Somebody between the shelves has been seen or heard. |
| two/pull | Out on the canopy two men turn a windlass, and all three ropes come in with nothing on them. |
| two/slack | They look at the end of a rope. The saw crew has understood, and runs. |
| two/gives/n | Shore n is pulled out from under the house. Dust, and the floor drops by a finger. |
| two/over | The last of them is gone, and it still stands. |
| two/nobody | There is nobody left at the windlass. |
| two/leans | The middle column is all but sawn through and begins to go. The shore beside it tips. |
| beam | The middle shore, to be put back under. |
| two/beam | Somebody has his shoulder under it. |
| two/presses | It comes up, slowly. |
| two/stands | It stands, with a wedge under it. |
| last/up | The last man is on somebody's back. |
| bridge/raised | Somebody steps out towards the bridge, and two rows of crossbows go up along it. |
| bridge/lowers | The first of them lowers his. The others follow one after the other, as the man on somebody's back comes past them, and take a knee. |
| bridge/shakes | One of them is a boy. His hand shakes, and the bow with it. |
| bridge/bolt | A bolt goes into the planks beside whoever carries the man. It never hits anybody. |
| bridge/up | All of them have theirs up again. Nobody moves. |
| bridge/pushed | A hand comes from beside the boy and pushes his bow down. The others lower theirs. |
| last/home | He lies on a litter up the bank, beside the van. |
| last/held | One of theirs has a corner of his cloak in both hands and draws him to the edge of the boot. |
| last/loose | He has let go of the cloak. |
| pact/broken | Somebody has fired. The crossbows come up again. |
| drive/off | The van starts, with its lights on. |
| drive/halt | A sergeant stands in the lane between the blocks with his hand up. A wagon stands across it behind him. |
| drive/stood | The van stands. The light inside is on. |
| drive/looks | He walks along the side of it and looks in through the window at the back. |
| drive/pass | Four men lean on the wagon, and it rolls out of the way. He walks ahead. |
| drive/throw | One of their own engines throws, right over their heads. |
| drive/kin | A man steps out of the ranks and goes up to the van. |
| drive/found | He has found who he was looking for, and goes down on his knees at the window. |
| drive/touched | Somebody has got out and put a hand on his shoulder: one of the four, or the night guard. He stands up. |
| drive/through | They are out of the ranks. The sergeant points at the carts. |
| film/brothers | At the carts. The doors open, the wounded man is drawn out on the cloak, and the two are together. |
| drive/lena | Everybody has got out, so the sister sits down behind the wheel. |
| drive/broken | Somebody has fired out of it. From now on it is a chase. |
| drive/home | They stand at the carts, beside a fire, and he is lifted out. He turns round to them once more. |
| planks | A thing, in `lean`: the boards across eight with somebody shut in behind them. One pulls at them from the groan until the first jolt takes them; hands alone are never enough. |
| mast/shoulder | Somebody sets his shoulder to the foot of the mast. |
| mast/lets | He lets go of it before it has gone. |

## 10 · Epiphany

| Signal or prop | What the player sees |
|---|---|
| film/epiphany | Snow past the lantern on the courthouse. A bulb goes into a dead string, turns, and lights once. Then the party from behind, in a dark yard. |
| trial/seen | Four hundred people in torchlight, and one woman on a stage. |
| trial/name | Heads go down, then knees, outwards from the dock like a wave. The next one is led out of the north door. |
| crowd/cough | Somebody coughs, far back. Nobody turns round. |
| stay | A small awning on the first roof hangs by one iron pin with a lamp over it. |
| stay/fall | It drops on the two lookouts who sat under it. |
| awning | The awning over the stage hangs by the same pin, larger, and lit. |
| judge/chair | The judge moves his chair aside without looking up. For fourteen seconds whoever sits there is his clerk. |
| trial/ends | Nothing at all for most of a second. Then the crowd breaks from the middle outwards. |
| trial/awning | Canvas and a foot of snow come down on her four guards. |
| trial/judge | The judge stands up and points. |
| trial/shot | Her guards drag her toward the door. |
| trial/walked | Somebody stands beside her who was not called. |
| trial/behind | The judge looks at who is sitting next to him. |
| trial/opened | The reader stops in the middle of a name. Behind him a door has opened. |
| awning/fall | The canvas folds over the guards in a cloud of snow. |
| okafor/runs | She is off the stage and across the street before anybody shouts. |
| square/dark | Torches lie in the snow and burn. There is a road of footprints to each of the four gaps. |
| charge | A powder charge sits in the alley wall of the saloon, its fuse hanging loose. |
| wall/fuse | The fuse spits and burns toward the wall. |
| wall/through | The wall goes in, and brick runs across the saloon floor. |
| ram/begins | Somebody in the next house counts to three. |
| ram/atn | Which boarded doorway they are at, for the dust and the light. |
| ram/blow1 | Plaster jumps off the wall and the bottles ring. |
| ram/blow2 | Bottles fall. A line of light shows in the wall. |
| ram/blow3 | The boards bend. |
| ram/through | The boards come in, with men behind them. |
| bulb/saloon | A bulb in the saloon tries twice and lights. |
| bulb/taproom | A bulb in the taproom tries twice and lights. |
| bulb/harvers | A bulb on the ground floor of Harvers tries twice and lights. |
| bulb/barfish | A bulb in the kitchen of the Barfish tries twice and lights. |
| bulb/root | A bulb in Root Collar tries twice and lights. |
| bulb/hers | One electric light, upstairs at Harvers, in a dark row. |
| lawn/file | Eight men step out of the ranks on the west lawn and come over. |
| jukebox | A jukebox against the wall of the saloon. |
| saloon/plays | It has been hit, and it plays. |
| phone | One telephone on top of a crate of others. |
| root/ring | It rings, and slides a little. |
| root/up | Its screen goes dim. |
| court/still | A quiet hall. A ring of candles, and somebody large under it. |
| court/knock | Dust jumps off a wooden door. Somebody is knocking from inside. |
| court/knocks | The same, from further away. |
| captain/goes | The judge turns his back on the Square and walks in through the north door. |
| captain/stands | He gets up from his knees, without hurry. |
| captain/draws | The sword goes back over his shoulder. One second. |
| captain/swing | It comes round, five metres wide. |
| captain/kneels | His knee gives way and he puts a hand on the floor. |
| captain/buried | He is under the iron. He is getting up. |
| captain/yields | He looks at the first of the forty, kneels, and lays the sword down. |
| captain/falls | He lies under his candles, and nobody comes to the door. |
| pilgrims/dead | Nothing now: he is remembered as dead, and does not stand on the field on January 13. |
| pilgrims/paroled | Nothing now: he is remembered as one who yielded, and does not stand on the field on January 13. |
| chain | The chain of the ring is tied round the gallery rail with a pin and a lamp. |
| knot | The same knot, for somebody who stands beside it. |
| market/alarm | Somebody has seen what is under the coat. The heads nearest to it come round. |
| rows | A fire in a basket, and two people beside it who are not talking to you. |
| rope | Forty candles on a cask lid, one for each, and two people who count them. |
| chair | A second fire, on the slope behind the judge. |
| book | A ledger on a cask, and two people who have to keep it. |
| heard/rows, heard/rope, heard/chair, heard/book | They have said what they had to say, and look into the fire. |
| hoods/comes | A sergeant has seen who did not kneel, and comes over through the rows. |
| hoods/looks | He stands in front of somebody and looks at their hood. |
| hoods/goes | The sergeant turns away. A listener who stands still can look back at the pair. |
| trial/laugh | A short laugh, from one of her guards. Nobody else. |
| trial/taken | The captain nods, and two of them take her by the arms. |
| trial/bit | She has bitten one of them, and nobody holds her any more. |
| relic/sold | One thing less on the rug. |
| relic/folds | He throws the four corners together. |
| boots | Two pairs of boots at a fire. One is dry, and it stands on the wrong side. |
| boots/back | It stands where it belongs, and two men shout at each other. |
| knots/given | An old hand opens. The string lies in the snow, with twenty-four knots. |
| flask | A folding chair with a blanket, a flask and a candle. Nobody stands there, and nobody steps on it. |
| seat/shared | The man beside it unscrews the flask and pours. |
| saloon/stops | The record is over. The jukebox goes dark, and everybody in the room looks round. |
| engine | A generator on the little stage, its cord hanging out. |
| generator | The same one, when it has to go out of the door: heavy. Her cable hangs in front of the taproom, with a spark at its end. |
| engine/runs | It coughs, shakes and runs, and the lights over the stage come on for the first time in years. |
| boys/go | Three boys put down what they held and go out by the front door, one after the other. |
| panel | The panel of the big oven, with one button that is lit. |
| again | The same button, once they stand in front of the oven. |
| oven/speaks | The oven lights up from inside and beeps. |
| ring0, ring1, ring2 | A telephone on a crate, one further back than the other. |
| calls/n | The n-th of them rings and slides a little. |
| calls/upn | Somebody has picked it up. |
| free/saloon, free/taproom, free/harvers, free/barfish, free/root | Whoever was kept there runs, and one more point of the star over the saloon has light. |
| room/name | They are upstairs with her and take hold of something. |
| wire/dark | Her window goes out. She needs the fuse. |
| wire/come | One candle at the foot of her stairs, and boots of more than one man. |
| push/beam | Four men in her back yard take up a beam and come in step. |
| ram/blow | It hits the wall on the landing while they turn it across. |
| ladder/fall | They let go of it. It lies on the floor of her room. |
| taper | The one candle on her stairs, in the hand of whoever is in front. Everybody behind him is in the dark. |
| beam | The beam itself. It is where it is: on four shoulders, across the landing, on the floor. |
| captain/leans | He is out of breath, and leans on the sword. |
| captain/grips | His fist closes over the key, and he gets up. Whoever had a hand on it is pushed off. Once. |
| belt | The key, on his belt. It is where he is. |
| now/free-saloon, now/free-taproom, now/free-harvers, now/free-barfish, now/free-root | Nothing new, as above. |
| pull0, pull1, pull2 | The cord of the same generator, now in front of the taproom, one pull after the other. |
| engine/stops | It chokes. The lights over the stage go out again. |
| engine/drags | Four hundred pounds of iron on floorboards. Said again every 1.3 s for as long as it moves. |
| door/looks | One of them looks in by the front door of the taproom, sees what screams, and shouts. Once more each time those outside are all there and come in together. |
| door/wedge | A shove against the front door. Five of them and it is shut. |
| door/brace | They drive a wedge under it, two blows. |
| wedge | The wedge under the front door, outside. |
| door/free | It flies out from under the door, and the door swings open. |
| engine/coughs | It turns over and dies. For one second the whole star over the saloon burns, and lights the street as far as its east end. The first time a single man stands there and turns his head. |
| march/halt | Second and third pull. Twelve men in the street, out of the dark, stand still in the middle of a step for as long as there is light: half way the first time, within reach the second time. |
| star/on | Over the saloon a star of bulbs as large as a room warms up, one point after another. It has been dark for nineteen years. |
| dome/whistle | Something large is in the air, and coming closer. |
| mast/struck | A burning stone hits the saloon at the foot of the mast. Dust, embers, and a groan of steel. |
| mast/falls | Sixty metres of mast go over, away from them, across the whole street, with her star at the end. |
| mast/lies | It lies from the saloon to the dome, and it holds. There is a way. |
| roof/falls | The roof behind them goes in. |
| mast/sinks | The foot of the mast drops two metres into the house. Everybody on it is thrown onto hands and knees. |
| mast/gable | It strikes the gable of the courthouse and folds over it: tiles, stone, dust, and the old bell in the dome speaks once. |
| mast/sinks/1, mast/sinks/2 | It gives again, lower and more crooked each time. The second time the gable goes in under it. |
| mast/tears/0, mast/tears/1, mast/tears/2, mast/tears/3, mast/tears/4 | A length of it tears off behind them and falls into the street. |
| mast/slips | The last of it goes through the shell of the dome, and they with it. |
| bridge/creaks | They are inside the dome, on six planks, with the star in front of them and forty candles under them. The planks complain. |
| moment/hauled | Somebody has them by the collar and sets them down with the others. No picture. |
| dome/hit | The dome comes in on one side: her star, with a mast behind it, or for those who are in the hall already, a stone. Blue evening and snow fall through the hole. |
| ring/falls | One end of the bridge drops, jerks, swings to the other side, and then all of it goes. |
| ring/lands | Iron on stone. Three candles in four go out. Then it is quiet. |
| waiting | A door of pew seats with a bar across it, in a wall of pews, and light in the cracks. |
| waitingShut | No picture: as long as it is active, that door is shut. |
| court/door | The bar comes out of its hooks, the door swings in, and ten people stand up from the floor. |
| names/begin | They come out of the north door in ones and twos and stop at the snow. Those who ran are back at the edge of the light with nothing in their hands. |
| page | The page lies on the table, with forty names on it. |
| names/page | Somebody has picked it up. |
| film/names | Two still pictures: all of them, small, in the snow, and then her with the page. |
| names/read | She reads. People answer. One does not. |
| names/bulb | She puts the page away and reaches up. |
| freed/square | The bulb lights, then the string, then every shop round the Square. |
| now/over, now/hers, now/canvas, now/gap, now/ring, now/dome, now/mast, now/door, now/saloon, now/taproom, now/harvers, now/barfish, now/root | Nothing new. The mission says every four seconds what has happened and stays so, for whoever joined late. |
| snow/helmet | The snowman in the yard gets a helmet, and it sits crooked. |
| snow/straight | Somebody has put it straight. |
| snow/second | There is a smaller one beside it. |
| snow/third | There are three of them. |
| snow/knocked | The helmet lies in the snow. |
| snow/trodden | Somebody has come through the snowman in a hurry. 2.5 s later he is what is left of him. |
| snowman | The snowman, for whoever wants to put the helmet straight himself. |
| helmet | The helmet on it, for whoever wants to shoot at something. |
| chalk/n | On the wall beside the n-th bar somebody writes C + M + B, one line after the other. |
| count/n | Under it, one stroke for each man who sleeps there. |
| chalk/stop | The writing stops where it is, in the middle of a letter. |
| king/bean | He has bitten on something. From now on he wears a pint measure on his head. |
| king/drinks | He lifts his cup, and everybody lifts his. |
| king/share | One of them points at the piece that nobody has touched. |
| slice | A piece of cake on its own tray, a little apart. |
| shop/open | The man with the broom goes to his door, holds it, and goes in first. |
| candle/covered | A hand goes round the candle in the window over the yard. |
| candle/clear | The hand is gone. |
| candle/basket | A bucket comes down on a cord, stays for some seconds and goes up again. |
| candle/out | The window is dark. |
| candle | The candle, for somebody with a gun. |
| bag | A school bag behind a tree, thirteen batteries in a row beside it. |
| walt/found | The bag is open. |
| plug | The end of a string of lights, and a socket. |
| tree/on | The tree lights up from the ground to the top of the ladder, and no higher. |
| bread/given | A loaf goes in at the window of the waiting room. |
| bread/met | He leaves the loaf, puts a finger to his lips and points at the boarded east door. |
| nails | The boards over the east door. The nails are only pushed in. |
| vigil/round | On the south steps somebody lights candles, one after the other. |
| vigil/wind | The wind takes most of them. |
| vigil/all | All forty burn. |
| light | The candles, for somebody who wants to help. |

**The crowd** is moved by the mission itself and drawn as it stands: it needs no staging. The ring, its bridge and its candles are drawn by the score from the same keys the simulation uses ([ring.ts](10-epiphany/ring.ts)). So are the bulbs of the star, wherever it goes ([moment.ts](10-epiphany/moment.ts)); the engine draws the steel.

## 11 · Last Mile

What happens on a car is heard from inside it: close, dull, through the roof. What happens beside it goes past.

| Signal | What it is |
|---|---|
| cooler | The cooler on the steps, to be picked up. |
| bonnet | The truck's hood: held for two seconds. |
| her | Where Mrs. Ybarra is, for the stage. Nobody can use it. |
| film/key | Opening: a key, a needle that does not move, dogs in the mirror. |
| cooler/up | A cooler goes down on a metal bed. Ice shifts in it. |
| engine/starts | Under the hood something catches. The engine coughs three times and runs. |
| crew/up | Three men get up from the kerb at once and run. Mail, boots, no word. |
| crew/drives | Two doors slam, the gears scream, and a truck that is not theirs leaves with its tyres smoking. |
| crew/shoves | Somebody has hold of the door of the truck that is just being stolen, and is pushed off it by the man on the bed. A hand on a jacket, a door |
| crew/ducks | Bullets have hit the back of their cab. The one at the wheel shouts and pulls his head down. The sparks have their own sound. |
| crew/aims | On their bed one winds and lays his crossbow on the tailgate. Three quarters of a second until the string. |
| crew/stalls | Far ahead the engine of their truck coughs and dies. They shout at each other, and one gets out his whip. |
| crew/lifts | One of them lifts a full cask over his head. It is the moment to pull over. |
| crew/hits | The cask bursts on your hood. Staves, water, and most of your speed gone. |
| crew/misses | It bursts on the street beside you and rolls away behind. Also when one falls off their bed by itself: as the stalled truck jumps, and as they jump the kerb. |
| cask/<n>/gone | One cask fewer on their bed. No sound of its own. |
| leap | Somebody steps from one moving car into the other. Wind, a boot on metal, a door. |
| truck/ours | The driver goes out on the left, and you have the wheel. |
| riders/horn | Behind you, two streets away: a short horn, then hooves that become louder. |
| riders/stands | Right beside you a rider stands up in his stirrups. Leather, breath. A second later he is on your bed. |
| riders/reaches | Right beside you a rider lets go of his reins and leans over for her. A second and a half. |
| riders/misses | His hands close on nothing. He swears. |
| riders/falls | A rider goes down. The horse runs on without him. |
| bed/lands | Two boots land on the bed behind you. The springs give. |
| bed/sways | He loses his footing and grabs the edge. |
| bed/steps | His boot comes forward on the metal, right behind the cab. The truck gives a little. 1.2 s before the blow |
| bed/raises | Behind your head somebody raises an axe. Nine tenths of a second. |
| bed/falls | He goes over the side with a shout that stays behind. |
| spear/breaks | A pike breaks on the grille. The car nearly stops. |
| trunk/knock | Three knocks from inside a wicker trunk, a pause, three more, less patient. |
| trunk/opens | The lid flies up. Somebody has been waiting for that. |
| guest/taken | She is off the bed and across a saddle. She does not scream, she scolds. |
| guest/reaches | You are level with him, and there is a hand on her coat. |
| guest/falls | He goes down, she is on her feet, with the cooler. |
| guest/back | She sits down again and knocks twice on the cab. |
| lift/horn | A car horn around the corner: somebody has left you one. |
| truck/spills | In the first corner of the car park the top casks go over the side and burst. |
| truck/scrapes | The thief scrapes the truck along a wagon or a pillar: metal on wood or concrete, and sparks. |
| truck/knock/# | At each of the four half wagons something of the truck stays behind: 1 the tailgate hangs on one hinge and drags, 2 a lamp is out. |
| garage/in | The truck comes in under the concrete, tyres on a smooth floor. |
| garage/shouts | A man on the parapet beside the ramp shouts, about a second before he jumps onto the bed. |
| garage/leap | The last ramp. The gears, then nothing but the engine. |
| garage/lip | The edge of the top deck: the rail breaks, and it is quiet for a second. |
| garage/lands | The truck hits the ground and slides. For a moment the rest of the world is lower. |
| garage/falls | It stands, and he looks at the house he has come from: a crack, a sag, and in the next four seconds storey after storey from the top. |
| garage/over | The last storey is down, and the cloud comes over the road. The metal of the truck ticks. |
| wagon/breaks | You go through a wagon. Boards, hay, a wheel that rolls on by itself. |
| wagon/<n>/gone | That wagon is firewood now. No sound of its own. |
| wall/drum | From beyond the wagons a slow drum. They have seen you. |
| wall/breaks | The chain parts, and the line of wagons is open. |
| gold/light | The sun is under the clouds. No sound of its own. |
| rival/horn | A car horn behind you, held down, by somebody who has just found it. |
| rival/out | Their second truck runs out without a driver. |
| car/home | The engine is switched off. It ticks. Somewhere a screen door. |
| wall/aims | On the wagons somebody calls one word, and three cords go tight. Eight tenths of a second. |
| wall/volley | Two to four crossbows, one after the other. Bolts go into asphalt and boards. |
| camp/alarm | One man shouts, a pan is beaten, and everybody by the fire is on his feet. |
| camp/jury/looks, camp/jury/points, camp/jury/shouts | Three men on a beam: they stop talking; one whistles through his teeth, low; all three shout. |
| camp/jury/3 | Three shields go up and are beaten with fists. They like it. |
| pin | The pin is out. No sound of its own, wagons/loose is the sound. |
| wagons/loose | An iron pin on asphalt, and then two long chains that run out through the spokes. |
| oxen | A flat hand on a very large animal. |
| oxen/bolt | Two oxen, offended. Hoofs, a yoke that creaks, a wagon dragged sideways over a kerb, and after two seconds it comes apart. |
| hers/wheel | The truck behind the wagon starts, the gears scream, and somebody leans on the horn. |
| hers/up | A hand, a grunt, boots on the bed of the truck. |
| camp/mare | Where the mare is, for the stage. Nobody can use it. |
| camp/mare/runs, camp/mare/stands | A mare pulls a peg out of the grass and runs beside you; she slows, snorts and stays. |
| riders/meet | Horses from the front, over grass. |
| hers/brakes | Seven tenths of a second of nothing, and then four tyres and whoever was not holding on. |
| hers/yours | The hand brake, and the engine ticks over. |

**Life.** Small situations beside the way, `life.ts`. Each prop stands where it is heard.

| Signal | What it is |
|---|---|
| life/shrine | The parking meter with its candles, to be used on foot. |
| life/dog | The dog by the street, to be used on foot. |
| life/jury | The bucket of shells beside the jury, to be used on foot. |
| life/guard | The first aid box of the guard with the red disc, to be used on foot. |
| life/smith | Prop: the tool chest beside his brazier. |
| life/mare | Prop: her saddlebag. It moves with her, and can be used only while she stands. |
| life/drum | Prop: a kettle drum on its side. It moves. |
| life/joust | Prop: the door of a car with a lance through it. |
| life/kite | Prop: the rope of a kite. |
| life/light | Prop: batteries beside an open car. |
| life/shrine/coin | A coin falls into a parking meter, and a small bell answers. |
| life/shrine/over | The red flag comes up behind the glass. A click. |
| life/shrine/used | Somebody has turned the handle: it buzzes, and four men are on their knees. Can repeat. |
| life/shrine/bread | One of them gives you what he has. |
| life/shrine/spoiled | They run. The candles go over. |
| life/dog/barks | Two barks, at the trunk. Can repeat. |
| life/dog/used | Somebody strokes him. A whine. |
| life/dog/runs | He runs after a truck. |
| life/dog/spoiled | He runs home. |
| life/dog/home | He has heard your engine, before anybody else on Holland Street. Two barks. |
| life/jury/<n> | They give 0 to 3 shields for how you drive. 3: three men cheer like three hundred, behind you. 0: one laughs. |
| life/jury/prize | A rivet is hammered in, somewhere on your car. |
| life/jury/ducks | Three shields go over three heads. |
| life/jury/used | A bucket of shells is taken from a beam. |
| life/jury/spoiled | You have driven at a jury. |
| life/guard/shows | A red disc swings over to the half of the street that is free. |
| life/guard/passes | You are level with the wagon. No sound of its own. |
| life/guard/whistles | A whistle behind you: well done. |
| life/guard/despairs | You have gone through it all the same. |
| life/guard/ducks | A shot. She is down beside her stick. |
| life/guard/jumps | You have driven at her. |
| life/guard/used | A first aid box is opened. |
| life/smith/hiss | A nail goes into a tyre: a hammer, then air for two seconds. Four times in 88 s. |
| life/smith/misses | You have gone past, and he has hit something else. A clang and a shout, behind you. |
| life/smith/used | A tool chest is emptied over your engine. |
| life/smith/spoiled | A hammer is dropped. He runs. |
| life/mare/runs | A horse falls into a gallop beside you. Hooves on grass until `life/mare/stands`. |
| life/mare/stands | She has stopped. A snort. |
| life/mare/used | A buckle. |
| life/mare/spoiled | She screams, and is gone. |
| life/drum/rolls | It has got away from them: a barrel of thunder, seven seconds, down the slope. |
| life/drum/slips/<n> | The same because of you, from n ninths of the slope. No sound of its own: `rolls` follows. |
| life/drum/helped/<n> | Four hands more. It goes up. |
| life/drum/beats | Three slow strokes, from the top. Can repeat. |
| life/drum/ducks | Two students are behind a drum. |
| life/drum/hit | A car hits a kettle drum. One stroke, and it bounces. |
| life/joust/chirps | A hoarse car alarm, once. |
| life/joust/alarm | All of it, nine seconds. |
| life/joust/used | It is quiet. |
| life/joust/shot | It holds one tone for six seconds, lower and lower. |
| life/kite/lifts | Wet cloth fills with wind, and somebody loses the ground. |
| life/kite/pulls | The same, twice as high, because you went past. |
| life/kite/used | You hold on with him. |
| life/kite/free | A rope runs through two hands, and a big cloth flaps away. |
| life/light/swaps | Two clamps, off and on. A string of bulbs hums. |
| life/light/used | One battery more, and it stays on. |
| life/light/ducks | A shot: it goes out. |

## 12 · Quiet Floor

Acts: candles, quiet, dark, fire, door, names.

| Cue or prop | What it is |
|---|---|
| rope | The bell rope, three seconds with a knife on any of the floors it passes |
| silence | The same rope, shot through |
| cable | The wire of the alarmed door, by the foot of the south-west stair |
| lock | The lock of that door once it is being pushed against: a shot opens it. |
| exit | The alarmed door from inside |
| breakIn | The alarmed door from outside |
| exitShut | No picture: as long as it is active, that door is shut. |
| switch | The switch on floor 4 that ends the alarm |
| list | The list on the lectern on floor 7 |
| names | The list on the bench |
| film/pen | Opening: a pen that stops because it has heard you |
| monk/stops | A pen stops scratching. The most important sound of the mission, at the man |
| monk/writes | It scratches again |
| monk/goes | He gets up and goes for the rope. Sandals, fast |
| monk/finds | He has found the end of the cut rope |
| rope/cut | Fifteen metres of rope fall down the stairwell |
| rope/shot | The same, after a shot |
| alkek/bell | The bell, once, enormous, and it hums for eight seconds |
| alkek/horn | A horn instead of the bell |
| alkek/door | An electric alarm. Nobody in the building has ever heard one |
| alkek/dark | Every candle goes out |
| alkek/candles | They light them again |
| alkek/still | It is over. Only wind |
| wick/out | Somebody has snuffed a desk candle |
| wick/desk | The candle of the brother at the desk. `wick/desk/lit`: he has fetched a new light |
| wick/kettle | The same, by the coffee bar |
| wick/maps | The same, on floor 3 |
| wick/ringer | The same, beside the rope on floor 4 |
| wick/reader | The same, in the lab |
| monk/sighs | His candle is out. He sighs and gets up |
| monk/finds-him | He has found one of his own on the ground |
| novice/rings | A small handbell on floor 5: they have seen your lamp |
| blind/near | He is within six metres. Your own heart and breath |
| blind/cane | The Archivist's iron-shod stick, left, right, while he walks |
| blind/hears | He stops. He has heard something |
| blind/lifts | He raises his arm |
| blind/strikes | A blow with an iron staff |
| blind/loses | He has lost you, and breathes |
| blind/dead | He lies between his shelves |
| list/taken | Somebody has the list. Sheets fall |
| readers/free | Four voices stop reading in the middle of a sentence |
| cable/cut | A click, and the green lamp is out |
| door/alarm | The door alarm, until `door/opens` |
| bar/west, bar/east | The two ways into the lobby that one can stop with a table, 1.6 s of pushing. Active while the alarm rings |
| bar/west/stands, bar/east/stands, bar/west/breaks, bar/east/breaks | The table stands in the way; 17 s later it is wood |
| hold/west/comes, hold/east/comes, hold/stair/comes | Men, from there. Boots on carpet, then on stone, eight seconds before they are in the lobby |
| hold/west/knocks, hold/east/knocks, hold/stair/knocks | They stand before a way that is shut, and hit it |
| hold/fire | The fire has come down the south-west stair. Nobody comes that way any more |
| readers/hold, readers/gives | The four readers lean against the way in the east. 24 s after the push they cannot any longer |
| door/off | Somebody has switched it off |
| door/opens | The lock lets go and both leaves swing out onto the steps |
| names/read | A page is turned |
| stacks/safe | The people with the books are alive |
| stacks/lost | Fewer than four of them are. The binder is missing at the breach and in the class of January 13 |

### Life

What the small situations say (`12-quiet-floor/life.ts`). Nothing here has a sound yet in `src/client/audio/told.ts`. Without a place it comes from the prop named in brackets.

| Cue or prop | What it is |
|---|---|
| exam | The copied page, only while he is at the counter |
| life/exam/writes, life/exam/doubts, life/exam/looks-up, life/exam/corrects | A pen; it stops; leaves are turned fast; two short strokes (exam) |
| life/exam/taken, life/exam/misses | Paper is drawn off a table. He looks for it: a stool, a sigh |
| life/exam/stops, life/chest/stops, life/priest/stops, life/chess/stops | He has noticed something. Always with `monk/stops` |
| life/exam/spoiled and the same for the others | He is certain, and puts down what he holds |
| strap | The strap of the next book chest, 1.5 s with a knife |
| life/chest/up, life/chest/down | Two men lift, two men set down. In between their feet and the wood, loud: whoever is near is covered by it |
| life/chest/cut, life/chest/crash, life/chest/gathered | A strap half through. Forty books on a floor, very loud. The lid |
| life/chest/stacked/1 to 4 | One more under the window |
| blanket | The sleeper's |
| life/sleeper/covered, life/sleeper/father, life/sleeper/slips | Somebody, or the Archivist, pulls it up. It slides off |
| life/sleeper/wakes, life/sleeper/calls | He wakes. One word, half asleep |
| volume, gap | The missing volume on the cart on 2, and where it belongs on 3 |
| life/priest/looks, life/priest/gap | His lamp comes out to the landing. He stands before the gap |
| life/priest/volume, life/priest/back, life/priest/finds | Taken, put back, found: he laughs without a sound |
| slot | One of the three books on the ground outside, through the flap |
| life/slot/comes, pushes, falls, back, hides, runs, home | A woman in soft shoes. `falls`: a book on stone |
| life/slot/thanks, carries, laid/1 to 12, pushed/1 to 3 | The novice with it, on his way to the cart. `pushed`: by a player |
| shoes | The row at the foot of the stair, as often as one likes |
| life/shoes/off/0, life/shoes/on/0 | Player 0 has left his shoes there, or put them on again |
| mic, micShot | The microphone at the desk on 2. The same, shot |
| life/voice/1 to 4 | A chime and a woman's voice out of a ceiling, 11 s: closes in fifteen, ten, five minutes; closed, good night |
| life/voice/dead | It breaks off |
| board | The chessboard, only while he is away |
| life/chess/sends, answers, moves, wax, moved, stares, mate | A lamp in the window and one across the Quad, and what happens on the board |
| lookout | What the student on the half landing has to give |
| life/tally/holds, waves, takes, gives, hides, out | He holds up his hand, he waves on, he gives, he is gone, he is outside |
| plug | The plug of the headphones on 6 |
| life/phones/hums, loud, off | A few bars, wrong. Nine seconds of music out of something very small. Nothing |

### The fire

What the big moment says (`12-quiet-floor/fire.ts`). Nothing here has a sound yet. All that was quiet becomes loud here, so the first of it should be very small: a pen that stops. After `fire/pages` it should be quieter than before.

| Cue | What it is |
|---|---|
| fire/nods | A pen stops, and nobody has been heard. A head on a table, 2 s later a candle that rolls |
| fire/line | Paper catches, and the flame runs along a line overhead: a flutter that comes closer |
| fire/beam | Wood gives over the passage. One second later a beam comes down with sparks |
| fire/out | The line burns on along the passage, past them. Behind them the ceiling shuts the way |
| fire/far | The far half of three floors falls into the well, one after another, 0.8 s apart, with all the stacks. Then the draught: the fire breathes in |
| fire/near | The near half. Cords snap, and a heavy cloth unrolls, seven metres of it |
| fire/slide | They hang on the cloth. Shelves come over the edge at every floor, books past the ears |
| cloth, jump | The lines themselves, `fireCourse.lines` |
| fire/smoke | Everything dull. Coughing, and in it a stick |
| fire/taps | The Archivist's iron-shod stick, twice a second, at the piece `cane`. The same sound as `blind/cane`, and now it means: this way |
| fire/rings | If he is dead: the novice's handbell instead |
| fire/spread | The two who hold the cloth stand on either side under it and pull it tight |
| fire/rows | Five shelves, one pushes over the next, 100 books each |
| fire/cane | He walks on, hands on shoulders behind him |
| fire/sheet | The edge of floor 5 gives way behind them |
| fire/caught | Somebody lands in a cloth that two men hold |
| fire/bell | Iron groans for 1.5 s, then the bell falls from floor 4 to the cellar and rings at every edge. The loudest sound of the mission |
| fire/pages | Nothing. Pages come down, a far crackle, nine seconds. No music |
| fire/home | The people from floor 5 are outside |
| fire/slot/1 to 12 | One more book out through the flap, every 4 s |
| fire/saved/0 to 13, fire/saved/blind | Who sits in the grass afterwards. For the stage, no sound |

## 13 · Bus Loop

| Signal or prop | What the player sees |
|---|---|
| film/rain | The Mall in the rain, the bus with its hazards on, four people from behind. |
| vault/call | Somebody of ours calls down from the half landing, to those who stand under the desk and cannot see the west doors. |
| vault/lead | He goes ahead, up the second flight. |
| vault/light | Twelve seconds later they are still below: a light on the landing. |
| vault/rally | Too few are left below to stop anybody: a shout and a drum from the west doors, and men come in twos and threes. |
| vault/west | They are up, and he shows them the west doors. |
| bus/horn | Three short blasts from the loop, heard from anywhere on the Mall. |
| bus/lamps | Hazard lamps and the driver waving beside the front door. |
| found/ballroom | Nine people get up from the ballroom floor. |
| found/jackson | Five people leave the room on the second floor of Jackson. |
| found/deck | Four people leave a car on the top deck. |
| queue/ballroom | They join the line along the kerb. |
| queue/jackson | They join the line along the kerb. |
| queue/deck | They join the line along the kerb. |
| queue/down | Everybody in the line drops. A second later the arrows land around it. |
| tower/creak | The siege tower turns onto Student Center Drive. |
| hook/taut | The cable lifts off the road. |
| bus/go | Lamps off, engine, everybody inside. |
| bus/doors | The doors fold shut. |
| bus/loop | The bus stands at Tower Hall. |
| tower/here | It stands in front of the garage, its bridge in the air. |
| hurt/safe | The man who lay where the bridge comes down is out of its way. |
| tower/street | Somebody looks over the wall of the roof: the whole street full of men and torches, twelve metres below. Their noise all at once. |
| tower/comes | The queue turns round and looks up. |
| tower/bridge | It rolls the last five metres and drives the bridge through the parapet. |
| bridge/men | Eight men come over the bridge, two by two. |
| eye | The iron eye on the tower's rear beam, and the cable that hangs up to it from the bus. |
| tower/burns | Lee throws his petrol can. 1.3 s later it bursts on the side of the tower, and from then on the fire climbs, until the whole thing burns as it goes over. It burns on in the road for a minute. |
| bridge/more | The second wave comes out from under the roof. |
| winch/turns | A man on the fighting floor winds the eye up out of reach. |
| winch/free | Nobody holds the winch any more. The eye drops back to where it was. |
| ladders/both | More than one of the crew is here: then there are two ladders. Somebody who is alone gets the one beside the bridge. |
| ladders/up | The ladders against the parapet, left of the bridge. |
| ladderFar | The head of the ladder further from the bridge. Whoever pushes is rid of it. |
| ladderNear | The head of the one beside the bridge. |
| ladderFar/topple | It goes over backwards, with everybody on it. |
| ladderNear/topple | The same. |
| bus/driven | One of the crew has the wheel. The driver stands behind the front seats and counts. |
| bus/wreck | The bus goes into what is left of the tower. Planks, hides and sparks to both sides. |
| bus/jump | One more has thrown himself out of its way. |
| door/on | A man hangs on to the outside of the door. |
| door/off | He does not any more. |
| hook/on | The cable is in. |
| bridge/tips | The whole tower leans, and everything on it slides. 4.8 s later it hangs still until everybody stands on the roof again. |
| tower/falls | It goes on, over along the drive, and lies 5 s later. |
| tower/lands | Timber and dust on the road. |

**The other line** (`13-bus-loop/turn.ts`, the sign drawn by `stage/missions/13-life.ts`)

| Signal or prop | What the player sees |
|---|---|
| other/comes | Nothing yet. A few of the king's men set out for the end of a queue, from where nobody looks. |
| other/stands | They stand one behind the other at the stop sign, in front of the bus door, arms lowered. Everything around goes quiet. |
| stopsign | A bus stop's sign on a light post. It can be taken, and put down where there is room for a line. The prop is wherever the sign is. |
| other/up | Somebody has it in the hands. They follow. |
| other/down | It stands on the ground again. |
| other/waits | They have lost sight of it and stop. The first one looks for it. |
| first | The first of them. Holding use beside him explains what the line is for. |
| other/asks | The talk begins. |
| other/taxes | It is over. They turn round, all of them, and walk away quickly. |
| other/led | They stand behind the sign, out of everybody's way, and stay there. |
| other/bored | They have had enough and go home. |
| other/fight | They remember what they are. |
| other/won | Nobody of them is near the line any more. |
| other/over | The way to the door is free, and the war goes on. The last group waits a minute to be fetched, then sets out by itself. |

**Life** (`13-bus-loop/life.ts`, drawn by `stage/missions/13-life.ts`)

| Signal or prop | What the player sees |
|---|---|
| life/begins | Nothing. The rounds are counted from here. |
| tally | Where the driver is while he counts. Nobody can use it. |
| count/again | He leaves his door and goes along the line, one finger for each. |
| count/more | At the end of it he points twice at the same man and holds his head. |
| count/right | The number is right. A hand goes up. |
| count/home | He is back at his door. |
| nineteenth | The last one in the line. He is wearing the wrong helmet. |
| count/handed | He puts his helmet and his bolts down on the kerb. |
| count/ran | He runs. The helmet stays. |
| count/rides | He gets in with the others. |
| waiter | Where the woman from the shelter is. Nobody can use it. |
| card | The number on the shelter's board, lit from above. |
| number/up | It hangs in the windscreen of the bus. She takes her bag. |
| number/aboard | She sits behind the driver. |
| number/ducks | She crouches beside the bench. |
| number/gone | She goes towards Jackson. |
| attendant | Where the man at the parapet is. Nobody can use it. |
| look/warns | His lamp swings and is red, both arms up. The arrows follow in 4.5 s. |
| pan | A saucepan on the wall. |
| look/pan | It rings. |
| look/hides | He is down behind the wall, his lamp is out. |
| look/leaves | He takes the stairs. |
| button | The button on the post, on the side of the student centre. |
| sign | The sign on the other side, to be shot at. |
| cross/red | The hand is lit. They wait. |
| cross/white | The man is lit. It blinks for its last three seconds. |
| cross/pressed | The button lights up. |
| cross/angry | They shout across the street, and stay on the kerb. |
| cross/dark | Splinters under a dead sign. |
| soup | The cart, wherever it is just now. |
| soup/up | He sets off up the ramp. |
| soup/down | He sets off down the ramp. |
| soup/empty | He takes the lid off and points into it. |
| soup/rolls | It runs down the ramp, shaking. |
| soup/crash | It lies on its side at the foot. |
| soup/flees | He runs, the cart stays. |
| kettle | A pot on a stove. It steams, less and less. |
| camp/tea | It is empty. |
| mat | A mat at the white line. |
| camp/key | It is turned over. A key lies by the stove. |
| camp/spilt | The pot and two cups lie on their sides, the stove is out. |
| camp/shoes | The four pairs are gone. |
| bay/0 | The lamp over the first part of the deck, by the stairs, flickers and burns for eight seconds. |
| bay/1 | The same with the second. |
| bay/2 | The same with the third. |
| bay/3 | The same with the fourth, by the ramp. |
| lamp/met | He points up at the lamp. |
| lamp/both | It is dark for both of you. |
| fuse | A box with a lever on the wall by the stairs. |
| lamp/off | The lever hangs down, the four small red lights are weak. |
| lamp/flees | He runs, and one lamp after the other goes on. |
| seat | The free chair, the last on the left. |
| drill/guest | A ticket lies on it. |
| drill/met | The sergeant at the wheel points at the free chair. |
| drill/stop | They get off one after another. One chair falls. |
| case | The last of the eleven bags. |
| cases/open | It stands open. |
| cases/fall | They fall from the middle to both ends. |
| cases/taken | Two are left. |
| timetable | The page in the case at the stop. |
| hours/torn | Half of it is left. |
| hours/comes | The light at the stop is brighter. |
| hours/went | It is as before. |
| hours/flee | They duck, then run. |

## 14 · Office Hours

Made of acts, see its NOTES.md. The gun's direction is the place of the inactive prop `aim`.

| Signal or prop | What the player sees |
|---|---|
| siege/horn | A horn below, at the engines. Whoever is before the front window sees them turn an arm towards him. |
| stone/loose | The arm swings up and stops, and a stone is in the air. |
| stone/hit | The wall beside the stair bursts inwards. Dust, bricks on the landing, and the lamps swing. |
| crane/hangs | The load hangs at the edge of the seventh floor. Its lamp blinks. |
| crane/out | The brake lets go. The gangway drags off the floor, the bars fall shut. |
| crane/shot | Crossbows from the street ahead. |
| crane/rope | One of the two ropes goes. The load drops a storey and hangs askew. |
| crane/low | The drum of the winch slips. Nineteen metres down to the street, over the heads of a column. |
| crane/in | Through the corner of the porch and the roll-up door, into the forge. |
| crane/home | It stands. Dust, and the rope swinging in the hole. |
| film/printer | A trigger grows on a printer. The officer watches her work. Then the house from across the street. |
| forge/hammer | Two blows. The light behind the big window jumps with them. |
| bell/runs | A smith drops his tongs and makes for the bell. |
| bell/rung | It swings. Everybody knows. |
| bell | The alarm bell at the foot of the lobby stair. |
| bell/off | Somebody has taken it down. |
| chain | The chain on her bench. |
| chain/off | She is up and running. |
| bench/rule | The master of the shop has seen them. His hand is up, and every smith looks. |
| bench/come | He points at his table. The bellows stop, and the hall behind the lamp goes dark. |
| bench/talk | Three of them at one table, and hands on it. |
| bench/ask | He waits for a nod or a shake of the head. |
| bench/yes, no, none | Somebody has nodded, shaken their head, or done neither. |
| bench/back | He turns to his fire. Nobody watches their hands. |
| bench/look | Somebody has looked at the green tank, and he has seen it. |
| bench/taken | The gun from the table on the right is in somebody's hands. |
| bench/laid | It lies on his table, with the notches up. |
| bench/won, caught, drawn, silent, stays | How it ends: the prisoner breaks it all, he finds the shut valve, a weapon comes up, his patience is over, or the prisoner stays. |
| proof | One of the finished guns, on a table of its own under a lamp. |
| lay | The empty place on his table. |
| boiler/valve | Steam from the green tank, more each second. |
| boiler/burst | The forge goes. No more plate for anybody. |
| printers | Three printers at work. |
| printers/dead | Their lamps go out. |
| store/smoke | Yellow smoke out of the windows of Supple's aquarium hall. |
| drums | What stands behind the glowing window. |
| tap | The tap on the big drum, inside. |
| store/tap | It is open, and hisses. Everything in the hall flickers yellow. |
| store/gone | One flash, and then drum after drum. |
| hoist | The chain hoist, waiting to be started. |
| gun/turns | The chain is tight and the barrel moves. |
| gun/jam | Somebody has stopped the chain. |
| fuse | A burning match in a holder, once the barrel points at something. |
| gun/lit | Sparks at the touch hole. |
| gun/fired | The gun goes off and rolls back over its bed. |
| film/recoil | From the side as it fires, then along the barrel. |
| gun/hits | Wagons, camp or watchtower, whichever it pointed at. |
| door/lamp | The lamp at McCoy is on. |
| aim | Never seen. Where the barrel points. |

**Life.** Ten small situations, `content/missions/14-office-hours/life.ts`. `life/<id>/met` when somebody has come close and is looked at, `life/<id>/over` when it is broken off for good. `<id>` is wait, hats, printer, planes, hours, fish, flag, stamp, wedge or aim. Not every one of them has all three. Besides these:

| Signal | What there is to see and hear |
|---|---|
| life/wait | Three stamps, one after another. The three get up and go home. |
| life/hats | A hard hat taken from the shelf. |
| life/printer | A tiny screw picked up from the floor. He cheers. |
| life/planes | You let a paper plane fly, the whole length of the lobby. |
| life/hours | The hands of a wall clock are turned to five. Two chairs, two thank-yous. |
| life/fish | A bucket lifted, water. He calls the others out of the hall. |
| life/flag | You raise the spare red flag. Everybody around the gun lies down. |
| life/stamp | One stamp, very loud. The clerk calls the crew to the table. |
| life/wedge | An oak wedge pulled out, and the platform begins to roll. |
| life/peg | The wedge splits under a shot, and it rolls twice as fast. |
| life/aim | A box of cartridges lifted out of the grass. |
| life/wait/call | A hand bell, and a number called out. Every 22 s. |
| life/wait/call/0, /1, /2 | Which of the three thinks it was theirs. |
| life/hats/off | It has got loud: a hat does not help any more. |
| life/planes/fly | A paper plane leaves the gallery. It lands nine seconds later. |
| life/fish/down/<k> | Bucket number k (3 to 8) is set down in the row. |
| life/fish/done | The men from the hall have carried enough. |
| life/flag/up | A shout, and the red flag goes up for seven seconds. Every 24 s in `gun`. |
| life/flag/good | You have ducked with them. He salutes. |
| life/flag/down | The flag you have raised has fallen, and everybody gets up. |
| life/stamp/down | The stamp comes down on the wrong date. |
| life/stamp/shut | No more copies today: the crew goes back to the gun. |
| life/wedge/rests | The barrel has come to rest on the powder wagons. A long groan of wood, until then. |
| life/aim/shot | One shot of an old rifle, a flash and smoke. Somebody falls over. Nobody else is woken by it. |

**In front of the gun** (`way.ts`). The men and what they point at are the simulation's; `14-way.ts` draws the chalk line and the match.

| Signal | What it is |
|---|---|
| way/hush | The barrel moves, and everybody stops and points to the place before it. Once |
| way/on | Somebody stands in the barrel's line, and they watch |
| way/off | Nobody does any more, or a shot has fallen |
| way/arm | The master's arm goes down with the match, 1.3 s. Everybody covers their ears. Comes twice |
| way/dud | The first match has gone out |
| way/lights | The second one has not. `gun/lit` follows in the next tick, `gun/fired` 2.2 s later |

Wanted as sound: a crowd that falls silent at `way/hush`, cheers at `way/on`, holds its breath at `way/arm` and laughs at `way/dud`; a match that hisses out.

## 15 · Open Gym

Made of acts, see its NOTES.md. Where the herd is follows from `herd/go` and the way it took, see herd.ts.

| Signal or prop | What the player sees |
|---|---|
| film/broom | A groom sweeps the free-throw line and hangs the broom up. Then the gym from across the street. |
| gateFront | The bar across the front doors. |
| gateCourt | The bar across the gate to the arcade. |
| gateEast | The bar across the roll door of the east hall. |
| alarm | The red box on the wall of the courts. |
| board | The horn under the scoreboard. |
| board/horn | It sounds, long. |
| stable/hooves | Hooves on boards and one horse calling, from the courts. Every nine seconds until somebody is there. |
| herd/hush | Every head comes up. Nobody moves. |
| film/stampede | Every head comes up. Then the whole hall moves. |
| herd/go | All of them at once. |
| saddles | Four saddles on the rails of the treadmills. |
| job/saddles | They are on the four horses in the middle of the hall. |
| winch | A small winch at the edge of the pool, and the watering ramp drawn up on its chain. For whoever looks round: nobody is sent there. |
| job/ramp | The ramp goes down into the water. |
| horn | The lookout's horn on the ledge of the climbing wall. |
| job/horn | Somebody has it now. |
| ride/saddles | Four horses with saddles stand in the empty hall, in a row, heads towards the lobby. |
| ride/go | They go, all of them, and eight without riders with them. |
| ride/corner | The corner of the corridor. Hooves slip on the tiles. |
| ride/water | Into the pool. Spray to both sides. |
| ride/glass | One bay of the west glass goes, brick and all. |
| ride/sun | Out, three metres down, into the low sun. |
| ride/grass | Up the slope onto the field. |
| pass/forms | Far out on the grass riders come out of the dust, and form a line. |
| pass/hit | One of them has ridden somebody down. |
| pass/refuses | A horse stops before timber, and her rider does not. |
| pass/turns | They are through, and wheel. |
| pass/two | They come again, half of them from the left, and then the others from the right. |
| pass/over | They ride home. Nobody is on the field but one. |
| captain/comes | One rider out of the dust the herd has left, against the light. He rides up, stops, and waits. |
| rider/end/yields | Somebody holds his horse, or sits on her. He sees it and kneels. |
| captain/leaves | He has had enough. He turns his horse and rides off the field the way he came. |
| orsola/dead, orsola/paroled | Nothing now: how it ended is remembered, and the place on the field on January 13 is empty. |
| line/horn | A trumpet at the far end of the field. |
| line/charge | The riders come. |
| rope | The one rope that holds the banner. |
| rope/cut | It runs out through somebody's hands. |
| banner/down | Eleven metres of mast go over, and everybody on the lawn stops. |

**Life** (life.ts, NOTES.md "Life"). The names without a second slash are props, all of them `use`. Sounds are wanted where it says so.

| Signal or prop | What the player sees |
|---|---|
| life/broom | The broom, held out. Afterwards it leans at the wall. |
| life/broom/from | He begins with the line again. |
| life/broom/again | Boots on his line. He points at them. |
| life/broom/bar | He lifts the bar off the front doors. |
| life/broom/over | He drops it and runs. Sound: wood on wood. |
| life/tread | The red button of the treadmill. |
| life/tread/n | One more stroke on the deck for every mile. |
| life/tread/mile | A mile is full, and the clerk cheers. |
| life/tread/guest | The clerk shows a visitor how far it is already. |
| life/tread/arrived | The belt stops. He kneels. This is Rome. Sound: a belt running down. |
| life/tread/over | He falls off the belt. |
| life/mare | The rope of a sick mare. |
| life/mare/down | She wants to lie down. Sound: a groan. |
| life/mare/help | Somebody else holds her, and the student sits down. |
| life/mare/shies | She stands still after a shot. |
| life/mare/relief | She is well, and everybody can hear why. Sound wanted. It is the point of it. |
| life/mare/waits | She stands at Read Street, healthy. |
| life/mare/dead | She lies there, and the student stands beside her. |
| life/groom/over | Her groom has had enough. |
| life/goal | A guard who has not been relieved since yesterday. |
| life/goal/knock | He knocks at both posts. Sound: wood, twice. |
| life/goal/halt | He holds up his hand: not through here. |
| life/goal/relieved | At last. He leaves his poleaxe and goes. |
| life/goal/over | Now he is angry. |
| life/beds | A row of boots, and their laces. |
| life/beds/snoren | One of three begins to snore. Sound: three different ones. |
| life/beds/please | He asks for quiet, with both hands. |
| life/beds/over | All of them are up. |
| life/beds/laces | Three of them fall over each other's boots. |
| life/wall | A wall between two rooms. |
| life/wall/knock | Two short, one long, from one side. Sound: a pipe. |
| life/wall/answer | The same from the other side. Sound: a pipe, further off. |
| life/wall/count | Both of them write down who went past. |
| life/wall/hush | Nobody lives here. |
| life/wall/clear | That was a third hand. The one goes to the other. |
| life/wall/met | They are in one room. |
| life/pane | A mug of water for a man with a broken leg. |
| life/pane/sees | There she is, under the window. He raises his hand. |
| life/pane/given | He drinks, and points down at her. |
| life/pane/yours | The groom lets go of the horse. |
| life/pane/over | He shouts for his groom, who runs. |
| life/wash | One end of a banner as long as a child is tall. |
| life/wash/holds | He holds it up and looks at it. Sound: the dryer thumps the whole time. |
| life/wash/dryer | He points: it was that thing there. |
| life/wash/tore | Now there are two of them. Sound: cloth. |
| life/wash/over | Under the bench, and then away. |
| life/waits | A helmet on a stake. |
| life/waits/calls | The horse beside it calls down to the field. Sound: a horse, far off. |
| life/waits/runs | She runs from a shot. She comes back. |
| life/waits/taken | You have the helmet, and she comes with you. |
| life/waits/dead | She has not left. |
| life/lamp | A lantern with a shutter. |
| life/lamp/asks | Five beats. After three seconds the tower of Old Main answers two. |
| life/lamp/yours | You send them, and it gives all five back. |
| life/lamp/over | He runs. |
| life/lamp/still | It answers all the same. |

**Officers** (blanco.ts, NOTES.md "Officers"). The first five are props. Sounds are wanted where it says so; most of this act is heard before it is seen.

| Signal or prop | What the player sees |
|---|---|
| hall/bell | A dinner bell on the landing of the front stair. Shot, or struck by the boy: the whole house gets up. Sound: a hand bell, fast, through every floor. |
| hall/hammer | The hammer that belongs to it. Taken, the bell stays silent. |
| hall/plan | Four sheets on a table with pins: the house on the day somebody comes. |
| hall/switch | The main switch in the cellar. |
| hall/strings | The end of two strings with pans on them, across the builders' stair. |
| hall/in | The first of the players is inside. The lawn becomes quiet. Sound: forks on plates, one floor up. |
| hall/hm | One of them turns his head. He is not sure yet. Sound: "Hm?" |
| hall/boy/wakes | The boy at the rail wakes up and looks down into the lounge, for six seconds. |
| hall/shout | Somebody has seen or heard them. Sound: one shout, and chairs. |
| hall/silent | The boy stands at the bell and looks for the hammer. |
| hall/told | He had to go up and say it himself. |
| hall/stopped | The boy does not reach the bell. |
| hall/watch/up | The captain's watch runs to the head of a stair. Sound: boots overhead. |
| hall/mess/up | The three from the table hold the front door. |
| hall/post/west | The watch goes to the front stair. Sound: boots overhead, going that way. |
| hall/post/east | The watch goes to the back stair. |
| hall/post/mast | They run up to the mast. |
| hall/post/south | They run to the south edge of the roof and look down at what is left of their stair. |
| hall/cask/west | A cask on the rail of the front stair. 1.3 s of creaking, then it falls down the well, 1.6 s. Sound: wood creaks, then a boom on every floor. |
| hall/cask/east | The same at the back stair. |
| hall/cupboard/west | Two men put their shoulders to a cupboard at the top of the front stair, one floor below the watch. 2 s of creaking, then it goes down the flight and breaks on the half landing. The noise belongs to the piece. |
| hall/cupboard/east | The same at the back stair. |
| hall/cupboard/hit | It has taken somebody down with it. |
| hall/door/shut | One man has shut the last door to the roof and leans against it from outside. |
| hall/door/gives | The door flies open, and he lies on his back. Sound: wood bursts, a sword slides over gravel. |
| hall/door/runs | Nobody has done anything to him. He gets up and runs to the mast. |
| hall/door/dead | Somebody has shot him after all. |
| hall/spared | He has said it. All those on the roof go down on their knees. Sound: swords on gravel, one after another. |
| hall/odd | Something fell over. The man at the head of the stair goes and looks. |
| hall/burns | The clerk holds the first sheet into the candle. 14 s. |
| hall/burnt | All four sheets are gone. |
| hall/dark | The light goes out on every floor. Sound: a big switch, then nothing hums any more. |
| hall/lantern | Two of the watch go down with a lantern. |
| hall/light | The light is back. |
| hall/pans/n | Somebody ran into a string. Sound: every pan of a kitchen, down a shaft. |
| hall/edge/looks | The man on the roof kneels at the parapet and looks down over the balconies. |
| hall/crash | The builders' stair at the south wall folds up. Sound: steel, for two seconds. |
| hall/bag | Those on the lawn stop at the doors and turn round. They do not come in. |

## 16-first-day · First Day

Acts: wall, quad, hill, king, class. The mission's PLAN.md has the reasons.

| Cue or prop | What it is |
|---|---|
| basket | The signal basket on the wall. Used, the siege begins |
| rack | New Year's rockets on the terrace. Active while the towers roll |
| bar | The bar of the last stockade, six seconds of work |
| bar/lifted | It is out of its hooks. He lays it down before his feet |
| rope | The end of the king's rope on the ridge, held with use |
| seat | A chair in the first row of room 201 |
| film/siege | Opening: soup, backs, a wall, a black hill |
| quad/lamps | 46 lamps come on across the far slope, 8 s, from the middle outwards |
| quad/rise | Twenty of them rise. The first lands 5 s later |
| towers/roll | Two siege towers come out of the trees. Oak on stone, shouting |
| rack/lit | Sixteen rockets in four seconds, from the terrace over the wall |
| tower | `tower0/burns`, `tower1/falls` and so on: one of the two burns, falls, or drops its bridge |
| ladder0, ladder1, ladder2, ladder3 | The four ladders, from above: 0.8 s of shoving, active while one stands. 0 and 1 at Derrick's upper windows, 2 and 3 over the palisade south of the gate |
| ladder/n/comes | A crew runs out of the dark with it, or behind it. Iron and breath, 8 s before they are there |
| ladder/n/up | It is raised. Two seconds later the first is on it. Iron hooks bite, at 0 and 1 through a window |
| ladder/n/gives | Three have come over and none of the players was there. (A friend calls as soon as a ladder stands and nobody is there, from one place at a time, for 12 s once somebody has come, 22 s at most: `callHouse`, `callWall`) |
| ladder/n/falls | Shoved over, with everybody on it. Wood, and then men |
| tower0/stops, tower1/stops | Something has burst on the wet hide. It stands for three seconds, and those behind it shout. Five times at most |
| quad/seen | A tower burns, and behind it stands the host. Four seconds without a shot |
| light/runs | One man with a white light and seven round him. Their own people run from our wall, every other lamp goes out. It stands there for 2.3 s, then it runs |
| light/falls | He is down. A second later the next one has picked it up: this comes several times |
| wall/goes | The light is at the gate. 0.4 s later the first of five kegs goes off along the foot of the wall, each 0.2 s after the last; the real logs and leaves are pushed in, crack and sag (`wall.ts`) |
| wall/blown | 1.7 s after that: gate, posts and five bays come over into the yard in one piece each, with the fire behind them, and the players are thrown off the walk |
| breach/silence | On the ground. Five seconds in which there is nothing but one's own breath |
| breach/meet | The sound comes back at once: thousands meet in the gap |
| crush/comes | The crush. One is carried along in it, shoulder to shoulder |
| breach/hand | Shoved against the foot of the heap. A hand has him by the collar |
| breach/return | Nobody is left in the gap: the picture closes on the place they had, before anybody is moved |
| hand/hand0 to hand/hand3 | Up. One for each player |
| breach/hold | On the crest, with the friends |
| breach/rush1, breach/rush2 | Out of the dark into the light of the fires, at a run, and up the heap. 14 men, then 22 (more with more players) |
| heap/pot0, heap/pot1 | A jar of fire that one of the friends has thrown breaks among those who run in the first rush |
| breach/breath | The rest of the first rush turns and runs. Three seconds: one hears the drum, a fire flares up in the field and one sees the whole host |
| breach/groans | The burning tower beside the gap groans. For 1.6 s the picture stays on those on the heap, who stop and look up; then it follows them to the tower, which stands until everybody has turned to it, 3.4 s more at most |
| breach/turns | It leans, twice, and goes |
| tower0/falls | It lies across the gap, on those below |
| tower1/falls | The blast has taken the other tower too, with everybody on it. |
| breach/look | They run. First light, dust, no shot |
| breach/over | Down from the crest |
| friends/n | n of those who were freed stand here |
| quad/out | Everybody goes out |
| stockade/falls | The last stockade runs down |
| sky/opens | The crack over Old Main opens and the whole host looks up. Everything else falls silent |
| host/kneels | The first of them kneels |
| house/ward | Old Main, full of wounded. Low voices |
| king/hurt | A shot has hit the king |
| king/dead | He is dead. His men go on. It can also happen in his last steps, when everybody else has crossed |
| king/lays/0, 1, 2 | On his round through the hall he kneels and lays something down beside a wounded man: his gloves, his helmet, his sword. Iron on stone, softly. 2.4 s each |
| bench | The boards beside him on the ridge. Used: one sits down, and his own men take the rope |
| rope/out | The rope lies ready. The goal is "Hold the rope" from now on. Without a hand on it nothing goes on for a minute |
| rope/with/`<name>` | While a player holds it, one of those who were set free takes hold behind him, one after the other |
| sky/arrows-rise | Arrows lift from the lawn, straight up |
| sky/litter | The wounded cross |
| film/beside | One of the players sits down on the bench beside him, and the picture sits down with them |
| film/absent | Everybody is still below when his own men take the rope: the picture shows them the crossing |
| sky/unridden-horse | A horse without a rider crosses |
| king/crossed | The king has gone, last |
| sky/closes | The seam closes, 4.4 s |
| sky/thread | A thread of it stays |
| film/swords | From above: helmets. Then the same grass with swords in it. Then a corridor |
| class/begins | The players stand in the corridor |
| class/fluorescents | Power is back. A school at half past nine |
| film/lesson | The seat beside you, and the last picture |
| class/bag-under-chair | The bag comes off the seat |

Also `assault/front`, `assault/north`, `assault/south`, `friends/1` to `3` (they come up behind the players) and `friend/<name>` (he has fired).

**Life in the places** (`life.ts`, the reasons are in the mission's NOTES.md). A signal that comes a second time has happened a second time. Everything else follows from the tick.

| Cue or prop | What it is |
|---|---|
| life/`<id>` | Prop, use. Active only while there is something to do and somebody stands within 7 m: `shirts`, `laces`, `english`, `relief`, `lesson`, `chess`, `receipts`, `birds`, `dog`, `phones` |
| life/shirts, laces, english, relief, lesson, chess, receipts, birds, dog, phones | The ten of them, each a prop with its own name |
| life/lesson/2 | The second free chair |
| life/`<id>`/used | Somebody has lent a hand. For `chess` once for each move |
| life/`<id>`/spoiled | A shot beside it, or worse. For `shirts` 9 s, `laces`, `receipts` and `dog` 14 s, `phones` 9 s, then it goes on. For the others it is over |
| life/laces/said | The jailer says his line of mission 6 once, if somebody is near |
| life/english/met, life/lesson/met | He has seen a guest: he says what he has learned, or points at the free chairs |
| life/lesson/sat0, sat1, ends | A chair is taken. 18 s after the first one the lesson is over, and they leave their swords |
| life/chess/move/0 to 2, answer/0 to 1, mate | A move for the missing one, his answer, his king lying on its side |
| life/receipts/opens, ends | The desk opens, or there is nobody left to write |
| life/birds/with/`<player>` | Five birds follow this player from now on |
| life/dog/waits | He sits at the foot of the attic stair |
| life/phones/opens, given, given/0 to 7 | The table stands, a phone has gone back, and which one |

Wanted as sound: an iron on cloth and its steam; chalk on wood; one chess piece on a shield; a quill; five gulls close by; an old ringtone, eight different ones; a dog's tail on boards.
