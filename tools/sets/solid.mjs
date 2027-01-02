// What of a stage is solid? One answer for each model, in every mission.
//
// The rule. Whatever a score draws is SOLID as long as it rests where it is, unless it is
//   1. small: lower than 30 cm where it lies, or so thin that a shoulder goes past it (see `bulky`),
//   2. soft: cloth, leather, paper, rope, loose chain, straw, leaves and reeds give way,
//   3. in a hand: a tool, a weapon, a lamp or a vessel that one hand lifts goes aside with a touch,
//   4. flat: boards and canvas of something broken that lie on the ground, and one walks and drives across them,
//   5. a ladder: whoever climbs it is where it is, and the climbing holds him,
//   6. alive, water, light or smoke,
//   7. wood or an empty barrel under water, that floats away from whoever swims against it,
//   8. something to pick up, on its way, or carried by a car, a horse or a person.
// 2 to 6 are the names below. A new model is in none of these lists, so it has a body from the first day. Whoever wants it to give way writes
// its name here, and with it says so for all sixteen missions.
import { CITY_SHAPES } from './moored.mjs';
import { Vector3 } from 'three';

const names = (text) => text.trim().split(/\s+/);
export const YIELDS = {
  soft: names(`
    backpack bag band bannerRoll blanketHeap brotherHeap coatHeap coatRope coats curtain dayBoard deskCloth flag foldedBlanket foldedCoat
    foldedTowel groundBlanket lancePennant leaf lifeJacket looseCoat mascotHead netHeap netThrown oldBanner oldBannerHalf paper paperCrown
    partCloth playbill shawl sheet shirtOnNail stageSash straw stringStake takeawayBag targetSheet tentKite tentLanded tentWall tollStocking
    tollTowel tollWashing treeCostume underSheet velvetDark velvetEdge velvetEdgeDark velvetHouse velvetRed velvetValance warCloth
    warClothMiddle washBrush washCurtain wetShirt whiteShirtBurnt whiteShirtHung whiteShirtLaid windowCloth workSaddle workSaddleDark tornEdge
    hungHorn shoeLace laid`),
  rope: names(`
    cableEnds chain chainLength cordReel cutCable cutLashing dogLeash doorChain dropPin halyardLine headphoneCord heldLine ironChain jumpLeads leadEnd line
    masonCord mesh plumbLine pullCord pullHandle rope saddleGirth slipHook tapedCable tollCans tollCrown tow towChain towLength tripString washLine wire wireRope`),
  hand: names(`
    aid alarmPan arrow babyMonitor ball barHook basketball basketballPlain bell birthdayCake boatHook boatKey boot bottle bow bowSaw bread broom
    bulbCord bulbLit can candle charge chargePanel chestStrap chestStrapCut coldBulb doorBar drumBeater dumbbell festive flask gaolKeys glove goatBell
    hallBroom headlamp helmet hornStake junkBottle junkBrick kayakPaddle keys knife lamp lance lampHood laidArmour lever longBar mallet mask
    oxHorn phone pin pistol pole prompterLamp quill radioHandset rifle rod roofBox scorerBox segment segmentShort shield shopGun shotgun
    shutterLamp skyLeverArm snowHelmet spade staff switchLever valveWheel penLock railPin stageCrown tollFob tollLantern tollShield tollFlare torchPole tray trident tube
    ammo riderBoot workLampHead wreckingBar plumbNail winchCrank hatPost tollBuns tollCrook propTimber plank rack roofLights roofLightsDead keyCrook
    stewPotSpilt litter wainPin tollWedding`),
  flat: names(`wallCrack tollFallen tollLeaf tollScrap tollWicket`),
  climbed: names(`ladder`),
  alive: names(`
    breathReed bubbles coot deepBack fore glide gull heron hind hoof lakeShadow oxHead oxLeg reedClump smallCarp springBoil turtle turtleHead waterWeed`),
};
/** Wooden and light: under water it floats, and whoever swims against it pushes it off. */
export const FLOATS = new Set(names(`chair table crate cask keg oakCask bucket cooler drum tray stool`));
const gives = new Map(Object.entries(YIELDS).flatMap(([why, list]) => list.map((m) => [m, why])));
/** Why this model gives way, or undefined. */
export const why = (model) => gives.get(model);

