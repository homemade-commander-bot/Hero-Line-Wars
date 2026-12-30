// Sculpt kernel: signed-distance shapes -> dual-contoured mesh + baked shading attributes.
// Build: gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC -o libsculpt.so sculpt.c -lm
#include <math.h>
#include <stdlib.h>
#include <string.h>
#include <stdio.h>

typedef struct {
  int type;        // primitive
  int op;          // 0 union, 1 smooth union, 2 subtract, 3 smooth subtract, 4 intersect, 5 smooth intersect
  int mirror;      // evaluate at |x|
  int bone, boneM; // bone for x>=0 and for x<0 (same when not mirrored)
  int mat;
  int rigid;       // 1: vertices nearest to this node follow one bone only
  int poly, npoly; // slice of the point pool
  int dispType;
  float k, rnd, shell, scale, dispAmp, dispFreq;
  float M[12];     // world -> local rows
  float p[12];
  float col[3];
  float lo[3], hi[3]; // unused for now
} Node;

enum { SPHERE, ELLIPSOID, BOX, CAPSULE, CYL, CONE, TORUS, EXTRUDE, REVOLVE, TUBE, PLANE, SKIRT, GBEGIN, GEND, WEDGE, VOL };

static inline float clampf(float v, float a, float b) { return v < a ? a : (v > b ? b : v); }
static inline float mixf(float a, float b, float t) { return a + (b - a) * t; }
static inline float len2(float x, float y) { return sqrtf(x * x + y * y); }
static inline float len3(float x, float y, float z) { return sqrtf(x * x + y * y + z * z); }

