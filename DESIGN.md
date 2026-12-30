# Hero Line Wars - Sundered Vale, v1.0 "Into the Vale" (3D rebuild)

Same world, same champions, same two keeps. New: 3D top-down presentation, a heartbeat economy, a visible item tree with branching masterworks,
real hit timing, telegraphed enemy attacks, hordes that march and jostle as bodies instead of overlapping dots.

## Pillars
1. **One heartbeat.** Every 20 s the War Drum sounds: income pays, then both warbands march. Between drums you spend. A player always knows what happens next.
2. **Every coin is a question.** Cheap monsters grow income, dear monsters break keeps, items keep you alive, training scales the long game.
3. **You see it coming, so it was your fault.** Big enemy hits are telegraphed and dodgeable. The next enemy warband is visible before it marches.
4. **Hordes, not trickles.** Waves arrive as formations. Area spells feel enormous.
5. **Nobody is out of it.** Growth is closer to linear than exponential; the leader is hunted by Korghul; the loser gets a discount.

## Space (engine units are still "px"; the view divides by 26 to get metres)
Map 1600 x 1300. Lanes x 95-565 and 1035-1505. SPAWN_Y 130, CASTLE_Y 1130 (was 795), fountain y 1060. Chasm between the lanes holds the Clash arena: centre (800, 640), r 215.
`ang` = facing in radians, 0 = toward +y (the keep), positive toward +x.

