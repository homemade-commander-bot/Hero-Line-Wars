// Builds the Windows program:  npm run build  (in the main folder), then here:  npm install  and  npm run pack
//   desktop/out/Hero Line Wars-win32-x64/Hero Line Wars.exe        --platform linux for a Linux build
import { FuseV1Options, FuseVersion, flipFuses } from '@electron/fuses';
import { packager } from '@electron/packager';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), dist = join(here, '..', 'dist'), stage = join(here, 'stage'), arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const platform = arg('--platform', 'win32'), me = JSON.parse(readFileSync(join(here, 'package.json'), 'utf8')), game = JSON.parse(readFileSync(join(here, '..', 'package.json'), 'utf8'));
if (!existsSync(join(dist, 'index.html'))) throw new Error('Build the game first: npm run build in the main folder');
if (me.version !== game.version) throw new Error(`Versions differ: game ${game.version}, desktop ${me.version}`);
// only what the program needs goes in: the window, the game, the icon
rmSync(stage, { recursive: true, force: true }); mkdirSync(stage); for (const f of ['main.cjs', 'preload.cjs', 'icon.png']) cpSync(join(here, f), join(stage, f)); cpSync(dist, join(stage, 'game'), { recursive: true });
writeFileSync(join(stage, 'package.json'), JSON.stringify({ name: me.name, productName: me.productName, version: me.version, description: me.description, author: me.author, main: me.main }, null, 2));
const [out] = await packager({ dir: stage, out: join(here, 'out'), name: me.productName, platform, arch: 'x64', electronVersion: me.devDependencies.electron, asar: true, prune: false, overwrite: true, icon: join(here, 'icon'), quiet: true, appCopyright: 'Hero Line Wars', win32metadata: { CompanyName: 'Hero Line Wars', FileDescription: 'Hero Line Wars', ProductName: 'Hero Line Wars', InternalName: 'Hero Line Wars', OriginalFilename: 'Hero Line Wars.exe' } });
rmSync(stage, { recursive: true, force: true }); for (const f of readdirSync(join(out, 'locales'))) if (f !== 'en-US.pak') rmSync(join(out, 'locales', f)); // the game speaks one language
// it is a game and nothing else: it cannot be started as a bare Node interpreter, and it runs only the code packed with it
await flipFuses(join(out, me.productName + (platform === 'win32' ? '.exe' : '')), { version: FuseVersion.V1, [FuseV1Options.RunAsNode]: false, [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false, [FuseV1Options.EnableNodeCliInspectArguments]: false, [FuseV1Options.OnlyLoadAppFromAsar]: true, [FuseV1Options.GrantFileProtocolExtraPrivileges]: false });
writeFileSync(join(out, 'READ ME.txt'), readFileSync(join(here, 'read-me.txt'), 'utf8').replace('{version}', me.version).replace(/\r?\n/g, '\r\n'));
const size = d => readdirSync(d, { withFileTypes: true }).reduce((s, f) => s + (f.isDirectory() ? size(join(d, f.name)) : statSync(join(d, f.name)).size), 0); console.log(`${out}  ${(size(out) / 1e6).toFixed(0)} MB`);
