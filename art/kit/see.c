// What can ever be seen of a champion? Every pose of every clip is drawn from all round into a depth buffer; a point counts as seen when nothing lies in front of it in at least one picture.
// The same pictures say how open to the sky a point is while it can be seen: a flank that lies in the dark under a hanging arm is not black any more once the arm goes up.
#include <math.h>
#include <stdlib.h>
#include <string.h>
#define MIN(a, b) ((a) < (b) ? (a) : (b))
#define MAX(a, b) ((a) > (b) ? (a) : (b))
/* V rest points, b0 b1 w1 skin, T triangles, M np * nb * 12 skin matrices (rows), D nd unit vectors towards the eye, px metres per pixel -> open (0..1, -1 = never seen), seen (how many pictures) */
void see(const float *V, const unsigned char *b0, const unsigned char *b1, const float *w1, int nv, const int *T, int nt, const float *M, int np, int nb, const float *D, int nd, float px, float *open, int *seen) {
  double *so = calloc(nv, sizeof(double)); int *co = calloc(nv, sizeof(int)); memset(seen, 0, nv * sizeof(int));
#pragma omp parallel
  {
    float *P = malloc(nv * 12), *N = malloc(nv * 12), *Q = malloc(nv * 12), *Z = NULL; size_t cap = 0; float *vis = malloc(nv * 4), *tot = malloc(nv * 4); double *ls = calloc(nv, sizeof(double)); int *lc = calloc(nv, sizeof(int)), *lk = calloc(nv, sizeof(int));
#pragma omp for schedule(dynamic, 1)
    for (int p = 0; p < np; p++) {
      const float *G = M + (size_t)p * nb * 12;
      for (int i = 0; i < nv; i++) { const float *v = V + i * 3, *a = G + b0[i] * 12, *b = G + b1[i] * 12, w = w1[i], u = 1 - w; for (int r = 0; r < 3; r++) { const float *x = a + r * 4, *y = b + r * 4; P[i * 3 + r] = u * (x[0] * v[0] + x[1] * v[1] + x[2] * v[2] + x[3]) + w * (y[0] * v[0] + y[1] * v[1] + y[2] * v[2] + y[3]); } }
      memset(N, 0, nv * 12);
      for (int t = 0; t < nt; t++) { const int *k = T + t * 3; const float *a = P + k[0] * 3, *b = P + k[1] * 3, *c = P + k[2] * 3; float e[3] = { b[0] - a[0], b[1] - a[1], b[2] - a[2] }, f[3] = { c[0] - a[0], c[1] - a[1], c[2] - a[2] }, n[3] = { e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0] }; for (int j = 0; j < 3; j++) for (int r = 0; r < 3; r++) N[k[j] * 3 + r] += n[r]; }
      for (int i = 0; i < nv; i++) { float *n = N + i * 3, l = sqrtf(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]); if (l > 1e-20f) { n[0] /= l; n[1] /= l; n[2] /= l; } }
      memset(vis, 0, nv * 4); memset(tot, 0, nv * 4);
      for (int q = 0; q < nd; q++) {
        const float *d = D + q * 3; float r[3] = { d[2], 0, -d[0] }, l = sqrtf(r[0] * r[0] + r[2] * r[2]); if (l < 1e-4f) { r[0] = 1; r[2] = 0; l = 1; } r[0] /= l; r[2] /= l; const float u[3] = { d[1] * r[2] - d[2] * r[1], d[2] * r[0] - d[0] * r[2], d[0] * r[1] - d[1] * r[0] }, s = 1 / px; // r x u = d
        float x0 = 1e9f, y0 = 1e9f, x1 = -1e9f, y1 = -1e9f;
        for (int i = 0; i < nv; i++) { const float *v = P + i * 3; float x = (v[0] * r[0] + v[2] * r[2]) * s, y = (v[0] * u[0] + v[1] * u[1] + v[2] * u[2]) * s; Q[i * 3] = x; Q[i * 3 + 1] = y; Q[i * 3 + 2] = v[0] * d[0] + v[1] * d[1] + v[2] * d[2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        x0 = floorf(x0) - 2; y0 = floorf(y0) - 2; int W = MIN(6000, (int)(x1 - x0) + 4), H = MIN(6000, (int)(y1 - y0) + 4); size_t n = (size_t)W * H; if (n > cap) { free(Z); Z = malloc(n * 4); cap = n; } for (size_t i = 0; i < n; i++) Z[i] = -1e9f;
        for (int t = 0; t < nt; t++) {
          const int *k = T + t * 3; const float *a = Q + k[0] * 3, *b = Q + k[1] * 3, *c = Q + k[2] * 3; float ar = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (ar <= 1e-7f) continue; // turned away
          int i0 = (int)ceilf(MIN(a[0], MIN(b[0], c[0])) - x0 - 0.5f), i1 = (int)floorf(MAX(a[0], MAX(b[0], c[0])) - x0 - 0.5f), j0 = (int)ceilf(MIN(a[1], MIN(b[1], c[1])) - y0 - 0.5f), j1 = (int)floorf(MAX(a[1], MAX(b[1], c[1])) - y0 - 0.5f); if (i0 > i1 || j0 > j1) continue; i0 = MAX(i0, 0); j0 = MAX(j0, 0); i1 = MIN(i1, W - 1); j1 = MIN(j1, H - 1); float in = 1 / ar;
          for (int j = j0; j <= j1; j++) for (int i = i0; i <= i1; i++) { float x = i + 0.5f + x0, y = j + 0.5f + y0, wa = (b[0] - x) * (c[1] - y) - (b[1] - y) * (c[0] - x), wb = (c[0] - x) * (a[1] - y) - (c[1] - y) * (a[0] - x), wc = ar - wa - wb; if (wa < 0 || wb < 0 || wc < 0) continue; float z = (wa * a[2] + wb * b[2] + wc * c[2]) * in, *o = Z + (size_t)j * W + i; if (z > *o) *o = z; }
        }
        for (int i = 0; i < nv; i++) {
          const float *m = N + i * 3; float c = m[0] * d[0] + m[1] * d[1] + m[2] * d[2]; if (c < 0.03f) continue; int x = (int)(Q[i * 3] - x0), y = (int)(Q[i * 3 + 1] - y0); if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) continue; const float *o = Z + (size_t)y * W + x; float z = MIN(o[0], MIN(MIN(o[1], o[-1]), MIN(o[W], o[-W]))), tol = MIN(0.012f, 0.0025f + px * sqrtf(1 - MIN(1, c * c)) / MAX(c, 0.12f)); tot[i] += c;
          if (Q[i * 3 + 2] >= o[0] - tol) vis[i] += c; if (Q[i * 3 + 2] >= z - tol) lk[i]++;
        }
      }
      for (int i = 0; i < nv; i++) if (tot[i] > 0.5f) { float f = vis[i] / tot[i]; if (f > 0.06f) { ls[i] += f; lc[i]++; } }
    }
#pragma omp critical
    for (int i = 0; i < nv; i++) { so[i] += ls[i]; co[i] += lc[i]; seen[i] += lk[i]; }
    free(P); free(N); free(Q); free(Z); free(vis); free(tot); free(ls); free(lc); free(lk);
  }
  for (int i = 0; i < nv; i++) open[i] = co[i] ? (float)(so[i] / co[i]) : -1; free(so); free(co);
}
