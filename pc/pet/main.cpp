// 兔白：桌面上的像素兔子，肚子里写单词，点开是背词、手写、计算器这些工具
#include "base.hpp"
#include "hand.hpp"
#include <imm.h>
#include <sapi.h>
#include <shellapi.h>
#include <shlobj.h>
#include <winhttp.h>
#include <gdiplus.h>
#include <deque>
#include <random>
#include <set>
#include <thread>
static std::mt19937 RNG((unsigned)GetTickCount()); static int rnd(int n) { return n > 0 ? (int)(RNG() % n) : 0; }
static HWND pet, pan, edit; static wstring EXE, DATA, HOME;
static long long now() { return (long long)time(0); }

// ---------- 设置和学习记录 ----------
struct Cfg { int pet = 1, size = 2, x = -1, y = -1, run = 1, every = 5, typed = 1, boot = 1, lv = 1 << 5, cant = 1, tab = 0; long long pos = -1; int hello = 0; } cfg;
static vector<std::pair<const char *, int *>> CK{{"pet", &cfg.pet}, {"size", &cfg.size}, {"x", &cfg.x}, {"y", &cfg.y}, {"run", &cfg.run}, {"every", &cfg.every}, {"typed", &cfg.typed}, {"boot", &cfg.boot}, {"lv", &cfg.lv}, {"cant", &cfg.cant}, {"tab", &cfg.tab}, {"hello", &cfg.hello}};
struct Rec { int box = 0; long long due = 0; int wrong = 0; bool cant = false; }; static std::map<int, Rec> LR; // 第几个词 → 学到哪
static const long long GAP[] = {0, 600, 86400, 3 * 86400, 7 * 86400, 15 * 86400, 30 * 86400};
static void bootKey() { HKEY k; if (RegOpenKeyExW(HKEY_CURRENT_USER, L"Software\\Microsoft\\Windows\\CurrentVersion\\Run", 0, KEY_SET_VALUE, &k)) return; if (cfg.pet && cfg.boot) { wstring v = L"\"" + EXE + L"\" /boot"; RegSetValueExW(k, L"TubaiPet", 0, REG_SZ, (const BYTE *)v.c_str(), (DWORD)(v.size() + 1) * 2); } else RegDeleteValueW(k, L"TubaiPet"); RegCloseKey(k); }
static void saveCfg() { string s; for (auto &c : CK) s += string(c.first) + "=" + std::to_string(*c.second) + "\n"; s += "pos=" + std::to_string(cfg.pos) + "\n"; writeFile(HOME + L"set.txt", s); }
static void loadCfg() { for (auto &l : lines(readFile(HOME + L"set.txt"))) { auto p = l.find('='); if (p == string::npos) continue; string k = l.substr(0, p); long long v = atoll(l.c_str() + p + 1); if (k == "pos") cfg.pos = v; for (auto &c : CK) if (k == c.first) *c.second = (int)v; } cfg.size = std::max(1, std::min(4, cfg.size)); }
static void saveLearn() { string s; for (auto &x : LR) { auto &w = WD[x.first]; auto &r = x.second; s += U(w.w + L"|" + w.r) + "\t" + std::to_string(r.box) + "\t" + std::to_string(r.due) + "\t" + std::to_string(r.wrong) + (r.cant ? "\t?" : "\t") + "\n"; } writeFile(HOME + L"learn.txt", s); }
static void loadLearn() { for (auto &l : lines(readFile(HOME + L"learn.txt"))) { auto a = split(l, '\t'); if (a.size() < 4) continue; auto f = WI.find(W(a[0])); if (f == WI.end()) continue; Rec r; r.box = std::max(0, std::min(6, atoi(a[1].c_str()))); r.due = atoll(a[2].c_str()); r.wrong = atoi(a[3].c_str()); r.cant = a.size() > 4 && a[4] == "?"; LR[f->second] = r; } }
static void grade(int i, bool ok) { auto &r = LR[i]; if (ok) r.box = std::min(6, r.box + 1); else { r.box = 0; r.wrong++; } r.due = now() + GAP[r.box]; saveLearn(); }
static bool inLv(int i) { return i < NDECK && (cfg.lv >> WD[i].lv & 1); }

