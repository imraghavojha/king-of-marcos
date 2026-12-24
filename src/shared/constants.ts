export const TICK_RATE = 30;
export const TICK_DT = 1 / TICK_RATE;
export const MAX_PLAYERS = 4;
export const GRAVITY = -9.81;

export const CHARACTERS = ['raghav', 'aadin', 'dhruv', 'mohit'] as const;
export const TIERS = ['low', 'medium', 'high'] as const;

// Order is part of the wire format. Append only.
export const UNITS = [
  'levy', 'manAtArms', 'spearman', 'crossbowman', 'longbowman', 'knight', 'penitent', 'cavalry',
  'sapper', 'firePot', 'dog', 'drummer', 'priest', 'bearer', 'sergeant', 'engineer', 'boss',
  'pavise', 'hookman', 'netter', 'falconer', 'siphoneer', 'climber', 'hornblower', 'censer', 'duelist',
  'lantern', 'porter', 'surgeon', 'looter',
] as const;

export const ANIMS = [
  'idle', 'walk', 'run', 'brace', 'shieldWall', 'attackHigh', 'attackLow', 'thrust', 'shoot', 'reload', 'throw',
  'stagger', 'knockdown', 'getUp', 'kneel', 'flee', 'climb', 'carry', 'operate', 'mounted', 'mountedCharge', 'death', 'cheer',
  // The first second after something terrible, and men who watch the roofs.
  'flinch', 'pray', 'shout', 'shove', 'grab', 'cower', 'spot', 'point',
] as const;

export const WEAPONS = [
  'knife', 'pistol', 'revolver', 'pumpShotgun', 'doubleBarrel', 'autoShotgun', 'huntingRifle', 'leverAction', 'carbine',
  'battleRifle', 'fiftyCal', 'beltFed', 'grenadeLauncher', 'grenade', 'dynamite', 'propane', 'firework', 'crossbow', 'poleaxe',
] as const;

export const VEHICLES = [
  'pickup', 'sedan', 'suburban', 'golfCart', 'dirtBike', 'bus', 'glassBoat', 'horse',
] as const;

export const SURFACES = [
  'asphalt', 'concrete', 'limestone', 'brick', 'stucco', 'drywall', 'wood', 'metal', 'glass', 'plate', 'mail',
  'flesh', 'cloth', 'grass', 'dirt', 'mud', 'water', 'snow', 'tile', 'carpet', 'foliage',
] as const;

export const WEATHERS = ['clear', 'overcast', 'rain', 'storm', 'fog', 'lightSnow', 'mist', 'sunrise'] as const;
/** Online: so many steps of a player whose line was stuck still count when they arrive. The room keeps them, and the ground he stands on waits for him. */
export const MOST_MISSED = 60;