// ---------------------------------------------------------------- noise
static inline unsigned hash3(int x, int y, int z) {
  unsigned h = (unsigned)x * 374761393u + (unsigned)y * 668265263u + (unsigned)z * 2147483647u;
  h = (h ^ (h >> 13)) * 1274126177u;
  return h ^ (h >> 16);
}
static inline float vnoise(float x, float y, float z) {
  int ix = (int)floorf(x), iy = (int)floorf(y), iz = (int)floorf(z);
  float fx = x - ix, fy = y - iy, fz = z - iz;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
#define H(a, b, c) ((float)(hash3(ix + a, iy + b, iz + c) & 0xffff) / 65535.0f)
  float a = mixf(mixf(H(0, 0, 0), H(1, 0, 0), fx), mixf(H(0, 1, 0), H(1, 1, 0), fx), fy);
  float b = mixf(mixf(H(0, 0, 1), H(1, 0, 1), fx), mixf(H(0, 1, 1), H(1, 1, 1), fx), fy);
#undef H
  return mixf(a, b, fz) * 2 - 1;
}
static float fbm(float x, float y, float z, int oct) {
  float s = 0, a = 0.5f;
  for (int i = 0; i < oct; i++) { s += a * vnoise(x, y, z); x = x * 2.03f + 7.1f; y = y * 2.03f + 3.7f; z = z * 2.03f + 1.3f; a *= 0.5f; }
  return s;
}
static float cellular(float x, float y, float z, float *second) {
  int ix = (int)floorf(x), iy = (int)floorf(y), iz = (int)floorf(z);
  float d1 = 9, d2 = 9;
  for (int c = -1; c <= 1; c++) for (int b = -1; b <= 1; b++) for (int a = -1; a <= 1; a++) {
    unsigned h = hash3(ix + a, iy + b, iz + c);
    float px = ix + a + (h & 255) / 255.0f, py = iy + b + ((h >> 8) & 255) / 255.0f, pz = iz + c + ((h >> 16) & 255) / 255.0f;
    float d = len3(px - x, py - y, pz - z);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  if (second) *second = d2;
  return d1;
}
static float displace(int type, float amp, float f, float x, float y, float z) {
  switch (type) {
    case 1: return amp * fbm(x * f, y * f, z * f, 3) * 1.6f;                         // organic lumps
    case 2: { float n = fbm(x * f, y * f, z * f, 4); return amp * (1 - 2 * fabsf(n) * 2.2f); }   // ridged rock / bark
    case 3: { float s; float c = cellular(x * f, y * f, z * f, &s); return amp * (clampf((s - c) * 2.2f, 0, 1) - 0.6f); } // plates / scales / cobbles
    case 4: { float s; float c = cellular(x * f, y * f, z * f, &s); return -amp * clampf(1 - c * 1.3f, 0, 1); }           // hammered dents
    case 5: return amp * fbm(x * f, y * f * 0.22f, z * f, 3) * 1.6f;                 // vertical strands (fur, bark)
    case 6: return amp * sinf(y * f * 6.2831853f);                                   // horizontal rings
    case 7: { float n = fbm(x * f, y * f, z * f, 2); return amp * (floorf(n * 5) / 5 * 1.4f); } // chiselled facets
  }
  return 0;
}

// ------------------------------------------------------------- 2D polygon
static float sdPoly(const float *v, int n, float px, float py, int stride) {
  float dx = px - v[0], dy = py - v[1], d = dx * dx + dy * dy, s = 1;
  for (int i = 0, j = n - 1; i < n; j = i, i++) {
    float vix = v[i * stride], viy = v[i * stride + 1], vjx = v[j * stride], vjy = v[j * stride + 1];
    float ex = vjx - vix, ey = vjy - viy, wx = px - vix, wy = py - viy;
    float t = clampf((wx * ex + wy * ey) / (ex * ex + ey * ey + 1e-12f), 0, 1);
    float bx = wx - ex * t, by = wy - ey * t, q = bx * bx + by * by;
    if (q < d) d = q;
    int c0 = py >= viy, c1 = py < vjy, c2 = ex * wy > ey * wx;
    if ((c0 && c1 && c2) || (!c0 && !c1 && !c2)) s = -s;
  }
  return s * sqrtf(d);
}

static float primDist(const Node *n, const float *pool, float x, float y, float z) {
  const float *p = n->p;
  float d;
  switch (n->type) {
    case SPHERE: d = len3(x, y, z) - p[0]; break;
    case ELLIPSOID: {
      float ax = x / p[0], ay = y / p[1], az = z / p[2];
      float k0 = len3(ax, ay, az);
      float k1 = len3(ax / p[0], ay / p[1], az / p[2]);
      float m = fminf(p[0], fminf(p[1], p[2]));
      d = k1 > 1e-6f ? k0 * (k0 - 1) / k1 : -m; if (k0 < 0.15f) d = fminf(d, -m * (1 - k0) * 0.9f);
      break;
    }
    case BOX: {
      float qx = fabsf(x) - p[0], qy = fabsf(y) - p[1], qz = fabsf(z) - p[2];
      // p[3], p[4]: taper of x / z half-size from bottom (y=-hy) to top (y=+hy)
      if (p[3] != 0 || p[4] != 0) { float u = clampf(y / (2 * p[1]) + 0.5f, 0, 1); qx = fabsf(x) - p[0] * (1 + p[3] * u); qz = fabsf(z) - p[2] * (1 + p[4] * u); }
      d = len3(fmaxf(qx, 0), fmaxf(qy, 0), fmaxf(qz, 0)) + fminf(fmaxf(qx, fmaxf(qy, qz)), 0);
      break;
    }
    case CAPSULE: { // along +Y from origin, length p[2], radii p[0] -> p[1], flatten x p[3], z p[4]
      float r1 = p[0], r2 = p[1], h = fmaxf(p[2], 1e-4f);
      float fx = p[3], fz = p[4], fm = fminf(fx, fz);
      float qx = len2(x / fx, z / fz) * (fm > 1 ? 1 : fm), qy = y;
      if (fm > 1) qx = len2(x / fx, z / fz);
      float b = clampf((r1 - r2) / h, -0.999f, 0.999f), a = sqrtf(1 - b * b);
      float k = -b * qx + a * qy;
      if (k < 0) d = len2(qx, qy) - r1;
      else if (k > a * h) d = len2(qx, qy - h) - r2;
      else d = qx * a + qy * b - r1;
      break;
    }
    case CYL: { // radius p[0], half height p[1], ellipse z ratio p[2]
      float r = len2(x, z / p[2]);
      float dx = (r - p[0]) * fminf(1, p[2]), dy = fabsf(y) - p[1];
      d = fminf(fmaxf(dx, dy), 0) + len2(fmaxf(dx, 0), fmaxf(dy, 0));
      break;
    }
    case CONE: { // capped cone along Y: r bottom p[0], r top p[1], half height p[2], ellipse z p[3]
      float qx = len2(x, z / p[3]) , qy = y;
      float r1 = p[0], r2 = p[1], h = p[2];
      float k1x = r2, k1y = h, k2x = r2 - r1, k2y = 2 * h;
      float cax = qx - fminf(qx, qy < 0 ? r1 : r2), cay = fabsf(qy) - h;
      float t = clampf(((k1x - qx) * k2x + (k1y - qy) * k2y) / (k2x * k2x + k2y * k2y), 0, 1);
      float cbx = qx - k1x + k2x * t, cby = qy - k1y + k2y * t;
      float s = (cbx < 0 && cay < 0) ? -1 : 1;
      d = s * sqrtf(fminf(cax * cax + cay * cay, cbx * cbx + cby * cby));
      break;
    }
    case TORUS: { // R p[0], tube radius p[1], tube height ratio p[2], ellipse z p[3]
      float r = len2(x, z / p[3]) - p[0];
      d = (len2(r, y / p[2]) - p[1]) * fminf(1, p[2]);
      break;
    }
    case EXTRUDE: { // polygon XY, half depth p[0], edge bevel slope p[1] (0 = flat faces), centre ridge p[2]
      float d2 = sdPoly(pool + n->poly, n->npoly, x, y, 2);
      float hz = p[0];
      if (p[1] > 0) {
        float t = fminf(hz, fmaxf(-d2, 0) * p[1] + p[2]);
        float dz = (fabsf(z) - t) / sqrtf(1 + p[1] * p[1]);
        d = fmaxf(d2, dz);
        if (d2 > 0 || dz > 0) { float a = fmaxf(d2, 0), b = fmaxf(dz, 0); if (a > 0 && b > 0) d = len2(a, b); }
      } else {
        float dz = fabsf(z) - hz;
        d = fminf(fmaxf(d2, dz), 0) + len2(fmaxf(d2, 0), fmaxf(dz, 0));
      }
      break;
    }
    case REVOLVE: { // polygon in (radius, y); ellipse z ratio p[0]
      float r = len2(x, z / p[0]);
      d = sdPoly(pool + n->poly, n->npoly, r, y, 2) * fminf(1, p[0]);
      break;
    }
    case TUBE: { // pool: x y z r sx sy sz per point; p[0] flatten along side vector (>1 wide)
      const float *v = pool + n->poly;
      float best = 1e9f, f = p[0];
      for (int i = 0; i + 1 < n->npoly; i++) {
        const float *a = v + i * 7, *b = a + 7;
        float ex = b[0] - a[0], ey = b[1] - a[1], ez = b[2] - a[2], wx = x - a[0], wy = y - a[1], wz = z - a[2];
        float l2 = ex * ex + ey * ey + ez * ez + 1e-9f;
        float t = clampf((wx * ex + wy * ey + wz * ez) / l2, 0, 1);
        float vx = wx - ex * t, vy = wy - ey * t, vz = wz - ez * t, r = mixf(a[3], b[3], t);
        if (f != 1) {
          float sx = mixf(a[4], b[4], t), sy = mixf(a[5], b[5], t), sz = mixf(a[6], b[6], t);
          float q = vx * sx + vy * sy + vz * sz, g = q * (1 - 1 / f);
          vx -= sx * g; vy -= sy * g; vz -= sz * g;
        }
        float dd = len3(vx, vy, vz) - r;
        if (dd < best) best = dd;
      }
      d = best;
      break;
    }
    case PLANE: d = x * p[0] + y * p[1] + z * p[2] - p[3]; break;
    case SKIRT: {
      // cloth cone hanging from y=0 to y=-H. p: rTop rBot H thick folds foldAmp ex ez arcCentre arcHalf pow hemWave
      float ax = x / p[6], az = z / p[7];
      float r = len2(ax, az), th = atan2f(ax, az);
      float u = clampf(-y / p[2], 0, 1);
      float rr = mixf(p[0], p[1], powf(u, p[10])) + p[5] * u * sinf(p[4] * th + 0.6f * sinf(th * 3));
      float hem = p[11] * sinf(p[4] * th * 0.5f + 1.3f);
      d = (fabsf(r - rr) - p[3] * (1 - 0.35f * u)) * 0.72f * fminf(1, fminf(p[6], p[7]));
      d = fmaxf(d, fmaxf(y, -(p[2] + hem) - y));
      if (p[9] < 3.14f) {
        float a = th - p[8]; while (a > 3.14159265f) a -= 6.2831853f; while (a < -3.14159265f) a += 6.2831853f;
        d = fmaxf(d, (fabsf(a) - p[9]) * r * 0.8f);
      }
      break;
    }
    case WEDGE: { // angular wedge around Y (keep |angle - p0| < p1), angle measured from +Z toward +X
      float a = atan2f(x, z) - p[0]; while (a > 3.14159265f) a -= 6.2831853f; while (a < -3.14159265f) a += 6.2831853f;
      d = (fabsf(a) - p[1]) * len2(x, z) * 0.8f; break;
    }
    case VOL: { // distances on a grid (a body, see body.py), smooth between the points. p: nx ny nz x0 y0 z0 cell offset; one half is stored, the other is its mirror image, unless p[8] says the grid is whole
      int nx = (int)p[0], ny = (int)p[1], nz = (int)p[2]; float c = p[6], gx = ((p[8] > 0 ? x : fabsf(x)) - p[3]) / c, gy = (y - p[4]) / c, gz = (z - p[5]) / c;
      float qx = clampf(gx, 1, nx - 2.001f), qy = clampf(gy, 1, ny - 2.001f), qz = clampf(gz, 1, nz - 2.001f), out = len3(gx - qx, gy - qy, gz - qz) * c;
      int ix = (int)(qx + .5f), iy = (int)(qy + .5f), iz = (int)(qz + .5f); float fx = qx - ix, fy = qy - iy, fz = qz - iz;
      float wx[3] = { .5f * (.5f - fx) * (.5f - fx), .75f - fx * fx, .5f * (.5f + fx) * (.5f + fx) }, wy[3] = { .5f * (.5f - fy) * (.5f - fy), .75f - fy * fy, .5f * (.5f + fy) * (.5f + fy) }, wz[3] = { .5f * (.5f - fz) * (.5f - fz), .75f - fz * fz, .5f * (.5f + fz) * (.5f + fz) };
      const float *g = pool + n->poly; float v = 0;
      for (int k = 0; k < 3; k++) for (int j = 0; j < 3; j++) { const float *r = g + ((iz + k - 1) * (long)ny + iy + j - 1) * nx + ix - 1; v += wz[k] * wy[j] * (wx[0] * r[0] + wx[1] * r[1] + wx[2] * r[2]); }
      d = (out > 0 ? fmaxf(v, 0) + out : v) - p[7]; break;
    }
    default: d = 1e9f;
  }
  return d;
}

static inline float nodeDist(const Node *n, const float *pool, const float *w) {
  float wx = n->mirror ? fabsf(w[0]) : w[0];
  const float *M = n->M;
  float x = M[0] * wx + M[1] * w[1] + M[2] * w[2] + M[3];
  float y = M[4] * wx + M[5] * w[1] + M[6] * w[2] + M[7];
  float z = M[8] * wx + M[9] * w[1] + M[10] * w[2] + M[11];
  float d = primDist(n, pool, x, y, z) * n->scale - n->rnd;
  if (n->shell > 0) d = fmaxf(d, -d - n->shell);
  if (n->dispAmp != 0 && d < n->dispAmp * 3 + 0.08f) d -= displace(n->dispType, n->dispAmp, n->dispFreq, wx, w[1], w[2]);
  return d;
}

static inline float combine(float a, float b, int op, float k) {
  switch (op) {
    case 0: return fminf(a, b);
    case 1: { float h = fmaxf(k - fabsf(a - b), 0) / k; return fminf(a, b) - h * h * k * 0.25f; }
    case 2: return fmaxf(a, -b);
    case 3: { float h = fmaxf(k - fabsf(a + b), 0) / k; return fmaxf(a, -b) + h * h * k * 0.25f; }
    case 4: return fmaxf(a, b);
    case 5: { float h = fmaxf(k - fabsf(a - b), 0) / k; return fmaxf(a, b) + h * h * k * 0.25f; }
  }
  return a;
}

float evalNodes(const Node *nd, int n, const float *pool, const float *w) {
  float st[8]; int so[8]; float sk[8]; int sp = 0;
  float d = 1e9f;
  for (int i = 0; i < n; i++) {
    const Node *a = nd + i;
    if (a->type == GBEGIN) { st[sp] = d; so[sp] = a->op; sk[sp] = a->k; sp++; d = 1e9f; continue; }
    if (a->type == GEND) { sp--; float g = d - a->rnd; if (a->shell > 0) g = fmaxf(g, -g - a->shell); d = combine(st[sp], g, so[sp], sk[sp]); continue; }
    d = combine(d, nodeDist(a, pool, w), a->op, a->k);
  }
  return d;
}

// ------------------------------------------------------------ whole model
typedef struct { int first, count; float lo[3], hi[3]; int noAO; } PartRef;

static float evalScene(const Node *nd, const float *pool, const PartRef *ps, int np, const float *w, float cap) {
  float best = cap;
  for (int i = 0; i < np; i++) {
    const PartRef *q = ps + i;
    if (q->noAO) continue;
    float dx = fmaxf(fmaxf(q->lo[0] - w[0], w[0] - q->hi[0]), 0), dy = fmaxf(fmaxf(q->lo[1] - w[1], w[1] - q->hi[1]), 0), dz = fmaxf(fmaxf(q->lo[2] - w[2], w[2] - q->hi[2]), 0);
    if (dx * dx + dy * dy + dz * dz > best * best) continue;
    float d = evalNodes(nd + q->first, q->count, pool, w);
    if (d < best) best = d;
  }
  return best;
}

void evalMany(const Node *nd, int n, const float *pool, const float *pts, int m, float *out) {
#pragma omp parallel for schedule(static, 256)
  for (int i = 0; i < m; i++) out[i] = evalNodes(nd, n, pool, pts + i * 3);
}

// ---------------------------------------------------------- dual contouring
#define B 8
typedef struct { float v[(B + 1) * (B + 1) * (B + 1)]; int id[B * B * B]; } Block;

static const int EDGE[12][2] = { {0,1},{2,3},{4,5},{6,7},{0,2},{1,3},{4,6},{5,7},{0,4},{1,5},{2,6},{3,7} };

// Returns vertex count (tris via *nt). Caller provides big buffers.
int contour(const Node *nd, int n, const float *pool, const float *lo, const float *hi, float h, float sharp,
            float *V, int maxV, int *T, int maxT, int *nt) {
  int c[3], bn[3];
  for (int i = 0; i < 3; i++) { c[i] = (int)ceilf((hi[i] - lo[i]) / h) + 1; bn[i] = (c[i] + B - 1) / B; }
  long nb = (long)bn[0] * bn[1] * bn[2];
  Block **bl = calloc(nb, sizeof(Block *));
  float half = 0.5f * B * h, rad = half * 1.7321f + h;
#pragma omp parallel for schedule(dynamic, 64)
  for (long q = 0; q < nb; q++) {
    int bx = q % bn[0], by = (q / bn[0]) % bn[1], bz = q / ((long)bn[0] * bn[1]);
    float w[3] = { lo[0] + (bx * B) * h + half, lo[1] + (by * B) * h + half, lo[2] + (bz * B) * h + half };
    float d = evalNodes(nd, n, pool, w);
    if (fabsf(d) > rad * 1.35f) continue;
    Block *b = malloc(sizeof(Block));
    int i = 0, neg = 0, pos = 0;
    for (int z = 0; z <= B; z++) for (int y = 0; y <= B; y++) for (int x = 0; x <= B; x++) {
      float p[3] = { lo[0] + (bx * B + x) * h, lo[1] + (by * B + y) * h, lo[2] + (bz * B + z) * h };
      float v = evalNodes(nd, n, pool, p);
      b->v[i++] = v; if (v < 0) neg = 1; else pos = 1;
    }
    if (!(neg && pos)) { free(b); continue; }
    memset(b->id, -1, sizeof(b->id));
    bl[q] = b;
  }
  int nv = 0;
  // vertices
  for (long q = 0; q < nb; q++) if (bl[q]) {
    Block *b = bl[q];
    int bx = q % bn[0], by = (q / bn[0]) % bn[1], bz = q / ((long)bn[0] * bn[1]);
    for (int z = 0; z < B; z++) for (int y = 0; y < B; y++) for (int x = 0; x < B; x++) {
      int s = 0;
      for (int k = 0; k < 8; k++) if (b->v[(x + (k & 1)) + (y + ((k >> 1) & 1)) * (B + 1) + (z + (k >> 2)) * (B + 1) * (B + 1)] < 0) s |= 1 << k;
      if (s == 0 || s == 255) continue;
      if (nv >= maxV) goto overflow;
      b->id[x + y * B + z * B * B] = nv;
      V[nv * 3] = bx * B + x; V[nv * 3 + 1] = by * B + y; V[nv * 3 + 2] = bz * B + z; // cell index, solved below
      nv++;
    }
  }
#pragma omp parallel for schedule(dynamic, 256)
  for (int vi = 0; vi < nv; vi++) {
    int cx = (int)V[vi * 3], cy = (int)V[vi * 3 + 1], cz = (int)V[vi * 3 + 2];
    Block *b = bl[(cx / B) + (long)(cy / B) * bn[0] + (long)(cz / B) * bn[0] * bn[1]];
    int x = cx % B, y = cy % B, z = cz % B;
    float cv[8];
    for (int k = 0; k < 8; k++) cv[k] = b->v[(x + (k & 1)) + (y + ((k >> 1) & 1)) * (B + 1) + (z + (k >> 2)) * (B + 1) * (B + 1)];
    float mp[3] = {0,0,0}, P[12][3], N[12][3]; int m = 0;
    for (int e = 0; e < 12; e++) {
      int a = EDGE[e][0], g = EDGE[e][1];
      if ((cv[a] < 0) == (cv[g] < 0)) continue;
      float pa[3] = { lo[0] + (cx + (a & 1)) * h, lo[1] + (cy + ((a >> 1) & 1)) * h, lo[2] + (cz + (a >> 2)) * h };
      float pb[3] = { lo[0] + (cx + (g & 1)) * h, lo[1] + (cy + ((g >> 1) & 1)) * h, lo[2] + (cz + (g >> 2)) * h };
      float ta = 0, tb = 1, fa = cv[a], fb = cv[g], t = fa / (fa - fb), pp[3];
      for (int it = 0; it < 4; it++) {
        for (int j = 0; j < 3; j++) pp[j] = mixf(pa[j], pb[j], t);
        float f = evalNodes(nd, n, pool, pp);
        if ((f < 0) == (fa < 0)) { ta = t; fa = f; } else { tb = t; fb = f; }
        float den = fa - fb; t = fabsf(den) > 1e-9f ? ta + (tb - ta) * clampf(fa / den, 0.08f, 0.92f) : 0.5f * (ta + tb);
      }
      for (int j = 0; j < 3; j++) pp[j] = mixf(pa[j], pb[j], t);
      float eps = h * 0.18f, g3[3];
      for (int j = 0; j < 3; j++) { float s0 = pp[j]; pp[j] = s0 + eps; float u = evalNodes(nd, n, pool, pp); pp[j] = s0 - eps; float v = evalNodes(nd, n, pool, pp); pp[j] = s0; g3[j] = u - v; }
      float l = len3(g3[0], g3[1], g3[2]); if (l < 1e-9f) l = 1;
      for (int j = 0; j < 3; j++) { N[m][j] = g3[j] / l; P[m][j] = pp[j]; mp[j] += pp[j]; }
      m++;
    }
    for (int j = 0; j < 3; j++) mp[j] /= m;
    float A[6] = {0,0,0,0,0,0}, bb[3] = {0,0,0}; // xx xy xz yy yz zz
    for (int i = 0; i < m; i++) {
      float *q = N[i]; float r = q[0] * (P[i][0] - mp[0]) + q[1] * (P[i][1] - mp[1]) + q[2] * (P[i][2] - mp[2]);
      A[0] += q[0] * q[0]; A[1] += q[0] * q[1]; A[2] += q[0] * q[2]; A[3] += q[1] * q[1]; A[4] += q[1] * q[2]; A[5] += q[2] * q[2];
      for (int j = 0; j < 3; j++) bb[j] += q[j] * r;
    }
    float lam = sharp; A[0] += lam; A[3] += lam; A[5] += lam;
    float d0 = A[3] * A[5] - A[4] * A[4], d1 = A[2] * A[4] - A[1] * A[5], d2 = A[1] * A[4] - A[2] * A[3];
    float det = A[0] * d0 + A[1] * d1 + A[2] * d2;
    float X[3] = {0,0,0};
    if (fabsf(det) > 1e-9f) {
      X[0] = (d0 * bb[0] + d1 * bb[1] + d2 * bb[2]) / det;
      X[1] = (d1 * bb[0] + (A[0] * A[5] - A[2] * A[2]) * bb[1] + (A[1] * A[2] - A[0] * A[4]) * bb[2]) / det;
      X[2] = (d2 * bb[0] + (A[1] * A[2] - A[0] * A[4]) * bb[1] + (A[0] * A[3] - A[1] * A[1]) * bb[2]) / det;
    }
    float cl[3] = { lo[0] + cx * h, lo[1] + cy * h, lo[2] + cz * h };
    for (int j = 0; j < 3; j++) V[vi * 3 + j] = clampf(mp[j] + X[j], cl[j] - h * 0.05f, cl[j] + h * 1.05f);
  }
  // faces
  int tc = 0;
#define CELL(X, Y, Z) ({ int _r = -1; if ((X) >= 0 && (Y) >= 0 && (Z) >= 0 && (X) < bn[0] * B && (Y) < bn[1] * B && (Z) < bn[2] * B) { Block *_b = bl[(X) / B + (long)((Y) / B) * bn[0] + (long)((Z) / B) * bn[0] * bn[1]]; if (_b) _r = _b->id[(X) % B + ((Y) % B) * B + ((Z) % B) * B * B]; } _r; })
  for (long q = 0; q < nb; q++) if (bl[q]) {
    Block *b = bl[q];
    int bx = (q % bn[0]) * B, by = ((q / bn[0]) % bn[1]) * B, bz = (q / ((long)bn[0] * bn[1])) * B;
    for (int z = 0; z < B; z++) for (int y = 0; y < B; y++) for (int x = 0; x < B; x++) {
      float v0 = b->v[x + y * (B + 1) + z * (B + 1) * (B + 1)];
      for (int ax = 0; ax < 3; ax++) {
        float v1 = b->v[(x + (ax == 0)) + (y + (ax == 1)) * (B + 1) + (z + (ax == 2)) * (B + 1) * (B + 1)];
        if ((v0 < 0) == (v1 < 0)) continue;
        int X = bx + x, Y = by + y, Z = bz + z, a0, a1, a2, a3;
        if (ax == 0) { a0 = CELL(X, Y - 1, Z - 1); a1 = CELL(X, Y, Z - 1); a2 = CELL(X, Y, Z); a3 = CELL(X, Y - 1, Z); }
        else if (ax == 1) { a0 = CELL(X - 1, Y, Z - 1); a1 = CELL(X - 1, Y, Z); a2 = CELL(X, Y, Z); a3 = CELL(X, Y, Z - 1); }
        else { a0 = CELL(X - 1, Y - 1, Z); a1 = CELL(X, Y - 1, Z); a2 = CELL(X, Y, Z); a3 = CELL(X - 1, Y, Z); }
        if (a0 < 0 || a1 < 0 || a2 < 0 || a3 < 0) continue;
        if (tc + 2 > maxT) goto overflow;
        if (v0 >= 0) { int t = a1; a1 = a3; a3 = t; } // outward winding
        float *p0 = V + a0 * 3, *p1 = V + a1 * 3, *p2 = V + a2 * 3, *p3 = V + a3 * 3;
        float da = (p0[0]-p2[0])*(p0[0]-p2[0]) + (p0[1]-p2[1])*(p0[1]-p2[1]) + (p0[2]-p2[2])*(p0[2]-p2[2]);
        float db = (p1[0]-p3[0])*(p1[0]-p3[0]) + (p1[1]-p3[1])*(p1[1]-p3[1]) + (p1[2]-p3[2])*(p1[2]-p3[2]);
        int *t = T + tc * 3;
        if (da <= db) { t[0] = a0; t[1] = a1; t[2] = a2; t[3] = a0; t[4] = a2; t[5] = a3; }
        else { t[0] = a0; t[1] = a1; t[2] = a3; t[3] = a1; t[4] = a2; t[5] = a3; }
        tc += 2;
      }
    }
  }
  for (long q = 0; q < nb; q++) free(bl[q]);
  free(bl);
  *nt = tc;
  return nv;
overflow:
  for (long q = 0; q < nb; q++) free(bl[q]);
  free(bl);
  *nt = 0;
  return -1;
}

// ------------------------------------------------------------- attributes
// out per vertex: normal3, colour3, mat, ao, curvature, bone0, bone1, w1, insideOther
void shade(const Node *nd, const float *pool, const PartRef *ps, int np, int part, const float *V, int nv, float h,
           float aoRad, int aoDirs, float *O) {
  const PartRef *me = ps + part;
  const Node *a = nd + me->first; int n = me->count;
#pragma omp parallel for schedule(dynamic, 64)
  for (int i = 0; i < nv; i++) {
    float w[3] = { V[i * 3], V[i * 3 + 1], V[i * 3 + 2] }, *o = O + i * 13;
    // normal
    float e = h * 0.45f, g[3];
    for (int j = 0; j < 3; j++) { float s = w[j]; w[j] = s + e; float u = evalNodes(a, n, pool, w); w[j] = s - e; float v = evalNodes(a, n, pool, w); w[j] = s; g[j] = u - v; }
    float l = len3(g[0], g[1], g[2]); if (l < 1e-9f) { g[1] = 1; l = 1; }
    for (int j = 0; j < 3; j++) { g[j] /= l; o[j] = g[j]; }
    // curvature: laplacian of the distance field, two radii
    float cur = 0, d0 = evalNodes(a, n, pool, w);
    for (int r = 0; r < 2; r++) {
      float ee = h * (r ? 3.2f : 1.4f), s6 = 0;
      for (int j = 0; j < 3; j++) { float s = w[j]; w[j] = s + ee; s6 += evalNodes(a, n, pool, w); w[j] = s - ee; s6 += evalNodes(a, n, pool, w); w[j] = s; }
      cur += (s6 - 6 * d0) / ee * 0.5f;
    }
    o[8] = clampf(cur, -1, 1);
    // material / colour / bones by proximity to additive nodes
    float best = 1e9f; int bi = 0;
    float ds[256]; int m = n > 256 ? 256 : n;
    for (int j = 0; j < m; j++) {
      const Node *q = a + j; ds[j] = 1e9f;
      if (q->type == GBEGIN || q->type == GEND || (q->op != 0 && q->op != 1) || q->bone < 0) continue;
      ds[j] = nodeDist(q, pool, w);
      if (ds[j] < best) { best = ds[j]; bi = j; }
    }
    float cw = 0, col[3] = {0,0,0};
    float bw[64]; memset(bw, 0, sizeof(bw));
    const Node *bn = a + bi;
    for (int j = 0; j < m; j++) if (ds[j] < 1e8f) {
      const Node *q = a + j;
      float kk = fminf(q->k, bn->k); float sg = kk > 0 ? kk * 0.22f + 1e-4f : 1e-4f;
      float x = expf(-fmaxf(ds[j] - best, 0) / sg);
      if (q->mat == bn->mat || kk > 0) { cw += x; for (int c = 0; c < 3; c++) col[c] += x * q->col[c]; }
      if (!bn->rigid) {
        float sb = fmaxf(q->k, 0.05f) * 0.42f;
        float y = expf(-fmaxf(ds[j] - best, 0) / sb);
        int b = (q->mirror && w[0] < 0) ? q->boneM : q->bone;
        if (b >= 0 && b < 64) bw[b] += y;
      }
    }
    for (int c = 0; c < 3; c++) o[3 + c] = cw > 0 ? col[c] / cw : bn->col[c];
    o[6] = bn->mat;
    if (bn->rigid) { o[9] = o[10] = (bn->mirror && w[0] < 0) ? bn->boneM : bn->bone; o[11] = 0; }
    else {
      int b0 = 0, b1 = 0; float w0 = -1, w1 = -1;
      for (int b = 0; b < 64; b++) { if (bw[b] > w0) { w1 = w0; b1 = b0; w0 = bw[b]; b0 = b; } else if (bw[b] > w1) { w1 = bw[b]; b1 = b; } }
      if (w1 <= 0) { b1 = b0; w1 = 0; }
      o[9] = b0; o[10] = b1; o[11] = w1 / (w0 + w1);
    }
    // ambient occlusion + sky visibility against the whole model
    float T1[3], T2[3];
    if (fabsf(g[1]) < 0.9f) { T1[0] = g[2]; T1[1] = 0; T1[2] = -g[0]; } else { T1[0] = 0; T1[1] = -g[2]; T1[2] = g[1]; }
    float tl = len3(T1[0], T1[1], T1[2]); for (int j = 0; j < 3; j++) T1[j] /= tl;
    T2[0] = g[1] * T1[2] - g[2] * T1[1]; T2[1] = g[2] * T1[0] - g[0] * T1[2]; T2[2] = g[0] * T1[1] - g[1] * T1[0];
    float occ = 0, tot = 0;
    for (int k = 0; k < aoDirs; k++) {
      float u = (k + 0.5f) / aoDirs, ph = k * 2.399963f;
      float r = sqrtf(u), cz = sqrtf(1 - u);
      float dx = r * cosf(ph), dy = r * sinf(ph);
      float dir[3]; for (int j = 0; j < 3; j++) dir[j] = T1[j] * dx + T2[j] * dy + g[j] * cz;
      float vis = 1, t = aoRad * 0.09f + h * 0.6f;
      for (int s = 0; s < 6; s++) {
        float q[3] = { w[0] + g[0] * h * 0.5f + dir[0] * t, w[1] + g[1] * h * 0.5f + dir[1] * t, w[2] + g[2] * h * 0.5f + dir[2] * t };
        float d = evalScene(nd, pool, ps, np, q, aoRad);
        float v = clampf(d / t * 2.6f, 0, 1); if (v < vis) vis = v;
        if (vis < 0.02f) break;
        t *= 1.62f; if (t > aoRad * 1.5f) break;
      }
      float wt = 0.45f + 0.55f * clampf(dir[1] * 0.5f + 0.5f, 0, 1);
      occ += vis * wt; tot += wt;
    }
    o[7] = occ / tot;
    float hidden = 0;
    if (o[7] < 0.16f) { // very dark spot: is there any straight line out? if not, nobody can ever see it
      hidden = 1;
      for (int k = 0; k < 48 && hidden; k++) {
        float u = (k + 0.5f) / 48, ph = k * 2.399963f, r = sqrtf(u), cz = sqrtf(1 - u) + 0.02f, dir[3];
        for (int j = 0; j < 3; j++) dir[j] = T1[j] * r * cosf(ph) + T2[j] * r * sinf(ph) + g[j] * cz;
        float t = h * 0.9f; int esc = 0;
        for (int s = 0; s < 22; s++) { float q[3] = { w[0] + dir[0] * t, w[1] + dir[1] * t, w[2] + dir[2] * t }; float d = evalScene(nd, pool, ps, np, q, 0.5f); if (d < h * 0.12f) break; t += fmaxf(d * 0.85f, h * 0.25f); if (t > 1.1f) { esc = 1; break; } }
        if (esc) hidden = 0;
      }
    }
    // buried inside another part that moves with the same bone?
    float ins = hidden;
    for (int p = 0; p < np; p++) if (p != part && !ps[p].noAO) {
      const PartRef *q = ps + p;
      if (w[0] < q->lo[0] || w[0] > q->hi[0] || w[1] < q->lo[1] || w[1] > q->hi[1] || w[2] < q->lo[2] || w[2] > q->hi[2]) continue;
      float d = evalNodes(nd + q->first, q->count, pool, w);
      if (-d > ins) ins = -d;
    }
    o[12] = ins;
  }
}

int nodeSize(void) { return sizeof(Node); }
int partSize(void) { return sizeof(PartRef); }