// ---------- 把字打到别的软件里 ----------
static HWND lastWin; static void toast(const wstring &s);
static wstring CLIPO; static bool CLIPH; static DWORD CLIPN = 0; // 借剪贴板打字时，原来复制的东西先收着，过一会儿放回去
static void clipPut(const wstring &t, bool quiet) { EmptyClipboard(); auto set = [](UINT f, const void *d, size_t n) { HGLOBAL g = GlobalAlloc(GMEM_MOVEABLE, n); memcpy(GlobalLock(g), d, n); GlobalUnlock(g); SetClipboardData(f, g); }; set(CF_UNICODETEXT, t.c_str(), (t.size() + 1) * 2); if (quiet) { DWORD z = 0; set(RegisterClipboardFormatW(L"ExcludeClipboardContentFromMonitorProcessing"), &z, 4); } } // quiet：不进 Win+V 的历史
static void clipBack() { KillTimer(pan, 2); if (CLIPN && CLIPN == GetClipboardSequenceNumber() && OpenClipboard(pan)) { if (CLIPH) clipPut(CLIPO, true); else EmptyClipboard(); CloseClipboard(); } CLIPN = 0; CLIPO.clear(); }
static void typeOut(const wstring &s) {
  if (s.empty()) return; HWND f = GetForegroundWindow(); if (f == pan || !f) { if (!lastWin || !IsWindow(lastWin)) { toast(L"先点一下要打字的地方"); return; } SetForegroundWindow(lastWin); Sleep(90); }
  bool asc = false; for (auto c : s) if (c < 128 && c > 32) asc = true; // 英文数字直接发过去会被输入法接走，走剪贴板
  if (asc && (CLIPN || IsClipboardFormatAvailable(CF_UNICODETEXT) || !CountClipboardFormats()) && OpenClipboard(pan)) {
    if (!CLIPN || CLIPN != GetClipboardSequenceNumber()) { CLIPO.clear(); CLIPH = false; if (HANDLE h = GetClipboardData(CF_UNICODETEXT)) if (auto p = (const wchar_t *)GlobalLock(h)) { CLIPO = p; CLIPH = true; GlobalUnlock(h); } }
    clipPut(s, true); CloseClipboard(); CLIPN = GetClipboardSequenceNumber();
    INPUT k[4] = {}; for (auto &x : k) x.type = INPUT_KEYBOARD; k[0].ki.wVk = k[3].ki.wVk = VK_CONTROL; k[1].ki.wVk = k[2].ki.wVk = 'V'; k[2].ki.dwFlags = k[3].ki.dwFlags = KEYEVENTF_KEYUP; SendInput(4, k, sizeof(INPUT)); SetTimer(pan, 2, 2500, 0); return; }
  vector<INPUT> v; for (auto c : s) for (int u = 0; u < 2; u++) { INPUT i = {}; i.type = INPUT_KEYBOARD; i.ki.wScan = c; i.ki.dwFlags = KEYEVENTF_UNICODE | (u ? KEYEVENTF_KEYUP : 0); v.push_back(i); } SendInput((UINT)v.size(), v.data(), sizeof(INPUT)); }
static void pressKey(WORD vk) { HWND f = GetForegroundWindow(); if (f == pan && lastWin) { SetForegroundWindow(lastWin); Sleep(90); } INPUT k[2] = {}; k[0].type = k[1].type = INPUT_KEYBOARD; k[0].ki.wVk = k[1].ki.wVk = vk; k[1].ki.dwFlags = KEYEVENTF_KEYUP; SendInput(2, k, sizeof(INPUT)); }

