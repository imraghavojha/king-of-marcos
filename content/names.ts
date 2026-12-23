/**
 * Every real name that appears on a sign, a shirt or a car, and the one it has in the game: exactly one letter changed.
 * Use these everywhere, so that a place has one name. Streets, the town, buildings named after people and historic plaques
 * about places keep their real names, except for the name of the university in them.
 */
export const NAMES = {
  'TEXAS STATE UNIVERSITY': 'TEXAS SLATE UNIVERSITY',
  'TEXAS STATE': 'TEXAS SLATE',
  'TXST': 'TXSL',
  'BOBCATS': 'BOBCADS',
  'BOBCAT': 'BOBCAD',
  'EAT EM UP': 'EAT EM UP',
  'SOUTHWEST TEXAS STATE NORMAL SCHOOL': 'SOUTHWEST TEXAS SLATE NORMAL SCHOOL',
  'ARBA SAN MARCOS': 'ARBO SAN MARCOS',
  'TACO BELL': 'TAPO BELL',
  'IN-N-OUT BURGER': 'IN-N-OUT BIRGER',
  'CHICK-FIL-A': 'CHICK-FIL-E',
  'SONIC': 'SONIK',
  "WENDY'S": "WENDO'S",
  "MCDONALD'S": "MCDONELD'S",
  'WHATABURGER': 'WHATABURGEE',
  'STARBUCKS': 'STARDUCKS',
  'SHIPLEY DO-NUTS': 'SHIPLEY DO-NOTS',
  "P. TERRY'S": "P. TERRO'S",
  'H-E-B': 'H-E-C',
  'WALMART': 'WALMARK',
  'WALGREENS': 'WALGREEKS',
  'CVS': 'CVZ',
  'EXXON': 'EXXEN',
  'SHELL': 'SHELK',
  'VALERO': 'VALERA',
  'STRIPES': 'STRIPEZ',
  'MOTEL 6': 'MOTEL 9',
  'LA QUINTA INN': 'LA QUINTO INN',
  'QUALITY INN': 'QUALITY INK',
  'CHEVROLET': 'CHEVROLOT',
  'FORD': 'FORT',
  'TOYOTA': 'TOYOTE',
  'HONDA': 'HONDO',
} as const;

export const gameName = (real: string): string => (NAMES as Record<string, string>)[real.toUpperCase()] ?? real;
