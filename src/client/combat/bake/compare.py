"""Create private, silent comparisons. Never copy the supplied video into the game."""
from pathlib import Path
import subprocess as sp
here=Path('refs/shots/combat/third')
pairs={'shield':623.7,'close':506.0,'apartment':463.66,'overpass':206.14,'lamp':412.7}
for clip,t in pairs.items():
    if not (here/f'{clip}.mp4').exists(): continue
    sp.run(['ffmpeg','-loglevel','error','-y','-threads','2','-ss',str(t),'-i','refs/video/kingmakers-overview.mp4',
        '-i',str(here/f'{clip}.mp4'),'-filter_complex','[0:v]fps=24,scale=768:432,setsar=1[left];[1:v]setsar=1[right];[left][right]hstack=shortest=1',
        '-an','-frames:v','69','-c:v','libx264','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',str(here/f'{clip}-pair.mp4')],check=True)
    sp.run(['ffmpeg','-loglevel','error','-y','-ss','0.33','-i',str(here/f'{clip}-pair.mp4'),'-an','-frames:v','1',str(here/f'{clip}-pair.jpg')],check=True)
if all((here/f'{clip}-pair.mp4').exists() for clip in pairs):
    (here/'list.txt').write_text(''.join(f"file '{clip}-pair.mp4'\n" for clip in pairs))
    sp.run(['ffmpeg','-loglevel','error','-y','-f','concat','-safe','1','-i',str(here/'list.txt'),
            '-c','copy','-an','-movflags','+faststart',str(here/'mission-comparison.mp4')],check=True)
