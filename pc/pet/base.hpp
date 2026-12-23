// 字符串、文件、画图的小工具
#pragma once
#ifndef UNICODE
#define UNICODE
#define _UNICODE
#endif
#include <windows.h>
#include <windowsx.h>
#include <algorithm>
#include <cmath>
#include <ctime>
#include <functional>
#include <map>
#include <string>
#include <vector>
using std::string; using std::vector; using std::wstring;
static wstring W(const string &s) { int n = MultiByteToWideChar(CP_UTF8, 0, s.data(), (int)s.size(), 0, 0); wstring o(n, 0); MultiByteToWideChar(CP_UTF8, 0, s.data(), (int)s.size(), &o[0], n); return o; }
static string U(const wstring &s) { int n = WideCharToMultiByte(CP_UTF8, 0, s.data(), (int)s.size(), 0, 0, 0, 0); string o(n, 0); WideCharToMultiByte(CP_UTF8, 0, s.data(), (int)s.size(), &o[0], n, 0, 0); return o; }
static string readFile(const wstring &p, long long from = 0) {
  HANDLE h = CreateFileW(p.c_str(), GENERIC_READ, FILE_SHARE_READ | FILE_SHARE_WRITE | FILE_SHARE_DELETE, 0, OPEN_EXISTING, 0, 0); if (h == INVALID_HANDLE_VALUE) return ""; LARGE_INTEGER z; GetFileSizeEx(h, &z); if (z.QuadPart <= from) { CloseHandle(h); return ""; }
  LARGE_INTEGER f; f.QuadPart = from; SetFilePointerEx(h, f, 0, FILE_BEGIN); string s((size_t)(z.QuadPart - from), 0); DWORD n = 0; ReadFile(h, &s[0], (DWORD)s.size(), &n, 0); s.resize(n); CloseHandle(h); return s; }
static bool writeFile(const wstring &p, const string &s) { // 先写到旁边再换过去，写到一半断电也不会丢
  wstring t = p + L".new"; HANDLE h = CreateFileW(t.c_str(), GENERIC_WRITE, 0, 0, CREATE_ALWAYS, 0, 0); if (h == INVALID_HANDLE_VALUE) return false; DWORD n; bool ok = WriteFile(h, s.data(), (DWORD)s.size(), &n, 0) && n == s.size(); CloseHandle(h); return ok && MoveFileExW(t.c_str(), p.c_str(), MOVEFILE_REPLACE_EXISTING); }
static long long fileSize(const wstring &p) { WIN32_FILE_ATTRIBUTE_DATA a; if (!GetFileAttributesExW(p.c_str(), GetFileExInfoStandard, &a)) return -1; return ((long long)a.nFileSizeHigh << 32) | a.nFileSizeLow; }
static vector<string> split(const string &s, char c) { vector<string> o; size_t p = 0; for (;;) { size_t e = s.find(c, p); if (e == string::npos) { o.push_back(s.substr(p)); return o; } o.push_back(s.substr(p, e - p)); p = e + 1; } }
static vector<string> lines(const string &s) { auto o = split(s, '\n'); for (auto &l : o) if (!l.empty() && l.back() == '\r') l.pop_back(); while (!o.empty() && o.back().empty()) o.pop_back(); if (!o.empty() && o[0].compare(0, 3, "\xef\xbb\xbf") == 0) o[0] = o[0].substr(3); return o; }
static wstring hira(wstring s) { for (auto &c : s) if (c >= 0x30a1 && c <= 0x30f6) c -= 0x60; return s; }
static wstring strip(const wstring &s, const wchar_t *x) { wstring o; for (auto c : s) if (!wcschr(x, c)) o += c; return o; }
static bool isKanji(wchar_t c) { return (c >= 0x4e00 && c <= 0x9fff) || (c >= 0x3400 && c <= 0x4dbf) || c == L'々'; }
static bool hasKanji(const wstring &s) { for (auto c : s) if (isKanji(c)) return true; return false; }

// 中文意思只留最前面一两个，和输入法里的写法一样
static wstring shortZh(const wstring &z, int max = 12) {
  wstring t; int d = 0; for (auto c : z) { if (c == L'（' || c == L'(') d++; else if (c == L'）' || c == L')') { if (d) d--; } else if (!d) t += c; }
  wstring o, p; auto put = [&]() { while (!p.empty() && p[0] == L' ') p.erase(0, 1); if (p.empty()) return true; if (!o.empty() && (int)(o.size() + p.size()) > max) return false; if ((int)p.size() > max + 6) p = p.substr(0, max) + L"…"; if (!o.empty()) o += L"，"; o += p; p.clear(); return (int)o.size() < max; };
  for (auto c : t) { if (wcschr(L"；，、;,", c)) { if (!put()) return o; } else p += c; } put(); return o;
}