// ---------- 朗读：用 Windows 自带的日语语音 ----------
static ISpVoice *VO; static int voState = 0;
static bool speak(const wstring &s) {
  if (!voState) { voState = 2; if (SUCCEEDED(CoCreateInstance(CLSID_SpVoice, 0, CLSCTX_ALL, IID_ISpVoice, (void **)&VO)) && VO) for (auto cat : {L"HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\Speech_OneCore\\Voices", L"HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\Speech\\Voices"}) {
      ISpObjectTokenCategory *c = 0; if (FAILED(CoCreateInstance(CLSID_SpObjectTokenCategory, 0, CLSCTX_ALL, IID_ISpObjectTokenCategory, (void **)&c))) continue; IEnumSpObjectTokens *e = 0; ISpObjectToken *t = 0; if (SUCCEEDED(c->SetId(cat, FALSE)) && SUCCEEDED(c->EnumTokens(L"Language=411", 0, &e)) && e && e->Next(1, &t, 0) == S_OK) { if (SUCCEEDED(VO->SetVoice(t))) voState = 1; t->Release(); } if (e) e->Release(); c->Release(); if (voState == 1) break; } }
  if (voState != 1) { toast(L"这台电脑没有日语语音，可以在 Windows 设置里加"); return false; } VO->Speak(s.c_str(), SPF_ASYNC | SPF_PURGEBEFORESPEAK, 0); return true; }

// ---------- 兔子 ----------
struct Font1 { int size, cells; std::map<wchar_t, std::pair<int, vector<uint16_t>>> g; }; static Font1 F16, F12;
static void loadFont(const string &b) { size_t p = 0; for (auto f : {&F16, &F12}) { auto u16 = [&]() { uint16_t v; memcpy(&v, &b[p], 2); p += 2; return v; }; if (p + 8 > b.size()) return; f->size = u16(); f->cells = u16(); uint32_t n; memcpy(&n, &b[p], 4); p += 4; for (uint32_t i = 0; i < n; i++) { wchar_t c = u16(); int w = u16(); vector<uint16_t> r(f->cells); for (auto &x : r) x = u16(); f->g[c] = {w, r}; } } }
static std::map<string, vector<string>> SP;
static uint32_t col(char c) { switch (c) { case 'k': return 0xff4a3034; case 'w': case 'h': return 0xffffffff; case 's': return 0xffe6dfe3; case 'p': return 0xfff8b9c1; case 'r': return 0xffd9332f; case 'R': return 0xffa81f24; case 'e': return 0xffd02a2a; case 'g': return 0xff8d7f88; } return 0; }
struct Img { int w, h; vector<uint32_t> p; void set(int x, int y, uint32_t c) { if (x >= 0 && y >= 0 && x < w && y < h) p[y * w + x] = c; } void box(int a, int b, int c, int d, uint32_t v) { for (int y = b; y < d; y++) for (int x = a; x < c; x++) set(x, y, v); } void art(const string &n, int x, int y) { auto &s = SP[n]; for (int j = 0; j < (int)s.size(); j++) for (int i = 0; i < (int)s[j].size(); i++) if (uint32_t c = col(s[j][i])) set(x + i, y + j, c); } };
static const Font1 &pick(const Font1 &f, wchar_t c) { return f.g.count(c) ? f : &f == &F16 ? F12 : F16; }
static int glyphW(const Font1 &f, const wstring &s) { int w = 0; for (auto c : s) { auto &g = pick(f, c).g; auto i = g.find(c); w += i == g.end() ? f.size : i->second.first; } return w; }
static void glyphs(Img &m, const Font1 &f, const wstring &s, int x, int y, uint32_t c, int clip) { for (auto ch : s) { auto &q = pick(f, ch); auto i = q.g.find(ch); if (i == q.g.end()) { x += f.size; continue; } int dy = (f.cells - q.cells) / 2; for (int r = 0; r < q.cells; r++) for (int b = 0; b < 16; b++) if (i->second.second[r] >> (15 - b) & 1 && x + b < clip) m.set(x + b, y + r + dy, c); x += i->second.first; } }
static struct { int word = -1; wstring t = L"…", sub; double body = 34; bool hover = false, drag = false; DWORD reveal = 0, run = 0, next = 0, blink = 0; int f = 0, trail = 0; bool hidden = false; string key; } P;
static bool before(DWORD t) { return (int)(t - GetTickCount()) > 0; }
static void say(const wstring &t, const wstring &sub, int show, int run) { P.t = t.substr(0, 14); P.sub = sub; P.word = -1; DWORD n = GetTickCount(); P.reveal = n + show; if (cfg.run) P.run = n + run; P.next = n + std::max(1, cfg.every ? cfg.every : 5) * 60000; }
// 用中文打出来的词写成汉字，不然看见假名就不用想读音了
static wstring face(int i) { auto &w = WD[i]; auto f = LR.find(i); if (f != LR.end() && f->second.cant && !hasKanji(w.w)) { wstring a; for (auto c : w.alt + L"・") { if (c == L'・') { if (hasKanji(a)) return a; a.clear(); } else a += c; } } return w.w; }
static void showWord(int i, int show = 0) { auto &w = WD[i]; wstring z = shortZh(w.zh, 10); say(face(i), (face(i) != w.r ? w.r + L" " : L"") + z, show, 1500); P.word = i; }
static int pickWord() {
  vector<int> a, b; for (auto &x : LR) if (x.second.box < 3 && x.first != P.word) a.push_back(x.first); if (cfg.cant || !cfg.lv) { vector<int> c; for (int i : a) if (LR[i].cant) c.push_back(i); if (!c.empty() && rnd(3)) return c[rnd((int)c.size())]; }
  if (!a.empty() && rnd(2)) return a[rnd((int)a.size())]; for (int i = 0; i < NDECK; i++) if (inLv(i) && i != P.word) { auto f = LR.find(i); if (f == LR.end() || f->second.box < 6) b.push_back(i); } if (!b.empty()) return b[rnd((int)b.size())]; return a.empty() ? rnd(NDECK) : a[rnd((int)a.size())]; }
