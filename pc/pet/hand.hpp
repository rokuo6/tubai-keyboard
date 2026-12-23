// 手写识别，和手机版 web/hand.js 一样的算法，改动时两边一起改
#pragma once
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstring>
#include <set>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>
namespace hw {
struct P { double x, y; };
using Stroke = std::vector<P>; using Ink = std::vector<Stroke>;
struct Hit { std::string t; double s, z; int i; };
const int G = 7, DIR = 8, DIM = G * G * DIR, NP = 40, LET = 64, Q = 400, R = 6;
const double PI = 3.14159265358979323846, PRI = .012;
static int N = 0; static std::vector<std::string> chars, src; static std::vector<uint8_t> F, cnt, set_, lev, lv, foF; static std::vector<int> foI, com;
static std::unordered_map<std::string, int> EW; static std::unordered_set<std::string> EP; static bool EN = false;
struct Box { double a, b, c, d; };
template <class It> static Box bb(It f, It l) { Box q{1e9, 1e9, -1e9, -1e9}; for (; f != l; ++f) for (auto &p : *f) { q.a = std::min(q.a, p.x); q.c = std::max(q.c, p.x); q.b = std::min(q.b, p.y); q.d = std::max(q.d, p.y); } return q; }
static Box bb(const Ink &k) { return bb(k.begin(), k.end()); }
static Ink norm(const Ink &st) {
  Box q = bb(st); double w = q.c - q.a, h = q.d - q.b, m = std::max({w, h, 1e-3}), kx = w / m < .04 ? 0 : std::sqrt(w / m) / w, ky = h / m < .04 ? 0 : std::sqrt(h / m) / h, cx = (q.a + q.c) / 2, cy = (q.b + q.d) / 2;
  if (!kx) kx = 1 / m; if (!ky) ky = 1 / m; Ink o = st; for (auto &s : o) for (auto &p : s) { p.x = .5 + (p.x - cx) * kx; p.y = .5 + (p.y - cy) * ky; } return o;
}
static void splat(float *o, double x, double y, double A, double w) {
  double gx = std::max(0., std::min(G - 1.001, x * (G - 1))), gy = std::max(0., std::min(G - 1.001, y * (G - 1))); int i = (int)gx, j = (int)gy; double fx = gx - i, fy = gy - j, d = A / (PI / 4); if (d < 0) d += DIR;
  int e = (int)std::floor(d); double fd = d - e; int d0 = e % DIR, d1 = (e + 1) % DIR;
  auto put = [&](int p, int q, double z) { float *b = o + (q * G + p) * DIR; b[d0] = (float)(b[d0] + w * z * (1 - fd)); b[d1] = (float)(b[d1] + w * z * fd); };
  put(i, j, (1 - fx) * (1 - fy)); put(i + 1, j, fx * (1 - fy)); put(i, j + 1, (1 - fx) * fy); put(i + 1, j + 1, fx * fy);
}
static void feat(const Ink &st, float *o) {
  for (auto &s : st) {
    if (s.size() == 1 || (s.size() == 2 && s[0].x == s[1].x && s[0].y == s[1].y)) { splat(o, s[0].x, s[0].y, 1.5 * PI / 4, .06); continue; }
    for (size_t i = 1; i < s.size(); i++) { double dx = s[i].x - s[i - 1].x, dy = s[i].y - s[i - 1].y, L = std::hypot(dx, dy); if (L < 1e-4) continue; int n = std::max(1, (int)std::ceil(L * 24)); double A = std::atan2(dy, dx); for (int k = 0; k < n; k++) { double t = (k + .5) / n; splat(o, s[i - 1].x + dx * t, s[i - 1].y + dy * t, A, L / n); } }
  }
  double q = 0; for (int i = 0; i < DIM; i++) { double v = std::sqrt(o[i]); o[i] = (float)v; q += v * v; } q = 1 / std::sqrt(q ? q : 1); for (int i = 0; i < DIM; i++) o[i] = (float)(o[i] * q);
}
static void fold(float *a) { double q = 0; for (int i = 0; i < DIM; i += DIR) for (int k = 0; k < 4; k++) { double v = std::hypot(a[i + k], a[i + k + 4]) * .7071; a[i + k] = a[i + k + 4] = (float)v; q += 2 * v * v; } q = 1 / std::sqrt(q ? q : 1); for (int i = 0; i < DIM; i++) a[i] = (float)(a[i] * q); }
static void trace(const Ink &st, float *o) {
  struct S { P a, b; double l; bool up; }; std::vector<S> V; double T = 0;
  for (size_t k = 0; k < st.size(); k++) { auto &s = st[k]; if (k) { P a = st[k - 1].back(), b = s[0]; double l = std::hypot(b.x - a.x, b.y - a.y) * .35; V.push_back({a, b, l, true}); T += l; } for (size_t i = 1; i < s.size(); i++) { double l = std::hypot(s[i].x - s[i - 1].x, s[i].y - s[i - 1].y); V.push_back({s[i - 1], s[i], l, false}); T += l; } }
  if (V.empty() || T < 1e-4) { for (int i = 0; i < NP; i++) { o[i * 4] = o[i * 4 + 1] = .5f; o[i * 4 + 2] = o[i * 4 + 3] = 0; } return; }
  size_t j = 0; double acc = 0; for (int i = 0; i < NP; i++) { double t = T * (i + .5) / NP; while (j + 1 < V.size() && acc + V[j].l < t) acc += V[j++].l; auto &v = V[j]; double f = v.l ? std::min(1., (t - acc) / v.l) : 0, L = std::hypot(v.b.x - v.a.x, v.b.y - v.a.y), w = v.up ? .12 : .3; if (!L) L = 1;
    o[i * 4] = (float)(v.a.x + (v.b.x - v.a.x) * f); o[i * 4 + 1] = (float)(v.a.y + (v.b.y - v.a.y) * f); o[i * 4 + 2] = (float)((v.b.x - v.a.x) / L * w); o[i * 4 + 3] = (float)((v.b.y - v.a.y) / L * w); }
}
static double dtw(const float *q, const float *s) {
  float X[NP + 2], Y[NP + 2], *a = X, *b = Y; for (int i = 0; i < NP + 2; i++) a[i] = 1e9f; a[0] = 0;
  for (int i = 1; i <= NP; i++) { for (int k = 0; k < NP + 2; k++) b[k] = 1e9f; const float *k = q + (i - 1) * 4;
    for (int j = std::max(1, i - R), e = std::min(NP, i + R); j <= e; j++) { const float *m = s + (j - 1) * 4; double p = (double)k[0] - m[0], r = (double)k[1] - m[1], u = (double)k[2] - m[2], v = (double)k[3] - m[3], c = std::sqrt(p * p + r * r + u * u + v * v), z = a[j - 1]; if (a[j] + .02 < z) z = a[j] + .02; if (b[j - 1] + .02 < z) z = b[j - 1] + .02; b[j] = (float)(z + c); }
    std::swap(a, b); }
  return a[NP] / NP;
}
static Ink dec(const std::string &s) { Ink o(1); for (size_t i = 0; i < s.size();) { if (s[i] == ' ') { o.emplace_back(); i++; continue; } if (i + 1 >= s.size()) break; o.back().push_back({(double)((uint8_t)s[i] - 48), (double)((uint8_t)s[i + 1] - 48)}); i += 2; } return o; }
static int load(const std::string &text) {
  chars.clear(); src.clear(); set_.clear(); cnt.clear(); lev.clear(); lv.clear(); F.clear(); foF.clear(); foI.clear(); com.clear(); std::vector<float> t(DIM);
  for (size_t p = 0; p < text.size();) { size_t e = text.find('\n', p); if (e == std::string::npos) e = text.size(); std::string l = text.substr(p, e - p); p = e + 1; if (!l.empty() && l.back() == '\r') l.pop_back(); if (l.empty()) continue;
    size_t a = l.find('\t'), b = l.find('\t', a + 1), c = l.find('\t', b + 1); if (c == std::string::npos) continue; int g = atoi(l.c_str() + a + 1), v0 = l[b + 1] - '0', v1 = l[b + 2] - '0', i = (int)chars.size();
    chars.push_back(l.substr(0, a)); set_.push_back((uint8_t)g); lev.push_back((uint8_t)(v0 * 4 + v1)); src.push_back(l.substr(c + 1)); Ink st = norm(dec(src.back())); cnt.push_back((uint8_t)st.size()); std::fill(t.begin(), t.end(), 0.f); feat(st, t.data()); for (int k = 0; k < DIM; k++) F.push_back((uint8_t)std::min(255., t[k] * Q + .5));
    lv.push_back((uint8_t)(g == 1 ? v1 : g == 2 ? v0 : std::min(v0, v1))); if (!(g & LET) && lv.back() < 3) com.push_back(i);
    if (g & LET) { fold(t.data()); foI.push_back(i); for (int k = 0; k < DIM; k++) foF.push_back((uint8_t)std::min(255., t[k] * Q + .5)); } }
  return N = (int)chars.size();
}
static std::string low(std::string s) { for (auto &c : s) if (c >= 'A' && c <= 'Z') c += 32; return s; }
static void words(const std::string &t) { EN = true; int i = 0; for (size_t p = 0; p < t.size(); i++) { size_t e = t.find('\n', p); if (e == std::string::npos) e = t.size(); std::string w = low(t.substr(p, e - p)); p = e + 1; if (!w.empty() && w.back() == '\r') w.pop_back(); EW.emplace(w, i); for (size_t k = 1; k <= w.size(); k++) EP.insert(w.substr(0, k)); } }
static std::vector<Hit> rec(const Ink &ink, int mask = 23, int want = 12, double rare = 0) {
  Ink in; for (auto &s : ink) if (!s.empty()) in.push_back(s); if (in.empty()) return {}; Ink st = norm(in); float q[DIM] = {0}, t[NP * 4], tr[NP * 4]; bool en = mask == LET; feat(st, q); if (en) fold(q); else trace(st, t);
  const std::vector<uint8_t> &A = en ? foF : F; bool few = !en && rare > 0; int M = en ? (int)foI.size() : few ? (int)com.size() : N, K = en ? 260 : few ? 45 : 90, n = (int)st.size(), lz = mask & 2 ? 2 : 0; bool all = (mask & 3) == 3 && mask & 128;
  struct T { double d; int i; double s; }; std::vector<T> top; double lo = -1; auto by = [](const T &a, const T &b) { return a.d > b.d; };
  for (int j = 0; j < M; j++) { int i = few ? com[j] : j; if (!en && !(set_[i] & mask)) continue; const uint8_t *f = &A[(size_t)i * DIM]; float d = 0; for (int k = 0; k < DIM; k++) d += q[k] * f[k];
    if ((int)top.size() < K || d > lo) { top.push_back({d / (double)Q, en ? foI[i] : i, 0}); if ((int)top.size() >= K * 3) { std::stable_sort(top.begin(), top.end(), by); top.resize(K); lo = top[K - 1].d * Q; } } }
  std::stable_sort(top.begin(), top.end(), by); if ((int)top.size() > K) top.resize(K);
  for (auto &x : top) { if (en) { x.s = 1 - x.d; continue; } trace(norm(dec(src[x.i])), tr); double dn = std::abs(cnt[x.i] - n) / (double)std::max<int>(cnt[x.i], n); int L = all ? lv[x.i] : lev[x.i] >> lz & 3; x.s = 1 - x.d + std::min(.22, dtw(t, tr)) + dn * .08 + L * PRI; }
  std::stable_sort(top.begin(), top.end(), [](const T &a, const T &b) { return a.s < b.s; });
  std::set<std::string> seen; std::vector<Hit> out; for (auto &x : top) { if (!seen.insert(chars[x.i]).second) continue; out.push_back({chars[x.i], x.s, x.s, x.i}); if ((int)out.size() >= want) break; }
  if (!en) { fold(q); for (auto &x : out) { float g[DIM]; for (int k = 0; k < DIM; k++) g[k] = F[(size_t)x.i * DIM + k] / (float)Q; fold(g); double d = 0; for (int k = 0; k < DIM; k++) d += g[k] * q[k]; x.z = x.s * .2 + (1 - d) * .8; } }
  return out;
}
static Stroke slim(const Stroke &s, double e) {
  if (s.size() < 3) return s; std::vector<char> keep(s.size(), 0); keep[0] = keep.back() = 1; std::vector<std::pair<int, int>> q{{0, (int)s.size() - 1}};
  while (!q.empty()) { auto [a, b] = q.back(); q.pop_back(); double m = 0; int k = -1; double x0 = s[a].x, y0 = s[a].y, dx = s[b].x - x0, dy = s[b].y - y0, L = dx * dx + dy * dy; for (int i = a + 1; i < b; i++) { double px = s[i].x - x0, py = s[i].y - y0, t = L ? std::max(0., std::min(1., (px * dx + py * dy) / L)) : 0, d = std::hypot(px - t * dx, py - t * dy); if (d > m) { m = d; k = i; } } if (m > e) { keep[k] = 1; q.push_back({a, k}); q.push_back({k, b}); } }
  Stroke o; for (size_t i = 0; i < s.size(); i++) if (keep[i]) o.push_back(s[i]); return o;
}
static bool in(const std::string &c, const char *l) { return c.size() == 1 && strchr(l, c[0]); }
static double tall(const std::string &c, double h, double top, bool first) {
  if (in(c, "cosvwxzu")) return h > .85 && top < .1 ? .012 : 0; if (in(c, "COSVWXZU")) return h > .7 ? (first ? .004 : .02) : .05; if (c.size() == 1 && c[0] >= 'A' && c[0] <= 'Z') return first ? .01 : .035; if (c.size() == 1 && c[0] >= '0' && c[0] <= '9') return .03; return 0; }
static bool camel(const std::string &t) { bool up = false, lo = false; for (size_t i = 0; i < t.size(); i++) { if (i && t[i] >= 'A' && t[i] <= 'Z') up = true; if (t[i] >= 'a' && t[i] <= 'z') lo = true; } return up && lo; }
static std::vector<Hit> line(const Ink &ink, int mask) {
  bool en = mask == LET; Ink st; for (auto &s : ink) if (!s.empty()) st.push_back(s); if (st.empty()) return {}; { Box z = bb(st); double e = std::max(z.c - z.a, z.d - z.b) * .012; for (auto &s : st) s = slim(s, e); } Box B = bb(st); double H = std::max({B.d - B.b, (B.c - B.a) * .12, 1.});
  double wide = (B.c - B.a) / std::max(1., B.d - B.b); if (!en && (wide < 1.45 || st.size() < 2)) return rec(st, mask, 14);
  if (en) { struct O { Stroke s; Box b; }; std::vector<O> o; for (auto &s : st) { Ink one{s}; Box b = bb(one); double m = (b.a + b.c) / 2, right = -1e9; for (auto &x : o) right = std::max(right, x.b.c); size_t k = o.size(); if (m < right - H * .1) { double best = 1e9; for (size_t i = 0; i < o.size(); i++) { auto &x = o[i]; double e = std::max({0., x.b.a - m, m - x.b.c}) + std::abs((x.b.a + x.b.c) / 2 - m) * .3; if (e < best) { best = e; k = i + 1; } } } o.insert(o.begin() + k, {s, b}); } st.clear(); for (auto &x : o) st.push_back(x.s); }
  int n = (int)st.size(); std::vector<Box> b1; for (auto &s : st) { Ink one{s}; b1.push_back(bb(one)); } std::vector<int> cuts{0}; double tol = (en ? .32 : .06) * H;
  for (int i = 1; i < n; i++) { double l = -1e9, r = 1e9; for (int k = 0; k < i; k++) l = std::max(l, b1[k].c); for (int k = i; k < n; k++) r = std::min(r, b1[k].a); if (l - r < tol) cuts.push_back(i); } cuts.push_back(n);
  int m = (int)cuts.size(); struct W { std::string t; double c; int k; bool p; double l, z; }; std::vector<std::vector<W>> best(m); best[0] = {{"", 0, 0, true, 0, 0}}; std::vector<double> tot(m, 0);
  for (int j = 1; j < m; j++) { std::vector<W> all;
    for (int i = std::max(0, j - (en ? 4 : 6)); i < j; i++) {
      if (best[i].empty() || cuts[j] - cuts[i] > (en ? 5 : 30)) continue; Ink g(st.begin() + cuts[i], st.begin() + cuts[j]); Box q = bb(g); double w = q.c - q.a, h = q.d - q.b; if ((i || j < m - 1) && w > H * (en ? 1.5 : 1.55)) continue;
      auto r = rec(g, mask, en ? 18 : 6, en || (cuts[i] == 0 && cuts[j] == n) ? 0 : .05);
      double gap = en ? -1 : 0; for (int k = i + 1; k < j; k++) { double l = -1e9, z = 1e9; for (int a = cuts[i]; a < cuts[k]; a++) l = std::max(l, b1[a].c); for (int a = cuts[k]; a < cuts[j]; a++) z = std::min(z, b1[a].a); gap = std::max(gap, (z - l) / H); }
      double L = std::sqrt((double)g.size()) * 1.2 + .6; if (en) { L = .35; for (auto &s : g) for (size_t k = 1; k < s.size(); k++) L += std::hypot(s[k].x - s[k - 1].x, s[k].y - s[k - 1].y) / H; }
      double nx = q.c; if (j < m - 1) { nx = 1e9; for (int k = cuts[j]; k < n; k++) nx = std::min(nx, b1[k].a); } double pit = en || (!i && j == m - 1) ? 0 : std::max(0., .72 - (nx - q.a) / H) * .45, gp = pit + (en ? (gap > -.06 ? .07 + std::max(0., gap) * .9 : 0) : std::max(0., gap - .1) * .5);
      tot[j] = std::max(tot[j], tot[i] + L);
      for (auto &x : r) for (auto &p : best[i]) { double y = x.s; if (en) y += tall(x.t, h / H, (q.b - B.b) / H, p.t.empty()); std::string t = p.t + x.t; all.push_back({t, p.c + (y + gp) * L + (en ? .02 : .09), p.k + 1, p.p && en && EN && EP.count(low(t)), p.l + L, p.z + (x.z + gp) * L}); } }
    std::stable_sort(all.begin(), all.end(), [](const W &a, const W &b) { return a.c < b.c; }); std::set<std::string> s; std::vector<W> u; for (auto &x : all) if (s.insert(x.t).second) u.push_back(x);
    if (en && EN) { int a = 0, b = 0; for (auto &x : u) if (x.p && a++ < 120) best[j].push_back(x); for (auto &x : u) if (!x.p && b++ < 20) best[j].push_back(x); } else { if (u.size() > 16) u.resize(en ? std::min<size_t>(60, u.size()) : 16); best[j] = u; } }
  std::vector<Hit> o;
  if (en) { double T = std::max(1., tot[m - 1]); for (auto &x : best[m - 1]) { double s = x.c / T; if (EN && x.k > 1) { auto f = EW.find(low(x.t)); if (f != EW.end()) s -= .05 - std::min(.035, f->second / 5e5); } bool dg = false, nd = false; for (char c : x.t) (c >= '0' && c <= '9' ? dg : nd) = true; if (dg && nd) s += .05; if (camel(x.t)) s += .03; o.push_back({x.t, s, s, 0}); } std::stable_sort(o.begin(), o.end(), [](const Hit &a, const Hit &b) { return a.s < b.s; }); return o; }
  for (auto &x : best[m - 1]) o.push_back({x.t, x.c / x.k, x.z / x.l, 0}); return o;
}
static void both(const Ink &ink, std::vector<Hit> &c, std::vector<Hit> &e) {
  c.clear(); e.clear(); Ink st; for (auto &s : ink) if (!s.empty()) st.push_back(s); if (st.empty()) return; Box b = bb(st); double w = (b.c - b.a) / std::max(1., b.d - b.b); int n = (int)st.size();
  if (!(w < 1.45 && n > 9)) { e = line(ink, LET); if (e.size() > 14) e.resize(14); for (auto &x : e) { int k = (int)x.t.size(); double y = x.s; if (k > 1) y += std::max(0., .42 - w / k) * .6 + std::max(0., n / (double)k - 1.8) * .12 + (EN && EW.count(low(x.t)) ? 0 : .08) + (camel(x.t) ? .05 : 0); x.z = x.s; x.s = y; } std::stable_sort(e.begin(), e.end(), [](const Hit &a, const Hit &b) { return a.s < b.s; }); }
  bool sure = !e.empty() && e[0].t.size() > 2 && w > 1.2 && e[0].z < .15 && e[0].s < .19; if (!sure) c = line(ink, 151);
}
}