struct Word { wstring w, r, zh, alt; int lv; };
static vector<Word> WD; static std::map<wstring, int> WI; static int NDECK = 0; // WI：写法|读音 → 第几个
static void loadWords(const string &t) { int i = 0; for (auto &l : lines(t)) { auto a = split(l, '\t'); if (a.size() < 7) continue; Word w{strip(W(a[0]), L"〜～"), strip(W(a[1]), L"〜～"), W(a[4]), W(a[3]), atoi(a[2].c_str())}; auto f = WI.emplace(w.w + L"|" + w.r, i); if (!f.second) { auto &o = WD[f.first->second]; if (w.lv > 0 && o.zh.find(w.zh) == wstring::npos) o.zh += L"；" + w.zh; continue; } if (w.lv > 0) NDECK = i + 1; WD.push_back(w); i++; } }
static int findWord(const wstring &w, const wstring &r) { auto f = WI.find(w + L"|" + r); if (f != WI.end()) return f->second; f = WI.lower_bound(w + L"|"); if (f != WI.end() && f->first.compare(0, w.size() + 1, w + L"|") == 0) { for (auto g = f; g != WI.end() && g->first.compare(0, w.size() + 1, w + L"|") == 0; ++g) if (hira(WD[g->second].r) == hira(r)) return g->second; if (r.empty()) return f->second; } return -1; }

// 罗马字 → 假名，背词时用
static std::map<string, wstring> RO;
static wstring toKana(const string &s, bool end) {
  wstring o; size_t p = 0; while (p < s.size()) {
    if (s[p] == 'n') { char c = p + 1 < s.size() ? s[p + 1] : 0; if (c == 'n' || c == '\'') { o += L'ん'; p += 2; continue; } if (c && !strchr("aiueoy", c)) { o += L'ん'; p++; continue; } if (!c) { o += end ? L"ん" : L"n"; p++; continue; } }
    bool hit = false; for (int k = 4; k > 0; k--) if (p + k <= s.size()) { auto f = RO.find(s.substr(p, k)); if (f != RO.end()) { o += f->second; p += k; hit = true; break; } } if (hit) continue;
    if (p + 1 < s.size() && (s[p] == s[p + 1] || (s[p] == 't' && s[p + 1] == 'c')) && s[p] != '-') { o += L'っ'; p++; continue; }
    o += s[p] == '-' ? L'ー' : (wchar_t)s[p]; p++; }
  return o; }
static wstring same(wstring s) { s = hira(strip(s, L" 　・.")); for (auto &c : s) { if (c == L'づ') c = L'ず'; if (c == L'ぢ') c = L'じ'; } return s; }

// 颜色跟着系统的浅色／深色
struct Theme { COLORREF bg, ink, sub, line, line2, acc, accT, pale; }; static Theme C;
static bool darkMode() { DWORD v = 1, n = 4; RegGetValueW(HKEY_CURRENT_USER, L"Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize", L"AppsUseLightTheme", RRF_RT_REG_DWORD, 0, &v, &n); return !v; }
static void theme() { if (darkMode()) C = {RGB(20, 28, 46), RGB(232, 235, 242), RGB(160, 172, 194), RGB(44, 58, 86), RGB(70, 88, 122), RGB(189, 80, 41), RGB(243, 154, 118), RGB(34, 45, 71)}; else C = {RGB(255, 255, 255), RGB(35, 33, 31), RGB(110, 106, 101), RGB(228, 225, 220), RGB(203, 199, 192), RGB(189, 80, 41), RGB(173, 69, 34), RGB(251, 238, 232)}; }
static int DPI = 96; static int S(double v) { return (int)std::lround(v * DPI / 96); }
static HFONT font(int px, bool bold = false, bool jp = false) { static std::map<int, HFONT> m; int k = S(px) * 4 + bold * 2 + jp; auto &f = m[k]; if (!f) f = CreateFontW(-S(px), 0, 0, 0, bold ? 700 : 400, 0, 0, 0, jp ? SHIFTJIS_CHARSET : GB2312_CHARSET, 0, 0, CLEARTYPE_QUALITY, 0, jp ? L"Yu Gothic UI" : L"Microsoft YaHei UI"); return f; }
static void fill(HDC d, RECT r, COLORREF c) { SetBkColor(d, c); ExtTextOutW(d, 0, 0, ETO_OPAQUE, &r, L"", 0, 0); }
static void frame(HDC d, RECT r, COLORREF c) { int w = std::max(1, S(1)); fill(d, {r.left, r.top, r.right, r.top + w}, c); fill(d, {r.left, r.bottom - w, r.right, r.bottom}, c); fill(d, {r.left, r.top, r.left + w, r.bottom}, c); fill(d, {r.right - w, r.top, r.right, r.bottom}, c); }
static int text(HDC d, const wstring &s, RECT r, HFONT f, COLORREF c, UINT fl = DT_SINGLELINE | DT_VCENTER) { SelectObject(d, f); SetTextColor(d, c); SetBkMode(d, TRANSPARENT); return DrawTextW(d, s.c_str(), (int)s.size(), &r, fl | DT_NOPREFIX); }
static int width(HDC d, const wstring &s, HFONT f) { SelectObject(d, f); SIZE z; GetTextExtentPoint32W(d, s.c_str(), (int)s.size(), &z); return z.cx; }
