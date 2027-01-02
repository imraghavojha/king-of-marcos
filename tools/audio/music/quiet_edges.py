"""Audition the scheduled release and restart before final stem mastering.

Keep every sample choice and human timing decision. Use a ring of audio
around the join and one gain for all layers. The room level and mastering
will differ a little from the full take. No stems or pack files written.
"""
import sys

from quiet import SR, ROOT, np, fade, loudness, make_desk, write
from music.quiet_check import listen_file


def edges(name, i):
    desk = make_desk(name, i)
    seconds = 10
    n = round(desk.length * SR)
    half = seconds * SR
    desk.n = 2 * half + round(3.5 * SR)
    put = desk.put

    def restart(stem, t, x, level, seat):
        # A sample that starts earlier than the buffer may still ring
        # into its first frames. Leave a full six seconds of pre-roll.
        for when in (t - n / SR + seconds, t + seconds):
            at = round(when * SR)
            if at >= desk.n or at + len(x) <= 0:
                continue
            if at < 0:
                x0 = x[-at:]
            else:
                x0 = x
            put(stem, max(0, when), x0, level, seat)

    desk.put = restart
    write(desk)
    mix = sum(desk.finish().values())
    seam = fade(mix[half - 4 * SR:half + 4 * SR], .015, .02)
    gain = min(-20 - loudness(seam), -2 - 20 * np.log10(np.max(abs(mix))))
    listen_file(ROOT / 'listening' / f'{name}.{i}.edge.wav', seam, gain)
    print(name, i, round(gain, 2), flush=True)


if __name__ == '__main__':
    for arg in sys.argv[1:]:
        cue, _, section = arg.partition('.')
        edges(cue, int(section or 0))
