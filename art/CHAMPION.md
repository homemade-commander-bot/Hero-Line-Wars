# Building one champion, start to finish
Read, in this order and nothing else: `SWARM.md`, `art/README.md`, `art/models/gorvana.py` (reference model), `art/kit/extra.py` (helpers: `from extra import *`), `src/anim/lib.ts`, `src/anim/heroes/gorvana.ts` (reference clips), `src/data/barks/gorvana.ts`, and only your champion's entry in `src/data/heroes.ts` (grep for the id: 7 abilities, palette, blurb).

**You own** `art/models/<id>.py`, `src/anim/heroes/<id>.ts`, `src/data/barks/<id>.ts`, `src/vfx/abilities/<id>.ts`. Nothing else.

## Order of work
1. **Model.** Write the whole model in one go from a clear plan (rig, body, face, costume, weapon, story props), build, look at `front,q,back,game,face` on one sheet, then two or three rounds of fixes. Target 24-30k verts, `.hlm` under 420 KB.
2. **Clips.** Write all of them in one file in one go: idle (with the character moment from your brief), run, attack1, attack2, the 7 abilities by id, hit, stun, die, victory, taunt, spawn. Check on two or three stacked sheets, fix.
3. **Barks.** Same shape as gorvana's. Funny, in character, short, no cliches.
4. **Effects.** Read `src/vfx/README.md`, `src/vfx/types.ts`, `src/vfx/common.ts`, `src/vfx/abilities/gorvana.ts`; write `src/vfx/abilities/<id>.ts`: all 7 abilities plus `attack:<id>`. Check with `tools/fxshot.py` (it runs the real game). Each ability needs its own shape language.

## What the finished ones taught us
- The player looks DOWN from about 55 degrees and sees head, shoulders, back and weapon first. Put the identity there: headgear, hair, back props, a big weapon. Then check the `game` view every time.
- One strong silhouette idea, exaggerated. Big head, hands and feet. Three sizes of shapes: large plain masses, medium costume pieces, small dense detail only at face, hands and weapon.
- Faces: `human_face(m, HC, HK, ...)` in `extra.py` gives you a finished, expressive face (nose, slim, ridge, eye, smile, frown, colours, bones for lids and brows; mirrored about x = 0). Use it for every humanoid at HK 1.15-1.4, then add ears, hair, beard, hat, tattoos, scars yourself. Male lips only slightly darker than the skin. Look at the `face` view once.
- Hair, beards and fur are bundles of 10-25 tapered tubes over a solid base, `strands` displacement, two tones. Cloth: `skirt`/tubes with folds, darker lining, a trim; loose ends on spring bones.
- Glow: one accent colour, small areas. Bare metal and skin mid-dark; whites as warm grey (#b8ae9c at most).
- Paint functions sell it: patina in crevices, dust on boots, gradient from light top to dark bottom, seams, stitches.
- Weight in motion: hips lead, feet plant, big anticipation, held poses. Give the off-hand and the props something to do in every clip.
- Nothing may resemble a character from a known game, film or show.

## Token budget (hard)
The whole team shares one usage limit. Read only what is listed. At most ~16 image looks for everything: stack several clips or views on one sheet (`tools/shot.py --help` style usage is in `art/README.md`). No long deliberation, no essays in comments. When it looks great, stop polishing and go on to the next step.
Final report under 100 words: verts, KB, anything unfinished.
