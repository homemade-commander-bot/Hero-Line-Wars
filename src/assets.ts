// One packed asset file: [u32 header length][JSON {path:[offset,length]}][bytes], gzipped. Embedded in the page as base64 chunks, or fetched as pack.bin.
export type Pack = Record<string, ArrayBuffer>;
async function gunzip(parts: BlobPart[]): Promise<ArrayBuffer> { return new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }
export async function loadPack(on: (p: number) => void): Promise<Pack> {
  const els = [...document.querySelectorAll<HTMLScriptElement>('script.pk')]; const parts: BlobPart[] = [];
  if (els.length) { for (let i = 0; i < els.length; i++) { const b = atob(els[i].textContent!.trim()), u = new Uint8Array(b.length); for (let j = 0; j < b.length; j++) u[j] = b.charCodeAt(j); parts.push(u); els[i].remove(); on((i + 1) / els.length * 0.7); await new Promise(r => setTimeout(r, 0)); } }
  else { const r = await fetch('pack.bin'); if (!r.ok || !r.body) throw new Error('pack.bin ' + r.status); const total = +(r.headers.get('content-length') ?? 9e6), rd = r.body.getReader(); let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value as any); n += value.length; on(Math.min(0.7, n / total * 0.7)); } }
  const buf = await gunzip(parts), hl = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))) as Record<string, [number, number]>, base = 4 + hl, out: Pack = {}; for (const k in h) out[k] = buf.slice(base + h[k][0], base + h[k][0] + h[k][1]); on(0.8); return out;
}
