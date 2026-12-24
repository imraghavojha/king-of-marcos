import { NAMES } from '../../../../content/names.ts';
// Source building | variant | altered lettering. The two Hilltop cranes come from the city generator.
export const groups = {
  west: {
    waterTower: ['c31735', 'tank', NAMES['TEXAS STATE']],
    // Modelled by hand in ../landmark-rec, inside and out. The kit must not overwrite it.
    rec: ['c28120', 'existing', 'STUDENT RECREATION CENTER'],
    harris: ['c37106', 'cafe', 'RIVERBEND AT HARRIS DINING HALL'],
    blanco: ['c31604', 'existing', 'BLANCO HALL'],
    falls: ['c33447', 'falls', 'FALLS AND SAYERS HALLS'],
    freedom: ['c64508', 'falls', "FIRST FIVE FREEDOM AND O'SHEA"],
    speck: ['c21186', 'deck', 'SPECK STREET GARAGE'],
    academy: ['c33613', 'deck', 'ACADEMY STREET GARAGE'],
    blancoDeck: ['c38110', 'existing', 'BLANCO GARAGE'],
    alkekDeck: ['c27715', 'existing', 'ALKEK PARKING'],
    woods: ['c36879', 'existing', 'WOODS STREET GARAGE'],
    towerDeck: ['c39366', 'existing', 'TOWER GARAGE'],
    hillWest: ['hilltop-west', 'site', ''],
    hillEast: ['hilltop-east', 'site', ''],
    hillDining: ['hilltop-dining', 'construction', ''],
    sanMarcos: ['c33915', 'hall', 'SAN MARCOS HALL'],
    craneWest: ['hilltop-crane-west', 'existing', ''],
    craneEast: ['hilltop-crane-east', 'existing', ''],
  },
  central: {
    ingram: ['c60091', 'ingram', 'BRUCE AND GLORIA INGRAM HALL'],
    mccoy: ['c37961', 'existing', 'EMMETT AND MIRIAM MCCOY HALL'],
    supple: ['c39992', 'existing', 'SUPPLE SCIENCE'],
    roy: ['c64495', 'existing', 'ROY F MITTE'],
    joann: ['c40699', 'existing', 'JOANN COLE MITTE'],
    joannWing: ['c23875', 'existing', ''],
    education: ['c23402', 'existing', 'EDUCATION'],
    chem: ['c23509', 'existing', 'CHEMISTRY'],
    hines: ['c27566', 'existing', 'HINES ACADEMIC CENTER'],
    health: ['c33813', 'existing', 'STUDENT HEALTH CENTER'],
    pleasant: ['c22732', 'existing', 'PLEASANT STREET GARAGE'],
    matthews: ['c38942', 'existing', 'MATTHEWS GARAGE'],
    gary: ['c40541', 'existing', 'EDWARD GARY STREET GARAGE'],
    commons: ['c23587', 'existing', 'COMMONS DINING HALL'],
    jones: ['c39687', 'existing', 'JONES DINING CENTER'],
  },
  town: {
    lib: ['c40324', 'library', 'SAN MARCOS PUBLIC LIBRARY'],
    heb: ['c34894', 'market', NAMES['H-E-B']],
    little: ['c22799', 'market', NAMES['H-E-B']],
    train: ['c21633', 'train', 'SAN MARCOS'],
    view: ['c89697', 'view', NAMES['THE VIEW ON THE SQUARE']],
    beacon: ['c29696', 'beacon', NAMES['BEACON']],
    local: ['c45278', 'midrise', NAMES['THE LOCAL']],
    parlor: ['c231648', 'midrise', NAMES['THE PARLOR']],
    parlorWest: ['c231649', 'midrise', NAMES['THE PARLOR']],
    lofts: ['c25427', 'lofts', NAMES['SANCTUARY LOFTS']],
    vista: ['c40650', 'midrise', NAMES['VISTAS']],
    pointe: ['c116516', 'midrise', NAMES['THE POINTE']],
    ella: ['c62945', 'view', NAMES['ELLA LOFTS']],
    first: ['c27676', 'first', 'FIRST UNITED METHODIST CHURCH'],
    wesley: ['c40837', 'parish', ''],
    pres: ['c38589', 'parish', 'FIRST PRESBYTERIAN CHURCH'],
    wisdom: ['c40280', 'parish', 'OUR LADY OF WISDOM'],
    unitarian: ['c23784', 'parish', 'UNITARIAN UNIVERSALIST FELLOWSHIP'],
    baptist: ['c23507', 'parish', 'BAPTIST STUDENT CENTER'],
    chapel: ['c36888', 'parish', 'CALVARY CHAPEL'],
    masjid: ['c22772', 'meeting', 'SAN MARCOS MASJID'],
    fire: ['c24530', 'fire', 'FIRE STATION 1'],
    fireTwo: ['c38707', 'fire', 'FIRE STATION 2'],
    visitor: ['c21428', 'visitor', 'SAN MARCOS'],
    jail: ['c32243', 'jail', 'HAYS COUNTY JAIL'],
    chepo: ['c27465', 'shop', NAMES["CHEPO'S"]],
    insure: ['c40343', 'shop', NAMES['STATE FARM']],
    hollandShop: ['c35793', 'shop', ''],
    pecan: ['c24754', 'office', 'PECAN BUILDING'],
    holland: ['c31230', 'parish', 'HOLLAND STREET CHURCH'],
    shell: ['c31865', 'shop', NAMES['SHELL']],
    pizza: ['c31096', 'shop', NAMES["STONER'S PIZZA JOINT"]],
    kitchen: ['c21990', 'shop', NAMES['THE CO KITCHEN']],
    plaza: ['c34098', 'shop', NAMES['CHESTNUT PLAZA']],
    grins: ['c26599', 'shop', NAMES['GRINS']],
    barber: ['c24896', 'shop', NAMES['ESPINOSA BARBER SHOP']],
    center: ['c36779', 'shop', 'SAN MARCOS CENTER'],
    plazaRear: ['c26637', 'shop', ''],
    plazaSide: ['c39593', 'shop', ''],
  },
  river: {},
};
export const slug = (k) => 'landmark-' + k.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());
export function list(buildings) {
  for (const [variant, match] of [
    ['oaks', 'River Oaks Villas Apts'],
    ['country', 'Country Oaks Apts'],
    ['villa', 'Villagio'],
    ['heights', 'Universtiy Heights'],
    ['zone', 'Zone, The'],
    ['thorpe', 'Thorpe Lane Apartments'],
    ['park', 'Blanco Park Apts'],
    ['cypress', 'Cypress Gardens'],
    ['tree', 'Treehouse Apts'],
    ['hill', 'Hillside Ranch'],
  ]) {
    const names = {
      park: NAMES['BLANCO PARK'],
      cypress: NAMES['CYPRESS GARDENS'],
      tree: NAMES['TREEHOUSE'],
      hill: NAMES['HILLSIDE RANCH'],
      oaks: NAMES['RIVER OAKS VILLAS'],
      country: NAMES['COUNTRY OAKS'],
      villa: NAMES['VILLAGIO'],
      heights: NAMES['UNIVERSITY HEIGHTS'],
      zone: NAMES['THE ZONE'],
      thorpe: NAMES['THORPE LANE APARTMENTS'],
    };
    buildings
      .filter(
        (v) =>
          v.use === 'apartment' && v.name?.startsWith(match) && (variant !== 'hill' || ['c32072', 'c31021'].includes(v.id)),
      )
      .sort((a, b) => a.id.localeCompare(b.id))
      .forEach(
        (b, i) =>
          ((variant === 'hill' || variant === 'tree' ? groups.town : groups.river)[variant + '-' + b.id] = [
            b.id,
            variant,
            i === 0 ? names[variant] : '',
          ]),
      );
  }
  return Object.entries(groups).flatMap(([group, items]) =>
    Object.entries(items).map(([key, [id, type, sign]]) => ({
      group,
      key,
      id,
      type,
      sign,
      slug: key === 'sanMarcos' ? 'dorm-san-marcos' : slug(key),
    })),
  );
}
