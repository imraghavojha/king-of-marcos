// A private dev root lets the screenshot tool use the real worker and real city loader
// without overwriting a shared city or restarting someone else's browser.
import fs from 'node:fs';
import { resolve, join } from 'node:path';
import { loadCityTile } from '../../../../src/shared/city-load.ts';
import { writeLooks } from '../../../../src/client/world/buildings/look.ts';
import { packTile } from '../../buildings/pack.ts';
const root = resolve('refs/shots/' + process.argv[2] + '/game');
const city = join(root, 'assets/built/city/buildings/');
fs.mkdirSync(city + 'tiles', { recursive: true });
for (const item of [
  'index.html',
  'vite.config.ts',
  'src',
  'content',
  'tools',
  'node_modules',
  'package.json',
  'assets/built/city/ground',
  'assets/built/city/buildings/heroes',
  'assets/built/city/buildings/textures',
]) {
  if (!fs.existsSync(join(root, item))) fs.symlinkSync(resolve(item), join(root, item));
}
const index = { version: 1, tileSize: 128, heroes: {}, buildings: [] };
for (const slug of process.argv.slice(3)) {
  const h = JSON.parse(fs.readFileSync('tools/city/heroes/' + slug + '/hero.json'));
  const bytes = fs.readFileSync(city + 'heroes/' + slug + '.panels');
  const b = loadCityTile(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)).buildings[0];
  b.id = index.buildings.length;
  const source = h.replaces[0],
    tile = b.id + '_0';
  index.heroes[source] = slug;
  index.buildings.push({ source, tile, min: b.min, max: b.max, panels: b.panels.length, hero: true });
  const looks = [{ family: 'hero', seed: b.id, skins: [], parts: [], texts: [], hero: slug, origin: h.origin }];
  fs.writeFileSync(
    city + 'tiles/' + tile + '.bin',
    new Uint8Array(packTile([b], writeLooks({ looks, panels: new Uint8Array(b.panels.length * 4) }))),
  );
}
fs.writeFileSync(city + 'index.json', JSON.stringify(index));
// The benchmark has no eval hook. Mount the same local set in this fixture’s
// entry point before its warm-up flight. Keep the shared index.html untouched.
const entry = join(root, 'index.html');
if (fs.lstatSync(entry).isSymbolicLink()) fs.unlinkSync(entry);
const hook = `<script>
if(new URLSearchParams(location.search).has('venueBench')){
  // Keep the fixture's ready signal pending until install and the optional fixed camera are in place.
  Object.defineProperty(window,'__game',{configurable:true,set(value){
    delete window.__game
    window.bootedGame=value
  }})
}
</script><script type="module">
const params=new URLSearchParams(location.search)
if(params.has('venueBench')){
  const {install}=await import('/tools/city/heroes/theatre-center/show.mjs')
  while(!window.bootedGame?.ready)await new Promise(requestAnimationFrame)
  const game=window.bootedGame
  const venue=await install(game.ctx,params.get('venueBench'),game.modules.find(m=>m.name==='buildings'))
  game.modules.push(venue)
  if(params.has('stillAt')){
    const [eye,target,fov]=(await (await fetch('/tools/city/heroes/'+params.get('venueBench')+'/site.json')).json()).shots[params.get('stillAt')]
    game.view.update=()=>{const c=game.ctx.camera;c.position.fromArray(eye);c.lookAt(...target);c.fov=fov;c.updateProjectionMatrix()}
  }
  window.__game=game
}
</script>`;
fs.writeFileSync(entry, fs.readFileSync('index.html', 'utf8').replace('<body>', '<body>' + hook));
