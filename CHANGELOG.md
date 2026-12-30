# Changelog

## [1.6.0] - 2026-12-30

**Flesh and iron**: Gorvana is a new champion to look at, no hand is on backwards any more, and whoever owns everything can go on growing with tomes.

### Champions
- **Gorvana, from scratch.** Two and a half metres of her: great swept horns, black iron over scars and scales, a wyrm skull on the shoulder, a wolf mantle, torn wings that open when she roars, burnt claws with embers in the cracks, and two bearded axes with molten edges. Every one of her moves is new as well.
- **Thrainn holds his hammer like a smith.** It stands on the road beside him, his gauntlet closed round the haft finger by finger, his other thumb in his belt. His free hand used to be turned the wrong way in several moves. The gauntlet is forged plate by plate over a real hand, and his arms are bare, broad and tattooed.
- **All eleven are sculpted almost twice as finely**, and forearms turn with the hand, so a turned wrist no longer looks wrung out.
- **No more holes.** Whatever was hidden while a champion stood still used to be cut away, and it was missing once an arm went up or a leg came forward. Now every pose of every move is checked, and what shows in one of them stays.
- **Armour looks like metal, not like tin.** Dents and scratches run every way, and only edges are worn bright.

### Tomes
- **Own six masterworks and the shelf opens** at the end of the Forge's road. A tome adds 12 Strength, 24 Intelligence or 6 Agility for good, each worth 3 or 4% of what you can do by then. The first costs 400 gold, every further one 40 more, and there is no last one.
- The button beside your gold buys the tome of your own attribute once your road is finished. The scoreboard counts what everybody has read, and the computer's champions read too.
- **Long war**, a switch in the main menu: both keeps stand twice as strong and the Twilight falls at 28:00 instead of 14:00. Among the computer's champions a normal war is mostly over before anybody has everything; in a long one three in four read, ten tomes on average.

### Balance
- **All eleven champions are level again**, after 188,000 simulated matches: against an equal computer opponent each of them wins between 43 and 57% of the duels, between 42 and 56% in 3 against 3.
- **The computer's champions now fill all six places of the bag.** Baldric, Thrainn, Tarvek and Sylri used to stop at five masterworks, and that hid how strong they are with six.
- **Sylri draws her bow a tenth slower and hits a good deal weaker.** From a safe distance she struck as hard as those who have to stand in front of the monster, and her road at the Forge is the cheapest of all. She still owns six masterworks first.
- Baldric and Thrainn hit 15% weaker; Gorvana, Joruun, Vyrel, Korrigan, Maelis and Morrigan 10 to 15% harder.

### Duels over the net: the first stone
- Nothing to play yet, but proven: copies of the game that share nothing but the players' orders stay the same to the last hit point, over a bad line, in duels and in 3 against 3.

### For those who build it
- `art/kit/body.py` and `art/kit/armour.py`: real bodies fitted to a champion's bones, and clothes and plates as shells of them. `art/kit/see.py` looks at every pose from 30 sides and drops what nobody ever sees.
- `src/anim/act.ts`: poses told as "the fist is here, the haft points there, the edge looks that way". `npm run wrists` finds hands no arm could hold like that.
- `src/net/orders.ts`: every order a player can give, as a small message. `npm run duel` plays whole matches with separate copies over a pretended bad line.

## [1.5.0] - 2026-12-29

**No two wars alike**: your champion grows in a new direction every match, the Vale lies under four different skies, and the road is seldom empty.

### Boons
- **At levels 4, 8 and 12 you choose one of three cards.** Two change your own abilities, the third is a gift of the Vale that suits anybody. They last the whole match. There are 168: two for each of the 77 abilities, and 14 gifts.
- **They change how you fight, not only how hard.** Gorvana throws a third axe. Thrainn's hammerwave fans out in three. Joruun claps twice. Korrigan's tide of rats feeds him. Vyrel's tornado grows by three quarters. Gifts let a blow call lightning every five seconds, bring you back from the brink, pay you more for every kill, or make your own horde tougher.
- **Before and after.** Hold the pointer on a card and it lists every number of that ability, now and with the boon.
- **They wait for you.** The cards sit above the command bar until you click one, or press `J` and `1` to `3`. Until you press `J`, the number keys go on sending monsters. What you carry shows beside your portrait, and what everybody carries stands on the scoreboard. The computer's champions choose too.

### Four skies
- **Golden evening, moonlit night, thunderstorm, first snow.** A new one every battle, or the one you pick in the main menu. Rain splashes on wet stone and lightning lights the whole Vale; snow lies on walls, crowns and roofs, melts round the torches and is trodden bare in the middle of the road; at night the lanterns burn stronger and fireflies come out.
- **They sound like it**: rain, wind, crickets and distant thunder, all of them recordings, quiet and far behind the battle.
- Only for eye and ear. No sky changes a number of the rules, and even a PC without a graphics card hardly notices them: 1.5 ms a picture at most.

### The road
- **Less waiting.** Everything used to arrive on the drum at once and die at once. The free levies now march halfway between two drums. In a duel you used to stand without an enemy in reach for half of the first five minutes; now it is a good third. In team battles it went from half to a quarter. Gold and experience are the same as before.

### The Clash
- **You see the fighters, not the floor.** The arena was so red and bright that champions drowned in it. The runes are quiet now, a ring marks the edge, and the light is warm and plain.

### Balance
- **All eleven champions retuned with boons in play**, over 200,000 simulated matches. Between equal players every champion wins 48 to 54% of duels and 47 to 52% of team battles.
- Every boon was measured against its own champion without it, and more than half of them were changed until none stood out by much.
- **Income or items, asked again.** Who never buys an item now loses 86 to 88% of all duels. The first two minutes for the horde and then the Forge is the best opening we know: it wins 54 to 56%. Four minutes is too greedy: 46 to 47%. The game's own advice says two now.

