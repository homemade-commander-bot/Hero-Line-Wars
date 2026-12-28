// Is there a graphics card at work at all? Without one the browser lets the processor draw every pixel, on all its cores,
// and even a small 3D game then keeps a big PC busier than any other program.
let name: string | null = null, caveat = false;
/** what draws, in the browser's own words. Asked once, on a canvas of its own */
export function cardName(): string {
  if (name !== null) return name; name = 'unknown';
  try { const get = (o: WebGLContextAttributes) => document.createElement('canvas').getContext('webgl2', o) as WebGL2RenderingContext | null, c = get({ powerPreference: 'high-performance' }); if (c) { const x = c.getExtension('WEBGL_debug_renderer_info'); name = String(c.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : c.RENDERER)); c.getExtension('WEBGL_lose_context')?.loseContext(); const d = get({ failIfMajorPerformanceCaveat: true }); caveat = !d; d?.getExtension('WEBGL_lose_context')?.loseContext(); } } catch { /* the game itself will find out */ }
  return name;
}
/** SwiftShader and WARP ("Microsoft Basic Render Driver") are what browsers on Windows fall back to, llvmpipe is the one on Linux. A browser that hides the name still admits the major caveat; where a real card is named, that caveat means something smaller */
export const drawnBySoftware = (): boolean => { const n = cardName(); return /swiftshader|llvmpipe|softpipe|lavapipe|basic render|software|\bwarp\b/i.test(n) || (caveat && !/nvidia|geforce|quadro|\b[rg]tx\b|radeon|\bamd\b|\bati\b|intel|iris|\barc\b|adreno|qualcomm|snapdragon|mali|immortalis|apple|powervr|xclipse/i.test(n)); };
/** a crash of the graphics driver can put the browser on the processor in the middle of a match: ask again */
export function lookAgain(): boolean { name = null; caveat = false; return drawnBySoftware(); }
/** older chips built into the processor and most phones: they start on Medium, and High is tried later if there is time to spare */
export const modest = (): boolean => /\bU?HD Graphics\b|\bMali\b|Adreno|PowerVR|VideoCore|Vega [2-8]\b|Radeon\S* R[2-7] Graphics|GeForce (MX1\d\d|[789][1-4]0M?\b)/i.test(cardName());
