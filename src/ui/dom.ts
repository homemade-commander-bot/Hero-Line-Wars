// Small DOM kit: cached writers (touch the page only when a value changes), glyphs, pictures from the host, tooltips.
import type { Host } from './host';

export type Html = HTMLElement;
export function el<K extends keyof HTMLElementTagNameMap = 'div'>(cls = '', html = '', tag: K = 'div' as K, ...kids: (Node | null | undefined)[]): HTMLElementTagNameMap[K] { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; for (const k of kids) if (k) e.append(k); return e; }
export const q = <T extends Element = HTMLElement>(r: Element, s: string) => r.querySelector(s) as unknown as T;
export const txt = (n: Element) => { let v: unknown; return (s: string | number) => { if (s !== v) { v = s; n.textContent = String(s); } }; };
export const html = (n: Element) => { let v = '\0'; return (s: string) => { if (s !== v) { v = s; n.innerHTML = s; } }; };
export const cls = (n: Element, c: string) => { let v: boolean | null = null; return (on: boolean) => { if (on !== v) { v = on; n.classList.toggle(c, on); } }; };
export const sty = (n: HTMLElement | SVGElement, p: string) => { let v: unknown; return (s: string | number) => { if (s !== v) { v = s; n.style.setProperty(p, String(s)); } }; };
/** transform: scaleX with 1/500 steps */
export const bar = (n: HTMLElement) => { let v = -1; return (f: number) => { const k = Math.round(Math.max(0, Math.min(1, f)) * 500) / 500; if (k !== v) { v = k; n.style.transform = `scaleX(${k})`; } }; };
export const store = { get(k: string, d = ''): string { try { return localStorage.getItem('hlw1.' + k) ?? d; } catch { return d; } }, set(k: string, v: string) { try { localStorage.setItem('hlw1.' + k, v); } catch { /* private mode */ } } };
export const mmss = (s: number) => { s = Math.max(0, Math.floor(s)); return `${(s / 60) | 0}:${String(s % 60).padStart(2, '0')}`; };
export const roman = (n: number) => ['', 'I', 'II', 'III', 'IV', 'V'][n] ?? String(n);
export const num = (n: number, d = 0) => { const r = d ? Math.round(n * 10 ** d) / 10 ** d : Math.round(n); return r >= 10000 ? r.toLocaleString('en-US') : String(r); };
export const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

