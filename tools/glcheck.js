// Injected before the game loads: watches everything that goes to the graphics card. With stub on, draws are skipped so whole matches run fast.
(() => {
  const P = WebGL2RenderingContext.prototype, S = window.__gl = { stub: false, bad: {}, made: {}, live: {}, mem: 0, peak: 0, present: 0, badPresent: {}, progs: [], prints: 0, frame: 0, resizes: 0 };
  const wrap = (n, f) => { const o = P[n]; if (o) P[n] = function (...a) { return f.call(this, o, a); }; };
  const st = () => (new Error().stack || '').split('\n').slice(3, 11).map(s => s.trim().replace(/https?:\/\/[^/]+\//, '')).join(' < ').slice(0, 900);
  const flag = (k, v) => { const b = S.bad[k] ??= { n: 0, first: S.frame, v: String(v).slice(0, 60), st: st() }; b.n++; b.last = S.frame; };
  let fb = null, vp = [0, 0, 0, 0], sc = [0, 0, 0, 0], scOn = false, prog = null;
  wrap('bindFramebuffer', function (o, a) { if (a[0] !== 0x8CA8) fb = a[1]; return o.apply(this, a); }); wrap('viewport', function (o, a) { vp = a; return o.apply(this, a); }); wrap('scissor', function (o, a) { sc = a; return o.apply(this, a); });
  wrap('enable', function (o, a) { if (a[0] === 0x0C11) scOn = true; return o.apply(this, a); }); wrap('disable', function (o, a) { if (a[0] === 0x0C11) scOn = false; return o.apply(this, a); });
  wrap('useProgram', function (o, a) { prog = a[0]; return o.apply(this, a); });
  const onDraw = function (o, a) { if (!fb) { const w = this.drawingBufferWidth, h = this.drawingBufferHeight; if (vp[2] >= w && vp[3] >= h && !scOn) S.present++; else { const k = `vp ${vp} sc ${scOn ? sc : 'off'} of ${w}x${h}`; S.badPresent[k] = (S.badPresent[k] || 0) + 1; } } if (S.stub) return; return o.apply(this, a); };
  for (const n of ['drawElements', 'drawElementsInstanced', 'drawArrays', 'drawArraysInstanced', 'drawRangeElements']) wrap(n, onDraw);
  for (const n of ['blitFramebuffer', 'generateMipmap', 'clear', 'readPixels', 'finish']) wrap(n, function (o, a) { if (S.stub) return; return o.apply(this, a); });
  wrap('getUniformLocation', function (o, a) { const l = o.apply(this, a); if (l) { l.__n = a[1]; l.__p = a[0].__n; } return l; });
  wrap('shaderSource', function (o, a) { const m = /#define SHADER_NAME (\S+)/.exec(a[1]); a[0].__n = m ? m[1] : a[1].slice(0, 40); return o.apply(this, a); }); wrap('attachShader', function (o, a) { a[0].__n = (a[0].__n ? a[0].__n + '/' : '') + (a[1].__n || '?'); return o.apply(this, a); });
  wrap('linkProgram', function (o, a) { S.progs.push([S.frame, a[0].__n]); return o.apply(this, a); });
  const fin = x => Number.isFinite(x) && Math.abs(x) < 1e9;
  for (const n of ['uniform1f', 'uniform2f', 'uniform3f', 'uniform4f']) wrap(n, function (o, a) { for (let i = 1; i < a.length; i++) if (!fin(a[i])) flag(`${n} ${a[0]?.__p}.${a[0]?.__n}`, a.slice(1)); return o.apply(this, a); });
  for (const n of ['uniform1fv', 'uniform2fv', 'uniform3fv', 'uniform4fv']) wrap(n, function (o, a) { const v = a[1]; for (let i = 0; i < v.length; i++) if (!fin(v[i])) { flag(`${n} ${a[0]?.__p}.${a[0]?.__n}`, Array.from(v).slice(0, 8)); break; } return o.apply(this, a); });
  for (const n of ['uniformMatrix2fv', 'uniformMatrix3fv', 'uniformMatrix4fv']) wrap(n, function (o, a) { const v = a[2]; for (let i = 0; i < v.length; i++) if (!fin(v[i])) { flag(`${n} ${a[0]?.__p}.${a[0]?.__n}`, Array.from(v).slice(0, 8)); break; } return o.apply(this, a); });
  const arr = (n, v, off = 0, len = 0) => { if (!(v instanceof Float32Array)) return; const e = len ? Math.min(v.length, off + len) : v.length; for (let i = off; i < e; i++) if (!fin(v[i])) { flag(`${n} len ${v.length}`, `[${i}]=${v[i]}`); break; } };
  wrap('bufferData', function (o, a) { arr('bufferData', a[1]); return o.apply(this, a); }); wrap('bufferSubData', function (o, a) { arr('bufferSubData', a[2], a[3] || 0, a[4] || 0); return o.apply(this, a); });
  const BPP = { 0x8058: 4, 0x8C43: 4, 0x881A: 8, 0x8814: 16, 0x8229: 1, 0x822B: 2, 0x822D: 2, 0x822F: 4, 0x81A6: 4, 0x81A5: 2, 0x8CAC: 4, 0x88F0: 4, 0x8C3A: 4 };
  const count = (n, d) => { S.live[n] = (S.live[n] || 0) + d; if (d > 0) S.made[n] = (S.made[n] || 0) + d; };
  let curT = {}, unit = 0, curR = null; const add = (o, b) => { if (!o) return; S.mem += b - (o.__b || 0); o.__b = b; S.peak = Math.max(S.peak, S.mem); };
  wrap('activeTexture', function (o, a) { unit = a[0]; return o.apply(this, a); }); wrap('bindTexture', function (o, a) { curT[unit + ':' + a[0]] = a[1]; return o.apply(this, a); }); wrap('bindRenderbuffer', function (o, a) { curR = a[1]; return o.apply(this, a); });
  wrap('texStorage2D', function (o, a) { add(curT[unit + ':' + a[0]], a[3] * a[4] * (BPP[a[2]] ?? 4) * (a[1] > 1 ? 1.33 : 1) * (a[0] === 0x8513 ? 6 : 1)); return o.apply(this, a); });
  wrap('texImage2D', function (o, a) { if (a.length >= 9 && a[1] === 0) add(curT[unit + ':' + a[0]], a[3] * a[4] * (BPP[a[2]] ?? 4)); if (a.length >= 9) arr('texImage2D', a[8]); return o.apply(this, a); });
  wrap('texSubImage2D', function (o, a) { if (a.length >= 9) arr(`texSubImage2D ${a[4]}x${a[5]}`, a[8]); return o.apply(this, a); });
  wrap('renderbufferStorage', function (o, a) { add(curR, a[2] * a[3] * (BPP[a[1]] ?? 4)); return o.apply(this, a); }); wrap('renderbufferStorageMultisample', function (o, a) { S.resizes++; add(curR, a[1] * a[3] * a[4] * (BPP[a[2]] ?? 4)); return o.apply(this, a); });
  for (const k of ['Texture', 'Buffer', 'Framebuffer', 'Renderbuffer', 'Program', 'VertexArray', 'Shader']) { wrap('create' + k, function (o, a) { count(k, 1); return o.apply(this, a); }); wrap('delete' + k, function (o, a) { if (a[0]) { count(k, -1); if (a[0].__b) { S.mem -= a[0].__b; a[0].__b = 0; } } return o.apply(this, a); }); }
  window.__errs = {}; const oe = console.error; console.error = (...a) => { const k = a.map(x => x && x.stack ? x.stack.split('\n').slice(0, 6).join(' | ') : String(x)).join(' ').replace(/https?:\/\/[^/]+\//g, '').slice(0, 900); __errs[k] = (__errs[k] || 0) + 1; oe.apply(console, a); };
})();
