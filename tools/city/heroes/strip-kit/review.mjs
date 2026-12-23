// One walk, then matching sightlines for each review. In-room coordinates are local Blender metres.
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const [round, ...areas] = process.argv.slice(2),
  kit = 'tools/city/heroes/strip-kit';
for (const area of areas) {
  const folder = 'refs/shots/' + area + '/' + round;
  mkdirSync(folder, { recursive: true });
  const shots = [];
  function add(name, eye, look, fov = 62, wait = 960, pre = '') {
    shots.push({
      eval: pre + 'eye(' + [...eye, ...look, fov].join(',') + ')',
      out: folder + '/' + name + '.png',
      wait,
    });
  }
  function local(slug, name, eye, look, fov, wait) {
    const {
        origin: [X, Y, Z],
        yaw,
      } = JSON.parse(readFileSync(kit + '/../' + slug + '/hero.json')),
      c = Math.cos(yaw),
      s = Math.sin(yaw);
    const world = ([x, y, h]) => [X + c * x - s * y, Y + h, Z - s * x - c * y];
    add(name, world(eye), world(look), fov, wait);
  }
  const [start, sky] = {
    strip: ['2647.35,-32.3,-344.86', 'hour=21.4&weather=rain&wetness=1'],
    lake: ['912,-36,-474', 'hour=7.48&weather=fog&wetness=.46'],
    sewell: ['441.59,-40.65,121.62', 'hour=15.5&weather=storm&wetness=1'],
  }[area];
  shots.push({ eval: 'walk(.55)', out: folder + '/walk.png', wait: 2750 });
  if (area === 'strip') {
    const shop = (...p) => local('strip-tapo', ...p);
    shop('entrance', [6, -24, 1.77], [0, -9, 3.41], 53, 1720);
    shop('court', [0.05, -8.84, 1.95], [-1, -1.59, 1.66], 70);
    shop('windows', [1.11, -2.45, 1.87], [-1.84, -8.73, 1.49], 68);
    shop('menu', [0.55, -3.54, 1.94], [3.06, 0.45, 2.31], 56);
    shop('cook', [-0.32, 2.37, 1.93], [-3.45, 3.13, 1.72], 62);
    shop('wash', [3.35, 3, 1.93], [5.65, 4.29, 1.71], 56);
    shop('poultry', [-8.32, 3.58, 1.51], [-6.41, 3.73, 1.15], 52);
    shop('soda', [-4.48, 2.18, 1.91], [-5.64, 1.65, 1.95], 65);
    shop('supper', [-0.26, -6.74, 1.779], [-1.67, -3.66, 1.108], 65, 840);
    local('strip-burger', 'burger', [-6, 36, 1.77], [-11, 10, 5.28], 62, 1870);
    local('strip-burger', 'carwash', [-8, 26, 1.62], [-21, 22, 2.1], 61);
    local('strip-burger', 'lane', [17.43, -8, 1.67], [13.43, -5.41, 1.41]);
    local('strip-burger', 'bins', [-7.68, -15.93, 1.6], [-10.65, -11.41, 1.29], 59);
    local('strip-chicken', 'chicken', [-15, 26, 1.73], [0, 10, 2.6], 62, 1460);
    local('strip-drive', 'drive', [12, 17, 1.7], [7, 1, 1.78], 65, 1520);
    local('strip-coffee', 'coffee', [16, 21, 1.6], [4, 7, 2.21], 58, 1570);
    local('strip-exxen', 'fuel', [-7, 30, 1.6], [6, 13, 2.25], 65, 1620);
    local('strip-quinta', 'inn', [-8, 30, 1.75], [-12, 14, 3.18], 60, 2200);
    local('strip-quinta', 'gallery', [-26.4, 13.64, 1.82], [-18, 11.65, 1.46], 70, 1400);
    local('strip-quinta', 'ice', [-34.9, 18.3, 1.76], [-36.37, 15, 1.17], 55);
    local('strip-quinta', 'quarters', [-18.83, 7.27, 1.68], [-17.21, 8.93, 1.03], 65, 900);
  } else if (area === 'lake') {
    local('lake-hall', 'hotel', [29, 34, -2.94], [6, 4, 2.7], 40, 1920);
    local('lake-hall', 'dock', [19, 29, -3.05], [7, 4, 1.88], 57, 1560);
    local('lake-hall', 'arcade', [10.61, 5.42, 1.83], [0.79, 5.96, 1.65], 68, 1420);
    add('gallery', [850, -32.6, -541], [847, -32, -545]);
    add('glass', [637, -37.15, -366.5], [636, -41.7, -367], 62, 2280);
    add(
      'well',
      [635.89, -37.19, -367.27],
      [636, -40.7, -367],
      77,
      1690,
      "window.hull=await (await import('/tools/city/heroes/strip-kit/boat.js')).boat(game);",
    );
    add('bed', [635.27, -39.85, -366.74], [636, -41.96, -367.77], 64, 950, 'hull.visible=false;');
    add('fish', [637, -39.68, -365.23], [636, -41.02, -367.15], 62);
    add('plants', [705, -39.76, -430], [706, -42, -432], 64);
    add('bike', [794.5, -39.9, -477.34], [794, -42.1, -476.3], 62);
    add('shore', [613, -36.47, -375], [636, -13, -367]);
  } else {
    add('arch', [461, -41.28, 125], [448, -40, 134], 52, 1700);
    add('plate', [448.24, -38.24, 129.28], [444.16, -39.26, 126.7], 68);
    add('risers', [441, -41.4, 136], [445, -41.6, 143]);
    add('cribs', [425, -41.14, 145], [425, -41.7, 156]);
    add(
      'breach',
      [422, -39.3, 146],
      [425, -41.7, 156],
      62,
      1350,
      "const {city}=await import('/src/client/world/buildings/api.ts');city.hideSet('river-center','span-2');",
    );
  }
  writeFileSync(folder + '/views.json', JSON.stringify(shots, null, 1));
  execFileSync(
    'node',
    [
      'tools/bench/shot.mjs',
      '--query',
      'only=render,terrain,buildings,vegetation&play&mission=walk:' +
        start +
        '&tier=low&district=' +
        area +
        '&' +
        sky,
      '--size',
      '1120x700',
      '--eval',
      kit + '/walk.js',
      '--shots',
      folder + '/views.json',
    ],
    { stdio: 'inherit' },
  );
}
