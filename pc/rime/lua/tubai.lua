-- 兔白日语键盘（电脑版）：把转换引擎接进小狼毫
local core = require('tubai_core')
local dir, ready, file
local SHOWN = {}                         -- 这次显示过的候选：字母|文字 → 候选

local function where() -- 从自己所在的地方找词库，用户名是中文也没关系
  local p = package.searchpath('tubai_core', package.path)
  return p and string.match(p, '^(.*[/\\])') or ''
end
local function words(c) local o = {}; local T = core.tables(); for _, g in ipairs(c.seg) do if not T.func[g.p] and g.k ~= 'raw' then o[#o + 1] = g.r .. '|' .. g.s end end; return o end
local function read(c) local r = {}; for i, g in ipairs(c.seg) do r[i] = g.r end; return table.concat(r) end

-- 选过的词记在 tubai_user.txt，只存在这台电脑里。每行：＋/－ 字母 文字 读音 里面的词 查词典用的词（? 是用中文打的）
local function loadUser()
  local h = io.open(file, 'rb'); if not h then return end
  local L = {}; for l in h:lines() do L[#L + 1] = l end; h:close()
  for _, l in ipairs(L) do
    local a, raw, t, r, w = string.match(l, '^([+-])\t([^\t]*)\t([^\t]*)\t([^\t]*)\t([^\t\r]*)')
    if a == '+' then local ks = {}; for k in string.gmatch(w, '[^ ]+') do ks[#ks + 1] = k end; core.learn(raw, t, r, ks) elseif a == '-' then core.forget(raw, t, r) end
  end
  if #L > 20000 then -- 太长了就只留后一半
    local o = io.open(file, 'wb'); if o then for i = #L - 10000, #L do o:write(L[i], '\n') end; o:close() end
  end
end
local function save(a, raw, c)
  local h = io.open(file, 'ab'); if not h then return end
  h:write(a, '\t', raw, '\t', c.t, '\t', read(c), '\t', table.concat(words(c), ' '), '\t', a == '+' and table.concat(core.typed(c), ' ') or '', '\n'); h:close()
end

-- 刚打完数字，后面多半是量词：3 → ji → 時
local COUNT = { ji = '時', jikan = '時間', fun = '分', pun = '分', byou = '秒', nichi = '日', ka = '日', gatsu = '月', kagetsu = 'ヶ月', nen = '年', shuukan = '週間', nin = '人', ri = '人', ko = '個', kai = '回', hon = '本', bon = '本', pon = '本', mai = '枚', en = '円', sai = '歳', dai = '台', ban = '番', dome = '度目', hiki = '匹', biki = '匹', piki = '匹', hai = '杯', bai = '倍', pai = '杯', satsu = '冊', ken = '軒', wari = '割', gou = '号', banme = '番目', goushitsu = '号室' }
COUNT['do'] = '度'

local M = {}
function M.init(env)
  if not ready then
    dir = where(); core.load(dir .. 'tubai/', dofile(dir .. 'tubai/tables.lua')); file = dir .. 'tubai_user.txt'; loadUser(); ready = true
  end
  local ctx = env.engine.context
  local function each(c, f)
    local comp = c.composition; if comp:empty() then return end
    for _, seg in ipairs(comp:toSegmentation():get_segments()) do
      local cd = seg:get_selected_candidate()
      if cd then local raw = string.lower(string.sub(c.input, seg.start + 1, seg._end)); local x = SHOWN[raw .. '|' .. cd.text]; if x then f(raw, x) end end
    end
  end
  env.c1 = ctx.commit_notifier:connect(function(c)
    each(c, function(raw, x) if x.seg[1].k ~= 'raw' and raw ~= '' then core.learn(raw, x.t, read(x), words(x)); save('+', raw, x) end end); SHOWN = {} end)
  env.c2 = ctx.delete_notifier:connect(function(c)
    local x = c:get_selected_candidate(); if not x then return end
    for k, v in pairs(SHOWN) do if v.t == x.text then local raw = string.match(k, '^(.-)|'); core.forget(raw, v.t, read(v)); save('-', raw, v) end end
    c:refresh_non_confirmed_composition() end)
end
function M.fini(env) if env.c1 then env.c1:disconnect() end; if env.c2 then env.c2:disconnect() end end

function M.func(input, seg, env)
  if not seg:has_tag('abc') then return end
  local s = string.lower(input); if string.find(s, "[^a-z'-]") then return end
  local list = core.convert(s)
  local num = COUNT[s] and string.find(env.engine.context.commit_history:latest_text() or '', '[0-9]$') and COUNT[s]
  if num then for i, c in ipairs(list) do if c.t == num and c.q == #s then table.remove(list, i); table.insert(list, 1, c); num = nil; break end end
    if num then local e = { s = num, r = core.kana(s), p = '名', k = 'ro', pen = 0, q = #s }; table.insert(list, 1, { t = num, q = #s, seg = { e }, tag = '', path = { e } }) end end
  for i, c in ipairs(list) do
    local yomi, zh = '', ''; if i <= 40 then yomi, zh = core.note(c) end
    local note = yomi ~= '' and zh ~= '' and yomi .. '  ' .. zh or yomi .. zh
    SHOWN[string.sub(s, 1, c.q) .. '|' .. c.t] = c
    local cd = Candidate('tubai', seg.start, seg.start + c.q, c.t, note)
    cd.quality = 100 - i * .01; cd.preedit = core.preedit(c, s)
    yield(cd)
  end
end
return M
