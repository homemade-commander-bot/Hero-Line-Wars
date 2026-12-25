// Hot loops for the offline synthesiser. kit.py compiles and loads this (cc -O3 -shared) whenever it changes.
#include <math.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
#include <xmmintrin.h>
#define TAU 6.283185307179586
#define PI 3.141592653589793

void dsp_init(void) { _mm_setcsr(_mm_getcsr() | 0x8040); }  // flush denormals

static inline uint32_t xs(uint32_t *s) { uint32_t x = *s; x ^= x << 13; x ^= x >> 17; x ^= x << 5; return *s = x; }
static inline double uni(uint32_t *s) { return xs(s) * (2.0 / 4294967296.0) - 1; }
static inline double gau(uint32_t *s) { return uni(s) + uni(s) + uni(s); }  // sigma 1, bounded at 3
static inline double clampd(double x, double a, double b) { return x < a ? a : x > b ? b : x; }

// ---------------------------------------------------------------- filters
// Topology-preserving state variable filter, cutoff and Q per sample.
void svf(const double *x, const double *fc, const double *q, int n, double sr, double *lp, double *bp, double *hp) {
  double c1 = 0, c2 = 0;
  for (int i = 0; i < n; i++) {
    double g = tan(PI * clampd(fc[i], 8, sr * 0.48) / sr), k = 1.0 / q[i];
    double a1 = 1 / (1 + g * (g + k)), a2 = g * a1, a3 = g * a2, v3 = x[i] - c2;
    double v1 = a1 * c1 + a2 * v3, v2 = c2 + a2 * c1 + a3 * v3;
    c1 = 2 * v1 - c1; c2 = 2 * v2 - c2;
    lp[i] = v2; bp[i] = k * v1; hp[i] = x[i] - k * v1 - v2;
  }
}
// Bank of decaying resonators (rotating phasors: safe under pitch glide). glide = frequency multiplier per sample, or NULL.
void modal(const double *x, int n, const double *f, const double *a, const double *t60, int m, double sr, const double *glide, double *out) {
  int last = n; while (last > 0 && x[last - 1] == 0) last--;
  for (int j = 0; j < m; j++) {
    if (f[j] <= 0 || f[j] > sr * 0.47) continue;
    double r = exp(-6.907755 / (t60[j] * sr)), w = TAU * f[j] / sr, c = r * cos(w), s = r * sin(w), re = 0, im = 0, g = a[j];
    for (int i = 0; i < n; i++) {
      if (glide && !(i & 15)) { double ww = w * glide[i]; if (ww > 3) ww = 3; c = r * cos(ww); s = r * sin(ww); }
      double nr = re * c - im * s + g * x[i];
      im = re * s + im * c; re = nr; out[i] += im;
      if (i > last && !(i & 63) && re * re + im * im < 1e-18) break;
    }
  }
}
void follow(const double *x, int n, double att, double rel, double sr, double *out) {
  double a = exp(-1 / (att * sr)), r = exp(-1 / (rel * sr)), y = 0;
  for (int i = 0; i < n; i++) { double v = fabs(x[i]); y = v > y ? a * y + (1 - a) * v : r * y + (1 - r) * v; out[i] = y; }
}
// Variable delay in samples (doppler, chorus, flanger), 4-point Hermite.
void moddelay(const double *x, int n, const double *d, int m, double *out) {
  for (int i = 0; i < m; i++) {
    double p = i - d[i]; int k = (int)floor(p); double u = p - k;
#define AT(j) ((j) >= 0 && (j) < n ? x[j] : 0.0)
    double a = AT(k - 1), b = AT(k), c = AT(k + 1), e = AT(k + 2);
    out[i] = b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - e + u * (3 * (b - c) + e - a)));
  }
}

