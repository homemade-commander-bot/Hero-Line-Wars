// The page and the graphics card work side by side. Whoever reads something back makes the page stand still until the card has caught up: 10 to 50 ms on a weak PC.
import { forFile, functionsAround, nameOf } from './where.mjs';

const WAITS = new Set(['readPixels', 'readRenderTargetPixels', 'readRenderTargetPixelsAsync', 'getBufferSubData', 'finish', 'getError', 'checkFramebufferStatus', 'clientWaitSync', 'getImageData', 'toDataURL']);

export default {
  meta: { type: 'problem', schema: [{ type: 'object' }], messages: { waits: '{{what}}() makes the page wait for the graphics card. Ask a question that can be answered later instead, like Stage.ask() and answer(). If it runs only while loading, list the function under MAY_WAIT in eslint.config.js, with the reason.' } },
  create(ctx) {
    const may = forFile(ctx, ctx.options[0]) ?? {};
    return { 'CallExpression > MemberExpression.callee'(n) { if (WAITS.has(n.property.name) && !functionsAround(n).some(f => nameOf(f) in may)) ctx.report({ node: n.property, messageId: 'waits', data: { what: n.property.name } }); } };
  },
};