const LOW = 0.3,
  WIDE = 0.25,
  THIN = 0.04,
  /** A post: as tall as a child and thicker than an arm. */
  POST = [1, 0.12],
  size = new Vector3();
/** Big enough, as it lies there, for a man to run into it. */
export function bulky(bounds) {
  bounds.getSize(size);
  const wide = Math.max(size.x, size.z);
  return size.y >= LOW && ((wide > WIDE && Math.min(size.x, size.z) > THIN) || (size.y > POST[0] && wide >= POST[1]));
}

/**
 * Shapes by hand, for what no upright box fits: { at, half, yaw, pitch } round its place. An animal is the trunk that carries it and the room
 * between its legs, because nobody crawls through there, and moves on its spot by a hand or two: `sways`, in metres.
 */
const RIDGE = 2.1,
  SLOPE = Math.PI / 4;
/** A tent with its canvas down to the ground on both sides and laced up at both ends. `long`: half its ridge. */
const laced = (long) => ({
  boxes: [
    ...[-1, 1].map((s) => ({
      at: [(s * RIDGE) / 2, RIDGE / 2, 0],
      half: [long, 0.05, RIDGE * Math.SQRT1_2],
      yaw: (s * Math.PI) / 2,
      pitch: SLOPE,
    })),
    ...[-1, 1].flatMap((s) =>
      [0, 1, 2].map((k) => ({
        at: [0, 0.3 + 0.6 * k, s * (long - 0.05)],
        half: [1.75 - 0.6 * k, 0.3, 0.05],
        yaw: 0,
      })),
    ),
  ],
});
/** The shafts of a wagon lie before it on the ground, thin as an arm: a foot goes over them, and a wheel through them. */
const WAINS = /^wain([0-3]|15)$/;
const noShafts = { keep: (o) => Math.abs(o.at[0]) < 2.6 };
export const SHAPES = {
  ...CITY_SHAPES,
  // A doorway with strips of plastic in it, which give way: two sides and what is over the door.
  coolerFront: {
    boxes: [
      ...[-1, 1].map((s) => ({ at: [s * 0.8, 1.2, 0.05], half: [0.34, 1.2, 0.05], yaw: 0 })),
      { at: [0, 2.22, 0.05], half: [0.465, 0.22, 0.05], yaw: 0 },
    ],
  },
  // The shell over the prompter's hole, open towards the stage: the head of whoever stands in the hole is under it.
  prompterBox: {
    boxes: [
      { at: [0, 0.28, 0.37], half: [0.44, 0.28, 0.07], yaw: 0 },
      ...[-1, 1].map((s) => ({ at: [s * 0.53, 0.26, 0.14], half: [0.07, 0.26, 0.2], yaw: 0 })),
      { at: [0, 0.62, 0.19], half: [0.38, 0.07, 0.19], yaw: 0 },
    ],
  },
  // A door like a tray, hinged at its edge. The fitted boxes stood slantwise in it.
  lowLockerDoor: { boxes: [{ at: [0.177, 0.48, -0.004], half: [0.177, 0.405, 0.016], yaw: 0 }] },
  haywain: noShafts,
  housewain: noShafts,
  // The same wagons with another load, drawn finer: of the sacks more than half the triangles lie inside the engine's narrow board, so the survey took that board for the whole wagon, and one
  // stood up to the hub in its wheels. These have the body they had, as high as the new load. `own`: the ones that have one beside the board, by key.
  wainSacks: { own: WAINS, boxes: [{ at: [0.038, 0.98, 0.005], half: [2.454, 0.98, 1.074], yaw: 0 }] },
  wainHouse: {
    own: WAINS,
    boxes: [
      { at: [0.006, 0.88, 0], half: [2.305, 0.88, 1.08], yaw: 0 },
      // The chest, the pot on the basket, and the three steps of the poles.
      { at: [-1.3, 1.87, 0], half: [0.57, 0.12, 0.62], yaw: 0 },
      { at: [-0.05, 1.83, 0.05], half: [0.25, 0.08, 0.25], yaw: 0 },
      { at: [0.899, 1.98, 0.383], half: [0.16, 0.22, 0.109], yaw: 0 },
      { at: [1.22, 2.06, 0.213], half: [0.16, 0.29, 0.117], yaw: 0 },
      { at: [1.6, 2.06, -0.013], half: [0.22, 0.29, 0.209], yaw: 0 },
    ],
  },
  // The loose stalks of the hay lie anyhow, and the fitted boxes took their turn: the trough and the rail came out twice as deep as they are drawn.
  tollPicket: {
    boxes: [
      { at: [-1.3, 0.3, -0.62], half: [0.75, 0.23, 0.33], yaw: 0 },
      { at: [1.2, 0.36, -0.5], half: [0.42, 0.34, 0.28], yaw: 0 },
      { at: [0, 1.1, 0], half: [2.6, 0.06, 0.05], yaw: 0 },
      { at: [2.1, 1.05, 0], half: [0.31, 0.25, 0.31], yaw: 0 },
      ...[-2.4, 0, 2.4].map((x) => ({ at: [x + 0.02, 0.55, 0], half: [0.06, 0.6, 0.06], yaw: 0 })),
    ],
  },
  tollTentA: laced(2.2),
  tollTentB: laced(1.9),
  tollTentC: laced(2.1),
  tent: {
    boxes: [
      { at: [0, -0.02, 0], half: [3.12, 0.04, 1.18], yaw: 0, pitch: 0.17 },
      ...[-1, 1].map((s) => ({
        at: [s * 3, -1.6, 0],
        half: [0.05, 1.5, 0.05],
        yaw: 0,
      })),
    ],
  },
  ox: {
    sways: 0.4,
    boxes: [{ at: [0, 0.85, 0], half: [0.4, 0.85, 0.95], yaw: 0 }],
  },
  mare: {
    sways: 0.4,
    boxes: [{ at: [0, 0.75, -0.1], half: [0.32, 0.85, 0.85], yaw: 0 }],
  },
  horse: {
    sways: 0.4,
    boxes: [{ at: [0, 0.8, 0], half: [0.32, 0.8, 0.95], yaw: 0 }],
  },
};

