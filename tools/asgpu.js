// Injected before the game loads: this test machine has no graphics card, and the game would rightly switch to its light mode. Here it is told there is one.
(() => {
  const g = WebGL2RenderingContext.prototype.getParameter; WebGL2RenderingContext.prototype.getParameter = function (k) { return k === 0x9246 ? 'ANGLE (Test, Test card Direct3D11 vs_5_0 ps_5_0, D3D11)' : g.call(this, k); };
  const c = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, o) { if (o && o.failIfMajorPerformanceCaveat) o = { ...o, failIfMajorPerformanceCaveat: false }; return c.call(this, t, o); };
  document.hasFocus = () => true;
})();
