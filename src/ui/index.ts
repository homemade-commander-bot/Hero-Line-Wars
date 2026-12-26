// The interface, assembled: one root element, one state machine, one set of keys.
import type { GameEvent, GameState } from '../types';
import { HEROES, HERO_BY_ID } from '../data/heroes';
import { ITEMS } from '../data/items';
import { HOTKEY_UNIT, UNITS } from '../data/units';
import { Coach } from './coach';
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

export function createUi(mount: HTMLElement, host: Host): Ui {
  if (!document.getElementById('hlw-css')) { const s = document.createElement('style'); s.id = 'hlw-css'; s.textContent = Object.values(PARTS).join('\n'); document.head.append(s); }
  const root = el('hlw'); mount.append(root); const tips = new Tips(root), doc = document.documentElement; let curt: Html | null = null, mode: 'load' | 'menu' | 'select' | 'match' | 'end' = 'load', panel: string | null = null, veil: HTMLElement | null = null, log = new Chronicle(), pt = 0, scale = 1;

  // ------------------------------------------------------------------ size: everything hangs on the root font size
  // three layouts: the full one wherever it fits, a middle one for side panels and small windows, and one for phones
  // panels hide part of the battlefield: how far the middle of what is left lies from the middle of the window (share of its width).
  // An open Forge always counts; the monster panel by itself only in small windows, where it covers a good part of the road
  let aside = 0; const cover = () => { const W = innerWidth || 1280, d = root.classList.contains('docked') ? root.querySelector<HTMLElement>('.dock:not(.off)') : null, m = root.querySelector<HTMLElement>('.muster'), a = d ? (d.offsetLeft + d.offsetWidth) / W : 0, b = m?.offsetWidth ? 1 - m.offsetLeft / W : 0; aside = a > 0 && 1 - a - b > 0.22 ? (a - b) / 2 : c.mid ? -b * 0.45 : 0; };
  const measure = () => {
    const W = innerWidth || 1280, H = innerHeight || 720, mine = +store.get('ui', '1') || 1, full = Math.min(Math.pow(Math.min(W / 1600, H / 900), 0.8), W / 1530), small = Math.min(W, H) < 520, mid = !small && full < 0.8, col = small ? W < H : W < H * 1.08;
    scale = small ? (col ? W / 805 : Math.min(H / 690, W / 1400)) : mid ? (col ? Math.min(W / 1040, H / 1420) : Math.min(W / 1430, H / 910)) * (mine < 1 ? 0.92 : mine > 1 ? 1.04 : 1) : Math.min(Math.min(2.4, full) * Math.min(mine, Math.min(W / 1240, H / 820) / 0.8), W / 1530);
    c.phone = small || mid; c.mid = mid; c.touch = matchMedia('(pointer: coarse)').matches; doc.style.fontSize = `${(scale * 100).toFixed(2)}px`; const on = { low: !c.phone && (scale < 0.93 || H / scale < 890), phone: c.phone, mid, small, col: c.phone && col, tall: small && col, touch: c.touch }; for (const k in on) root.classList.toggle(k, on[k as keyof typeof on]); hud?.relayout(); cover();
  };
  let rz = 0; addEventListener('resize', () => { measure(); clearTimeout(rz); rz = window.setTimeout(() => { if (panel === 'forge') forge.layout(); void carve(scale * (devicePixelRatio || 1), root); }, 280); });

  const c: Ctx = {
    host, root, tips, g: null, me: -1, watched: -1, phone: false, mid: false, touch: false, who: () => (c.g ? player(c.g, c.me >= 0 ? c.me : c.watched) : null), openPanel: () => panel,
    keys: () => (host.settings.controls === 'wasd' ? { ab: ['Q', 'E', 'F', 'R'], item: 'Shift', recall: 'C', rank: 'Ctrl' } : { ab: ['Q', 'W', 'E', 'R'], item: 'D', recall: 'F', rank: 'Shift' }), // Ctrl+W closes a browser tab, so Q W E R ranks with Shift
    sfx: n => { try { host.sfx(n); } catch { /* silent */ } }, deny: m => hud.deny(m), menu: () => pause(),
    panel(n) { if (!c.g || c.me < 0) return; tips.hide(); const same = n === panel; if (panel === 'forge') forge.close(); if (panel === 'council') council.close(); root.classList.remove('mustered'); if (!n || same) { if (panel) c.sfx('close'); panel = null; root.classList.remove('docked'); cover(); return; } panel = n; c.sfx('open'); if (n === 'forge') forge.open(); else if (n === 'council') council.open(); else root.classList.add('mustered'); root.classList.toggle('docked', n !== 'muster'); cover(); },
  };
  const hud = new Hud(c), forge = new Forge(c), council = new Council(c), coach = new Coach(c), loading = new Loading(root);
  measure(); const carved = (async () => { const k = scale * (devicePixelRatio || 1); await carve(k, root, true); await carve(k, root); })();

  // ------------------------------------------------------------------ overlays
  const shut = () => { veil?.remove(); veil = null; tips.hide(); if (host.isPaused()) host.pause(false); };
  const sheet = (html: string, k = '') => { veil?.remove(); tips.hide(); const v = (veil = el(`veil hit ${k}`, `<div class="vbox frame">${html}</div>`)); root.append(v); v.addEventListener('pointerdown', e => { if (e.target === v) shut(); }); return v; };
  const settings = (back?: () => void) => { const v = sheet(`<header><h2>Settings</h2><button class="x" aria-label="Close">${ic('close')}</button></header>${settingsHtml(host.settings, store.get('ui', '1'), host.graphics())}`, 'vset'); q(v, '.x').addEventListener('click', () => (back ? back() : shut())); wireSettings(q(v, '.set'), c, () => { measure(); void carve(scale * (devicePixelRatio || 1), root); }, () => settings(back), () => coach.forget()); };
  const how = (back?: () => void) => { const v = sheet(`<header><h2>The law of the Vale</h2><button class="x" aria-label="Close">${ic('close')}</button></header>${howHtml(c)}`, 'vhow'); q(v, '.x').addEventListener('click', () => (back ? back() : shut())); };
  const scores = () => { if (!c.g) return; const v = sheet(`<header><h2>The reckoning so far</h2><button class="x" aria-label="Close">${ic('close')}</button></header><div class="scroll">${board(c, c.g)}</div>`, 'vscore'); q(v, '.x').addEventListener('click', shut); };
  const pause = () => {
    if (!c.g) return; const watch = c.me < 0, v = sheet(`<header><h2>The war waits</h2><button class="x" aria-label="Resume">${ic('close')}</button></header><div class="pz"><nav><button class="btn blue r">${ic('play')}Resume</button><button class="btn s">${ic('gear')}Settings</button><button class="btn h">${ic('book')}How to play</button><button class="btn red q">${ic('flag')}${watch ? 'Leave' : 'Concede'}</button><div class="ask off"><p>Lay down your arms? Dawnhold will fall.</p><button class="btn red y">Yes, concede</button><button class="btn n">Fight on</button></div></nav><div class="scroll">${board(c, c.g)}</div></div>`, 'vpause'); host.pause(true);
    const on = (s: string, f: () => void) => q(v, s).addEventListener('click', () => { c.sfx('click'); f(); }); on('.x', shut); on('.r', shut); on('.s', () => settings(pause)); on('.h', () => how(pause)); on('.q', () => { if (watch) { shut(); host.quitToMenu(); toMenu(); } else { q(v, '.ask').classList.remove('off'); q(v, '.q').classList.add('off'); } }); on('.n', () => { q(v, '.ask').classList.add('off'); q(v, '.q').classList.remove('off'); }); on('.y', () => { shut(); host.concede(); });
  };

  // ------------------------------------------------------------------ screens
  const toMenu = () => { mode = 'menu'; c.g = null; hud.hide(); c.panel(null); panel = null; forge.close(); council.close(); root.classList.remove('docked', 'mustered'); coach.hide(); select.close(); end.close(); void menu.open(); };
  const toSelect = () => { mode = 'select'; menu.close(); end.close(); hud.hide(); c.g = null; coach.hide(); select.open(); };
  const menu = new Menu(c, { select: toSelect, how: () => how(), settings: () => settings() });
  const select = new Select(c, () => { host.showcase(null); toMenu(); }, (h, l) => host.start({ mode: 'play', teamSize: menu.size, difficulty: menu.diff, heroId: h, loadout: l }));
  const end = new End(c, { again: () => host.rematch(), select: () => { host.quitToMenu(); toSelect(); }, menu: () => { host.quitToMenu(); toMenu(); } });
  /** pictures are drawn in quiet moments, so opening a screen never stutters */
  const warm = () => { const jobs: (() => void)[] = [...HEROES.map(h => () => void pic(host, 'bust', h.id)), ...UNITS.map(u => () => void pic(host, 'bust', u.id)), ...ITEMS.map(i => () => void pic(host, 'icon', i.id)), ...HEROES.flatMap(h => [...h.slots.flat(), h.ult].map(a => () => void pic(host, 'icon', a.id)))]; const idle: (f: () => void) => void = (window as any).requestIdleCallback?.bind(window) ?? ((f: () => void) => setTimeout(f, 40)); const go = () => { const f = jobs.shift(); if (!f) return; try { f(); } catch { /* drawn on demand later */ } idle(go); }; idle(go); };

  const ui: Ui = {
    loading: (p, label) => loading.set(p, label),
    ready() { void carved.then(async () => { if (mode === 'load') { await menu.open(); mode = 'menu'; } loading.done(); warm(); }); },
    hud(g: GameState, me: number) { mode = 'match'; veil?.remove(); veil = null; c.g = g; c.me = me; c.watched = -1; panel = null; root.classList.remove('docked', 'mustered'); log = new Chronicle(); menu.close(); select.close(); end.close(); tips.hide(); forge.reset(); council.reset(); hud.build(g); cover(); coach.reset(); log.sample(g); if (me >= 0) hud.announce(HERO_BY_ID[c.who()!.hero.defId].name + ' takes the field', 'the first drum sounds soon', 'good', 3, 2.6); },
    frame(g, dt) { tips.tick(dt); if (!g || mode !== 'match') return; c.g = g; hud.frame(g, dt); const p = c.who(); if (!p || c.me < 0) return; if ((pt += dt) > 0.12) { if (panel === 'forge') forge.tick(g, p); else if (panel === 'council') council.tick(g, p); if (!veil) coach.tick(g, p, pt); pt = 0; } },
    events(evs: GameEvent[]) { if (!c.g) return; log.events(c.g, evs); hud.events(evs); if (c.me >= 0) coach.events(evs, c.who()?.team ?? 0); for (const e of evs) if (e.t === 'win') { c.panel(null); shut(); coach.hide(); hud.announce(`${['Dawnhold', 'Duskreach'][1 - e.team]} falls`, '', c.me < 0 || e.team === (c.who()?.team ?? 0) ? 'good' : 'bad', 9, 6); } },
    ended(g, won) { mode = 'end'; shut(); hud.hide(); coach.hide(); void end.open(g, won, log); },
    portrait: () => (mode === 'match' ? hud.portrait() : null),
    key(e, down) {
      if (!down) return false; const k = e.key.toLowerCase();
      if (k === 'escape') { if (e.repeat) return true; if (veil) { shut(); return true; } if (panel) { c.panel(null); return true; } if (mode === 'match') { pause(); return true; } if (mode === 'select') { host.showcase(null); toMenu(); return true; } return false; }
      if (veil) { if (k === 'n' && veil.classList.contains('vscore')) shut(); return mode === 'match' && !['tab', 'enter', ' '].includes(k); } if (mode === 'select' && k === 'enter' && document.activeElement?.tagName !== 'BUTTON') { select.enter(); return true; } if (mode !== 'match' || !c.g) return false; if (e.repeat) return ['g', 'v', 'b', 'n'].includes(k);
      const slot = c.keys().ab.map(x => x.toLowerCase()).indexOf(k), wasd = host.settings.controls === 'wasd'; if (slot >= 0 && c.me >= 0 && (wasd ? e.ctrlKey || e.altKey : e.shiftKey || e.altKey || e.ctrlKey)) { if (host.rankUp(slot)) c.sfx('rankup'); return true; } if (e.ctrlKey || e.metaKey || e.altKey) return false;
      if (k === 'n') { scores(); return true; } if (c.me < 0) return false; if (k === 'g') { c.panel('forge'); return true; } if (k === 'v') { c.panel('council'); return true; } if (k === 'b') { if (c.phone && !c.mid) c.panel('muster'); else { const b = hud.board; b.classList.remove('hl'); void b.clientWidth; b.classList.add('hl'); } return true; } return false;
    },
    blocksPointer: e => { const t = e.target as Node | null; return t instanceof Node && t !== root && root.contains(t); },
    busy: () => !!veil || (!!panel && panel !== 'muster') || mode !== 'match', note: msg => { if (!veil) hud.note(msg); },
    sendKeys: HOTKEY_UNIT, curtain(title, sub = '', retry) { curt?.remove(); curt = null; if (!title) return; curt = el('curt', `<div class="crest"></div><b>${title}</b><p>${sub}</p>`); if (retry) { const b = el('btn', 'Reload the page', 'button'); b.addEventListener('click', retry); curt.append(b); } root.append(curt); },
    room: () => select.room(),
    aside: () => aside,
  };
  return ui;
}