### Also
- The score table uses the room it has in small windows, and one-time hints no longer cover what you are choosing from.
- Names of boons and new levels appear above the health bar, not on it.

### For those who build it
- `src/data/boons.ts` holds every boon as data: multiply, add, cooldown. `npm run sim -- 0 rounds=4 whim=1 boons=1` takes them at random and prints how often each one won.
- `src/data/skies.ts` and `SKIES` in `src/view/world/mood.ts`: a sky is two looks and a few numbers that every surface of the world reads.
- `tools/hands.py` plays the cards with a real keyboard and mouse, `tools/sizes.py` measures them in all 27 windows.

## [1.4.0] - 2026-12-29

**Faces, hands and a fair fight**: all eleven champions are resculpted where people look first, abilities grow with the champion's own attribute and the game shows you how, and team battles are a battle from the first minutes.

### Champions
- **New heads, eyes and hands for all eleven.** The old ones were assembled from simple shapes. The new ones have real anatomy: lids that close over the eye, cheekbones, ears, knuckles, nails, and faces with an age and a temper.
- **Weapons are held, not carried along.** Fingers close round the grip, the hand turns with the haft and rolls round it, and it lets go when a move throws or catches the weapon. Measured in every move of every champion: hands used to sink up to 20 cm into a body or an arm, now 4 at the most, and the haft always lies in the palm.
- **Cloth, hair and chains know which way is down.** Sleeves hang from a raised arm, cloaks no longer turn inside out, and beards and plumes swing instead of standing up like horns.
- **Korrigan is a real rat king now**, with a skull, fangs, amber eyes and two forged knives. Baldric's shield is smaller and clean, so you see the knight behind it. Maelis has long jointed hands for his orb, Seraphine a bell and a book that hang on her.
- **The horde comes from the same workshop now.** Goblin, skeleton, wolf, imp, ogre, grave priest, banner wraith, frost revenant, harpy and golem are resculpted: eyes under a brow, single teeth, fingers closed round the haft, gear with edges. Their cards show the full sculpt; in battle they have no more triangles than before.
- **Portraits show the face**, in the selection, in the HUD and in the score, for monsters as well. While you choose, your champion stands much closer, in light of its own that shows true colours.
- **The blossom trees** along the Dawnhold side look like blossom, not like torn paper.

### What makes an ability strong
- **One rule for everybody.** An ability grows with the champion's own attribute: Strength, Agility or Intelligence. Until now only Intelligence did that, so an item with Strength did nothing for Gorvana's spells. For champions who fight with a weapon, attack damage from items and training counts too. Heals and shields grow as well, at two fifths of the rate.
- **The game shows it.** Hover over an ability: a coloured bar splits its number into level, attribute, items, training and what is on you right now, and a line says what 10 points of each would add.
- **The Forge says what an item does for you**: your blows and all four abilities, before and after, in numbers and percent, before you pay.
- Some tooltips promised wrong numbers for heals and towers. They are right now.

### Balance
- **Team battles were too easy to hold.** Three champions on one road wiped out everything within two or three seconds, right at the enemy gate. Both keeps stood at 97% after ten minutes, and gold could go anywhere. Monsters in 3 against 3 now have more health: 1.6 times as much at the start, 5 times by the seventh minute. They get as far down the road as in a duel, keeps come under fire long before the Twilight, and a match takes 11 to 15 minutes instead of 17 to 21.
- **Gorvana did too much there.** Among equal players she dealt 48% of her team's damage and took 55% of its kills. Now it is a third of each, as it should be. In duels she was never stronger than the others, and still is not.
- **Behind the line.** In 3 against 3, allies near a tank or bruiser now deal 10% more damage to monsters. That is the front line's share of the work; the big bonus to its own damage is gone.
- **All eleven champions retuned** over 57,000 simulated matches. Between equal players every champion now wins 47 to 54% of duels and 46 to 53% of team battles; before, it was 30 to 79% and 37 to 63%.
- **Weak halves of ability pairs are stronger**: Tail Sweep, Dragonblood Surge, Thornskin (it now sharpens her spells as well), Benediction, Sanctified Ground, Stormheart, Riftbolt, Rat Swarm, Zephyr Slash, Veilstep and more. A few that were picked too gladly do slightly less.
- **Income or items?** Tested with 600 matches for each plan. Who never buys an item loses 79 to 86% of all duels, half of them within six and a half minutes. Who puts the first three minutes into the horde and forges from then on wins 58%. In a team of three, one player can live without items and break even at best; if all three do, they lose 93%. The game says so on the *How to play* page.

### Sound
- **A signature for every ultimate**, on real instruments and heard across the field, so you know who called what without looking: a horn call and a bell for Baldric, a wing beat and a dragon's roar for Gorvana, three strikes on an anvil for Thrainn, a timpani roll and thunder for Joruun, a ratchet and a steam whistle for Tarvek, a harp for Sylri, a zither for Vyrel, rattling teeth for Korrigan, a gong played backwards for Maelis, log drums for Morrigan, a church organ for Seraphine. The music steps back for a moment, and the feed names champion and ultimate.
- **An ultimate that is knocked out of its wind-up falls silent** and says *Interrupted*, instead of ringing on as if it had come. The news names an ultimate when it really happens, so a second attempt is no longer announced twice.
- No voices, as before.

### Also
- Speech bubbles stay on the screen.
- A camera that swings past a fire no longer flies through a wall of light.

### For those who build it
- `art/kit/human.py` cuts heads and hands from the MakeHuman base mesh (data released as CC0) and shapes them per champion: gloves, claws, gauntlets, lids, whiskers.
- `src/view/rig.ts` keeps a weapon where the clip wants it and brings the hand to it; `src/ui/scaling.ts` explains every number.
- `npm run sim` knows plans: `planA=horde` never buys an item, `planA=horde:4` not before 4:00, `planA=forge:6` puts items first until 6:00.

