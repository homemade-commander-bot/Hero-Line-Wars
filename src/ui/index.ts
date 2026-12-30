// The interface, assembled: one root element, one state machine, one set of keys.
import type { GameEvent, GameState } from '../types';
import { HEROES, HERO_BY_ID } from '../data/heroes';
import { LESSON_HERO } from '../lesson';
import { ITEMS } from '../data/items';
import { HOTKEY_UNIT, UNITS } from '../data/units';
import { Coach } from './coach';
import { Guide } from './guide';
import { Council } from './council';
import { PARTS } from './css';
import type { Ctx } from './ctx';
import { Tips, el, ic, pic, q, store, type Html } from './dom';
import { Forge } from './forge';
import type { Host, Ui } from './host';
import { Hud } from './hud';
import { Chronicle } from './log';
import { carve } from './pieces';
import { player } from './rules';
import { End, Loading, Menu, Select, board, howHtml, settingsHtml, wireSettings } from './screens';
import { wakeHtml, wireWake } from './wake';

/** the keys that learn ability 1 to 4: the row below them, one key each */
const LEARN = ['Z', 'X', 'C', 'V'];
export function createUi(mount: HTMLElement, host: Host): Ui {
  if (!document.getElementById('hlw-css')) { const s = document.createElement('style'); s.id = 'hlw-css'; s.textContent = Object.values(PARTS).join('\n'); document.head.append(s); }
  const root = el('hlw'); mount.append(root); const tips = new Tips(root), doc = document.documentElement; let curt: Html | null = null, mode: 'load' | 'menu' | 'select' | 'match' | 'end' = 'load', panel: string | null = null, veil: HTMLElement | null = null, log = new Chronicle(), pt = 0, scale = 1;

  // ------------------------------------------------------------------ size: everything hangs on the root font size
  // three layouts: the full one wherever it fits, a middle one for side panels and small windows, and one for phones
  // an open Forge hides part of the battlefield: how far the middle of what is left lies from the middle of the window (share of its width)
  let aside = 0; const cover = () => { const d = root.classList.contains('docked') ? root.querySelector<HTMLElement>('.dock:not(.off)') : null, a = d ? (d.offsetLeft + d.offsetWidth) / (innerWidth || 1280) : 0; aside = a < 0.78 ? a / 2 : 0; };
  /** the battle HUD is measured by itself: its own unit, the player's own size, and the widest arrangement that fits the window */
  const hudSize = () => Math.max(0.6, Math.min(1.5, +store.get('hud', '1') || 1));
  const measureHud = (W: number, H: number) => {
    const p = hudSize(), ways = ['hwide', 'hstack', 'htwo', 'hthree']; let h = 0, way = '', chest = [0, 0], tiny = false, high = 0;
    if (c.small) { h = scale * 100 * Math.min(1, Math.max(0.85, p)); tiny = p < 0.95; } else {
      const full = Math.max(58, 74 * Math.min(2.4, Math.pow(Math.min(W / 1600, H / 900), 0.8))); h = Math.min(W / 9.65, Math.max(44, full * p));
      for (let i = 0; i < 6; i++) { // the monster tiles never get smaller than a finger's breadth of pixels, so the chest does not shrink like the rest
        tiny = h < 57; const tw = tiny ? 42 : Math.max(0.72 * h, 43), th = tiny ? 29 : Math.max(0.52 * h, 32), grid = 5 * tw + 0.18 * h, wide = grid + 2.48 * h, map = 2.62 * h, side = map + 0.12 * h + Math.max(25, 0.38 * h), rows = 3 * th + 0.39 * h, bar = 8.3 * h;
        way = W >= side + bar + wide + 0.45 * h ? 'hwide' : W >= map + bar + grid + 0.75 * h ? 'hstack' : W >= map + bar + 0.2 * h ? 'htwo' : 'hthree'; chest = way === 'hstack' ? [grid + 0.3 * h, rows + 0.71 * h] : [wide, rows]; const most = Math.min(H * (way === 'hwide' ? 0.36 : way === 'hstack' ? 0.42 : 0.46), H - 1.04 * h - 490 * scale), tall = chest[1] + 0.12 * h; high = way === 'hwide' ? Math.max(2.14 * h, tall) : way === 'hstack' ? Math.max(2.24 * h + 24, 2.6 * h, tall) : (way === 'hthree' ? 2.55 : 1.9) * h + (way === 'hthree' ? Math.max(1.9 * h, chest[1]) : chest[1]);
        if (high <= most || h <= 44) break; h = Math.max(44, h * Math.max(0.8, most / high)); // the HUD never takes more than its share of a low window, and leaves the Forge room to stand
      }
    }
    for (const n of ways) root.classList.toggle(n, n === way); root.classList.toggle('tiny', tiny); const set = (k: string, v: number) => root.style.setProperty(k, `${v.toFixed(2)}px`); set('--h', h); set('--h0', h); set('--cw', chest[0]); set('--hb', high); c.unit = h;
  };
  const measure = () => {
    const W = innerWidth || 1280, H = innerHeight || 720, mine = +store.get('ui', '1') || 1, full = Math.min(Math.pow(Math.min(W / 1600, H / 900), 0.8), W / 1530), small = Math.min(W, H) < 520, mid = !small && full < 0.8, col = small ? W < H : W < H * 1.08;
    scale = small ? (col ? W / 805 : Math.min(H / 690, W / 1400)) : mid ? (col ? Math.min(W / 1040, H / 1420) : Math.min(W / 1430, H / 910)) * (mine < 1 ? 0.92 : mine > 1 ? 1.04 : 1) : Math.min(Math.min(2.4, full) * Math.min(mine, Math.min(W / 1240, H / 820) / 0.8), W / 1530);
    c.phone = small || mid; c.small = small; c.mid = mid; c.touch = matchMedia('(pointer: coarse)').matches; doc.style.fontSize = `${(scale * 100).toFixed(2)}px`; const on = { low: !c.phone && (scale < 0.93 || H / scale < 890), phone: c.phone, mid, small, col: c.phone && col, tall: small && col, touch: c.touch }; for (const k in on) root.classList.toggle(k, on[k as keyof typeof on]); measureHud(W, H); hud?.relayout(); coach?.relayout(); guide?.relayout(); cover();
  };
  const fine = () => Math.max(scale, c.unit / 100) * (devicePixelRatio || 1); let rz = 0; const settle = () => { clearTimeout(rz); rz = window.setTimeout(() => { if (panel === 'forge') forge.layout(); void carve(fine(), root); }, 280); }; addEventListener('resize', () => { measure(); settle(); });

  const c: Ctx = {
    host, root, tips, g: null, me: -1, watched: -1, phone: false, small: false, mid: false, touch: false, unit: 76, who: () => (c.g ? player(c.g, c.me >= 0 ? c.me : c.watched) : null), openPanel: () => panel,
    // single keys only: nothing here is ever pressed together with Ctrl, Alt or Shift, so no browser and no Windows shortcut can get in the way
    keys: () => ({ learn: LEARN, ...(host.settings.controls === 'wasd' ? { ab: ['Q', 'E', 'F', 'R'], item: 'Shift', recall: 'B' } : { ab: ['Q', 'W', 'E', 'R'], item: 'D', recall: 'F' }) }),
    hudSize(v) { if (v !== undefined) { store.set('hud', String(Math.round(Math.max(0.6, Math.min(1.5, v)) * 100) / 100)); measure(); settle(); } return hudSize(); },
    sfx: n => { try { host.sfx(n); } catch { /* silent */ } }, deny: m => hud.deny(m), menu: () => pause(), hold: () => hold(),
    panel(n) { if (!c.g || c.me < 0) return; tips.hide(); const same = n === panel; if (panel === 'forge') forge.close(); if (panel === 'council') council.close(); root.classList.remove('mustered'); if (!n || same) { if (panel) c.sfx('close'); panel = null; root.classList.remove('docked'); cover(); return; } panel = n; c.sfx('open'); if (n === 'forge') forge.open(); else if (n === 'council') council.open(); else root.classList.add('mustered'); root.classList.toggle('docked', n !== 'muster'); cover(); },
  };
  const hud = new Hud(c), forge = new Forge(c), council = new Council(c), coach = new Coach(c), guide = new Guide(c, { skip: () => host.skip(), leave: () => { shut(); host.quitToMenu(); toMenu(); } }), loading = new Loading(root);
  measure(); const carved = (async () => { const k = fine(); await carve(k, root, true); await carve(k, root); })();

  // ------------------------------------------------------------------ overlays
  /** what happens when a sheet is closed without an answer */ let closed: (() => void) | null = null;
  const shut = () => { veil?.remove(); veil = null; tips.hide(); if (host.isPaused()) host.pause(false); const f = closed; closed = null; f?.(); };
  const sheet = (html: string, k = '') => { veil?.remove(); tips.hide(); const v = (veil = el(`veil hit ${k}`, `<div class="vbox frame">${html}</div>`)); root.append(v); v.addEventListener('pointerdown', e => { if (e.target === v) shut(); }); return v; };
  const settings = (back?: () => void) => { const v = sheet(`<header><h2>Settings</h2><button class="x" aria-label="Close">${ic('close')}</button></header>${settingsHtml(c, store.get('ui', '1'))}`, 'vset'); q(v, '.x').addEventListener('click', () => (back ? back() : shut())); wireSettings(q(v, '.set'), c, () => { measure(); settle(); }, () => settings(back), () => coach.forget()); v.querySelector('.wk1')?.addEventListener('click', () => { c.sfx('click'); wake(() => settings(back)); }); };
  const wake = (back?: () => void) => { const v = sheet(`<header><h2>Wake your graphics card</h2><button class="x" aria-label="Close">${ic('close')}</button></header>${wakeHtml(host.frame.app)}`, 'vwake'); q(v, '.x').addEventListener('click', () => (back ? back() : shut())); wireWake(v, c, host.frame.app); };
  const how = (back?: () => void) => { const v = sheet(`<header><h2>The law of the Vale</h2><button class="x" aria-label="Close">${ic('close')}</button></header>${howHtml(c)}${mode === 'menu' ? `<div class="offer"><div class="mrow"><button class="btn blue y">${ic('flag')}Rather learn by playing? Start the tutorial</button></div></div>` : ''}`, 'vhow'); q(v, '.x').addEventListener('click', () => (back ? back() : shut())); v.querySelector('.offer .y')?.addEventListener('click', () => { c.sfx('click'); shut(); learn(); }); };
  const scores = () => { if (!c.g) return; const v = sheet(`<header><h2>The reckoning so far</h2><button class="x" aria-label="Close">${ic('close')}</button></header><div class="scroll">${board(c, c.g)}</div>`, 'vscore'); q(v, '.x').addEventListener('click', shut); };
  /** Stop the battle, or let it go on. The field stays in sight and the tooltips keep working, so there is time to read */
  const hold = () => {
    if (veil?.classList.contains('vhold')) { c.sfx('click'); shut(); return; } if (veil || !c.g || mode !== 'match' || !host.canPause()) return; tips.hide(); host.pause(true); c.sfx('click');
    const v = (veil = el('veil vhold', `<div class="hbox hit"><b>${ic('pause')}Paused</b><div><button class="btn blue r">${ic('play')}Go on${c.touch ? '' : '<kbd>P</kbd>'}</button><button class="btn m">${ic('menu')}Menu${c.touch ? '' : '<kbd>Esc</kbd>'}</button></div></div>`)); root.append(v); q(v, '.r').addEventListener('click', hold); q(v, '.m').addEventListener('click', () => { c.sfx('click'); pause(); });
  };
  const pause = () => {
    if (!c.g) return; const watch = c.me < 0, v = sheet(`<header><h2>${host.canPause() ? 'The war waits' : 'The war goes on'}</h2><button class="x" aria-label="Resume">${ic('close')}</button></header><div class="pz"><nav><button class="btn blue r">${ic('play')}Resume</button><button class="btn s">${ic('gear')}Settings</button><button class="btn h">${ic('book')}How to play</button><button class="btn red q">${ic('flag')}${watch ? 'Leave' : 'Concede'}</button>${host.frame.app ? `<button class="btn z">${ic('close')}Quit the game</button>` : ''}<div class="ask off"><p></p><button class="btn red y"></button><button class="btn n">Fight on</button></div></nav><div class="scroll">${board(c, c.g)}</div></div>`, 'vpause'); host.pause(true);
    const on = (s: string, f: () => void) => q(v, s).addEventListener('click', () => { c.sfx('click'); f(); }); on('.x', shut); on('.r', shut); on('.s', () => settings(pause)); on('.h', () => how(pause)); let yes = () => {}; const ask = (text: string, go: string, f: () => void) => { q(v, '.ask p').textContent = text; q(v, '.ask .y').textContent = go; yes = f; for (const [s, off] of [['.ask', false], ['.q', true], ['.z', true]] as const) v.querySelector(s)?.classList.toggle('off', off); };
    on('.q', () => { if (watch) { shut(); host.quitToMenu(); toMenu(); } else ask('Lay down your arms? Dawnhold will fall.', 'Yes, concede', () => { shut(); host.concede(); }); }); on('.n', () => { for (const [s, off] of [['.ask', true], ['.q', false], ['.z', false]] as const) v.querySelector(s)?.classList.toggle('off', off); }); on('.y', () => yes());
    if (host.frame.app) on('.z', () => (watch ? host.frame.quit() : ask('Leave the battle and close the game?', 'Yes, quit', () => host.frame.quit())));
  };

  // ------------------------------------------------------------------ screens
  const toMenu = () => { mode = 'menu'; c.g = null; hud.hide(); c.panel(null); panel = null; forge.close(); council.close(); root.classList.remove('docked', 'mustered'); coach.hide(); guide.hide(); taught = false; root.classList.remove('lesson'); select.close(); end.close(); void menu.open(); };
  const toSelect = () => { mode = 'select'; menu.close(); end.close(); hud.hide(); c.g = null; coach.hide(); guide.hide(); select.open(); };
  /** the match on the field is the first battle, with its guide */ let taught = false;
  const learn = () => host.start({ mode: 'lesson', teamSize: 1, difficulty: 'squire', heroId: LESSON_HERO, loadout: [] });
  /** asked once, and only somebody who has never been here: whoever has picked a champion before knows the way */
  const first = (then: () => void) => () => {
    if (store.get('lesson') || store.get('hero')) { then(); return; } const v = sheet(`<header><h2>New to the Vale?</h2><button class="x" aria-label="Close">${ic('close')}</button></header><div class="offer"><p>Play a short first battle with a guide. It takes a few minutes, and you can leave whenever you like.</p><div class="mrow"><button class="btn blue y">${ic('play')}Show me the ropes</button><button class="btn n">Straight to war</button></div></div>`, 'voffer');
    q(v, '.x').addEventListener('click', shut); q(v, '.y').addEventListener('click', () => { c.sfx('click'); shut(); learn(); }); q(v, '.n').addEventListener('click', () => { c.sfx('click'); store.set('lesson', 'no'); shut(); then(); });
  };
  /** the end of the first battle: what is still to come, and off to a real one */
  const taughtAll = () => {
    store.set('lesson', 'done'); coach.knows(['move', 'rank', 'send', 'drum', 'forge', 'tele', 'low', 'keep', 'ult']); const I = (k: 'icon' | 'bust', id: string) => `<i class="pic" style="background-image:${pic(host, k, id)}"></i>`;
    const v = sheet(`<header><h2>You know the road</h2><button class="x" aria-label="Close">${ic('close')}</button></header><div class="offer done"><p>That was the whole war in small: hold your road, send more than they can hold, break their keep. Two things you will meet on the way:</p><div class="two2"><div>${ic('swords')}<span><b>The Clash</b>Every few minutes all champions meet in one arena. Win it, and your side hits harder.</span></div><div>${I('bust', 'titan')}<span><b>Korghul</b>He marches on the stronger keep. Drop everything and bring him down.</span></div></div><p class="hint"><kbd>P</kbd> stops the battle whenever you need a moment. Hold the mouse over anything to read what it does.</p><div class="mrow"><button class="btn blue y">${ic('swords')}Choose your champion</button><button class="btn a">Once more</button><button class="btn n">Main menu</button></div></div>`, 'voffer'); const off = (f: () => void) => () => { c.sfx('click'); closed = null; shut(); f(); }, out = () => { host.quitToMenu(); toMenu(); }; closed = out; q(v, '.x').addEventListener('click', shut); q(v, '.y').addEventListener('click', off(() => { host.quitToMenu(); root.classList.remove('lesson'); toSelect(); })); q(v, '.a').addEventListener('click', off(() => host.rematch())); q(v, '.n').addEventListener('click', off(out));
  };
  const menu = new Menu(c, { select: first(toSelect), fates: go => first(go)(), learn, how: () => how(), settings: () => settings(), wake: () => wake() });
  const select = new Select(c, () => { host.showcase(null); toMenu(); }, (h, l) => host.start({ mode: 'play', teamSize: menu.size, difficulty: menu.diff, long: menu.long, heroId: h, loadout: l }));
  const end = new End(c, { again: () => host.rematch(), select: () => { host.quitToMenu(); toSelect(); }, menu: () => { host.quitToMenu(); toMenu(); } });
  /** pictures are drawn in quiet moments, so opening a screen never stutters */
  const warm = () => { const jobs: (() => void)[] = [...HEROES.map(h => () => void pic(host, 'bust', h.id)), ...UNITS.map(u => () => void pic(host, 'bust', u.id)), ...ITEMS.map(i => () => void pic(host, 'icon', i.id)), ...HEROES.flatMap(h => [...h.slots.flat(), h.ult].map(a => () => void pic(host, 'icon', a.id)))]; const idle: (f: () => void) => void = (window as any).requestIdleCallback?.bind(window) ?? ((f: () => void) => setTimeout(f, 40)); const go = () => { const f = jobs.shift(); if (!f) return; try { f(); } catch { /* drawn on demand later */ } idle(go); }; idle(go); };

  const ui: Ui = {
    loading: (p, label) => loading.set(p, label),
    async ready() { await carved; if (mode === 'load') { await menu.open(); mode = 'menu'; } setTimeout(() => { loading.done(); warm(); }, 60); /* the first picture has to stand by then */ },
    hud(g: GameState, me: number) { mode = 'match'; veil?.remove(); veil = null; c.g = g; c.me = me; c.watched = -1; panel = null; root.classList.remove('docked', 'mustered'); log = new Chronicle(); menu.close(); select.close(); end.close(); tips.hide(); forge.reset(); council.reset(); hud.build(g); cover(); coach.reset(); guide.hide(); taught = !!host.lesson(); root.classList.toggle('lesson', taught); log.sample(g); if (me >= 0 && !taught) hud.announce(HERO_BY_ID[c.who()!.hero.defId].name + ' takes the field', 'the first drum sounds soon', 'good', 3, 2.6); },
    frame(g, dt) { tips.tick(dt); if (!g || mode !== 'match') return; c.g = g; hud.frame(g, dt); const p = c.who(); if (!p || c.me < 0) return; if ((pt += dt) > 0.12) { if (panel === 'forge') forge.tick(g, p); else if (panel === 'council') council.tick(g, p); if (taught) guide.tick(host.lesson(), pt); else if (!veil) coach.tick(g, p, pt); pt = 0; } },
    events(evs: GameEvent[]) { if (!c.g) return; log.events(c.g, evs); hud.events(evs); if (c.me >= 0) coach.events(evs, c.who()?.team ?? 0); for (const e of evs) if (e.t === 'win') { c.panel(null); shut(); coach.hide(); hud.announce(`${['Dawnhold', 'Duskreach'][1 - e.team]} falls`, '', c.me < 0 || e.team === (c.who()?.team ?? 0) ? 'good' : 'bad', 9, 6); } },
    ended(g, won) { mode = 'end'; shut(); hud.hide(); coach.hide(); guide.hide(); if (taught) { taughtAll(); return; } void end.open(g, won, log); },
    portrait: () => (mode === 'match' ? hud.portrait() : null),
    key(e, down) {
      if (!down) return false; const k = e.key.toLowerCase(); if (e.ctrlKey || e.metaKey || e.altKey) return false; // those belong to the browser and to Windows
      if ((e.code === 'BracketLeft' || e.code === 'BracketRight') && mode === 'match') { const v = c.hudSize(Math.round((hudSize() + (e.code === 'BracketLeft' ? -0.05 : 0.05)) * 20) / 20); if (!veil) hud.note(`HUD size ${Math.round(v * 100)}%`); return true; }
      if (k === 'p' && mode === 'match' && !e.repeat) { if (veil?.classList.contains('vpause')) shut(); else hold(); return true; }
      if (mode === 'match' && !veil && c.me >= 0 && !e.repeat && hud.boonKey(k)) return true;
      if (k === 'escape') { if (e.repeat) return true; const held = !!veil?.classList.contains('vhold'); if (veil && !held) { shut(); return true; } if (panel) { c.panel(null); return true; } if (mode === 'match') { pause(); return true; } if (mode === 'select') { host.showcase(null); toMenu(); return true; } return false; }
      if (veil?.classList.contains('vhold')) { if (k === 'g' || k === 'h') { c.panel(k === 'g' ? 'forge' : 'council'); return true; } return true; }
      if (veil) { if (k === 'n' && veil.classList.contains('vscore')) shut(); return mode === 'match' && !['tab', 'enter', ' '].includes(k); } if (mode === 'select' && k === 'enter' && document.activeElement?.tagName !== 'BUTTON') { select.enter(); return true; } if (mode !== 'match' || !c.g) return false; if (e.repeat) return ['g', 'h', 'n', 'k'].includes(k);
      if (k === 'n') { scores(); return true; } if (c.me < 0) return false; const learn = LEARN.map(x => x.toLowerCase()).indexOf(k); if (learn >= 0) { if (host.rankUp(learn)) c.sfx('rankup'); return true; }
      if (k === 'g') { c.panel('forge'); return true; } if (k === 'h') { c.panel('council'); return true; } if (k === 'k') { if (host.upgradeKeep()) c.sfx('upgrade'); return true; } return false;
    },
    blocksPointer: e => { const t = e.target as Node | null; return t instanceof Node && t !== root && root.contains(t); },
    panel: () => panel, busy: () => !!veil || (!!panel && panel !== 'muster') || mode !== 'match', note: msg => { if (!veil) hud.note(msg); },
    sendKeys: HOTKEY_UNIT, curtain(title, sub = '', retry) { curt?.remove(); curt = null; if (!title) return; curt = el('curt', `<div class="crest"></div><b>${title}</b><p>${sub}</p>`); if (retry) { const b = el('btn', 'Reload the page', 'button'); b.addEventListener('click', retry); curt.append(b); } root.append(curt); },
    room: () => select.room(),
    labels: () => Math.max(0.75, Math.min(1.15, 0.55 + c.unit / 253)), aside: () => aside,
  };
  return ui;
}
