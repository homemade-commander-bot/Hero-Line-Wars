// The sun's shadow map. three.js draws every caster into it again for every picture, most of them walls and rocks that never move. Here the scenery is drawn
// into a map of its own a few times a second (often enough for swaying leaves), each picture starts from a copy of that, and only the figures are drawn live.
// The map also covers just the ground the camera sees, laid straight along the road, instead of a large square around it: the same sharpness from a third of the texels.
import * as THREE from 'three';

export const STILL = 1, LIVE = 2; // camera layers: scenery that casts shadows, figures that do
const MARGIN = 1.6, SIDES = [-1, 1], NEAR = [0, 7], FAR = [0, 7, -4]; // metres the view may move before the scenery is drawn again; heights at which the borders of the picture are looked up (walls and trees in front, the gorges behind)
/** the next larger of a row of sizes, 6% apart */
const step = (n: number) => Math.pow(1.06, Math.ceil(Math.log(n) / Math.log(1.06)));
type Draw = (l: THREE.Light[], scene: THREE.Scene, cam: THREE.Camera) => void;
export class Shade {
  private s: THREE.DirectionalLightShadow; private still: THREE.WebGLRenderTarget; private age = 1e9; private d = new THREE.Vector3(); private at = new THREE.Vector4(0, 0, 0, 0); private X = new THREE.Vector3(); private Y = new THREE.Vector3(); private want = new THREE.Vector4(); private v = new THREE.Vector3(); private o = new THREE.Vector3(); /** draw scenery again after so many pictures */ every = 4; /** told which camera is about to look: scenery can leave out what it does not see */ onLook: ((f: THREE.Camera | null) => void) | null = null; private fresh = false; private keep = false; private cx = 0; private cz = 0;
  constructor(private r: THREE.WebGLRenderer, private sun: THREE.DirectionalLight, w: number, h: number) {
    const s = this.s = sun.shadow; s.mapSize.set(w, h); s.bias = -0.0004; s.normalBias = 0.035; s.radius = 2.2; const c = s.camera; c.near = 4; c.far = 90; c.up.set(0, 0, -1);
    const map = (cmp: boolean) => { const t = new THREE.WebGLRenderTarget(w, h, { format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), d = t.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); d.format = THREE.DepthFormat; if (cmp) { d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; } return t; };
    s.map = map(true); this.still = map(false); const sm = r.shadowMap as any, draw = sm.render.bind(sm); sm.render = (l: THREE.Light[], scene: THREE.Scene, cam: THREE.Camera) => { if (!sm.enabled || !sm.autoUpdate || l[0] !== sun) return; this.draw(draw, l, scene, cam); };
  }
  dispose() { this.still.dispose(); this.s.map?.dispose(); }
  /** the ground in the picture, as the sun sees it: x0 x1 y0 y1 in its own axes */
  private see(cam: THREE.PerspectiveCamera, reach: number) {
    const { v, o, X, Y, want } = this; want.set(1e9, -1e9, 1e9, -1e9); o.setFromMatrixPosition(cam.matrixWorld); { v.set(0, 0, 0.5).unproject(cam).sub(o); const t = o.y / Math.max(0.05, -v.y); this.cx = o.x + v.x * t; this.cz = o.z + v.z * t; } const { cx, cz } = this;
    for (const sx of SIDES) for (const sy of SIDES) for (const y of sy > 0 ? FAR : NEAR) { v.set(sx, sy, 0.5).unproject(cam).sub(o); const t = (o.y - y) / Math.max(1e-3, -v.y); let x = o.x + v.x * t - cx, z = o.z + v.z * t - cz; const l = v.y > -1e-3 ? 1e9 : Math.hypot(x, z); if (l > reach) { const n = Math.hypot(v.x, v.z) || 1; if (v.y > -1e-3) { x = v.x / n * reach; z = v.z / n * reach; } else { x *= reach / l; z *= reach / l; } } v.set(x + cx, y, z + cz); const a = v.dot(X), b = v.dot(Y); want.x = Math.min(want.x, a); want.y = Math.max(want.y, a); want.z = Math.min(want.z, b); want.w = Math.max(want.w, b); }
  }
  /** once per picture, when camera and sun are set. dir = towards the sun */
  aim(cam: THREE.PerspectiveCamera, dir: THREE.Vector3, reach = 30) {
    const { X, Y, want, at, s, d } = this, turned = d.dot(dir) < 0.99997, was = turned ? d.copy(dir) : d; X.set(was.y, -was.x, 0).normalize(); Y.crossVectors(was, X); this.see(cam, reach); this.age++; const out = want.x < at.x || want.y > at.y || want.z < at.z || want.w > at.w, loose = at.y - at.x > (want.y - want.x) * 1.35 + 2 * MARGIN;
    if (!turned && !out && !loose && this.age < this.every) return; this.age = 0; this.fresh = true; const W = want.y - want.x + 2 * MARGIN, H = want.w - want.z + 2 * MARGIN, w = step(W), h = step(H), tx = w / s.mapSize.x, ty = h / s.mapSize.y; /* sizes in steps and whole texels, or the edges of the shadows would crawl */
    const a = Math.round((want.x + want.y) / 2 / tx) * tx, b = Math.round((want.z + want.w) / 2 / ty) * ty; at.set(a - w / 2, a + w / 2, b - h / 2, b + h / 2); const c = s.camera; c.left = -w / 2; c.right = w / 2; c.bottom = -h / 2; c.top = h / 2; c.updateProjectionMatrix(); const T = this.sun.target.position.copy(X).multiplyScalar(a).addScaledVector(Y, b); this.sun.position.copy(T).addScaledVector(was, 40 + this.cx * was.x + this.cz * was.z); /* the ground in the middle of the picture is 40 m from the sun */ this.sun.updateMatrixWorld(); this.sun.target.updateMatrixWorld(); s.updateMatrices(this.sun);
  }
  /** scenery anew at the next picture (something was built, or fell) */
  stale() { this.age = 1e9; }
  /** something large is moving: every second picture for as long as this is called */
  soon() { if (this.age > 0) this.age = this.every; }
  private copy(from: THREE.WebGLRenderTarget, to: THREE.WebGLRenderTarget) { const r = this.r, gl = r.getContext() as WebGL2RenderingContext, P = r.properties as any, { x: w, y: h } = this.s.mapSize; r.state.bindFramebuffer(gl.READ_FRAMEBUFFER, P.get(from).__webglFramebuffer); r.state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, P.get(to).__webglFramebuffer); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.DEPTH_BUFFER_BIT, gl.NEAREST); r.state.bindFramebuffer(gl.READ_FRAMEBUFFER, null); }
  /** three wants to wipe the map before the figures; it gets the scenery's instead */
  private wipe = () => { const r = this.r, map = this.s.map as THREE.WebGLRenderTarget; if (this.keep) this.copy(this.still, map); r.state.bindFramebuffer((r.getContext() as WebGL2RenderingContext).FRAMEBUFFER, (r.properties as any).get(map).__webglFramebuffer); };
  private draw(go: Draw, l: THREE.Light[], scene: THREE.Scene, cam: THREE.Camera) {
    const r = this.r, s = this.s, L = s.camera.layers, clear = r.clear; if (!(r.properties as any).get(this.still).__webglFramebuffer) { r.initRenderTarget(this.still); this.fresh = true; }
    if (this.fresh) { this.fresh = false; L.set(STILL); this.onLook?.(s.camera); go(l, scene, cam); this.onLook?.(cam); this.copy(s.map as THREE.WebGLRenderTarget, this.still); } else this.keep = true; L.set(LIVE); r.clear = this.wipe; try { go(l, scene, cam); } finally { r.clear = clear; this.keep = false; }
  }
}
