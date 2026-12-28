// What a function creates, the browser has to clear away again, and it does so in the middle of a battle: that is a dropped picture on a weak PC.
// In the functions that run for every picture nothing new is made: objects live outside the function and are written into.
import { forFile, hotFunctions, seldom } from './where.mjs';

const COPIES = new Set(['map', 'filter', 'flatMap', 'flat', 'concat', 'slice', 'subarray', 'forEach', 'split', 'join']), MAKERS = { Array: ['from', 'of'], Object: ['keys', 'values', 'entries', 'fromEntries'] };
const isText = n => n.type === 'TemplateLiteral' || (n.type === 'Literal' && typeof n.value === 'string') || (n.type === 'BinaryExpression' && n.operator === '+' && (isText(n.left) || isText(n.right)));

export default {
  meta: { type: 'problem', schema: [{ type: 'object' }], messages: { made: '{{what}}, for every picture. {{instead}}. If it seldom runs, say so: /* rare: why */ in front of it, or first thing in its block.' } },
  create(ctx) {
    const names = forFile(ctx, ctx.options[0]); if (!names) return {}; const src = ctx.sourceCode, hot = hotFunctions(ctx, names); let end = 0; const inside = [];
    /* only the outermost thing is reported: mending that usually takes care of what is inside */
    const made = (node, what, instead) => { if (node.range[1] <= end || !hot.has(inside.at(-1))) return; if (seldom(src, node)) return; end = node.range[1]; ctx.report({ node, messageId: 'made', data: { what, instead } }); };
    return {
      ':function'(n) { if (inside.length) made(n, 'A new function', 'Make it once outside, or write a plain loop'); hot.enter(n); inside.push(n); }, ':function:exit'() { inside.pop(); },
      ObjectExpression(n) { made(n, 'A new object', 'Keep one outside the function and write into it'); }, ArrayExpression(n) { made(n, 'A new array', 'Keep one outside the function and write into it, or pass the numbers one by one'); },
      NewExpression(n) { made(n, `new ${src.getText(n.callee)}`, 'Keep one outside the function and use it again'); }, SpreadElement(n) { made(n, 'A spread', 'Write the values out'); },
      ArrayPattern(n) { made(n, 'A list taken apart (an iterator each time)', 'Read a[0], a[1], or let the function fill an object you pass in'); },
      TemplateLiteral(n) { if (n.expressions.length) made(n, 'A new text', 'Build it only when its value changes'); }, 'BinaryExpression[operator="+"]'(n) { if (isText(n)) made(n, 'A new text', 'Build it only when its value changes'); },
      CallExpression(n) { const c = n.callee, k = c.property?.name; if (c.type === 'MemberExpression' && (COPIES.has(k) || MAKERS[c.object.name]?.includes(k))) made(n, `.${k}()`, 'Write a plain loop, and keep the result if you need it'); },
      'Program:exit'(n) { hot.missing(n); },
    };
  },
};
