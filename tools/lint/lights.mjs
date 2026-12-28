// three.js works out every light for every pixel, reached or not, and every light that casts shadows draws the whole scene once more.
import { forFile } from './where.mjs';

const nameIn = p => (p.type === 'VariableDeclarator' ? p.id.name : p.type === 'PropertyDefinition' ? p.key.name : p.type === 'AssignmentExpression' ? p.left.property?.name ?? p.left.name : undefined);

export default {
  meta: { type: 'problem', schema: [{ type: 'object' }], messages: {
    lamp: '{{what}} is paid for by every pixel of the picture. Moving lights belong into src/view/lamps.ts: lamps.make(n, decay), or fx.light() for a flash.',
    shadow: 'A second light that casts shadows draws the whole scene once more for every picture. The sun (stage.ts, shade.ts) is the only one that may.' } },
  create(ctx) {
    const sun = forFile(ctx, ctx.options[0]), lights = new Set(), casts = [];
    return {
      NewExpression(n) { const k = n.callee.property?.name ?? n.callee.name ?? ''; if (/^(Point|Spot|RectArea)Light$/.test(k)) ctx.report({ node: n, messageId: 'lamp', data: { what: k } }); if (/Light$/.test(k)) lights.add(nameIn(n.parent)); },
      'AssignmentExpression[left.property.name="castShadow"]'(n) { if (n.right.value !== false) casts.push(n); },
      'Program:exit'() { for (const n of casts) { const o = n.left.object, who = o.property?.name ?? o.name; if (lights.has(who) && who !== sun) ctx.report({ node: n, messageId: 'shadow' }); } },
    };
  },
};
