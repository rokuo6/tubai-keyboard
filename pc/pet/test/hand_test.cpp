// 和手机版对结果：读「笔画」，每行一个字，输出前 6 名
#include "../hand.hpp"
#include <chrono>
#include <cstdio>
#include <fstream>
#include <iostream>
#include <sstream>
static std::string slurp(const char *f) { std::ifstream i(f, std::ios::binary); std::stringstream s; s << i.rdbuf(); return s.str(); }
int main(int, char **v) { hw::load(slurp(v[1])); hw::words(slurp(v[2])); std::string l; int n = 0; auto t = std::chrono::steady_clock::now(); while (std::getline(std::cin, l)) { hw::Ink k; std::stringstream s(l); std::string p; while (std::getline(s, p, ';')) { hw::Stroke q; std::stringstream z(p); double x, y; char c; while (z >> x >> c >> y) { q.push_back({x, y}); z >> c; } k.push_back(q); }
    std::vector<hw::Hit> c, e; hw::both(k, c, e); n++; for (size_t i = 0; i < 6 && i < c.size(); i++) printf("%s:%.3f ", c[i].t.c_str(), c[i].s); printf("|"); for (size_t i = 0; i < 4 && i < e.size(); i++) printf(" %s:%.3f", e[i].t.c_str(), e[i].s); puts(""); }
  fprintf(stderr, "%d 个，平均 %.1f 毫秒\n", n, std::chrono::duration<double, std::milli>(std::chrono::steady_clock::now() - t).count() / std::max(1, n)); }