// ------------------------------------------------------------------ glyphs: 24 x 24, one colour, drawn to stay crisp at 14 px
const G: Record<string, string> = {
  sword: 'M20.8 2.6 21.4 3.2 20.6 7.2 11.7 16.1 8.1 12.5 16.8 3.4zM6.6 11.4l6 6-1.5 1.5-2-2-3.4 3.4a1.9 1.9 0 1 1-2-2l3.4-3.4-2-2z',
  shield: 'M12 2.2c2.6 1.7 5.3 2.4 8.4 2.4.3 8.200-2.300 13.900-8.400 17.200C5.900 18.500 3.300 12.800 3.600 4.600c3.100 0 5.800-.7 8.400-2.400zM12 5v13.700c-3.700-2.400-5.500-6-5.700-11.500C8.500 7 10.300 6.300 12 5z',
  spell: 'M12 1.800l2.300 7.100 7.100 3.100-7.100 3.100L12 22.200 9.700 15.100 2.600 12l7.100-3.100zM19.300 2.200l.8 2.300 2.300.8-2.300.8-.8 2.300-.8-2.300-2.300-.8 2.300-.8z',
  boot: 'M7 2.500h7.200l-.6 8.400 6 3.500c1.100.7 1.700 1.700 1.700 3.100v2H5.200V15zM5.200 20.700h16.100v1.300H5.200zM1.500 6.200h4v1.500h-4zM2.500 9.700h2.800v1.500H2.500z',
  heart: 'M12 21C6 16.800 2.500 13.300 2.500 8.900 2.500 5.900 4.700 4 7.100 4 9.100 4 10.900 5 12 6.900 13.100 5 14.900 4 16.900 4c2.400 0 4.600 1.900 4.600 4.900 0 4.400-3.500 7.900-9.500 12.100z',
  drop: 'M12 2c3.900 5 6.300 8.600 6.300 12.200A6.300 6.300 0 0 1 12 21.500a6.300 6.300 0 0 1-6.300-7.300C5.700 10.600 8.100 7 12 2z',
  skull: 'M12 2.500c5.200 0 8.500 3.500 8.500 8.200 0 3-1.300 5-3.300 6.300v3.500c0 .600-.4 1-1 1h-1.700v-2.300h-1.500v2.300h-2v-2.300H9.500v2.300H7.800c-.6 0-1-.4-1-1V17c-2-1.300-3.300-3.300-3.300-6.300C3.500 6 6.800 2.500 12 2.500zM8.300 9.300a2.200 2.200 0 1 0 0 4.400 2.200 2.200 0 0 0 0-4.400zm7.400 0a2.200 2.200 0 1 0 0 4.400 2.200 2.200 0 0 0 0-4.400zM12 13.800l-1.300 2.400h2.600z',
  eye: 'M12 5c5 0 8.700 3.300 10.500 7-1.800 3.700-5.500 7-10.500 7S3.300 15.700 1.500 12C3.300 8.300 7 5 12 5zm0 2.700a4.300 4.300 0 1 0 0 8.600 4.300 4.300 0 0 0 0-8.600zm0 2.300a2 2 0 1 1 0 4 2 2 0 0 1 0-4z',
  gear: 'M10.200 1.800h3.600l.5 3 1.900.8 2.500-1.800 2.500 2.500-1.800 2.500.8 1.900 3 .5v3.600l-3 .5-.8 1.900 1.800 2.500-2.500 2.500-2.500-1.800-1.900.8-.5 3h-3.600l-.5-3-1.900-.8-2.500 1.800-2.500-2.500 1.800-2.500-.8-1.900-3-.5v-3.600l3-.5.8-1.900-1.800-2.500 2.500-2.500 2.500 1.800 1.900-.8zM12 8.200a3.800 3.800 0 1 0 0 7.600 3.800 3.800 0 0 0 0-7.600z',
  lock: 'M7 10V7.500a5 5 0 0 1 10 0V10h1.500c.6 0 1 .4 1 1v10H4.500V11c0-.6.4-1 1-1zm2.300 0h5.400V7.500a2.700 2.700 0 0 0-5.400 0zM12 13a1.700 1.700 0 0 0-.9 3.200V18.500h1.800v-2.300A1.700 1.700 0 0 0 12 13z',
  plus: 'M9.700 3h4.600v6.700H21v4.600h-6.700V21H9.700v-6.700H3V9.700h6.700z', check: 'M4 12.800 6.800 9.700l3.700 3.600L17.700 5 20.500 7.700 10.600 19.200z', close: 'M5 7.200 7.200 5 12 9.800 16.800 5 19 7.200 14.200 12l4.800 4.800-2.200 2.200-4.800-4.800L7.200 19 5 16.800 9.800 12z',
  search: 'M10.200 3a7.200 7.200 0 0 1 5.700 11.600l5 5-2 2-5-5A7.200 7.200 0 1 1 10.200 3zm0 2.700a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9z',
  swords: 'M2.500 2.500h3.800l6 7.100-1.700 1.900-8.100-7.300zM21.500 2.500v1.700l-9.900 9.700 2.300 2.300-1.300 1.300-1.900-1.900-4.900 5.600a2 2 0 1 1-2.400-2.400l5.600-4.900-1.900-1.900 1.300-1.300 2 2 9.300-10.200zM13.900 13.600l1.900-1.700.7.600 1.300-1.300 1.300 1.300-1.300 1.300 3.900 3.500a2 2 0 1 1-2.400 2.400l-3.500-3.900-1.300 1.300-1.300-1.300 1.300-1.300z',
  keep: 'M3 2.500h3v2.200h2.500V2.500h7v2.200H18V2.500h3v7l-2 2v7.300l2 2.700H3l2-2.700v-7.300l-2-2zM12 13.200a2.700 2.700 0 0 0-2.700 2.700v5.600h5.400v-5.600a2.700 2.700 0 0 0-2.700-2.700z',
  anvil: 'M7.500 5H22v2.600c-3.300.300-5.600 1.900-6 4.800l1.700 3.100H19V19H6.500v-3.500h1.300l1.700-2.700C5.500 12.600 2.700 10.500 2 6.500h5.500zM5.500 20.200h14.500V22H5.500z',
  banner: 'M4 1.800h2v20.400H4zM7.200 3.500h13.300l-3 5 3 5H7.200zM10.500 5.700v5.600h1.700V9.400h1.900v1.900h1.700V5.700h-1.700v2h-1.900v-2z',
  recall: 'M12 2 22 10.500l-1.500 1.700-1.300-1.100V20H4.800v-8.900l-1.300 1.100L2 10.500zm0 7-4.200 4.300h2.700v4h3v-4h2.700z',
  crown: 'M2.500 6.500l4.700 4.200L12 3.500l4.800 7.200 4.700-4.200-2 11.500h-15zM4.500 19.300h15v2.200h-15z', star: 'M12 1.800l3 6.700 7.200.8-5.400 4.900 1.500 7.200L12 17.700l-6.300 3.700 1.500-7.200L1.800 9.300 9 8.500z', bolt: 'M14.500 1.500 4.500 13.500h6l-2 9 11-13h-6.300z',
  bow: 'M4.200 3.500C13 3.800 20.200 11 20.500 19.800l-1.800.700C18 12.500 11.500 6 3.500 5.300zM3 18.900 14.900 7 12.800 6.500l7.700-3-3 7.700-.5-2.100L5.100 21z',
  grub: 'M5.500 9a4 4 0 0 1 6-3 4.500 4.500 0 0 1 7.200 2.500A4.200 4.200 0 0 1 21 16.500c-1.500 1.900-4 1.500-5 .800-1.300 1.200-3.600 1.400-5 .2-1.700 1-4 .6-5-.8A4.200 4.200 0 0 1 5.500 9zm2 1.500a1.300 1.300 0 1 0 0 2.600 1.300 1.300 0 0 0 0-2.600zM4.500 3l2.600 3.300-1.500 1.200L3 4.200z',
  horn: 'M3 9.500C9 9.300 14.500 7 18 2.500l3.500 14c-4.500-2-9-2.500-13-1.800L9 20H6l-1.200-5.500A2.500 2.500 0 0 1 3 9.500z', clock: 'M12 2.200a9.800 9.800 0 1 1 0 19.600 9.800 9.800 0 0 1 0-19.600zm0 2.500a7.300 7.300 0 1 0 0 14.600 7.300 7.300 0 0 0 0-14.600zm-1.100 2.300h2.200v4.600l3.200 2.400-1.300 1.700-4.100-3z',
  screen: 'M3 3h7v2.6H5.6V10H3zM14 3h7v7h-2.6V5.6H14zM3 14h2.6v4.4H10V21H3zM18.4 14H21v7h-7v-2.6h4.4z',
  roam: 'M12 1.500l4 4.800h-2.600v4.300h4.300V8l4.800 4-4.800 4v-2.600h-4.300v4.300H16l-4 4.800-4-4.800h2.600v-4.300H6.300V16l-4.800-4 4.800-4v2.600h4.300V6.300H8z',
  sun: 'M12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM10.9 1.5h2.2V5h-2.2zM10.9 19h2.2v3.5h-2.2zM1.5 10.9H5v2.2H1.5zM19 10.9h3.5v2.2H19zM4.2 2.7l2.7 2.7-1.5 1.5-2.7-2.7zM19.8 2.7l1.5 1.5-2.7 2.7-1.5-1.5zM5.4 17.1l1.5 1.5-2.7 2.7-1.5-1.5zM18.6 17.1l2.7 2.7-1.5 1.5-2.7-2.7z', moon: 'M13.6 2.4a9.7 9.7 0 1 0 8 12.2A8 8 0 0 1 13.6 2.4zM18.5 3l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z', storm: 'M7 14.5a4.5 4.5 0 0 1-.4-9A6 6 0 0 1 18 6.8a3.9 3.9 0 0 1 .3 7.7zM12.5 15.8 9 19.7h2.5l-1 3.3 4.4-4.7h-2.6l1.4-2.5zM6.3 16l1.6.5-1.3 3.8-1.6-.5zM17.3 16l1.6.5-1.3 3.8-1.6-.5z',
  snow: 'M11 1.6L13 1.6L13 3.6L14.6 2.4L15.8 4L13 6.2L13 10.3L12 10.9L11 10.3L11 6.2L8.2 4L9.4 2.4L11 3.6zM20.5 5.9L21.5 7.7L19.8 8.7L21.6 9.5L20.8 11.3L17.5 10L14 12L13 11.4L13 10.3L16.5 8.2L17 4.7L19 4.9L18.8 6.9zM21.5 16.3L20.5 18.1L18.8 17.1L19 19.1L17 19.3L16.5 15.8L13 13.7L13 12.5L14 12L17.5 14L20.8 12.7L21.6 14.5L19.8 15.3zM13 22.4L11 22.4L11 20.4L9.4 21.6L8.2 20L11 17.8L11 13.7L12 13.1L13 13.7L13 17.8L15.8 20L14.6 21.6L13 20.4zM3.5 18.1L2.5 16.3L4.2 15.3L2.4 14.5L3.2 12.7L6.5 14L10 12L11 12.6L11 13.7L7.5 15.8L7 19.3L5 19.1L5.2 17.1zM2.5 7.7L3.5 5.9L5.2 6.9L5 4.9L7 4.7L7.5 8.2L11 10.3L11 11.4L10 12L6.5 10L3.2 11.3L2.4 9.5L4.2 8.7z',
  play: 'M6 3.500 20.500 12 6 20.500z', pause: 'M5.500 4h4.500v16H5.500zM14 4h4.500v16H14z', flag: 'M4.500 2h2v20h-2zM7.500 3.500c4-1.500 6 1.500 12 0v10c-6 1.500-8-1.500-12 0z', dice: 'M12 1.500 21.500 6.800v10.400L12 22.500 2.500 17.200V6.800zM12 5.200a2 1.400 0 1 0 0 2.800 2 1.400 0 0 0 0-2.800zM6.200 11.500a1.300 1.700 0 1 0 0 3.400 1.300 1.700 0 0 0 0-3.400zm9 .5a1.200 1.500 0 1 0 0 3 1.200 1.500 0 0 0 0-3zm3.400 2.200a1.200 1.500 0 1 0 0 3 1.200 1.500 0 0 0 0-3z',
  book: 'M2.500 4c3.500-.8 6.700-.4 9.500 1.200C14.800 3.600 18 3.200 21.500 4v15c-3.500-.7-6.700-.3-9.500 1.300-2.800-1.600-6-2-9.500-1.300zM5 6.300v10.300c2-.2 4 .1 5.900.800V7.200C9 6.400 7 6.100 5 6.300zm14 0c-2-.2-4 .1-5.900.9v10.200c1.900-.7 3.900-1 5.900-.800z',
  right: 'M8 4l8 8-8 8-2.200-2.200L11.600 12 5.800 6.200z', left: 'M16 4l2.200 2.200L12.400 12l5.800 5.800L16 20l-8-8z', up: 'M12 3l9 10.500h-5.500V21h-7v-7.500H3z', down: 'M12 21 3 10.500h5.500V3h7v7.500H21z', hour: 'M5 2h14v2.500h-1.200c0 3.500-1.500 5.500-3.800 7.500 2.300 2 3.800 4 3.800 7.500H19V22H5v-2.500h1.200c0-3.500 1.500-5.500 3.800-7.500-2.300-2-3.800-4-3.800-7.500H5z',
  target: 'M10.900 1.500h2.200v2.400a8.200 8.200 0 0 1 7 7h2.400v2.200h-2.400a8.200 8.200 0 0 1-7 7v2.400h-2.200v-2.400a8.200 8.200 0 0 1-7-7H1.500v-2.200h2.400a8.200 8.200 0 0 1 7-7zM12 6.200a5.800 5.800 0 1 0 0 11.600 5.800 5.800 0 0 0 0-11.600zM12 9.500a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5z', wing: 'M2 5c5.500 0 10 1.500 12.500 4.500C16.500 7.500 19 6.500 22 6.500c-.5 6.500-4 11.500-9.500 12.500 1-1.500 1.300-2.700 1.200-3.900C11 17 8 17 5.500 15.500c1.700-.3 3-.9 3.900-1.800C6 13 3.500 10.500 2 5z',
  hammer: 'M11 2.500 20.500 5l1 4.500-3 .800-2-1.300-2.300 2.300-2.800-2.800 1.300-1.300L9.500 5zM10.600 9.800l2.800 2.800-8.300 8.900a2 2 0 1 1-2.800-2.800z', speed: 'M3 4.500 11 12l-8 7.500zM12 4.500 20.500 12 12 19.500z', menu: 'M3 5h18v3H3zM3 10.500h18v3H3zM3 16h18v3H3z', drum: 'M12 3.500c5 0 9 1.600 9 3.800v9.400c0 2.200-4 3.800-9 3.800s-9-1.600-9-3.800V7.300c0-2.200 4-3.800 9-3.800zm0 1.800c-4 0-7 1-7 2s3 2 7 2 7-1 7-2-3-2-7-2zM5 10.200v2.200l3.200 5.400 2.300.4L5.900 10.700zm14 0-.9.5-4.600 7.500 2.300-.4 3.200-5.400zm-9.600 1.300 2.600 4.600 2.600-4.600c-1.700.2-3.500.2-5.200 0z',
};
export const ic = (n: string, c = '') => `<svg class="g ${c}" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${G[n] ?? G.star}"/></svg>`;
export const coin = '<svg class="g coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12.600" r="10.400" fill="#6b3d08"/><circle cx="12" cy="11.600" r="10.200" fill="#d8931c"/><circle cx="12" cy="11.600" r="8" fill="#ffd14a"/><path d="M12 5.200l5 6.400-5 6.400-5-6.400z" fill="#c67f12"/><path d="M12 5.200l5 6.400h-10z" fill="#fff0b4"/></svg>';
export const gold = (n: number | string, c = '') => `<span class="gold ${c}">${coin}${n}</span>`;
export const key = (k: string) => `<kbd>${k}</kbd>`;