## [1.3.0] - 2026-12-28

**Umph**: every blow has weight now, for the ear and for the eye. And a pause button, and a tutorial.

### Blows
- **New sounds for every basic attack, critical hit and kill.** The old ones were short, had no bass on light champions and no edge on any, and were quieter than the battle around them. Each blow is now built from three layers that start in the same instant: a crack, a body (steel, wood, stone, meat, glass) and a falling low note. They mix our own synthesis with public-domain recordings of real things hitting each other. Every champion has five takes of his own, so none repeats twice in a row.
- **Your own blows come first.** They have their own path through the mix, and everything else steps back for a moment when one lands. Measured in the finished mix of eight champions' battles, a blow now rises 5 to 9 dB above what was there just before; it used to be 0 to 4.
- **Blows stick.** When you hit something, your champion holds the blow for a few hundredths of a second and the monster flashes, shivers and is thrown back. Heavier weapons, critical hits and kills hold longer. The rules never wait, so you can walk on at once.
- **You see where it lands.** Swords, axes and blades draw an arc, hammers and fists crack the ground, arrows go through, magic bursts, and sparks fly the way the blow went. The dead are knocked off their feet in the same direction.
- **Faster hands.** The wind-up of a basic attack is about a quarter shorter. The attack rate is the same, and so is the balance (550 test matches before and after).

### Abilities
- **The effect arrives with the damage.** On the biggest hits the game froze for a moment to give them weight, but it froze the explosion too, before it could be seen. Now the figures stand still while the effect goes off.
- **An ability sounds like what it hit.** Letting go has a push of its own, striking has a deep blow for each champion that grows with how much it did, and an ultimate that connects shakes the Vale. Quick kills climb the scale.
- **Shock waves** have a hard bright front and a torn wake instead of a soft white ring.
- Only your own abilities stop and shake your picture. Those of others no longer do, or only half as much.

### Pause
- **`P`, or the new button beside the map.** The field stays in sight, and you can read tooltips, the Forge and the Council meanwhile. Only in matches of your own: a mode for several players will not have it.

### Tutorial
- **A short first battle with a guide**, in the main menu, and offered once to new players. Fifteen things, each done once: walk, strike, learn and throw an ability, step off red ground, go home to heal, send monsters, wait for the drum, watch them march, forge a weapon, raise the Keep, burn a full road with your ultimate, and break the enemy keep. No walls of text, every step can be skipped, and nobody can lose it.

### Also
- `Tab` now looks at where your monsters are fighting, not only at the enemy champion.

## [1.2.0] - 2026-12-27

**Light on its feet**: the same battle for far less work, and a game that also runs on PCs without a graphics card.

### Every PC
- **A frame limit.** The game drew as many pictures as the monitor could show, up to 240 a second on a fast one, and every one of them costs processor and graphics card the same. Now it draws about 60, evenly spaced, and fewer in the menu, while paused and while you work in another window. Settings > *Frame rate* has 30, 60, 120 and no limit.
- **Less work in every picture.** On High, which looks as it did, a crowded battle now takes about 300,000 triangles instead of 1.3 million. Figures, walls and trees outside the picture are no longer drawn, nor are the storeys of a keep that nobody has built yet. Shadows are cut to what you can see, small figures use simpler models, and moving lights no longer cost every pixel.
- **No more little stops.** Once a second the game used to wait for the graphics card to check that the picture had not gone black. It still checks, but nobody waits. Trails, beams and poses no longer leave garbage behind for the browser to clear away in the middle of a fight.
- **A quiet interface.** Bars, numbers and buttons are only redrawn when they change, and no animation runs for ever.
- **A faster start.** The graphics driver prepares all its programs side by side, the interface no longer waits for a quiet moment to finish its pictures, and no battle is drawn behind the loading screen.
- **Sound for half the work and half the memory.** It is mixed at the rate it was recorded at.

### Weak PCs
- **Low is a picture of its own** now, in full sharpness, with soft shadows under every figure and the light of spells, for about a tenth of the work.
- **Auto finds the right picture before you see it.** A few pictures are timed behind the loading screen, the result is remembered for your graphics card, and if a battle gets too much for the PC, the picture becomes simpler in the middle of it.
- **No graphics card at work?** Many browsers fall back to the processor when graphics acceleration is switched off or a driver is missing, and that kept even strong PCs busier than any big game. The game now notices, takes a light picture at 30 frames a second, and the menu tells you which switch to flip in your browser. Measured in Chrome and Edge on a Windows PC without a graphics card: about 30 pictures a second in a crowded battle instead of 2, for a good half of the processor instead of nearly all of it, and the main menu after 11 seconds instead of 130.
- If a browser offers no 3D at all, you get the same steps instead of one line of error text.

### Fixed
- In a Warbands Clash the news named the wrong champions. Now it says who really felled whom.
- An ability button no longer flashes as if cast when its cooldown merely gets shorter.
- In very wide windows, shadows reach the corners.

### For those who build it
- `npm run lint` with six rules of our own against the mistakes that cost this game speed, and `npm run check`, which runs before every release.
- `tools/speed.mjs` plays the same battle in two versions in a real browser and prints pictures per second and processor time. GitHub runs it on Windows for every branch that starts with `try-`.

## [1.1.0] - 2026-12-25

**See them coming**: a HUD less than half its old size, keys no browser wants, and a program of its own for Windows.

