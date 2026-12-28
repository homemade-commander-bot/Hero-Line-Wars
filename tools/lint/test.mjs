// Do our lint rules see what they should, and only that? node tools/lint/test.mjs
import { RuleTester } from 'eslint'; import tseslint from 'typescript-eslint'; import hlw from './index.mjs';
const t = new RuleTester({ languageOptions: { parser: tseslint.parser } }), R = hlw.rules, run = (name, valid, invalid) => { t.run(name, R[name], { valid, invalid: invalid.map(c => ({ errors: 1, ...c })) }); console.log(`ok    ${name}: ${valid.length} fine, ${invalid.length} caught`); };

run('no-swallowed-code', [
  { code: 'let away = false; // soft = no graphics card at work' }, { code: 'const p = 1; // p = petals' }, { code: 'go(); // see light() and ask()' }, { code: '// let a = 1; b(); an old line, kept on purpose\ngo();' }, { code: 'go(); /* why */ stop();' }, { code: 'const u = "http://x.org/a;b()"; go();' },
], [
  { code: "let away = false; // soft = no card document.addEventListener('visibilitychange', () => { away = true; });" }, { code: 'let n = 0; // how many n = count();' }, { code: 'go(); // first this return stop();' },
  { code: 'const s = `void main(){ float a=1.; // brightness gl_FragColor=vec4(a);\n}`;' },
]);
run('no-graphics-wait', [
  { code: 'function clock() { gl.readPixels(0, 0, 1, 1); }', filename: 'src/main.ts', options: [{ 'src/main.ts': { clock: 'behind the loading screen' } }] }, { code: 'finish();' }, { code: 'stage.ask(5); stage.answer();' },
], [{ code: 'function frame() { gl.readPixels(0, 0, 1, 1); }', filename: 'src/main.ts', options: [{ 'src/main.ts': { clock: 'behind the loading screen' } }] }, { code: 'gl.getError();' }, { code: 'const u = canvas.toDataURL();' }]);
run('no-extra-lights', [{ code: 'const l = lamps.make(2, 1.6);' }, { code: 'this.sun = new THREE.DirectionalLight(); this.sun.castShadow = true;', filename: 'src/view/stage.ts', options: [{ 'src/view/stage.ts': 'sun' }] }, { code: 'mesh.castShadow = true;' }],
  [{ code: 'scene.add(new THREE.PointLight(0xffffff, 3));' }, { code: 'const moon = new THREE.DirectionalLight(); moon.castShadow = true;' }]);
const HOT = [{ 'src/view/overlay.ts': ['bar'] }], hot = code => ({ code, filename: 'src/view/overlay.ts', options: HOT });
run('no-frame-garbage', [
  hot('function bar(b) { const w = b.w * 2; for (let i = 0; i < 5; i++) g.fillRect(b.x + i, b.y, w, 1); }'), hot('function bar(b) {} function build() { return [1, 2, 3].map(x => x * 2); }'), hot('function bar(b) { this.v ??= new Vector3(); if (!this.f) { this.f = { a: 1 }; } }'),
  hot('function bar(b) { if (b.hit) { /* rare: only on a hit */ list.push({ x: b.x }); } }'), { code: 'function bar(b) { return [b]; }', filename: 'src/other.ts', options: HOT },
], [hot('function bar(b) { return { x: b.x }; }'), hot('function bar(b) { const [x, y] = b.at; g.fillRect(x, y, 1, 1); }'), hot('function bar(b) { b.parts.forEach(p => draw(p)); }'), hot('function bar(b) { g.font = `800 ${b.px}px serif`; }'), hot('function bars(b) {}')]);
run('no-layout-read', [{ code: 'function open() { return box.getBoundingClientRect(); }', filename: 'src/ui/hud.ts', options: [{ 'src/ui/hud.ts': ['frame'] }] , name: 'once after a click' }].map(c => ({ ...c, code: 'function frame() {} ' + c.code })), [{ code: 'function frame() { return box.offsetWidth; }', filename: 'src/ui/hud.ts', options: [{ 'src/ui/hud.ts': ['frame'] }] }]);
const css = s => 'export const CSS = /* css */`' + s + '`;';
run('cheap-css', [{ code: css('.a{animation:pop .3s}@keyframes pop{from{transform:scale(.9);opacity:0}}') }, { code: 'const s = `.a{animation:pop 1s infinite}`;' }, { code: css('.a{transition:opacity .2s}') }, { code: css('.a{animation:glow 1s 5}@keyframes glow{to{box-shadow:0 0 2px red}}'), options: [{ glow: 'small and short' }] }],
  [{ code: css('.a{animation:pop 1s infinite}') }, { code: css('.a{backdrop-filter:blur(4px)}') }, { code: css('.a{transition:all .2s}') }, { code: css('.a{animation:grow 1s}@keyframes grow{to{width:4rem}}') }]);
console.log('LINT RULES PASSED');