// ------------------------------------------------------------------ pictures
const pics = new Map<string, string>();
/** css url of a host picture; cached, so one picture is one bitmap */
export function pic(host: Host, kind: 'icon' | 'bust' | 'full', id: string): string { const k = kind + id; let u = pics.get(k); if (!u) { const c = kind === 'icon' ? host.icon(id) : host.thumb(id, kind); u = `url(${c.toDataURL()})`; pics.set(k, u); } return u; }
export const img = (host: Host, kind: 'icon' | 'bust' | 'full', id: string, c = '') => `<i class="pic ${c}" style="background-image:${pic(host, kind, id)}"></i>`;

// ------------------------------------------------------------------ tooltips: one parchment slip, filled when it is needed
export type Place = 'up' | 'down' | 'left' | 'right';
export class Tips {
  box: HTMLElement; private cur: HTMLElement | null = null; private map = new WeakMap<Element, { f: () => string; p: Place; w?: string }>(); private last = ''; private t = 0; private press = 0;
  constructor(public root: HTMLElement) {
    this.box = el('tip parch'); root.append(this.box);
    root.addEventListener('pointerover', e => { if (e.pointerType === 'touch') return; const n = this.find(e.target as Element); if (n !== this.cur) n ? this.show(n) : this.hide(); });
    root.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') return; const n = this.find(e.target as Element); clearTimeout(this.press); if (n) this.press = window.setTimeout(() => this.show(n), 380); else this.hide(); });
    root.addEventListener('pointerup', e => { if (e.pointerType === 'touch') { clearTimeout(this.press); setTimeout(() => this.hide(), 1800); } });
    root.addEventListener('pointerleave', () => this.hide()); document.addEventListener('pointerover', e => { if (this.cur && !root.contains(e.target as Node)) this.hide(); });
  }
  private find(n: Element | null): HTMLElement | null { while (n && n !== this.root) { if (this.map.has(n)) return n as HTMLElement; n = n.parentElement; } return null; }
  on(n: HTMLElement, f: () => string, p: Place = 'up', w = '') { this.map.set(n, { f, p, w }); return n; }
  show(n: HTMLElement) { const m = this.map.get(n)!, s = m.f(); this.cur = n; if (!s) { this.hide(); return; } this.box.style.width = m.w ? `max(${m.w}, 232px)` : ''; this.box.innerHTML = s; this.last = s; this.place(n, m.p); this.box.classList.add('on'); }
  private place(n: HTMLElement, p: Place) { const o = n.getBoundingClientRect(), up = p === 'up' && !this.root.classList.contains('small'), pan = up ? n.closest('.chest')?.getBoundingClientRect() : n.closest('.muster')?.getBoundingClientRect(); if (pan && !up) p = 'left'; const r = pan ? (up ? new DOMRect(o.left, pan.top, o.width, pan.height) : new DOMRect(pan.left, o.top, pan.width, o.height)) : o, b = this.box, // clear of the whole war chest, not on top of its other tiles
      w = b.offsetWidth, h = b.offsetHeight, W = innerWidth, H = innerHeight, g = 9; let x = 0, y = 0; if (p === 'up' && r.top - h - g < 4) p = 'down'; if (p === 'down' && r.bottom + h + g > H - 4) p = r.top - h - g > 4 ? 'up' : 'right'; if (p === 'left' && r.left - w - g < 4) p = 'right'; if (p === 'right' && r.right + w + g > W - 4) p = 'left'; if (p === 'up' || p === 'down') { x = r.left + r.width / 2 - w / 2; y = p === 'up' ? r.top - h - g : r.bottom + g; } else { x = p === 'left' ? r.left - w - g : r.right + g; y = r.top + r.height / 2 - h / 2; if (pan) y = Math.max(y, pan.top); } b.style.transform = `translate(${Math.round(Math.max(5, Math.min(W - w - 5, x)))}px,${Math.round(Math.max(5, Math.min(H - h - 5, y)))}px)`; }
  hide() { if (!this.cur) return; this.cur = null; this.box.classList.remove('on'); }
  /** live numbers: refreshed four times a second while open */
  tick(dt: number) { if (!this.cur) return; this.t += dt; if (this.t < 0.25) return; this.t = 0; if (!this.cur.isConnected) { this.hide(); return; } const m = this.map.get(this.cur)!, s = m.f(); if (s !== this.last) { if (!s) return this.hide(); this.last = s; this.box.innerHTML = s; this.place(this.cur, m.p); } }
}
