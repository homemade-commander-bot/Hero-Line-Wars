# Icons
One small sculpture + painted light, 128 px, shown at 40-64 px in the HUD. Read `ref.py` (8 finished icons = the quality bar), `props.py` (sword axe hammer shield arrow dagger book skull gem orb chain rock: pose and recolour them) and the signatures in `kit.py`.
```
python3 art/icons/make.py id id id        # contact sheet -> shots/icons.jpg (use --out shots/<yours>.jpg), ~0.5 s per icon
```
`@icon(id, light colour, dark colour, bg)` with bg = burst night fire storm void stone sky smoke. View space: x right, y up, z toward the viewer, visible square [-1,1]; the subject should fill 75-90% of it.
`o = I.obj(rot=(x,y,z), at=, scale=)` is one rigid sculpture; `o.part(mat, colour, em=glow)` takes the shapes of `art/README.md` (`mirror=True` works inside an obj). Several objs are depth-sorted.
Painted light (additive; `on='back'` behind the sculpture or `'front'`): `glow stroke slash ring rays bolt flame sparks swirl stars star`; `smoke` is an opaque cloud in front.
Rules: **one idea per icon, readable at 44 px** (look at the small copy on the sheet): big simple silhouette, strong diagonal or centred symbol, light subject on dark ground or the reverse, max 3 hues. Tell what the ability DOES, not just its name. Use the theme colours from the data, but push hue and value apart so icons on one champion are told apart at a glance.
Vary composition: not everything is a crossed weapon. Hands, faces, creatures, trails and shapes made only of light are welcome. Never white-out the subject (keep front glows under ~1.5 and small). Original designs only.