static const int PETH = 31, PETW = 60; // 兔白站着有多高、最短有多长（像素画的格数）
static int petK() { return std::max(1, (int)std::lround(cfg.size * DPI / 96.)); }
static RECT workArea(POINT p) { MONITORINFO m = {sizeof m}; GetMonitorInfoW(MonitorFromPoint(p, MONITOR_DEFAULTTONEAREST), &m); return m.rcWork; }
static void renderPet() {
  bool sub = !P.sub.empty() && (P.hover || before(P.reveal)), run = P.drag || cfg.run == 2 || before(P.run); int tw = glyphW(F16, P.t), sw = glyphW(F12, P.sub), want = tw + 12 + (sub ? sw + 8 : 0); double df = want - P.body; P.body = std::abs(df) < 1 ? want : P.body + df * .3 + (df > 0 ? .6 : -.6);
  P.trail = std::max(0, std::min(5, P.trail + (run ? 1 : -1))); if (run) P.f++; bool blink = GetTickCount() - P.blink < 130; if ((int)(GetTickCount() - P.blink) > 4200) P.blink = GetTickCount() + rnd(2500);
  int B = (int)P.body, T = 40, step = run ? P.f % 4 : 0, bob = run && step % 2 ? 1 : 0; char k[200]; snprintf(k, sizeof k, "%d %d %d %d %d %d %d %d %d", B, step, P.trail, blink, petK(), P.f % 2 * (P.trail > 0), (int)sub, cfg.x, cfg.y); string key = k + U(P.t + P.sub); if (key == P.key) return; P.key = key;
  Img m{T + 6 + B + 22, PETH, {}}; m.p.assign(m.w * m.h, 0); int x0 = T + 6, x1 = x0 + B, y0 = 4 + bob, y1 = y0 + 21;
  static const uint32_t RB[] = {0xffe5484d, 0xfff39a4a, 0xfff7d154, 0xfff3a6b8}; for (int i = 0; i < P.trail; i++) for (int c = 0; c < 4; c++) { int x = T - (i + 1) * 8 + 2, y = 4 + 3 + c * 4 + (i + P.f) % 2; m.box(x, y, x + 8, y + 4, RB[c]); }
  m.art("tail", T, y0 + 2); static const int LG[] = {0, 1, 2, 1}; int a = LG[step], b = LG[(step + 2) % 4], ly = 24; if (!run) a = b = 1; m.art("leg", x0 + 2 + a, ly); m.art("leg", x0 + 9 + b, ly); m.art("leg", x1 - 4 + b, ly); m.art("leg", x1 + 4 + a, ly);
  static const int CUT[] = {5, 3, 2, 1, 1}; for (int y = y0; y <= y1; y++) { int d = std::min(y - y0, y1 - y), i = d < 5 ? CUT[d] : 0, j = d > 0 && d <= 5 ? CUT[d - 1] : 0; for (int x = x0 + i; x <= x1 + 4; x++) m.set(x, y, !d || x == x0 + i || (x < x0 + j) ? col('k') : y == y1 - 1 ? col('s') : col('w')); }
  glyphs(m, F16, P.t, x0 + 7, y0 + 1, 0xff23211f, x1 - 2); if (sub || B > tw + 16) glyphs(m, F12, P.sub, x0 + 7 + tw + 6, y0 + 3, 0xffad4522, x1 - 3);
  m.art(blink ? "blink" : "head", x1 - 2, y1 - 23 - (run && step == 2 ? 1 : 0));
  int K = petK(), w = m.w * K, h = m.h * K; HDC s = GetDC(0), d = CreateCompatibleDC(s); BITMAPINFO bi = {}; bi.bmiHeader = {sizeof(BITMAPINFOHEADER), w, -h, 1, 32, BI_RGB}; void *bits; HBITMAP bm = CreateDIBSection(d, &bi, 0, &bits, 0, 0); auto *q = (uint32_t *)bits; for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) q[y * w + x] = m.p[y / K * m.w + x / K];
  HGDIOBJ o = SelectObject(d, bm); RECT wa = workArea({cfg.x - 10, cfg.y - 10}); POINT at{cfg.x - w, cfg.y - h}; at.x = std::max<LONG>(at.x, wa.left - T * K); SIZE z{w, h}; POINT zp{0, 0}; BLENDFUNCTION bf{AC_SRC_OVER, 0, 255, AC_SRC_ALPHA}; UpdateLayeredWindow(pet, s, &at, &z, d, &zp, 0, &bf, ULW_ALPHA); SelectObject(d, o); DeleteObject(bm); DeleteDC(d); ReleaseDC(0, s); }
