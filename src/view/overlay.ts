// Crisp 2D layer above the 3D scene: health bars, floating numbers, written remarks, names.
import * as THREE from 'three';
import type { V3 } from '../vfx/kit';

export interface Bar { x: number; y: number; w: number; hp: number; lag: number; kind: 0 | 1 | 2 | 3; mana?: number; level?: number; shield?: number; name?: string; team: 0 | 1; me?: boolean; stun?: number }
interface Txt { p: V3; v: V3; s: string; c: string; size: number; t: number; life: number; bold: boolean; stroke: string; pop: number }
interface Say { get: () => V3 | null; s: string; t: number; life: number; col: string }
export class Overlay {
  g: CanvasRenderingContext2D; w = 1; h = 1; dpr = 1; txt: Txt[] = []; says: Say[] = []; private v = new THREE.Vector3(); font = '"Alegreya Sans SC","Alegreya Sans",system-ui,sans-serif'; merge = new Map<string, Txt>(); showNumbers = true;
  constructor(public c: HTMLCanvasElement) { this.g = c.getContext('2d')!; }
  resize(w: number, h: number, dpr: number) { this.w = w; this.h = h; this.dpr = dpr; const W = Math.round(w * dpr), H = Math.round(h * dpr); if (this.c.width !== W || this.c.height !== H) { this.c.width = W; this.c.height = H; } }
  project(p: V3, cam: THREE.Camera): [number, number, number] { const v = this.v.set(p[0], p[1], p[2]).project(cam); return [(v.x * 0.5 + 0.5) * this.w, (-v.y * 0.5 + 0.5) * this.h, v.z]; }
  /** float a number/word. key merges rapid ticks into one growing number */
  text(p: V3, s: string, c: string, o: { size?: number; life?: number; bold?: boolean; key?: string; num?: number; up?: number; stroke?: string; slot?: string; pre?: string } = {}) {
    if (o.slot) { const i = this.txt.findIndex(q => (q as any).slot === o.slot); if (i >= 0) this.txt.splice(i, 1); }
    if (o.key && o.num !== undefined) { const m = this.merge.get(o.key); if (m && m.t < 0.45) { const n = (m as any).num + o.num; (m as any).num = n; m.s = (o.pre ?? '') + Math.round(n); m.t = Math.min(m.t, 0.12); m.pop = 1; m.size = Math.min(30, (o.size ?? 15) + Math.log2(1 + n / 40) * 2.2); return; } }
    if (this.txt.length > 110) this.txt.shift(); const t: Txt = { p: [p[0] + (Math.random() - 0.5) * 0.7, p[1], p[2]], v: [(Math.random() - 0.5) * 0.7, o.up ?? 2.2, 0], s, c, size: o.size ?? 15, t: 0, life: o.life ?? 0.85, bold: o.bold ?? true, stroke: o.stroke ?? 'rgba(10,6,14,.85)', pop: 1 }; (t as any).num = o.num; (t as any).slot = o.slot; if (o.slot) { t.p[0] = p[0]; t.v[0] = 0; } this.txt.push(t); if (o.key) this.merge.set(o.key, t);
  }
  say(get: () => V3 | null, s: string, col: string) { this.says = this.says.filter(q => q.col !== col); this.says.push({ get, s, t: 0, life: 1.5 + s.length * 0.045, col }); }
  begin() { const g = this.g; g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.clearRect(0, 0, this.w, this.h); }
  bar(b: Bar) {
    const g = this.g, h = b.kind === 3 ? 13 : b.kind === 2 ? 11 : b.kind === 1 ? 6 : 4, x = Math.round(b.x - b.w / 2), y = Math.round(b.y); if (x > this.w || x + b.w < 0 || y < -20 || y > this.h + 10) return;
    g.fillStyle = 'rgba(8,5,12,.82)'; g.fillRect(x - 1.5, y - 1.5, b.w + 3, h + 3 + (b.mana !== undefined ? 4 : 0)); const c = b.kind >= 2 ? (b.kind === 3 ? ['#ffae3d', '#c2410c'] : b.team === 0 ? ['#7fe08a', '#2f9a4a'] : ['#ff8a72', '#c2342b']) : b.team === 0 ? ['#8fb8ff', '#3f6fd0'] : ['#ff9a80', '#c8402f'];
    if (b.lag > b.hp) { g.fillStyle = 'rgba(255,240,210,.75)'; g.fillRect(x, y, b.w * b.lag, h); } const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, c[0]); gr.addColorStop(1, c[1]); g.fillStyle = gr; g.fillRect(x, y, b.w * Math.max(0, b.hp), h);
    if (b.shield) { g.fillStyle = 'rgba(235,245,255,.85)'; const sx = Math.min(1, b.hp + b.shield) ; g.fillRect(x + b.w * (sx - b.shield), y, b.w * b.shield, h * 0.55); }
    if (b.kind === 2) { g.fillStyle = 'rgba(8,5,12,.55)'; for (let i = 1; i < 5; i++) g.fillRect(x + (b.w * i) / 5, y, 1, h * 0.6); if (b.mana !== undefined) { g.fillStyle = '#4aa3ff'; g.fillRect(x, y + h + 1.5, b.w * b.mana, 2.5); } if (b.level) { g.beginPath(); g.arc(x - 9, y + h / 2 + 1, 10.5, 0, 7); g.fillStyle = b.me ? '#f2c24b' : '#d9d2c4'; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(8,5,12,.9)'; g.stroke(); g.fillStyle = '#17101c'; g.font = `800 12px ${this.font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(b.level), x - 9, y + h / 2 + 1.5); } }
    if (b.name) { g.font = `700 ${b.kind === 3 ? 15 : 12.5}px ${this.font}`; g.textAlign = 'center'; g.textBaseline = 'bottom'; g.lineWidth = 3; g.strokeStyle = 'rgba(8,5,12,.8)'; g.strokeText(b.name, b.x, y - 3); g.fillStyle = b.kind === 3 ? '#ffd9a0' : '#f3ead8'; g.fillText(b.name, b.x, y - 3); }
  }
  /** your champion is out of the picture: his face on the border, pointing the way */
  away(x: number, y: number, face: CanvasImageSource | null, hint: string) {
    const L = 62, T = this.h * 0.18, R = this.w - 62, B = this.h * 0.63; if (x > 22 && x < this.w - 22 && y > this.h * 0.11 && y < this.h * 0.8) return; const g = this.g, cx = this.w / 2, cy = (T + B) / 2, dx = x - cx, dy = y - cy, k = Math.min(1, Math.min(Math.abs((dx > 0 ? R - cx : cx - L) / (dx || 1e-6)), Math.abs((dy > 0 ? B - cy : cy - T) / (dy || 1e-6)))), px = cx + dx * k, py = cy + dy * k, a = Math.atan2(dy, dx), r = 23;
    g.save(); g.translate(px, py); g.rotate(a); g.beginPath(); g.moveTo(r + 17, 0); g.lineTo(r - 1, -11); g.lineTo(r - 1, 11); g.closePath(); g.fillStyle = '#ffd98a'; g.strokeStyle = 'rgba(20,10,6,.9)'; g.lineWidth = 3; g.stroke(); g.fill(); g.restore();
    g.save(); g.beginPath(); g.arc(px, py, r, 0, 7); g.fillStyle = '#2a1c14'; g.fill(); g.clip(); if (face) g.drawImage(face, px - r * 1.1, py - r * 1.05, r * 2.2, r * 2.2); g.restore(); g.beginPath(); g.arc(px, py, r, 0, 7); g.lineWidth = 5; g.strokeStyle = 'rgba(14,7,5,.9)'; g.stroke(); g.lineWidth = 2.5; g.strokeStyle = '#ffd98a'; g.stroke();
    if (hint) { g.font = `800 12px ${this.font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 3.5; g.strokeStyle = 'rgba(14,7,5,.9)'; g.strokeText(hint, px, py + r + 13); g.fillStyle = '#fff0cc'; g.fillText(hint, px, py + r + 13); }
  }
  end(dt: number, cam: THREE.Camera) {
    const g = this.g; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    for (let i = 0; i < this.txt.length; i++) { const t = this.txt[i]; t.t += dt; if (t.t >= t.life) { this.txt.splice(i--, 1); continue; } t.pop = Math.max(0, t.pop - dt * 7); t.v[1] -= dt * 1.6; t.p[0] += t.v[0] * dt; t.p[1] += t.v[1] * dt; const [x, y, z] = this.project(t.p, cam); if (z > 1 || x < -50 || x > this.w + 50 || y < -20 || y > this.h + 20) continue; const k = t.t / t.life; g.globalAlpha = k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1; const s = t.size * (1 + t.pop * 0.45); g.font = `${t.bold ? 800 : 600} ${s}px ${this.font}`; g.lineWidth = Math.max(2.5, s * 0.2); g.strokeStyle = t.stroke; g.strokeText(t.s, x, y); g.fillStyle = t.c; g.fillText(t.s, x, y); }
    for (let i = 0; i < this.says.length; i++) { const q = this.says[i]; q.t += dt; const p = q.get(); if (q.t >= q.life || !p) { this.says.splice(i--, 1); continue; } const [x0, y0, z] = this.project(p, cam); if (z > 1) continue; const k = Math.min(1, q.t / 0.14) * Math.min(1, (q.life - q.t) / 0.25); g.globalAlpha = k; g.font = `600 15px "Alegreya",Georgia,serif`; const lines: string[] = [], other: boolean[] = []; q.s.split(' - ').forEach((part, k) => { let l = ''; const put = () => { lines.push(l); other.push(k > 0); }; for (const w of part.split(' ')) { if (g.measureText(l + ' ' + w).width > 230 && l) { put(); l = w; } else l = l ? l + ' ' + w : w; } put(); }); const w = Math.max(...lines.map(s => g.measureText(s).width)) + 24, h = lines.length * 18 + 14, x = Math.max(w / 2 + 6, Math.min(this.w - w / 2 - 6, x0)), y = Math.max(h + 6, y0) - h / 2 - 12 + (1 - k) * 8; g.fillStyle = 'rgba(250,243,226,.96)'; g.strokeStyle = q.col; g.lineWidth = 2; g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, 9); g.fill(); g.stroke(); g.beginPath(); g.moveTo(x0 - 7, y + h / 2 - 0.5); g.lineTo(x0, y + h / 2 + 10); g.lineTo(x0 + 7, y + h / 2 - 0.5); g.closePath(); g.fillStyle = 'rgba(250,243,226,.96)'; g.fill(); lines.forEach((s, j) => { g.fillStyle = other[j] ? '#6a3fb0' : '#2a1c22'; g.font = `${other[j] ? 'italic ' : ''}600 15px "Alegreya",Georgia,serif`; g.fillText(s, x, y - h / 2 + 16 + j * 18); }); }
    g.globalAlpha = 1; if (this.merge.size > 60) this.merge.clear();
  }
}