### The HUD
- **Much smaller, and out of the way.** In a full window it used to cover 40% of the picture and a quarter of the road ahead of your champion; now it is 16% and 7%. Everything keeps to the edges: a thin bar on top, and the map, your champion and the war chest along the bottom.
- **The war chest** holds everything you spend gold on in one place: purse, next purchase, Forge, Council, and all fourteen monsters in three rows of five, with the Keep that opens the lower rows. The tall panel on the right is gone.
- **Your own size.** `[` and `]` make the HUD smaller or larger at any time, from 60% to 150%, and Settings has a slider that shows the result while you drag it. Menus and shops have their own size.
- Announcements are smaller, news is three lines at most, and names, bars and remarks over the champions shrink with the HUD.
- In a side panel or a small window the whole upper part of the picture is free.

### The camera
- It stands a little further back and looks further up the road, so you see the horde earlier. The mouse wheel reaches further out, and the game remembers your zoom.

### The keys
- **No command needs Ctrl, Alt or the Windows key any more.** Learning abilities was Shift or Ctrl with `Q` `W` `E` `R`, one slip away from Ctrl+W, which closes a browser tab. Now it is `Z` `X` `C` `V`, one key for each ability.
- `H` opens the Council (was `V`), `K` raises the Keep, and in the WASD layout `B` recalls (was `C`).
- Hold a monster's key to keep sending.
- If a tab is closed in the middle of a battle after all, the browser asks first. In full screen, Ctrl+W and Esc belong to the game.

### The program
- **Hero Line Wars for Windows**: a program with its own window, full screen from the start (`F11` or Settings to change that), without a browser and without internet. On laptops with two graphics chips it asks for the strong one. The source is in `desktop/`.

### Fixed
- In the WASD layout, sending three monsters with Shift also set off the item on Shift.
- The settings ran off the bottom in low, wide windows.
- No two commanders in a battle share a name any more.

## [1.0.1] - 2026-12-25

**Sharp and in shape**: the picture stays sharp, and the game fits every window.

### Fixed
- **The picture no longer turns blurry for nothing.** Auto lowered the sharpness whenever the frame rate was low, even when a browser, a battery saver or a window in the background was only limiting it. It now asks the graphics card how long a frame really takes, and gives up sharpness only when that is what holds the game back.
- **Side panels and small windows have a layout of their own.** Between phone and full screen everything used to shrink until it was unreadable, the Forge most of all. Now the text keeps its size, the monster panel stays in view, and the Forge, the Council, the champion screen, the settings and the scoreboard rearrange themselves.
- **Laptop screens**: the roster no longer runs into the champion's story, item names in the Forge no longer run into each other, and the whole Council fits.
- **Phones held upright**: your allies no longer cover the count of monsters coming at you, and long item names are not cut off.
- A champion who fell in the Clash wore the word "Infinity" on his portrait. It now counts down to the end of the Clash.
- Hairlines across every parchment box on displays scaled to 125% or 150%.
- Opened in a hidden pane or tab without any size, the game kept restarting its picture and never recovered. Now it waits and is there when you look.

### Faster
- **Less work for the graphics card, same picture.** The scenery is painted from near to far, so a third fewer pixels are shaded only to be covered a moment later. On an Intel laptop that saves about 2 ms a frame.
- **Auto gives up what the eye misses least.** On a card that cannot keep up it first replaces the costly edge smoothing with a light one (28 ms a frame become 17 in a full window on the same laptop), then lowers the resolution in small steps, and brings out fine detail to make up for it.

### Changed
- When the Forge or the Council is open, the view slides over so your champion stands beside it instead of behind it.
- In a narrow window the camera stands further back and the road is centred beside the monster panel, so its whole width stays visible.
- On the champion screen the champion always stands in the clear part of the window.
- What a monster does is now explained beside the monster panel, not on top of its other tiles.

## [1.0.0] - 2026-12-25

**Into the Vale**: the game rebuilt in 3D, with a new economy, a new forge and champions made from scratch.

### New
- **3D top-down view.** A sculpted Vale with a dawn lane, a dusk lane and a lava gorge between them; dynamic light, shadows, weather and a night that falls late in the match.
- **All 11 champions remade** as animated 3D characters with their own silhouettes, walks, idles and written remarks. Every ability has its own wind-up, effect and sound.
- **All 14 monsters**, Korghul, wildlife, summons and 7 towers have their own models and animations.
- **The War Drum.** Every 20 seconds income is paid and both warbands march. You can see what the enemy will send before it arrives.
- **The Forge is a tree.** 12 basics, 9 forged pieces and 12 masterworks, with visible recipes, upgrade paths and one-click completion.
- **Champion traits.** Tanks and bruisers hit harder in a crowd and draw monsters from further away; melee swings catch everything in front.
- **The Gilded Grub**, a two-tone keep that shows its wounds, a scoreboard with a chronicle, first-match hints, and a mode to watch AI wars.
- **Adaptive music** and about 340 sound effects.

### Changed
- Matches are shorter: most end between 11 and 16 minutes. Twilight now falls at 14:00.
- Income grows in steady steps: monsters have a stock that refills, cheap ones pay back fastest, expensive ones break walls.
- Big enemy blows are drawn on the ground before they land. Attacks connect when the weapon does.
- Keeps have old wards that blunt rushes before 5:00.