static void placePet() { POINT p{cfg.x, cfg.y}; RECT w = workArea(p); if (cfg.x < 0 && cfg.y < 0) { w = workArea({0, 0}); cfg.x = w.right - S(60); cfg.y = w.bottom; } int K = petK(); cfg.x = std::max<int>(w.left + PETW * K, std::min<int>(cfg.x, w.right)); cfg.y = std::max<int>(w.top + PETH * K, std::min<int>(cfg.y, w.bottom)); if (w.bottom - cfg.y < S(14)) cfg.y = w.bottom; }

// ---------- 从输入法那边知道刚打了什么 ----------
static wstring rimeUser() { wchar_t b[MAX_PATH] = {}; DWORD n = sizeof b; if (RegGetValueW(HKEY_CURRENT_USER, L"Software\\Rime\\Weasel", L"RimeUserDir", RRF_RT_REG_SZ, 0, b, &n) || !b[0]) ExpandEnvironmentStringsW(L"%APPDATA%\\Rime", b, MAX_PATH); return wstring(b) + L"\\lua\\tubai_user.txt"; }
static void watch() {
  static wstring f = rimeUser(); long long z = fileSize(f); bool first = cfg.pos < 0; if (first) cfg.pos = 0; if (z < 0 || z == cfg.pos) return; if (z < cfg.pos) { cfg.pos = z; saveCfg(); return; } string s = readFile(f, cfg.pos); size_t e = s.rfind('\n'); if (e == string::npos) return;  cfg.pos += (long long)e + 1; int show = -1; bool ch = false;
  for (auto &l : split(s.substr(0, e), '\n')) { auto a = split(l, '\t'); if (a.size() < 6 || a[0] != "+") continue; if (!a[5].empty() && a[5].back() == '\r') a[5].pop_back(); int only = -1, n = 0; for (auto &t : split(a[5], ' ')) { if (t.empty()) continue; bool cant = t[0] == '?', fuzzy = t[0] == '~'; auto k = strip(W(t.substr(cant || fuzzy)), L"〜～"); auto p = k.find(L'|'); if (p == wstring::npos) continue; int i = findWord(k.substr(0, p), k.substr(p + 1)); if (i < 0) continue; n++; only = i;
      if (cant) { auto &r = LR[i]; r.cant = true; r.box = 0; r.due = now(); show = i; ch = true; } else if (!fuzzy) { auto q = LR.find(i); if (q != LR.end() && q->second.box < 6) { q->second.box = 6; q->second.cant = false; q->second.due = now() + GAP[6]; ch = true; } } } // 会用读音打出来，才算会了
    if (n == 1 && show < 0) show = only; }
  if (ch) saveLearn(); saveCfg(); if (show >= 0 && cfg.typed && !first) showWord(show, 9000); }

