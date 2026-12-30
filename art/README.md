# Making characters for Hero Line Wars

Every character is code: `art/models/<name>.py` (shape + rig) and `src/anim/{heroes,units}/<name>.ts` (clips).
**Read `art/models/gorvana.py` and `src/anim/heroes/gorvana.ts` first.** They are the quality bar and show every feature in use.

```
python3 art/build.py <name>                       # sculpt + pack  (monsters 1-10 s, champions 2-4 minutes: they are looked at in every pose)
python3 art/kit/see.py <name> && node tools/pack.mjs <name>   # a champion whose clips changed: look at the poses again, without sculpting anew
npm run wrists <name>                             # is any hand on backwards, is any wrist wrung?
python3 tools/shot.py <name>                      # turnaround sheet -> shots/<name>.jpg   (then Read the image)
python3 tools/shot.py <name> --views face,faceq --cell 480x480
python3 tools/shot.py <name> --clip run --n 8 --cell 250x330          # 8 frames of a clip
python3 tools/shot.py <name> --clip attack1 --t 0,.2,.34,.45,.6,1     # chosen moments
   extras: --views q,game  --zoom 1.3  --cy 1.4  --cols 4  --out shots/x.jpg
```
Always look at what you made. Expect 4-8 look-and-fix rounds per character. The camera in game is `--views game` (56 deg down): the
**silhouette from above must be unmistakable** (head, shoulders, weapon, back). Then check `face` - champions are shown close up in hero select and portraits.

## Space
+Y up, character FACES +Z, character's LEFT is +X, metres, feet on y=0. Bind pose = relaxed A-pose (arms ~40 deg down), weapon already in hand.
Bones are `{name: (parent, (x,y,z))}`; a name ending in `*` makes `.L` (+x) and `.R` (-x). Bone frames are axis-aligned at rest, so on EVERY bone:
`x+` pitches the top toward +Z (a hanging arm/leg swings BACK; negative = forward/up) · `y+` turns left · `z+` tips the top toward the character's right (raises the left arm outward).
`p.both('armU', x,y,z)` mirrors automatically.

Humanoids must use these names: `root hips spine chest neck head jaw clav* armU* armL* hand* legU* legL* foot*` (IK, gait and masks rely on them). Weapons are extra bones under a hand. Add any others (tail1.., cape1.., braid1.., wing*).
Quadrupeds: `root hips spine chest neck head jaw legFU* legFL* footF* legU* legL* foot*` (+tail). `p.ik('foot.L',..)` / `p.ik('footF.L',..)` both work.
Cloth/hair/tails: list bone chains in `info={'springs':[{'bones':[...],'stiff':.1,'grav':6,'wind':.6}]}`; they simulate live on champions (units: animate them by hand with sin()).
Also set `info['tip'] = {'<weapon bone>': [x,y,z]}` (rest-pose point used for swing trails) and `info['mouth']`/`info['cast'] = [x,y,z, 'bone']` where useful.

## Shapes (`p = m.part(name, h=.., mat=.., col=.., bone=.., k=.., mirror=.., rigid=..)`, defaults apply to every shape)
`sphere ellipsoid box capsule cyl cone torus extrude(outline) revolve(profile) tube(points with radius) skirt(cloth cone) plane wedge`, `with p.group(op='sub'):` nests.
`k` = smooth blend radius (organic). `op='sub'|'clip'` cut. `shell=` hollows. `disp=('lump'|'ridge'|'plates'|'dents'|'strands'|'rings'|'chisel', amp, freq)`. `rot=(x,y,z)` degrees about `at`.
`h` = vertex spacing: **this is your detail and your budget**. Nothing thinner than ~2h survives (the kit thickens shells/cloth for you). Use a separate part for each material/colour so borders stay crisp.
`paint=lambda v:` edits `v.col` (linear RGB), `v.em` (glow, 0-4) using `v.x v.y v.z v.nrm v.ao v.cur`. Materials: see `art/kit/materials.json` (skin scale fur hair cloth leather steel gold iron wood stone bone horn glow ember crystal eye leaf feather void ghost flesh team). `team` cloth takes the owner's colour: **every sendable unit needs one clearly visible `team` patch** (banner, sash, shoulder cloth).
Eyes: glow eyes = `glow` ellipsoid + `void` pupil; normal eyes = `eye` white ellipsoid, iris, pupil and a tiny white glint. Add brows; give faces an expression.

