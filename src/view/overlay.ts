// Crisp 2D layer above the 3D scene: health bars, floating numbers, written remarks, names.
import * as THREE from 'three';
import type { V3 } from '../vfx/kit';

export interface Bar { x: number; y: number; w: number; hp: number; lag: number; kind: 0 | 1 | 2 | 3; mana?: number; level?: number; shield?: number; name?: string; team: 0 | 1; me?: boolean; stun?: number }
interface Txt { p: V3; v: V3; s: string; c: string; size: number; t: number; life: number; bold: boolean; stroke: string; pop: number }
interface Say { get: () => V3 | null; s: string; t: number; life: number; col: string; fit?: Fit }
/** a remark broken into lines for one size of type: other = spoken by the other voice, wide = the longest line in px */
interface Fit { fs: number; font: string; ital: string; lines: string[]; other: boolean[]; wide: number }
const BARS = [['#7fe08a', '#2f9a4a'], ['#ff8a72', '#c2342b'], ['#8fb8ff', '#3f6fd0'], ['#ff9a80', '#c8402f'], ['#ffae3d', '#c2410c']]; // champions and monsters of either side, giants
export class Overlay {
  g: CanvasRenderingContext2D; w = 1; h = 1; dpr = 1; txt: Txt[] = []; says: Say[] = []; private v = new THREE.Vector3(); font = '"Alegreya Sans SC","Alegreya Sans",system-ui,sans-serif'; merge = new Map<string, Txt>(); showNumbers = true; /** size of the names, bars and remarks over the champions; follows the HUD size */ k = 0.85;
  constructor(public c: HTMLCanvasElement) { this.g = c.getContext('2d')!; }
  resize(w: number, h: number, dpr: number) { this.w = w; this.h = h; this.dpr = dpr; const W = Math.round(w * dpr), H = Math.round(h * dpr); if (this.c.width !== W || this.c.height !== H) { this.c.width = W; this.c.height = H; } }
  /** where the last point asked for lies on the screen, in px; sz > 1 = behind the camera */ sx = 0; sy = 0; sz = 0;
  spot(x: number, y: number, z: number, cam: THREE.Camera) { const v = this.v.set(x, y, z).project(cam); this.sx = (v.x * 0.5 + 0.5) * this.w; this.sy = (-v.y * 0.5 + 0.5) * this.h; this.sz = v.z; }
  /** the same as a list, for the tests */ project(p: V3, cam: THREE.Camera): [number, number, number] { this.spot(p[0], p[1], p[2], cam); return [this.sx, this.sy, this.sz]; }
  /** a font for the canvas, put together once per weight and size */
  private fonts = new Map<number, string>(); private type(weight: number, px: number): string { const k = weight * 1e4 + px; let f = this.fonts.get(k); if (!f) { f = `${weight} ${px}px ${this.font}`; this.fonts.set(k, f); } return f; }
  /** float a number/word. key merges rapid ticks into one growing number */
  text(p: V3, s: string, c: string, o: { size?: number; life?: number; bold?: boolean; key?: string; num?: number; up?: number; stroke?: string; slot?: string; pre?: string } = {}) {
    if (o.slot) { const i = this.txt.findIndex(q => (q as any).slot === o.slot); if (i >= 0) this.txt.splice(i, 1); }
    if (o.key && o.num !== undefined) { const m = this.merge.get(o.key); if (m && m.t < 0.45) { const n = (m as any).num + o.num; (m as any).num = n; m.s = (o.pre ?? '') + Math.round(n); m.t = Math.min(m.t, 0.12); m.pop = 1; m.size = Math.min(30, (o.size ?? 15) + Math.log2(1 + n / 40) * 2.2); return; } }
    if (this.txt.length > 110) this.txt.shift(); const t: Txt = { p: [p[0] + (Math.random() - 0.5) * 0.7, p[1], p[2]], v: [(Math.random() - 0.5) * 0.7, o.up ?? 2.2, 0], s, c, size: o.size ?? 15, t: 0, life: o.life ?? 0.85, bold: o.bold ?? true, stroke: o.stroke ?? 'rgba(10,6,14,.85)', pop: 1 }; (t as any).num = o.num; (t as any).slot = o.slot; if (o.slot) { t.p[0] = p[0]; t.v[0] = 0; } this.txt.push(t); if (o.key) this.merge.set(o.key, t);
  }
  say(get: () => V3 | null, s: string, col: string) { this.says = this.says.filter(q => q.col !== col); this.says.push({ get, s, t: 0, life: 1.5 + s.length * 0.045, col }); }
  /** a canvas nobody touches costs nothing, so it is only wiped when something was drawn */
  private used = false; begin() { const g = this.g; g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); if (this.used) g.clearRect(0, 0, this.w, this.h); this.used = false; }
  /** a bar's shading, made once per colour and height */
  private fills = new Map<number, CanvasGradient>(); private fill(i: number, h: number): CanvasGradient { const k = i * 1000 + h; let f = this.fills.get(k); if (!f) { const c = BARS[i]; f = this.g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, c[0]); f.addColorStop(1, c[1]); this.fills.set(k, f); } return f; }
  bar(b: Bar) {
    const g = this.g, k = b.kind >= 2 ? this.k : 1; b.w *= k; const h = Math.round((b.kind === 3 ? 13 : b.kind === 2 ? 11 : b.kind === 1 ? 6 : 4) * k), x = Math.round(b.x - b.w / 2), y = Math.round(b.y); if (x > this.w || x + b.w < 0 || y < -20 || y > this.h + 10) return; this.used = true;
    g.fillStyle = 'rgba(8,5,12,.82)'; g.fillRect(x - 1.5, y - 1.5, b.w + 3, h + 3 + (b.mana !== undefined ? 4 : 0)); const c = b.kind >= 2 ? (b.kind === 3 ? 4 : b.team) : 2 + b.team;
    if (b.lag > b.hp) { g.fillStyle = 'rgba(255,240,210,.75)'; g.fillRect(x, y, b.w * b.lag, h); } g.setTransform(this.dpr, 0, 0, this.dpr, 0, y * this.dpr); g.fillStyle = this.fill(c, h); g.fillRect(x, 0, b.w * Math.max(0, b.hp), h); g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (b.shield) { g.fillStyle = 'rgba(235,245,255,.85)'; const sx = Math.min(1, b.hp + b.shield) ; g.fillRect(x + b.w * (sx - b.shield), y, b.w * b.shield, h * 0.55); }
    if (b.kind === 2) { g.fillStyle = 'rgba(8,5,12,.55)'; for (let i = 1; i < 5; i++) g.fillRect(x + (b.w * i) / 5, y, 1, h * 0.6); if (b.mana !== undefined) { g.fillStyle = '#4aa3ff'; g.fillRect(x, y + h + 1.5, b.w * b.mana, 2.5); } if (b.level) { const r = Math.max(8.5, 10.5 * k), lx = x - r + 1.5; g.beginPath(); g.arc(lx, y + h / 2 + 1, r, 0, 7); g.fillStyle = b.me ? '#f2c24b' : '#d9d2c4'; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(8,5,12,.9)'; g.stroke(); g.fillStyle = '#17101c'; g.font = this.type(800, Math.max(10.5, 12 * k)); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(b.level), lx, y + h / 2 + 1.5); } }
    if (b.name) { g.font = this.type(700, Math.max(11, (b.kind === 3 ? 15 : 12.5) * k)); g.textAlign = 'center'; g.textBaseline = 'bottom'; g.lineWidth = 3; g.strokeStyle = 'rgba(8,5,12,.8)'; g.strokeText(b.name, b.x, y - 3); g.fillStyle = b.kind === 3 ? '#ffd9a0' : '#f3ead8'; g.fillText(b.name, b.x, y - 3); }
  }
  /** your champion is out of the picture: his face on the border, pointing the way */
  away(x: number, y: number, face: CanvasImageSource | null, hint: string) {
    const L = 62, T = this.h * 0.18, R = this.w - 62, B = this.h * 0.63; if (x > 22 && x < this.w - 22 && y > this.h * 0.11 && y < this.h * 0.8) return; this.used = true; const g = this.g, cx = this.w / 2, cy = (T + B) / 2, dx = x - cx, dy = y - cy, k = Math.min(1, Math.min(Math.abs((dx > 0 ? R - cx : cx - L) / (dx || 1e-6)), Math.abs((dy > 0 ? B - cy : cy - T) / (dy || 1e-6)))), px = cx + dx * k, py = cy + dy * k, a = Math.atan2(dy, dx), r = 23;
    g.save(); g.translate(px, py); g.rotate(a); g.beginPath(); g.moveTo(r + 17, 0); g.lineTo(r - 1, -11); g.lineTo(r - 1, 11); g.closePath(); g.fillStyle = '#ffd98a'; g.strokeStyle = 'rgba(20,10,6,.9)'; g.lineWidth = 3; g.stroke(); g.fill(); g.restore();
    g.save(); g.beginPath(); g.arc(px, py, r, 0, 7); g.fillStyle = '#2a1c14'; g.fill(); g.clip(); if (face) g.drawImage(face, px - r * 1.1, py - r * 1.05, r * 2.2, r * 2.2); g.restore(); g.beginPath(); g.arc(px, py, r, 0, 7); g.lineWidth = 5; g.strokeStyle = 'rgba(14,7,5,.9)'; g.stroke(); g.lineWidth = 2.5; g.strokeStyle = '#ffd98a'; g.stroke();
    if (hint) { g.font = this.type(800, 12); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 3.5; g.strokeStyle = 'rgba(14,7,5,.9)'; g.strokeText(hint, px, py + r + 13); g.fillStyle = '#fff0cc'; g.fillText(hint, px, py + r + 13); }
  }
  /** measuring words is slow, so it is done once per remark, and again only if the size changes */
  private wrap(s: string, fs: number): Fit {
    const g = this.g, font = `600 ${fs}px "Alegreya",Georgia,serif`, lines: string[] = [], other: boolean[] = []; g.font = font; s.split(' - ').forEach((part, k) => { let l = ''; const put = () => { lines.push(l); other.push(k > 0); }; for (const w of part.split(' ')) { if (g.measureText(l + ' ' + w).width > fs * 15.3 && l) { put(); l = w; } else l = l ? l + ' ' + w : w; } put(); }); return { fs, font, ital: 'italic ' + font, lines, other, wide: Math.max(...lines.map(s => g.measureText(s).width)) };
  }
  end(dt: number, cam: THREE.Camera) {
    const g = this.g; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    for (let i = 0; i < this.txt.length; i++) { const t = this.txt[i]; t.t += dt; if (t.t >= t.life) { this.txt.splice(i--, 1); continue; } t.pop = Math.max(0, t.pop - dt * 7); t.v[1] -= dt * 1.6; t.p[0] += t.v[0] * dt; t.p[1] += t.v[1] * dt; this.spot(t.p[0], t.p[1], t.p[2], cam); const x = this.sx, y = this.sy; if (this.sz > 1 || x < -50 || x > this.w + 50 || y < -20 || y > this.h + 20) continue; const k = t.t / t.life; this.used = true; g.globalAlpha = k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1; const s = Math.round(t.size * (1 + t.pop * 0.45)); /* whole sizes: the browser draws every letter of every size once and keeps it */ g.font = this.type(t.bold ? 800 : 600, s); g.lineWidth = Math.max(2.5, s * 0.2); g.strokeStyle = t.stroke; g.strokeText(t.s, x, y); g.fillStyle = t.c; g.fillText(t.s, x, y); }
    for (let i = 0; i < this.says.length; i++) { const q = this.says[i]; q.t += dt; const p = q.get(); if (q.t >= q.life || !p) { this.says.splice(i--, 1); continue; } this.spot(p[0], p[1], p[2], cam); const x0 = this.sx, y0 = this.sy; if (this.sz > 1) continue; this.used = true; const k = Math.min(1, q.t / 0.14) * Math.min(1, (q.life - q.t) / 0.25); g.globalAlpha = k; const fs = Math.max(13, 15 * this.k), lh = fs * 1.2, f = q.fit?.fs === fs ? q.fit : (q.fit = this.wrap(q.s, fs)), w = f.wide + fs * 1.5, h = f.lines.length * lh + fs * 0.85, x = Math.max(w / 2 + 6, Math.min(this.w - w / 2 - 6, x0)), y = Math.max(h + 6, y0) - h / 2 - 12 + (1 - k) * 8; g.fillStyle = 'rgba(250,243,226,.96)'; g.strokeStyle = q.col; g.lineWidth = 2; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, 8); g.fill(); g.stroke(); g.beginPath(); g.moveTo(x0 - 7, y + h / 2 - 0.5); g.lineTo(x0, y + h / 2 + 10); g.lineTo(x0 + 7, y + h / 2 - 0.5); g.closePath(); g.fillStyle = 'rgba(250,243,226,.96)'; g.fill(); for (let j = 0; j < f.lines.length; j++) { g.fillStyle = f.other[j] ? '#6a3fb0' : '#2a1c22'; g.font = f.other[j] ? f.ital : f.font; g.fillText(f.lines[j], x, y - h / 2 + fs * 1.03 + j * lh); } }
    g.globalAlpha = 1; if (this.merge.size > 60) this.merge.clear();
  }
}