static void hidePanel(), showPanel(), togglePanel(), tab(int), petOn(bool);
#include "panel.hpp"

// ---------- 兔子的窗口 ----------
static LRESULT CALLBACK petProc(HWND h, UINT m, WPARAM w, LPARAM l) {
  static POINT dn, org; static bool cap = false;
  switch (m) {
  case WM_MOUSEACTIVATE: return MA_NOACTIVATE;
  case WM_SETCURSOR: SetCursor(LoadCursor(0, IDC_HAND)); return TRUE;
  case WM_LBUTTONDOWN: GetCursorPos(&dn); org = {cfg.x, cfg.y}; cap = true; SetCapture(h); return 0;
  case WM_MOUSEMOVE: { if (!P.hover) { P.hover = true; TRACKMOUSEEVENT t{sizeof t, TME_LEAVE, h, 0}; TrackMouseEvent(&t); } if (cap) { POINT p; GetCursorPos(&p); if (!P.drag && std::abs(p.x - dn.x) + std::abs(p.y - dn.y) > S(5)) { P.drag = true; hidePanel(); } if (P.drag) { cfg.x = org.x + p.x - dn.x; cfg.y = org.y + p.y - dn.y; renderPet(); } } return 0; }
  case WM_MOUSELEAVE: P.hover = false; return 0;
  case WM_LBUTTONUP: if (cap) { bool mv = P.drag; cap = P.drag = false; ReleaseCapture(); if (mv) { placePet(); saveCfg(); } else togglePanel(); } return 0;
  case WM_CAPTURECHANGED: cap = false; P.drag = false; return 0;
  case WM_RBUTTONUP: tab(T_SET); showPanel(); return 0;
  case WM_TIMER: {
    static int n = 0; n++; if (n % 10 == 0) { watch(); trackWin(); }
    if (n % 25 == 0) { SetWindowPos(h, HWND_TOPMOST, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE); QUERY_USER_NOTIFICATION_STATE q; bool hide = SUCCEEDED(SHQueryUserNotificationState(&q)) && (q == QUNS_BUSY || q == QUNS_RUNNING_D3D_FULL_SCREEN || q == QUNS_PRESENTATION_MODE); if (hide != P.hidden) { P.hidden = hide; ShowWindow(h, hide ? SW_HIDE : SW_SHOWNOACTIVATE); } } // 全屏看片、玩游戏时躲起来
    if (!before(P.next) && cfg.every && !P.hover) showWord(pickWord(), 4000); if (!P.hidden) renderPet(); return 0; }
  case WM_DISPLAYCHANGE: case WM_SETTINGCHANGE: placePet(); P.key.clear(); return 0;
  case WM_DPICHANGED: P.key.clear(); return 0;
  }
  return DefWindowProcW(h, m, w, l); }
static void petOn(bool on) { cfg.pet = on; if (on && !pet) { pet = CreateWindowExW(WS_EX_LAYERED | WS_EX_TOPMOST | WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE, L"TubaiPet", L"兔白", WS_POPUP, 0, 0, 10, 10, 0, 0, GetModuleHandle(0), 0); placePet(); P.key.clear(); P.body = 34; showWord(pickWord(), 5000); renderPet(); ShowWindow(pet, SW_SHOWNOACTIVATE); SetTimer(pet, 1, 95, 0); } if (!on && pet) { DestroyWindow(pet); pet = 0; } bootKey(); saveCfg(); }

static void startLink() { // 开始菜单里放一个「兔白」
  IShellLinkW *l = 0; if (FAILED(CoCreateInstance(CLSID_ShellLink, 0, CLSCTX_INPROC_SERVER, IID_IShellLinkW, (void **)&l))) return; wchar_t p[MAX_PATH]; l->SetPath(EXE.c_str()); l->SetWorkingDirectory(HOME.c_str()); l->SetDescription(L"背词、手写、计算器这些小工具");
  IPersistFile *f = 0; if (SUCCEEDED(SHGetFolderPathW(0, CSIDL_PROGRAMS, 0, 0, p)) && SUCCEEDED(l->QueryInterface(IID_IPersistFile, (void **)&f))) { f->Save((wstring(p) + L"\\兔白.lnk").c_str(), TRUE); f->Release(); } l->Release(); }