### After the first playtest (same day)
- **Edge panning.** Push the mouse to any side or corner of the screen to look around; `Space` brings the camera back to your champion. Settings > Camera offers Follow, Free and Locked, `L` switches the lock, and a slider sets the speed. If your champion is out of the picture, his portrait on the border points the way.
- **Ability effects redrawn** for Maelis, Seraphine, Thrainn, Gorvana and Sylri: holes in the road with stars in them, stained-glass windows of light, a real falling anvil and rune stones, molten ground, a full moon. No more thin outlines.
- **Fixed: black picture during a Clash.** The arena's curtain of light could write invalid pixels, which some graphics cards spread over the whole screen. Fixed at the source and filtered a second time before the final picture.
- **The picture heals itself.** If the browser drops the graphics context, or the screen turns black for any reason, the match pauses, everything is rebuilt and play continues from the same second. Settings has a report to copy.
- **No more stutter at the first Clash.** All shaders are compiled and all models uploaded before the battle starts.
- **Removed every synthetic voice**: spoken lines, shouts, grunts, chants and crowds. Ultimates announce themselves with a signature sound instead.
- **Maelis: Astral Echo** now really repeats an ultimate, later, smaller and at 40% strength.
- **Null Cage** and **Oathstrike** also hurt what stands near the target.
- **3 against 3 has its own balance.** Bigger hordes rewarded wide spells too much: casters now deal less damage to monsters there and front-liners more (shown on the champion screen).
- **Event Horizon** holds up to 14 monsters at full strength; the more it swallows, the weaker its grip.
- **Faster start on Windows**: the effect shaders were folded together so the graphics driver has far less to compile.
- Fixed: some of Vyrel's wind trails could stay alive for the whole match.
- Champions rebalanced against each other over several thousand AI matches.

## [0.10.0] — 2026-06-18

**Champions reforged** — every hero hand-painted from the ground up, plus a real kiting mechanic.

### Changed
- **All 11 champions redrawn from scratch.** The old generic "weapon + recolor" humanoid is gone. Each hero now has a bespoke, hand-painted sprite with a distinct silhouette, layered armor or robes, flowing cloth, glowing arcana, and signature features — built to look powerful and unmistakably medieval-fantasy:
  - **Ser Baldric** — crested great-helm with a plume, heraldic tabard-cloak, a gold-cross kite shield and a gleaming longsword. **Gorvana** — scaled half-dragon hide with swept horns, a sweeping wing, a spaded tail, molten skin-cracks and twin axes. **Thrainn** — rune-etched plate with a glowing forge-heart, horned helm and braided beard, hefting a rune-banded maul. **Joruun** — a storm-giant's huge bare frame, crackling tattoos, a crown of static and lightning-wreathed fists.
  - **Tarvek** — a siege-engineer in a work-apron and brass goggles with a tool-belt, a floating blueprint-rune and a builder's maul. **Sylri** — a deep-hooded moon-ranger drawing a glowing longbow, quiver of moon-arrows on her back. **Vyrel** — a galewalker trailing a wind-scarf with twin curved blades and wind-streaks. **Korrigan** — the rat-king in a ragged cowl with a crown of teeth, twin gutter-knives and a loyal rat at his heel.
  - **Maelis** — a hovering void-sage with a tilted void-halo, a star-flecked robe and an orb of un-space. **Morrigan** — a verdant witch with an antler crown, vines and blossoms creeping up her robe, a living staff in bloom. **Seraphine** — a radiant cantor with a halo, wings of light, a gold stole and a swinging censer.
- **The hero-select screen is now a true gallery** — the cards and detail panel render the actual in-game champion sprite (full-length), not a simplified bust.

### Added
- **Kiting.** Sent monsters now **break off the march to fight a champion in close proximity** (within ~120 units): they stand and trade blows if you're in reach, or give chase if you back off — so a hero can body-block a wave and kite it away from the gate. Ranged heroes can pull, peck and reposition; melee heroes can hold the line. Harpies still skirmish on the move. (Aggro radius tuned so the lanes still flow and big waves still leak.)

### Balance
- Sim with kiting enabled: **0 timeouts** across 50 (1v1) + 16 (3v3) + 16 (warlord) matches. 1v1 median ~20.2 min (90% in the 15–45 window), 3v3 median ~24.2 min (100%), warlord median ~20.6 min (81%). Better defensive play kept matches comfortably in window.

## [0.9.0] — 2026-06-18

**The Siege** — a neutral world-boss that hunts the strongest keep.

### Added
- **The Siege.** Every few minutes (first at ~4:00, then ~every 3:40) **Korghul, the Wall-Eater** — a colossal neutral beast — claws out of the ground at the top of a lane and marches on that team's gate. It's drawn to the **mightiest keep**: it always targets the team currently *ahead* on castle health, so being in front carries a price (an anti-snowball event in the spirit of Underdog's Favor and the Twilight).
  - **Kill it, or pay the wall.** The besieged team must burst the boss down before it reaches the gate. Slay it and the killer pockets a fat, clock-scaled **bounty** (≈220g +26/min, shared as assist XP) plus a short **Slayer's Vigor** sustain buff (lifesteal + regen — deliberately *not* raw power, so winning the fight doesn't snowball the leader). Let it through and it **breaches the wall** for ~15% of max castle HP, then rampages off — heavy, but bounded; never an instant loss.
  - **A real fight.** The beast scales its health to the clock, the appearance count, and the number of defenders (so a 3v3 wall is a genuine co-op burn). It hits like a tier-3, throws a periodic **earth-shattering slam** (AoE damage + stun), and at half health looses a **world-shaking roar** that routs nearby heroes into flight. Every hero ability, tower, and summon damages it normally — focus fire wins.
  - **Presentation.** A molten warn-eruption with radiating cracks and a countdown at the spawn point, a **"⚠ KEEP UNDER SIEGE ⚠"** marker over the threatened castle, a hulking horned sprite with burning eyes, molten chest-cracks and clawed fists, a heavy health bar slung above it, a smoldering rune-ring at its feet, and full banners/flash/shake/stingers for the warning, the spawn, the slaying, and the breach.

### Balance
- Sim with sieges enabled: **0 timeouts** across 30 (1v1) + 16 (3v3) + 16 (warlord) matches. 1v1 median ~19.4 min (67% in the 15–45 window), 3v3 median ~23.2 min (100% in window), warlord median ~19.6 min (94%) — unchanged from the v0.8 baseline. Instrumented runs confirm ~4 sieges per game with defenders typically slaying 3 of 4; the bounded breach keeps a missed boss from ending the match on its own.

