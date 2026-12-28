// No graphics card at work: the browser lets the processor draw. That is nearly always one switch in the browser's settings, so the menu says which one.
import type { Ctx } from './ctx';
import { el, ic, q, type Html } from './dom';

interface Way { name: string; url?: string; steps: string[] }
const SW = 'Use graphics acceleration when available', chromium = (name: string, scheme: string, page = 'settings/system'): Way => ({ name, url: `${scheme}://${page}`, steps: ['Open a new tab, paste this address and press Enter:', `Turn on <b>${SW}</b>. Is it on already? Turn it off and on once.`, `Press <b>Relaunch</b> and come back to the Vale.`] });
/** the player's browser, by what it says about itself */
export function way(ua = navigator.userAgent, app = false): Way {
  if (app) return { name: '', steps: ['Install the newest driver for your graphics card, from NVIDIA, AMD or Intel.', 'Restart the PC.'] };
  if (/OPR\/|OPX\//.test(ua)) return chromium('Opera', 'opera'); if (/Edg\//.test(ua)) return chromium('Edge', 'edge', 'settings/system/manageSystem'); if ((navigator as { brave?: unknown }).brave) return chromium('Brave', 'brave');
  if (/Firefox\//.test(ua)) return { name: 'Firefox', url: 'about:preferences', steps: ['Open a new tab, paste this address and press Enter:', 'Type <b>performance</b> into the search box there. Untick the recommended settings, then tick <b>hardware acceleration</b>.', 'Restart Firefox and come back to the Vale.'] };
  if (/Chrome\//.test(ua)) return chromium('Chrome', 'chrome'); return { name: '', steps: ['Open the settings of your browser and search for <b>acceleration</b>.', 'Turn on graphics or hardware acceleration.', 'Restart the browser and come back to the Vale.'] };
}
export function wakeHtml(app: boolean): string {
  const w = way(undefined, app); return `<div class="wk"><p>Right now ${app ? 'the game' : w.name || 'your browser'} draws every picture with the processor, and your graphics card does nothing. The game runs that way, but plainer and at 30 pictures a second, and your PC works far harder than it has to.</p><ol>${w.steps.map((s, i) => `<li><b>${i + 1}</b><span>${s}${!i && w.url ? `<span class="ad"><code>${w.url}</code><button class="btn cpa">Copy</button></span>` : ''}</span></li>`).join('')}</ol><p class="hint">${app ? 'Laptops: plug in the charger as well. On battery Windows may switch the fast graphics chip off.' : `${w.name === 'Chrome' ? 'A different browser? Search its settings for “acceleration”. ' : ''}Still the same afterwards? Then the driver is missing or too old. Install the newest one from NVIDIA, AMD or Intel and restart the PC.`}</p></div>`;
}
/** the browser gives no 3D picture at all: the same switch, on a page of its own */
export function darkHtml(app: boolean): string {
  const w = way(undefined, app), li = w.steps.map((s, i) => `<li>${s}${!i && w.url ? `<br><code>${w.url}</code>` : ''}</li>`).join(''); return `<div class="dark"><h1>No picture</h1><p>Hero Line Wars draws in 3D (WebGL 2), and ${app ? 'this PC offers no 3D graphics right now' : (w.name || 'your browser') + ' has 3D graphics switched off'}. This usually helps:</p><ol>${li}</ol><p>${app ? 'Laptops: plug in the charger as well.' : 'Still nothing? Install the newest driver for your graphics card from NVIDIA, AMD or Intel, or try another browser.'}</p></div>`;
}
export function wireWake(n: Html, c: Ctx, app: boolean) {
  const b = n.querySelector<HTMLElement>('.cpa'), t = way(undefined, app).url ?? ''; b?.addEventListener('click', () => { c.sfx('click'); const done = () => { b.textContent = 'Copied'; }, by = () => { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); try { document.execCommand('copy'); done(); } catch { b.textContent = 'Not allowed here'; } a.remove(); }; navigator.clipboard?.writeText(t).then(done).catch(by) ?? by(); });
}
/** the strip in the main menu */
export function wakeStrip(open: () => void): Html { const s = el('wake', `${ic('bolt')}<p><b>Your graphics card is asleep.</b> Your processor draws the whole game instead. It runs, but plainer, and your PC works much too hard.</p><button class="btn">How to fix it</button>`); q(s, '.btn').addEventListener('click', open); return s; }
