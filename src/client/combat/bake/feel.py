"""Silent recordings of every gun against advancing men, and a strip of the frames around the first shot.
python3 src/client/combat/bake/feel.py OUT GUNS [extra query]      e.g. refs/shots/combat/feel pistol,revolver 'tier=high&units=knight,knight'"""
import base64, json, subprocess as sp, sys
from pathlib import Path
import io
from PIL import Image, ImageDraw
ALL = 'pistol,revolver,pumpShotgun,doubleBarrel,autoShotgun,huntingRifle,leverAction,carbine,battleRifle,fiftyCal,beltFed,grenadeLauncher'
out, guns, extra = Path(sys.argv[1]), sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else 'tier=high'
out.mkdir(parents=True, exist_ok=True)
guns = ALL if guns == 'all' else guns
only = '' if 'only=' in extra else 'only=render,terrain,buildings,vegetation,characters,vehicles,combat&'
mission = '' if 'mission=' in extra else '&mission=yard'
proc = sp.Popen(['node', 'tools/bench/shot.mjs', '--query', f'{only}play&lab{mission}&weapons={ALL}&guns={guns}&{extra}', '--size', '1280x720', '--eval', 'src/client/combat/bake/feel.js', '--wait', '1'], stdout=sp.PIPE, stderr=sp.STDOUT, text=True)
films, frames, log = {}, {}, (out / 'log.txt').open('w')
for line in proc.stdout:
    if line.startswith('PLAY frame '):
        _, _, gun, i, mark, data = line.split()
        data = base64.b64decode(data)
        if gun not in films:
            films[gun] = sp.Popen(['ffmpeg', '-loglevel', 'error', '-y', '-framerate', '60', '-f', 'image2pipe', '-vcodec', 'mjpeg', '-i', '-', '-an', '-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-crf', '17', '-movflags', '+faststart', str(out / f'{gun}.mp4')], stdin=sp.PIPE)
            print(gun, flush=True)
        films[gun].stdin.write(data)
        frames.setdefault(gun, []).append((mark, data))
    else:
        log.write(line); log.flush()
        if line.startswith('PLAY '): print(line[:900].rstrip(), flush=True)
for gun, film in films.items():
    film.stdin.close(); film.wait()
    shot = next((i for i, (m, _) in enumerate(frames[gun]) if 's' in m), 12)
    sheet = Image.new('RGB', (4 * 640, 4 * 360))
    for n, k in enumerate([-1, 0, 1, 2, 3, 4, 5, 6, 8, 10, 13, 16, 20, 26, 34, 44]):
        if shot + k >= len(frames[gun]): break
        mark, data = frames[gun][shot + k]
        im = Image.open(io.BytesIO(data)).resize((640, 360))
        ImageDraw.Draw(im).text((8, 6), f'{k:+d}  {k * 16.7:.0f} ms  {mark}', fill='white', stroke_width=2, stroke_fill='black')
        sheet.paste(im, (n % 4 * 640, n // 4 * 360))
    sheet.save(out / f'{gun}.jpg', quality=88)
code = proc.wait()
print('exit', code)
if code: print((out / 'log.txt').read_text()[-1500:])
