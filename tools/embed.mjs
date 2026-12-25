// Folds public/pack.bin into dist-single/index.html as base64 text chunks, so the game is one file that runs anywhere.
import fs from 'fs'; import path from 'path';
const R = path.resolve(import.meta.dirname, '..'), f = R + '/dist-single/index.html'; let h = fs.readFileSync(f, 'utf8'); const b = fs.readFileSync(R + '/public/pack.bin').toString('base64'), n = 1 << 20; let s = '';
for (let i = 0; i < b.length; i += n) s += `<script class="pk" type="text/plain">${b.slice(i, i + n)}</script><script>__boot(${Math.min(1, (i + n) / b.length).toFixed(3)})</script>\n`;
// the game code moves behind the data, so the loading bar shows first and fills while the page streams in
const m = h.match(/<script type="module"[^>]*>[\s\S]*?<\/script>/); if (!m) throw new Error('module script not found'); h = h.replace(m[0], () => ''); const at = h.lastIndexOf('</body>'); h = h.slice(0, at) + s + m[0] + '\n' + h.slice(at); fs.writeFileSync(f, h); console.log('dist-single/index.html', (h.length / 1048576).toFixed(2), 'MB');
