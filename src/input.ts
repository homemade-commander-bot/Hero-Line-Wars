// Mouse and keyboard -> orders for the human commander. Two schemes: MOBA (right-click, QWER) and WASD.
import type { GameState, PlayerState } from './types';
import type { GameView } from './view/gameview';
import type { Settings, Ui } from './ui/host';
import { UNIT_BY_ID } from './data/units';

export interface InputCtx { view: GameView; ui: Ui; settings: Settings; player(): PlayerState | null; game(): GameState | null; send(id: string, n: number): void; useActive(): void; poked?(): void; togglePeek(on: boolean): void; lock(): void; roam(on: boolean): void; zoomed(): void; active(): boolean }
/** arrow pointers for the eight ways the screen edge can push */
const ARROWS = Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4, x = Math.round(16 + Math.sin(a) * 13), y = Math.round(16 - Math.cos(a) * 13); return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='32' height='32'%3E%3Cpath transform='rotate(${i * 45} 16 16)' d='M16 3l10 12h-6.500v12h-7V15H6z' fill='%23ffd98a' stroke='%23201008' stroke-width='2' stroke-linejoin='round'/%3E%3C/svg%3E") ${x} ${y}, ${['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'][i]}-resize`; });
const sat = (v: number) => Math.max(0, Math.min(1, v));
export class Input {
  keys = new Set<string>(); mx = 0; my = 0; private rmb = false; private lmb = false; private hold = 0; attackMode = false; inside = true; private touch: number | null = null; /** true while the screen edge moves the camera */ edging = false; private mouse = false; private out = 0; private dwell = 0; private pv = [0, 0]; private grab: { x: number; y: number } | null = null; private went = -1e9; private sent = 0;
  constructor(public el: HTMLElement, public c: InputCtx) {
    addEventListener('pointermove', e => { this.mx = e.clientX; this.my = e.clientY; this.mouse = e.pointerType !== 'touch'; this.out = 0; this.inside = !c.ui.blocksPointer(e); if (this.grab) { if (!(e.buttons & 4)) { this.grab = null; return; } const a = c.view.pick(this.grab.x, this.grab.y), b = c.view.pick(this.mx, this.my); this.grab = { x: this.mx, y: this.my }; if (c.active()) { c.roam(true); c.view.pan((a.x - b.x) / 26, (a.y - b.y) / 26, 1.6); } } });
    // a mouse that shoots past the border keeps pushing for a moment, so windowed play works like full screen
    document.documentElement.addEventListener('mouseleave', e => { if (!this.mouse) return; this.out = 1e-3; this.mx = e.clientX; this.my = e.clientY; }); document.documentElement.addEventListener('mouseenter', () => { this.out = 0; });
    addEventListener('pointerdown', e => { this.mx = e.clientX; this.my = e.clientY; if (c.ui.blocksPointer(e)) return; if (!c.active()) return; e.preventDefault(); if (e.button === 1 && e.pointerType !== 'touch') { if (c.settings.camera !== 'lock') this.grab = { x: e.clientX, y: e.clientY }; return; } const p = c.player(); if (!p) return; const wasd = c.settings.controls === 'wasd'; if (e.pointerType === 'touch') { this.touch = e.pointerId; this.order(false); return; } if (e.button === 2) { this.rmb = true; this.hold = 0; if (this.attackMode) { this.attackMode = false; return; } this.order(false); } else if (e.button === 0) { this.lmb = true; if (this.attackMode) { this.order(true); this.attackMode = false; } else if (wasd) this.lmbAttack(); else this.order(false); } });
    addEventListener('pointerup', e => { if (e.button === 1) this.grab = null; if (c.settings.camera === 'lock' && c.player() && c.view.cam.mode === 'free') c.view.home(true); if (e.button === 2) this.rmb = false; if (e.button === 0) this.lmb = false; if (e.pointerId === this.touch) this.touch = null; });
    addEventListener('contextmenu', e => { if (!(e.target as HTMLElement).closest?.('input')) e.preventDefault(); });
    addEventListener('wheel', e => { if (!c.active() || c.ui.blocksPointer(e as any)) return; const v = c.view.cam; v.want = c.settings.zoom = Math.round(Math.max(19, Math.min(44, v.want * (1 + Math.sign(e.deltaY) * 0.07))) * 10) / 10; c.zoomed(); }, { passive: true });
    addEventListener('keydown', e => this.key(e, true)); addEventListener('keyup', e => this.key(e, false)); addEventListener('blur', () => { this.keys.clear(); this.rmb = this.lmb = false; this.grab = null; this.out = 99; if (performance.now() - this.went < 3500 && c.player() && c.settings.camera === 'follow') c.view.home(true); /* he left for another window, he was not looking around */ c.togglePeek(false); });
  }
  private order(atk: boolean) {
    const { view: v, game } = this.c, p = this.c.player(), g = game(); if (!p || !g) return; const id = v.pickUnit(this.mx, this.my), at = v.pick(this.mx, this.my), i = p.input;
    if (id !== -1) { i.attackTarget = id; i.moveTo = null; i.attackMove = false; const u = id >= 0 ? v.units.get(id) : v.heroes.get(-id - 2); if (u) v.fx.decal({ type: 'ringglow', at: [u.vx, 0.02, u.vz], r: 1.3, r1: 0.9, life: 0.35, color: '#ff5a4a', hdr: 1.8, p: [0.1, 0, 0] }); }
    else { i.attackTarget = -1; i.moveTo = at; i.attackMove = atk; v.marker(at, atk); }
  }
  private lmbAttack() { const p = this.c.player(); if (!p) return; const id = this.c.view.pickUnit(this.mx, this.my); if (id !== -1) p.input.attackTarget = id; }
  private key(e: KeyboardEvent, down: boolean) {
    const c = this.c, k = e.key.toLowerCase(), wasd = c.settings.controls === 'wasd'; if ((e.target as HTMLElement)?.tagName === 'INPUT' && (e.target as HTMLInputElement).type !== 'range') return; if (down && c.ui.key(e, true)) { e.preventDefault(); return; } if (!down) { this.keys.delete(k); if (k === 'tab') c.togglePeek(false); c.ui.key(e, false); return; }
    if (!c.active()) return; if (e.ctrlKey || e.metaKey || e.altKey) { if (document.fullscreenElement) e.preventDefault(); return; } // no order needs a second key held down: those pairs belong to the browser (Ctrl+W closes the tab)
    if (k === 'tab') { e.preventDefault(); if (!e.repeat) c.togglePeek(true); return; } if (k === ' ') { e.preventDefault(); this.keys.add(' '); return; } if (k === 'l' && !e.repeat) { c.lock(); return; } const p = c.player(), id = c.ui.sendKeys[e.code.startsWith('Digit') ? e.code.slice(5) : k];
    if (e.repeat) { if (wasd && 'wasd'.includes(k)) this.keys.add(k); else if (p && id && performance.now() - this.sent > 170) { const u = UNIT_BY_ID[id]; if (p.gold >= u.cost && p.baseLevel >= u.tier && (p.stock?.[id] ?? 1) > 0) { this.sent = performance.now(); c.send(id, 1); } } return; } if (!p) return; const i = p.input; // a held key keeps sending, as long as there is somebody to send
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { this.keys.add(k); e.preventDefault(); return; }
    const slot = (wasd ? { q: 0, e: 1, f: 2, r: 3 } : { q: 0, w: 1, e: 2, r: 3 } as Record<string, number>)[k]; if (slot !== undefined) { i.aim = c.view.pick(this.mx, this.my); i.cast[slot] = true; e.preventDefault(); return; }
    if (wasd) { if ('wasd'.includes(k) && k.length === 1) { this.keys.add(k); return; } if (k === 'shift') { c.useActive(); return; } if (k === 'b') { i.recall = true; return; } } else { if (k === 'a') { this.attackMode = true; return; } if (k === 's') { i.stop = true; i.moveTo = null; i.attackTarget = -1; return; } if (k === 'd') { c.useActive(); return; } if (k === 'f') { i.recall = true; return; } }
    if (id) { this.sent = performance.now() + 150; c.send(id, e.shiftKey && !wasd ? 3 : 1); e.preventDefault(); }
  }
  /** Space, the screen edges and the camera that answers them */
  private look(dt: number) {
    const c = this.c, v = c.view, s = c.settings, W = innerWidth, H = innerHeight, me = !!c.player(); this.edging = false; if (this.out > 0) this.out += dt;
    if (this.keys.has(' ')) { if (me) v.home(s.camera !== 'free'); else c.roam(false); this.dwell = 0; this.pv = [0, 0]; return; }
    let x = 0, y = 0; const walking = me && s.camera === 'follow' && v.cam.mode === 'hero' && (this.rmb || ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].some(k => this.keys.has(k)));
    if (this.mouse && this.out < 1.3 && !this.grab && !walking && !(me && s.camera === 'lock') && !c.ui.busy() && v.cam.mode !== 'peek' && document.hasFocus()) {
      const z = this.out > 0 ? 46 : this.inside ? Math.max(16, Math.min(32, Math.min(W, H) * 0.028)) : 3.5, mx = Math.max(0, Math.min(W - 1, this.mx)), my = Math.max(0, Math.min(H - 1, this.my)), near = (a: number) => (this.inside || this.out > 0 ? sat(1 - a / z) : a < z ? 1 : 0);
      x = near(W - 1 - mx) - near(mx); y = near(H - 1 - my) - near(my); const cz = Math.min(W, H) * 0.11, side = (a: number, n: number) => sat((cz - (n - 1 - a)) / cz) - sat((cz - a) / cz); // close to a corner both borders push
      if (x && !y) y = side(my, H) * 0.9 * Math.abs(x); else if (y && !x) x = side(mx, W) * 0.9 * Math.abs(y);
    }
    const m = Math.hypot(x, y); this.dwell = m ? this.dwell + dt : 0; const go = m && this.dwell > 0.07 ? (0.4 + 0.6 * Math.min(1, m)) * Math.min(1, 0.45 + (this.dwell - 0.07) * 3.2) * (8 + 60 * s.pan) * (v.cam.dist / 28) / m : 0, k = 1 - Math.exp(-dt * 16);
    this.pv[0] += (x * go - this.pv[0]) * k; this.pv[1] += (y * go - this.pv[1]) * k; if (Math.hypot(this.pv[0], this.pv[1]) < 0.15) { this.pv[0] = this.pv[1] = 0; if (!go) return; }
    if (go) { if (v.cam.mode === 'hero') this.went = performance.now(); this.edging = true; c.roam(true); this.el.style.cursor = ARROWS[(Math.round(Math.atan2(x, -y) / (Math.PI / 4)) + 8) % 8]; } if (v.cam.mode === 'free' || go) v.pan(this.pv[0] * dt, this.pv[1] * dt);
  }
  /** once per rendered frame */
  update(dt: number) {
    if (this.c.active()) this.look(dt); else { this.pv = [0, 0]; this.dwell = 0; }
    const c = this.c, v = c.view, p = c.player(); if (!c.active() || !p) { v.hover = -1; if (!this.edging) this.el.style.cursor = ''; return; } const i = p.input; if (!this.inside && !this.edging) this.el.style.cursor = ''; if (this.inside) { i.aim = v.pick(this.mx, this.my); v.aim = i.aim; const u = v.pickUnit(this.mx, this.my); v.hover = u >= 0 ? u : -1; if (!this.edging) this.el.style.cursor = this.attackMode ? 'crosshair' : ''; } else v.hover = -1;
    let x = 0, y = 0; const K = this.keys; if (K.has('arrowleft') || K.has('a')) x--; if (K.has('arrowright') || K.has('d')) x++; if (K.has('arrowup') || K.has('w')) y--; if (K.has('arrowdown') || K.has('s')) y++; const l = Math.hypot(x, y) || 1; i.move = { x: x / l, y: y / l }; if (x || y) { i.moveTo = null; if (i.attackTarget !== -1 && !this.lmb) i.attackTarget = -1; }
    if ((this.rmb || this.touch !== null || (this.lmb && c.settings.controls === 'moba')) && !this.attackMode) { this.hold += dt; if (this.hold > 0.14) { this.hold = 0; if (i.attackTarget === -1) { i.moveTo = v.pick(this.mx, this.my); i.attackMove = false; } } } else if (this.lmb && c.settings.controls === 'wasd') this.lmbAttack();
  }
}
