// The voice of the first battle (src/lesson.ts decides what it says): one line on top, one thing lit up, an arrow that points at it. Whoever knows the way can skip a step or leave.
import type { Task } from '../lesson';
import type { Ctx } from './ctx';
import { el, ic, q, type Html } from './dom';

export class Guide {
  private box = el('guide off', '<div class="gd"><b class="gt"></b><p class="gs"></p><div class="gn"><span class="gp"></span><button class="gk">Skip</button><button class="gl">Leave</button></div></div>'); private halo = el('halo gh'); private ptr = el('gptr', ic('down')); private sig = ''; private on = ''; private rt = 0;
  constructor(private c: Ctx, private go: { skip(): void; leave(): void }) { c.root.append(this.halo, this.ptr, this.box); q(this.box, '.gk').addEventListener('click', () => { c.sfx('click'); this.go.skip(); }); q(this.box, '.gl').addEventListener('click', () => { c.sfx('click'); this.go.leave(); }); }
  hide() { this.box.classList.add('off'); this.sig = ''; this.light(''); }
  /** the player's own keys in the words. On a touch screen there are none, so the words name the thing instead */
  private words(s: string): string {
    const c = this.c, K = c.keys(), T = c.touch, wasd = c.host.settings.controls === 'wasd', k = (x: string) => `<kbd>${x}</kbd>`; return s.replace(/\{(\w+?)(\d?)\}/g, (_m, w: string, n: string) => ({
      walk: T ? 'Tap the light to walk there' : wasd ? `Walk with ${'WASD'.split('').map(k).join('')}` : 'Right-click the light to walk there', walklate: T ? 'Tap the road where the light stands.' : wasd ? 'Hold a key to keep walking.' : 'The right mouse button, on the ground.', attack: T ? 'Tap a monster to attack it' : wasd ? 'Click a monster to attack it' : 'Right-click a monster to attack it',
      learn: T ? 'tap it' : k(K.learn[+n]), ab: T ? 'the lit picture' : k(K.ab[+n]), recall: T ? 'the lit picture' : k(K.recall), send: T ? 'the monsters' : `${k('1')} to ${k('4')}`, peek: T ? 'the eye' : k('Tab'), forge: T ? 'the anvil' : k('G'), keep: T ? 'Keep II' : k('K') }[w] ?? '')).replace(', or press tap it', '').replace('Press tap it. ', '').replace(/^(.)/, x => x.toUpperCase());
  }
  /** the HUD moved or changed its size */ relayout() { this.rt = 0; }
  tick(t: Task | null, dt: number) {
    if (!t) { if (this.sig) this.hide(); return; } const sig = [t.id, t.title, t.sub, t.done, t.n].join('|');
    if (sig !== this.sig) {
      const b = this.box, news = this.sig.split('|')[0] !== t.id, praise = t.done && !this.sig.includes('|true|'); this.sig = sig; b.classList.remove('off'); b.classList.toggle('ok', t.done); q(b, '.gt').innerHTML = `${t.done ? ic('check') : ''}<span>${this.words(t.title)}</span>`; q(b, '.gs').innerHTML = this.words(t.sub); q(b, '.gp').innerHTML = Array.from({ length: t.of }, (_, i) => `<i class="${i < t.n || (i === t.n && t.done) ? 'd' : i === t.n ? 'n' : ''}"></i>`).join('');
      if (news) { const d = q(b, '.gd'); d.classList.remove('pop'); void d.clientWidth; d.classList.add('pop'); this.c.sfx('tip'); } if (praise) this.c.sfx('rankup');
    }
    if ((this.rt -= dt) <= 0 || t.at !== this.on) { this.rt = 0.25; this.light(t.at); }
  }
  private light(at: string) {
    const n = at ? this.c.root.querySelector<Html>(at) : null, r = n?.getClientRects().length ? n.getBoundingClientRect() : null, on = !!r && r.width > 4, p = this.ptr, h = this.halo; if (at !== this.on) { this.on = at; h.classList.remove('on'); p.classList.remove('on'); void h.clientWidth; } if (!r || !on) { h.classList.remove('on'); p.classList.remove('on'); return; }
    Object.assign(h.style, { width: `${r.width}px`, height: `${r.height}px`, transform: `translate(${r.left}px,${r.top}px)` }); const under = r.top < innerHeight * 0.3; p.style.transform = `translate(${Math.round(r.left + r.width / 2)}px,${Math.round(under ? r.bottom + 6 : r.top - 6)}px)`; p.classList.toggle('up', under); h.classList.add('on'); p.classList.add('on');
  }
}
