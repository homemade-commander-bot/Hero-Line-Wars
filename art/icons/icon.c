// Icon tracer: sphere-traces the sculpt kernel's shapes for one 128 px picture.
#include "../kit/sculpt.c"

// R: view->object rotation rows, t: object position in view space, s: scale. View space: x right, y up, z to the viewer, visible area [-1,1].
void iconTrace(const Node *nd, const float *pool, const PartRef *ps, int np, int S, float D, const float *R, const float *t0, float s, const float *L,
               int *part, float *pos, float *depth, float *sh) {
  float lo[3] = { L[0], L[1], L[2] }, l[3];
  for (int j = 0; j < 3; j++) l[j] = R[j * 3] * lo[0] + R[j * 3 + 1] * lo[1] + R[j * 3 + 2] * lo[2];
#pragma omp parallel for schedule(dynamic, 4)
  for (int y = 0; y < S; y++) for (int x = 0; x < S; x++) {
    int q = y * S + x; part[q] = -1; depth[q] = -1e9f; sh[q] = 1;
    float dx = (x + 0.5f) / S * 2 - 1, dy = 1 - (y + 0.5f) / S * 2, dz = -D, n = len3(dx, dy, dz); dx /= n; dy /= n; dz /= n;
    float ox = -t0[0], oy = -t0[1], oz = D - t0[2], o[3], d[3];
    for (int j = 0; j < 3; j++) { o[j] = (R[j * 3] * ox + R[j * 3 + 1] * oy + R[j * 3 + 2] * oz) / s; d[j] = R[j * 3] * dx + R[j * 3 + 1] * dy + R[j * 3 + 2] * dz; }
    float t = (D - 2.2f) / s, t1 = (D + 2.4f) / s, w[3]; int hit = 0;
    for (int i = 0; i < 140 && t < t1; i++) {
      for (int j = 0; j < 3; j++) w[j] = o[j] + d[j] * t;
      float v = evalScene(nd, pool, ps, np, w, 0.6f);
      if (v < 0.0016f) { hit = 1; break; }
      t += v * 0.8f;
    }
    if (!hit) continue;
    float best = 1e9f; int bi = 0;
    for (int i = 0; i < np; i++) { float v = evalNodes(nd + ps[i].first, ps[i].count, pool, w); if (v < best) { best = v; bi = i; } }
    part[q] = bi; for (int j = 0; j < 3; j++) pos[q * 3 + j] = w[j];
    depth[q] = D - t * s * -dz;
    float res = 1, u = 0.03f;
    for (int i = 0; i < 28 && u < 2.0f; i++) { float p[3] = { w[0] + l[0] * u, w[1] + l[1] * u, w[2] + l[2] * u }; float v = evalScene(nd, pool, ps, np, p, 0.5f); if (v < 0.002f) { res = 0; break; } res = fminf(res, 9 * v / u); u += clampf(v, 0.02f, 0.2f); }
    sh[q] = res;
  }
}
void noiseMany(const float *p, int n, float f, int oct, float *o) { for (int i = 0; i < n; i++) o[i] = fbm(p[i * 3] * f, p[i * 3 + 1] * f, p[i * 3 + 2] * f, oct); }
void cellMany(const float *p, int n, float f, float *o) { for (int i = 0; i < n; i++) { float s, c = cellular(p[i * 3] * f, p[i * 3 + 1] * f, p[i * 3 + 2] * f, &s); o[i] = s - c; } }
