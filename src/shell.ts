// The window around the game: a browser tab, or our own desktop program (desktop/), which offers itself as window.hlwApp.
interface App { full(on: boolean): void; isFull(): boolean; quit(): void }
const app = (window as unknown as { hlwApp?: App }).hlwApp, doc = document as Document & { webkitFullscreenElement?: Element };
/** keys a browser would otherwise keep for itself in full screen (Ctrl+W closes the tab, Esc leaves full screen). Alt+Tab and the Windows key stay with Windows */
const KEYS = ['Escape', 'Tab', 'Space', ...[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(k => 'Key' + k), ...[...'0123456789'].map(k => 'Digit' + k)];
export const frame = {
  app: !!app, can: !!app || !!document.fullscreenEnabled,
  full: () => (app ? app.isFull() : !!doc.fullscreenElement),
  set(on: boolean) {
    if (app) { app.full(on); return; } if (on === !!doc.fullscreenElement) return; const kb = (navigator as unknown as { keyboard?: { lock?(k: string[]): Promise<void>; unlock?(): void } }).keyboard;
    if (on) document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => kb?.lock?.(KEYS)).catch(() => { /* the browser said no: nothing changes */ }); else { kb?.unlock?.(); void document.exitFullscreen().catch(() => {}); }
  },
  quit() { app?.quit(); },
};
// F11 as well: the browser's own full screen would leave it Esc and Ctrl+W. If the window already fills the screen that way, F11 stays with the browser, so it also leads out again
if (!app && document.fullscreenEnabled) addEventListener('keydown', e => { if (e.key !== 'F11' || e.repeat || (!doc.fullscreenElement && innerHeight >= screen.height)) return; e.preventDefault(); frame.set(!frame.full()); }, true);
