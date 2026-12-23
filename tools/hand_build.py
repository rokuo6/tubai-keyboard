"""打包手写字形 → web/data/hand.txt。每行：字 用途 常用度(日中) 笔画
用途：1 中文汉字 2 日文汉字 4 假名 8 字母 16 数字 32 标点 64 字母数字(单线手写字体，只在英语里用)
用法：python3 hand_build.py hand_src 的输出目录 svgfonts.zip [测试时留出来的字体名]"""
import sys, re, json, zipfile, html, os
sys.path.insert(0, os.path.dirname(__file__))
H, FZ = sys.argv[1], sys.argv[2]; hold = sys.argv[3].split(',') if len(sys.argv) > 3 else []
W = os.path.join(os.path.dirname(__file__), '..', 'web', 'data')
src = open(os.path.join(os.path.dirname(__file__), 'hand_src.py'), encoding='utf-8').read()
ns = {}; exec(src[src.index('NUM ='):src.index('def save')], {'re': re, 'math': __import__('math')}, ns)
G = {'re': re, 'math': __import__('math')}; exec(src[src.index('NUM ='):src.index('def save')], G)
d = {n: json.load(open(f'{H}/{n}.json', encoding='utf-8')) for n in ('kvg', 'mmah', 'tja', 'tzh')}
enc = lambda st: ' '.join(''.join(chr(48 + round(x * 63 / 255)) + chr(48 + round(y * 63 / 255)) for x, y in s) for s in st)
# 常用度
jl = {}
for a in json.load(open(f'{W}/deck.json', encoding='utf-8')):
    for c in a[1] + (a[7] or ''): jl[c] = max(jl.get(c, 0), a[6])
JL = lambda c: 0 if jl.get(c, 0) >= 4 else 1 if jl.get(c, 0) == 3 else 2 if c in jl else 3
zc = {}
for l in open(f'{W}/zh.txt', encoding='utf-8'):
    k, v = l.rstrip('\n').split('\t')
    if "'" in k: continue
    for x in v.split(' '):
        m = re.match(r'(.)([0-9a-z]+)$', x)
        if m: zc[m[1]] = min(zc.get(m[1], 1e9), int(m[2], 36))
zr = {c: i for i, c in enumerate(sorted(zc, key=zc.get))}
ZL = lambda c: 0 if zr.get(c, 1e9) < 900 else 1 if zr.get(c, 1e9) < 2500 else 2 if zr.get(c, 1e9) < 4500 else 3
han = lambda c: len(c) == 1 and ('\u3400' <= c <= '\u9fff' or c in '々〆')
kana = lambda c: len(c) == 1 and '\u3041' <= c <= '\u30fc'
SMALL = 'ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶゕゖ'
out = []; add = lambda c, m, st: out.append(f'{c}\t{m}\t{JL(c) if han(c) else 0}{ZL(c) if han(c) else 0}\t{enc(st)}')
ja = {c for c in d['kvg'] if han(c)}; zh = {c for c in d['tzh'] if han(c)} | {c for c in d['mmah'] if han(c) and c in zr and zr[c] < 6500}
both = lambda c: (1 if c in zh else 0) | (2 if c in ja else 0)
for c, st in d['kvg'].items():
    if len(c) != 1: continue
    if han(c): add(c, both(c), st)
    elif kana(c) and c not in SMALL + '゛゜ゝゞヽヾゐゑヰヱヷヸヹヺ・': add(c, 4, st)
    elif c in '0123456789': add(c, 16 | 64, st)
    elif re.match('[A-Za-z]', c): add(c, 64, st)
    elif c in '、。': add(c, 32, st)
    elif c in '?!': add(c, 16, st)
REAL = 'real' not in hold  # 考试用：不放真人手写
for c, st in d['tja'].items() if REAL else ():
    if len(c) == 1 and (kana(c) or c in '0123456789' or han(c) and JL(c) < 3): add(c, both(c) if han(c) else 4 if kana(c) else 16 | 64, st)
for c, st in d['tzh'].items() if REAL else ():
    if han(c): add(c, both(c) if ZL(c) < 3 else 1, st)
for c, st in d['mmah'].items():
    if han(c) and c in zh and (ZL(c) < 3 or c not in d['tzh'] or not REAL): add(c, 1, st)
# 单线手写字体
z = zipfile.ZipFile(FZ); test = {}
SKIP = ('Goth', 'Serif', 'SwashCaps', 'Nixish', 'Osmotron', 'Decorous', 'Invite', 'Script', 'Allure')
for n in z.namelist():
    if not n.endswith('.svg') or 'samples' in n or any(k in n for k in SKIP): continue
    f = os.path.basename(n)[:-4]
    for g in re.finditer(r'<glyph\s+unicode="([^"]+)"[^>]*?\sd="([^"]+)"', z.read(n).decode('utf-8', 'replace')):
        c = html.unescape(g[1])
        if not re.fullmatch('[A-Za-z0-9]', c): continue
        st = [G['path']('M' + q) for q in g[2].split('M') if q.strip()]; st = G['norm']([[(x, -y) for x, y in s] for s in st if len(s) > 1])
        if f in hold: test.setdefault(c, []).append(st)
        else: add(c, 64, st)
if REAL and hold: json.dump(test, open(f'{H}/letters_test.json', 'w'))
open(f'{W}/hand.txt' if not hold else f'{H}/hand_{"hold" if REAL else "noreal"}.txt', 'w', encoding='utf-8').write('\n'.join(out) + '\n')
print(len(out), '个字形', sum(len(x.encode()) for x in out) // 1024, 'KB', '日', len(ja), '中', len(zh), '字体测试', len(test))