## [0.8.0] — 2026-06-14

**The Clash** — a recurring team-vs-team arena event that interrupts the lane war.

### Added
- **The Clash.** Every ~200s the war horns sound: a 6-second warning, then both teams are swept into a blood-moon arena at the center of the map for a 32-second hero-only duel. The lanes freeze (no marching, no income, no tower fire) while every hero — *including the fallen, who are revived for the fight* — teleports in at full health with a brief spawn shield, then it's a straight brawl.
  - **Scoring & rewards.** Knock an enemy hero out and they stay down for the rest of the Clash; first team to wipe the other (or lead on KOs when time runs out) wins. Winners take **+90 gold** each, every KO pays **+45 gold**, and the victors carry a **+15% damage "Clash Victor" buff** back to their lanes for 45s — a real swing in the macro game.
  - **Full ability combat in the arena.** Cones, novas, leaps, stuns, channeled zones (starfall, black holes, anvils), and projectiles all retarget onto enemy heroes inside the ring; auto-attacks chase the nearest foe. The AI fights the Clash with dedicated micro — kiting on ranged heroes, closing on melee, and spending its learned offensive abilities.
  - **Presentation.** Pulsing arena disc with rotating rune-rim, a giant warn countdown, a live **CLASH n — n** scoreboard with a depleting time bar, KO floaters, screen flash/shake, and horn/ult/defeat stingers.

### Balance
- Sim with Clashes enabled: **0 timeouts** across 30 matches; 1v1 median ~19.5 min (70% in the 15–45 window), 3v3 median ~25 min (100% in window). The lane freeze does not stall games — matches resolve cleanly and the gold swing rewards winning the brawl without ending the match on its own.

## [0.7.1] — 2026-06-14

Small fixes from playtest feedback.

### Fixed
- **Concede now asks for confirmation** ("Concede this battle?" with Confirm/Cancel) so you can't surrender by a stray click.
- **Top HUD no longer crowds the URL bar** — the board reserves a margin and centers within it, so income/castle status always sit clear of browser chrome.
- **Menu/README copy** no longer says "Two champions" (misleading for the 3v3 default) — now "Two keeps, two warbands."

## [0.7.0] — 2026-06-14

The "leveling & feel" patch — skill-point progression, faster pace, unit hotkeys, richer icons.

### Added
- **Skill-point leveling.** Each level grants a skill point; click an ability (or its green **+**) to learn or rank it up. Abilities you haven't learned can't be cast, and power scales with rank (basics rank 1–5, ultimate ranks at levels 6/11/16). Ability slots now show rank pips, a glowing LEARN/+ badge, and a "+N skill" badge on the portrait. The AI allocates its own points (opener first, ult on cooldown, then maxes its main).
- **Unit hotkeys.** Every barracks monster has a send key (number row `1`–`9` `0`, then `T Y U I` for tier 3); Shift sends ×5. Keys work whether or not the panel is open, and each unit card shows its key.

### Changed
- **Faster pace.** Default game speed is now 1.5× (options 1/1.5/2/3), the march is brisker, and heroes move a touch faster — the game no longer feels sluggish at base speed.
- **Ability icons** repainted as framed, glowing spell-tiles (theme-lit, bold motifs, ornate gold frames for ultimates) instead of thin line glyphs.
- **Early game rebalanced.** Heroes no longer trivialize early waves: with the skill system they start with a single learned ability, and tier-1 monsters are chunkier (+~30% base HP). Castles toughened (3000→3500) to keep matches from snowballing too fast.

### Balance
- 40-match sim: median ~20 min, 88% in the 15–45 window (a few early blowouts remain — weak early heroes can get snowballed). Tarvek ~55%. Hero spread is noisy on small samples and wants human playtesting.

## [0.6.0] — 2026-06-14

The "destructible towers" patch — from playtest feedback that a Tarvek with all his towers placed felt like a hero with no abilities left.

### Changed
- **Towers are now destroyed by enemy units.** Monsters marching past a tower smash it (the tower shows a health bar and collapses with a rubble burst when it falls). Since towers are permanent-until-killed, a defended lane is under constant attrition — Tarvek must keep rebuilding, so he always has something to do, and a strong enough push tears the wall down and breaks through.
- **Sent monsters buffed** — they were dying too easily and sends felt weak. All sent units now have +20% health and +6% damage (wildlife unaffected), so waves are more substantial and a leak hurts.

### Balance
- Destructibility is the clean fix for the "unbreakable wall" the tower rework had: a fully-set Tarvek used to auto-win (100% sim). Tuned across the extremes (over-nerfed to 27%, now landed at **~64%** on small samples) — a strong defensive specialist whose fortress can be overwhelmed. ~40+ towers are built-and-destroyed across a typical match. 1v1 sims ~98% in the 15–45 min window (median ~20 min).

## [0.5.0] — 2026-06-13

The "tower architect" patch: Tarvek reworked into a true tower-builder, plus an ability-visual fix.

### Changed
- **Tarvek the Wallwright fully reworked.** His abilities now build **one tower at a time, anywhere in your lane, on short cooldowns**, and the towers **stand permanently**. Pick a damage spire (Ballista/Splinter), an AoE anti-air coil (Tempest/Flame), and a slow pylon (Frost/Tar); the ultimate raises a single mega **Citadel of Ages**. Towers are **non-blocking** — units march on and slip around them (no more impassable maze).
- **Towers scale with the owner, not the hero.** A tower's damage grows with Tarvek's spell-power and attack-damage items + War-Council training (and range with his level) — invest in your gear, your towers get stronger. Read live at fire time.
- Towers cost **gold** to build (45–250g) on top of mana — a fortress competes with your war chest, the classic tower-defense tradeoff.
- **Anti-air matters:** ground towers (Ballista/Flame) can't hit flyers; only the Tempest Coil and Citadel shoot air (+60% vs flyers). The AI now counters a tower wall — sending flyers when it lacks anti-air, massing volume when it doesn't.

