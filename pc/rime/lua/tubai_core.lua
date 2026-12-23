-- 兔白日语键盘（电脑版）的转换引擎。和手机上的 engine.js 是同一套算法：
-- 罗马字、汉字的中文拼音、中文意思，三种读法放进同一张词格里算最短路径。
-- 位置 p 都从 0 数起；输入只有小写字母、「-」和「'」，一个字符就是一个字节。
local M = {}
local byte, sub, find, gsub, concat, floor = string.byte, string.sub, string.find, string.gsub, table.concat, math.floor
local T                                  -- 自动生成的小表
local R, RV, RE, CM, NL, POS             -- 词典：读音、内容（没拆的）、拆好的、连接成本
local MK, MV                             -- 拼音表
local W, BYW, SKEL, ENS                  -- 释义用的词条、写法→词条、模糊音→词条、英语词
local ROMA, PY, PYPRE = {}, {}, {}
local NDECK

---------- 小工具 ----------
local function U(s) local o = {}; for _, c in utf8.codes(s) do o[#o + 1] = utf8.char(c) end; return o end
local function map(from, to) local a, b, m = U(from), U(to), {}; for i = 1, #a do m[a[i]] = b[i] end; return m end
local function set(s) local m = {}; for _, c in ipairs(U(s)) do m[c] = true end; return m end
local HK, KH = {}, {}
for c = 0x3041, 0x3096 do HK[utf8.char(c)] = utf8.char(c + 96); KH[utf8.char(c + 96)] = utf8.char(c) end
local UP = '[\xe0-\xef][\x80-\xbf][\x80-\xbf]'
local function hira(s) return (gsub(s, UP, KH)) end
local function kata(s) return (gsub(s, UP, HK)) end
local function isKanji(c) return (c >= '\xe4\xb8\x80' and c <= '\xe9\xbf\xbf') or (c >= '\xe3\x90\x80' and c <= '\xe4\xb6\xbf') or c == '々' or c == '〆' end
local function hasKanji(s) for c in string.gmatch(s, UP) do if isKanji(c) then return true end end return false end
local function wave(s) return (gsub(gsub(s, '〜', ''), '～', '')) end
local function last(s) return sub(s, -3) end
local function b36(s) return tonumber(s, 36) end
-- 稳定排序：分数一样的保持原来的先后，和手机上完全一致
local function ssort(t, key) for i, x in ipairs(t) do x.__i = i end
  table.sort(t, function(a, b) local x, y = key(a), key(b); if x ~= y then return x < y end; return a.__i < b.__i end); return t end

local SMALL = map('あいうえおつやゆよわ', 'ぁぃぅぇぉっゃゅょゎ')
local BIG = map('ぁぃぅぇぉっゃゅょゎ', 'あいうえおつやゆよわ')
local VOW = {}
for v, cs in pairs{ ['あ'] = 'あかさたなはまやらわがざだばぱぁゃゎ', ['い'] = 'いきしちにひみりぎじぢびぴぃ', ['う'] = 'うくすつぬふむゆるぐずづぶぷぅゅゔ', ['え'] = 'えけせてねへめれげぜでべぺぇ', ['お'] = 'おこそとのほもよろをごぞどぼぽぉょ' } do
  for _, c in ipairs(U(cs)) do VOW[c] = v end end
local I_ROW, FOREIGN = set'きしちにひみりぎじぢびぴ', set'ふうてでとどしじちつゔ'
local VOWELS = { ['あ'] = 1, ['い'] = 1, ['う'] = 1, ['え'] = 1, ['お'] = 1 }
local DEV = map('がぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽを', 'かきくけこさしすせそたちつてとはひふへほはひふへほお')

---------- 有序表里找前缀 ----------
-- 自己逐字节比，不用 Lua 的 <：那个会跟着系统语言变
local function lower(A, x, lo, hi, off)
  local n = #x
  while lo < hi do
    local m = (lo + hi) // 2; local a, less = A[m + 1], false
    for i = off, n do local ca = byte(a, i); if not ca then less = true; break end; local cx = byte(x, i); if ca ~= cx then less = ca < cx; break end end
    if less then lo = m + 1 else hi = m end
  end
  return lo
end
local function upper(A, x, lo, hi, off)
  local n = #x
  while lo < hi do
    local m = (lo + hi) // 2; local a, less = A[m + 1], true
    for i = off, n do local ca = byte(a, i); if not ca then break end; local cx = byte(x, i); if ca ~= cx then less = ca < cx; break end end
    if less then lo = m + 1 else hi = m end
  end
  return lo
end
local function range(A, x, lo, hi, off) local a = lower(A, x, lo, hi, off); return a, upper(A, x, a, hi, off) end

---------- 载入 ----------
local function slurp(f) local h = assert(io.open(f, 'rb')); local s = h:read('a'); h:close(); return s end
local function pairs2(text) -- 每行「键 制表符 内容」
  local k, v, n = {}, {}, 0
  for a, b in string.gmatch(text, '([^\t\n]*)\t([^\n]*)') do n = n + 1; k[n] = a; v[n] = b end
  return k, v
end
local function entriesAt(i) -- i 从 0 数起
  local e = RE[i]
  if not e then
    e = {}; local r = R[i + 1]
    for s, p, c in string.gmatch(RV[i + 1], '([^,\t]*),(%w+),(%w+)') do e[#e + 1] = { s = s == '' and r or s == '^' and kata(r) or s, r = r, p = b36(p), c = b36(c) } end
    RE[i] = e
  end
  return e
end
local function word(i) -- 词条：写法 读音 难度 别的写法 中文 活用 词频
  local w = W[i + 1]
  if type(w) == 'string' then
    local a, n = {}, 0; for x in string.gmatch(w .. '\t', '([^\t]*)\t') do n = n + 1; a[n] = x end
    local k = {}; for x in string.gmatch(a[6], '[^.]+') do k[x] = true end
    w = { i = i, w = a[1], r = a[2], lv = tonumber(a[3]), alt = a[4], zh = a[5], kinds = k, x = i >= NDECK, rk = tonumber(a[7]) or 0 }
    W[i + 1] = w
  end
  return w
end
local LM
function M.load(dir, tables)
  T = tables; NDECK = T.ndeck; POS = T.pos; NL = T.nl
  for _, x in ipairs(T.roma) do ROMA[x[1]] = x[2] end
  for s in string.gmatch(T.py, '%S+') do PY[s] = s .. "'" end
  for s in string.gmatch(T.pypre, '%S+') do PYPRE[s] = true end
  R, RV = pairs2(slurp(dir .. 'lex.txt')); RE = {}
  MK, MV = pairs2(slurp(dir .. 'mix.txt'))
  local c = slurp(dir .. 'conn.bin'); CM = {}
  for i = 1, #c, 64 do -- 一次拆 32 个数，快一些
    local k = math.min(32, (#c - i + 1) // 2); local v = { string.unpack('<' .. string.rep('I2', k), c, i) }
    local b = (i - 1) // 2; for j = 1, k do CM[b + j] = v[j] end
  end
  W, BYW = {}, {}; local n = 0
  local function put(k, i) local o = BYW[k]; if not o then BYW[k] = i elseif type(o) == 'number' then if o ~= i then BYW[k] = { o, i } end else for _, z in ipairs(o) do if z == i then return end end; o[#o + 1] = i end end
  for l in string.gmatch(slurp(dir .. 'words.txt'), '[^\n]+') do
    n = n + 1; W[n] = l; local w, alt = string.match(l, '^([^\t]*)\t[^\t]*\t[^\t]*\t([^\t]*)')
    put(n > NDECK and w or wave(w), n - 1); if alt ~= '' then for a in string.gmatch(alt .. '・', '(.-)・') do put(a, n - 1) end end
  end
  for k, o in pairs(BYW) do if type(o) == 'number' then BYW[k] = { o } end end
  SKEL = {}; for k, v in string.gmatch(slurp(dir .. 'skel.txt'), '([^\t\n]*)\t([^\n]*)') do SKEL[k] = v end
  LM = { U = {}, B = {}, K = {}, M = {} } -- 每行：读音或前一个词 → 写法或后一个词＋次数；用到哪行才拆
  local cur; for l in string.gmatch(slurp(dir .. 'lm.txt'), '[^\n]+') do
    if sub(l, 1, 1) == '#' then cur = LM[sub(l, 2, 2)] else local a, b = string.match(l, '^([^\t]*)\t(.*)$'); if a then cur[a] = b end end end
  ENS = {}; for l in string.gmatch(slurp(dir .. 'en.txt'), '[^\n]+') do ENS[l] = true end
end

---------- 学过的习惯 ----------
local HIST, RAWS = {}, {}       -- 读音|写法 → 次数；整串字母 → 上次选的
-- 选了一个候选：整串字母记住这次选的，里面的实词各加一次
function M.learn(raw, text, r, words)
  for _, k in ipairs(words) do HIST[k] = (HIST[k] or 0) + 1 end
  RAWS[raw] = { t = text, r = r }
end
function M.forget(raw, text, r) HIST[r .. '|' .. text] = nil; local x = RAWS[raw]; if x and x.t == text then RAWS[raw] = nil end end
function M.reset() HIST, RAWS = {}, {} end
local function hbonus(e) local h = HIST[e.r .. '|' .. e.s]; return h and math.min(2600, 900 + 500 * h) or 0 end

---------- 搭配 ----------
-- 同音词看例句里哪个写法常用（U），前后常跟谁（B 隔着助词的实词，K 紧挨着的）
local LW, LG = { 400, 800, 150 }, {}
for i = 0, 200 do LG[i] = math.log(1 + i, 2) end
local function lg(x) return x and (LG[x] or math.log(1 + x, 2)) or 0 end
local function row(h, a)
  local t = LM[h][a]; if type(t) ~= 'string' then return t end
  local o, m = {}, 0; for x in string.gmatch(t, '%S+') do local w, c = string.match(x, '^(.-)(%d*)$'); c = tonumber(c) or 1; o[w] = c; if c > m then m = c end end
  LM[h][a] = o; if h == 'U' then LM.M[a] = m end; return o
end
local function upen(e) local o = row('U', e.r); return o and LW[1] * (lg(LM.M[e.r]) - lg(o[e.s])) or 0 end
local function isHira(c) return c >= '\xe3\x81\x81' and c <= '\xe3\x82\x96' end
local SK, FN = {}, {}
local function skey(s) -- 开头到第一个平假名为止；全是平假名就用整个
  local k = SK[s]; if k then return k end
  local n = 0; for c in string.gmatch(s, UP) do if isHira(c) then break end; n = n + #c end
  k = n > 0 and sub(s, 1, n) or s; SK[s] = k; return k
end
local function isF(e)
  local f = FN[e.p]; if f == nil then local p = POS[e.p + 1] and POS[e.p + 1][3] or ''; f = false; for _, x in ipairs{ '助', '接', '非', '記' } do if find(p, x, 1, true) then f = true end end; FN[e.p] = f end
  return f or #e.s == 3 and isHira(e.s)
end
local function rescore(nb, cut)
  for _, x in ipairs(nb) do local prev, b = nil, 0; local P = x.path
    for i = 1, #P do local e, nx = P[i], P[i + 1]
      if nx then local o = row('K', e.s); if o then b = b + LW[3] * lg(o[nx.s]) end end
      if not isF(e) then local k = skey(e.s); if prev then local o = row('B', prev); if o then b = b + LW[2] * lg(o[k]) end end; prev = k end
    end
    x.c = x.c - b
  end
  ssort(nb, function(x) return x.c end)
  local out, m = {}, 0; for _, x in ipairs(nb) do if #x.path == 1 then out[#out + 1] = x else m = m + 1; if m <= cut then out[#out + 1] = x end end end
  return out
end

---------- 罗马字 ----------
local BASE                               -- 这次输入里每个位置能读成什么，算一次就够
local function baseEdges(s, p)
  local o = BASE[p]; if o then return o end
  o = {}; BASE[p] = o; local n = #s; if p >= n then return o end
  local c, hit = sub(s, p + 1, p + 1), 0
  for l = 4, 1, -1 do if p + l <= n then local k = ROMA[sub(s, p + 1, p + l)]; if k then o[#o + 1] = { k, p + l, 0 }; hit = l; break end end end
  local d = sub(s, p + 2, p + 2)
  if c == 'n' and hit < 2 then
    if d == 'n' then o[#o + 1] = { 'ん', p + 2, 0 }; if find(sub(s, p + 3, p + 3), '^[aiueoy]') then o[#o + 1] = { 'ん', p + 1, 150 } end
    elseif d == "'" then o[#o + 1] = { 'ん', p + 2, 0 }
    elseif not find(d, '^[aiueoy]') then o[#o + 1] = { 'ん', p + 1, 0 } end
  elseif hit == 0 and find(c, '^[b-df-hj-mp-tv-z]') and (d == c or (c == 't' and d == 'c')) then o[#o + 1] = { 'っ', p + 1, 0 } end
  return o
end
local function kanaEdges(s, p, prev, fuzz)
  local b = baseEdges(s, p); if not fuzz then return b end
  local o; for i = 1, #b do
    local k, q, x = b[i][1], b[i][2], b[i][3]
    if #k == 3 then
      local add
      if k == 'や' or k == 'ゆ' or k == 'よ' then if prev and I_ROW[prev] then add = { { SMALL[k], q, x + 1300 } } end
      elseif k == 'つ' then add = { { 'っ', q, x + 1500 } }
      elseif VOWELS[k] and prev then
        if VOW[prev] == k then add = { { 'ー', q, x + 500 } } end
        if FOREIGN[prev] then add = add or {}; add[#add + 1] = { SMALL[k], q, x + 1500 } end
      end
      if add then if not o then o = {}; for j = 1, #b do o[j] = b[j] end end; for _, a in ipairs(add) do o[#o + 1] = a end end
    end
  end
  return o or b
end
local function plainKana(s)
  local o, p, n = {}, 0, #s
  while p < n do
    local e = kanaEdges(s, p, nil, false)
    if #e > 0 then local k = e[1]; if #e > 1 and e[2][2] == p + 1 then k = e[2] end; o[#o + 1] = k[1]; p = k[2]
    else local c = sub(s, p + 1, p + 1); if c ~= "'" then o[#o + 1] = c end; p = p + 1 end
  end
  return concat(o)
end

---------- 查词典 ----------
local function lexFrom(s, p)
  local out, idx, n = {}, {}, #s
  local function go(q, pre, lo, hi, pen, d)
    if d > 16 then return end
    local ks = kanaEdges(s, q, pre ~= '' and last(pre) or nil, true)
    for i = 1, #ks do
      local k, q2, pp = ks[i][1], ks[i][2], pen + ks[i][3]
      if pp <= 3200 then
        local np = pre .. k; local a, b = range(R, np, lo, hi, #pre + 1)
        if a < b then
          if R[a + 1] == np then local key = a * 64 + q2; local o = idx[key]; if not o then o = { ri = a, q = q2, pen = pp }; idx[key] = o; out[#out + 1] = o elseif o.pen > pp then o.pen = pp end end
          if q2 < n then go(q2, np, a, b, pp, d + 1) end
        end
      end
    end
  end
  go(p, '', 0, #R, 0, 0)
  return out
end
local function mixEntries(i) -- 第 i 个拼音键下面的词，拆成 {分, 种类, …}
  local v = MV[i + 1]
  if type(v) == 'string' then
    local o = {}
    for x in string.gmatch(v, '[^\t]+') do
      local k = sub(x, 5, 5)
      if k == 'm' then local a, b, c, d = string.match(x, '^.....([^,]*),([^,]*),([^,]*),([^,]*)$'); o[#o + 1] = { b36(sub(x, 1, 4)), { s = a, r = b, p = tonumber(c), c = tonumber(d), k = 'mean' } }
      else local a, b = string.match(x, '^.....(%w+)%.(%d+)$'); local e = entriesAt(b36(a))[tonumber(b) + 1]
        o[#o + 1] = { b36(sub(x, 1, 4)), { s = e.s, r = e.r, p = e.p, c = e.c + (k == 'b' and 900 or 0) + (POS[e.p + 1][3] == '固' and 1500 or 0), k = 'py' } } end
    end
    MV[i + 1] = o; v = o
  end
  return v
end
local function mixFrom(s, p)
  local out, n = {}, #s
  local function go(q, pre, lo, hi, pen, d)
    if d > 9 then return end
    local nx = {}
    for l = 1, 6 do if q + l > n then break end; local y = PY[sub(s, q + 1, q + l)]; if y then nx[#nx + 1] = { y, sub(s, q + l + 1, q + l + 1) == "'" and q + l + 1 or q + l, 0 } end end
    local lb = byte(pre, -1); local pv = lb and lb >= 128 and last(pre) or nil
    for _, e in ipairs(kanaEdges(s, q, pv, pen < 1300)) do nx[#nx + 1] = e end
    for i = 1, #nx do
      local np, q2, pp = pre .. nx[i][1], nx[i][2], pen + nx[i][3]; local a, b = range(MK, np, lo, hi, #pre + 1)
      if a < b then
        if MK[a + 1] == np then local es = mixEntries(a); for j = 1, math.min(14, #es) do out[#out + 1] = { e = es[j][2], q = q2, pen = pp, u = np } end end
        if q2 < n then go(q2, np, a, b, pp, d + 1) end
      end
    end
  end
  go(p, '', 0, #MK, 0, 0)
  return out
end
local function deckOf(s) local l, o = BYW[s], nil; if l then for _, i in ipairs(l) do if i < NDECK then o = o or {}; o[#o + 1] = word(i) end end; if o then ssort(o, function(d) return -d.lv end) end end; return o end
local DB = { [0] = 0, 300, 700, 1300, 1900, 2500 }
local function deckBonus(e)
  local l = deckOf(e.s); if not l then return 0 end; local b = 0
  for _, d in ipairs(l) do if wave(hira(d.r)) == e.r then local w = wave(d.w) == e.s and DB[d.lv] or DB[d.lv] * .5; if w > b then b = w end end end
  return b
end
local function lvOf(s) local l = deckOf(s); return l and l[1].lv or 0 end

---------- 最短的几条路 ----------
local function conn(r, l) return CM[r * NL + l + 1] end
local function nbest(n, edges, bosR, eosL, want, nMulti, beam)
  local ends = {}; for i = 0, n do ends[i] = {} end
  for p = 0, n - 1 do
    local prev = ends[p]
    if p == 0 or #prev > 0 then
      local pr
      if p > 0 then
        local m = {}; pr = {}
        for i = 1, #prev do local e = prev[i]; local j = m[e.R]; if not j then pr[#pr + 1] = e; m[e.R] = #pr elseif pr[j].f > e.f then pr[j] = e end end
        if beam and #pr > beam then ssort(pr, function(e) return e.f end); for i = #pr, beam + 1, -1 do pr[i] = nil end end
      end
      local L = edges[p]
      for i = 1, #L do
        local e = L[i]; local f = math.huge
        if p == 0 then f = conn(bosR, e.L) else for j = 1, #pr do local o = pr[j]; local x = o.f + conn(o.R, e.L); if x < f then f = x end end end
        e.f = f + e.c; e.a = p; local t = ends[e.q]; t[#t + 1] = e
      end
    end
  end
  local H, hn = {}, 0
  local function push(x) hn = hn + 1; H[hn] = x; local i = hn; while i > 1 do local j = i // 2; if H[j].t <= H[i].t then break end; H[i], H[j] = H[j], H[i]; i = j end end
  local function pop()
    local r, l = H[1], H[hn]; H[hn] = nil; hn = hn - 1
    if hn > 0 then H[1] = l; local i = 1; while true do local j = 2 * i; if j > hn then break end; if j + 1 <= hn and H[j + 1].t < H[j].t then j = j + 1 end; if H[i].t <= H[j].t then break end; H[i], H[j] = H[j], H[i]; i = j end end
    return r
  end
  for _, e in ipairs(ends[n]) do local g = conn(e.R, eosL); push{ e = e, g = g, t = e.f + g } end
  local res, seen, it, multi = {}, {}, 0, 0
  while hn > 0 and #res < want and it < 2500 do
    it = it + 1; local x = pop(); local e = x.e
    if e.a == 0 then
      local path, ss, y = {}, {}, x; while y do path[#path + 1] = y.e; ss[#ss + 1] = y.e.s; y = y.nx end
      local s, skip = concat(ss), false
      if seen[s] then skip = true
      elseif #path > 1 then multi = multi + 1; if multi > nMulti then if #res > 0 and multi > nMulti + 60 then break end; skip = true end end
      if not skip then seen[s] = true; res[#res + 1] = { path = path, c = x.t, s = s } end
    else for _, o in ipairs(ends[e.a]) do local g = x.g + e.c + conn(o.R, e.L); push{ e = o, g = g, t = o.f + g, nx = x } end end
  end
  return res
end

---------- 差一点的词 ----------
local function skeleton(r)
  local o, pv = {}, ''
  for _, c in ipairs(U(hira(r))) do
    if c ~= 'っ' and c ~= 'ー' and c ~= '〜' and c ~= '・' then
      c = BIG[c] or c; c = DEV[c] or c
      if not ((c == 'う' and (pv == 'お' or pv == 'う')) or (c == 'い' and pv == 'え') or (c == pv and VOWELS[c])) then o[#o + 1] = c; pv = VOW[c] or '' end
    end
  end
  local z = set'かさたは'; local p = {}
  for i, c in ipairs(o) do if not (c == 'つ' and o[i + 1] and z[o[i + 1]]) then p[#p + 1] = c end end
  return concat(p)
end
local function dist(a, b)
  a, b = U(a), U(b); local n, d = #b, {}; for i = 0, n do d[i] = i end
  for i = 1, #a do local p = d[0]; d[0] = i; for j = 1, n do local t = d[j]; d[j] = math.min(d[j] + 1, d[j - 1] + 1, p + (a[i] == b[j] and 0 or 1)); p = t end end
  return d[n]
end
local function fuzzyWords(kana)
  local l = SKEL[skeleton(kana)]; if not l then return {} end; local o = {}
  for i in string.gmatch(l, '%d+') do local d = word(tonumber(i)); local x = dist(kana, hira(d.r)); if x > 0 and x <= 2 then o[#o + 1] = { d = d, k = x * 100 - d.lv } end end
  ssort(o, function(x) return x.k end); for i = 1, #o do o[i] = o[i].d end; return o
end
local function findLex(r, s) local i = lower(R, r, 0, #R, 1); if R[i + 1] ~= r then return nil end; for _, e in ipairs(entriesAt(i)) do if e.s == s then return e end end end
local function wordEdge(d) local s, r = wave(d.w), hira(wave(d.r)); local e = findLex(r, s); return { s = s, r = r, p = e and e.p or T.noun, k = 'ro', pen = 1 } end

---------- 还没打完的词 ----------
local function complete(s, kana, parsed)
  local out, pre, tail = {}, kana, ''
  local i = find(kana, '[a-z]+$'); if i then pre = sub(kana, 1, i - 1); tail = sub(kana, i) end
  local kl = utf8.len(kana)
  if find(s, 'n$') and not find(s, 'nn$') and parsed and last(kana) == 'ん' and kl > 1 then pre = sub(kana, 1, -4); tail = 'n' end
  if pre ~= '' and not find(pre, '[a-z]') and (#pre > 3 or tail ~= '') then
    local sets, got = {}, {}
    if tail ~= '' then local sn = {}; for _, x in ipairs(T.roma) do if sub(x[1], 1, #tail) == tail and #x[1] <= #tail + 2 and not sn[x[2]] then sn[x[2]] = true; sets[#sets + 1] = pre .. x[2] end end; if tail == 'n' and not sn['ん'] then sets[#sets + 1] = pre .. 'ん' end
    else sets[1] = pre end
    for _, x in ipairs(sets) do
      local a, b = range(R, x, 0, #R, 1); if b - a > 1500 then b = a + 1500 end
      for i = a, b - 1 do if R[i + 1] ~= pre then local es = entriesAt(i); for j = 1, math.min(3, #es) do local e = es[j]
        if not (e.c > 7200 or POS[e.p + 1][3] == '固' and e.c > 4500) then got[#got + 1] = { k = e.c + (#R[i + 1] - #pre) // 3 * 260 - hbonus(e) - (deckOf(e.s) and 1200 or 0), e = e } end end end end
    end
    ssort(got, function(x) return x.k end); local sn = {}
    for _, g in ipairs(got) do local e = g.e; if not sn[e.s] then sn[e.s] = true; out[#out + 1] = { s = e.s, r = e.r, p = e.p, k = 'ro' }; if #out >= 8 then break end end end
  end
  if #s > 2 and #MK > 0 then
    local got = {}
    local function go(q, pre2, lo, hi, d)
      if d > 6 or #got > 400 then return end
      local rest = sub(s, q + 1)
      if d > 0 and PYPRE[rest] then local a, b = range(MK, pre2 .. rest, lo, hi, 1); local c = 0
        for i = a, b - 1 do for _, x in ipairs(mixEntries(i)) do if c >= 120 then break end; c = c + 1; got[#got + 1] = { k = x[1] + utf8.len(MK[i + 1]) * 120, e = x[2] } end; if c >= 120 then break end end end
      for l = 1, 6 do if q + l > #s then break end
        local y = PY[sub(s, q + 1, q + l)]
        if y then local np = pre2 .. y; local a, b = range(MK, np, lo, hi, 1)
          if a < b then
            if q + l == #s then local c = 0; for i = a, b - 1 do for _, x in ipairs(mixEntries(i)) do if c >= 160 then break end; c = c + 1; if MK[i + 1] ~= np then got[#got + 1] = { k = x[1] + (utf8.len(MK[i + 1]) - #np) * 200, e = x[2] } end end; if c >= 160 then break end end
            else go(q + l, np, a, b, d + 1) end
          end end
      end
    end
    go(0, '', 0, #MK, 0)
    ssort(got, function(x) return x.k end); local sn, n = {}, 0; for _, e in ipairs(out) do sn[e.s] = true end
    for i = 1, math.min(60, #got) do local e = got[i].e; if not sn[e.s] then sn[e.s] = true; out[#out + 1] = e; n = n + 1; if n >= 8 then break end end end
  end
  return out
end
local function groupPath(path) local g = {}; for _, e in ipairs(path) do if #g > 0 and T.func[POS[e.p + 1][3]] then g[#g] = g[#g] + 1 else g[#g + 1] = 1 end end; return g end

---------- 转换 ----------
-- 返回 { {t=文字, q=用掉几个字母, seg={{s,r,p,k}…}, tag=''}, … }
function M.convert(s)
  local n = #s; if n == 0 then return {} end; BASE = {}
  local E, NP = {}, POS[T.noun + 1]
  for p = 0, n - 1 do
    local L = {}; E[p] = L
    local function push(e, q, pen, k, u, x) local P = POS[e.p + 1]; L[#L + 1] = { s = e.s, r = e.r, p = e.p, L = P[1], R = P[2], c = math.max(0, e.c + pen + (x or 0) - hbonus(e)), q = q, k = k, u = u, pen = pen } end
    for _, m in ipairs(lexFrom(s, p)) do
      local es = entriesAt(m.ri); local w0 = p == 0 and n > 2 and sub(R[m.ri + 1], 1, 3) == 'を' and 9000 or 0; local wh = p == 0 and m.q == n
      for i = 1, math.min(#es, wh and 60 or 16) do push(es[i], m.q, m.pen, 'ro', '', w0 - (wh and deckBonus(es[i]) or -upen(es[i]))) end
    end
    local one = {}
    for _, m in ipairs(mixFrom(s, p)) do local e = m.e; local key = e.s .. m.q
      if not one[key] then one[key] = true; local whole = p == 0 and m.q == n
        push(e, m.q, m.pen + (e.k == 'mean' and 1900 or 1500) - (e.k == 'py' and lvOf(e.s) > 3 and 700 or 0) + (whole and 0 or m.q - p < 3 and 900 or 0), e.k, m.u) end
    end
    for _, x in ipairs(kanaEdges(s, p, nil, false)) do local k = x[1]; L[#L + 1] = { s = k, r = k, p = T.noun, L = NP[1], R = NP[2], c = 8500 + x[3] + (sub(k, 1, 3) == 'を' and p == 0 and n > 2 and 6000 or 0), q = x[2], k = 'ro' } ; L[#L].unk = true end
    local c = sub(s, p + 1, p + 1)
    if sub(s, p + 1, p + 2) == 'wa' then push({ s = T.wa.s, r = 'は', p = T.wa.p, c = T.wa.c }, p + 2, 700, 'ro') end
    if c == 'o' and p > 0 then push(T.wo, p + 1, 1300, 'ro') end
    if c == 'e' and p > 0 then push(T.he, p + 1, 1500, 'ro') end
    local z = c == "'" and '' or c
    L[#L + 1] = { s = z, r = z, p = T.noun, L = NP[1], R = NP[2], c = c == "'" and 3000 or 15000, q = p + 1, k = 'raw' }
  end
  local nb = rescore(nbest(n, E, T.bosR, T.eosL, 60, 24), 5)
  local cands, seen = {}, {}
  local function put(path, q, tag)
    local t = {}; for i, e in ipairs(path) do t[i] = e.s end; local text = concat(t); if text == '' or seen[text] then return end
    local seg = {}; for i, e in ipairs(path) do seg[i] = { s = e.s, r = e.r, p = POS[e.p + 1][3], k = e.k, pen = e.pen or 0 } end
    local o = { t = text, q = q, seg = seg, tag = tag or '', path = path }; seen[text] = o; cands[#cands + 1] = o
  end
  local function lit(x) return { { s = x, r = x, p = T.noun, k = 'raw' } } end
  local function bad(x) if #x.path < 2 then return false end; for _, e in ipairs(x.path) do if e.k == 'raw' and e.s ~= '' then return true end end return false end
  local top = nb[1]; local kana = plainKana(s); local parsed = not find(kana, '[a-z]'); local kl = utf8.len(kana)
  local rem = RAWS[s]; if rem then put({ { s = rem.t, r = rem.r, p = T.noun, k = 'ro' } }, n) end
  local good, ro, mi = {}, {}, {}
  for _, x in ipairs(nb) do if not bad(x) then good[#good + 1] = x; if #x.path == 1 then if x.path[1].k == 'ro' then ro[#ro + 1] = x else mi[#mi + 1] = x end end end end
  local LIT = T.lit[s]; local l0 = LIT or (n > 2 and ENS[s] and s) or nil
  local fz = parsed and kl > 1 and #ro == 0 and fuzzyWords(kana) or {}
  if l0 and (not parsed or #ro == 0 and #mi == 0 and #fz == 0) then put(lit(l0), n) end
  local near = {}; for _, d in ipairs(fz) do if dist(kana, hira(d.r)) == 1 and d.lv > 2 and not (top and #top.path > 2 and top.c < 9000) then near[#near + 1] = d end end
  local lead = good[1]
  if lead and #lead.path == 1 and lead.path[1].k == 'ro' and mi[1] and mi[1].path[1].k == 'py' and lvOf(mi[1].path[1].s) > 3 and lvOf(lead.path[1].s) < 2 then put(mi[1].path, n) end
  if lead and #lead.path > 1 and mi[1] and #ro == 0 and mi[1].c < lead.c + 2600 then for i = 1, math.min(2, #mi) do put(mi[i].path, n) end end
  if #near > 0 and not (mi[1] and mi[1].path[1].k == 'py') then for i = 1, math.min(2, #near) do put({ wordEdge(near[i]) }, n, 'fix') end end
  for i = 1, math.min(2, #good) do put(good[i].path, n) end
  for i = 1, math.min(3, #mi) do put(mi[i].path, n) end
  if LIT then put(lit(LIT), n) end
  if good[3] then put(good[3].path, n) end
  for i = 1, math.min(3, #fz) do put({ wordEdge(fz[i]) }, n, 'fix') end
  if parsed then put({ { s = kana, r = kana, p = T.noun, k = 'ro' } }, n) end
  for i = 4, #good do put(good[i].path, n) end
  if parsed and kl > 1 then put({ { s = kata(kana), r = kana, p = T.noun, k = 'ro' } }, n) end
  for _, e in ipairs(complete(s, kana, parsed)) do put({ e }, n, 'more') end
  if parsed and #ro > 0 and kl > 2 then local f = fuzzyWords(kana); for i = 1, math.min(2, #f) do put({ wordEdge(f[i]) }, n, 'fix') end end
  if top and bad(top) and #good == 0 then put(top.path, n) end
  if s == 'n' or (n < 3 and find(s, '^[b-df-hj-mp-tv-z]+$')) then
    cands, seen = {}, {}
    for _, v in ipairs{ 'a', 'i', 'u', 'e', 'o', 'ya', 'yu', 'yo' } do local k = ROMA[s .. v]; if k then put({ { s = k, r = k, p = T.noun, k = 'ro' } }, n, 'more') end end
    if LIT then put(lit(LIT), n) end
  end
  if top and #top.path > 1 then local g = groupPath(top.path); if #g > 1 then local h = {}; for i = 1, g[1] do h[i] = top.path[i] end; put(h, h[#h].q, 'part') end end
  local heads, cnt = {}, {}
  for _, e in ipairs(E[0]) do if e.q < n and not e.unk and e.k ~= 'raw' then heads[#heads + 1] = e end end
  ssort(heads, function(e) return -e.q * 1000000 + e.c end)
  for _, e in ipairs(heads) do cnt[e.q] = (cnt[e.q] or 0) + 1; if cnt[e.q] <= 8 then put({ e }, e.q, 'part') end; if #cands > 70 then break end end
  return cands
end
---------- 释义 ----------
local BYR                                -- 只写假名的词：读音 → 词条
local function deckR(h)
  if not BYR then BYR = {}; for i = 0, NDECK - 1 do local r = wave(hira(word(i).r)); local l = BYR[r]; if l then l[#l + 1] = i else BYR[r] = { i } end end end
  return BYR[h]
end
local function allKana(s) return not find(gsub(s, '\xe3[\x81-\x83][\x80-\xbf]', ''), '.') end
local function chars(s) return utf8.len(s) or #s end
local function find1(s, r)
  local l = BYW[s]; local h = r and hira(r)
  local function pick(deck)
    local f; if not l then return nil end
    if h then
      for _, i in ipairs(l) do if (i < NDECK) == deck then local d = word(i); if d.w == s and hira(d.r) == h then return d end end end
      for _, i in ipairs(l) do if (i < NDECK) == deck then local d = word(i); if wave(hira(d.r)) == h then return d end; f = f or d end end
      if f and (hasKanji(s) or chars(s) > 1) then return f end
    else for _, i in ipairs(l) do if (i < NDECK) == deck then return word(i) end end end
  end
  local a = pick(true); if a then return a end
  local k = kata(s); if k ~= s and s == hira(s) and chars(s) > 2 and BYW[k] and BYW[k][1] < NDECK then return word(BYW[k][1]) end
  a = pick(false); if a then return a end
  if chars(s) > 1 and allKana(s) then local z = deckR(hira(s)); if z then local b; for _, i in ipairs(z) do local d = word(i); if not b or d.lv > b.lv then b = d end end; return b end end
end
local function ends(s, a) return a == '' or sub(s, -#a) == a end
local deinflect
local function deinflect1(t, names, d) if d > 4 then return {} end; local o = {}
  for _, x in ipairs(deinflect(t)) do local n = {}; for _, z in ipairs(x.names) do n[#n + 1] = z end; for _, z in ipairs(names) do n[#n + 1] = z end; if #n < 5 then o[#o + 1] = { base = x.base, kind = x.kind, names = n } end end
  return o end
deinflect = function(text)
  local out, seen, go = {}, {}, nil
  local function go2(stem, o, nm, d)
    for _, u in ipairs(T.rules) do if u[3] == o and ends(stem, u[1]) then
      local s2 = sub(stem, 1, #stem - #u[1]) .. u[2]; local k = s2 .. u[4] .. concat(nm)
      if s2 ~= '' and not seen[k] then seen[k] = true; out[#out + 1] = { base = s2, kind = u[4], names = nm }
        if d < 4 and #nm < 4 then for _, y in ipairs(deinflect1(s2, nm, d + 1)) do out[#out + 1] = y end end end end end
  end
  go = function(t, nm, d)
    if d > 5 then return end
    for _, u in ipairs(T.rules) do if u[3] == '' and ends(t, u[1]) then
      local stem = sub(t, 1, #t - #u[1]) .. u[2]
      if stem ~= '' then
        local n2 = nm; if u[5] ~= '' then n2 = { u[5] }; for _, z in ipairs(nm) do n2[#n2 + 1] = z end end
        local o = u[4]
        if o == 'te' or o == 'a' or o == 'i' then go2(stem, o, n2, d + 1)
        else local k = stem .. o .. concat(n2); if not seen[k] then seen[k] = true; out[#out + 1] = { base = stem, kind = o, names = n2 }; if d < 4 and #n2 < 4 then go(stem, n2, d + 1) end end end
      end end end
  end
  go(text, {}, 0)
  return out
end
local LOOK = setmetatable({}, { __mode = 'v' })
local NONE = {}
function M.lookup(s, r) -- 查一个词；变过形的会先还原
  local key = s .. '|' .. (r or ''); local c = LOOK[key]; if c then return c ~= NONE and c or nil end
  local d = find1(s, r); if d then local o = { d = d, form = '' }; LOOK[key] = o; return o end
  local best
  for _, x in ipairs(deinflect(s)) do
    local l = {}
    local function addAll(k) local z = BYW[k]; if z then for _, i in ipairs(z) do l[#l + 1] = word(i) end end end
    addAll(x.base)
    if allKana(x.base) then local z = deckR(hira(x.base)); if z then for _, i in ipairs(z) do l[#l + 1] = word(i) end end end
    if x.kind == 'vs' and ends(x.base, 'する') and x.base ~= 'する' then addAll(sub(x.base, 1, -7)) end
    for _, e in ipairs(l) do if e.kinds[x.kind] and not (r and hasKanji(sub(s, 1, 3)) and sub(hira(e.r), 1, 3) ~= sub(hira(r), 1, 3) and x.kind ~= 'vk') then
      local sc = #x.names * 10 + (e.x and 4 + math.min(5, e.rk / 9000) or 0) - e.lv * .5 - chars(x.base) * .2
      if not best or sc < best.sc then local u, f = {}, {}; for _, z in ipairs(x.names) do if not u[z] then u[z] = true; f[#f + 1] = z end end; best = { d = e, form = concat(f, '·'), sc = sc } end end end
  end
  LOOK[key] = best or NONE; return best
end
-- 中文意思只留最前面一两个，太长的截在标点处
function M.short(zh, max)
  max = max or 12; zh = gsub(zh, '^%s+', ''); local o, n = {}, 0
  zh = gsub(gsub(zh, '%b()', ''), '（.-）', '')
  for piece in string.gmatch(gsub(gsub(gsub(gsub(zh, '；', '\1'), '，', '\1'), '、', '\1'), '[;,]', '\1') .. '\1', '([^\1]*)\1') do
    piece = gsub(gsub(piece, '^%s+', ''), '%s+$', ''); local l = chars(piece)
    if l > 0 then if n > 0 and n + l > max then break end; if l > max + 6 then piece = sub(piece, 1, (utf8.offset(piece, max + 1) or 0) - 1) .. '…'; l = max end; o[#o + 1] = piece; n = n + l + 1; if n >= max then break end end
  end
  return concat(o, '，')
end
-- 候选右边那行小字：读音 + 中文意思
function M.note(c)
  local r, n = {}, 0; for i, g in ipairs(c.seg) do r[i] = g.r; if not T.func[g.p] then n = n + 1 end end; r = concat(r)
  local yomi = hasKanji(c.t) and r or ''; local zh = ''
  if c.seg[1].k ~= 'raw' and n <= 3 and not (#c.seg == 1 and T.part[c.t] and chars(c.t) < 3) then local f = M.lookup(c.t, r); if f then zh = M.short(f.d.zh); if f.form ~= '' then zh = zh .. '（' .. f.form .. '）' end end end
  return yomi, zh
end
-- 打出来的词是靠什么打的，给兔白悬浮球用：词典形|读音，用中文打的前面加 ?，有改错的加 ~
function M.typed(c)
  local o, g, i = {}, c.seg, 1
  while i <= #g do
    local hit, n
    if not (#g > 1 and T.func[g[i].p] and T.part[g[i].s]) then
      for j = math.min(#g, i + 5), i, -1 do
        local s, r, rest, part = '', '', false, j > i; for k = i, j do s = s .. g[k].s; r = r .. g[k].r; if k > i then if not T.func[g[k].p] and g[k].p ~= '動' and g[k].p ~= '形' then rest = true end; if g[k].p ~= '助' then part = false end end end
        if not (part and not ends(s, 'て') and not ends(s, 'で')) and not (rest and not find1(s, r)) then local f = M.lookup(s, r); if f then hit, n = f.d, j - i + 1; break end end
      end
    end
    if hit then
      local cn, ok = false, true; for k = i, i + n - 1 do local e = g[k]; if (e.k == 'py' or e.k == 'mean') and hasKanji(e.s) then cn = true end; if e.k ~= 'ro' or (e.pen or 0) > 0 then ok = false end end
      o[#o + 1] = (cn and '?' or ok and '' or '~') .. hit.w .. '|' .. hit.r
    end
    i = i + (n or 1)
  end
  return o
end
-- 正在拼的内容怎么显示：假名写假名，拼音留着字母
function M.preedit(c, s)
  local o, at = {}, 0
  for i, e in ipairs(c.path) do
    local to = e.q or (i == #c.path and c.q) or at; local rs = sub(s, at + 1, to)
    if e.k == 'ro' then o[#o + 1] = ((e.pen or 0) > 0 or c.tag == 'more' or c.tag == 'fix') and plainKana(rs) or e.r
    elseif e.k == 'raw' then o[#o + 1] = rs
    else o[#o + 1] = gsub(e.u or rs, "'(%f[\xe3])", '%1'):gsub("'$", '') end
    at = to
  end
  return concat(o, '')
end
function M.kana(s) BASE = {}; return plainKana(s) end
M.hira, M.kata, M.hasKanji, M.word, M.U = hira, kata, hasKanji, word, U
M.byw = function(s) return BYW[s] end
M.tables = function() return T end
M.skeleton = skeleton
return M
