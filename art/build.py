#!/usr/bin/env python3
"""python3 art/build.py gorvana [ogre ...] | --all      sculpt -> art/out/<name>.hlm"""
import importlib, os, subprocess, sys
R = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(R, 'kit'), os.path.join(R, 'models')]
names = sys.argv[1:]
if names == ['--all']: names = sorted(f[:-3] for f in os.listdir(os.path.join(R, 'models')) if f.endswith('.py') and not f.startswith('_'))
out = os.path.join(R, 'out'); done = []
for n in names:
    m = importlib.import_module(n).make()
    for x in (m if isinstance(m, (list, tuple)) else [m]):
        x.build(out); done.append(x.name)
        if x.fine > 1: import see; see.poses([x.name], out); see.see(x.name, out)    # champions: what no pose ever shows is left out
subprocess.check_call(['node', os.path.join(R, '..', 'tools', 'pack.mjs'), *done])