## Heads, hands and weapons (`art/kit/human.py`)
Champions with a face or fingers do not build them from spheres. The kit cuts heads and hands from the MakeHuman base mesh (its data is CC0; `human_prep.py` says how `human.npz` was made) and lets every recipe shape them:
`hd = Head(m, centre, size, {'male': 1, 'old': .5, 'nose-hump-incr': .6, ...}, skin=...)`, then `eyeball(...)`, `lid(...)`, `whisker(...)`, `hairline(...)`; `hd.at(x, y, lift)` is a point on the finished face for beards, scars and jewellery.
`Hand(...)` closes its fingers round a shaft of the thickness you name, bare, `fingerless`, or in a `gauntlet(...)`. `forged(...)` and `blade(...)` make blades with a real edge.
A hand that holds something says so: `info['palm']` (where the haft lies in the hand) and `info['haft']` (where on the weapon the hand grips). In the game `src/view/rig.ts` then keeps the weapon where the clip wants it and brings the hand to it: the wrist gives first, then the hand rolls round the haft, and when the clip throws the weapon the hand lets go.
`p.twirl('axe.R', w)` marks a move that spins a weapon in the hand; `p.bend('fing.L', deg)` opens or closes jointed fingers.
**Which way round is a hand?** `kn` in `Reach` (`src/anim/act.ts`) is the way the BACK of the hand looks, `f` the way its thumb side points. For a left hand the fingers then point along kn x f. Leave `kn` out and the wrist stays straight, which is right for almost every grip.
The upper arm and the forearm each have a second bone (`twU`, `twL`, made by `Model.arms()`): the shoulder never rolls with the arm, and the forearm rolls with the hand. When a clip asks for a hand no arm could give, `Rig.elbows()` swings the elbow round to where the arm is at ease. `npm run wrists` measures the rest.
Monsters are sculpted finely and then thinned to the triangles that carry the form: the small workshop for that (`clay`, `thin`, `fire`, `ball`, `sheet`, `planks`) stands at the top of `art/models/goblin.py`.
Springs know `hang` (0..1: hangs straight down whatever the arm does, for sleeves and pendants) and `max` (degrees they may swing, so that a cloak never turns inside out).

## Bodies and armour (`art/kit/body.py`, `art/kit/armour.py`)
A champion's body is not built from ellipsoids either. `Body(m, morph, thick={...}, trunk=[...])` fits the MakeHuman base body (CC0, `body_prep.py` made `body.npz`) to the champion's own bones, muscles where the recipe wants them. `bd.skin(...)` is bare flesh with paint and scales; `bd.field(blur)` is the same body as a distance field.
Clothes and armour are **shells of that field**: `part.vol(field, off, shell=...)` lies `off` metres above the flesh everywhere, so a cuirass sits on the chest that is under it and nothing floats. `plate(p, field, off, t, cut)` cuts one plate out of such a shell with a `Cut` (`vee`, `outline`, `lame`), `rim(...)` runs a border along the same cut. `mitten(...)` forges a gauntlet over the real hand.
`Model(..., fine=1.8)` sets every point 1.8 times closer than the recipe says. That is for champions: the packer then keeps the 68,000 triangles that carry the form.

## What nobody sees (`art/kit/see.py`)
A champion is sculpted whole, also where one thing covers another. Then every pose of every clip is drawn from 30 sides, and only what shows up in one of the pictures stays. A sleeve under a shoulder plate is there when the arm goes up, and it gets the light of the poses in which it can be seen, so it is not pitch black. After a big change to the clips run `see.py` again.

## Budgets (verts, printed by build)
champions 100-210k sculpted (packed 34-37k points and 68k triangles for the choice of champions; in battle the game shows 20k, 7.6k or 1.9k triangles, as before) · monsters after packing: tier 1 <= 9k triangles and 75 KB, tier 2 <= 13k and 110 KB, tier 3 <= 18k and 150 KB (that is what cards show; `CLOSE` in `tools/pack.mjs` says how many are left in battle) · Korghul <= 24k · wildlife <= 1.8k · summons <= 3k · towers/props as briefed. Spend density on faces, hands, weapons; big plates can be h=.03+. Raise h first if you are over.

## Style: stylised heroic fantasy, chunky and readable
Big hands, feet, shoulders and weapons; head a touch large; clear taper; 2-3 dominant colours + 1 glow accent per champion; asymmetry; story details (trophies, repairs, keepsakes). Light tops, dark undersides. Dark/mid base colours: lighting is strong, so albedo above ~#c0 blows out and saturated reds go neon. Original designs only: nothing that resembles a known game's character.

## Animation (`src/anim/heroes/<name>.ts` exports `clips`)
`clip(seconds, (p,t,c)=>{...}, {loop, hit, upper, stride})`, t runs 0..1, `c.time` seconds. Helpers: `kf(t,[0,0],[.3,1,'out'],[.45,-1,'in3'],[1,0])` (easing names the ARRIVAL: lin io in out in3 out3 in5 out5 back bounce hold), `sin/cos(t,phase)` in turns, `gait()` planted walk/run, `breathe()` idle base, `p.ik('foot.L',dx,dy,dz)`, `p.hold('hand.L','weapon',x,y,z)` glues the off-hand to a weapon point.
`hit` = moment (0..1) of impact/release: the game stretches the clip so it lands exactly on the damage. `upper:true` = can play while running.
What makes it good: **anticipation -> fast strike (0.08-0.12 of the clip) -> overshoot -> settle**; hips lead, then spine, chest, arm, weapon; plant or step a foot into every blow; heads look at the target; never leave a limb perfectly still; asymmetry in idles; end where the idle begins.
Champions need: `idle` (4-8 s, with a character moment), `run`, `attack1`, `attack2`, one clip per ability **named by ability id** (alias if two share a motion, but the three on one hero that can be equipped together must look different), `hit stun die victory taunt spawn`, and `channel`-type ults as loops.
Units need: `walk` (loop + stride), `attack` (+hit), `die`, `idle`, plus any special named in the brief. Units are baked at 30 fps: keep the total under ~6 s. Units never use springs.
