"""Looks into finished archives without unpacking them: python3 -I tools/app/check.py manifest.json archive.zip ...
Every pack and page file is there and whole, the program is made for the right processor, nothing unexpected is in it."""
import collections, hashlib, json, pathlib, plistlib, posixpath, re, stat, sys, zipfile
def need(ok, what):
    if not ok: raise SystemExit(f'BAD ARCHIVE: {what}')
def names_fit(names):
    """What Windows cannot write, and what is one file on a Mac but two or none on Linux."""
    twins = [n for n, many in collections.Counter(n.rstrip('/').lower() for n in names).items() if many > 1]
    need(not twins, f'names that differ only in capitals: {twins[:5]}')
    for name in names:
        # Extract All puts the folder into another one of the same name, below Users/<name>/Downloads. Windows stops at 260.
        need(len(name) <= 150, 'a path too long for Windows: ' + name)
        for part in name.rstrip('/').split('/'):
            need(not re.search(r'[<>:"|?*\\\x00-\x1f]|[ .]$', part), 'a name Windows forbids: ' + name)
            need(not re.match(r'(con|prn|aux|nul|com[0-9]|lpt[0-9])(\.|$)', part, re.I), 'a name Windows keeps for itself: ' + name)
# Files the program asks for by name: imports, workers, pictures and fonts. Only whole literals that end in a file's name.
ASKED = re.compile(r"""(?:from|import)\s*\(?\s*["'`](\.{1,2}/[^"'`$\s]+)["'`]|new URL\(\s*["'`]([^"'`$\s:]+\.\w{2,5})["'`]\s*,\s*import\.meta\.url|["'`(]((?:/|\./)?assets/[\w.@-]+\.(?:m?js|css|wasm|woff2?|png|jpe?g|webp|svg|mp3|mp4|ogg))["'`)]""")
def all_there(z, names, folder, root):
    """Every file that code, page or style asks for is in the archive, letter for letter. A Mac forgives a wrong capital, Linux does not."""
    asked = 0
    for name in names:
        if not name.startswith(folder) or not re.search(r'\.(m?js|cjs|css|html)$', name): continue
        for near, url, shared in ASKED.findall(z.read(name).decode('utf-8', 'replace')):
            to = near or url or shared
            here = root if shared and not to.startswith('./') else posixpath.dirname(name)
            file = root + to.lstrip('/') if to.startswith('/') else posixpath.normpath(posixpath.join(here, to))
            file = file.split('?')[0].split('#')[0]
            asked += 1
            if file in names or shared and root + to.lstrip('./') in names: continue
            same = next((n for n in names if n.lower() == file.lower()), None)
            need(False, f'{name} asks for {file}' + (f', in the archive it is {same}' if same else ', it is missing'))
    return asked
