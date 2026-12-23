"""Build from project root using the command in combat/README.md."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
folder = Path(__file__).resolve().parents[1]
frames = np.frombuffer(sys.stdin.buffer.read(),dtype=np.uint8).reshape(6,8,96,96,6)
atlas = frames.transpose(0,2,1,3,4).reshape(576,768,6)
Image.fromarray(atlas[:,:,:4]).save(folder/'plume.png')
Image.fromarray(atlas[:,:,4:]).save(folder/'motion.png')
