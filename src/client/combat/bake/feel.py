"""Silent recordings of every gun against advancing men, and a strip of the frames around the first shot.
python3 src/client/combat/bake/feel.py OUT GUNS [extra query]      e.g. refs/shots/combat/feel pistol,revolver 'tier=high&units=knight,knight'
Explosions: guns dynamite,propane,grenadeLauncher with 'lob=.1&near=16&units=...'. The strip then starts at the blast.
A gun can carry words: carbine.hip, pistol.low.empty, pumpShotgun.dark, carbine.cut, pistol.swap (see feel.js).
With 'count' it takes no pictures and fails if a pipeline, shader or texture is created once play has begun:
python3 src/client/combat/bake/feel.py /tmp/hitch all 'tier=high&seconds=1&count'"""
import base64, json, subprocess as sp, sys, tempfile, time
from pathlib import Path
import io
from PIL import Image, ImageDraw
ALL = 'pistol,revolver,pumpShotgun,doubleBarrel,autoShotgun,huntingRifle,leverAction,carbine,battleRifle,fiftyCal,beltFed,grenadeLauncher'
out, guns, extra = Path(sys.argv[1]), sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else 'tier=high'
out.mkdir(parents=True, exist_ok=True)
guns = ALL if guns == 'all' else guns
blast = 'lob=' in extra or 'fake=' in extra
only = '' if 'only=' in extra else 'only=render,terrain,buildings,vegetation,characters,vehicles,combat&'
mission = '' if 'mission=' in extra else '&mission=yard'
def lines(proc, name):
    # Through a file, not a pipe: on macOS Node writes to pipes in the background and drops what is left when it exits, which cut off the last films.
    rest = b''
    with open(name, 'rb') as f:
        while True:
            over = proc.poll() is not None
            piece = f.read(1 << 22)
            if not piece:
                if over: break
                time.sleep(.05); continue
            *whole, rest = (rest + piece).split(b'\n')
            for line in whole: yield line.decode(errors='replace') + '\n'
    if rest: yield rest.decode(errors='replace') + '\n'
for attempt in range(3):
    told = tempfile.NamedTemporaryFile(prefix='feel-', suffix='.log')
    proc = sp.Popen(['node', 'tools/bench/shot.mjs', '--query', f'{only}play&lab{mission}&weapons={ALL},dynamite,propane&guns={guns}&{extra}', '--size', '1280x720', '--eval', 'src/client/combat/bake/feel.js', '--wait', '1'], stdout=told, stderr=sp.STDOUT)
    films, frames, log = {}, {}, (out / 'log.txt').open('w')
    for line in lines(proc, told.name):
        if line.startswith('PLAY frame '):
            part = line.split()
            if len(part) != 6: print('damaged line', len(line), flush=True); continue
            _, _, gun, i, mark, data = part
            try: data = base64.b64decode(data, validate=True)
            except ValueError: data = b''
            # A line that arrived damaged costs one picture, not the whole turn: the one before stands in for it.
            if not data.endswith(b'\xff\xd9'):
                print('damaged picture', gun, i, flush=True)
                if gun not in frames: continue
                data = frames[gun][-1][1]
            if gun not in films:
                for done in films.values():
                    if not done.stdin.closed: done.stdin.close()
                films[gun] = sp.Popen(['ffmpeg', '-loglevel', 'error', '-y', '-framerate', '60', '-f', 'image2pipe', '-vcodec', 'mjpeg', '-i', '-', '-an', '-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-crf', '17', '-movflags', '+faststart', str(out / f'{gun}.mp4')], stdin=sp.PIPE)
                print(gun, flush=True)
            films[gun].stdin.write(data)
            frames.setdefault(gun, []).append((mark, data))
        else:
            log.write(line); log.flush()
            if line.startswith('PLAY '): print(line[:900].rstrip(), flush=True)
    code = proc.wait(); log.close(); told.close()
    # Several dev servers starting together can rebuild the shared module cache under each other. That says nothing about the game.
    if films or 'PLAY gun' in (out / 'log.txt').read_text() or 'Outdated Optimize Dep' not in (out / 'log.txt').read_text(): break
hitches = [l for l in (out / 'log.txt').read_text().splitlines() if l.startswith('PLAY hitches ')]
for gun, film in films.items():
    if not film.stdin.closed: film.stdin.close()
    film.wait()
    wall, load = 'wall=' in extra, 'reload' in extra
    shot = next((i for i, (m, _) in enumerate(frames[gun]) if ('e' if blast else 's') in m), 12)
    if load: shot = next((i for i, (m, _) in enumerate(frames[gun]) if 'r' in m), 40)
    sheet = Image.new('RGB', (4 * 640, 4 * 360))
    for n, k in enumerate([-1, 0, 1, 2, 3, 5, 8, 12, 18, 26, 36, 50, 68, 90, 115, 145] if blast else [-1, 6, 14, 24, 34, 46, 58, 72, 86, 100, 116, 134, 152, 172, 194, 216] if wall and not load else [-2, 3, 8, 13, 18, 24, 30, 36, 42, 48, 54, 60, 68, 76, 86, 100] if load else [-1, 0, 1, 2, 3, 4, 5, 6, 8, 10, 13, 16, 20, 26, 34, 44]):
        if shot + k >= len(frames[gun]): break
        mark, data = frames[gun][shot + k]
        im = Image.open(io.BytesIO(data)).resize((640, 360))
        ImageDraw.Draw(im).text((8, 6), f'{k:+d}  {k * 16.7:.0f} ms  {mark}', fill='white', stroke_width=2, stroke_fill='black')
        sheet.paste(im, (n % 4 * 640, n // 4 * 360))
    sheet.save(out / f'{gun}.jpg', quality=88)
print('exit', code)
if hitches and not hitches[0].startswith('PLAY hitches 0 '): sys.exit('Something was compiled or uploaded in the middle of a fight. See ' + str(out / 'log.txt'))
if code: print((out / 'log.txt').read_text()[-1500:])