const METAL =
    /drum|can$|locker|machine|wreck|sedan|car[A-Z]|rail|cage|gener|barrel|tank|radio|switch|fuse|meter|kettle|cannon|grate|cooler|freez|trolley|cart$|brazier|basket|stove|copier|washer|walkin|winch|frame|post|lamp|stand|jib|crane|mast|bell|treadmill|weight|dumb|chair$|printer|valve|juke|bronze|batter|breaker|pot$|speaker|penlock|tollgas|tollphones|wheelrim/i,
  STONE = /rock|grave|scree|brick|snow|stone/i,
  // Animals stand here only as something to lean on: no splinters fly from them.
  CLOTH = /tent|bag|sack|sofa|couch|^(horse|mare|ox)$/i;
export const surfaceOf = (model) =>
  /^(oak|table|banquet|mess|desk|crate|picnic|wain(Sacks|House|Broken)|toll(Cart|Desk|Chest|Leaf|Wicket|Patch|Pallets|Stump|Trunk|Tree))/.test(model)
    ? 'wood'
    : /^plaster$/.test(model)
      ? 'drywall'
      : STONE.test(model)
        ? 'limestone'
        : CLOTH.test(model)
          ? 'cloth'
          : METAL.test(model)
            ? 'metal'
            : 'wood';
