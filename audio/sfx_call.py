"""The fall of a champion. (What announces an ultimate is in sfx_sign.py.)"""
from nov import *

S = Shelf('sfx_call', pr=8, rv=.2, jit=.02, max=2, cd=.4)


GEAR = dict(baldric=('plate', 300), gorvana=('iron', 420), thrainn=('plate', 260), joruun=('rock', 240), tarvek=('iron', 520), sylri=('wood', 420), vyrel=('sword', 900), korrigan=('coin', 1500), maelis=('glass', 620), morrigan=('plank', 240), seraphine=('plate', 500))


def fall(r, h):
    """knees, body, and whatever they were carrying"""
    g, f = GEAR[h]; big = {'joruun': 1.5, 'thrainn': 1.15, 'gorvana': 1.2, 'baldric': 1.1}.get(h, .85)
    return lay((cloth(r, .26, (140, 900), .4), 0, .4), (thud(r, .22, 120 / big, .1, .7), .12, .6), (thud(r, .4, 80 / big, .2, .8), .3, 1), (knock(r, 430 / big, .22, .11), .3, .7), (hit(r, .6, g, f, .5, .8), .34, .5), (hit(r, .45, g, f * 1.18, .4, .6), .52, .28), (grains(r, .4, [(0, 170), (.4, 6)], 'stone', 420, .8, .4), .31, .3))


for _h in GEAR: S(f'fall.{_h}', -15)(lambda r, i, h=_h: fall(r, h))
