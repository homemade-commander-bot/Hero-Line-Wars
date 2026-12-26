#!/usr/bin/env python3
"""One real key stroke on an X screen, for check.mjs on Linux:  xkey.py ctrl+shift+w   (pip install python-xlib)"""
import sys, time
from Xlib import X, XK, display
from Xlib.ext import xtest
d = display.Display(); M = {'ctrl': 'Control_L', 'shift': 'Shift_L', 'alt': 'Alt_L'}; codes = [d.keysym_to_keycode(XK.string_to_keysym(M.get(k, k))) for k in sys.argv[1].split('+')]
for c in codes: xtest.fake_input(d, X.KeyPress, c); d.sync(); time.sleep(0.03)
for c in reversed(codes): xtest.fake_input(d, X.KeyRelease, c); d.sync(); time.sleep(0.03)