## The War Drum (period 20 s, first at 12 s)
On each drum, in order: (1) income is paid, (2) each commander's queued sends march together from the enemy-side gate in rows (big ones front/centre, ranged and support behind), (3) the first time, a free **levy** marches too: skeletons and goblins, growing with time and with the owner's Keep tier. From then on it marches **off the beat**, halfway between two drums (`levyAt`, `callLevy`). Levies pay a small flat bounty and give no income.
Why off the beat: everything used to arrive at once, and in the first five minutes of a duel a champion stood on an empty road half of the time. With two smaller waves per drum it is about a third, for the same gold and the same experience.
The queue is public: `pl.sendQueue` is what will march next (UI shows the enemy's queue as a scouting report). Queue cap 24 bodies.

## Economy
Start gold 300, start income 50/drum, passive drip 1.6 g/s. Income ratio per drum: Tier 1 ~10% of cost, Tier 2 ~8.5%, Tier 3 ~7%, legendary ~5%: **low tiers are the economy, high tiers are the pressure.** Goblins come in packs.
**Muster stock** paces it: each monster type has a stock that refills over time (`pl.stock[id]`, `pl.stockAt[id]`), so nobody can dump everything into one unit and income grows in steady steps. Starting points (cap / seconds per refill): goblin 6/5, skeleton 6/6, wolf 5/8, imp 4/12, ogre 3/18, priest 2/20, banner 2/24, revenant 2/22, harpy 3/16, golem 2/30, necro 1/42, siege 2/40, wyvern 2/38, avatar 1/95.
Bounty 40% of cost to the defender. Keep II ~500 g (sensible at ~4:00), Keep III ~1400 g (~8:00); upgrades also enlarge the levy.
Targets: income ~40 at start, ~140 at 5:00, ~330 at 10:00, ~600 at 15:00 for a competent player. Matches: median about 15 min at 1x, 90% inside 7-16 min, no timeouts (see `npm run sim`).
Comeback: bounties, Underdog's Favor, Last Stand volleys, escalating-cost repairs (all existing), Korghul hunts the leader. **Twilight starts at 14:00** (long war: 28:00, and both keeps have twice the health) and escalates each minute. Old wards on both keeps blunt monster damage early (10% at 0:00, full from 5:00), so a rush cannot end a match before it began. All numbers live in `src/data/constants.ts`.

## Events: something every ~100 s
Clash at 3:20, then every 3:20 (25 s, lanes freeze, heroes take ~45% damage from heroes so fights breathe). Siege (Korghul) at 5:00, then every 3:20, so they alternate. Wildlife and relics fill lulls (existing). New: **the Gilded Grub** - at ~2:00 and roughly every 4 min a fat golden grub waddles across each lane for 10 s, spilling coins as it is hit and bursting for gold if killed.

## Combat feel (engine)
- Bodies: every unit/hero has `r`; soft separation so hordes spread and jostle. Knockback is a decaying velocity (`kx, ky`), not a teleport. Airborne has a duration the view turns into an arc.
- Attacks have a short wind-up (22 to 26% of the attack interval, 0.3 s at most, so a click is answered at once): `swingAt` (start) and `hitAt` (damage lands). Heroes may keep moving at 55% speed during the wind-up. Ranged shots leave at `hitAt`.
- Abilities have a cast point: `h.cast = {slot, ab, t0, hitAt, end, aim}`; the effect fires at `hitAt`. Leaps/dashes are motions over time (`h.motion`), damage on landing.
- Right-click an enemy: `input.attackTarget` = unit id (or -1). Attack-move: `input.attackMove`. Heroes auto-acquire when idle.
- **Telegraphs** (`g.telegraphs`): ogre overhead smash, wyvern acid, avatar slam, juggernaut ram, Korghul slam / charge / roar. Shape + time; damage only if you are still inside when it lands. Every one must be dodgeable by the slowest hero from its centre with ~0.35 s to spare, except roars (dodge by range).
- Kills by knockback/explosion set `launched` on the death event so the view can hurl the body.

## Boons: no two wars alike
At levels 4, 8 and 12 a champion chooses one of three (`data/boons.ts`, `BOON_LEVELS`). Two of the cards change abilities he carries, the third is a gift of the Vale. 154 belong to abilities (two each), 14 are gifts.
- **A boon changes what you do, not only how much of it.** One more axe, a second clap, a tide that heals, a cage that marks. Plain percentages are the exception, for abilities whose number is the whole point.
- **An ability's boon is data**: multiply (`m`), add (`a`), cooldown (`cd`). `changed(id, boons)` returns the ability as this champion knows it, and everything else (engine, computer player, tooltips, forge preview) asks `abilityOf` for it. Tricks that work for any ability are parameters: `again`, `killCd`, `killDur`, `guard`, `rush`, `leech`, `brand`, `chill`. The gifts live in the engine.
- **They wait.** The cards sit above the command bar, cover nothing you need, and stay until you choose. Number keys keep sending monsters unless you pressed `J` first: a menu that steals the keys in the middle of a fight kills people.
- **None of them is the right answer.** `sim whim=1 boons=1` takes them at random and prints how often each one won; tuned until every boon was within about six points of its champion's average, which is as fine as 35,000 duels can tell.
- The first battle (tutorial) has none.

## Skies
Gold, moon, storm, snow (`data/skies.ts`). A sky is two looks (left lane, right lane) that `Mood` mixes with the Clash and the Twilight as before, plus three numbers every surface knows: `uSnow`, `uWet`, `uNight`. Nothing is rebuilt when it changes. The sun stands in the same place under all four, because the light picture has its shadows painted into the road.
Rain and snow are one box of quads that travels with the camera, moved by the vertex shader; it costs nothing worth measuring even without a graphics card. Snow is trodden bare in the middle of the road, so monsters never walk white on white. Weather sounds are recordings: rain made of numbers sounds like a radio between two stations.

## The Clash
The arena is a stage, so the floor stays darker than whoever stands on it: runes glow at a fifth of their strength while people fight, one ring marks the edge, and the light is warm and plain instead of red.

## How a blow feels
One place decides how hard a blow landed (`feel.ts`): health taken, bodies struck, kills, a critical hit. Ear, eye and camera all read that number, so they never tell different stories, and an ability that hits nothing gets nothing.
- **Your blows first.** Your own have a path through the mixer around the compressor that glues the crowd together, sit 4 to 11 dB above everything else at the moment they land, and the rest of the battle steps back for a tenth to a third of a second. Other champions' ordinary blows play 9 dB lower, their numbers are small and grey, and nobody else's ability stops your picture.
- **Three jobs, three layers, one instant.** The crack (over 1.5 kHz) says where and when, the body (100 Hz to 1 kHz) says what hit what, the weight (45 to 75 Hz, falling) is what you feel; its harmonics carry it to laptop speakers. All start on the same sample. Five takes per champion, never the same one twice in a row. Blows are short because they come often.
- **The swing leaves a gap.** The air is loudest 30 ms before the blow, not on it.
- **What a blow achieves gets its own voice:** `kill.*` (quick kills climb the scale), `blow.<champion>` for an ability in what it struck, `boom` for an ultimate that connects or a whole horde struck at once. If everything is huge, nothing is: `boom` needs a power of 0.88.
- **Figures stop, effects do not.** A blow sticks for 35 to 125 ms: the striker holds his pose, the struck body shivers, then gives way (`Jolt` in `view/impact.ts`). Only the drawing waits, never the rules. The flash of the blow has to be at its brightest while everybody stands still, so effects run on a clock of their own.
- **One flash, one direction.** White silhouette for four to five pictures, a star in front of the body (not inside it), sparks the way the blow went, bodies knocked off their feet the same way, a nudge and a blink closer for the camera. Rings on the ground only where something heavy hits it. All of it follows the camera-shake setting.

## One player or several
`PAUSABLE` in `ui/host.ts` says for every kind of match whether one person may stop it. It has no default, so a new mode does not build until the question is answered. False takes away the pause button, `P`, the choice of pace and the standstill behind the menu.

**Playing over the net** will rest on one fact: the rules are exact. The same seed and the same orders give the same battle to the last bit, on every PC that runs our program. So only orders travel (`src/net/orders.ts`), a relay numbers them 30 times a second and waits for nobody, and every copy plays them at the same step. `seal(g)` is one number for a whole battle: copies compare it once a second. `tools/duel.ts` proves it over a pretended line; there, a key becomes a deed after 120 ms at 45 ms ping and after 190 ms at 80 ms with 2% of the packets lost. Browsers other than Chrome and Edge may round `sin`, `cos`, `exp` and `pow` differently: before those may join, the rules need their own versions of these four.

## The first battle
`lesson.ts` is a list of steps over a real match: what to say (eight words at most), what lights up, what comes down the road, and when it counts as done. What somebody already did by himself is not asked again. Nobody can lose it. Clash and Siege are only named at the end; the one-time hints (`ui/coach.ts`) pick up there in the first real match.

## Items: components -> forged -> masterwork (branching)
Nothing hidden any more (riddles stay as flavour text). Buying a finished item auto-buys missing parts; owned parts are discounted; combining costs a small forge fee. 6 slots.
T1 components: the 12 existing basics. T2 forged: the 9 existing two-part recipes. T3 masterworks, each grown from one T2 plus one component plus a fee, two or so branches where it makes sense:
Tempest's Fury (stormfang+longblade: chain every 3rd hit, 5 targets, micro-stun) · Skysplitter (stormfang+tome: every 4th hit calls a bolt scaling with spell power) · Crimson Reaver (bloodthorn+longblade: kills heal, +damage below half health) · Sanguine Bulwark (bloodthorn+girdle: overheal becomes shield) · Worldcleaver (dragonmaw+longblade: 60% cleave all round, leaves burning ground on big hits) · Crown of the Shattered King (aegissun+focus: spectral kingsguard, existing) · Bastion of Dusk (aegissun+plate: each block releases a holy nova) · Heart of Winter (wyrmguard+tome: slowing aura, frost nova when struck hard) · Phoenix Ascendant (phoenix+tome: rebirth explodes and recharges in 150 s) · Codex of Cinders (skyfire+tome: burns stack and spread on death) · The Infinite Folio (folio+charm: every 5th spell is free and echoes at 50%) · Stormstriders (windriders+focus: two dash charges, haste after a dash).
Forge-Mastery (team bonus per distinct T2/T3 crafted) stays, smaller.
Each item has `builds: string[]` (hero archetypes: bruiser, tank, marksman, duelist, mage, support, builder) so the shop can recommend a path per champion (`HeroDef.path: string[]` = 4-6 item ids in order).

**Tomes.** When all six slots hold masterworks the shelf opens and stays open. A tome adds `TOME_GAIN` points of one attribute for good (12 Strength, 6 Agility or 24 Intelligence, each worth 3 or 4% of what a champion with a full bag can do: agility multiplies with itself, and a mage's power comes mostly from the bag); it costs `TOME_COST` (400) plus `TOME_STEP` (40) for every tome already read, whatever its kind. Straight price growth on purpose: income grows faster than that late in a match, so there is always another tome, but never two for one. The computer first learns whatever the council teaches for less than the next tome costs, then reads, mostly its own attribute. Measured in thousands of long duels: who reads and who spends the same gold on the council and the horde win equally often, so a tome is a choice and not a duty. A long duel also rewards what grows without end, such as a builder's wall, so `LONG` trims or raises each champion's damage to monsters there, as `TRIO` does in 3 against 3.

## War Council
Might (primary attribute), Arms (damage), Guard (armour + health), Horde Plating (your sends +6% health), Horde Fury (your sends +6% damage); 8-10 ranks each with rising cost. Castle repair as today.

## Controls
MOBA (default): right-click move / attack, `Q W E R` abilities, `A` attack-move, `S` stop, `D` item active, `F` recall to keep (1.2 s channel, 45 s cooldown). Action: `WASD` move, mouse aims, left-click attack, `Q E F R` abilities, `Shift` item active, `B` recall.
`1-9 0` and `T Y U I` send (hold the key for more, Shift = x3 in the mouse layout), `Z X C V` learn ability 1 to 4, `K` raise the Keep, `G` forge, `H` council, `Tab` look at the enemy lane, `[ ]` HUD size, wheel zoom, `P` pause, `Esc` menu. No command uses Ctrl, Alt or the Windows key: those belong to the browser and the system (Ctrl+W closes a tab).
Camera (`view/gameview.ts` holds it, `input.ts` moves it): follows the champion until the mouse pushes an edge of the screen, then stays where it was sent until `Space`. Settings: Follow / Free / Locked, `L` toggles the lock, edge speed is a slider. The Clash and a respawn always bring it back.

## Difficulty
Squire / Knight / Warlord as today: same rules for the AI, no cheating except Squire's self-handicap. AI heroes dodge telegraphs with a skill-based chance.
