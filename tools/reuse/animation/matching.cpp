// The original search (orangeduck/Motion-Matching, MIT) on our recordings and our questions.
//   clang++ -O2 -std=c++17 -I <Motion-Matching> tools/reuse/animation/matching.cpp -o match && ./match <folder>
#include <stdlib.h>
#include "character.h"
#include "database.h"
#include <chrono>
#include <string>
#include <vector>
static int maxi(int a, int b) { return a > b ? a : b; }
static int mini(int a, int b) { return a < b ? a : b; }
static std::vector<float> floats(std::string p) { FILE* f = fopen(p.c_str(), "rb"); fseek(f, 0, SEEK_END); size_t n = ftell(f) / 4; rewind(f); std::vector<float> v(n); fread(v.data(), 4, n, f); fclose(f); return v; }
int main(int, char** arg) {
  std::string d = arg[1]; int N, R, Q, from, w0, w1; FILE* m = fopen((d + "/meta.txt").c_str(), "r"); fscanf(m, "%d %d %d %d %d %d", &N, &R, &Q, &from, &w0, &w1);
  auto F = floats(d + "/features.bin"), A = floats(d + "/asked.bin"); std::vector<int> G(R * 2); { FILE* f = fopen((d + "/ranges.bin").c_str(), "rb"); fread(G.data(), 4, R * 2, f); }
  const int D = 27, sizes[] = {3,3,3,3,3,2,2,2,2,2,2}; const float weights[] = {1.55f,1.55f,.78f,.78f,.9f,1.7f,.45f,1.45f,.5f,1.23f,.45f};
  database db; db.features.resize(N, D); db.features_offset.resize(D); db.features_scale.resize(D); db.bone_positions.resize(N, 1);
  for (int i = 0; i < N; i++) for (int j = 0; j < D; j++) db.features(i, j) = F[i * D + j];
  for (int k = 0, o = 0; k < 11; o += sizes[k++]) normalize_feature(db.features, db.features_offset, db.features_scale, o, sizes[k], weights[k]);
  database_build_bounds(db);
  // Only every second picture, as ours looks: what is left of the difference then?
  { int same = 0; for (int q = 0; q < Q; q++) { const float* a = &A[q * 30]; int f = (int)a[0], walk = (int)a[1], ours = (int)a[2], lo = walk ? w0 : from, hi = walk ? w1 : N - 1, last = 0;
      auto end = [&](int i) { for (int r = 0; r < R; r++) if (i >= G[2*r] && i < G[2*r+1]) return G[2*r+1] - 1; return -1; };
      auto price = [&](int i) { float c = 0; for (int j = 0; j < D; j++) c += squaref((a[3 + j] - db.features_offset(j)) / db.features_scale(j) - db.features(i, j)); return c; };
      int best = -1; float cost = FLT_MAX; last = end(f); if (f >= lo && f <= hi && f + 15 < last) { best = f; cost = price(f) - 3.5f; }
      for (int i = lo; i <= hi; i += 2) { if (i + 15 >= end(i) || (abs(i - f) < 10 && cost < FLT_MAX)) continue; float c = price(i); if (c < cost) { best = i; cost = c; } } same += best == ours; }
    printf("its feature scaling, every frame looked at in turn, but only every second one: same frame %.1f%% of %d\n", 100. * same / Q, Q); }
  struct Set { const char* name; float cost; int end, near; bool narrow; } sets[] = {{"its search, our numbers and ranges", 3.5f, 15, 10, true}, {"its search, its own numbers, our ranges", 0, 20, 20, true}, {"its search, its own numbers, every take", 0, 20, 20, false}};
  auto take = [&](int f) { for (int r = 0; r < R; r++) if (f >= G[2*r] && f < G[2*r+1]) return r; return -1; };
  for (auto& s : sets) {
    int same = 0, near = 0, sameTake = 0, stays = 0, oursStays = 0; double worse = 0, worst = 0, us = 0, total = 0;
    for (int q = 0; q < Q; q++) {
      const float* a = &A[q * 30]; int f = (int)a[0], walk = (int)a[1], ours = (int)a[2], lo = !s.narrow ? 0 : walk ? w0 : from, hi = !s.narrow ? N - 1 : walk ? w1 : N - 1;
      std::vector<int> b, e; for (int r = 0; r < R; r++) { int x = maxi(G[2*r], lo), y = mini(G[2*r+1], hi + 1); if (y > x) { b.push_back(x); e.push_back(y); } }
      db.range_starts.resize(b.size()); db.range_stops.resize(b.size()); for (size_t i = 0; i < b.size(); i++) { db.range_starts(i) = b[i]; db.range_stops(i) = e[i]; }
      array1d<float> query(D); for (int j = 0; j < D; j++) query(j) = a[3 + j];
      int r = take(f); bool goes = f >= lo && f <= hi && f + 15 < G[2*r+1] - 1; int best = goes ? f : -1; float cost = FLT_MAX;
      auto t = std::chrono::steady_clock::now(); database_search(best, cost, db, query, s.cost, s.end, s.near); us += std::chrono::duration<double, std::micro>(std::chrono::steady_clock::now() - t).count();
      auto price = [&](int i) { float c = i == f && goes ? 0 : s.cost; for (int j = 0; j < D; j++) c += squaref((query(j) - db.features_offset(j)) / db.features_scale(j) - db.features(i, j)); return c; };
      same += best == ours; near += abs(best - ours) <= 2; sameTake += take(best) == take(ours); stays += best == f; oursStays += ours == f; double w = price(ours) - price(best); worse += w; total += price(best); worst = std::max(worst, w);
    }
    printf("%s: same frame %.1f%%, within 2 frames %.1f%%, same take %.1f%%; stays %.1f%% (ours %.1f%%); ours costs %.2f more on a mean of %.2f, worst %.2f; %.1f us a search\n", s.name, 100. * same / Q, 100. * near / Q, 100. * sameTake / Q, 100. * stays / Q, 100. * oursStays / Q, worse / Q, total / Q, worst, us / Q);
  }
}
