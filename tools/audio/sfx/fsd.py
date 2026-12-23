"""Licence and split of every FSD50K clip, from the metadata that ships with the dataset."""
import json, os
from lib.bank import CACHE
info = {}
for s in ('dev', 'eval'):
    for i, v in json.load(open(f'{CACHE}/fsd/{s}_clips_info.json')).items(): v['split'] = s; info[i] = v
def free(i): l = info[str(i)]['license']; return '/by/' in l or 'zero' in l
