// Source building | variant | altered lettering. The two Hilltop cranes come from the city generator.
export const groups = {
  west: {
    waterTower: ['c31735', 'tank', 'TEXAS SLATE'],
    rec: ['c28120', 'rec', 'STUDENT RECREATION CENTAR'],
    harris: ['c37106', 'cafe', 'RIVERBEND AT HARRIS DINING HILL'],
    blanco: ['c31604', 'blanco', 'BLANCO HILL'],
    falls: ['c33447', 'falls', 'FALLS AND SAYARS HALLS'],
    freedom: ['c64508', 'falls', "FIRST FIVE FREEDOM AND O'SHEE"],
    speck: ['c21186', 'deck', 'SPECK STREET GARAGI'],
    academy: ['c33613', 'deck', 'ACADEMY STREET GARAGI'],
    blancoDeck: ['c38110', 'deck', 'BLANCO GARAGI'],
    alkekDeck: ['c27715', 'existing', 'ALTEK PARKING'],
    woods: ['c36879', 'deck', 'WOODS STREET GARAGI'],
    towerDeck: ['c39366', 'deck', 'TOWEL GARAGE'],
    hillWest: ['hilltop-west', 'site', ''],
    hillEast: ['hilltop-east', 'site', ''],
    hillDining: ['hilltop-dining', 'construction', ''],
    sanMarcos: ['c33915', 'hall', 'SAN MARCAS HALL'],
    craneWest: ['hilltop-crane-west', 'existing', ''],
    craneEast: ['hilltop-crane-east', 'existing', ''],
  },
  central: {
    ingram: ['c60091', 'ingram', 'BRUCE AND GLORIA INGRUM HALL'],
    mccoy: ['c37961', 'mccoy', 'EMMETT AND MIRIAM MCCAY HALL'],
    supple: ['c39992', 'supple', 'SUPPLE SCIENCA'],
    roy: ['c64495', 'roy', 'ROY F MITTA'],
    joann: ['c40699', 'joann', 'JOANN COLE MITTA'],
    joannWing: ['c23875', 'joann', ''],
    education: ['c23402', 'education', 'EDUCATIAN'],
    chem: ['c23509', 'chem', 'CHEMISTRA'],
    hines: ['c27566', 'hines', 'HINAS ACADEMIC CENTER'],
    health: ['c33813', 'health', 'STUDENT HEALTH CENTAR'],
    pleasant: ['c22732', 'deck', 'PLEASANT STREET GARAGI'],
    matthews: ['c38942', 'deck', 'MATTHEWS GARAGI'],
    gary: ['c40541', 'deck', 'EDWARD GARY STREET GARAGI'],
    commons: ['c23587', 'commons', 'COMMANS DINING HALL'],
    jones: ['c39687', 'cafe', 'JONAS DINING CENTER'],
  },
  town: {
    lib: ['c40324', 'library', 'SAN MARCAS PUBLIC LIBRARY'],
    heb: ['c34894', 'market', 'H-E-D'],
    little: ['c22799', 'market', 'H-E-D'],
    train: ['c21633', 'train', 'SAN MARCAS'],
    view: ['c89697', 'view', 'THE VIEW ON THE SQUARA'],
    beacon: ['c29696', 'beacon', 'BEACAN'],
    local: ['c45278', 'midrise', 'THE LOCEL'],
    parlor: ['c231648', 'midrise', 'THE PARLAR'],
    parlorWest: ['c231649', 'midrise', 'THE PARLAR'],
    lofts: ['c25427', 'lofts', 'SANCTUARY LAFTS'],
    vista: ['c40650', 'midrise', 'VISTOS'],
    pointe: ['c116516', 'midrise', 'THE PAINTE'],
    ella: ['c62945', 'view', 'ELLA LAFTS'],
    first: ['c27676', 'first', 'FIRST UNITED METHODIST CHARCH'],
    wesley: ['c40837', 'parish', ''],
    pres: ['c38589', 'parish', 'FIRST PRESBYTERIAN CHARCH'],
    wisdom: ['c40280', 'parish', 'OUR LADY OF WISDAM'],
    unitarian: ['c23784', 'parish', 'UNITARIAN UNIVERSALIST FELLOWSHAP'],
    baptist: ['c23507', 'parish', 'BAPTIST STUDENT CENTAR'],
    chapel: ['c36888', 'parish', 'CALVARY CHAPAL'],
    masjid: ['c22772', 'meeting', 'SAN MARCAS MASJID'],
    fire: ['c24530', 'fire', 'FIRE STATIAN 1'],
    fireTwo: ['c38707', 'fire', 'FIRE STATIAN 2'],
    visitor: ['c21428', 'visitor', 'SAN MARCAS'],
    jail: ['c32243', 'jail', 'HAYE COUNTY JAIL'],
    chepo: ['c27465', 'shop', "CHEPA'S"],
    insure: ['c40343', 'shop', 'STATE FERM'],
    hollandShop: ['c35793', 'shop', ''],
    pecan: ['c24754', 'office', 'PECAN BUILDIHG'],
    holland: ['c31230', 'parish', 'HOLLAND STREET CHARCH'],
    shell: ['c31865', 'shop', 'SHOLL'],
    pizza: ['c31096', 'shop', "STONAR'S PIZZA JOINT"],
    kitchen: ['c21990', 'shop', 'THE CO KITCHAN'],
    plaza: ['c34098', 'shop', 'CHESTNAT PLAZA'],
    grins: ['c26599', 'shop', 'GRANS'],
    barber: ['c24896', 'shop', 'ESPINOSA BARBER SHAP'],
    center: ['c36779', 'shop', 'SAN MARCAS CENTER'],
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
      park: 'BLANCO PARC',
      cypress: 'CIPRESS GARDENS',
      tree: 'TREEHAUSE',
      hill: 'HILLSIDE RENCH',
      oaks: 'RIVER OAKS VILLUS',
      country: 'COUNTRY OAKZ',
      villa: 'VILLAGIA',
      heights: 'UNIVERSITY HEIGITS',
      zone: 'THE ZANE',
      thorpe: 'THORPE LANE APARTMANTS',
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
