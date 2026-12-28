// Asking the page for a size makes the browser lay everything out at once, right then. Once after a click is fine; in a function that runs for every picture it is a stutter.
import { forFile, functionsAround, hotFunctions, seldom } from './where.mjs';

const ASKS = new Set(['getBoundingClientRect', 'getClientRects', 'offsetWidth', 'offsetHeight', 'offsetLeft', 'offsetTop', 'clientWidth', 'clientHeight', 'scrollWidth', 'scrollHeight', 'scrollTop', 'innerText']);

export default {
  meta: { type: 'problem', schema: [{ type: 'object' }], messages: { asks: '`{{what}}` makes the browser lay out the whole page here, and this runs for every picture. Measure once when something changes size, keep the numbers, and use those.' } },
  create(ctx) {
    const names = forFile(ctx, ctx.options[0]); if (!names) return {}; const hot = hotFunctions(ctx, names), check = (n, what) => { if (functionsAround(n).some(hot.has) && !seldom(ctx.sourceCode, n)) ctx.report({ node: n, messageId: 'asks', data: { what } }); };
    return { ':function': hot.enter, MemberExpression(n) { if (ASKS.has(n.property.name)) check(n, n.property.name); }, 'CallExpression[callee.name="getComputedStyle"]'(n) { check(n, 'getComputedStyle'); }, 'Program:exit': hot.missing };
  },
};
