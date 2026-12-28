// Our own lint rules: the mistakes that cost this game speed, or code. Tests: node tools/lint/test.mjs
import swallowed from './swallowed.mjs'; import waits from './waits.mjs'; import lights from './lights.mjs'; import garbage from './garbage.mjs'; import layout from './layout.mjs'; import css from './css.mjs';

export default { rules: { 'no-swallowed-code': swallowed, 'no-graphics-wait': waits, 'no-extra-lights': lights, 'no-frame-garbage': garbage, 'no-layout-read': layout, 'cheap-css': css } };
