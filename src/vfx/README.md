# Ability effects
One file per champion: `src/vfx/abilities/<hero>.ts`, default export `Record<string, AbilityVfx>`. **Read `src/vfx/abilities/gorvana.ts` first** (reference), then `types.ts` (hooks) and `common.ts` (shared: `dust rubble shock coins healFx`).
```
python3 tools/fxshot.py magmamaul                                  # the REAL game: champion + small horde, 8 frames after the key press -> shots/fx_magmamaul.jpg
python3 tools/fxshot.py magmamaul --t .1,.3,.45,.6,1,2 --cell 480x360 --zoom 1.3 --cols 3
python3 tools/fxshot.py --hero gorvana --attack --t .1,.2,.3,.4    # basic attack      --clash = against a champion in the arena
   --units golem,ogre,ogre   --dist 150 (px to the horde)   --second <other ability>   --pitch 40   --out f.jpg
```
Hooks per ability id: `windup(c,e,h)` cast point starts (`e.hitIn` s until it fires) · `cast` it fires (`e.pos`, `e.aim`) · `impact` damage lands (`e.pos e.r e.ang e.arc e.to e.kind`, may come many times) · `zone(c,z,h)` / `projectile(c,p,at,h)` / `buff(c,h,b)` / `tower(c,tw,at)` return `{update(dt,t), end()}` and live as long as the thing does · `shot(c,tw,at,to)` a tower fires. Other keys: `attack:<hero>` (windup = swing begins, cast = blow lands, `e.to` = point hit), `tower:<kind>`, `item:<itemId>` (impact), `unit:<unit>:<move>` (telegraphed monster hits), `buff:<id>`.
`c.w(p,y)` px -> metres [x,y,z] · `c.m(px)` length · `h.pos() h.bone('hand.R') h.tip('sword') h.tint(rgb,amount,s) h.heat(amount,s)` · `c.near(at,r)` monsters · `c.quality` 0-2.

## Toolbox (`c.fx`)
`burst{at,n,sprite,color,color2,hdr,add(1 glow..0 solid),r,ring,box,dir,cone,vel,up,radial,swirl,life,size,end,rot,spin,aspect,grav,drag,stretch,turb,delay,bounce,toward,pull}` ranges as [min,max]. Sprites: flame flame2 smoke smoke2 glow spark ring star shard feather drop skull flake coin streak note bubble petal rune bolt claw crescent dust ember plus cloud sun tooth square ink web swirl
`decal{type,at,r,r1,w,len,yaw,spin,life,fadeIn,fadeOut,color,color2,hdr,a,add,p,delay}` flat on the ground: glow shock rune scorch cracks tcircle tcone tline pool frost sun vortex roots splat ringglow marker aura claw tring web
`solid{type,at,scale,scale1,life,color,color2,hdr,a,vel,spin}` 3D shells: dome column tornado orb bubble flame void shaft
`trail{get:()=>[base,tip],dur,life,color,color2}` weapon ribbons · `ribbon{get:()=>pos,width,life}` follows a point · `slash{at,ang,r,w,arc,dir,tilt,dur,life}` · `bolt{from,to,jag,forks,life}` lightning · `beam{from,to,width}` · `light{at|get,color,i,r,life,flicker}` (6 at most) · `prop(model,{at,vel,spin,grav,life,scale,tint,heat,up})` throws any sculpted model · `after(s,fn)` `tick(fn)` `shake(0..1,at)` `flash(c,a,s)` `hitstop(ms)`.
Persistent handles: `.set({at,a,r,prog,...})`, `.kill(fade)`.

## What good looks like (think stage lighting, not fireworks)
1. **Read in three beats**: gather (windup, quiet, pulls inward) -> strike (one or two frames of the brightest, largest shape, exactly at the damage) -> decay (embers, scorch, dust; 0.4-1.5 s, always dimmer than the strike).
2. The gameplay area must be legible: a ring, edge or ground mark that matches `e.r` / `z.r` exactly.
3. Every champion has a signature shape and 2-3 colours, and none looks like another in different paint. Champion colours: `palette` in `src/data/heroes.ts`.
4. Light it: one `light` on the strike. Touch it: something hits the ground (dust, crack, frost, petals). Shake 0.2-0.4 for normal casts, 0.6+ only for ultimates. Hitstop only on melee slams.
5. Do not white-out the fight: monsters must stay visible inside zones; lasting zones at `a` <= 0.6, sparse particles (under ~60/s). A cast stays under ~150 particles, an ultimate under ~400. Remember `hdr` > 2 blooms strongly.
6. Dark and solid shapes (smoke, ink, rock, petals with `add:0`) next to glowing ones make both look better.
