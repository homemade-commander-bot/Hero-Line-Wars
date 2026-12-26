// Hero Line Wars as a program of its own. It shows the built game (game/ inside the package, ../dist while developing) in one window:
// no address bar, no tabs, no browser shortcuts, no internet.
const { app, BrowserWindow, Menu, ipcMain, protocol, session } = require('electron');
const fs = require('node:fs'), path = require('node:path');

const GAME = [path.join(__dirname, 'game'), path.join(__dirname, '..', 'dist')].find(d => fs.existsSync(path.join(d, 'index.html')));
const HOME = 'hlw://game/', TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const CSP = "default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data: blob:; connect-src 'self' data: blob:; worker-src 'self' blob:";

app.setName('Hero Line Wars');
app.commandLine.appendSwitch('force_high_performance_gpu');                      // laptops with two graphics chips: take the strong one
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');     // music in the menu, before the first click
app.commandLine.appendSwitch('disable-pinch'); app.commandLine.appendSwitch('disable-background-networking'); app.commandLine.appendSwitch('disable-component-update');
protocol.registerSchemesAsPrivileged([{ scheme: 'hlw', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, codeCache: true } }]);
if (process.platform === 'win32') app.setAppUserModelId('hero-line-wars');

// the window comes back the way it was left; the very first time it fills the screen, like any game
const keep = () => path.join(app.getPath('userData'), 'window.json');
const load = () => { try { return JSON.parse(fs.readFileSync(keep(), 'utf8')); } catch { return {}; } };
let win = null, state = { full: true, max: false, w: 1600, h: 900 };
const save = () => { if (!win || win.isDestroyed()) return; const full = win.isFullScreen(), b = win.getNormalBounds(); state = { full, max: win.isMaximized(), w: b.width, h: b.height, x: b.x, y: b.y }; try { fs.writeFileSync(keep(), JSON.stringify(state)); } catch { /* not worth a message */ } };

function open() {
  state = { ...state, ...load() }; const { screen } = require('electron'), seen = Number.isFinite(state.x) && screen.getAllDisplays().some(d => state.x < d.bounds.x + d.bounds.width - 80 && state.x + state.w > d.bounds.x + 80 && state.y >= d.bounds.y - 10 && state.y < d.bounds.y + d.bounds.height - 80);
  win = new BrowserWindow({
    width: Math.max(700, state.w), height: Math.max(500, state.h), ...(seen ? { x: state.x, y: state.y } : {}), minWidth: 640, minHeight: 480, fullscreen: state.full, show: false, backgroundColor: '#120d14', title: 'Hero Line Wars', autoHideMenuBar: true,
    icon: fs.existsSync(path.join(__dirname, 'icon.png')) ? path.join(__dirname, 'icon.png') : undefined,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false, webviewTag: false, spellcheck: false, devTools: process.argv.includes('--dev') },
  });
  if (state.max && !state.full) win.maximize(); win.once('ready-to-show', () => { win.show(); win.focus(); });
  const tell = () => { if (win && !win.isDestroyed()) win.webContents.send('full', win.isFullScreen()); }; win.on('enter-full-screen', tell); win.on('leave-full-screen', tell); win.on('close', save); win.on('closed', () => { win = null; });
  const page = win.webContents; page.on('before-input-event', (e, k) => { if (k.type === 'keyDown' && !k.isAutoRepeat && (k.key === 'F11' || (k.alt && k.key === 'Enter'))) { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
  page.setWindowOpenHandler(() => ({ action: 'deny' })); page.on('will-navigate', (e, to) => { if (!String(to).startsWith(HOME)) e.preventDefault(); });
  page.on('render-process-gone', (_e, d) => { if (d.reason !== 'clean-exit' && win && !win.isDestroyed()) page.reload(); }); // the picture process died: start the game again instead of leaving a white window
  if (process.argv.includes('--dev')) page.openDevTools({ mode: 'detach' }); void win.loadURL(HOME + 'index.html');
}

if (!app.requestSingleInstanceLock()) app.quit(); else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  ipcMain.on('full?', e => { e.returnValue = !!win && win.isFullScreen(); }); ipcMain.on('full', (_e, on) => win?.setFullScreen(!!on)); ipcMain.on('quit', () => app.quit());
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null); // with the menu go Ctrl+W, Ctrl+R, Ctrl+plus and all the others
    protocol.handle('hlw', async r => { const p = decodeURIComponent(new URL(r.url).pathname), f = path.normalize(path.join(GAME, p === '/' ? 'index.html' : p)); if (f !== GAME && !f.startsWith(GAME + path.sep)) return new Response('', { status: 403 }); try { const b = await fs.promises.readFile(f); return new Response(b, { headers: { 'content-type': TYPE[path.extname(f)] ?? 'application/octet-stream', 'content-security-policy': CSP, 'x-content-type-options': 'nosniff' } }); } catch { return new Response('', { status: 404 }); } });
    const s = session.defaultSession; s.setSpellCheckerEnabled(false); s.setSpellCheckerLanguages([]); // no dictionary to fetch, nothing to fetch at all
    s.webRequest.onBeforeRequest((d, go) => go({ cancel: !/^(hlw|blob|data|devtools|chrome-extension):/.test(d.url) })); s.setPermissionRequestHandler((_w, what, go) => go(['clipboard-sanitized-write', 'fullscreen', 'pointerLock'].includes(what))); open();
  });
  app.on('window-all-closed', () => app.quit());
}
