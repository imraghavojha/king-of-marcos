"""Measure and index every instrument once. Usage: python music/index.py [names]"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from music.sampler import LIB, index, table
if __name__ == '__main__':
    for n in sys.argv[1:] or LIB:
        d = index(n); print(f"{n:10} {len(d):4} {min(s['m'] for s in d):5.1f}..{max(s['m'] for s in d):5.1f} layers {table(n)[1]}")