// ------------------------------------------------------------ oscillators
static inline double blep(double t, double dt) {
  if (t < dt) { t /= dt; return t + t - t * t - 1; }
  if (t > 1 - dt) { t = (t - 1) / dt; return t * t + t + t + 1; }
  return 0;
}
void saw(const double *f, int n, double sr, double ph, double *out) {
  for (int i = 0; i < n; i++) { double dt = f[i] / sr; out[i] = 2 * ph - 1 - blep(ph, dt); ph += dt; ph -= floor(ph); }
}
void pulse(const double *f, const double *w, int n, double sr, double ph, double *out) {
  for (int i = 0; i < n; i++) {
    double dt = f[i] / sr, p2 = ph + 1 - w[i]; p2 -= floor(p2);
    out[i] = (ph < w[i] ? 1.0 : -1.0) + blep(ph, dt) - blep(p2, dt); ph += dt; ph -= floor(ph);
  }
}
// Sum over k>=1 of r^k cos(k ph): a buzz whose brightness follows r, i.e. how hard a brass player blows.
void buzz(const double *f, const double *r, int n, double sr, double ph, double *out) {
  for (int i = 0; i < n; i++) {
    double q = clampd(r[i], 0, .97), c = cos(TAU * ph); out[i] = (q * c - q * q) / (1 - 2 * q * c + q * q); ph += f[i] / sr; ph -= floor(ph);
  }
}
// Extended Karplus-Strong. br 0..1 = loop brightness, ap = stiffness (all-pass), t60 in seconds.
void pluck(const double *x, int nx, int n, const double *f, double t60, double br, double ap, double sr, double *out) {
  enum { N = 1 << 14 }; static double b[N]; memset(b, 0, sizeof b);
  double z = 0, a1x = 0, a1y = 0, d = 0.5 * (1 - br);
  for (int i = 0; i < n; i++) {
    double L = sr / f[i] - d - (1 - ap) / (1 + ap), p = i - L + N * 4; int k = (int)p; double u = p - k;
    double A = b[(k - 1) & (N - 1)], B = b[k & (N - 1)], C = b[(k + 1) & (N - 1)], E = b[(k + 2) & (N - 1)];
    double y = B + 0.5 * u * (C - A + u * (2 * A - 5 * B + 4 * C - E + u * (3 * (B - C) + E - A)));
    double lp = (1 - d) * y + d * z; z = y; lp *= pow(10, -3.0 / (f[i] * t60));
    double w = ap * lp + a1x - ap * a1y; a1x = lp; a1y = w;
    out[i] = b[i & (N - 1)] = w + (i < nx ? x[i] : 0);
  }
}