int WINAPI WinMain(HINSTANCE I, HINSTANCE, LPSTR, int) {
  int ac; LPWSTR *av = CommandLineToArgvW(GetCommandLineW(), &ac); wstring arg = ac > 1 ? av[1] : L"";
  if (auto f = (BOOL(WINAPI *)(HANDLE))(void *)GetProcAddress(GetModuleHandleW(L"user32"), "SetProcessDpiAwarenessContext")) f((HANDLE)-2); else SetProcessDPIAware();
  HWND old = FindWindowW(L"TubaiPanel", 0); if (arg == L"/quit") { if (old) { DWORD id; GetWindowThreadProcessId(old, &id); HANDLE h = OpenProcess(SYNCHRONIZE, 0, id); SendMessageTimeoutW(old, WM_APP + 9, 0, 0, SMTO_ABORTIFHUNG, 2000, 0); if (h) { WaitForSingleObject(h, 4000); CloseHandle(h); } } return 0; }
  CoInitialize(0); CreateMutexW(0, 0, L"TubaiPetOne"); if (GetLastError() == ERROR_ALREADY_EXISTS) { if (old && arg != L"/boot") { AllowSetForegroundWindow(ASFW_ANY); PostMessageW(old, WM_APP + 1, 0, 0); } return 0; }
  wchar_t b[MAX_PATH]; GetModuleFileNameW(0, b, MAX_PATH); EXE = b; DATA = EXE.substr(0, EXE.rfind(L'\\') + 1) + L"data\\"; SHGetFolderPathW(0, CSIDL_LOCAL_APPDATA, 0, 0, b); HOME = wstring(b) + L"\\TubaiPet\\"; CreateDirectoryW(HOME.c_str(), 0); loadCfg(); if (arg == L"/boot" && !cfg.pet) return 0;
  if (arg == L"/install") { startLink(); if (!cfg.pet) return 0; }
  HDC s = GetDC(0); DPI = GetDeviceCaps(s, LOGPIXELSX); ReleaseDC(0, s); theme(); ULONG_PTR gt; Gdiplus::GdiplusStartupInput gi; Gdiplus::GdiplusStartup(&gt, &gi, 0);
  loadFont(readFile(DATA + L"font.bin")); { string k; for (auto &l : lines(readFile(DATA + L"sprite.txt"))) { if (l.empty() || l[0] == '#') continue; if (l[0] == '@') k = l.substr(1); else SP[k].push_back(l); } }
  loadWords(readFile(DATA + L"words.txt")); if (WD.empty() || F16.g.empty() || SP.empty()) { MessageBoxW(0, L"文件不全，请重新装一次。", L"兔白", MB_ICONERROR); return 1; }
  for (auto &l : lines(readFile(DATA + L"roma.txt"))) { auto a = split(l, '\t'); if (a.size() > 1) RO.emplace(a[0], W(a[1])); } loadLearn(); std::thread(loadHand).detach();
  WNDCLASSEXW c = {sizeof c}; c.hInstance = I; c.hIcon = c.hIconSm = LoadIconW(I, MAKEINTRESOURCEW(1)); c.lpfnWndProc = petProc; c.lpszClassName = L"TubaiPet"; RegisterClassExW(&c); c.lpfnWndProc = panProc; c.lpszClassName = L"TubaiPanel"; c.hCursor = LoadCursor(0, IDC_ARROW); c.style = CS_DROPSHADOW; RegisterClassExW(&c);
  makePanel(I); if (cfg.pet) petOn(true); if (cfg.pet && !cfg.hello) { cfg.hello = 1; say(L"こんにちは", L"点我一下", 12000, 3000); saveCfg(); } if (arg != L"/boot" && arg != L"/install") showPanel();
  MSG g; while (GetMessageW(&g, 0, 0, 0) > 0) { TranslateMessage(&g); DispatchMessageW(&g); } saveCfg(); hotkeys(0); clipBack(); return 0; }
