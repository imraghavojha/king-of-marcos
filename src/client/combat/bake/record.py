"""Convert shot.mjs mission captures to constant-rate silent clips using real frame times."""
import base64
import subprocess as sp
from pathlib import Path
import sys
out=Path('refs/shots/combat/third')
out.mkdir(parents=True,exist_ok=True)
for job in sys.argv[1:]:
    tag, mission, extra=job.split(':')
    q=f'only=render,terrain,buildings,characters,combat,ui&play&mission={mission}&tier=low&{extra}'
    p=sp.Popen(['node','tools/bench/shot.mjs','--query',q,'--size','1280x720','--eval','src/client/combat/bake/mission.js','--wait','5'],stdout=sp.PIPE,stderr=sp.STDOUT,text=True)
    frames=[]
    with (out/f'{tag}.log').open('w') as log:
        for line in p.stdout:
            if line.startswith('PLAY frame '):
                _,_,t,flash,data=line.strip().split()
                frames.append((int(t),int(flash),base64.b64decode(data)))
            else:log.write(line)
    code=p.wait()
    print(tag,code,len(frames),(out/f'{tag}.log').read_text()[:460],flush=True)
    if not frames:continue
    first=next((f for f in frames if f[1]),frames[len(frames)//2])
    (out/f'{tag}.jpg').write_bytes(first[2])
    data=b''.join(min(frames,key=lambda f:abs(f[0]-1000*i/24))[2] for i in range(69))
    sp.run(['ffmpeg','-loglevel','error','-y','-framerate','24','-f','image2pipe','-vcodec','mjpeg','-i','-','-an','-pix_fmt','yuv420p','-c:v','libx264','-crf','15','-movflags','+faststart',str(out/f'{tag}.mp4')],input=data,check=True)