// ----------------------------------------------------------------- throat
// One cycle of the Liljencrants-Fant glottal flow derivative, 16 tensenesses x 512 phases.
#define LFN 512
#define LFT 16
static double LF[LFT][LFN + 1], LO[LFT][LFN + 1]; static int lf_ready = 0;
static void lf_build(void) {
  for (int j = 0; j < LFT; j++) {
    double Rd = 2.7 - 2.3 * j / (LFT - 1), Ra = (-1 + 4.8 * Rd) / 100, Rk = (22.4 + 11.8 * Rd) / 100, Rg = (Rk / 4) * (0.5 + 1.2 * Rk) / (0.11 * Rd - Ra * (0.5 + 1.2 * Rk));
    if (Ra < 0.004) Ra = 0.004;
    double Tp = 1 / (2 * Rg), Te = Tp + Tp * Rk, eps = 1 / Ra, sh = exp(-eps * (1 - Te)), D = 1 - sh;
    double rhs = ((1 / eps) * (sh - 1) + (1 - Te) * sh) / D, up = (Te - Tp) / 2 - rhs, w = PI / Tp, s = sin(w * Te);
    double al = log(-PI * s * up / (Tp * 2)) / (Tp / 2 - Te), E0 = -1 / (s * exp(al * Te)), mean = 0;
    for (int i = 0; i <= LFN; i++) {
      double t = (double)i / LFN; LF[j][i] = t > Te ? (-exp(-eps * (t - Te)) + sh) / D : E0 * exp(al * t) * sin(w * t);
      LO[j][i] = t < Te ? pow(sin(PI * clampd(t / Te, 0, 1)), 0.7) : 0; if (i < LFN) mean += LF[j][i] / LFN;
    }
    for (int i = 0; i <= LFN; i++) LF[j][i] -= mean;
  }
  lf_ready = 1;
}
// Voice: glottal pulses (jitter, shimmer, period doubling, false-fold growl) + breath through a cascade of moving formants, plus frication.
// amp = loudness, vo = voicing (0 whispers). All controls are sampled every `ctl` samples (nc points); F/B are [nf][nc].
void voice(int n, double sr, int ctl, int nc, const double *f0, const double *amp, const double *vo, const double *tense, const double *asp, const double *jit, const double *shim,
           const double *sub, const double *grl, const double *grate, const double *F, const double *B, int nf, const double *fa, const double *ff, const double *fb, uint32_t seed, double *out) {
  if (!lf_ready) lf_build();
  uint32_t s = seed | 1; double ph = 1, dt = 0, pa = 1, gp = uni(&s) * 0.5 + 0.5, gr = 1, y1[8] = {0}, y2[8] = {0}, A[8], C1[8], C2[8], fc1 = 0, fc2 = 0, fg = 0, fk = 1, wander = 0; int odd = 0;
#define CT(a) (a[c] + (a[c + 1] - a[c]) * u)
  for (int i = 0; i < n; i++) {
    int c = i / ctl; double u = (double)(i % ctl) / ctl; if (c > nc - 2) { c = nc - 2; u = 1; }
    if (i % ctl == 0) {
      for (int k = 0; k < nf; k++) {
        double f = clampd(F[k * nc + c], 60, sr * .46), b = B[k * nc + c]; C2[k] = -exp(-TAU * b / sr); C1[k] = 2 * exp(-PI * b / sr) * cos(TAU * f / sr); A[k] = 1 - C1[k] - C2[k];
      }
      fg = tan(PI * clampd(ff[c], 100, sr * .46) / sr); fk = fb[c] / ff[c];
    }
    if (ph >= 1) {
      ph -= 1; odd ^= 1; double sb = CT(sub); wander += 0.18 * (gau(&s) - wander);
      double j = 1 + CT(jit) * (0.55 * gau(&s) + 0.9 * wander) + (odd ? sb * 0.07 : -sb * 0.05);
      pa = clampd(1 + CT(shim) * gau(&s) - (odd ? sb * 0.72 : 0), 0.06, 2.2); dt = CT(f0) * clampd(j, 0.4, 1.8) / sr;
    }
    gp += CT(grate) * gr / sr; if (gp >= 1) { gp -= 1; gr = 1 + 0.32 * gau(&s); if (gr < .4) gr = .4; }
    double te = clampd(CT(tense), 0, 1) * (LFT - 1), fj = floor(te); int j = (int)fj; if (j > LFT - 2) j = LFT - 2; double tj = te - j;
    double px = ph * LFN; int pi = (int)px; double pu = px - pi;
#define LK(T) ((1 - tj) * (T[j][pi] + pu * (T[j][pi + 1] - T[j][pi])) + tj * (T[j + 1][pi] + pu * (T[j + 1][pi + 1] - T[j + 1][pi])))
    double open = LK(LO), am = CT(amp), g = 1 - CT(grl) * pow(0.5 + 0.5 * cos(TAU * gp), 1.6), w = uni(&s);
    double v = CT(vo), x = g * am * (v * LK(LF) * pa + CT(asp) * w * (1 - v * (0.78 - 0.78 * open)));  // vo 0 = whisper
    ph += dt;
    for (int k = 0; k < nf; k++) { double y = A[k] * x + C1[k] * y1[k] + C2[k] * y2[k]; y2[k] = y1[k]; y1[k] = y; x = y; }
    double fr = CT(fa); if (fr > 1e-5) { double v3 = uni(&s) - fc2, a1 = 1 / (1 + fg * (fg + fk)), v1 = a1 * fc1 + fg * a1 * v3, v2 = fc2 + fg * v1; fc1 = 2 * v1 - fc1; fc2 = 2 * v2 - fc2; x += fr * fk * v1; }
    out[i] = x;
  }
}
