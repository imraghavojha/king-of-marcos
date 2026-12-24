// A small software renderer for looking at a hero's geometry on a machine without a graphics chip. Used by preview.py.
#include <math.h>
#include <stdlib.h>
typedef struct { float x, y, z, a, b, c; } V;  // clip-space place and world place
static void fill(const V *p, int id, int W, int H, float *depth, int *ids, float *world, int ortho) {
  float sx[3], sy[3], iw[3];
  for (int i = 0; i < 3; i++) { iw[i] = ortho ? 1.f : 1.f / p[i].z; sx[i] = (p[i].x * iw[i] * .5f + .5f) * W; sy[i] = (.5f - p[i].y * iw[i] * .5f) * H; }
  float area = (sx[1] - sx[0]) * (sy[2] - sy[0]) - (sx[2] - sx[0]) * (sy[1] - sy[0]);
  if (area >= 0) return;  // the kit draws both sides of what has two sides
  int x0 = (int)fmaxf(0, floorf(fminf(sx[0], fminf(sx[1], sx[2])))), x1 = (int)fminf(W - 1, ceilf(fmaxf(sx[0], fmaxf(sx[1], sx[2]))));
  int y0 = (int)fmaxf(0, floorf(fminf(sy[0], fminf(sy[1], sy[2])))), y1 = (int)fminf(H - 1, ceilf(fmaxf(sy[0], fmaxf(sy[1], sy[2]))));
  for (int y = y0; y <= y1; y++) for (int x = x0; x <= x1; x++) {
    float X = x + .5f, Y = y + .5f;
    float u = ((sx[1] - X) * (sy[2] - Y) - (sx[2] - X) * (sy[1] - Y)) / area, v = ((sx[2] - X) * (sy[0] - Y) - (sx[0] - X) * (sy[2] - Y)) / area, w = 1 - u - v;
    if (u < 0 || v < 0 || w < 0) continue;
    float q = u * iw[0] + v * iw[1] + w * iw[2], d = ortho ? u * p[0].z + v * p[1].z + w * p[2].z : 1.f / q;
    int k = y * W + x;
    if (d >= depth[k]) continue;
    depth[k] = d;
    if (ids) ids[k] = id;
    if (world) { float a = u * iw[0] / q, b = v * iw[1] / q, c = w * iw[2] / q; world[k * 3] = a * p[0].a + b * p[1].a + c * p[2].a; world[k * 3 + 1] = a * p[0].b + b * p[1].b + c * p[2].b; world[k * 3 + 2] = a * p[0].c + b * p[1].c + c * p[2].c; }
  }
}
static V mix(V p, V q, float t) { V r = { p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t, p.z + (q.z - p.z) * t, p.a + (q.a - p.a) * t, p.b + (q.b - p.b) * t, p.c + (q.c - p.c) * t }; return r; }
// m is 3 rows of 4: screen right, screen up, depth. Perspective divides by depth.
void raster(const float *tri, int n, const float *m, int W, int H, float *depth, int *ids, float *world, int ortho) {
  for (int i = 0; i < n; i++) {
    V p[3], c[4]; int k = 0;
    for (int j = 0; j < 3; j++) { const float *t = tri + i * 9 + j * 3; float o[3]; for (int r = 0; r < 3; r++) o[r] = m[r * 4] * t[0] + m[r * 4 + 1] * t[1] + m[r * 4 + 2] * t[2] + m[r * 4 + 3]; V v = { o[0], o[1], o[2], t[0], t[1], t[2] }; p[j] = v; }
    if (ortho) { fill(p, i, W, H, depth, ids, world, 1); continue; }
    const float near = .05f;
    for (int j = 0; j < 3; j++) { V a = p[j], b = p[(j + 1) % 3]; if (a.z >= near) c[k++] = a; if ((a.z >= near) != (b.z >= near)) c[k++] = mix(a, b, (near - a.z) / (b.z - a.z)); }
    for (int j = 2; j < k; j++) { V t[3] = { c[0], c[j - 1], c[j] }; fill(t, i, W, H, depth, ids, world, 0); }
  }
}
