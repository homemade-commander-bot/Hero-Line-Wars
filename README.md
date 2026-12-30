# Hero Line Wars: The Sundered Vale

A 3D top-down strategy game for Windows and the browser, inspired by the classic *Hero Line Wars* custom map from Warcraft III.
Two keeps, two lanes, one rule: **every monster you send at their gate raises your income for good, and every monster they send is yours to slay.**

Built with TypeScript and Three.js. Every model, texture, animation, effect, icon and piece of music is made by code in this repository, with two exceptions, both in the public domain: heads and hands start from the base mesh of [MakeHuman](https://github.com/makehumancommunity/makehuman) (its data is CC0) before our recipes shape them, and blows, weather and the signatures of the ultimates use recordings of real things and instruments, layered with our own synthesis ([credits](audio/real/CREDITS.md)). Nothing imitates a human voice.

## Run it

```bash
npm install
npm run dev            # play at http://localhost:5173
npm run build          # dist/, ready for GitHub Pages (needs public/pack.bin, which is in the repo)
npm run build:single   # dist-single/index.html, the whole game in one file
npm run sim -- 40 knight   # AI against AI without graphics, prints a balance report
```

**As a program of its own.** `desktop/` wraps the same game in its own window: full screen, no browser, no internet, no shortcuts that close it by accident.

```bash
npm run build                      # the game itself
cd desktop && npm install          # once
npm start                          # try it from here
npm run pack                       # out/Hero Line Wars-win32-x64/Hero Line Wars.exe
npm run check                      # start the packed program and play it with real key strokes
```

Needs WebGL 2, which every current browser has. It is built to run on weak PCs too:

- **Auto** (the default) times a few pictures behind the loading screen, picks Low, Medium or High for your graphics card, remembers it, and lowers sharpness or level by itself if a battle gets too much.
- **Frame rate** in Settings: 30, 60 (the default), 120 or no limit. On a 144 or 240 Hz screen every second to fourth refresh gets a picture, in even steps.
- **Without a graphics card at work** (graphics acceleration switched off in the browser, a missing driver, a virtual machine) the game takes a light picture at 30 frames a second, and the main menu says which switch to flip.

If the browser ever drops the graphics context, or the picture turns black, the match pauses, the picture is rebuilt and play goes on. Settings > *Copy report* gives you the details.

## First time?

The **Tutorial** in the main menu is a short real battle with a guide: fifteen things, each done once, from walking to breaking the enemy keep. It never asks you to read a page, any step can be skipped, and you can leave whenever you like.

## How a match works

- **The War Drum** sounds every 20 seconds. In that beat you are paid and the monsters you called march. Between drums you spend, and halfway to the next one a free levy follows, so the road is rarely empty.
- **Send monsters.** Each one raises your income for the rest of the war. Cheap ones pay back fastest, expensive ones break keeps. You can see the enemy's next warband before it marches.
- **Hold your lane** with your champion. Kills pay gold and experience, and big blows are drawn on the ground before they land.
- **Forge items.** 12 basics grow into 9 forged pieces and 12 masterworks. The whole tree is visible: click any item to see what it is made of and what it can become.
- **Take boons.** At levels 4, 8 and 12 you choose one of three cards: two change your own abilities, the third is a gift of the Vale. There are 168 of them, and they last the whole match.
- **Read tomes.** Six masterworks open the shelf: a Tome of Strength, Agility or Intelligence adds 6 points for good, and there is no last one.
- **Council and Keep.** Train yourself or your warbands, and raise the Keep to II and III to unlock bigger monsters.
- **Raze the enemy keep.** Typical matches last 11 to 16 minutes. In a **long war** (a switch in the main menu) both keeps are twice as strong and the Twilight waits until 28:00.

**On the clock**

| When | What |
| --- | --- |
| 2:00, then every 4:00 | **Gilded Grub**: ten seconds of greed in your own lane |
| 3:20, then every 3:20 | **The Clash**: lanes freeze, all champions fight in the arena, the winner hits harder for 45 s |
| 5:00, then every 3:20 | **The Siege**: Korghul marches on whichever keep is ahead |
| 14:00 (long war: 28:00) | **Twilight**: every minute the hordes grow and the walls weaken, until somebody falls |

**Under four skies.** A golden evening, a moonlit night, a thunderstorm or the first snow: another one every battle, or the one you pick in the main menu. They change what you see and hear, never a number of the rules.

**Falling behind is survivable.** Failed pushes pay the defender, the losing side gets Underdog's Favour (+25% income, +12% damage), and a keep below a quarter health fires volleys down its lane. A keep's old wards blunt early rushes and fade by 5:00.

## Champions

Eleven champions. Each picks one of two abilities for Assault, Control and Arcana, plus a signature ultimate: 77 abilities in all.

| Champion | Role | Ultimate |
| --- | --- | --- |
| Ser Baldric the Unbroken | Strength, front line | *Sunforged Colossus*: a giant of living gold |
| Gorvana Emberhide | Strength, front line | *Avatar of the Burning Wyrm*: dragonfire rolls down the lane |
| Thrainn Oathhammer | Strength, front line | *The Anvil of Ages*: it falls out of the sky |
| Joruun Skybreaker | Strength, front line | *Wrath of the Open Sky*: lightning hunts the costliest monsters |
| Sylri Nightwhisper | Agility, bow | *Rain of Falling Stars* |
| Vyrel the Galewalker | Agility, blades | *Eye of the Tempest*: a tornado you steer |
| Korrigan Vex | Agility, knives | *King of a Thousand Teeth*: a tide of rats |
| Maelis the Hollow Sage | Intelligence, caster | *Event Horizon*: a black sun swallows the lane |
| Morrigan Thornheart | Intelligence, caster | *Garden of Teeth*: the lane grows jaws |
| Seraphine Dawnvoice | Intelligence, support | *Judgement Choir*: pillars of dawn |
| Tarvek the Wallwright | Intelligence, engineer | *Citadel of Ages*: the tower that ends arguments |

Tanks and bruisers hit harder the more monsters surround them, and draw monsters from further away; in 3 against 3 they also make allies near them hit 10% harder. Melee swings also catch whatever stands in front.

**What makes an ability strong.** Its rank, the champion's level, and the champion's own attribute: every point of Strength, Agility or Intelligence is half a point of spell power (+0.5% ability damage). For champions who fight with a weapon, every four points of attack damage from items and training are one more. Heals and shields grow at two fifths of that. Hover over any ability to see what its number is made of, and over any item in the Forge to see what it would change.

**What makes two Gorvanas different.** Boons. Every ability has two of its own: Twin Fang throws a third axe or sets what it bites alight, Hammerwave fans out in three or slows the whole road. The gifts of the Vale suit anybody: a blow that calls lightning every 5 seconds, a second wind below 40% health, more gold for every kill. Hover over a card to see the ability's numbers before and after. The cards wait as long as you like, and the computer's champions choose as well.

## Controls

| | Mouse layout | WASD layout |
| --- | --- | --- |
| Move | right-click | `W` `A` `S` `D` |
| Attack | right-click a target, `A` attack-move, `S` stop | left-click |
| Abilities, ultimate | `Q` `W` `E`, `R` (aimed at the cursor) | `Q` `E` `F`, `R` |
| Learn ability 1 to 4 | `Z` `X` `C` `V` | `Z` `X` `C` `V` |
| Item, recall | `D`, `F` | `Shift`, `B` |

Both layouts: `1` to `0`, `T` `Y` `U` `I` send monsters (hold the key to send more; in the mouse layout `Shift` sends three), `G` Forge, `H` Council, `K` raise the Keep, `J` and then `1` to `3` choose a boon, `N` scoreboard, `Tab` look at the enemy lane, `[` and `]` HUD size, `P` pause, `Esc` menu, `F11` full screen. Nothing needs `Ctrl`, `Alt` or the Windows key, so no command can collide with a browser.

**Pause.** `P`, or the button beside the map, stops the battle. The field stays in sight, and tooltips, Forge and Council can be read meanwhile. That is for matches of your own only: every kind of match has to say in `PAUSABLE` (`src/ui/host.ts`) whether one person may stop it, and a mode for several players will say no.

**HUD size.** `[` makes everything around the battlefield smaller, `]` larger, from 60% to 150%; Settings has a slider that shows the result while you drag it. Menus and shops have a size of their own.

**Camera.** It follows your champion. Push the mouse to any edge or corner of the screen (or drag with the middle button, or click the map) and it goes where you send it and stays there; `Space` brings it back. `L`, the button beside the map, or Settings > Camera changes that: *Free* never follows by itself, *Locked* never leaves the champion. Edge speed is a slider. The mouse wheel zooms, and the game remembers how far.

## Where things live

| Path | |
| --- | --- |
| `src/engine.ts`, `src/ai.ts` | the rules and the warlord, pure TypeScript at 30 steps a second, no browser needed |
| `src/feel.ts`, `src/view/impact.ts`, `src/audio/map.ts` | how hard a blow landed, and what eye and ear make of it |
| `src/lesson.ts`, `src/ui/guide.ts` | the tutorial: what happens when, and the line that says what to do |
| `src/data/` | every number: champions, monsters, items, boons, constants, written lines |
| `src/view/`, `src/view/world/` | Three.js renderer, skinned hordes, the Vale; its four skies are in `mood.ts` (light) and `air.ts` (weather) |
| `src/net/` | every order a player can give, as a message: the ground that duels over the net will stand on |
| `src/anim/`, `src/vfx/` | animation clips and ability effects, one file per champion |
| `src/ui/`, `src/audio/` | interface (the battle HUD's styles are in `hudcss.ts`), mixer and adaptive score |
| `src/shell.ts`, `desktop/` | the window around the game: a browser tab, or the Windows program |
| `art/` | sculpting: Python recipes, a small C kernel, icons (`npm run art`) |
| `audio/` | sound recipes (`python3 audio/render.py`); `audio/real/` holds the recordings that `sfx_hits.py` cuts, tunes and layers |
| `tools/` | packing, screenshots, stress tests |
| `old-src/` | the 2D version, for reference |

After changing models, icons or sounds, run `npm run pack` to refresh `public/pack.bin`.

## Balance

`npm run sim` plays full matches through the same rules the browser uses:

```bash
npm run sim -- 24 knight                 # 24 mirror matches
npm run sim -- 10 warlord squire         # one side stronger
npm run sim -- 0 rounds=4                # every champion against every other, both sides, four times
npm run sim -- 40 knight C.XP_GROW=50    # try a number without editing anything
npm run sim -- 160 knight planA=horde    # side A never buys an item (also horde:4 = not before 4:00, forge:6 = items first until 6:00)
npm run sim -- 0 rounds=4 whim=1 boons=1 # boons taken at random, and how often each of them won
npm run sim -- 40 knight long=1 max=70   # long wars
```

Thousands of matches at once: write them into `tools/sim-jobs.json` and push a branch called `sim-<anything>`. GitHub plays every entry four times on a machine of its own (`.github/workflows/sim.yml`) and prints one `RESULT` line per run.

In 3 against 3, `C.TEAM_HP` makes everything that marches tougher, because three champions on one road undo far more than three times as much, and `C.TRIO` trims or raises each champion's damage to monsters there, because bigger hordes reward wide spells.

## Checks

`npm run check` takes half a minute and needs no browser: lint, types, and the frame limiter and Auto picture on imaginary computers. GitHub runs it before every release.

`npm run duel` lets separate copies of the game play whole matches, joined by nothing but the players' orders over a slow line that loses packets, and compares them to the last bit. `npm run wrists` measures every arm in every move and names those a living arm could not do.

**Lint** (`npm run lint`) has no opinion on style. It catches what costs this game speed, or code: six rules of our own in `tools/lint/`, listed with their exceptions in `eslint.config.js`.

| Rule | It stops |
| --- | --- |
| `no-swallowed-code` | a `//` comment in the middle of a line that quietly switches off the code behind it |
| `no-graphics-wait` | asking the graphics card for something back, which makes the whole page stand still until it has caught up |
| `no-frame-garbage` | new objects, lists, functions or texts in code that runs hundreds of times for every picture; the browser has to clear them away in the middle of a battle |
| `no-extra-lights` | three.js point lights, which every pixel pays for (moving lights belong into `src/view/lamps.ts`), and a second light with shadows |
| `no-layout-read` | asking the page for sizes in code that runs for every picture |
| `cheap-css` | animations without an end, blur over the 3D picture, and animating anything but transform and opacity |

An exception needs a reason: `/* rare: why */` in front of the spot, or an entry in the tables of `eslint.config.js`.

These run on Linux or WSL from the project folder. They need Python with Playwright and a Chrome started with `bash tools/warm.sh`, plus `npx vite preview --port 4180` after a build. Pictures land in `shots/`. The tests pretend there is a graphics card; with `SOFT=1` in front they play as on a PC without one.

| | |
| --- | --- |
| `python3 tools/smoke.py` | does every kind of effect, model and light really reach the picture, no invalid pixels, and does it come back after the graphics context is lost |
| `python3 tools/stress.py --hero maelis --minutes 9 --team 3` | a whole match through the real frame loop with a clumsy player: exceptions, bad numbers, leaks |
| `python3 tools/camtest.py` | the camera with a real mouse: edges, corners, Space, lock, map, the Clash |
| `python3 tools/hands.py` | every control in both layouts with a real mouse and keyboard, and that Ctrl, Alt and Windows key pairs do nothing |
| `python3 tools/first.py` | the tutorial with somebody who follows it and with everybody else; pausing by key, button and menu, and that a match for several players cannot be stopped |
| `python3 tools/sizes.py` | every screen at 27 window sizes, measured: no text on text, nothing cut off or half hidden. `--hud .6,1.5` for the smallest and largest HUD |
| `python3 tools/switch.py` | changing the picture in the middle of a battle, by hand and by Auto on a PC that cannot keep up |
| `node tools/pacetest.mjs` | the frame limiter on screens from 50 to 360 Hz, and the Auto picture on 24 imaginary computers: perfect when only the frame rate is limited, simpler step by step when the card is slow |
| `python3 tools/filetest.py` | the single-file build opened straight from disk |