### Fixed
- **Joruun's Static Field** now renders as an actual roiling **storm cloud with lightning strikes**, not generic gravity rings.
- **Ability-ID collision bug:** Tarvek's Tempest tower shared the id `tempest` with Vyrel's ultimate, so that slot silently cast Vyrel's spell and built nothing. Renamed; audited all 11 heroes for duplicate ability ids (none remain).
- Towers pay **half bounty** on kills — a strong defense no longer doubles as free income.

### Balance
- Reworked Tarvek opened at a 100% sim winrate (permanent free scaling defense = unbreakable wall + economy snowball). Fixed structurally: non-blocking towers, an 8-tower cap (Citadel limited to one), gold cost, halved tower bounty, anti-air counters, and trimmed damage/scaling. Now ~67% on small samples — strong but beatable (fly over a no-anti-air set, or overwhelm with volume). 1v1 sims timeout-free, all in the 15–45 min window (median ~22 min).
- Deferred: the periodic team-vs-team "Clash"/boss event is still planned for a later patch.

## [0.4.0] — 2026-06-13

The "maze patch": a tower-building champion with real pathfinding, lull-fillers, a viewport fix, and a forge-set team reward.

### Added
- **Tarvek the Wallwright** (11th champion, INT engineer) — a tower-building, maze-making hero. His abilities place structures in his own lane: *Arrow Spire* / *Flame Battery* (damage turrets), *Bulwark Pylons* / *Tar Pylon* (blockers that maze the path), *Overclock* / *Bracewall* (empower & refresh your towers), and ultimate *Grand Bastion* (a fortress-spire). Towers expire, so the maze is actively maintained.
- **Flow-field pathfinding** (`flowfield.ts`): when towers stand in a lane, invading units BFS a route around them toward the gate — real mazing, lengthening the path and holding the wave in turret fire. Rebuilt only when a lane's towers change; units in a walled-off pocket fall back to a straight line so nothing ever gets permanently stuck (verified: 0 units stuck across the test, sims timeout-free).
- **Lull-fillers** — neutral **wildlife** (Gloomrats, Vale Wisps, Tusk Boars) wanders each lane to farm for gold during downtime, and **bounty relics** drop mid-lane every ~38s granting gold, haste, or spell-power when your hero walks over them.
- **Forgemaster's Favor** — a scaling team reward: every distinct recipe your warband forges grants the whole team +2% income; complete all 10 and every commander gains +6 to all stats and the castle is fortified by 1200. Progress shows in the Forge panel.
- **Hero signature auras** — each champion now emits a constant themed mote drift (Gorvana's embers, Joruun's arcs, Morrigan's leaves, Maelis's rising void-motes, …) and renders ~10% larger so heroes read above the horde.

### Fixed
- **Viewport / URL bar** — the fit now uses `visualViewport` and anchors to the top, so the top HUD is never hidden behind a browser's URL bar (the reported clipping).

### Balance
- 1v1 sims (30) timeout-free, 100% in the 15–45 min window (median ~21 min) — wildlife/relic farming nudges games a touch faster. Tarvek read strong (78%) on first pass; trimmed tower damage (~15%) and durations. Hero spread remains noisy on small samples; a broader tuning pass still pending human play.

## [0.3.0] — 2026-06-13

The "warbands patch": 3v3, economy fix, sell/undo, readable spells, and a layout cleanup.

### Added
- **3v3 mode** ("Warbands"): you + 2 AI allies vs 3 enemy commanders, chosen from a Battle picker on the menu. Full per-player economy refactor — every commander (human or AI) owns their own gold, income, keep tier, barracks gate and item build; castles are shared by the team and scale with team size (+55% hp, +40% archers per ally). Kill bounty/XP attributes to the killer with assist-XP to lane-mates. AI allies hold formation spread across the lane (`engine.ts`, `ai.ts`, `ui.ts`, `sim.ts`).
- **Enemy & ally intel**: each commander shows a portrait, level and live item build in the top bar, with a tooltip listing their full inventory — so you can finally scout what the enemy is building.
- **Sell & undo items**: right-click an inventory item to sell it (60% refund); a freshly-bought basic refunds in full within a 12s undo window.
- **Forge when full**: with a full 6-slot inventory you can still buy the component that *completes* a recipe — it consumes the held pieces and drops the finished item in place.
- **Readable spell FX**: dedicated transient-geometry system — cone slashes now draw a sweeping wedge, novas a spiked shockwave ring, smites/blinks a jagged caster-to-target bolt, buffs a rising column of light, slams a ground ring with debris.
- **Hero models 2.0**: bulkier, archetype-specific builds — storm-giant Joruun (wide tattooed torso, greaves), robed mages with layered hems and sleeves, plate warriors with tassets, pauldrons, chest emblems and gauntlets; Gorvana animates a tail, Sylri carries a glowing quiver, Maelis hovers legless on a void-wisp; faces gained brows/noses.

### Changed
- **Economy curve inverted** — the core fix. Higher-tier monsters now return *more* income per gold (goblin 12 → avatar 15.4 income per 100g), so teching up is the economic play and goblin-spam is no longer strictly optimal. The counterweight is upfront cost and bounty risk (a leaked golem pays the defender 180g).
- **Shop panel relocated** off the right lane to float over the central chasm (dead space) — both lanes now stay fully visible while shopping.

