import tseslint from 'typescript-eslint';
import hlw from './tools/lint/index.mjs';
const PER_PICTURE = {
  'src/main.ts': ['frame', 'human', 'rate', 'resize', 'cinematic', 'watch'],
  'src/input.ts': ['update', 'look'],
  'src/view/gameview.ts': ['frame', 'heroFrame', 'unitFrame', 'put', 'setClip', 'corpseFrame', 'towerFrame', 'diff', 'lives', 'camera', 'drawBars', 'sees', 'over', 'pick', 'pickUnit', 'beforeStep', 'afterStep'],
  'src/view/actors.ts': ['begin', 'add', 'end', 'detail'], 'src/view/animator.ts': ['step', 'mul3', 'eval', 'update'], 'src/view/rig.ts': ['reset', 'rot', 'blend', 'hold', 'bone', 'point', 'turn', 'limb', 'solve', 'skin'],
  'src/view/bank.ts': ['begin', 'end', 'frame', 'drawProp'], 'src/view/overlay.ts': ['project', 'begin', 'fill', 'bar', 'away', 'end'], 'src/view/lite.ts': ['daylight', 'add', 'end'], 'src/view/lamps.ts': ['pack'],
  'src/view/pace.ts': ['due', 'every', 'read', 'begin', 'end', 'step', 'judge'], 'src/view/shade.ts': ['render', 'see', 'aim', 'copy', 'draw'], 'src/view/stage.ts': ['render', 'pass', 'sane', 'aimSun', 'answer'], 'src/view/portrait.ts': ['draw', 'shoot', 'pose'],
  'src/view/world.ts': ['update', 'lights', 'look'], 'src/view/world/mood.ts': ['update', 'mix'], 'src/view/world/forts.ts': ['update'], 'src/view/world/order.ts': ['look'], 'src/view/world/air.ts': ['set'],
  'src/vfx/kit.ts': ['send', 'burst', 'update', 'begin', 'seg', 'end', 'step', 'poly', 'smooth', 'mix3', 'try'],
  'src/ui/index.ts': ['frame', 'labels', 'aside'], 'src/ui/hud.ts': ['portrait', 'frame', 'stepCalls', 'fast.push', 'F.push'], 'src/ui/minimap.ts': ['frame'], 'src/ui/dom.ts': ['tick'],
  'src/audio/bank.ts': ['setListener', 'pump', 'setMusic', 'layers'], 'src/audio/scene.ts': ['tick'],
};
const MAY_WAIT = {};
export default [
  { ignores: ['node_modules/', 'dist*/', 'old-src/', 'desktop/out/', 'desktop/stage/', '**/*.gen.ts', 'scratch*'] },
  { files: ['**/*.{ts,js,mjs,cjs}'], languageOptions: { parser: tseslint.parser }, plugins: { hlw, ts: tseslint.plugin }, rules: { 'hlw/no-swallowed-code': 'error' } },
  { files: ['src/**/*.ts'], rules: { 'hlw/no-graphics-wait': ['error', MAY_WAIT], 'hlw/no-extra-lights': ['error', { 'src/view/stage.ts': 'sun' }], 'hlw/no-frame-garbage': ['error', PER_PICTURE], 'hlw/no-layout-read': ['error', { 'src/ui/index.ts': ['frame', 'labels', 'aside'], 'src/ui/hud.ts': ['portrait', 'frame', 'stepCalls', 'fast.push', 'F.push', 'slow.push', 'S.push', 'kick'], 'src/ui/screens.ts': ['room'], 'src/ui/minimap.ts': ['frame'], 'src/ui/dom.ts': ['tick'], 'src/ui/coach.ts': ['tick'] }], 'hlw/cheap-css': ['error', {}] } },
];
