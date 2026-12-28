// Lint for Hero Line Wars: npm run lint. Only rules that save speed or code. Nothing about style, the code is dense on purpose.
// Our own rules live in tools/lint/. An exception needs a reason: here in one of the tables, or in the code as /* rare: why */ in front of the spot.
import tseslint from 'typescript-eslint';
import hlw from './tools/lint/index.mjs';

/** These run hundreds of times for every picture: for each figure, bone, particle, point of a trail, health bar. They create nothing new (no-frame-garbage) */
const HOT = {
  'src/view/actors.ts': ['add'], 'src/view/animator.ts': ['step', 'mul3', 'eval'], 'src/view/rig.ts': ['reset', 'rot', 'blend', 'hold', 'bone', 'point', 'turn', 'limb', 'solve', 'skin'],
  'src/view/bank.ts': ['frame', 'drawProp'], 'src/view/gameview.ts': ['sees'], 'src/view/overlay.ts': ['spot', 'type', 'fill', 'bar'], 'src/view/lite.ts': ['add'], 'src/view/lamps.ts': ['pack'],
  'src/view/shade.ts': ['see', 'aim', 'copy', 'draw'], 'src/view/world/order.ts': ['look'], 'src/view/world/forts.ts': ['update'], 'src/view/pace.ts': ['due', 'every'],
  'src/vfx/kit.ts': ['send', 'burst', 'update', 'seg', 'step', 'poly', 'smooth', 'knot', 'point', 'between', 'lit', 'glow', 'core', 'look'],
};
/** These run for every picture or many times a second: they never ask the page how large something is (no-layout-read) */
const EVERY_PICTURE = {
  'src/main.ts': ['frame', 'watch', 'rate'], 'src/ui/index.ts': ['frame', 'labels', 'aside'], 'src/ui/hud.ts': ['portrait', 'frame', 'stepCalls', 'fast.push', 'F.push', 'slow.push', 'S.push'], 'src/ui/minimap.ts': ['frame'], 'src/ui/dom.ts': ['tick'],
};
/** Functions that may make the page wait for the graphics card (no-graphics-wait) */
const MAY_WAIT = {
  'src/main.ts': { clock: 'times a few pictures behind the loading screen' },
  'src/view/stage.ts': { light: 'only the tests ask' },
  'src/view/portrait.ts': { get: 'small pictures for buttons and lists, each made once, when nothing else is due' },
  'src/view/world/lanebake.ts': { bakeLane: 'reads the plan of the road once while loading: where may grass grow' },
  'src/ui/dom.ts': { pic: 'an icon is painted once and kept' },
  'src/ui/relief.ts': { raster: 'lettering is carved once and kept', toUrl: 'the same' },
};
/** Animations that repaint, or never end (cheap-css) */
const DEAR_CSS = {
  halo2: 'the crest on the curtain, only while the picture is being rebuilt; opacity', lowp: 'a flash across the health bar, small, eight seconds at most', glow: 'a buy button that has just become affordable, small, six seconds', rdy: 'half a second on one button',
};
/** ESLint's own rules for code that cannot be what somebody meant. They find nothing today and stay on for tomorrow */
const MISTAKES = ['array-callback-return', 'for-direction', 'getter-return', 'no-async-promise-executor', 'no-class-assign', 'no-compare-neg-zero', 'no-cond-assign', 'no-const-assign', 'no-constant-binary-expression', 'no-debugger', 'no-dupe-args', 'no-dupe-class-members', 'no-dupe-else-if', 'no-dupe-keys', 'no-duplicate-case', 'no-empty-pattern', 'no-ex-assign', 'no-fallthrough', 'no-func-assign', 'no-invalid-regexp', 'no-loss-of-precision', 'no-obj-calls', 'no-self-assign', 'no-self-compare', 'no-setter-return', 'no-sparse-arrays', 'no-unreachable', 'no-unreachable-loop', 'no-unsafe-finally', 'no-unsafe-negation', 'no-unsafe-optional-chaining', 'no-unused-private-class-members', 'use-isnan', 'valid-typeof'];

export default [
  { ignores: ['node_modules/', 'dist*/', 'old-src/', 'desktop/out/', 'desktop/stage/', '**/*.gen.ts', '**/*.tmp.*'] },
  { files: ['**/*.{ts,js,mjs,cjs}'], languageOptions: { parser: tseslint.parser }, plugins: { hlw }, linterOptions: { reportUnusedDisableDirectives: 'error' }, rules: { 'hlw/no-swallowed-code': 'error', ...Object.fromEntries(MISTAKES.map(k => [k, 'error'])) } },
  { files: ['src/**/*.ts'], rules: { 'hlw/no-graphics-wait': ['error', MAY_WAIT], 'hlw/no-extra-lights': ['error', { 'src/view/stage.ts': 'sun' }], 'hlw/no-frame-garbage': ['error', HOT], 'hlw/no-layout-read': ['error', EVERY_PICTURE], 'hlw/cheap-css': ['error', DEAR_CSS] } },
  { files: ['src/{viewer,worldviewer,viewtest,fxlab,sim}.ts', 'src/ui/demo.ts'], rules: { 'hlw/no-graphics-wait': 'off' } }, // our own test pages
];