### Fixed
- Wyvern/avatar specials and Imp/Avatar AoE now correctly target the *nearest* defending hero in a multi-hero lane (previously assumed one hero per team).

### Balance / known issues
- 1v1: 24/24 and 40/40 sims in the 15–45 min window (median ~24 min). A team-1 side skew in 1v1 traced to hero-draw variance over the fixed seed set, not a mechanical bias (it vanishes in 3v3, 44–56% across sides).
- 3v3: 16/16 in window (median ~28 min); hero winrates 22–86% on small samples (n=7–11). Korrigan trends low, Vyrel/Baldric high — a tuning pass is warranted after human playtesting.

## [0.2.0] — 2026-06-12

The "late-90s patch": art direction, controls, and content overhaul.

### Changed
- **Click-to-move**: click anywhere on the battlefield (either button) to order your hero there, with a WC3-style click marker; abilities aim at the cursor. WASD kept as an alternative (`src/main.ts`, `src/engine.ts`).
- **Complete art rewrite** (`src/render.ts`): outlined 3-tone-shaded sprites with walk cycles for all 14 monsters and 10 heroes (hero-specific headgear: plumed helms, horns, halos, rat-ears); painterly terrain — mottled dawn/dusk biomes, dirt roads with cobbles and worn ruts, a glowing magma chasm, plank bridge, scattered props (rocks, shrooms, bones, dead trees), runestone gate sentinels, drifting mist; castles rebuilt with brick courses, portcullis gates, conical-roofed towers, emblem banners and damage states; additive-glow magic, jagged lightning, light-pillar impacts; subtle UI bevels.

### Added
- **4 new champions** (10 total, 70 unique abilities): Thrainn Oathhammer (STR runesmith — sky-anvil callDown ult), Joruun Skybreaker (STR storm giant — smart-targeting bolt storm), Korrigan Vex (AGI plague assassin — rat-tide ult, contagion mechanics), Seraphine Dawnvoice (INT light cantor — blind, sanctified ground, sweeping light pillars).
- New combat mechanics: blind (attacks miss), disarm, execute damage, dot-spreading plague, knockback projectiles, delayed sky-strikes, smart/sweeping barrages, self-healing consecrated ground.
- **8 new items** (12 basics + 10 forged): Knight's Longblade, Tome of the Magus, Dwarven Warplate, Wyrmscale Charm; forged — Bloodthorn Blade (lifesteal), Dragonmaw Cleaver (melee cleave), Archmage's Folio (mana per kill), Wyrmguard Plate (chills attackers).
- AI plays all new content (build orders, callDown/mobileZone cast heuristics).

### Fixed
- AI economy stall: item purchases and keep savings starved the send budget; sends now take their cut first (`src/ai.ts`).
- Screen scaling now recomputes every frame with explicit translate+scale (was fragile flex+transform centering).
- HUD top-center refs (gold/income/clock) were never wired, crashing per-frame updates.

### Balance
- 30-match mirror sim: 100% in the 15–45 min window, median ~27 min, no timeouts. Hero winrates within 33–75% on small samples (n=2–9); Baldric buffed, Vyrel trimmed. Expect a tuning pass after human playtesting of the 4 new kits.

## [0.1.0] — 2026-06-12

First playable release.

### Added
- Core Hero Line Wars loop: send monsters to raise permanent income, defend your own lane, raze the enemy castle (`src/engine.ts`).
- 6 champions × 7 unique abilities each (42 total, no crossover), with 3 choose-one category slots (Assault/Control/Arcana) + fixed signature ultimates with bespoke visuals (`src/data/heroes.ts`, `src/render.ts`).
- 14 sendable monsters across 3 keep tiers + 1 legendary, with real synergies (healer/banner/necromancer/chill auras, pack bonuses, death explosions, anti-castle siege, flyers) (`src/data/units.ts`).
- Item Forge: 8 basics + 6 secret auto-forged recipes hinted by an in-game riddle book; component "humming" hint; one forged-from-forged legendary (`src/data/items.ts`).
- War Council: repeatable stat training (capped at 12/track), scaling-cost castle repair, Keep I→II→III upgrades (tier unlocks, castle HP/archers, faster send gate).
- Economy: 30s income ticks, kill bounties (40% of cost), passive drip, hero kill rewards.
- Comeback mechanics: Underdog's Favor (+25% income/+12% damage when 25% behind), Last Stand castle volleys below 25% HP, repairs.
- Forced endgame: "The Twilight" at minute 35 — escalating castle brittleness + faster spawn gates each minute; income compounding capped at 8 stacks.
- AI opponent with 3 difficulties (Squire/Knight/Warlord) — same input interface and prices as the player (Squire pays a 15% markup as its handicap); counter-picking send strategies, kiting/retreat micro, ult timing.
- Spectate mode (AI vs AI) with up to 8× speed; pick/random hero modes.
- Procedural everything: canvas vector sprites for all units/heroes/map, particle system, six unique ultimate effects, WebAudio-synthesized SFX. Zero runtime deps, zero asset files.
- Headless balance sim (`npm run sim`): AI-vs-AI matches with duration/winrate reporting.

### Balance (from sim tuning)
- v1 problem: games stalemated past 50 min with runaway incomes (millions). Fixes: stat-training cap, scaling repair costs, Twilight castle-damage/gate escalation, queue cap (40), 1.8× baseline unit damage vs castles, XP at 0.8× bounty.
- Result: 24/24 knight-mirror sims inside the 15–45 min window (median ~36 min), zero timeouts. Hero winrates 40–70% on small samples (n≈10 each) — watch list: Vyrel high, Gorvana low.

### Known limitations
- Single map; no online multiplayer (AI opponent only).
- Hero winrate spreads are sim-derived with small samples; expect a balance pass after human playtesting.
