// Which function is this, which file are we in, and does this spot run for every picture? Shared by the rules in this folder.
const isFunction = n => /Function/.test(n.type);

/** the entry of a table { 'src/view/overlay.ts': ... } for the file being checked */
export const forFile = (ctx, table = {}) => { const f = ctx.filename.replaceAll('\\', '/'), k = Object.keys(table).find(k => f.endsWith('/' + k) || f === k); return k && table[k]; };

/** what a reader would call this function: its own name, or that of the variable, field or property that holds it. One that is handed to a call goes by the call: `fast.push` */
export function nameOf(fn) {
  let n = fn, p = fn.parent; while (/^TS(As|NonNull|Satisfies)/.test(p.type)) [n, p] = [p, p.parent]; if (fn.id) return fn.id.name;
  const path = q => (q.type === 'MemberExpression' ? [...path(q.object), q.property.name] : [q.name]); // this.fast.push -> undefined, fast, push
  if (p.type === 'VariableDeclarator') return p.id.name; if (p.type === 'AssignmentExpression') return path(p.left).at(-1); if (p.key) return p.key.name ?? p.key.value;
  return p.type === 'CallExpression' && p.callee !== n ? path(p.callee).filter(Boolean).slice(-2).join('.') : '';
}
/** the functions around a node, innermost first */
export const functionsAround = node => { const o = []; for (let n = node.parent; n; n = n.parent) if (isFunction(n)) o.push(n); return o; };

/** Runs only now and then, although it stands in a function that runs for every picture: what is made on first use (`x ??= ...`, `if (!x) { x = ... }`), what follows an error,
 *  and whatever a comment vouches for: rare + colon + reason, in front of an expression or as the first thing in a block */
export function seldom(src, node) {
  const vouched = c => c && /^(Block|Line)$/.test(c.type) && /^\s*rare: *\S/.test(c.value), text = n => src.getText(n);
  for (let n = node; n && !isFunction(n); n = n.parent) {
    const p = n.parent; if (src.getCommentsBefore(n).some(vouched) || (n.type === 'BlockStatement' && vouched(src.getTokenAfter(src.getFirstToken(n), { includeComments: true })))) return true;
    if (n.type === 'CatchClause' || n.type === 'ThrowStatement' || (p.type === 'AssignmentExpression' && p.right === n && /^(\?\?|\|\|)=$/.test(p.operator))) return true;
    if (p.type === 'IfStatement' && p.consequent === n && p.test.type === 'UnaryExpression' && p.test.operator === '!' && makes(n, text(p.test.argument), text)) return true;
  } return false;
}
/** does this branch give the missing thing a value? */
const makes = (branch, name, text) => { let yes = false; const walk = n => { if (yes || isFunction(n)) return; if (n.type === 'AssignmentExpression' && text(n.left) === name) yes = true; for (const k in n) if (k !== 'parent') for (const c of [n[k]].flat()) if (c && typeof c.type === 'string') walk(c); }; walk(branch); return yes; };

/** visits every function of the file by name once it is known, and complains about names in the list that no longer exist */
export function hotFunctions(ctx, names) {
  const found = new Set(), hot = new WeakSet(); return {
    enter(fn) { const n = nameOf(fn); if (names.includes(n)) { found.add(n); hot.add(fn); } }, has: fn => hot.has(fn),
    missing(program) { for (const n of names) if (!found.has(n)) ctx.report({ node: program, loc: { line: 1, column: 0 }, message: `eslint.config.js lists \`${n}\` among the functions of this file that run for every picture, but there is none of that name. Was it renamed?` }); },
  };
}
