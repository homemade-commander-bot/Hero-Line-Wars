// The interface lies on top of a running 3D game. What moves with transform and opacity, the browser only shifts about; anything else it paints anew for every picture, and an animation without an end does so for ever.
const CHEAP = /^(transform|opacity|translate|scale|rotate|visibility|animation-timing-function)$/;

export default {
  meta: { type: 'problem', schema: [{ type: 'object' }], messages: {
    endless: 'An animation without an end keeps the browser painting as long as the element exists. Give it a number of rounds.', blur: 'backdrop-filter reads the 3D picture back and blurs it for every picture. Use a plain dark background.',
    all: 'transition: all also animates sizes and shadows. Name what should move: transform, opacity.', dear: '@keyframes {{name}} animates {{prop}}, which is painted anew for every picture. Use transform and opacity (a glow: a second layer that fades in), or list {{name}} under DEAR_CSS in eslint.config.js, with the reason.' } },
  create(ctx) {
    const src = ctx.sourceCode, may = ctx.options[0] ?? {};
    return { TemplateLiteral(n) {
      if (!src.getCommentsBefore(n).some(c => c.value.trim() === 'css')) return; const at = n.range[0] + 1, css = src.text.slice(at, n.range[1] - 1).replace(/\/\*[^]*?\*\//g, s => ' '.repeat(s.length));
      const say = (i, messageId, data) => ctx.report({ loc: src.getLocFromIndex(at + i), messageId, data }), each = (re, f) => { for (const m of css.matchAll(re)) f(m); };
      each(/animation(?:-iteration-count)?\s*:([^;}]*)\binfinite\b/g, m => { if (!m[1].split(/[\s,]+/).some(w => w in may)) say(m.index, 'endless'); }); each(/backdrop-filter\s*:/g, m => say(m.index, 'blur')); each(/transition(?:-property)?\s*:[^;}]*\ball\b/g, m => say(m.index, 'all'));
      each(/@keyframes\s+([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*)/g, m => { if (m[1] in may) return; for (const p of new Set([...m[2].matchAll(/[{;]\s*([\w-]+)\s*:/g)].map(q => q[1]))) if (!CHEAP.test(p)) say(m.index, 'dear', { name: m[1], prop: p }); });
    } };
  },
};