wanted = pathlib.Path(sys.argv[1]).read_bytes()
electron = pathlib.Path(sys.argv[sys.argv.index('--electron-zips') + 1]) if '--electron-zips' in sys.argv else None
for p in sys.argv[2:sys.argv.index('--electron-zips') if electron else None]:
    with zipfile.ZipFile(p) as z:
        mac, windows = 'mac-arm64' in p, 'windows-x64' in p
        base = 'King of Marcos.app/Contents/Resources/' if mac else 'resources/'
        exe = 'King of Marcos.app/Contents/MacOS/King of Marcos' if mac else 'King of Marcos' + ('.exe' if windows else '')
        names = set(z.namelist())
        need(len(names) == len(z.filelist), 'a name twice')
        need(all(not f.startswith('/') and '..' not in f.split('/') for f in names), 'a name that leaves the folder')
        if not mac: names_fit(names)
        asked = all_there(z, names, base + 'app/', base + 'app/') + all_there(z, names, base + 'game/', base + 'game/')
        need(asked > 100, f'only {asked} file references found: the bundler writes them in another way now')
        if electron and not mac:
            # All that Electron itself brings, whole, except for what the packager renames or leaves out.
            system = 'win32' if windows else 'linux'
            with zipfile.ZipFile(next(electron.glob(f'electron-v*-{system}-x64.zip'))) as e:
                for i in e.infolist():
                    if i.is_dir() or i.filename in {'version', 'LICENSE', 'LICENSES.chromium.html', 'resources/default_app.asar', 'electron', 'electron.exe'}: continue
                    need(i.filename in names, 'Electron needs ' + i.filename)
                    need(z.getinfo(i.filename).CRC == i.CRC, 'not as Electron made it: ' + i.filename)
                    need(windows or not (i.external_attr >> 16) & stat.S_IXUSR or (z.getinfo(i.filename).external_attr >> 16) & stat.S_IXUSR, 'not executable: ' + i.filename)
        for f in ['README.txt', 'START.txt', 'Licences/Electron.txt', 'Licences/Chromium and what is in it.html', exe, *(base + 'app/' + f for f in ['main.cjs', 'preload.cjs', 'rooms/rooms.mjs', 'rooms/room-worker.mjs', 'rooms/host-sim.mjs'])]: need(f in names, f'{f} is missing')
        need(mac or windows or {'start.sh', 'chrome-sandbox'} <= names, 'start.sh or chrome-sandbox is missing')
        need(z.read('README.txt') == z.read('START.txt'), 'different start instructions')
        if mac:
            helper = 'King of Marcos.app/Contents/Frameworks/King of Marcos Helper.app/Contents/'
            for folder in ['King of Marcos.app/Contents/', helper]:
                plist = plistlib.loads(z.read(folder + 'Info.plist'))
                need(plist.get('NSLocalNetworkUsageDescription'), 'local network prompt missing in ' + folder)
                need(folder + '_CodeSignature/CodeResources' in names, 'unsigned bundle in ' + folder)
            need(plist.get('CFBundleDisplayName') == 'King of Marcos Helper', 'unexpected name in the firewall prompt')
        if not mac and not windows:
            need((z.getinfo('start.sh').external_attr >> 16) & stat.S_IXUSR, 'start.sh is not executable')
            need(hashlib.sha256(z.read('chrome-sandbox')).hexdigest().encode() in z.read('start.sh'), 'wrong sandbox helper')
        program = pathlib.Path(sys.argv[1]).parents[2] / 'program'
        if program.is_dir():
            for file in program.rglob('*'):
                if file.is_file():
                    name = base + 'app/' + file.relative_to(program).as_posix()
                    source, archived = file.read_bytes(), z.read(name)
                    # Electron Packager pretty-prints package.json. Check every field and value.
                    if file.name == 'package.json':
                        need(json.loads(source) == json.loads(archived), 'different application metadata')
                    else:
                        need(source == archived, 'another server or shell: ' + name)
        need(windows or (z.getinfo(exe).external_attr >> 16) & stat.S_IXUSR, 'the program may not be started')
        with z.open(exe) as f: head = f.read(4096)
        if mac: right = head[:4] == bytes.fromhex('cffaedfe') and int.from_bytes(head[4:8], 'little') == 0x100000c
        elif windows:
            at = int.from_bytes(head[60:64], 'little'); right = head[:2] == b'MZ' and head[at:at + 6] == b'PE\0\0\x64\x86'
        else: right = head[:5] == b'\x7fELF\x02' and int.from_bytes(head[18:20], 'little') == 62
        need(right, 'made for another processor')
        text = z.read(base + 'game/packs/manifest.json')
        need(text == wanted, 'another list of packs than the game that was built')
        m = json.loads(text)
        need(m['local'] == 'all', 'not all graphics levels')
        # Packs can be whole and still not be the game: a folder that was not followed is only missing here.
        have = {f.strip('/').split('/')[0] for f in m['files']}
        lacking = {'audio', 'characters', 'city', 'lean', 'things', 'vegetation', 'vehicles', 'weapons'} - have
        need(not lacking and len(m['files']) > 5000, f"only {len(m['files'])} files in the packs, without {sorted(lacking)}")
        for s in m['shards']:
            raw = z.read(base + 'game/packs/' + s['id'] + '.pack')
            need(len(raw) == s['size'] and hashlib.sha256(raw).hexdigest()[:32] == s['id'], 'pack ' + s['id'])
        # The furniture of Arba is not in git and lies beside the packs: the same bytes as in the tree this was built from.
        arba = pathlib.Path(__file__).resolve().parents[1] / 'city/heroes/arba-props'
        for part in ['library', 'colour', 'surface']:
            there = [n for n in names if re.fullmatch(re.escape(base + 'game/assets/' + part) + r'-[\w-]{8}\.bin', n)]
            need(len(there) == 1, f'the furniture of Arba: {part}.bin is there {len(there)} times')
            need(z.read(there[0]) == (arba / (part + '.bin')).read_bytes(), 'the furniture of Arba has other bytes: ' + part)
        for s in m['shell']: need(hashlib.sha256(z.read(base + 'game' + s['path'])).hexdigest()[:32] == s['hash'], s['path'])
        print(f"{pathlib.Path(p).name}: good, build {m['build']}, {len(m['shards'])} packs, {len(m['shell'])} page files, {asked} references, {pathlib.Path(p).stat().st_size / 1e9:.2f} GB")
