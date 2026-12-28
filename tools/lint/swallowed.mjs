// `let away = false; // soft = no card document.addEventListener('visibilitychange', ...)` - the listener was gone, nobody noticed, twice.
// So the text of a comment that stands behind code is given to the parser, again and again from a little further to the right: does the rest of it read as code?
const WRAPS = [['async () => { for (;;) { ', '\n} }'], ['({ ', '\n})']]; // as statements, as members of an object
const DOES = new Set(['AssignmentExpression', 'UpdateExpression', 'NewExpression', 'VariableDeclaration', 'FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression', 'ReturnStatement', 'ThrowStatement', 'AwaitExpression']);

/** Swallowed code reaches to the end of the line and ends like code, with ; } or a comma. Without that it is a quotation (`p = petals`, `see light()`), unless it is a whole function or several calls */
function isCode(parser, text) {
  const ended = /[;},]\s*(\/\/.*)?$/.test(text), bare = text.replace(/,\s*$/, '');
  return WRAPS.some(([a, b]) => {
    let tree; try { const s = a + bare + b; tree = parser.parseForESLint ? parser.parseForESLint(s, { range: true }).ast : parser.parse(s, { range: true, ecmaVersion: 'latest' }); } catch { return false; }
    let does = 0, calls = 0, whole = false; const walk = n => {
      if (n.range[0] >= a.length && n.range[1] <= a.length + bare.length) {
        if (DOES.has(n.type) || (n.type === 'Property' && !/^(Identifier|MemberExpression|AssignmentPattern)$/.test(n.value.type))) does++;
        if (n.type === 'CallExpression' && text[n.callee.range[1] - a.length] === '(') calls++; // prose (like this) has a space before the bracket
        if (/Function/.test(n.type) && n.body?.body?.length) whole = true;
      }
      for (const k in n) if (k !== 'parent') for (const c of [n[k]].flat()) if (c && typeof c.type === 'string') walk(c);
    }; walk(tree); return ended ? does + calls > 0 : whole || calls > 1;
  });
}
function codeIn(parser, text) { if (/[;}]|,\s*$/.test(text)) for (const m of text.matchAll(/(?<![\w$.])[\w$([{+\-!'"`]/g)) if (isCode(parser, text.slice(m.index))) return text.slice(m.index); return ''; }

export default {
  meta: { type: 'problem', schema: [], messages: { gone: 'This comment swallows the code behind it: `{{code}}`. Inside a line write /* ... */, and // only at the very end.' } },
  create(ctx) {
    const src = ctx.sourceCode, check = (text, loc) => { const code = codeIn(ctx.languageOptions.parser, text); if (code) ctx.report({ loc, messageId: 'gone', data: { code: code.length > 70 ? code.slice(0, 70) + '...' : code } }); };
    return {
      Program() { for (const c of src.getAllComments()) if (c.type === 'Line' && src.lines[c.loc.start.line - 1].slice(0, c.loc.start.column).trim()) check(c.value, c.loc); },
      /* shader programs are written just as densely, inside strings */
      TemplateLiteral(n) { const s = src.getText(n); if (/\bgl_|\bvec[234]\b/.test(s)) for (const m of s.matchAll(/(?<=[^\s:][^\S\n]*)\/\/(.*)/g)) check(m[1], src.getLocFromIndex(n.range[0] + m.index)); },
    };
  },
};
